// --- backend-status overlay: zeigt an wenn die API nicht erreichbar ist,
//     damit man weiss ob die api erst gestartet werden muss / gecrashed ist (vs. ein client-fehler)
//     unterscheidung:
//       fetch wirft TypeError      -> nginx/server komplett weg (oder netz weg)
//       response 502/503/504       -> nginx laeuft, flask-backend dahinter ist down/gecrashed

const API_BASE = '/api';
let overlay = null;
let shown = false;
let pinging = false;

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
        Die API antwortet gerade nicht. Entweder wurde das Backend noch nicht gestartet
        oder es ist abgestürzt.
      </p>
      <div class="backend-down-hint mono" id="backend-down-hint"></div>
      <div class="backend-down-actions">
        <button class="btn primary" type="button" id="backend-retry-btn">Erneut versuchen</button>
      </div>
      <div class="backend-down-status mono" id="backend-down-status"></div>
    </div>
  `;
  document.body.appendChild(el);
  el.querySelector('#backend-retry-btn').addEventListener('click', () => pingHealth(true));
  return el;
}

// --- overlay zeigen. kind: 'network' (server ganz weg) | 'gateway' (flask down)
export function showBackendDown(kind) {
  if (!overlay) overlay = buildOverlay();
  const detail = overlay.querySelector('#backend-down-detail');
  const hint   = overlay.querySelector('#backend-down-hint');
  if (kind === 'gateway') {
    detail.textContent = 'Der Webserver läuft, aber das API-Backend dahinter antwortet nicht (502/503/504). Vermutlich ist es abgestürzt oder noch nicht gestartet.';
    hint.textContent = '$ cd Backend && python3 api.py';
  } else {
    detail.textContent = 'Die API ist nicht erreichbar. Entweder wurde das Backend noch nicht gestartet oder der Server ist down.';
    hint.textContent = '$ cd Backend && python3 api.py';
  }
  overlay.classList.add('is-visible');
  shown = true;
}

export function hideBackendDown() {
  if (overlay) overlay.classList.remove('is-visible');
  shown = false;
}

// --- /health pingen. fromButton=true -> status-feedback im overlay
async function pingHealth(fromButton = false) {
  if (pinging) return;
  pinging = true;
  const statusEl = overlay && overlay.querySelector('#backend-down-status');
  if (fromButton && statusEl) statusEl.textContent = 'Prüfe Verbindung…';
  try {
    const res = await fetch(`${API_BASE}/health`, { method: 'GET', cache: 'no-store' });
    if (res.ok) {
      if (statusEl) statusEl.textContent = 'Verbunden — lade neu…';
      hideBackendDown();
      // --- kurz warten, dann reload damit alle daten frisch geladen werden
      setTimeout(() => location.reload(), 400);
    } else if (isBackendDownStatus(res.status)) {
      showBackendDown('gateway');
      if (statusEl) statusEl.textContent = `Noch nicht erreichbar (${res.status})`;
    } else {
      // --- andere stati: backend laeuft offenbar -> overlay weg
      hideBackendDown();
    }
  } catch {
    showBackendDown('network');
    if (statusEl) statusEl.textContent = 'Noch nicht erreichbar';
  } finally {
    pinging = false;
  }
}

// --- von api-callern aufrufen: response-status pruefen
export function reportResponse(res) {
  if (res && isBackendDownStatus(res.status)) {
    showBackendDown('gateway');
    return true;
  }
  if (shown) hideBackendDown();
  return false;
}

// --- von api-callern aufrufen wenn fetch komplett geworfen hat
export function reportNetworkError() {
  showBackendDown('network');
}
