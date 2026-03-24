from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.models.task import TaskPriority


class NLTaskInput(BaseModel):
    text: str                           # "Remind me to review PR by tomorrow 3pm"
    project_id: Optional[int] = None


class AITaskResult(BaseModel):
    title: str
    description: Optional[str] = None
    priority: TaskPriority
    due_date: Optional[str] = None      # ISO string
    estimated_hours: float
    tags: Optional[str] = None
    reminder_at: Optional[str] = None
    reasoning: str


class PrioritizationRequest(BaseModel):
    task_ids: List[int]
    context: Optional[str] = None       # user-provided context


class PrioritizedTask(BaseModel):
    task_id: int
    score: float                        # 0.0 – 1.0
    reasoning: str
    suggested_due_date: Optional[str] = None


class PrioritizationResult(BaseModel):
    tasks: List[PrioritizedTask]
    summary: str


class ChatMessage(BaseModel):
    role: str                           # "user" | "assistant"
    content: str


class AIChatRequest(BaseModel):
    messages: List[ChatMessage]
    context: Optional[str] = None      # current tasks summary


class AIChatResponse(BaseModel):
    reply: str
    action: Optional[str] = None        # create_task | update_task | etc.
    data: Optional[dict] = None
    tokens_used: int


class SmartReminderRequest(BaseModel):
    task_id: int
    context: Optional[str] = None