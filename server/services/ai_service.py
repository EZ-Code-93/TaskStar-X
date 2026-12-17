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

    url = f"https://googleapis.com{api_key}"
    try:
        response = requests.post(
            url,
            json={"contents": [{"parts": [{"text": prompt}]}]},
            timeout=30,
        )
        response.raise_for_status()
        data = response.json()
        return data["candidates"][0]["content"]["parts"][0]["text"].strip()
    except Exception as e:
        raise RuntimeError(f"Subspace AI uplink failed: {str(e)}")