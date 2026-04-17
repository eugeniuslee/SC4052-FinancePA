from pydantic import BaseModel

class FilterResult(BaseModel):
    sms_id: int
    is_relevant: bool
    message_type: str