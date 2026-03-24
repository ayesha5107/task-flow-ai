from sqlalchemy import (Column, Integer, String, Boolean, DateTime, Text,
                         Float, ForeignKey, Enum as SAEnum)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.database import Base


class TaskStatus(str, enum.Enum):
    backlog    = "backlog"
    todo       = "todo"
    in_progress= "in_progress"
    review     = "review"
    done       = "done"


class TaskPriority(str, enum.Enum):
    critical = "critical"
    high     = "high"
    medium   = "medium"
    low      = "low"


class Task(Base):
    __tablename__ = "tasks"

    id              = Column(Integer, primary_key=True, index=True)
    title           = Column(String(255), nullable=False)
    description     = Column(Text)
    status          = Column(SAEnum(TaskStatus), default=TaskStatus.todo, index=True)
    priority        = Column(SAEnum(TaskPriority), default=TaskPriority.medium, index=True)
    ai_priority     = Column(Float, default=0.5)       # AI-computed 0–1 score
    ai_reasoning    = Column(Text)                      # AI explanation for priority
    tags            = Column(String(500))               # comma-separated
    due_date        = Column(DateTime)
    estimated_hours = Column(Float, default=1.0)
    actual_hours    = Column(Float, default=0.0)
    position        = Column(Integer, default=0)        # ordering within column
    is_ai_created   = Column(Boolean, default=False)
    natural_language_input = Column(Text)               # original NL input
    completion_pct  = Column(Integer, default=0)
    recurrence      = Column(String(60))                # daily/weekly/monthly
    owner_id        = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    project_id      = Column(Integer, ForeignKey("projects.id"), index=True)
    parent_id       = Column(Integer, ForeignKey("tasks.id"))   # subtasks
    created_at      = Column(DateTime, server_default=func.now())
    updated_at      = Column(DateTime, server_default=func.now(), onupdate=func.now())
    completed_at    = Column(DateTime)

    owner     = relationship("User",    back_populates="tasks")
    project   = relationship("Project", back_populates="tasks")
    reminders = relationship("Reminder",back_populates="task",  cascade="all, delete-orphan")
    subtasks  = relationship("Task",    back_populates="parent")
    parent    = relationship("Task",    back_populates="subtasks", remote_side="Task.id")


class Project(Base):
    __tablename__ = "projects"

    id          = Column(Integer, primary_key=True, index=True)
    name        = Column(String(120), nullable=False)
    description = Column(Text)
    color       = Column(String(7), default="#6366f1")   # hex
    emoji       = Column(String(8), default="📋")
    owner_id    = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at  = Column(DateTime, server_default=func.now())
    updated_at  = Column(DateTime, server_default=func.now(), onupdate=func.now())

    owner = relationship("User",  back_populates="projects")
    tasks = relationship("Task",  back_populates="project")