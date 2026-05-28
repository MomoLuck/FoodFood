// --- community-feed init: AOW header + filter + paginierter feed
// --- wiederverwendbar von /community und dem landing-scroll-bereich auf /
import { listFeed, getAuthorOfWeek, getUserById } from './api.js';
import { authorShort, initials } from './name.js';
import { t, getLocaleTag } from './i18n.js';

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
    const statsEl  = document.getElementById('aow-stats');
    const res = await getAuthorOfWeek();
    const aow = res.ok ? res.data : null;
    if (aow && aow.name) {
      authorEl.textContent = authorShort(aow.name);
      if (avatarEl) avatarEl.textContent = initials(aow.name);
      profileLink.href = `author?id=${aow.userId}`;
      blurbEl.textContent = (t('com.authorBlurb') || '')
        .replace('{recipe}', aow.recipeName || '—')
        .replace('{count}',  aow.favouriteCount || 0);

      // --- rezepte vom AOW + stats parallel laden
      const aowGrid = document.getElementById('aow-recipes');
      const [feedRes, userRes] = await Promise.all([
        aow.userId ? listFeed({ authorId: aow.userId }) : Promise.resolve({ ok: true, data: [] }),
        aow.userId ? getUserById(aow.userId)            : Promise.resolve({ ok: true, data: null })
      ]);
      const recipes = feedRes.ok ? feedRes.data : [];
      const userInfo = userRes.ok ? userRes.data : null;

      // --- stats-row: rezepte-count + favoriten gesamt + seit monat-jahr
      if (statsEl) {
        const totalFavs = recipes.reduce((s, r) => s + (r.favouriteCount || 0), 0);
        const parts = [
          `${recipes.length} ${recipes.length === 1 ? t('com.stats.recipeOne') : t('com.stats.recipes')}`,
          `${totalFavs} ${t('com.stats.favs')}`
        ];
        if (userInfo && userInfo.createdAt) {
          const d = new Date(userInfo.createdAt);
          const mo = d.toLocaleDateString(getLocaleTag(), { month: 'short', year: 'numeric' });
          parts.push(`${t('com.stats.since')} ${mo}`);
        }
        statsEl.innerHTML = parts.map(p => `<span class="aow-stat">${p}</span>`).join('');
      }

      // --- featured-layout: top-1 gross, danach top-2..5 als kleine sidekicks
      if (aowGrid) {
        const top = recipes
          .slice()
          .sort((a, b) => (b.favouriteCount || 0) - (a.favouriteCount || 0))
          .slice(0, 5);
        aowGrid.innerHTML = top
          .map((r, i) => i === 0 ? card(r, 'aow-card-featured') : card(r, 'aow-card-mini'))
          .join('');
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

  function card(r, extraClass = '') {
    return `
      <a class="recipe-card ${extraClass}" href="recipe?id=${r.id}">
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

  // --- fade-up sobald die AOW-card in den viewport scrollt
  const aowCard = document.querySelector('.aow-card');
  if (aowCard && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.15 });
    io.observe(aowCard);
  } else if (aowCard) {
    aowCard.classList.add('is-visible');
  }

  loadAOW();
  fetchPage(false);
}
