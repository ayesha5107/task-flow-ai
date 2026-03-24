from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id             = Column(Integer, primary_key=True, index=True)
    email          = Column(String(255), unique=True, index=True, nullable=False)
    full_name      = Column(String(120), nullable=False)
    hashed_password= Column(String(255), nullable=False)
    avatar_url     = Column(String(500))
    timezone       = Column(String(60), default="UTC")
    ai_credits     = Column(Integer, default=1000)   # daily AI usage credits
    preferences    = Column(Text)                    # JSON string
    is_active      = Column(Boolean, default=True)
    is_verified    = Column(Boolean, default=False)
    created_at     = Column(DateTime, server_default=func.now())
    updated_at     = Column(DateTime, server_default=func.now(), onupdate=func.now())

    tasks     = relationship("Task",     back_populates="owner",  cascade="all, delete-orphan")
    projects  = relationship("Project",  back_populates="owner",  cascade="all, delete-orphan")
    reminders = relationship("Reminder", back_populates="user",   cascade="all, delete-orphan")
    ai_logs   = relationship("AILog",    back_populates="user",   cascade="all, delete-orphan")