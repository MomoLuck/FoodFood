import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import { listFavourites } from '../common/api.js';
import { t, applyI18n } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';

if (!requireAuth()) throw new Error('redirecting');

renderSidebar('favourites');

const grid  = document.getElementById('fav-grid');
const empty = document.getElementById('fav-empty');
const countEl = document.getElementById('fav-count');

async function load() {
  const res = await listFavourites();
  const list = res.ok ? res.data : [];
  countEl.textContent = list.length;

  if (!list.length) {
    empty.hidden = false;
    return;
  }
  grid.innerHTML = list.map(r => `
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
  `).join('');
}

load();
applyI18n();
pageReady();
