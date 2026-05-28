// --- community-feed init: AOW header + filter + paginierter feed
// --- wiederverwendbar von /community und dem landing-scroll-bereich auf /
import { listFeed, getAuthorOfWeek } from './api.js';
import { authorShort, initials } from './name.js';
import { t } from './i18n.js';

const PAGE_SIZE = 20;

export function initCommunityFeed() {
  const authorEl    = document.getElementById('author-week-name');
  const profileLink = document.getElementById('aow-profile-link');
  const blurbEl     = document.getElementById('aow-blurb');
  const feedEl      = document.getElementById('community-feed');
  const emptyEl     = document.getElementById('community-empty');
  const loadMore    = document.getElementById('load-more');
  const search      = document.getElementById('search');
  const fTime       = document.getElementById('filter-time');
  const fLevel      = document.getElementById('filter-level');
  if (!feedEl) return;

  let currentOffset = 0;
  let totalShown = 0;
  let loading = false;
  let qTimer = null;

  async function loadAOW() {
    const avatarEl = document.getElementById('aow-avatar');
    const res = await getAuthorOfWeek();
    const aow = res.ok ? res.data : null;
    if (aow && aow.name) {
      authorEl.textContent = authorShort(aow.name);
      if (avatarEl) avatarEl.textContent = initials(aow.name);
      profileLink.href = `author?id=${aow.userId}`;
      blurbEl.textContent = (t('com.authorBlurb') || '')
        .replace('{recipe}', aow.recipeName || '—')
        .replace('{count}',  aow.favouriteCount || 0);
      // --- nur auf der landing: rezepte vom AOW im selben card rendern (tiktok-creator-style)
      const aowGrid = document.getElementById('aow-recipes');
      if (aowGrid && aow.userId) {
        const r = await listFeed({ authorId: aow.userId });
        const recipes = r.ok ? r.data : [];
        const top = recipes
          .slice()
          .sort((a, b) => (b.favouriteCount || 0) - (a.favouriteCount || 0))
          .slice(0, 4);
        aowGrid.innerHTML = top.map(card).join('');
      }
    } else {
      authorEl.textContent = '—';
      if (avatarEl) avatarEl.textContent = '?';
      profileLink.style.pointerEvents = 'none';
      profileLink.classList.add('disabled');
      blurbEl.textContent = t('com.authorBlurbEmpty') || '';
    }
  }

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

  search.addEventListener('input', () => {
    clearTimeout(qTimer);
    qTimer = setTimeout(resetAndFetch, 250);
  });
  [fTime, fLevel].forEach(el => el.addEventListener('change', resetAndFetch));
  loadMore.addEventListener('click', () => {
    currentOffset += 1;
    fetchPage(true);
  });

  loadAOW();
  fetchPage(false);
}
