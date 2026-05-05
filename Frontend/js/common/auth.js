// --- API-Base: gleicher origin wie die seite, nginx proxied /api/ -> backend
const API_BASE = '/api';
const TOKEN_KEY = 'ff_token';
const USER_KEY = 'ff_user';

// --- token + user aus localStorage lesen
export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
export function getUser() {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}
export function isAuthed() {
  return !!getToken();
}

// --- intern: nach login/register speichern bzw. nach logout wegputzen
function setAuth(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}
function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

// --- POST /login -> bei erfolg token + user lokal merken
export async function login(username, password) {
  let res;
  try {
    res = await fetch(`${API_BASE}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
  } catch (e) {
    return { ok: false, error: 'Backend nicht erreichbar' };
  }
  const data = await res.json().catch(() => ({}));
  if (res.ok) {
    setAuth(data.token, data.user);
    return { ok: true };
  }
  return { ok: false, error: data.message || 'Login failed' };
}

// --- POST /register -> backend macht direkt session, gleich eingeloggt
export async function register(name, username, password, language) {
  let res;
  try {
    res = await fetch(`${API_BASE}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, username, password, language })
    });
  } catch (e) {
    return { ok: false, error: 'Backend nicht erreichbar' };
  }
  const data = await res.json().catch(() => ({}));
  if (res.ok) {
    setAuth(data.token, data.user);
    return { ok: true };
  }
  return { ok: false, error: data.message || 'Registration failed' };
}

// --- POST /logout (token-invalidierung server-seitig) + lokales cleanup + redirect
export async function logout() {
  const token = getToken();
  if (token) {
    try {
      await fetch(`${API_BASE}/logout`, {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + token }
      });
    } catch (e) { /* netzfehler ignorieren, lokal cleanen reicht */ }
  }
  clearAuth();
  location.href = 'index.html';
}

// --- guard fuer protected pages: kein token -> zurueck zum login
export function requireAuth() {
  if (!isAuthed()) {
    location.href = 'index.html';
    return false;
  }
  return true;
}

// --- fetch-wrapper der bearer-header automatisch mitschickt
//     body als object -> wird zu JSON. FormData (z.b. upload) bleibt unangetastet.
export async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  let body = options.body;
  if (body && typeof body === 'object' && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  return fetch(`${API_BASE}${path}`, { ...options, headers, body });
}
