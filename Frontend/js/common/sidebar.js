import { t, applyI18n } from './i18n.js';
import { getUser } from './auth.js';
import { initials } from './name.js';
import { esc } from './escape.js';

// --- icons
const iconHome     = `<svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 9l7-6 7 6v8a1 1 0 0 1-1 1h-4v-6H8v6H4a1 1 0 0 1-1-1V9z"/></svg>`;
const iconBook     = `<svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 4a1 1 0 0 1 1-1h5a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H3V4z"/><path d="M17 4a1 1 0 0 0-1-1h-5a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6V4z"/></svg>`;
const iconHeart    = `<svg width="22" height="22" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 13s-5-3.2-5-7a2.8 2.8 0 0 1 5-1.8A2.8 2.8 0 0 1 13 6c0 3.8-5 7-5 7z"/></svg>`;
const iconCalendar = `<svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="14" height="13" rx="1"/><path d="M3 8h14M7 2v4M13 2v4"/></svg>`;
const iconCart     = `<svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 3h2l2 11h10l2-8H5"/><circle cx="7" cy="17" r="1.2"/><circle cx="15" cy="17" r="1.2"/></svg>`;
const iconUsers    = `<svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="7" cy="7" r="3"/><circle cx="14" cy="8" r="2.4"/><path d="M2 17c0-2.8 2.2-5 5-5s5 2.2 5 5M13 17c0-2.2 1.3-4 3.5-4S20 14.8 20 17"/></svg>`;

// --- nav-eintrag-config (label -> i18n-key)
const items = [
  { id: 'home',      key: 'nav.home',      href: 'dashboard', ico: iconHome },
  { id: 'recipes',   key: 'nav.recipes',   href: 'recipes',   ico: iconBook },
  { id: 'favourites', key: 'nav.favourites', href: 'favourites', ico: iconHeart },
  { id: 'calendar',  key: 'nav.calendar',  href: 'calendar',  ico: iconCalendar },
  { id: 'shopping',  key: 'nav.shopping',  href: 'shopping',  ico: iconCart },
  { id: 'community', key: 'nav.community', href: 'community', ico: iconUsers }
];

export function renderSidebar(currentId) {
  const slot = document.getElementById('sidebar');
  if (!slot) return;

  const user = getUser() || { name: '' };

  const navHtml = items.map(it => `
    <a class="nav-item ${it.id === currentId ? 'is-active' : ''}" href="${it.href}">
      <span class="ico">${it.ico}</span>
      <span>${t(it.key)}</span>
    </a>
  `).join('');

  slot.outerHTML = `
    <div class="mobile-topbar">
      <a class="mobile-brand" href="dashboard">FoodFood</a>
      <button class="burger" id="nav-burger" type="button" aria-label="Menü" aria-expanded="false">
        <span></span><span></span><span></span>
      </button>
    </div>
    <div class="nav-backdrop" id="nav-backdrop"></div>
    <aside class="sidebar" id="app-sidebar">
      <a class="brand" href="dashboard">
        <span class="logo">FoodFood</span>
      </a>
      <nav>${navHtml}</nav>
      <div class="foot">
        <a class="profile-link" href="profile">
          <div class="avatar">${esc(initials(user.name))}</div>
          <div class="profile-info">
            <div class="name">${esc(user.name)}</div>
            <div class="role">${t('nav.profile')}</div>
          </div>
        </a>
      </div>
    </aside>
  `;

  // --- burger-menü (mobile): drawer auf/zu
  const burger = document.getElementById('nav-burger');
  const sb = document.getElementById('app-sidebar');
  const bd = document.getElementById('nav-backdrop');
  const close = () => { sb.classList.remove('is-open'); bd.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); };
  if (burger) burger.addEventListener('click', () => {
    const open = sb.classList.toggle('is-open');
    bd.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
  });
  if (bd) bd.addEventListener('click', close);
  sb.querySelectorAll('.nav-item, .profile-link').forEach(a => a.addEventListener('click', close));

  applyI18n();
}
