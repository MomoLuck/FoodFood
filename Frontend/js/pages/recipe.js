import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import { getRecipe } from '../common/mockdata.js';
import { t, applyI18n } from '../common/i18n.js';

if (!requireAuth()) throw new Error('redirecting');

renderSidebar('recipes');

// --- id aus url, fallback r1
const params = new URLSearchParams(location.search);
const recipe = getRecipe(params.get('id')) || getRecipe('r1');
const root = document.getElementById('recipe-page');

if (!recipe) {
  root.innerHTML = `<div class="empty-state">${t('recipe.notFound')}</div>`;
} else {
  root.innerHTML = `
    <div class="action-bar">
      <a class="btn ghost" href="recipes.html">
        <svg width="14" height="14" viewBox="0 0 16 16"><path d="M14 8H2M6 4 2 8l4 4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>
        ${t('common.back')}
      </a>
      <div class="row" style="gap:8px">
        <button class="btn" type="button" id="fav-btn">
          <svg width="14" height="14" viewBox="0 0 16 16"><path d="M8 13s-5-3.2-5-7a2.8 2.8 0 0 1 5-1.8A2.8 2.8 0 0 1 13 6c0 3.8-5 7-5 7z" fill="${recipe.favorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8"/></svg>
          ${recipe.favorite ? t('recipe.fav') : t('recipe.favSet')}
        </button>
        <a class="btn primary" href="recipe_edit.html?id=${recipe.id}">${t('common.edit')}</a>
      </div>
    </div>

    <section class="recipe-hero">
      <div class="recipe-hero-image image-tone-${recipe.tone} pattern-${recipe.pattern}"></div>
      <div class="recipe-hero-meta">
        <div class="hero-eyebrow">${recipe.tags.map(tag => `#${tag}`).join('  ')}</div>
        <h1 class="serif recipe-title">${recipe.title}</h1>
        <p class="muted recipe-blurb">${recipe.blurb}</p>
        <dl class="recipe-stats">
          <div><dt>${t('common.time')}</dt><dd>${recipe.cookTime} ${t('common.minutes')}</dd></div>
          <div><dt>${t('common.portions')}</dt><dd id="stat-portions">${recipe.portions}</dd></div>
          <div><dt>${t('common.level')}</dt><dd>${recipe.level}</dd></div>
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
          ${recipe.steps.map((s, i) => `
            <li>
              <span class="step-num">${i + 1}</span>
              <span class="step-text">${s}</span>
            </li>
          `).join('')}
        </ol>
      </section>
    </div>
  `;

  // --- favoriten-toggle (nur visuell, mockup)
  const favBtn = document.getElementById('fav-btn');
  favBtn.addEventListener('click', () => {
    recipe.favorite = !recipe.favorite;
    const path = favBtn.querySelector('path');
    path.setAttribute('fill', recipe.favorite ? 'currentColor' : 'none');
    favBtn.lastChild.textContent = ' ' + (recipe.favorite ? t('recipe.fav') : t('recipe.favSet'));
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
  function renderIngredients() {
    const ratio = currentPortions / recipe.portions;
    list.innerHTML = recipe.ingredients.map(i => `
      <li>
        <span class="qty"><span class="num">${fmtQty(i.qty * ratio)}</span> ${i.unit}</span>
        <span class="name">${i.name}</span>
      </li>
    `).join('');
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
}
