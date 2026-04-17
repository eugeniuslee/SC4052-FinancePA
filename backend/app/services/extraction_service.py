import re
from datetime import datetime


def parse_transaction_datetime(message_text: str):
    patterns = [
        (r"\bon\s+(\d{1,2}/\d{1,2}/\d{2,4})\s+(\d{1,2}:\d{2})", "%d/%m/%y %H:%M"),
        (r"\bon\s+(\d{1,2}/\d{1,2}/\d{4})\s+(\d{1,2}:\d{2})", "%d/%m/%Y %H:%M"),
        (r"\b(\d{1,2}\s+[A-Z]{3})\s+(\d{1,2}:\d{2})", "%d %b %H:%M"),
    ]

    current_year = datetime.now().year

    for pattern, fmt in patterns:
        match = re.search(pattern, message_text, re.IGNORECASE)
        if match:
            date_part = match.group(1).strip()
            time_part = match.group(2).strip()

            try:
                if fmt == "%d %b %H:%M":
                    parsed = datetime.strptime(f"{date_part} {time_part}", fmt)
                    parsed = parsed.replace(year=current_year)
                    return parsed

                return datetime.strptime(f"{date_part} {time_part}", fmt)
            except ValueError:
                continue

    return None


def extract_card_transaction(message_text: str):
    amount = None
    merchant = None

    amount_match = re.search(
        r"(?:SGD|S\$)\s?(\d+(?:\.\d+)?)",
        message_text,
        re.IGNORECASE,
    )
    if amount_match:
        amount = float(amount_match.group(1))

    merchant_patterns = [
        r"\bby\s+(.+?)\s+on\s+\d{1,2}/\d{1,2}/\d{2,4}(?:\s+\d{1,2}:\d{2})?",
        r"\bto\s+(.+?)\s+on\s+\d{1,2}\s+[A-Z]{3}",
        r"\bto\s+(.+?)\s+on\s+\d{1,2}/\d{1,2}/\d{2,4}(?:\s+\d{1,2}:\d{2})?",
    ]

    for pattern in merchant_patterns:
        merchant_match = re.search(pattern, message_text, re.IGNORECASE)
        if merchant_match:
            merchant = merchant_match.group(1).strip()
            break

    transaction_date = parse_transaction_datetime(message_text)

    return {
        "amount": amount,
        "merchant": merchant,
        "transaction_type": "card_payment",
        "transaction_date": transaction_date,
    }


def extract_bank_transfer(message_text: str):
    amount_match = re.search(
        r"(?:S\$|SGD\s?)(\d+(?:\.\d+)?)",
        message_text,
        re.IGNORECASE,
    )
    recipient_match = re.search(
        r"to\s+(.+?)(?:\s*\(|,|\son\s+\d{1,2}\s+[A-Z][a-z]{2}|\s+\d{1,2}\s+[A-Z][a-z]{2})",
        message_text,
        re.IGNORECASE,
    )

    amount = float(amount_match.group(1)) if amount_match else None
    merchant = recipient_match.group(1).strip() if recipient_match else None
    transaction_date = parse_transaction_datetime(message_text)

    return {
        "amount": amount,
        "merchant": merchant,
        "transaction_type": "bank_transfer",
        "transaction_date": transaction_date,
    }