import os
from google import genai

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))


def classify_sms_with_ai(message_text: str):
    prompt = f"""
Classify this SMS into exactly one of these labels:
- card_payment
- bank_transfer
- bills
- others

Rules:
- card_payment = completed card spending / card charge / card transaction already made
- bank_transfer = PayNow / bank transfer / payment transfer to merchant or person
- bills = bill due / amount due / payment due / reminder to pay / credit card statement due
- others = OTP, promotions, security alerts, transfer-limit notices, account notices, marketing, or anything not meant to become a transaction or reminder

Important:
- If the SMS is about money that needs to be paid in the future, classify it as bills
- If it says amount due or due date, classify it as bills
- Return only one label and nothing else

SMS:
{message_text}
"""

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash-lite",
            contents=prompt,
        )

        label = (response.text or "").strip().lower()
        print(f"[FILTER AI RESULT] {label}")

        if label == "card_payment":
            return True, "card_payment"
        if label == "bank_transfer":
            return True, "bank_transfer"
        if label == "bills":
            return True, "bills"

        return False, "others"

    except Exception as e:
        print(f"[FILTER AI ERROR] {e}")
        return False, "others"


def classify_sms(message_text: str):
    text = message_text.lower()

    # Check bills first
    if (
        "bill" in text
        or "amount due" in text
        or "due on" in text
        or "due date" in text
        or "payment due" in text
    ):
        return True, "bills"

    if "paynow" in text or "nets scan & pay" in text or "a/c ending" in text:
        return True, "bank_transfer"

    if (
        ("card ending" in text or "card txn" in text or "credit card" in text)
        and ("was completed" in text or "there was a charge" in text or "txn of" in text)
    ):
        return True, "card_payment"

    return classify_sms_with_ai(message_text)