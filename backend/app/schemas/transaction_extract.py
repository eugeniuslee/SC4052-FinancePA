from pydantic import BaseModel
from typing import Optional

class TransactionExtractResult(BaseModel):
    sms_id: int
    amount: Optional[float] = None
    merchant: Optional[str] = None
    transaction_type: str
    category: Optional[str] = None