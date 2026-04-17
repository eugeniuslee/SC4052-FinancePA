from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.category_rule import CategoryRule
from app.schemas.category_rule import CategoryRuleCreate, CategoryRuleResponse

router = APIRouter(prefix="/category-rules", tags=["category-rules"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("", response_model=CategoryRuleResponse)
def create_category_rule(rule: CategoryRuleCreate, db: Session = Depends(get_db)):
    merchant_keyword = rule.merchant_keyword.strip()
    category = rule.category.strip().lower()

    if not merchant_keyword:
        raise HTTPException(status_code=400, detail="merchant_keyword is required")

    allowed_categories = [
        "food",
        "transport",
        "shopping",
        "bills",
        "groceries",
        "entertainment",
        "health",
        "others",
    ]

    if category not in allowed_categories:
        raise HTTPException(status_code=400, detail="Invalid category")

    existing_rule = db.query(CategoryRule).filter(
        CategoryRule.merchant_keyword == merchant_keyword
    ).first()

    if existing_rule:
        existing_rule.category = category
        db.commit()
        db.refresh(existing_rule)
        return existing_rule

    new_rule = CategoryRule(
        merchant_keyword=merchant_keyword,
        category=category
    )
    db.add(new_rule)
    db.commit()
    db.refresh(new_rule)
    return new_rule


@router.get("", response_model=list[CategoryRuleResponse])
def list_category_rules(db: Session = Depends(get_db)):
    return db.query(CategoryRule).order_by(CategoryRule.id.desc()).all()