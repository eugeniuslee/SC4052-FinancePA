import re
from datetime import datetime

def extract_reminder_details(message_text: str):
    text = message_text

    amount_match = re.search(r"(?:S\$|SGD\s?)(\d+(?:\.\d+)?)", text, re.IGNORECASE)
    due_date_match = re.search(
        r"due on (\d{1,2}\s+[A-Z][a-z]{2}(?:\s+\d{4})?)",
        text,
        re.IGNORECASE
    )
    issuer_match = re.search(r"\b(DBS|POSB|UOB|OCBC|Citibank|Maybank)\b", text, re.IGNORECASE)

    amount_due = float(amount_match.group(1)) if amount_match else None
    issuer = issuer_match.group(1) if issuer_match else None

    due_date = None
    if due_date_match:
        date_str = due_date_match.group(1)
        try:
            if re.search(r"\d{4}$", date_str):
                due_date = datetime.strptime(date_str, "%d %b %Y").date()
            else:
                due_date = datetime.strptime(
                    f"{date_str} {datetime.now().year}",
                    "%d %b %Y"
                ).date()
        except ValueError:
            due_date = None

    return {
        "issuer": issuer,
        "amount_due": amount_due,
        "due_date": due_date,
        "reminder_type": "card_bill_due"
    }