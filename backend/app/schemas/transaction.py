from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class TransactionResponse(BaseModel):
    id: int
    raw_sms_id: Optional[int] = None
    merchant: Optional[str] = None
    amount: float
    currency: str
    transaction_type: Optional[str] = None
    category: Optional[str] = None
    category_source: Optional[str] = None
    transaction_date: datetime

    class Config:
        from_attributes = True