from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, ForeignKey, Enum as SAEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.database import Base


class ReminderType(str, enum.Enum):
    once      = "once"
    daily     = "daily"
    weekly    = "weekly"
    smart     = "smart"          # AI-scheduled


class Reminder(Base):
    __tablename__ = "reminders"

    id            = Column(Integer, primary_key=True, index=True)
    message       = Column(String(500), nullable=False)
    remind_at     = Column(DateTime, nullable=False, index=True)
    type          = Column(SAEnum(ReminderType), default=ReminderType.once)
    is_sent       = Column(Boolean, default=False)
    is_ai_created = Column(Boolean, default=False)
    snooze_until  = Column(DateTime)
    user_id       = Column(Integer, ForeignKey("users.id"), nullable=False)
    task_id       = Column(Integer, ForeignKey("tasks.id"))
    created_at    = Column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="reminders")
    task = relationship("Task", back_populates="reminders")