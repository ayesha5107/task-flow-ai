from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List

from app.database import get_db
from app.models.reminder import Reminder, ReminderType
from app.models.user import User
from app.services.auth_service import get_current_user
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/api/reminders", tags=["reminders"])


class ReminderCreate(BaseModel):
    message: str
    remind_at: datetime
    type: ReminderType = ReminderType.once
    task_id: Optional[int] = None


class ReminderOut(BaseModel):
    id: int
    message: str
    remind_at: datetime
    type: ReminderType
    is_sent: bool
    is_ai_created: bool
    task_id: Optional[int]
    created_at: datetime

    model_config = {"from_attributes": True}


@router.get("", response_model=List[ReminderOut])
async def list_reminders(
    upcoming_only: bool = True,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    q = db.query(Reminder).filter(Reminder.user_id == current_user.id)
    if upcoming_only:
        q = q.filter(Reminder.remind_at > datetime.utcnow(), Reminder.is_sent == False)
    return q.order_by(Reminder.remind_at).limit(50).all()


@router.post("", response_model=ReminderOut, status_code=201)
async def create_reminder(
    payload: ReminderCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    reminder = Reminder(**payload.model_dump(), user_id=current_user.id)
    db.add(reminder); db.commit(); db.refresh(reminder)
    return reminder


@router.delete("/{reminder_id}", status_code=204)
async def delete_reminder(
    reminder_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    reminder = db.query(Reminder).filter(
        Reminder.id == reminder_id,
        Reminder.user_id == current_user.id
    ).first()
    if not reminder:
        raise HTTPException(404, "Reminder not found")
    db.delete(reminder); db.commit()