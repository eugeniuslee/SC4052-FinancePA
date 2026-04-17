import os
from typing import Optional, Iterable
from google import genai

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

ALLOWED_CATEGORIES = {
    "food",
    "transport",
    "shopping",
    "bills",
    "groceries",
    "entertainment",
    "health",
    "others",
}


def normalize_ai_category(category: str) -> str:
    category = (category or "").strip().lower()

    if category in ALLOWED_CATEGORIES:
        return category

    return "others"


def categorize_with_ai(sms_text: str, merchant: Optional[str] = None) -> str:
    print("[AI] running Gemini...")

    prompt = f"""
You are classifying a bank SMS transaction into ONE personal finance category.

Allowed categories:
- food
- transport
- shopping
- bills
- groceries
- entertainment
- health
- others

Merchant:
{merchant or "Unknown"}

SMS text:
{sms_text}

Instructions:
1. First look at whether this merchant seems familiar as a known business, brand, shop, restaurant, transport operator, supermarket, clinic, entertainment service, or biller.
2. If it looks like a payment to a business or merchant, classify it into the most suitable category.
3. If it looks like a transfer to a person rather than a business, return others.
4. If you are not reasonably confident, return others.
5. Return ONLY one word from this exact list:
food, transport, shopping, bills, groceries, entertainment, health, others
6. Do not explain your answer.
"""

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash-lite",
            contents=prompt
        )

        raw_category = (response.text or "").strip().lower()
        print(f"[AI RESULT RAW] {raw_category}")

        category = normalize_ai_category(raw_category)
        print(f"[AI RESULT NORMALIZED] {category}")

        return category

    except Exception as e:
        print(f"[AI ERROR] {e}")
        return "others"


def categorize_transaction(
    merchant: Optional[str],
    sms_text: Optional[str],
    transaction_type: Optional[str] = None,
    rules: Optional[Iterable] = None,
):
    merchant = (merchant or "").strip()
    sms_text = (sms_text or "").strip()

    print(f"[INPUT] merchant={merchant}, type={transaction_type}")

    if not merchant and not sms_text:
        return "others", "ai"

    merchant_lower = merchant.lower()

    if rules:
        for rule in rules:
            if rule.merchant_keyword.lower() in merchant_lower:
                print(f"[RULE] matched → {rule.category}")
                return rule.category, "rule"

    category = categorize_with_ai(sms_text=sms_text, merchant=merchant)
    return category, "ai"