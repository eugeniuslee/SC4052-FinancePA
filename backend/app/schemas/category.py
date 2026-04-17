from pydantic import BaseModel
from typing import Optional

class CategoryResult(BaseModel):
    sms_id: int
    merchant: Optional[str] = None
    category: str