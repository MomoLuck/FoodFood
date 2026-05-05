import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import { addDays, startOfWeek } from '../common/format.js';
import { recipes, weekPlan } from '../common/mockdata.js';
import { t, getLocaleTag, applyI18n } from '../common/i18n.js';

if (!requireAuth()) throw new Error('redirecting');

renderSidebar('calendar');

// --- aktueller wochen-offset (0 = diese woche)
let weekOffset = 0;
const plan = [...weekPlan];

const cols    = document.getElementById('week-cols');
const pool    = document.getElementById('pool-list');
const label   = document.getElementById('week-label');

// --- pool: alle rezepte als drag-quelle
function renderPool() {
  pool.innerHTML = recipes.map(r => `
    <li class="pool-item" draggable="true" data-id="${r.id}">
      <span class="pool-thumb image-tone-${r.tone} pattern-${r.pattern}"></span>
      <span class="pool-name">${r.title}</span>
    </li>
  `).join('');
}

// --- week-cols: 7 tage mit chip oder leerem slot
function renderWeek() {
  const monday = addDays(startOfWeek(new Date()), weekOffset * 7);
  const wkNr = weekNumber(monday);
  label.textContent = `${t('cal.kw')} ${wkNr}`;

  cols.innerHTML = plan.map((rid, i) => {
    const d = addDays(monday, i);
    const wd = d.toLocaleDateString(getLocaleTag(), { weekday: 'short' });
    const r  = rid ? recipes.find(x => x.id === rid) : null;
    return `
      <div class="day-col" data-day="${i}">
        <header class="day-head">
          <span class="day-wd">${wd}</span>
          <span class="day-num">${d.getDate()}</span>
        </header>
        <div class="day-body">
          ${r ? chipHtml(r) : `<div class="day-empty muted small">${t('cal.empty')}</div>`}
        </div>
      </div>
    `;
  }).join('');
  attachDayDnd();
}
function chipHtml(r) {
  return `
    <div class="recipe-chip image-tone-${r.tone} pattern-${r.pattern}" draggable="true" data-id="${r.id}">
      <span class="chip-title">${r.title}</span>
      <button type="button" class="chip-x" data-remove>×</button>
    </div>
  `;
}
function weekNumber(d) {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  x.setUTCDate(x.getUTCDate() + 4 - (x.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
  return Math.ceil(((x - yearStart) / 86400000 + 1) / 7);
}

// --- d&d: pool-item ODER vorhandener chip auf einen tag
function attachDayDnd() {
  document.querySelectorAll('.day-col').forEach(col => {
    col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('is-drop'); });
    col.addEventListener('dragleave', () => col.classList.remove('is-drop'));
    col.addEventListener('drop', e => {
      e.preventDefault();
      col.classList.remove('is-drop');
      const id = e.dataTransfer.getData('text/recipe-id');
      const from = e.dataTransfer.getData('text/from-day');
      const dayIdx = parseInt(col.dataset.day, 10);
      if (from !== '') plan[parseInt(from, 10)] = null;
      plan[dayIdx] = id;
      renderWeek();
    });
  });
  document.querySelectorAll('.recipe-chip').forEach(chip => {
    chip.addEventListener('dragstart', e => {
      e.dataTransfer.setData('text/recipe-id', chip.dataset.id);
      e.dataTransfer.setData('text/from-day', chip.closest('.day-col').dataset.day);
    });
  });
  document.querySelectorAll('[data-remove]').forEach(btn => {
    btn.addEventListener('click', e => {
      const dayIdx = parseInt(btn.closest('.day-col').dataset.day, 10);
      plan[dayIdx] = null;
      renderWeek();
    });
  });
}

// --- pool-items als drag-quelle
pool.addEventListener('dragstart', e => {
  const item = e.target.closest('.pool-item');
  if (!item) return;
  e.dataTransfer.setData('text/recipe-id', item.dataset.id);
  e.dataTransfer.setData('text/from-day', '');
});

// --- wochen-navigation
document.getElementById('prev-week').addEventListener('click', () => { weekOffset--; renderWeek(); });
document.getElementById('next-week').addEventListener('click', () => { weekOffset++; renderWeek(); });

renderPool();
renderWeek();
applyI18n();
