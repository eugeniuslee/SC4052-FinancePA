from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.raw_sms import RawSMS
from app.models.transaction import Transaction
from app.models.reminder import Reminder
from app.schemas.sms import SMSCreate, SMSResponse

router = APIRouter(prefix="/sms", tags=["sms"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/upload", response_model=SMSResponse)
def upload_sms(sms: SMSCreate, db: Session = Depends(get_db)):
    new_sms = RawSMS(sender=sms.sender, message_text=sms.message_text)
    db.add(new_sms)
    db.commit()
    db.refresh(new_sms)
    return new_sms


@router.get("", response_model=list[SMSResponse])
def list_sms(db: Session = Depends(get_db)):
    return db.query(RawSMS).all()


@router.get("/{sms_id}", response_model=SMSResponse)
def get_sms(sms_id: int, db: Session = Depends(get_db)):
    sms = db.query(RawSMS).filter(RawSMS.id == sms_id).first()
    if not sms:
        raise HTTPException(status_code=404, detail="SMS not found")
    return sms


@router.delete("/{sms_id}")
def delete_sms(sms_id: int, db: Session = Depends(get_db)):
    sms = db.query(RawSMS).filter(RawSMS.id == sms_id).first()

    if not sms:
        raise HTTPException(status_code=404, detail="SMS not found")

    transactions = db.query(Transaction).filter(Transaction.raw_sms_id == sms_id).all()
    for txn in transactions:
        db.delete(txn)

    reminders = db.query(Reminder).filter(Reminder.raw_sms_id == sms_id).all()
    for reminder in reminders:
        db.delete(reminder)

    db.delete(sms)
    db.commit()

    return {"message": "SMS and related data deleted"}