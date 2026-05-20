import { renderSidebar } from '../common/sidebar.js';
import { logout, getUser, requireAuth } from '../common/auth.js';
import { initials } from '../common/name.js';
import { t, applyI18n, getLang, setLang, LANGS, LANG_LABEL } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';
import { getMe, updateProfile, updateUsername, changePassword } from '../common/api.js';
import { showAlert, showConfirm, showToast } from '../common/dialog.js';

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
  setUnitsSegmented(currentUser.unitSystem || 'metric');
  document.getElementById('ai-provider').value   = currentUser.aiProvider || '';
  document.getElementById('ai-key').value        = currentUser.aiApiKey || '';
  populateModelOptions(currentUser.aiProvider, currentUser.aiModel);
}

// --- model-liste pro provider (vision-faehig wo image-import gebraucht)
const AI_MODELS = {
  openai: [
    { v: 'gpt-4o',          label: 'gpt-4o (vision, default)' },
    { v: 'gpt-4o-mini',     label: 'gpt-4o-mini (günstig, vision)' },
    { v: 'gpt-4-turbo',     label: 'gpt-4-turbo' },
    { v: 'o1-mini',         label: 'o1-mini (reasoning, kein vision)' }
  ],
  claude: [
    { v: 'claude-sonnet-4-6',          label: 'Claude Sonnet 4.6 (default)' },
    { v: 'claude-haiku-4-5-20251001',  label: 'Claude Haiku 4.5 (schnell)' },
    { v: 'claude-opus-4-7',            label: 'Claude Opus 4.7' },
    { v: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet (älter)' }
  ],
  gemini: [
    { v: 'gemini-2.0-flash',      label: 'Gemini 2.0 Flash (default)' },
    { v: 'gemini-2.0-flash-lite', label: 'Gemini 2.0 Flash-Lite' },
    { v: 'gemini-2.5-flash',      label: 'Gemini 2.5 Flash' },
    { v: 'gemini-2.5-pro',        label: 'Gemini 2.5 Pro' },
    { v: 'gemini-1.5-flash-002',  label: 'Gemini 1.5 Flash (legacy)' }
  ],
  grok: [
    { v: 'grok-2-vision-1212', label: 'Grok 2 Vision (default für bild)' },
    { v: 'grok-2-1212',        label: 'Grok 2 (text)' },
    { v: 'grok-3',             label: 'Grok 3' }
  ]
};
function populateModelOptions(provider, savedModel) {
  const sel = document.getElementById('ai-model');
  sel.innerHTML = '';
  const models = AI_MODELS[provider];
  if (!models) {
    sel.disabled = true;
    sel.innerHTML = '<option value="">erst provider wählen</option>';
    return;
  }
  sel.disabled = false;
  models.forEach((m, i) => {
    const opt = document.createElement('option');
    opt.value = m.v;
    opt.textContent = m.label;
    if (m.v === savedModel) opt.selected = true;
    sel.appendChild(opt);
  });
  // --- wenn nix saved: erstes als default
  if (!savedModel) sel.selectedIndex = 0;
}
document.getElementById('ai-provider').addEventListener('change', (e) => {
  populateModelOptions(e.target.value, null);
});

// --- abmelden
document.getElementById('logout-btn').addEventListener('click', logout);

// --- passwort-change modal (statt collapse-card)
const pwModal = document.getElementById('pw-modal');
function openPwModal()  { pwModal.hidden = false; setTimeout(() => document.getElementById('old-pw').focus(), 60); }
function closePwModal() {
  pwModal.hidden = true;
  document.getElementById('old-pw').value = '';
  document.getElementById('new-pw').value = '';
}
document.getElementById('open-pw-btn').addEventListener('click', openPwModal);
document.getElementById('pw-close-btn').addEventListener('click', closePwModal);
document.getElementById('pw-cancel-btn').addEventListener('click', closePwModal);
pwModal.addEventListener('click', (e) => { if (e.target === pwModal) closePwModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pwModal.hidden) closePwModal(); });

// --- konto wirklich loeschen (zwei-stufige bestaetigung)
document.getElementById('delete-account-btn').addEventListener('click', async () => {
  const ok1 = await showConfirm(t('profile.dataMgmt.confirm') || 'Wirklich? Alle Daten werden gelöscht.', { danger: true, confirmLabel: t('common.delete') || 'Löschen' });
  if (!ok1) return;
  const ok2 = await showConfirm(t('profile.dataMgmt.confirmFinal') || 'Endgültig?', { danger: true, confirmLabel: t('common.delete') || 'Löschen' });
  if (!ok2) return;
  const { deleteAccount } = await import('../common/api.js');
  const r = await deleteAccount();
  if (!r.ok) { await showAlert(r.error, 'Fehler'); return; }
  // --- localStorage komplett wegputzen + login
  Object.keys(localStorage).forEach(k => { if (k.startsWith('ff_') || k.startsWith('ff.')) localStorage.removeItem(k); });
  location.href = '/';
});

