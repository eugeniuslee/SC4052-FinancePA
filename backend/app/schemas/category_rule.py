from pydantic import BaseModel

class CategoryRuleCreate(BaseModel):
    merchant_keyword: str
    category: str

class CategoryRuleResponse(BaseModel):
    id: int
    merchant_keyword: str
    category: str

    class Config:
        from_attributes = True