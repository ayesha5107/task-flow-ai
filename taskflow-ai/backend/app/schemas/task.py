from pydantic import BaseModel, field_validator
from typing import Optional, List
from datetime import datetime
from app.models.task import TaskStatus, TaskPriority


class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    status: TaskStatus = TaskStatus.todo
    priority: TaskPriority = TaskPriority.medium
    tags: Optional[str] = None
    due_date: Optional[datetime] = None
    estimated_hours: float = 1.0
    project_id: Optional[int] = None
    parent_id: Optional[int] = None
    recurrence: Optional[str] = None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[TaskStatus] = None
    priority: Optional[TaskPriority] = None
    tags: Optional[str] = None
    due_date: Optional[datetime] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    position: Optional[int] = None
    completion_pct: Optional[int] = None
    project_id: Optional[int] = None


class TaskOut(TaskBase):
    id: int
    ai_priority: float
    ai_reasoning: Optional[str] = None
    actual_hours: float
    position: int
    is_ai_created: bool
    natural_language_input: Optional[str] = None
    completion_pct: int
    owner_id: int
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime] = None
    subtasks: List["TaskOut"] = []

    model_config = {"from_attributes": True}


TaskOut.model_rebuild()


class TaskMoveRequest(BaseModel):
    status: TaskStatus
    position: int


class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None
    color: str = "#6366f1"
    emoji: str = "📋"


class ProjectOut(ProjectCreate):
    id: int
    owner_id: int
    created_at: datetime
    task_count: int = 0

    model_config = {"from_attributes": True}