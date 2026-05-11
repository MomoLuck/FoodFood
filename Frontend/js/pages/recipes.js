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

let tagsLoaded = false;
let qTimer = null;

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

// --- aktuelle filter -> backend-body
function readFilters() {
  const f = {};
  const q = search.value.trim();
  if (q) f.q = q;
  if (fTime.value)  f.cookTimeMax = parseInt(fTime.value, 10);
  if (fLevel.value) f.level = fLevel.value;
  if (fTag.value)   f.tags = [fTag.value];
  return f;
}

// --- backend-call + grid render
async function fetchAndRender() {
  const res = await listRecipes(readFilters());
  const list = res.ok ? res.data : [];

  // --- tag-dropdown nur beim ersten erfolgreichen load aufbauen
  if (!tagsLoaded && res.ok) {
    const allTags = [...new Set(list.flatMap(r => r.tags))].sort();
    allTags.forEach(tag => {
      const opt = document.createElement('option');
      opt.value = tag;
      opt.textContent = tag;
      fTag.appendChild(opt);
    });
    tagsLoaded = true;
  }

  grid.innerHTML = list.map(card).join('');
  count.textContent = list.length;
  empty.hidden = list.length > 0;
}

// --- text-input: debounced, weil sonst pro keystroke ein request
search.addEventListener('input', () => {
  clearTimeout(qTimer);
  qTimer = setTimeout(fetchAndRender, 250);
});

// --- dropdowns: sofort
[fTime, fLevel, fTag].forEach(el => el.addEventListener('change', fetchAndRender));

fetchAndRender();
applyI18n();
