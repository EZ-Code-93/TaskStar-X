import os
import requests
# --- AI Service ---
# Provides functions for generating AI responses using different providers
def generate_ai_response(prompt):
    provider = os.environ.get("AI_PROVIDER", "ollama").lower()

    if provider == "ollama":
        return _call_ollama(prompt)
    elif provider == "gemini":
        return _call_gemini(prompt)
    else:
        raise RuntimeError(f"Unsupported AI_PROVIDER: {provider}")
# Calls the Ollama API to generate a response based on the prompt
def _call_ollama(prompt):
    model = os.environ.get("OLLAMA_MODEL", "llama3.2")
    url = os.environ.get("OLLAMA_URL", "http://localhost:11434/api/generate")

    try:
        response = requests.post(
            url,
            json={
                "model": model,
                "prompt": prompt,
                "stream": False,
            },
            timeout=45,
        )
        response.raise_for_status()
        data = response.json()
        return data.get("response", "").strip()
    except requests.exceptions.ConnectionError:
        raise RuntimeError(
            "Onboard Computer offline: Could not connect to local Ollama on port 11434. Make sure Ollama is running."
        )
    except Exception as e:
        raise RuntimeError(f"Onboard Computer processing error: {str(e)}")

# Calls the Gemini API to generate a response based on the prompt
def _call_gemini(prompt):
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("Missing GEMINI_API_KEY in environment variables.")

    model = os.environ.get("GEMINI_MODEL", "gemini-3.8-flash")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

    try:
        response = requests.post(
            url,
            # The key goes in a header, never in the URL, so it can't leak through error messages or logs
            headers={"x-goog-api-key": api_key},
            json={"contents": [{"parts": [{"text": prompt}]}]},
            timeout=45,
        )
        response.raise_for_status()
        data = response.json()
    except requests.exceptions.Timeout:
        raise RuntimeError("Subspace AI uplink timed out. Please try again.")
    except requests.exceptions.HTTPError as e:
        status = e.response.status_code
        # Full details go to the Flask terminal; the user sees a short message
        print(f"Gemini API error {status}: {e.response.text[:500]}")
        if status == 429:
            raise RuntimeError("Subspace AI uplink is at its usage limit. Please try again later.")
        raise RuntimeError(f"Subspace AI uplink failed (error {status}).")
    except requests.exceptions.RequestException as e:
        print(f"Gemini connection error: {type(e).__name__}")
        raise RuntimeError("Subspace AI uplink offline: could not reach Gemini.")

    # Gemini can return no text, for example when a response is blocked by its safety filters
    candidates = data.get("candidates") or [{}]
    parts = candidates[0].get("content", {}).get("parts", [])
    text = "".join(part.get("text", "") for part in parts if not part.get("thought")).strip()
    if not text:
        raise RuntimeError("Subspace AI uplink returned an empty response. Try rewording your question.")
    return text