// --- tab-switch mit url-hash (damit sprach-reload nicht auf Konto zurueckspringt)
const tabs  = document.querySelectorAll('.profile-tabs .tab');
const panes = document.querySelectorAll('.pane');
function activateTab(name) {
  if (!name) return;
  tabs.forEach(x => x.classList.toggle('is-active', x.dataset.pane === name));
  panes.forEach(p => p.hidden = p.dataset.pane !== name);
  if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
}
tabs.forEach(tab => tab.addEventListener('click', () => activateTab(tab.dataset.pane)));
// --- initial-tab aus url-hash, sonst default 'konto'
activateTab((location.hash || '#konto').slice(1));

// --- konto speichern (name + username); username separat weil unique-index
document.getElementById('save-account-btn').addEventListener('click', async () => {
  const newName     = document.getElementById('acc-name').value.trim();
  const newUsername = document.getElementById('acc-username').value.trim();

  if (newName && newName !== currentUser.name) {
    const r = await updateProfile({ name: newName });
    if (!r.ok) { await showAlert(r.error, 'Fehler'); return; }
  }
  if (newUsername && newUsername !== currentUser.username) {
    const r = await updateUsername(newUsername);
    if (!r.ok) { await showAlert(r.error, 'Fehler'); return; }
  }

  await refreshLocalUser();
  showToast('Gespeichert');
});

// --- localStorage user-cache mit fresh-data ueberschreiben (inkl. unitSystem)
async function refreshLocalUser() {
  const fresh = await getMe();
  if (!fresh.ok || !fresh.data) return;
  const u = fresh.data;
  localStorage.setItem('ff_user', JSON.stringify({
    _id:        u._id,
    username:   u.username,
    name:       u.name,
    language:   u.language   || 'de',
    unitSystem: u.unitSystem || 'metric'
  }));
  currentUser = u;
  renderHeader(currentUser);
}

// --- passwort aendern (mit verify des alten) — im modal
document.getElementById('save-pw-btn').addEventListener('click', async () => {
  const oldPw = document.getElementById('old-pw').value;
  const newPw = document.getElementById('new-pw').value;
  if (!oldPw || !newPw) { await showAlert('Beide Passwort-Felder ausfüllen', 'Fehlende Eingabe'); return; }
  const r = await changePassword(oldPw, newPw);
  if (!r.ok) { await showAlert(r.error, 'Fehler'); return; }
  closePwModal();
  showToast('Passwort geändert');
});

// --- segmented control fuer metric/imperial
const unitsSeg = document.getElementById('pref-units-segmented');
function setUnitsSegmented(value) {
  unitsSeg.querySelectorAll('[data-value]').forEach(b => b.classList.toggle('is-active', b.dataset.value === value));
}
function getUnitsSegmented() {
  const active = unitsSeg.querySelector('.is-active');
  return active ? active.dataset.value : 'metric';
}
unitsSeg.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-value]');
  if (btn) setUnitsSegmented(btn.dataset.value);
});

// --- praeferenzen speichern (units, language)
document.getElementById('save-prefs-btn').addEventListener('click', async () => {
  const changes = {
    unitSystem: getUnitsSegmented(),
    language:   getLang()
  };
  const r = await updateProfile(changes);
  if (!r.ok) { await showAlert(r.error, 'Fehler'); return; }
  await refreshLocalUser();
  showToast('Präferenzen gespeichert');
});

// --- KI-Einstellungen speichern (provider + model + key, alle ins backend user-doc)
document.getElementById('save-ai-btn').addEventListener('click', async () => {
  const changes = {
    aiProvider: document.getElementById('ai-provider').value,
    aiModel:    document.getElementById('ai-model').value,
    aiApiKey:   document.getElementById('ai-key').value
  };
  const r = await updateProfile(changes);
  if (!r.ok) { await showAlert(r.error, 'Fehler'); return; }
  await refreshLocalUser();
  showToast('KI-Einstellungen gespeichert');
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
  if (!btn) return;
  // --- hash setzen damit nach dem reload wieder die Praeferenzen-tab aktiv ist
  history.replaceState(null, '', '#praef');
  setLang(btn.dataset.lang);
});

loadMe();
applyI18n();
pageReady();
