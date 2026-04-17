from pydantic import BaseModel

class SummaryResponse(BaseModel):
    total_spent: float
    transaction_count: int
    food: float
    transport: float
    shopping: float
    bills: float
    groceries: float
    entertainment: float
    health: float
    others: float