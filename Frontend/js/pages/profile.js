import { renderSidebar } from '../common/sidebar.js';
import { logout, getUser, requireAuth } from '../common/auth.js';
import { initials } from '../common/name.js';
import { applyI18n, getLang, setLang, LANGS, LANG_LABEL } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';
import { getMe, updateProfile, updateUsername, changePassword } from '../common/api.js';

if (!requireAuth()) throw new Error('redirecting');
renderSidebar(null);

const localUser = getUser() || {};
let currentUser = localUser;

// --- header befuellen
function renderHeader(u) {
  document.getElementById('profile-avatar').textContent  = initials(u.name || '');
  document.getElementById('profile-name').textContent    = u.name || '—';
  document.getElementById('profile-username').textContent = u.username || '—';
  document.getElementById('acc-name').value     = u.name || '';
  document.getElementById('acc-username').value = u.username || '';
}
renderHeader(localUser);

// --- vollstaendigen user inkl. preferences vom backend holen
async function loadMe() {
  const res = await getMe();
  if (!res.ok || !res.data) return;
  currentUser = res.data;
  renderHeader(currentUser);
  document.getElementById('pref-servings').value = currentUser.defaultServings || 4;
  document.getElementById('pref-units').value    = currentUser.unitSystem || 'metric';
  document.getElementById('ai-provider').value   = currentUser.aiProvider || '';
  document.getElementById('ai-key').value        = currentUser.aiApiKey || '';
}

// --- abmelden
document.getElementById('logout-btn').addEventListener('click', logout);

// --- tab-switch
const tabs  = document.querySelectorAll('.profile-tabs .tab');
const panes = document.querySelectorAll('.pane');
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(x => x.classList.toggle('is-active', x === tab));
    panes.forEach(p => p.hidden = p.dataset.pane !== tab.dataset.pane);
  });
});

// --- konto speichern (name + username); username separat weil unique-index
document.getElementById('save-account-btn').addEventListener('click', async () => {
  const newName     = document.getElementById('acc-name').value.trim();
  const newUsername = document.getElementById('acc-username').value.trim();

  if (newName && newName !== currentUser.name) {
    const r = await updateProfile({ name: newName });
    if (!r.ok) { alert(r.error); return; }
  }
  if (newUsername && newUsername !== currentUser.username) {
    const r = await updateUsername(newUsername);
    if (!r.ok) { alert(r.error); return; }
  }

  // --- localStorage user-cache aktualisieren damit greeting/initials matched
  const fresh = await getMe();
  if (fresh.ok && fresh.data) {
    localStorage.setItem('ff_user', JSON.stringify({
      _id: fresh.data._id, username: fresh.data.username, name: fresh.data.name,
      language: fresh.data.language || 'de'
    }));
    currentUser = fresh.data;
    renderHeader(currentUser);
  }
  alert('Gespeichert');
});

// --- passwort aendern (mit verify des alten)
document.getElementById('save-pw-btn').addEventListener('click', async () => {
  const oldPw = document.getElementById('old-pw').value;
  const newPw = document.getElementById('new-pw').value;
  if (!oldPw || !newPw) { alert('Beide Passwort-Felder ausfüllen'); return; }
  const r = await changePassword(oldPw, newPw);
  if (!r.ok) { alert(r.error); return; }
  document.getElementById('old-pw').value = '';
  document.getElementById('new-pw').value = '';
  alert('Passwort geändert');
});

// --- praeferenzen speichern (servings, units, language)
document.getElementById('save-prefs-btn').addEventListener('click', async () => {
  const changes = {
    defaultServings: parseInt(document.getElementById('pref-servings').value, 10),
    unitSystem:      document.getElementById('pref-units').value,
    language:        getLang()
  };
  const r = await updateProfile(changes);
  if (!r.ok) { alert(r.error); return; }
  alert('Präferenzen gespeichert');
});

// --- AI-key speichern
document.getElementById('save-ai-btn').addEventListener('click', async () => {
  const changes = {
    aiProvider: document.getElementById('ai-provider').value,
    aiApiKey:   document.getElementById('ai-key').value
  };
  const r = await updateProfile(changes);
  if (!r.ok) { alert(r.error); return; }
  alert('KI-Provider + Key gespeichert');
});

// --- sprach-switcher (lokal + reload via setLang)
const switcher = document.getElementById('lang-switcher');
const current  = getLang();
switcher.innerHTML = LANGS.map(l => `
  <button type="button" class="lang-pill ${l === current ? 'is-active' : ''}" data-lang="${l}">
    <span class="lang-code">${l.toUpperCase()}</span>
    <span class="lang-name">${LANG_LABEL[l]}</span>
  </button>
`).join('');
switcher.addEventListener('click', e => {
  const btn = e.target.closest('[data-lang]');
  if (btn) setLang(btn.dataset.lang);
});

loadMe();
applyI18n();
pageReady();
