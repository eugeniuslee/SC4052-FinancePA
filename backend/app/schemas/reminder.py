from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class ReminderResponse(BaseModel):
    id: int
    raw_sms_id: Optional[int] = None
    issuer: Optional[str] = None
    amount_due: Optional[float] = None
    due_date: Optional[datetime] = None
    reminder_type: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True