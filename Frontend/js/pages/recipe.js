import { renderSidebar } from '../common/sidebar.js';
import { isAuthed, getUser } from '../common/auth.js';
import { getRecipeById, getPublicRecipeById, deleteRecipe, addFavourite, removeFavourite, isFavourite, listFavourites, setRecipePublic } from '../common/api.js';
import { t, applyI18n } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';
import { convertIngredient } from '../common/units.js';
import { showAlert, showConfirm, showToast } from '../common/dialog.js';

const anonymous = !isAuthed();

// --- sidebar nur fuer eingeloggte user. anonyme sehen einen schmalen anmelden-banner
if (anonymous) {
  document.getElementById('sidebar').remove();
  document.body.classList.add('is-anonymous');
  // --- top-banner einfuegen
  const banner = document.createElement('div');
  banner.className = 'anon-topbar';
  banner.innerHTML = `
    <span class="serif anon-brand">FoodFood<em>.</em></span>
    <span class="spacer"></span>
    <a class="btn primary sm" href="/">Anmelden</a>
  `;
  document.body.prepend(banner);
} else {
  renderSidebar('recipes');
}

const root = document.getElementById('recipe-page');
const params = new URLSearchParams(location.search);
const recipeId = params.get('id');

// --- daten + fav-state laden, dann rendern
async function init() {
  if (!recipeId) {
    root.innerHTML = `<div class="empty-state">${t('recipe.notFound')}</div>`;
    return;
  }

  // --- anonyme: nur via public-endpoint; eingeloggte: regulaer + favs cachen
  if (anonymous) {
    const res = await getPublicRecipeById(recipeId);
    if (!res.ok || !res.data) {
      root.innerHTML = `<div class="empty-state">${res.error || t('recipe.notFound')}</div>`;
      return;
    }
    render(res.data);
    return;
  }

  await listFavourites();
  const res = await getRecipeById(recipeId);
  if (!res.ok || !res.data) {
    root.innerHTML = `<div class="empty-state">${res.error || t('recipe.notFound')}</div>`;
    return;
  }
  render(res.data);
}

