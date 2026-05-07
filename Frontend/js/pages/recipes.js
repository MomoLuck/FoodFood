import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import { listRecipes } from '../common/api.js';
import { t, applyI18n } from '../common/i18n.js';

if (!requireAuth()) throw new Error('redirecting');

renderSidebar('recipes');

const search    = document.getElementById('search');
const fTime     = document.getElementById('filter-time');
const fLevel    = document.getElementById('filter-level');
const fTag      = document.getElementById('filter-tag');
const grid      = document.getElementById('recipe-grid');
const count     = document.getElementById('result-count');
const empty     = document.getElementById('empty-state');

let recipes = [];

// --- karte fuer einzelnes rezept
function card(r) {
  return `
    <a class="recipe-card" href="recipe?id=${r.id}">
      <img class="image" src="${r.imageUrl}" alt="${r.title}">
      <div class="card-body">
        <div class="title">${r.title}</div>
        <div class="card-meta">
          <span>${r.cookTime} ${t('common.minutes')}</span>
          <span>·</span>
          <span>${r.level}</span>
        </div>
      </div>
    </a>
  `;
}

// --- alle filter anwenden + grid neu rendern
function render() {
  const q     = search.value.trim().toLowerCase();
  const maxT  = fTime.value ? parseInt(fTime.value, 10) : null;
  const lvl   = fLevel.value;
  const tag   = fTag.value;

  const list = recipes.filter(r => {
    if (q) {
      const inTitle = r.title.toLowerCase().includes(q);
      const inIngr  = r.ingredients.some(i => i.name.toLowerCase().includes(q));
      if (!inTitle && !inIngr) return false;
    }
    if (maxT && r.cookTime > maxT) return false;
    if (lvl  && r.level !== lvl) return false;
    if (tag  && !r.tags.includes(tag)) return false;
    return true;
  });

  grid.innerHTML = list.map(card).join('');
  count.textContent = list.length;
  empty.hidden = list.length > 0;
}

// --- daten laden + tag-dropdown bauen + erstes render
async function load() {
  const res = await listRecipes();
  recipes = res.ok ? res.data : [];
  const allTags = [...new Set(recipes.flatMap(r => r.tags))].sort();
  allTags.forEach(tag => {
    const opt = document.createElement('option');
    opt.value = tag;
    opt.textContent = tag;
    fTag.appendChild(opt);
  });
  render();
}

[search, fTime, fLevel, fTag].forEach(el => el.addEventListener('input', render));
load();
applyI18n();
