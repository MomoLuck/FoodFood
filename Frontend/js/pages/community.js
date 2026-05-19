import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import { listFeed, getAuthorOfWeek } from '../common/api.js';
import { authorShort } from '../common/name.js';
import { t, applyI18n } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';

if (!requireAuth()) throw new Error('redirecting');

renderSidebar('community');

const authorEl     = document.getElementById('author-week-name');
const profileLink  = document.getElementById('aow-profile-link');
const feedEl       = document.getElementById('community-feed');
const emptyEl      = document.getElementById('community-empty');
const loadMore     = document.getElementById('load-more');
const search       = document.getElementById('search');
const fTime        = document.getElementById('filter-time');
const fLevel       = document.getElementById('filter-level');

const PAGE_SIZE = 20;
let currentOffset = 0;
let totalShown = 0;
let loading = false;
let qTimer = null;

// --- AOW header laden + profile-link + blurb dynamisch fuellen
async function loadAOW() {
  const blurbEl = document.getElementById('aow-blurb');
  const res = await getAuthorOfWeek();
  const aow = res.ok ? res.data : null;
  if (aow && aow.name) {
    authorEl.textContent = authorShort(aow.name);
    profileLink.href = `author?id=${aow.userId}`;
    // --- "Beliebtestes Rezept: '...' — N× favorisiert diese Woche."
    blurbEl.textContent = (t('com.authorBlurb') || '')
      .replace('{recipe}', aow.recipeName || '—')
      .replace('{count}',  aow.favouriteCount || 0);
  } else {
    authorEl.textContent = '—';
    profileLink.style.pointerEvents = 'none';
    profileLink.classList.add('disabled');
    blurbEl.textContent = t('com.authorBlurbEmpty') || '';
  }
}

// --- filter -> backend-body
function readFilters() {
  const f = {};
  const q = search.value.trim();
  if (q) f.q = q;
  if (fTime.value)  f.cookTimeMax = parseInt(fTime.value, 10);
  if (fLevel.value) f.level = fLevel.value;
  return f;
}

function card(r) {
  return `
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
  `;
}

// --- feed laden (append=false replaced, true haengt an)
async function fetchPage(append = false) {
  if (loading) return;
  loading = true;
  loadMore.disabled = true;

  const filters = readFilters();
  filters.offset = currentOffset;
  const res = await listFeed(filters);
  const list = res.ok ? res.data : [];

  const html = list.map(card).join('');
  if (append) {
    feedEl.insertAdjacentHTML('beforeend', html);
    totalShown += list.length;
  } else {
    feedEl.innerHTML = html;
    totalShown = list.length;
  }

  emptyEl.hidden = totalShown > 0;
  loadMore.hidden = list.length < PAGE_SIZE;
  loadMore.disabled = false;
  loading = false;
}

function resetAndFetch() {
  currentOffset = 0;
  fetchPage(false);
}

// --- text-input debounced
search.addEventListener('input', () => {
  clearTimeout(qTimer);
  qTimer = setTimeout(resetAndFetch, 250);
});

// --- dropdowns sofort
[fTime, fLevel].forEach(el => el.addEventListener('change', resetAndFetch));

// --- weitere laden
loadMore.addEventListener('click', () => {
  currentOffset += 1;
  fetchPage(true);
});

loadAOW();
fetchPage(false);
applyI18n();
pageReady();
