import { validateName, validateUsername, validatePassword } from '../common/validate.js';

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

// --- submit -> validieren (login = nur username, register = alles) -> dashboard (mockup-pass)
form.addEventListener('submit', (e) => {
  e.preventDefault();
  clearErrors();
  let ok = true;

  const username = form.username.value.trim();
  const userErr = validateUsername(username);
  if (userErr) { showError('username', userErr); ok = false; }

  if (mode === 'register') {
    const name = form.name.value.trim();
    const password = form.password.value;
    const nameErr = validateName(name);
    const passErr = validatePassword(password);
    if (nameErr) { showError('name', nameErr); ok = false; }
    if (passErr) { showError('password', passErr); ok = false; }
  }

  if (!ok) return;
  location.href = 'dashboard.html';
});
