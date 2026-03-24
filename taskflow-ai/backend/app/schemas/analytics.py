from pydantic import BaseModel
from typing import List, Dict, Optional


class ProductivityScore(BaseModel):
    score: float                      # 0–100
    label: str
    trend: float                      # % change from last week
    breakdown: Dict[str, float]


class KanbanStats(BaseModel):
    backlog: int
    todo: int
    in_progress: int
    review: int
    done: int
    overdue: int
    completion_rate: float            # % completed this week


class VelocityPoint(BaseModel):
    date: str
    completed: int
    created: int
    hours_logged: float


class TagCloud(BaseModel):
    tag: str
    count: int
    completion_rate: float


class AnalyticsDashboard(BaseModel):
    productivity_score: ProductivityScore
    kanban_stats: KanbanStats
    velocity: List[VelocityPoint]
    top_tags: List[TagCloud]
    avg_completion_hours: float
    focus_time_today: float
    streak_days: int
    ai_suggestions_used: int