import os
import re
from html import unescape
from datetime import date
import requests

# --- NASA Service ---
# Provides functions for fetching and caching NASA's Astronomy Picture of the Day (APOD)
NASA_APOD_URL = "https://science.nasa.gov/wp-json/wp/v2/apod-basic/"

# In-memory cache so NASA's API is only called once per day
_apod_cache = {
    "date": None,
    "data": None,
}

def _strip_html(raw_html):
    if not raw_html:
        return ""
    # Replace <br> with spaces, strip all HTML tags
    text = re.sub(r"<br\s*/?>", " ", raw_html)
    text = re.sub(r"<[^>]+>", "", text)
    text = unescape(text)
    # Remove redundant "Explanation:" prefix if present
    text = re.sub(r"^Explanation:\s*", "", text).strip()
    return text

def get_daily_apod():
    today_str = date.today().isoformat()

    # Return cached result if already fetched today
    if _apod_cache["date"] == today_str and _apod_cache["data"]:
        return _apod_cache["data"]

    api_key = os.environ.get("NASA_API_KEY", "DEMO_KEY")

    try:
        response = requests.get(
            NASA_APOD_URL,
            params={"api_key": api_key},
            timeout=15,
        )
        response.raise_for_status()
        payload = response.json()

        # The new NASA endpoint returns a list of recent APOD posts; index 0 is the latest!
        raw = payload[0] if isinstance(payload, list) and len(payload) > 0 else payload

        # In this API format, hdurl holds the direct .jpg image (even for video days, it holds the poster frame)
        image_url = raw.get("hdurl") or raw.get("url")

        cleaned = {
            "title": raw.get("title", "Deep Space Telemetry"),
            "date": raw.get("date", today_str),
            "explanation": _strip_html(raw.get("explanation", "")),
            "media_type": raw.get("media_type", "image"),
            "image_url": image_url,
            "article_url": raw.get("permalink"),
        }

        _apod_cache["date"] = today_str
        _apod_cache["data"] = cleaned
        return cleaned

    except Exception as err:
        raise RuntimeError(f"NASA Subspace Uplink offline: {str(err)}")