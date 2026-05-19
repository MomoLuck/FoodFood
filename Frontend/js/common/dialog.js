// --- custom alert / confirm modal. ersetzt die haesslichen browser-native ones.
//     showAlert(msg) -> Promise<void>
//     showConfirm(msg, {danger}) -> Promise<bool>

let dialogEl = null;

function ensureDialog() {
  if (dialogEl) return dialogEl;
  dialogEl = document.createElement('div');
  dialogEl.className = 'modal-overlay ff-dialog';
  dialogEl.hidden = true;
  dialogEl.innerHTML = `
    <div class="modal-card">
      <div class="modal-head">
        <h2 class="serif" data-dlg-title></h2>
      </div>
      <div class="modal-body" data-dlg-body></div>
      <div class="modal-actions">
        <button class="btn ghost" type="button" data-dlg-cancel>Abbrechen</button>
        <button class="btn primary" type="button" data-dlg-confirm>OK</button>
      </div>
    </div>
  `;
  document.body.appendChild(dialogEl);
  return dialogEl;
}

function _showDialog({ title, message, confirmLabel = 'OK', cancelLabel = 'Abbrechen', cancellable = true, danger = false }) {
  const el = ensureDialog();
  el.querySelector('[data-dlg-title]').textContent = title || '';
  el.querySelector('[data-dlg-body]').textContent  = message || '';

  const cancelBtn  = el.querySelector('[data-dlg-cancel]');
  const confirmBtn = el.querySelector('[data-dlg-confirm]');
  cancelBtn.textContent  = cancelLabel;
  confirmBtn.textContent = confirmLabel;
  cancelBtn.hidden = !cancellable;
  confirmBtn.className = 'btn ' + (danger ? 'danger' : 'primary');

  el.hidden = false;

  return new Promise(resolve => {
    function cleanup(result) {
      el.hidden = true;
      cancelBtn.onclick  = null;
      confirmBtn.onclick = null;
      el.onclick = null;
      document.removeEventListener('keydown', onKey);
      resolve(result);
    }
    function onKey(e) {
      if (e.key === 'Escape' && cancellable) { e.preventDefault(); cleanup(false); }
      else if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); cleanup(true); }
    }
    cancelBtn.onclick  = () => cleanup(false);
    confirmBtn.onclick = () => cleanup(true);
    el.onclick = (e) => { if (e.target === el && cancellable) cleanup(false); };
    document.addEventListener('keydown', onKey);
    setTimeout(() => confirmBtn.focus(), 50);
  });
}

export function showAlert(message, title = 'Hinweis') {
  return _showDialog({ title, message, cancellable: false, confirmLabel: 'OK' });
}

export function showConfirm(message, { title = 'Bestätigen', confirmLabel = 'Ja', cancelLabel = 'Abbrechen', danger = false } = {}) {
  return _showDialog({ title, message, confirmLabel, cancelLabel, danger, cancellable: true });
}

// --- mini-toast fuer success-flashes (kein blocking dialog)
let toastEl = null;
export function showToast(message, type = 'success') {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'ff-toast';
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = message;
  toastEl.dataset.type = type;
  toastEl.classList.remove('is-visible');
  // --- force reflow damit die transition re-triggert
  void toastEl.offsetWidth;
  toastEl.classList.add('is-visible');
  clearTimeout(toastEl._t);
  toastEl._t = setTimeout(() => toastEl.classList.remove('is-visible'), 2400);
}
