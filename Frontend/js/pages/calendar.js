import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import { addDays, startOfWeek } from '../common/format.js';
import { listRecipes, listFeed, getCalendarWeek, addCalendarMeal, removeCalendarMeal, moveCalendarMeal } from '../common/api.js';
import { t, getLocaleTag, applyI18n } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';
import { showAlert, showConfirm, showToast } from '../common/dialog.js';

if (!requireAuth()) throw new Error('redirecting');
renderSidebar('calendar');

let weekOffset = 0;        // 0 = diese woche
let allRecipes = [];       // pool: alle eigenen + feed recipes (deduped)
let weekData   = [];       // backend response: [{date, planned_recipes:[...]}, ...]

const cols   = document.getElementById('week-cols');
const pool   = document.getElementById('pool-list');
const label  = document.getElementById('week-label');

// --- ISO date YYYY-MM-DD aus Date
function isoDate(d) {
  return d.toISOString().slice(0, 10);
}
function currentMonday() {
  return addDays(startOfWeek(new Date()), weekOffset * 7);
}
function weekNumber(d) {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  x.setUTCDate(x.getUTCDate() + 4 - (x.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
  return Math.ceil(((x - yearStart) / 86400000 + 1) / 7);
}

// --- pool: alle rezepte als drag-quelle (own + public)
async function loadPool() {
  const [own, feed] = await Promise.all([listRecipes(), listFeed()]);
  const ownList  = own.ok  ? own.data  : [];
  const feedList = feed.ok ? feed.data : [];
  const seen = new Set();
  allRecipes = [];
  for (const r of [...ownList, ...feedList]) {
    if (seen.has(r.id)) continue;
    seen.add(r.id);
    allRecipes.push(r);
  }
  renderPool();
}
function renderPool() {
  pool.innerHTML = allRecipes.map(r => `
    <li class="pool-item" draggable="true" data-id="${r.id}">
      <img class="pool-thumb" src="${r.imageUrl}" alt="">
      <span class="pool-name">${r.title}</span>
    </li>
  `).join('');
}

// --- week vom backend laden + rendern
async function loadWeek() {
  const monday = currentMonday();
  label.textContent = `${t('cal.kw') || 'KW'} ${weekNumber(monday)}`;
  const res = await getCalendarWeek(isoDate(monday));
  weekData = res.ok ? res.data : [];
  renderWeek();
}

function renderWeek() {
  const monday = currentMonday();
  cols.innerHTML = weekData.map((day, i) => {
    const d = addDays(monday, i);
    const wd = d.toLocaleDateString(getLocaleTag(), { weekday: 'short' });
    const chips = day.planned_recipes.map(p => chipHtml(p, day.date)).join('');
    return `
      <div class="day-col" data-date="${day.date}">
        <header class="day-head">
          <span class="day-wd">${wd}</span>
          <span class="day-num">${d.getDate()}</span>
        </header>
        <div class="day-body">
          ${chips || `<div class="day-empty small">${t('cal.empty') || '—'}</div>`}
        </div>
      </div>
    `;
  }).join('');
  attachDayDnd();
}

function chipHtml(p, date) {
  return `
    <div class="recipe-chip" draggable="true" data-recipe="${p.recipeId}" data-meal="${p.mealType}" data-date="${date}">
      <span class="chip-title">${p.title}</span>
      <button type="button" class="chip-x" data-remove>×</button>
    </div>
  `;
}

// --- d&d: pool-item ODER chip auf einen tag
function attachDayDnd() {
  document.querySelectorAll('.day-col').forEach(col => {
    col.addEventListener('dragover',  e => { e.preventDefault(); col.classList.add('is-drop'); });
    col.addEventListener('dragleave', () => col.classList.remove('is-drop'));
    col.addEventListener('drop', async (e) => {
      e.preventDefault();
      col.classList.remove('is-drop');
      const recipeId = e.dataTransfer.getData('text/recipe-id');
      const fromDate = e.dataTransfer.getData('text/from-date');
      const fromMeal = e.dataTransfer.getData('text/from-meal');
      const toDate   = col.dataset.date;
      if (!recipeId) return;

      if (fromDate) {
        const r = await moveCalendarMeal(fromDate, toDate, recipeId, fromMeal || 'other');
        if (!r.ok) { await showAlert(r.error, 'Fehler'); return; }
      } else {
        const r = await addCalendarMeal(toDate, recipeId, 'other');
        if (!r.ok && r.error !== 'Already planned for this slot') { await showAlert(r.error, 'Fehler'); return; }
      }
      await loadWeek();
    });
  });

  document.querySelectorAll('.recipe-chip').forEach(chip => {
    chip.addEventListener('dragstart', e => {
      e.dataTransfer.setData('text/recipe-id', chip.dataset.recipe);
      e.dataTransfer.setData('text/from-date', chip.dataset.date);
      e.dataTransfer.setData('text/from-meal', chip.dataset.meal);
    });
  });

  document.querySelectorAll('.recipe-chip [data-remove]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const chip = btn.closest('.recipe-chip');
      const r = await removeCalendarMeal(chip.dataset.date, chip.dataset.recipe, chip.dataset.meal);
      if (!r.ok) { await showAlert(r.error, 'Fehler'); return; }
      await loadWeek();
    });
  });
}

// --- pool-items als drag-quelle
pool.addEventListener('dragstart', e => {
  const item = e.target.closest('.pool-item');
  if (!item) return;
  e.dataTransfer.setData('text/recipe-id', item.dataset.id);
  e.dataTransfer.setData('text/from-date', '');
  e.dataTransfer.setData('text/from-meal', '');
});

// --- wochen-navigation
document.getElementById('prev-week').addEventListener('click', async () => { weekOffset--; await loadWeek(); });
document.getElementById('next-week').addEventListener('click', async () => { weekOffset++; await loadWeek(); });

loadPool();
loadWeek();
applyI18n();
pageReady();
