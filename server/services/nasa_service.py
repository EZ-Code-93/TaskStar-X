import os
from datetime import date
import requests

NASA_APOD_URL = "https://nasa.gov"

# In-memory cache so NASA's API is only called once per day. Limit is 30 requests per hour for DEMO_KEY
_apod_cache = {
    "date": None,
    "data": None,
}

def get_daily_apod():
    today_str = date.today().isoformat()

    # Return cached result if already fetched today
    if _apod_cache["date"] == today_str and _apod_cache["data"]:
        return _apod_cache["data"]

    api_key = os.environ.get("NASA_API_KEY", "DEMO_KEY")

    try:
        response = requests.get(
            NASA_APOD_URL,
            params={"api_key": api_key, "thumbs": True},
            timeout=15,
        )
        response.raise_for_status()
        raw = response.json()

        # If today's APOD is a video, fall back to its thumbnail_url
        media_type = raw.get("media_type", "image")
        image_url = raw.get("url") if media_type == "image" else raw.get("thumbnail_url")

        cleaned = {
            "title": raw.get("title", "Deep Space Telemetry"),
            "date": raw.get("date", today_str),
            "explanation": raw.get("explanation", ""),
            "media_type": media_type,
            "image_url": image_url,
            "hdurl": raw.get("hdurl"),
            "copyright": raw.get("copyright"),
        }

        _apod_cache["date"] = today_str
        _apod_cache["data"] = cleaned
        return cleaned

    except requests.exceptions.RequestException as err:
        raise RuntimeError(f"NASA Subspace Uplink offline: {str(err)}")