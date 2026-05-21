// --- anonymous-mode shell: kein sidebar, schlanker top-banner mit anmelden-cta
// --- pages, die auch ausgeloggt nutzbar sind: recipe, community, author
import { isAuthed } from './auth.js';
import { renderSidebar } from './sidebar.js';

export const anonymous = !isAuthed();

export function mountShell(sidebarKey) {
  if (anonymous) {
    const sb = document.getElementById('sidebar');
    if (sb) sb.remove();
    document.body.classList.add('is-anonymous');
    const banner = document.createElement('div');
    banner.className = 'anon-topbar';
    banner.innerHTML = `
      <span class="serif anon-brand">FoodFood<em>.</em></span>
      <span class="spacer"></span>
      <a class="btn primary sm" href="/">Anmelden</a>
    `;
    document.body.prepend(banner);
  } else {
    renderSidebar(sidebarKey);
  }
}
