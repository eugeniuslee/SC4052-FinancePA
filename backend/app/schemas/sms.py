from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class SMSCreate(BaseModel):
    sender: Optional[str] = None
    message_text: str

class SMSResponse(BaseModel):
    id: int
    sender: Optional[str] = None
    message_text: str
    received_at: datetime
    is_processed: bool
    is_relevant: Optional[bool] = None
    message_type: Optional[str] = None

    class Config:
        from_attributes = True