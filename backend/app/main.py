from pathlib import Path
from dotenv import load_dotenv

env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.database import Base, engine
from app.models.raw_sms import RawSMS
from app.models.transaction import Transaction
from app.models.reminder import Reminder
from app.models.category_rule import CategoryRule

from app.routers.sms import router as sms_router
from app.routers.filter import router as filter_router
from app.routers.extract import router as extract_router
from app.routers.categorize import router as categorize_router
from app.routers.transaction import router as transaction_router
from app.routers.summary import router as summary_router
from app.routers.reminder import router as reminder_router
from app.routers.category_rules import router as category_rules_router
from app.routers.update_category import router as update_category_router
from app.routers.image_sms import router as image_sms_router

app = FastAPI(title="Finance PAaaS API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)

app.include_router(sms_router)
app.include_router(filter_router)
app.include_router(extract_router)
app.include_router(categorize_router)
app.include_router(transaction_router)
app.include_router(summary_router)
app.include_router(reminder_router)
app.include_router(category_rules_router)
app.include_router(update_category_router)
app.include_router(image_sms_router)

@app.get("/")
def root():
    return {"message": "Finance PAaaS backend is running"}

@app.get("/health")
def health_check():
    return {"status": "ok"}