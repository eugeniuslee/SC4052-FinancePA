from sqlalchemy import Column, Integer, String, Float, DateTime
from datetime import datetime
from app.core.database import Base

class Reminder(Base):
    __tablename__ = "reminders"

    id = Column(Integer, primary_key=True, index=True)
    raw_sms_id = Column(Integer, nullable=True)
    issuer = Column(String, nullable=True)
    amount_due = Column(Float, nullable=True)
    due_date = Column(DateTime, nullable=True)
    reminder_type = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)