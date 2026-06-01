import { validateName, validateUsername, validatePassword } from '../common/validate.js';
import { login as loginUser, register as registerUser, isAuthed } from '../common/auth.js';
import { t, getLang, applyI18n } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';
import { initCommunityFeed } from '../common/community-feed.js';

// --- schon eingeloggt? direkt durch zum dashboard, sonst landing + community-feed mounten
if (isAuthed()) {
  location.href = 'dashboard';
} else {
  initCommunityFeed();
  applyI18n();
  // --- page-nudge: kurz nach load 90px runter peek'en und zurueck -> suggeriert "geht unten weiter"
  // --- nur wenn user noch nicht selbst gescrollt hat + prefers-reduced-motion off
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduced) {
    setTimeout(() => {
      if (window.scrollY > 4) return;
      window.scrollTo({ top: 90, behavior: 'smooth' });
      setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 700);
    }, 900);
  }
}

// --- 3d-avocado folgt dem mauszeiger horizontal
const viewer = document.querySelector('.auth-3d');
if (viewer) {
  window.addEventListener('mousemove', (e) => {
    const x = (e.clientX / window.innerWidth - 0.5) * 2;
    viewer.cameraOrbit = `${-x * 90}deg 75deg auto`;
  });
}

const form        = document.getElementById('authform');
const tabs        = document.querySelectorAll('[data-tab]');
const nameField   = document.getElementById('field-name');
const loginExtra  = document.getElementById('login-extra');
const submitLabel = document.getElementById('submit-label');
const checkbox    = document.querySelector('[data-checkbox]');

let mode = 'login';

// --- error helpers
function showError(field, msg) {
  const wrap = document.getElementById('field-' + field);
  const out  = wrap.querySelector('.field-error');
  out.textContent = msg || '';
  wrap.classList.toggle('has-error', !!msg);
}
function clearErrors() {
  ['name', 'username', 'password'].forEach(f => showError(f, null));
}

// --- tab wechsel -> name-feld + login-extra umschalten
function setMode(next) {
  mode = next;
  tabs.forEach(tab => tab.classList.toggle('is-active', tab.dataset.tab === next));
  nameField.hidden  = next !== 'register';
  loginExtra.hidden = next !== 'login';
  submitLabel.textContent = next === 'register' ? t('login.submit.register') : t('login.submit.login');
  clearErrors();
}

tabs.forEach(tab => tab.addEventListener('click', () => setMode(tab.dataset.tab)));

// --- "angemeldet bleiben" checkbox
checkbox.addEventListener('click', () => checkbox.classList.toggle('is-checked'));

// --- submit -> validieren -> backend call -> dashboard oder error
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors();
  let ok = true;

  const username = form.username.value.trim();
  const password = form.password.value;
  const userErr = validateUsername(username);
  if (userErr) { showError('username', userErr); ok = false; }
  if (!password) { showError('password', 'Passwort eingeben'); ok = false; }

  if (mode === 'register') {
    const name = form.name.value.trim();
    const nameErr = validateName(name);
    const passErr = validatePassword(password);
    if (nameErr) { showError('name', nameErr); ok = false; }
    if (passErr) { showError('password', passErr); ok = false; }
    if (!ok) return;

    const result = await registerUser(name, username, password, getLang());
    if (result.ok) location.href = 'dashboard';
    else showError('username', result.error);
  } else {
    if (!ok) return;
    const result = await loginUser(username, password);
    if (result.ok) location.href = 'dashboard';
    else showError('password', result.error);
  }
});
pageReady();