function render(recipe) {
  let isFav = isFavourite(recipe.id);
  let favCount = recipe.favouriteCount;
  let isPublic = !!recipe.isPublic;
  const isOwner = recipe.authorId && getUser() && recipe.authorId === getUser()._id;

  root.innerHTML = `
    <div class="action-bar">
      <a class="btn ghost" href="${anonymous ? '/' : 'recipes'}">
        <svg width="14" height="14" viewBox="0 0 16 16"><path d="M14 8H2M6 4 2 8l4 4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>
        ${t('common.back')}
      </a>
      <div class="row" style="gap:8px">
        ${anonymous ? '' : `<button class="btn" type="button" id="fav-btn">
          <svg width="14" height="14" viewBox="0 0 16 16"><path d="M8 13s-5-3.2-5-7a2.8 2.8 0 0 1 5-1.8A2.8 2.8 0 0 1 13 6c0 3.8-5 7-5 7z" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8"/></svg>
          <span id="fav-label">${isFav ? t('recipe.fav') : t('recipe.favSet')}</span>
          <span class="muted" id="fav-count">(${favCount})</span>
        </button>`}
        ${isOwner ? `<button class="btn ${isPublic ? 'is-public' : ''}" type="button" id="public-btn" title="${t('recipe.publicToggleHint')}">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8">
            ${isPublic
              ? '<circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2c2 2.5 2 9 0 12M8 2c-2 2.5-2 9 0 12"/>'
              : '<rect x="3" y="7" width="10" height="6"/><path d="M5 7V5a3 3 0 016 0v2"/>'}
          </svg>
          <span id="public-label">${isPublic ? t('recipe.public') : t('recipe.private')}</span>
        </button>
        <button class="btn" type="button" id="delete-btn">${t('common.delete')}</button>
        <a class="btn primary" href="recipe_edit?id=${recipe.id}">${t('common.edit')}</a>` : ''}
      </div>
    </div>

    <section class="recipe-hero">
      <img class="recipe-hero-image" src="${recipe.imageUrl}" alt="${recipe.title}">
      <div class="recipe-hero-meta">
        <div class="recipe-tags">${recipe.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}</div>
        <h1 class="serif recipe-title">${recipe.title}</h1>
        <p class="recipe-blurb">${recipe.blurb}</p>
        <dl class="recipe-stats">
          <div><dt>${t('common.time')}</dt><dd>${recipe.cookTime} ${t('common.minutes')}</dd></div>
          <div><dt>${t('common.portions')}</dt><dd id="stat-portions">${recipe.portions}</dd></div>
          <div><dt>${t('common.level')}</dt><dd>${t('level.' + recipe.level) || recipe.level}</dd></div>
          <div><dt>${t('common.author')}</dt><dd>${recipe.author}</dd></div>
        </dl>
      </div>
    </section>

    <div class="recipe-body">
      <aside class="ingredients-aside">
        <div class="ingredients-head">
          <h3>${t('recipe.ingredients')}</h3>
          <div class="portions-stepper">
            <button type="button" data-step="-1" class="step-btn">−</button>
            <span><span id="portions-count">${recipe.portions}</span> ${t('common.portions')}</span>
            <button type="button" data-step="+1" class="step-btn">+</button>
          </div>
        </div>
        <ul id="ingredients-list" class="ingredients-list"></ul>
      </aside>

      <section class="steps">
        <h3>${t('recipe.steps')}</h3>
        <ol class="steps-list">
          ${recipe.steps.map((s, i) => {
            // --- backward-compat: string-step
            const obj = (typeof s === 'string') ? { title: '', text: s } : s;
            return `
            <li>
              <span class="step-num">${i + 1}</span>
              <div class="step-body">
                ${obj.title ? `<div class="step-title">${obj.title}</div>` : ''}
                <span class="step-text">${obj.text || ''}</span>
              </div>
            </li>
          `;
          }).join('')}
        </ol>
      </section>
    </div>

    <!-- author footer chip -->
    <div class="recipe-author-footer">
      <span>${t('com.by')}</span>
      ${recipe.authorId
        ? `<a href="author?id=${recipe.authorId}" class="author-chip">${recipe.author}</a>`
        : `<span class="author-chip">${recipe.author}</span>`}
    </div>
  `;

  // --- favoriten-toggle (echter backend-call) — nur fuer eingeloggte
  const favBtn   = document.getElementById('fav-btn');
  const favLabel = favBtn && document.getElementById('fav-label');
  const favCountEl = favBtn && document.getElementById('fav-count');
  const favPath  = favBtn && favBtn.querySelector('path');

  if (favBtn) favBtn.addEventListener('click', async () => {
    favBtn.disabled = true;
    const res = isFav ? await removeFavourite(recipe.id) : await addFavourite(recipe.id);
    favBtn.disabled = false;
    if (!res.ok) { await showAlert(res.error, 'Fehler'); return; }
    isFav = !isFav;
    favCount = res.data.favouriteCount ?? favCount;
    favPath.setAttribute('fill', isFav ? 'currentColor' : 'none');
    favLabel.textContent = isFav ? t('recipe.fav') : t('recipe.favSet');
    favCountEl.textContent = `(${favCount})`;
  });

  // --- public/private toggle (nur owner)
  const publicBtn = document.getElementById('public-btn');
  if (publicBtn) publicBtn.addEventListener('click', async () => {
    publicBtn.disabled = true;
    const res = await setRecipePublic(recipe.id, !isPublic);
    publicBtn.disabled = false;
    if (!res.ok) { await showAlert(res.error, 'Fehler'); return; }
    isPublic = !isPublic;
    publicBtn.classList.toggle('is-public', isPublic);
    document.getElementById('public-label').textContent = isPublic ? t('recipe.public') : t('recipe.private');
    // --- icon austauschen
    publicBtn.querySelector('svg').innerHTML = isPublic
      ? '<circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2c2 2.5 2 9 0 12M8 2c-2 2.5-2 9 0 12"/>'
      : '<rect x="3" y="7" width="10" height="6"/><path d="M5 7V5a3 3 0 016 0v2"/>';
  });

  // --- delete mit confirm (nur eigener besitzer)
  const deleteBtn = document.getElementById('delete-btn');
  if (deleteBtn) deleteBtn.addEventListener('click', async () => {
    if (!(await showConfirm(t('recipe.deleteConfirm'), { danger: true, confirmLabel: t('common.delete') || 'Löschen' }))) return;
    const res = await deleteRecipe(recipe.id);
    if (!res.ok) { await showAlert(res.error, 'Fehler'); return; }
    location.href = 'recipes';
  });

  // --- portionsrechner (proportional, runden auf 1 nachkommastelle)
  let currentPortions = recipe.portions;
  const list = document.getElementById('ingredients-list');
  const countEl = document.getElementById('portions-count');
  const statEl  = document.getElementById('stat-portions');

  function fmtQty(q) {
    if (q >= 100) return Math.round(q);
    if (q >= 10)  return Math.round(q * 10) / 10;
    return Math.round(q * 100) / 100;
  }
  // --- user-pref imperial: g/kg/ml/l -> oz/lb/fl-oz/cup beim render umrechnen
  const system = (getUser() || {}).unitSystem || 'metric';

  function renderIngredients() {
    const ratio = currentPortions / recipe.portions;
    let html = '';
    let lastGroup = null;
    recipe.ingredients.forEach(i => {
      const g = (i.group || '').trim();
      if (g !== lastGroup) {
        if (g) html += `<li class="ing-group-head"><span>${g}</span></li>`;
        lastGroup = g;
      }
      const scaled = { ...i, qty: i.qty * ratio };
      const conv   = convertIngredient(scaled, system);
      html += `
        <li>
          <span class="qty"><span class="num">${fmtQty(conv.qty)}</span> ${conv.unit}</span>
          <span class="name">${conv.name}</span>
        </li>
      `;
    });
    list.innerHTML = html;
    countEl.textContent = currentPortions;
    statEl.textContent  = currentPortions;
  }
  document.querySelectorAll('.step-btn').forEach(b => {
    b.addEventListener('click', () => {
      const next = currentPortions + parseInt(b.dataset.step, 10);
      if (next < 1 || next > 99) return;
      currentPortions = next;
      renderIngredients();
    });
  });
  renderIngredients();
  applyI18n();
}

init();
pageReady();
