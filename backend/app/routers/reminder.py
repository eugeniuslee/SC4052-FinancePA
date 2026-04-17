from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.raw_sms import RawSMS
from app.models.reminder import Reminder
from app.schemas.reminder import ReminderResponse
from app.services.reminder_service import extract_reminder_details

router = APIRouter(prefix="/reminders", tags=["reminders"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/{sms_id}", response_model=ReminderResponse)
def create_reminder_from_sms(sms_id: int, db: Session = Depends(get_db)):
    sms = db.query(RawSMS).filter(RawSMS.id == sms_id).first()
    if not sms:
        raise HTTPException(status_code=404, detail="SMS not found")

    if sms.message_type != "bills":
        raise HTTPException(status_code=400, detail="This SMS is not a bill reminder")

    existing_reminder = db.query(Reminder).filter(Reminder.raw_sms_id == sms.id).first()
    if existing_reminder:
        return existing_reminder

    details = extract_reminder_details(sms.message_text)

    new_reminder = Reminder(
        raw_sms_id=sms.id,
        issuer=details["issuer"],
        amount_due=details["amount_due"],
        due_date=details["due_date"],
        reminder_type=details["reminder_type"]
    )

    db.add(new_reminder)
    db.commit()
    db.refresh(new_reminder)

    return new_reminder

@router.get("", response_model=list[ReminderResponse])
def list_reminders(db: Session = Depends(get_db)):
    return db.query(Reminder).all()