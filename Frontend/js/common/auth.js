import { reportResponse, reportNetworkError } from './backend-status.js';

const API_BASE = '/api';
const USER_KEY = 'ff_user';

// --- token im httpOnly-cookie (fuer JS unsichtbar), client merkt sich nur das user-objekt
export function getUser() {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}
// --- "eingeloggt?" = haben wir ein user-objekt. echte pruefung macht serverseitig das cookie
export function isAuthed() {
  return !!getUser();
}

function setAuth(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  if (user && user.language) localStorage.setItem('ff.lang', user.language);
}
function clearAuth() {
  localStorage.removeItem(USER_KEY);
  for (const k of Object.keys(localStorage)) {
    if (k.startsWith('ff.cache.')) localStorage.removeItem(k);
  }
}

// --- POST /login -> user lokal, token als httpOnly-cookie vom server
export async function login(username, password, remember = true) {
  let res;
  try {
    res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, remember })
    });
  } catch (e) {
    reportNetworkError();
    return { ok: false, error: 'Backend nicht erreichbar' };
  }
  reportResponse(res);
  const data = await res.json().catch(() => ({}));
  if (res.ok) {
    setAuth(data.user);
    return { ok: true };
  }
  return { ok: false, error: data.message || 'Login failed' };
}

// --- POST /register -> backend macht session + einloggen
export async function register(name, username, password, language) {
  let res;
  try {
    res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, username, password, language })
    });
  } catch (e) {
    reportNetworkError();
    return { ok: false, error: 'Backend nicht erreichbar' };
  }
  reportResponse(res);
  const data = await res.json().catch(() => ({}));
  if (res.ok) {
    setAuth(data.user);
    return { ok: true };
  }
  return { ok: false, error: data.message || 'Registration failed' };
}

// --- POST /logout -> backend loescht session + cookie (cookie wird automatisch mitgeschickt)
export async function logout() {
  try {
    await fetch(`${API_BASE}/auth/logout`, { method: 'POST', credentials: 'same-origin' });
  } catch (e) {}
  clearAuth();
  location.href = '/';
}

export function requireAuth() {
  if (!isAuthed()) {
    location.href = '/';
    return false;
  }
  return true;
}

export async function apiFetch(path, options = {}) {
  // --- auth laeuft ueber das httpOnly-cookie -> credentials mitschicken, kein Authorization-header mehr
  const headers = { ...(options.headers || {}) };
  let body = options.body;
  if (body && typeof body === 'object' && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers, body, credentials: 'same-origin' });
  } catch (e) {
    reportNetworkError();
    throw e;
  }
  reportResponse(res);
  // --- session ungueltig/abgelaufen (kein/altes cookie): lokalen user verwerfen + zur anmeldung
  if (res.status === 401) {
    clearAuth();
    if (location.pathname !== '/') location.href = '/';
  }
  return res;
}
