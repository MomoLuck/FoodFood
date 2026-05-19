import base64
import io
import json
import os
import re
import uuid
import requests
from html.parser import HTMLParser
from urllib.parse import urljoin
from PIL import Image, ImageOps

# --- prompt der das rezept-JSON zurueckverlangt
SYSTEM_PROMPT = (
    "Du bist ein Rezept-Parser. Extrahiere aus dem gegebenen Inhalt ein Kochrezept. "
    "Antworte AUSSCHLIESSLICH mit einem reinen JSON-Objekt (kein Markdown, kein erklaerender Text). "
    "Felder: "
    "title (string), "
    "description (kurze beschreibung string), "
    "servings (int), "
    "cookTime (minuten, int), "
    "level (\"easy\"|\"medium\"|\"hard\"), "
    "tags (string[] — JEDES TAG IST EIN EINZELNES WORT, kein \"Rezept\"/\"Rezepte\" anhaengen. "
    "Z.B. NICHT \"Pizzateig Rezept\" sondern \"Pizzateig\". Nicht \"Pasta Rezepte\" sondern \"Pasta\". "
    "Es sind eh alles rezepte, das wort ist redundant.), "
    "ingredients ([{name, amount (float), unit, category, group (optional string, "
    "z.B. \"für Knoblauchbutter\" oder \"für Soße\" wenn das rezept zutaten in untergruppen aufteilt. "
    "Wenn keine gruppierung erkennbar: leer lassen oder weglassen.)}]), "
    "steps ([{title (string, kurzer schritt-titel z.B. \"Vorbereitung\", \"Anbraten\", \"Servieren\" — max 3 worte), "
    "text (string, der eigentliche schritt-beschreibung)}], "
    "image_url (string, absolute URL des HAUPTBILDS vom rezept aus dem source-content — z.B. das hero-foto vom rezept-artikel. "
    "Nur wenn ein eindeutiges rezept-bild erkennbar ist; sonst weglassen. Nicht stock-photos oder werbebanner!). "
    "Wenn EINZELNE felder nicht erkennbar sind, sinnvoll defaulten: servings=2, cookTime=30, level=\"medium\", tags=[]. "
    "ABER: Wenn der inhalt GAR KEIN kochrezept ist (z.b. nachrichtenartikel, blog-post ohne rezept, foto von einem hund, leere seite, etc.) "
    "ODER wenn du wirklich nicht genug erkennen kannst um ein nuetzliches rezept zurueckzugeben, "
    "returne stattdessen AUSSCHLIESSLICH: {\"error\": \"Kein Rezept erkannt\"} mit optionalem detail-feld {\"error\":\"...\",\"detail\":\"<kurze begruendung>\"}. "
    "Kein title=\"Unbekannt\"-fallback in dem fall."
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

# --- default-modelle pro provider (fallback wenn kein user-model)
DEFAULT_MODELS = {
    'openai': 'gpt-4o',
    'claude': 'claude-sonnet-4-6',
    'gemini': 'gemini-2.0-flash',
    'grok':   'grok-2-vision-1212'
}

def _callOpenAI(apiKey, model, text=None, imageB64=None, mimeType=None):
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
            'model': model or DEFAULT_MODELS['openai'],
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


def _callClaude(apiKey, model, text=None, imageB64=None, mimeType=None):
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
            'model': model or DEFAULT_MODELS['claude'],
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


def _callGemini(apiKey, model, text=None, imageB64=None, mimeType=None):
    parts = [{'text': SYSTEM_PROMPT}]
    if text:
        parts.append({'text': URL_HINT + text})
    if imageB64:
        parts.append({'text': IMG_HINT})
        parts.append({'inline_data': {'mime_type': mimeType, 'data': imageB64}})

    m = model or DEFAULT_MODELS['gemini']
    r = requests.post(
        f'https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={apiKey}',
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


def _callGrok(apiKey, model, text=None, imageB64=None, mimeType=None):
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
            'model': model or DEFAULT_MODELS['grok'],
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

# --- hero-image aus html extrahieren: prioritaet JSON-LD Recipe.image > og:image > twitter:image
def _extractStructuredImage(html, baseUrl):
    if not html: return None

    # --- JSON-LD: schema.org Recipe.image (string | list | {url})
    def _digImage(node):
        if not node: return None
        if isinstance(node, str): return node
        if isinstance(node, list):
            for x in node:
                u = _digImage(x)
                if u: return u
            return None
        if isinstance(node, dict):
            # --- ist's selbst eine recipe?
            t = node.get('@type')
            isRecipe = (t == 'Recipe') or (isinstance(t, list) and 'Recipe' in t)
            if isRecipe and 'image' in node:
                img = node['image']
                if isinstance(img, str): return img
                if isinstance(img, list) and img: return img[0] if isinstance(img[0], str) else img[0].get('url')
                if isinstance(img, dict): return img.get('url') or img.get('@id')
            # --- in @graph oder sonstigen children weitersuchen
            for k in ('@graph', 'mainEntity', 'mainEntityOfPage'):
                if k in node:
                    u = _digImage(node[k])
                    if u: return u
        return None

    for m in re.finditer(r'<script[^>]+type\s*=\s*["\']application/ld\+json["\'][^>]*>(.*?)</script>',
                         html, re.DOTALL | re.IGNORECASE):
        try:
            data = json.loads(m.group(1).strip())
        except Exception:
            continue
        img = _digImage(data)
        if img:
            return urljoin(baseUrl, img)

    # --- og:image (most reliable fallback)
    m = re.search(r'<meta[^>]+property\s*=\s*["\']og:image(:secure_url)?["\'][^>]*content\s*=\s*["\']([^"\']+)["\']',
                  html, re.IGNORECASE)
    if not m:
        m = re.search(r'<meta[^>]+content\s*=\s*["\']([^"\']+)["\'][^>]*property\s*=\s*["\']og:image(:secure_url)?["\']',
                      html, re.IGNORECASE)
    if m:
        url = m.group(2) if 'property' in m.group(0).split('content')[0] else m.group(1)
        return urljoin(baseUrl, url)

    # --- twitter:image
    m = re.search(r'<meta[^>]+name\s*=\s*["\']twitter:image["\'][^>]*content\s*=\s*["\']([^"\']+)["\']',
                  html, re.IGNORECASE)
    if m:
        return urljoin(baseUrl, m.group(1))

    return None


UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'Frontend', 'uploads'))
MAX_IMG_EDGE = 1200
MAX_IMG_BYTES = 8 * 1024 * 1024

