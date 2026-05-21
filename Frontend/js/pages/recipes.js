import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import { listRecipes } from '../common/api.js';
import { t, applyI18n } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';

if (!requireAuth()) throw new Error('redirecting');

renderSidebar('recipes');

const search    = document.getElementById('search');
const fTime     = document.getElementById('filter-time');
const fLevel    = document.getElementById('filter-level');
const fTag      = document.getElementById('filter-tag');
const grid      = document.getElementById('recipe-grid');
const count     = document.getElementById('result-count');
const empty     = document.getElementById('empty-state');
const loadMore  = document.getElementById('load-more');

const PAGE_SIZE = 20;
let tagsLoaded = false;
let qTimer = null;
let currentOffset = 0;
let totalShown = 0;
let loading = false;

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
          <span>${t('level.' + r.level) || r.level}</span>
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

// --- backend-call + render (append=false bei filter-change, true bei load-more)
async function fetchPage(append = false) {
  if (loading) return;
  loading = true;
  loadMore.disabled = true;

  const filters = readFilters();
  filters.offset = currentOffset;
  const res = await listRecipes(filters);
  const list = res.ok ? res.data : [];

  // --- tag-dropdown nur beim allerersten fetch befuellen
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

  const html = list.map(card).join('');
  if (append) {
    grid.insertAdjacentHTML('beforeend', html);
    totalShown += list.length;
  } else {
    grid.innerHTML = html;
    totalShown = list.length;
  }

  count.textContent = totalShown;
  empty.hidden = totalShown > 0;
  // --- weitere seite vermutlich noch da wenn diese seite voll war
  loadMore.hidden = list.length < PAGE_SIZE;
  loadMore.disabled = false;
  loading = false;
  pageReady();
}

// --- filter aendert sich -> offset reset und neu laden
function resetAndFetch() {
  currentOffset = 0;
  fetchPage(false);
}

// --- text-input: debounced
search.addEventListener('input', () => {
  clearTimeout(qTimer);
  qTimer = setTimeout(resetAndFetch, 250);
});

// --- dropdowns: sofort
[fTime, fLevel, fTag].forEach(el => el.addEventListener('change', resetAndFetch));

// --- weitere laden
loadMore.addEventListener('click', () => {
  currentOffset += 1;
  fetchPage(true);
});

fetchPage(false);
applyI18n();
