from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.raw_sms import RawSMS
from app.schemas.filter import FilterResult
from app.services.filter_service import classify_sms

router = APIRouter(prefix="/filter", tags=["filter"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/{sms_id}", response_model=FilterResult)
def filter_sms(sms_id: int, db: Session = Depends(get_db)):
    sms = db.query(RawSMS).filter(RawSMS.id == sms_id).first()
    if not sms:
        raise HTTPException(status_code=404, detail="SMS not found")

    is_relevant, message_type = classify_sms(sms.message_text)

    sms.is_relevant = is_relevant
    sms.message_type = message_type
    sms.is_processed = True

    db.commit()
    db.refresh(sms)

    return FilterResult(
        sms_id=sms.id,
        is_relevant=sms.is_relevant,
        message_type=sms.message_type
    )