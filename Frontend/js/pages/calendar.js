import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import { addDays, startOfWeek } from '../common/format.js';
import { listRecipes, listFeed, getCalendarWeek, addCalendarMeal, removeCalendarMeal, moveCalendarMeal } from '../common/api.js';
import { getLocaleTag, applyI18n } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';
import { showAlert, showConfirm, showToast } from '../common/dialog.js';

if (!requireAuth()) throw new Error('redirecting');
renderSidebar('calendar');

let weekOffset = 0;        
let allRecipes = [];       // pool: alle eigenen + feed recipes
let weekData   = [];       // backend response

const cols   = document.getElementById('week-cols');
const pool   = document.getElementById('pool-list');
const label  = document.getElementById('week-label');

// --- ISO date YYYY-MM-DD aus Date (LOKAL, nicht UTC -> sonst off-by-one in UTC+x)
function isoDate(d) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}
function currentMonday() {
  return addDays(startOfWeek(new Date()), weekOffset * 7);
}
// --- monat(e) der woche als label (statt KW). bei monatswechsel beide
function monthLabel(monday, sunday) {
  const tag = getLocaleTag();
  const m1 = monday.toLocaleDateString(tag, { month: 'long' });
  const m2 = sunday.toLocaleDateString(tag, { month: 'long' });
  const year = sunday.getFullYear();
  return m1 === m2 ? `${m1} ${year}` : `${m1} – ${m2} ${year}`;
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
  label.textContent = monthLabel(monday, addDays(monday, 6));
  const res = await getCalendarWeek(isoDate(monday));
  weekData = res.ok ? res.data : [];
  renderWeek();
}

function renderWeek() {
  const monday = currentMonday();
  const todayIso = isoDate(new Date());
  cols.innerHTML = weekData.map((day, i) => {
    const d = addDays(monday, i);
    const wd = d.toLocaleDateString(getLocaleTag(), { weekday: 'short' });
    // --- heute hervorheben, vergangene tage ausgrauen
    const cls = ['day-col',
      day.date === todayIso ? 'is-today' : '',
      day.date < todayIso   ? 'is-past'  : ''].filter(Boolean).join(' ');
    const chips = (day.planned_recipes || []).map(p => chipHtml(p, day.date)).join('');
    return `
      <div class="${cls}" data-date="${day.date}">
        <header class="day-head">
          <span class="day-wd">${wd}</span>
          <span class="day-num">${d.getDate()}</span>
        </header>
        <div class="day-body">${chips}</div>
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

// --- drop-line: leichte linie die zeigt wo das gericht landet
let dropLine = null;
function getDropLine() {
  if (!dropLine) { dropLine = document.createElement('div'); dropLine.className = 'drop-line'; }
  return dropLine;
}
function clearDropLine() { if (dropLine && dropLine.parentNode) dropLine.parentNode.removeChild(dropLine); }
// --- chip vor dem die linie hin soll (nach maus-y), null = ans ende
function chipAfter(body, y) {
  const chips = [...body.querySelectorAll('.recipe-chip')];
  for (const c of chips) {
    const box = c.getBoundingClientRect();
    if (y < box.top + box.height / 2) return c;
  }
  return null;
}

// --- drag & drop (pool-item / chip auf einen tag)
function attachDayDnd() {
  document.querySelectorAll('.day-col').forEach(col => {
    col.addEventListener('dragover',  e => {
      e.preventDefault();
      col.classList.add('is-drop');
      const body = col.querySelector('.day-body');
      const after = chipAfter(body, e.clientY);
      const line = getDropLine();
      if (after) body.insertBefore(line, after); else body.appendChild(line);
    });
    col.addEventListener('dragleave', e => {
      if (!col.contains(e.relatedTarget)) { col.classList.remove('is-drop'); clearDropLine(); }
    });
    col.addEventListener('drop', async (e) => {
      e.preventDefault();
      col.classList.remove('is-drop');
      clearDropLine();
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

// --- drop-line wegräumen wenn der drag irgendwo endet
document.addEventListener('dragend', () => {
  clearDropLine();
  document.querySelectorAll('.day-col.is-drop').forEach(c => c.classList.remove('is-drop'));
});

// --- pool-items als drag-quelle
pool.addEventListener('dragstart', e => {
  const item = e.target.closest('.pool-item');
  if (!item) return;
  e.dataTransfer.setData('text/recipe-id', item.dataset.id);
  e.dataTransfer.setData('text/from-date', '');
  e.dataTransfer.setData('text/from-meal', '');
});

document.getElementById('prev-week').addEventListener('click', async () => { weekOffset--; await loadWeek(); });
document.getElementById('next-week').addEventListener('click', async () => { weekOffset++; await loadWeek(); });

loadPool();
loadWeek();
applyI18n();
pageReady();
