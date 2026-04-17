from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.transaction import Transaction
from app.schemas.transaction import TransactionResponse
from app.schemas.update_category import UpdateCategoryRequest

router = APIRouter(prefix="/transactions", tags=["transactions"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.put("/{transaction_id}/category", response_model=TransactionResponse)
def update_transaction_category(transaction_id: int, body: UpdateCategoryRequest, db: Session = Depends(get_db)):
    tx = db.query(Transaction).filter(Transaction.id == transaction_id).first()

    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")

    allowed_categories = [
        "food",
        "transport",
        "shopping",
        "bills",
        "groceries",
        "entertainment",
        "health",
        "others",
    ]

    if body.category not in allowed_categories:
        raise HTTPException(status_code=400, detail="Invalid category")

    tx.category = body.category
    tx.category_source = "manual"

    db.commit()
    db.refresh(tx)
    return tx