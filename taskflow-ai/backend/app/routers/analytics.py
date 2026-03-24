from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from datetime import datetime, timedelta
from collections import defaultdict

from app.database import get_db
from app.models.task import Task, TaskStatus, TaskPriority
from app.models.ai_log import AILog
from app.models.user import User
from app.schemas.analytics import (
    AnalyticsDashboard, ProductivityScore, KanbanStats,
    VelocityPoint, TagCloud
)
from app.services.auth_service import get_current_user
from app.services.redis_service import cache_analytics, get_cached_analytics

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/dashboard", response_model=AnalyticsDashboard)
async def dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Try cache first
    cached = await get_cached_analytics(current_user.id)
    if cached:
        return AnalyticsDashboard(**cached)

    now     = datetime.utcnow()
    week_ago = now - timedelta(days=7)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)

    all_tasks = db.query(Task).filter(Task.owner_id == current_user.id).all()

    # ── Kanban stats ──────────────────────────────────────────────────────
    status_counts = defaultdict(int)
    overdue = 0
    for t in all_tasks:
        status_counts[t.status.value] += 1
        if t.status != TaskStatus.done and t.due_date and t.due_date < now:
            overdue += 1

    done_this_week = sum(
        1 for t in all_tasks
        if t.completed_at and t.completed_at >= week_ago
    )
    created_this_week = sum(
        1 for t in all_tasks
        if t.created_at >= week_ago
    )
    completion_rate = (
        done_this_week / max(1, done_this_week + status_counts["todo"] + status_counts["in_progress"])
    ) * 100

    kanban = KanbanStats(
        backlog=status_counts["backlog"],
        todo=status_counts["todo"],
        in_progress=status_counts["in_progress"],
        review=status_counts["review"],
        done=status_counts["done"],
        overdue=overdue,
        completion_rate=round(completion_rate, 1),
    )

    # ── Velocity (last 14 days) ────────────────────────────────────────────
    velocity = []
    for i in range(13, -1, -1):
        day = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day.replace(hour=23, minute=59, second=59)
        completed = sum(1 for t in all_tasks if t.completed_at and day <= t.completed_at <= day_end)
        created   = sum(1 for t in all_tasks if day <= t.created_at <= day_end)
        hours     = sum(t.actual_hours for t in all_tasks if t.completed_at and day <= t.completed_at <= day_end)
        velocity.append(VelocityPoint(
            date=day.strftime("%Y-%m-%d"),
            completed=completed,
            created=created,
            hours_logged=round(hours, 1),
        ))

    # ── Tag cloud ─────────────────────────────────────────────────────────
    tag_data = defaultdict(lambda: {"total": 0, "done": 0})
    for t in all_tasks:
        if t.tags:
            for tag in t.tags.split(","):
                tag = tag.strip()
                if tag:
                    tag_data[tag]["total"] += 1
                    if t.status == TaskStatus.done:
                        tag_data[tag]["done"] += 1

    top_tags = [
        TagCloud(
            tag=tag,
            count=v["total"],
            completion_rate=round(v["done"] / v["total"] * 100, 1)
        )
        for tag, v in sorted(tag_data.items(), key=lambda x: -x[1]["total"])
    ][:10]

    # ── Productivity score ────────────────────────────────────────────────
    on_time_done = sum(
        1 for t in all_tasks
        if t.completed_at and t.due_date and t.completed_at <= t.due_date
    )
    total_done   = sum(1 for t in all_tasks if t.status == TaskStatus.done)
    on_time_rate = (on_time_done / max(1, total_done)) * 100

    ai_used      = db.query(AILog).filter(AILog.user_id == current_user.id).count()
    streak       = _calculate_streak(all_tasks, now)
    base_score   = min(100.0, (completion_rate * 0.4 + on_time_rate * 0.4 + min(streak * 5, 20)))

    score = ProductivityScore(
        score=round(base_score, 1),
        label="Excellent" if base_score >= 80 else "Good" if base_score >= 60 else "Improving",
        trend=round((completion_rate - 50) / 10, 1),
        breakdown={
            "completion_rate": round(completion_rate, 1),
            "on_time_rate":    round(on_time_rate, 1),
            "streak_bonus":    float(min(streak * 5, 20)),
        }
    )

    avg_hours = sum(t.actual_hours for t in all_tasks if t.status == TaskStatus.done)
    avg_hours = round(avg_hours / max(1, total_done), 1)

    result = AnalyticsDashboard(
        productivity_score=score,
        kanban_stats=kanban,
        velocity=velocity,
        top_tags=top_tags,
        avg_completion_hours=avg_hours,
        focus_time_today=round(sum(
            t.actual_hours for t in all_tasks
            if t.updated_at and t.updated_at >= today_start
        ), 1),
        streak_days=streak,
        ai_suggestions_used=ai_used,
    )

    await cache_analytics(current_user.id, result.model_dump())
    return result


def _calculate_streak(tasks, now: datetime) -> int:
    streak = 0
    for i in range(30):
        day = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day.replace(hour=23, minute=59, second=59)
        if any(t.completed_at and day <= t.completed_at <= day_end for t in tasks):
            streak += 1
        elif i > 0:
            break
    return streak