from pydantic import BaseModel

class UpdateCategoryRequest(BaseModel):
    category: str