from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from sqlalchemy.orm import Session
from sqlalchemy import and_
from typing import List, Optional
from datetime import datetime

from app.database import get_db
from app.models.task import Task, Project, TaskStatus, TaskPriority
from app.models.user import User
from app.schemas.task import (
    TaskCreate, TaskUpdate, TaskOut, TaskMoveRequest,
    ProjectCreate, ProjectOut
)
from app.services.auth_service import get_current_user
from app.services.redis_service import invalidate_analytics, publish_event

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


# ── Projects ──────────────────────────────────────────────────────────────

@router.get("/projects", response_model=List[ProjectOut])
async def list_projects(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    projects = db.query(Project).filter(Project.owner_id == current_user.id).all()
    result = []
    for p in projects:
        task_count = db.query(Task).filter(
            Task.project_id == p.id, Task.status != TaskStatus.done
        ).count()
        data = ProjectOut.model_validate(p)
        data.task_count = task_count
        result.append(data)
    return result


@router.post("/projects", response_model=ProjectOut, status_code=201)
async def create_project(
    payload: ProjectCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    project = Project(**payload.model_dump(), owner_id=current_user.id)
    db.add(project); db.commit(); db.refresh(project)
    return ProjectOut.model_validate(project)


# ── Tasks ─────────────────────────────────────────────────────────────────

@router.get("", response_model=List[TaskOut])
async def list_tasks(
    status: Optional[TaskStatus] = None,
    priority: Optional[TaskPriority] = None,
    project_id: Optional[int] = None,
    search: Optional[str] = None,
    limit: int = Query(100, le=200),
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    q = db.query(Task).filter(
        Task.owner_id == current_user.id,
        Task.parent_id.is_(None)  # top-level only
    )
    if status:    q = q.filter(Task.status == status)
    if priority:  q = q.filter(Task.priority == priority)
    if project_id:q = q.filter(Task.project_id == project_id)
    if search:    q = q.filter(Task.title.ilike(f"%{search}%"))
    return q.order_by(Task.position, Task.ai_priority.desc()).offset(offset).limit(limit).all()


@router.get("/kanban")
async def kanban_board(
    project_id: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Return tasks grouped by status for Kanban board."""
    q = db.query(Task).filter(
        Task.owner_id == current_user.id,
        Task.parent_id.is_(None)
    )
    if project_id:
        q = q.filter(Task.project_id == project_id)

    tasks = q.order_by(Task.position, Task.ai_priority.desc()).all()
    columns = {s.value: [] for s in TaskStatus}
    for t in tasks:
        columns[t.status.value].append(TaskOut.model_validate(t))
    return columns


@router.post("", response_model=TaskOut, status_code=201)
async def create_task(
    payload: TaskCreate,
    bg: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    task = Task(**payload.model_dump(), owner_id=current_user.id)
    # Set position at end of column
    max_pos = db.query(Task).filter(
        Task.owner_id == current_user.id,
        Task.status == payload.status
    ).count()
    task.position = max_pos
    db.add(task); db.commit(); db.refresh(task)
    bg.add_task(invalidate_analytics, current_user.id)
    bg.add_task(publish_event, current_user.id, "task_created", {"id": task.id})
    return task


@router.get("/{task_id}", response_model=TaskOut)
async def get_task(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    task = db.query(Task).filter(
        Task.id == task_id,
        Task.owner_id == current_user.id
    ).first()
    if not task:
        raise HTTPException(404, "Task not found")
    return task


@router.patch("/{task_id}", response_model=TaskOut)
async def update_task(
    task_id: int,
    payload: TaskUpdate,
    bg: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    task = db.query(Task).filter(
        Task.id == task_id,
        Task.owner_id == current_user.id
    ).first()
    if not task:
        raise HTTPException(404, "Task not found")

    updates = payload.model_dump(exclude_none=True)
    for k, v in updates.items():
        setattr(task, k, v)

    if payload.status == TaskStatus.done and not task.completed_at:
        task.completed_at = datetime.utcnow()
        task.completion_pct = 100

    db.commit(); db.refresh(task)
    bg.add_task(invalidate_analytics, current_user.id)
    return task


@router.post("/{task_id}/move", response_model=TaskOut)
async def move_task(
    task_id: int,
    payload: TaskMoveRequest,
    bg: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Move task to new column + position (Kanban drag-drop)."""
    task = db.query(Task).filter(
        Task.id == task_id,
        Task.owner_id == current_user.id
    ).first()
    if not task:
        raise HTTPException(404, "Task not found")

    # Reorder other tasks in destination column
    db.query(Task).filter(
        Task.owner_id == current_user.id,
        Task.status == payload.status,
        Task.position >= payload.position,
        Task.id != task_id
    ).update({"position": Task.position + 1})

    task.status   = payload.status
    task.position = payload.position
    if payload.status == TaskStatus.done and not task.completed_at:
        task.completed_at = datetime.utcnow()
        task.completion_pct = 100

    db.commit(); db.refresh(task)
    bg.add_task(invalidate_analytics, current_user.id)
    return task


@router.delete("/{task_id}", status_code=204)
async def delete_task(
    task_id: int,
    bg: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    task = db.query(Task).filter(
        Task.id == task_id,
        Task.owner_id == current_user.id
    ).first()
    if not task:
        raise HTTPException(404, "Task not found")
    db.delete(task); db.commit()
    bg.add_task(invalidate_analytics, current_user.id)