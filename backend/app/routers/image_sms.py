import os
import json
import re
from fastapi import APIRouter, UploadFile, File, HTTPException
from google import genai
from google.genai import types

router = APIRouter(prefix="/image-sms", tags=["image-sms"])

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))


def extract_json_object(text: str):
    if not text:
        return None

    cleaned = text.strip()

    # Remove markdown code fences if present
    cleaned = re.sub(r"^```json\s*", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"^```\s*", "", cleaned)
    cleaned = re.sub(r"\s*```$", "", cleaned)

    # Try direct JSON parse first
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        pass

    # Fallback: extract first {...} block
    match = re.search(r"\{.*\}", cleaned, re.DOTALL)
    if match:
        json_text = match.group(0)
        try:
            return json.loads(json_text)
        except json.JSONDecodeError:
            return None

    return None


@router.post("/extract-text")
async def extract_text_from_image(file: UploadFile = File(...)):
    try:
        image_bytes = await file.read()

        if not image_bytes:
            raise HTTPException(status_code=400, detail="Empty image file")

        mime_type = file.content_type or "image/jpeg"

        if not mime_type.startswith("image/"):
            raise HTTPException(status_code=400, detail="Uploaded file must be an image")

        prompt = """
You are extracting finance SMS content from a phone screenshot.

Return your answer as valid JSON only in this exact format:
{
  "sender": "name of bank, institution, or SMS sender if confidently identifiable, otherwise empty string",
  "text": "all full SMS message bodies joined by newline characters"
}

Rules:
- Infer the sender/bank/institution from the screenshot content itself
- Ignore timestamps like "Sun, 29 Mar at 5:42 AM"
- Ignore chat app UI text, headers, buttons, input bars, contact names, and phone status bar text
- Ignore partial old messages that are cut off or incomplete
- Ignore OTP fragments or unrelated messages unless they are fully visible as a complete SMS body
- Keep only the actual message text inside the SMS bubbles
- If there are multiple full SMS messages, join them using newline characters
- Do not explain anything
- Do not wrap the JSON in markdown code fences
- Output JSON only
"""

        image_part = types.Part.from_bytes(
            data=image_bytes,
            mime_type=mime_type,
        )

        response = client.models.generate_content(
            model="gemini-2.5-flash-lite",
            contents=[prompt, image_part],
        )

        raw_output = (response.text or "").strip()
        print(f"[IMAGE OCR RAW OUTPUT] {raw_output}")

        parsed = extract_json_object(raw_output)

        if not parsed:
            raise HTTPException(
                status_code=500,
                detail=f"Invalid JSON returned by AI: {raw_output}"
            )

        sender = (parsed.get("sender") or "").strip()
        text = (parsed.get("text") or "").strip()

        if not text:
            raise HTTPException(status_code=500, detail="No SMS text extracted from image")

        cleaned_lines = []
        for line in text.splitlines():
            stripped = line.strip()
            if stripped:
                cleaned_lines.append(stripped)

        final_text = "\n".join(cleaned_lines)

        return {
            "sender": sender,
            "text": final_text,
        }

    except HTTPException:
        raise
    except Exception as e:
        print(f"[IMAGE OCR ERROR] {e}")
        raise HTTPException(status_code=500, detail=str(e))