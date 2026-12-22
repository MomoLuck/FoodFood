import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import { addDays, startOfWeek, isoDate } from '../common/format.js';
import { listRecipes, listFavourites, listFeed, getCalendarWeek, removeCalendarMeal, setCalendarDay } from '../common/api.js';
import { t, getLocaleTag, applyI18n } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';
import { showAlert, showConfirm, showToast } from '../common/dialog.js';
import { esc } from '../common/escape.js';

if (!requireAuth()) throw new Error('redirecting');
renderSidebar('calendar');

let weekOffset = 0;
let ownRecipes       = [];
let favRecipes       = [];
let communityRecipes = [];
let communityLoaded  = false;
let showCommunity    = false;
let weekData   = [];
// --- tap-to-place: markiertes pool-rezept
let armedId    = null;

const cols   = document.getElementById('week-cols');
const pool   = document.getElementById('pool-list');
const label  = document.getElementById('week-label');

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

// --- pool: eigene rezepte + favourites als drag-quelle (community-rezepte nur auf wunsch dazu)
async function loadPool() {
  const [own, fav] = await Promise.all([listRecipes(), listFavourites()]);
  ownRecipes = own.ok ? own.data : [];
  const ownIds = new Set(ownRecipes.map(r => r.id));
  favRecipes = (fav.ok ? fav.data : []).filter(r => !ownIds.has(r.id));
  renderPool();
}
// --- community-feed lazy nachladen, schon-eigene/favorisierte rausfiltern (sonst doppelt)
async function loadCommunity() {
  const feed = await listFeed();
  const feedList = feed.ok ? feed.data : [];
  const poolIds = new Set([...ownRecipes, ...favRecipes].map(r => r.id));
  communityRecipes = feedList.filter(r => !poolIds.has(r.id));
  communityLoaded = true;
}
function poolItemHtml(r) {
  return `
    <li class="pool-item" draggable="true" data-id="${r.id}">
      <img class="pool-thumb" src="${esc(r.imageUrl)}" alt="">
      <span class="pool-name">${esc(r.title)}</span>
    </li>
  `;
}
function renderPool() {
  let html = ownRecipes.concat(favRecipes).map(poolItemHtml).join('');
  if (showCommunity) {
    html += communityRecipes.map(poolItemHtml).join('');
  } else {
    // --- am ende der favs (oder wenn keine da): button holt community-rezepte dazu
    html += `<li class="pool-more"><button type="button" id="show-community" class="pool-more-btn">${t('cal.showCommunity')}</button></li>`;
  }
  pool.innerHTML = html;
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

function groupLabel(mt) {
  return mt && mt !== 'other' ? t('cal.meal.' + mt) : '';
}
function chipHtml(p, date) {
  const g = groupLabel(p.mealType);
  return `
    <div class="recipe-chip" draggable="true" data-recipe="${p.recipeId}" data-meal="${p.mealType}" data-date="${date}">
      ${g ? `<span class="chip-group">${g}</span>` : ''}
      <span class="chip-title">${esc(p.title)}</span>
      <button type="button" class="chip-group-btn" data-group title="${t('cal.meal.pick')}">+</button>
      <button type="button" class="chip-x" data-remove>×</button>
    </div>
  `;
}

// --- tag als geordnete {recipeId, mealType}-liste (fuer setCalendarDay)
function dayItems(day) {
  return (day.planned_recipes || []).map(p => ({ recipeId: p.recipeId, mealType: p.mealType }));
}
function sameKey(x, rid, mt) { return x.recipeId === rid && x.mealType === (mt || 'other'); }
// --- einfuege-index nach maus-y
function dropIndex(body, y) {
  const chips = [...body.querySelectorAll('.recipe-chip')];
  for (let i = 0; i < chips.length; i++) {
    const b = chips[i].getBoundingClientRect();
    if (y < b.top + b.height / 2) return i;
  }
  return chips.length;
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
      const fromMeal = e.dataTransfer.getData('text/from-meal') || 'other';
      const toDate   = col.dataset.date;
      if (!recipeId) return;

      const toDay = weekData.find(d => d.date === toDate);
      if (!toDay) return;
      const idx = dropIndex(col.querySelector('.day-body'), e.clientY);
      let toItems = dayItems(toDay);

      if (fromDate === toDate) {
        // --- reorder im selben tag
        const cur = toItems.findIndex(x => sameKey(x, recipeId, fromMeal));
        if (cur === -1) return;
        const [m] = toItems.splice(cur, 1);
        toItems.splice(cur < idx ? idx - 1 : idx, 0, m);
        const r = await setCalendarDay(toDate, toItems);
        if (!r.ok) await showAlert(r.error, 'Fehler');
      } else if (fromDate) {
        // --- von anderem tag: in ziel an position, aus quelle raus
        if (!toItems.some(x => sameKey(x, recipeId, fromMeal))) {
          toItems.splice(idx, 0, { recipeId, mealType: fromMeal });
          const r = await setCalendarDay(toDate, toItems);
          if (!r.ok) { await showAlert(r.error, 'Fehler'); await loadWeek(); return; }
        }
        const fromDay = weekData.find(d => d.date === fromDate);
        if (fromDay) await setCalendarDay(fromDate, dayItems(fromDay).filter(x => !sameKey(x, recipeId, fromMeal)));
      } else {
        // --- aus dem pool: an position einfuegen
        if (!toItems.some(x => sameKey(x, recipeId, 'other'))) {
          toItems.splice(idx, 0, { recipeId, mealType: 'other' });
          const r = await setCalendarDay(toDate, toItems);
          if (!r.ok) await showAlert(r.error, 'Fehler');
        }
      }
      await loadWeek();
    });

    // --- tap-to-place (touch): markiertes pool-rezept beim tippen auf den tag setzen
    col.addEventListener('click', async (e) => {
      if (!armedId) return;
      if (e.target.closest('[data-remove]') || e.target.closest('.chip-group-btn')) return;
      const toDate = col.dataset.date;
      const toDay = weekData.find(d => d.date === toDate);
      if (!toDay) return;
      const items = dayItems(toDay);
      if (!items.some(x => sameKey(x, armedId, 'other'))) {
        items.push({ recipeId: armedId, mealType: 'other' });
        const r = await setCalendarDay(toDate, items);
        if (!r.ok) { await showAlert(r.error, 'Fehler'); return; }
      }
      armedId = null;
      pool.querySelectorAll('.pool-item.is-armed').forEach(x => x.classList.remove('is-armed'));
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

// --- gruppen-menü (Frühstück / Mittag / Abend / Sonstiges)
let groupMenu = null;
let menuTarget = null;
function buildGroupMenu() {
  const el = document.createElement('div');
  el.className = 'group-menu';
  el.innerHTML = ['breakfast', 'lunch', 'dinner', 'other']
    .map(mt => `<button type="button" data-mt="${mt}">${t('cal.meal.' + mt)}</button>`).join('');
  document.body.appendChild(el);
  return el;
}
document.addEventListener('click', async (e) => {
  const gbtn = e.target.closest('.chip-group-btn');
  if (gbtn) {
    e.preventDefault();
    const chip = gbtn.closest('.recipe-chip');
    menuTarget = { date: chip.dataset.date, recipeId: chip.dataset.recipe, mealType: chip.dataset.meal };
    const menu = groupMenu || (groupMenu = buildGroupMenu());
    const b = gbtn.getBoundingClientRect();
    menu.style.top  = `${window.scrollY + b.bottom + 4}px`;
    menu.style.left = `${window.scrollX + b.left}px`;
    menu.classList.add('is-open');
    return;
  }
  const opt = e.target.closest('.group-menu [data-mt]');
  if (opt && menuTarget) {
    groupMenu.classList.remove('is-open');
    const mt = opt.dataset.mt;
    const day = weekData.find(d => d.date === menuTarget.date);
    if (day) {
      const items = dayItems(day);
      const i = items.findIndex(x => sameKey(x, menuTarget.recipeId, menuTarget.mealType));
      if (i !== -1 && items[i].mealType !== mt) {
        // --- schon im ziel-slot? dann diesen nur entfernen
        if (items.some((x, j) => j !== i && x.recipeId === menuTarget.recipeId && x.mealType === mt)) items.splice(i, 1);
        else items[i].mealType = mt;
        const r = await setCalendarDay(menuTarget.date, items);
        if (!r.ok) await showAlert(r.error, 'Fehler');
        await loadWeek();
      }
    }
    menuTarget = null;
    return;
  }
  if (groupMenu && !e.target.closest('.group-menu')) groupMenu.classList.remove('is-open');
});

// --- pool-items als drag-quelle
pool.addEventListener('dragstart', e => {
  const item = e.target.closest('.pool-item');
  if (!item) return;
  e.dataTransfer.setData('text/recipe-id', item.dataset.id);
  e.dataTransfer.setData('text/from-date', '');
  e.dataTransfer.setData('text/from-meal', '');
});

// --- tap-to-place: pool-item antippen markiert es (touch-alternative zu drag)
pool.addEventListener('click', async e => {
  // --- community-rezepte dazuholen
  if (e.target.closest('#show-community')) {
    if (!communityLoaded) await loadCommunity();
    showCommunity = true;
    renderPool();
    return;
  }
  const item = e.target.closest('.pool-item');
  if (!item) return;
  const wasArmed = armedId === item.dataset.id;
  pool.querySelectorAll('.pool-item.is-armed').forEach(x => x.classList.remove('is-armed'));
  if (wasArmed) { armedId = null; }
  else { armedId = item.dataset.id; item.classList.add('is-armed'); }
});

document.getElementById('prev-week').addEventListener('click', async () => { weekOffset--; await loadWeek(); });
document.getElementById('next-week').addEventListener('click', async () => { weekOffset++; await loadWeek(); });

loadPool();
loadWeek();
applyI18n();
pageReady();
