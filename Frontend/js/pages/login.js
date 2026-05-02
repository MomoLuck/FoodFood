import { validateName, validateUsername, validatePassword } from '../common/validate.js';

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
  tabs.forEach(t => t.classList.toggle('is-active', t.dataset.tab === next));
  nameField.hidden  = next !== 'register';
  loginExtra.hidden = next !== 'login';
  submitLabel.textContent = next === 'register' ? 'Konto erstellen' : 'Anmelden';
  clearErrors();
}

tabs.forEach(t => t.addEventListener('click', () => setMode(t.dataset.tab)));

// --- "angemeldet bleiben" checkbox
checkbox.addEventListener('click', () => checkbox.classList.toggle('is-checked'));

// --- submit -> validieren -> dashboard (mockup-pass)
form.addEventListener('submit', (e) => {
  e.preventDefault();
  clearErrors();
  let ok = true;

  const username = form.username.value.trim();
  const password = form.password.value;

  const userErr = validateUsername(username);
  const passErr = validatePassword(password);
  if (userErr) { showError('username', userErr); ok = false; }
  if (passErr) { showError('password', passErr); ok = false; }

  if (mode === 'register') {
    const name = form.name.value.trim();
    const nameErr = validateName(name);
    if (nameErr) { showError('name', nameErr); ok = false; }
  }

  if (!ok) return;
  location.href = 'dashboard.html';
});
