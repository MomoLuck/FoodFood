// --- backend-down overlay
//     fetch wirft -> server/netz weg. 502/503/504 -> flask dahinter down

const API_BASE = '/api';
let overlay = null;
let shown = false;
let pinging = false;
let lastStatus = null;   // letzter gateway-status (502/503/504) oder null bei netzfehler

// --- gateway-stati die "backend dahinter ist down" bedeuten
export function isBackendDownStatus(status) {
  return status === 502 || status === 503 || status === 504;
}

function buildOverlay() {
  const el = document.createElement('div');
  el.className = 'backend-down-overlay';
  el.innerHTML = `
    <div class="backend-down-card">
      <div class="backend-down-icon">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
          <path d="M5 7h14M5 12h14M5 17h14"/>
          <circle cx="8" cy="7" r="0.5" fill="currentColor"/>
          <circle cx="8" cy="12" r="0.5" fill="currentColor"/>
          <circle cx="8" cy="17" r="0.5" fill="currentColor"/>
          <path d="M3 3l18 18" stroke="var(--danger)" stroke-width="1.8"/>
        </svg>
      </div>
      <h2 class="serif backend-down-title">Server nicht erreichbar</h2>
      <p class="backend-down-text" id="backend-down-detail">
        Unsere Server sind gerade nicht erreichbar. Bitte versuch es in einem Moment nochmal.
      </p>
      <div class="backend-down-actions">
        <button class="btn primary" type="button" id="backend-retry-btn">Erneut versuchen</button>
      </div>
      <div class="backend-down-error" id="backend-down-error"></div>
    </div>
  `;
  document.body.appendChild(el);
  el.querySelector('#backend-retry-btn').addEventListener('click', () => pingHealth(true));
  return el;
}

// --- overlay zeigen. status = gateway-code (502/503/504) oder null bei netzfehler
//     error-text erscheint NICHT beim ersten zeigen, erst beim fehlgeschlagenen retry
export function showBackendDown(status) {
  if (!overlay) overlay = buildOverlay();
  lastStatus = (typeof status === 'number') ? status : lastStatus;
  overlay.classList.add('is-visible');
  shown = true;
}

export function hideBackendDown() {
  if (overlay) overlay.classList.remove('is-visible');
  shown = false;
}

// --- error-text rein-spawnen + animation neu triggern
function flashError() {
  const errEl = overlay && overlay.querySelector('#backend-down-error');
  if (!errEl) return;
  errEl.textContent = lastStatus
    ? `Error (${lastStatus}) – Server nicht erreichbar`
    : 'Error – Server nicht erreichbar';
  errEl.classList.remove('is-shown');
  void errEl.offsetWidth;   // reflow -> animation re-trigger
  errEl.classList.add('is-shown');
}

// --- /health pingen. bei erfolg overlay weg + reload, sonst error rein-spawnen
async function pingHealth() {
  if (pinging) return;
  pinging = true;
  try {
    const res = await fetch(`${API_BASE}/health`, { method: 'GET', cache: 'no-store' });
    if (res.ok) {
      hideBackendDown();
      // --- kurz warten, dann reload damit alle daten frisch geladen werden
      setTimeout(() => location.reload(), 400);
    } else if (isBackendDownStatus(res.status)) {
      lastStatus = res.status;
      flashError();
    } else {
      // --- andere stati: backend laeuft offenbar -> overlay weg
      hideBackendDown();
    }
  } catch {
    flashError();
  } finally {
    pinging = false;
  }
}

// --- von api-callern aufrufen: response-status pruefen
export function reportResponse(res) {
  if (res && isBackendDownStatus(res.status)) {
    showBackendDown(res.status);
    return true;
  }
  if (shown) hideBackendDown();
  return false;
}

// --- von api-callern aufrufen wenn fetch komplett geworfen hat
export function reportNetworkError() {
  showBackendDown(null);
}
