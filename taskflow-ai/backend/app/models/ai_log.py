from sqlalchemy import Column, Integer, String, DateTime, Text, Float, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class AILog(Base):
    __tablename__ = "ai_logs"

    id           = Column(Integer, primary_key=True, index=True)
    action       = Column(String(60), nullable=False)  # parse_task | prioritize | suggest | chat
    input_text   = Column(Text)
    output_text  = Column(Text)
    tokens_used  = Column(Integer, default=0)
    latency_ms   = Column(Float)
    model        = Column(String(60))
    user_id      = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at   = Column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="ai_logs")