# --- bild von externem URL downloaden, durch die gleiche pipeline wie /uploadimage jagen, lokalen pfad zurueck
def _downloadAndSaveImage(imageUrl):
    if not isinstance(imageUrl, str) or not imageUrl.startswith(('http://', 'https://')):
        return None
    try:
        r = requests.get(imageUrl, timeout=20, stream=True,
                         headers={'User-Agent': 'Mozilla/5.0 FoodFood/1.0'})
        if r.status_code != 200:
            return None
        # --- size cap
        cl = r.headers.get('Content-Length')
        if cl and int(cl) > MAX_IMG_BYTES:
            return None
        data = r.content[:MAX_IMG_BYTES]
        img = Image.open(io.BytesIO(data))
        img = ImageOps.exif_transpose(img)
        img.thumbnail((MAX_IMG_EDGE, MAX_IMG_EDGE))
        if img.mode in ('P', 'RGBA'):
            img = img.convert('RGB')
        os.makedirs(UPLOAD_DIR, exist_ok=True)
        filename = f'{uuid.uuid4().hex}.webp'
        img.save(os.path.join(UPLOAD_DIR, filename), 'WEBP', quality=82, method=6)
        return f'/uploads/{filename}'
    except Exception as e:
        print(f'ai-import image fetch failed: {e}')
        return None


def _checkLLMError(parsed):
    """LLM kann {"error": "..."} returnen wenn input kein rezept. -> raise als (106, detail)"""
    if isinstance(parsed, dict) and 'error' in parsed and 'title' not in parsed:
        return 106, {'error': parsed.get('error', 'Kein Rezept erkannt'),
                     'detail': parsed.get('detail', '')}
    return None


def importFromUrl(provider, apiKey, url, model=None):
    if provider not in PROVIDERS:
        return 103, None
    if not apiKey or not url:
        return 103, None

    # --- URL fetchen
    try:
        r = requests.get(url, timeout=15, headers={'User-Agent': 'Mozilla/5.0 FoodFood/1.0'})
        if r.status_code != 200:
            return 102, {'error': f'URL fetch failed: {r.status_code}'}
        html = r.text
        text = htmlToText(html)
    except Exception as e:
        return 102, {'error': f'URL fetch error: {e}'}

    # --- HERO-IMAGE aus HTML extrahieren (JSON-LD Recipe / og:image) - das ist reliable, LLM raet sonst oft daneben
    structuredImage = _extractStructuredImage(html, url)

    # --- LLM call
    raw, err = PROVIDERS[provider](apiKey, model, text=text)
    if err:
        return 105, {'error': err}
    parsed = parseJsonResponse(raw)
    if not parsed:
        return 105, {'error': 'Konnte LLM-Antwort nicht parsen', 'raw': raw[:500]}
    # --- LLM sagt: kein rezept erkannt
    notRecipe = _checkLLMError(parsed)
    if notRecipe: return notRecipe

    # --- bild-priorisierung: structured (og:image / JSON-LD) > LLM-guess
    finalImageUrl = structuredImage or parsed.get('image_url')
    if finalImageUrl:
        local = _downloadAndSaveImage(finalImageUrl)
        if local:
            parsed['image_url'] = local
        else:
            parsed.pop('image_url', None)
    else:
        parsed.pop('image_url', None)
    return 0, parsed


def importFromImage(provider, apiKey, imageBytes, mimeType, model=None):
    if provider not in PROVIDERS:
        return 103, None
    if not apiKey or not imageBytes:
        return 103, None

    imageB64 = base64.b64encode(imageBytes).decode()
    raw, err = PROVIDERS[provider](apiKey, model, imageB64=imageB64, mimeType=mimeType or 'image/jpeg')
    if err:
        return 105, {'error': err}
    parsed = parseJsonResponse(raw)
    if not parsed:
        return 105, {'error': 'Konnte LLM-Antwort nicht parsen', 'raw': raw[:500]}
    notRecipe = _checkLLMError(parsed)
    if notRecipe: return notRecipe
    return 0, parsed
