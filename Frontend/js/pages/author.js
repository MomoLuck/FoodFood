import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import { getUserById, listFeed } from '../common/api.js';
import { initials } from '../common/name.js';
import { t, applyI18n } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';

if (!requireAuth()) throw new Error('redirecting');

renderSidebar('community');

const params = new URLSearchParams(location.search);
const authorId = params.get('id');

const avatarEl = document.getElementById('author-avatar');
const nameEl   = document.getElementById('author-name');
const metaEl   = document.getElementById('author-meta');
const feedEl   = document.getElementById('author-feed');
const emptyEl  = document.getElementById('author-empty');

function card(r) {
  return `
    <a class="recipe-card" href="recipe?id=${r.id}">
      <img class="image" src="${r.imageUrl}" alt="${r.title}">
      <div class="card-body">
        <div class="title">${r.title}</div>
        <div class="card-meta">
          <span>${r.cookTime} ${t('common.minutes')}</span>
          <span>·</span>
          <span>${t('level.' + r.level) || r.level}</span>
        </div>
      </div>
    </a>
  `;
}

async function load() {
  if (!authorId) {
    nameEl.textContent = t('author.notFound') || 'Nicht gefunden';
    return;
  }

  const [userRes, feedRes] = await Promise.all([
    getUserById(authorId),
    listFeed({ authorId })
  ]);

  // --- header
  if (userRes.ok && userRes.data) {
    const u = userRes.data;
    nameEl.textContent   = u.name || '—';
    avatarEl.textContent = initials(u.name || '');
    metaEl.textContent   = (u.publicCount || 0) + ' ' + (t('author.publicCount') || 'öffentliche Rezepte');
  } else {
    nameEl.textContent = userRes.error || t('author.notFound') || 'Nicht gefunden';
  }

  // --- recipes grid
  const recipes = feedRes.ok ? feedRes.data : [];
  if (!recipes.length) {
    emptyEl.hidden = false;
    return;
  }
  feedEl.innerHTML = recipes.map(card).join('');
}

load();
applyI18n();
pageReady();
