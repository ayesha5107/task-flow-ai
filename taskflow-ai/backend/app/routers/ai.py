from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List, Optional

from app.database import get_db
from app.models.task import Task, TaskStatus, TaskPriority
from app.models.user import User
from app.models.ai_log import AILog
from app.schemas.ai import (
    NLTaskInput, AITaskResult, PrioritizationRequest, PrioritizationResult,
    AIChatRequest, AIChatResponse, SmartReminderRequest
)
from app.schemas.task import TaskOut
from app.services.auth_service import get_current_user
from app.services.ai_service import (
    parse_natural_language_task, prioritize_tasks,
    chat_with_ai, generate_smart_reminder, generate_daily_briefing
)
from app.services.redis_service import (
    check_ai_rate_limit, cache_get, cache_set, invalidate_analytics
)

router = APIRouter(prefix="/api/ai", tags=["ai"])


async def _log_ai(db: Session, user_id: int, action: str, input_text: str,
                  output_text: str, tokens: int = 0):
    log = AILog(
        action=action, input_text=input_text,
        output_text=output_text[:2000], tokens_used=tokens,
        model="gpt-4o-mini", user_id=user_id
    )
    db.add(log); db.commit()


@router.post("/parse-task", response_model=AITaskResult)
async def parse_task(
    payload: NLTaskInput,
    bg: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Convert natural language to structured task."""
    if not await check_ai_rate_limit(current_user.id, "parse_task"):
        raise HTTPException(429, "AI rate limit reached (50/day). Upgrade for more.")

    result = await parse_natural_language_task(payload.text, payload.project_id)
    bg.add_task(_log_ai, db, current_user.id, "parse_task",
                payload.text, result.model_dump_json())
    return result


@router.post("/parse-and-create", response_model=TaskOut)
async def parse_and_create(
    payload: NLTaskInput,
    bg: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """One-shot: parse NL input and immediately create the task."""
    if not await check_ai_rate_limit(current_user.id, "parse_task"):
        raise HTTPException(429, "AI rate limit reached")

    ai_result = await parse_natural_language_task(payload.text, payload.project_id)

    # Parse due date
    due_date = None
    if ai_result.due_date:
        try:
            due_date = datetime.fromisoformat(ai_result.due_date.replace("Z", "+00:00"))
        except ValueError:
            pass

    task = Task(
        title=ai_result.title,
        description=ai_result.description,
        priority=ai_result.priority,
        due_date=due_date,
        estimated_hours=ai_result.estimated_hours,
        tags=ai_result.tags,
        ai_reasoning=ai_result.reasoning,
        ai_priority=0.5,
        natural_language_input=payload.text,
        is_ai_created=True,
        project_id=payload.project_id,
        owner_id=current_user.id,
    )

    # Set position
    pos = db.query(Task).filter(
        Task.owner_id == current_user.id,
        Task.status == TaskStatus.todo
    ).count()
    task.position = pos

    db.add(task); db.commit(); db.refresh(task)

    # Create reminder if suggested
    if ai_result.reminder_at:
        from app.models.reminder import Reminder, ReminderType
        try:
            remind_dt = datetime.fromisoformat(ai_result.reminder_at.replace("Z", "+00:00"))
            if remind_dt > datetime.utcnow():
                reminder = Reminder(
                    message=f"Reminder: {task.title}",
                    remind_at=remind_dt,
                    type=ReminderType.smart,
                    is_ai_created=True,
                    user_id=current_user.id,
                    task_id=task.id,
                )
                db.add(reminder); db.commit()
        except Exception:
            pass

    bg.add_task(invalidate_analytics, current_user.id)
    return task


@router.post("/prioritize", response_model=PrioritizationResult)
async def prioritize(
    payload: PrioritizationRequest,
    bg: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """AI batch prioritization of selected tasks."""
    if not await check_ai_rate_limit(current_user.id, "prioritize", limit=20):
        raise HTTPException(429, "AI prioritization limit reached (20/day)")

    tasks = db.query(Task).filter(
        Task.id.in_(payload.task_ids),
        Task.owner_id == current_user.id
    ).all()

    if not tasks:
        raise HTTPException(404, "No tasks found")

    task_data = [
        {
            "id": t.id,
            "title": t.title,
            "description": t.description or "",
            "due_date": t.due_date.isoformat() if t.due_date else None,
            "priority": t.priority.value,
            "estimated_hours": t.estimated_hours,
        }
        for t in tasks
    ]

    result = await prioritize_tasks(task_data, payload.context)

    # Update tasks with AI scores
    score_map = {r.task_id: r for r in result.tasks}
    for task in tasks:
        if task.id in score_map:
            task.ai_priority = score_map[task.id].score
            task.ai_reasoning = score_map[task.id].reasoning
    db.commit()

    bg.add_task(_log_ai, db, current_user.id, "prioritize",
                str(payload.task_ids), result.model_dump_json())
    return result


@router.post("/chat", response_model=AIChatResponse)
async def ai_chat(
    payload: AIChatRequest,
    bg: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Conversational AI assistant."""
    if not await check_ai_rate_limit(current_user.id, "chat", limit=100):
        raise HTTPException(429, "AI chat limit reached (100/day)")

    # Build task context
    recent_tasks = db.query(Task).filter(
        Task.owner_id == current_user.id,
        Task.status != TaskStatus.done
    ).order_by(Task.ai_priority.desc()).limit(10).all()

    tasks_summary = "\n".join([
        f"- [{t.status.value}] {t.title} ({t.priority.value})"
        + (f" due {t.due_date.date()}" if t.due_date else "")
        for t in recent_tasks
    ]) if recent_tasks else "No active tasks"

    response = await chat_with_ai(
        payload.messages,
        context=payload.context or "",
        user_tasks_summary=tasks_summary
    )

    bg.add_task(_log_ai, db, current_user.id, "chat",
                payload.messages[-1].content if payload.messages else "",
                response.reply, response.tokens_used)
    return response


@router.post("/smart-reminder/{task_id}")
async def smart_reminder(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Generate AI-suggested reminders for a task."""
    task = db.query(Task).filter(
        Task.id == task_id,
        Task.owner_id == current_user.id
    ).first()
    if not task:
        raise HTTPException(404, "Task not found")

    suggestion = await generate_smart_reminder(
        {
            "title": task.title,
            "description": task.description,
            "due_date": task.due_date.isoformat() if task.due_date else None,
            "estimated_hours": task.estimated_hours,
            "priority": task.priority.value,
        },
        current_user.timezone
    )
    return suggestion


@router.get("/daily-briefing")
async def daily_briefing(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """AI morning briefing for today's tasks."""
    cache_key = f"briefing:{current_user.id}:{datetime.utcnow().date()}"
    cached = await cache_get(cache_key)
    if cached:
        return {"briefing": cached}

    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    today_end   = datetime.utcnow().replace(hour=23, minute=59, second=59)

    tasks = db.query(Task).filter(
        Task.owner_id == current_user.id,
        Task.status != TaskStatus.done,
        Task.due_date.between(today_start, today_end)
    ).all()

    task_data = [{"title": t.title, "priority": t.priority.value,
                  "estimated_hours": t.estimated_hours} for t in tasks]

    briefing = await generate_daily_briefing(task_data)
    await cache_set(cache_key, briefing, ttl_seconds=3600)
    return {"briefing": briefing}