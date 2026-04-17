from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, Float
from datetime import datetime

from app.core.database import Base


class RawSMS(Base):
    __tablename__ = "raw_sms"

    id = Column(Integer, primary_key=True, index=True)
    sender = Column(String, nullable=True)
    message_text = Column(Text, nullable=False)
    received_at = Column(DateTime, default=datetime.utcnow)
    is_processed = Column(Boolean, default=False)
    is_relevant = Column(Boolean, default=False)
    message_type = Column(String, nullable=True)
    confidence_score = Column(Float, nullable=True)