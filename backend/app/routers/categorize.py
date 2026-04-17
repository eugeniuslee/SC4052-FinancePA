from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.raw_sms import RawSMS
from app.models.transaction import Transaction
from app.models.category_rule import CategoryRule
from app.schemas.category import CategoryResult
from app.services.extraction_service import extract_card_transaction, extract_bank_transfer
from app.services.ai_categorization_service import categorize_transaction

router = APIRouter(prefix="/categorize", tags=["categorize"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/{sms_id}", response_model=CategoryResult)
def categorize_sms(sms_id: int, db: Session = Depends(get_db)):
    sms = db.query(RawSMS).filter(RawSMS.id == sms_id).first()
    if not sms:
        raise HTTPException(status_code=404, detail="SMS not found")

    existing_transaction = db.query(Transaction).filter(Transaction.raw_sms_id == sms.id).first()
    if existing_transaction:
        return CategoryResult(
            sms_id=sms.id,
            merchant=existing_transaction.merchant,
            category=existing_transaction.category
        )

    if sms.message_type == "bank_transfer":
        extracted = extract_bank_transfer(sms.message_text)
    else:
        extracted = extract_card_transaction(sms.message_text)

    merchant = extracted["merchant"]
    amount = extracted["amount"]
    transaction_type = extracted["transaction_type"]
    transaction_date = extracted.get("transaction_date")

    rules = db.query(CategoryRule).all()

    category, category_source = categorize_transaction(
        merchant=merchant,
        sms_text=sms.message_text,
        transaction_type=transaction_type,
        rules=rules
    )

    new_transaction = Transaction(
        raw_sms_id=sms.id,
        merchant=merchant,
        amount=amount if amount is not None else 0.0,
        currency="SGD",
        transaction_type=transaction_type,
        category=category,
        category_source=category_source,
        transaction_date=transaction_date
    )

    db.add(new_transaction)
    db.commit()
    db.refresh(new_transaction)

    return CategoryResult(
        sms_id=sms.id,
        merchant=merchant,
        category=category
    )