from sqlalchemy import Column, Integer, String, Float, DateTime
from datetime import datetime
from app.core.database import Base

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    raw_sms_id = Column(Integer, nullable=True)
    merchant = Column(String, nullable=True)
    amount = Column(Float, nullable=False)
    currency = Column(String, default="SGD")
    transaction_type = Column(String, nullable=True)
    category = Column(String, nullable=True)
    category_source = Column(String, nullable=True, default="ai")
    transaction_date = Column(DateTime, default=datetime.utcnow)