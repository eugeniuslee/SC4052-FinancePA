from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.raw_sms import RawSMS
from app.schemas.transaction_extract import TransactionExtractResult
from app.services.extraction_service import extract_card_transaction, extract_bank_transfer

router = APIRouter(prefix="/extract", tags=["extract"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/{sms_id}", response_model=TransactionExtractResult)
def extract_transaction(sms_id: int, db: Session = Depends(get_db)):
    sms = db.query(RawSMS).filter(RawSMS.id == sms_id).first()
    if not sms:
        raise HTTPException(status_code=404, detail="SMS not found")

    if sms.message_type == "bank_transfer":
        result = extract_bank_transfer(sms.message_text)
    elif sms.message_type == "card_payment":
        result = extract_card_transaction(sms.message_text)
    else:
        raise HTTPException(
            status_code=400,
            detail="This SMS type does not support transaction extraction"
        )

    return TransactionExtractResult(
        sms_id=sms.id,
        amount=result["amount"],
        merchant=result["merchant"],
        transaction_type=result["transaction_type"],
        category=None
    )