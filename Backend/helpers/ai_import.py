import base64
import json
import re
import requests
from html.parser import HTMLParser

# --- prompt der das rezept-JSON zurueckverlangt
SYSTEM_PROMPT = (
    "Du bist ein Rezept-Parser. Extrahiere aus dem gegebenen Inhalt ein Kochrezept. "
    "Antworte AUSSCHLIESSLICH mit einem reinen JSON-Objekt (kein Markdown, kein erklaerender Text). "
    "Felder: title (string), description (kurze beschreibung string), servings (int), "
    "cookTime (minuten, int), level (\"easy\"|\"medium\"|\"hard\"), tags (string[]), "
    "ingredients ([{name, amount (float), unit, category}]), steps (string[]). "
    "Wenn ein feld nicht erkennbar ist, sinnvoll defaulten: title=\"Unbekannt\", servings=2, cookTime=30, level=\"medium\", tags=[]."
)

URL_HINT = "Extrahiere das rezept aus folgendem text:\n\n"
IMG_HINT = "Extrahiere das rezept aus dem angehaengten bild."


# --- HTML -> plaintext (cheap)
class _Stripper(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.skip = 0
    def handle_starttag(self, tag, attrs):
        if tag in ('script','style','nav','footer'):
            self.skip += 1
    def handle_endtag(self, tag):
        if tag in ('script','style','nav','footer') and self.skip > 0:
            self.skip -= 1
    def handle_data(self, data):
        if self.skip == 0:
            t = data.strip()
            if t: self.parts.append(t)

def htmlToText(html):
    s = _Stripper()
    try:
        s.feed(html)
    except Exception:
        return html[:30000]
    txt = ' '.join(s.parts)
    return txt[:30000]


# --- json aus LLM-response extrahieren (mit fallback auf code-block-stripping)
def parseJsonResponse(text):
    text = text.strip()
    # --- ```json ... ``` blocks entfernen
    m = re.search(r'```(?:json)?\s*(.+?)```', text, re.DOTALL)
    if m:
        text = m.group(1).strip()
    # --- erstes { bis letztes } finden (greedy)
    if '{' in text and '}' in text:
        text = text[text.find('{'): text.rfind('}')+1]
    try:
        return json.loads(text)
    except Exception:
        return None


# ==========================================================================
# --- Provider-spezifische API-calls
# ==========================================================================

def _callOpenAI(apiKey, text=None, imageB64=None, mimeType=None):
    """OpenAI gpt-4o (mit optional vision-input)"""
    content = []
    if text:
        content.append({'type': 'text', 'text': URL_HINT + text})
    if imageB64:
        content.append({'type': 'text', 'text': IMG_HINT})
        content.append({'type': 'image_url', 'image_url': {'url': f'data:{mimeType};base64,{imageB64}'}})

    r = requests.post(
        'https://api.openai.com/v1/chat/completions',
        headers={'Authorization': f'Bearer {apiKey}'},
        json={
            'model': 'gpt-4o',
            'messages': [
                {'role': 'system', 'content': SYSTEM_PROMPT},
                {'role': 'user', 'content': content}
            ],
            'response_format': {'type': 'json_object'},
            'temperature': 0.3
        },
        timeout=60
    )
    if r.status_code != 200:
        return None, f'OpenAI {r.status_code}: {r.text[:200]}'
    body = r.json()
    return body['choices'][0]['message']['content'], None


def _callClaude(apiKey, text=None, imageB64=None, mimeType=None):
    """Anthropic Claude Sonnet 4.7"""
    content = []
    if imageB64:
        content.append({'type': 'image', 'source': {'type': 'base64', 'media_type': mimeType, 'data': imageB64}})
        content.append({'type': 'text', 'text': IMG_HINT})
    if text:
        content.append({'type': 'text', 'text': URL_HINT + text})

    r = requests.post(
        'https://api.anthropic.com/v1/messages',
        headers={
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json'
        },
        json={
            'model': 'claude-3-5-sonnet-20241022',
            'max_tokens': 4096,
            'system': SYSTEM_PROMPT,
            'messages': [{'role': 'user', 'content': content}]
        },
        timeout=60
    )
    if r.status_code != 200:
        return None, f'Claude {r.status_code}: {r.text[:200]}'
    body = r.json()
    return body['content'][0]['text'], None


def _callGemini(apiKey, text=None, imageB64=None, mimeType=None):
    """Google Gemini 1.5 Flash"""
    parts = [{'text': SYSTEM_PROMPT}]
    if text:
        parts.append({'text': URL_HINT + text})
    if imageB64:
        parts.append({'text': IMG_HINT})
        parts.append({'inline_data': {'mime_type': mimeType, 'data': imageB64}})

    r = requests.post(
        f'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={apiKey}',
        json={
            'contents': [{'parts': parts}],
            'generationConfig': {'response_mime_type': 'application/json', 'temperature': 0.3}
        },
        timeout=60
    )
    if r.status_code != 200:
        return None, f'Gemini {r.status_code}: {r.text[:200]}'
    body = r.json()
    try:
        return body['candidates'][0]['content']['parts'][0]['text'], None
    except (KeyError, IndexError) as e:
        return None, f'Gemini parse: {e}'


def _callGrok(apiKey, text=None, imageB64=None, mimeType=None):
    """xAI Grok (OpenAI-compatible)"""
    content = []
    if text:
        content.append({'type': 'text', 'text': URL_HINT + text})
    if imageB64:
        content.append({'type': 'text', 'text': IMG_HINT})
        content.append({'type': 'image_url', 'image_url': {'url': f'data:{mimeType};base64,{imageB64}'}})

    r = requests.post(
        'https://api.x.ai/v1/chat/completions',
        headers={'Authorization': f'Bearer {apiKey}'},
        json={
            'model': 'grok-2-vision-1212' if imageB64 else 'grok-2-1212',
            'messages': [
                {'role': 'system', 'content': SYSTEM_PROMPT},
                {'role': 'user', 'content': content}
            ],
            'temperature': 0.3
        },
        timeout=60
    )
    if r.status_code != 200:
        return None, f'Grok {r.status_code}: {r.text[:200]}'
    body = r.json()
    return body['choices'][0]['message']['content'], None


PROVIDERS = {
    'openai': _callOpenAI,
    'claude': _callClaude,
    'gemini': _callGemini,
    'grok':   _callGrok
}


# ==========================================================================
# --- Public entry-points
# ==========================================================================

def importFromUrl(provider, apiKey, url):
    if provider not in PROVIDERS:
        return 103, None
    if not apiKey or not url:
        return 103, None

    # --- URL fetchen
    try:
        r = requests.get(url, timeout=15, headers={'User-Agent': 'Mozilla/5.0 FoodFood/1.0'})
        if r.status_code != 200:
            return 102, {'error': f'URL fetch failed: {r.status_code}'}
        text = htmlToText(r.text)
    except Exception as e:
        return 102, {'error': f'URL fetch error: {e}'}

    # --- LLM call
    raw, err = PROVIDERS[provider](apiKey, text=text)
    if err:
        return 105, {'error': err}
    parsed = parseJsonResponse(raw)
    if not parsed:
        return 105, {'error': 'Konnte LLM-Antwort nicht parsen', 'raw': raw[:500]}
    return 0, parsed


def importFromImage(provider, apiKey, imageBytes, mimeType):
    if provider not in PROVIDERS:
        return 103, None
    if not apiKey or not imageBytes:
        return 103, None

    imageB64 = base64.b64encode(imageBytes).decode()
    raw, err = PROVIDERS[provider](apiKey, imageB64=imageB64, mimeType=mimeType or 'image/jpeg')
    if err:
        return 105, {'error': err}
    parsed = parseJsonResponse(raw)
    if not parsed:
        return 105, {'error': 'Konnte LLM-Antwort nicht parsen', 'raw': raw[:500]}
    return 0, parsed
