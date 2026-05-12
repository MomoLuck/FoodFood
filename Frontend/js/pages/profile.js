import { renderSidebar } from '../common/sidebar.js';
import { logout, getUser, requireAuth } from '../common/auth.js';
import { initials } from '../common/name.js';
import { applyI18n, getLang, setLang, LANGS, LANG_LABEL } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';

if (!requireAuth()) throw new Error('redirecting');
const user = getUser();

renderSidebar(null);

// --- header aus user-daten
document.getElementById('profile-avatar').textContent  = initials(user.name);
document.getElementById('profile-name').textContent    = user.name;
document.getElementById('profile-username').textContent = user.username;
document.getElementById('acc-name').value     = user.name;
document.getElementById('acc-username').value = user.username;

// --- abmelden (mockup -> zurueck zum login)
document.getElementById('logout-btn').addEventListener('click', logout);

// --- tab-wechsel: passenden pane einblenden, andere ausblenden
const tabs  = document.querySelectorAll('.profile-tabs .tab');
const panes = document.querySelectorAll('.pane');

tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(x => x.classList.toggle('is-active', x === tab));
    panes.forEach(p => p.hidden = p.dataset.pane !== tab.dataset.pane);
  });
});

// --- checkbox-toggle
document.querySelectorAll('[data-checkbox]').forEach(cb => {
  cb.addEventListener('click', () => cb.classList.toggle('is-checked'));
});

// --- sprach-switcher: pillen je sprache, klick speichert + reload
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

applyI18n();
pageReady();
