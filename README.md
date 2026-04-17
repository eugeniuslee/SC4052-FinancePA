# FinancePA

FinancePA is an SC4052 Cloud Computing course project implementing a finance-focused Personal Assistant-as-a-Service (PAaaS). It processes raw bank SMS messages into structured transactions, reminders, and spending summaries.

## Features

- SMS text input
- Screenshot-based SMS extraction
- SMS filtering by type
- Transaction detail extraction
- Spending categorization
- Reminder tracking for bills
- Dashboard with spending insights
- Rule learning from user corrections

## Tech Stack

### Backend
- FastAPI
- SQLAlchemy
- SQLite
- Python

### Frontend
- React
- Vite
- Tailwind CSS

## Project Structure

- `backend/` - API, services, models, and database logic
- `frontend/` - React frontend
- `docs/report/` - final report
- `docs/slides/` - presentation slides

## Setup

### Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload