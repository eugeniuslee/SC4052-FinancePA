from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.transaction import Transaction
from app.schemas.summary import SummaryResponse

router = APIRouter(prefix="/summary", tags=["summary"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.get("", response_model=SummaryResponse)
def get_summary(db: Session = Depends(get_db)):
    transactions = db.query(Transaction).all()

    summary = {
        "total_spent": 0.0,
        "transaction_count": len(transactions),
        "food": 0.0,
        "transport": 0.0,
        "shopping": 0.0,
        "bills": 0.0,
        "groceries": 0.0,
        "entertainment": 0.0,
        "health": 0.0,
        "others": 0.0,
    }

    for tx in transactions:
        summary["total_spent"] += tx.amount
        if tx.category in summary:
            summary[tx.category] += tx.amount
        else:
            summary["others"] += tx.amount

    return SummaryResponse(**summary)