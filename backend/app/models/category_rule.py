from sqlalchemy import Column, Integer, String
from app.core.database import Base

class CategoryRule(Base):
    __tablename__ = "category_rules"

    id = Column(Integer, primary_key=True, index=True)
    merchant_keyword = Column(String, nullable=False, unique=True)
    category = Column(String, nullable=False)