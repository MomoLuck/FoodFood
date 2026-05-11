import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import { listFeed, getAuthorOfWeek } from '../common/api.js';
import { authorShort } from '../common/name.js';
import { t, applyI18n } from '../common/i18n.js';

if (!requireAuth()) throw new Error('redirecting');

renderSidebar('community');

const authorEl = document.getElementById('author-week-name');
const feedEl   = document.getElementById('community-feed');

// --- author of week + community-feed parallel laden
async function load() {
  const [aowRes, feedRes] = await Promise.all([
    getAuthorOfWeek(),
    listFeed()
  ]);

  // --- AOW header
  const aow = aowRes.ok ? aowRes.data : null;
  authorEl.textContent = (aow && aow.name) ? authorShort(aow.name) : '—';

  // --- feed grid
  const recipes = feedRes.ok ? feedRes.data : [];
  if (!recipes.length) {
    feedEl.innerHTML = `<div class="empty-state muted">${t('com.empty') || 'Noch keine geteilten Rezepte.'}</div>`;
    return;
  }
  feedEl.innerHTML = recipes.map(r => `
    <a class="recipe-card" href="recipe?id=${r.id}">
      <img class="image" src="${r.imageUrl}" alt="${r.title}">
      <div class="card-body">
        <div class="title">${r.title}</div>
        <div class="card-meta">
          <span>${t('com.by')} ${r.author}</span>
          <span>·</span>
          <span>${r.cookTime} ${t('common.minutes')}</span>
        </div>
      </div>
    </a>
  `).join('');
}

load();
applyI18n();
