import { reportResponse, reportNetworkError } from './backend-status.js';

const API_BASE = '/api';
const TOKEN_KEY = 'ff_token';
const USER_KEY = 'ff_user';

// --- token + user aus localStorage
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

function setAuth(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  if (user && user.language) localStorage.setItem('ff.lang', user.language);
}
function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  for (const k of Object.keys(localStorage)) {
    if (k.startsWith('ff.cache.')) localStorage.removeItem(k);
  }
}

// --- POST /login -> wenn successful -> token + user lokal speichern
export async function login(username, password) {
  let res;
  try {
    res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
  } catch (e) {
    reportNetworkError();
    return { ok: false, error: 'Backend nicht erreichbar' };
  }
  reportResponse(res);
  const data = await res.json().catch(() => ({}));
  if (res.ok) {
    setAuth(data.token, data.user);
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
    setAuth(data.token, data.user);
    return { ok: true };
  }
  return { ok: false, error: data.message || 'Registration failed' };
}

// --- POST /logout -> token cleanup + redirect
export async function logout() {
  const token = getToken();
  if (token) {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + token }
      });
    } catch (e) {}
  }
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
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  let body = options.body;
  if (body && typeof body === 'object' && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers, body });
  } catch (e) {
    reportNetworkError();
    throw e;
  }
  reportResponse(res);
  return res;
}
