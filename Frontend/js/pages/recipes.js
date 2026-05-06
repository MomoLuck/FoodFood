import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import { recipes } from '../common/mockdata.js';
import { t, applyI18n } from '../common/i18n.js';

if (!requireAuth()) throw new Error('redirecting');

renderSidebar('recipes');

// --- alle eindeutigen tags fuer das filter-dropdown
const allTags = [...new Set(recipes.flatMap(r => r.tags))].sort();
const tagSelect = document.getElementById('filter-tag');
allTags.forEach(tag => {
  const opt = document.createElement('option');
  opt.value = tag;
  opt.textContent = tag;
  tagSelect.appendChild(opt);
});

const search    = document.getElementById('search');
const fTime     = document.getElementById('filter-time');
const fLevel    = document.getElementById('filter-level');
const fTag      = tagSelect;
const grid      = document.getElementById('recipe-grid');
const count     = document.getElementById('result-count');
const empty     = document.getElementById('empty-state');

// --- karte fuer einzelnes rezept
function card(r) {
  return `
    <a class="recipe-card" href="recipe.html?id=${r.id}">
      <span class="image image-tone-${r.tone} pattern-${r.pattern}"></span>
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

[search, fTime, fLevel, fTag].forEach(el => el.addEventListener('input', render));
render();
applyI18n();
