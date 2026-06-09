import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import {
  getShoppingLists, generateShoppingForWeek, generateShoppingForRecipe, toggleShoppingItem,
  deleteShoppingList, clearAllShopping,
  getShoppingExtras, addShoppingExtra, toggleShoppingExtra, removeShoppingExtra, listFavourites
} from '../common/api.js';
import { t, applyI18n } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';
import { showAlert, showConfirm, showToast } from '../common/dialog.js';
import { esc } from '../common/escape.js';

if (!requireAuth()) throw new Error('redirecting');
renderSidebar('shopping');

let lists  = [];
let extras = [];

const groupRoot  = document.getElementById('recipe-groups');
const extrasRoot = document.getElementById('extras-list');
const extrasForm = document.getElementById('extras-form');

// --- alles vom backend laden / rendern
async function loadAll() {
  const [ls, ex] = await Promise.all([getShoppingLists(), getShoppingExtras()]);
  lists  = ls.ok ? ls.data : [];
  extras = ex.ok ? ex.data : [];
  render();
}

// --- number formatting
function fmtQty(q) {
  if (q >= 100) return Math.round(q);
  if (q >= 10)  return Math.round(q * 10) / 10;
  return Math.round(q * 100) / 100;
}

function render() {
  // --- recipe-groups
  if (!lists.length) {
    groupRoot.innerHTML = `<div class="empty-state">${t('shop.empty') || 'Liste leer. Generiere aus dem Wochenplan.'}</div>`;
  } else {
    groupRoot.innerHTML = lists.map((g, gi) => `
      <article class="shop-group">
        <header class="shop-group-head">
          <img class="thumb" src="${esc(g.recipeImage || '/uploads/default/checks_blush.webp')}" alt="">
          <h4>${esc(g.recipeTitle)}</h4>
          <div class="serv-edit">
            <button class="serv-btn" type="button" data-serv-step="${gi}:-1">‹</button>
            <span class="serv-val" data-serv-val="${gi}">${g.servings}</span>
            <button class="serv-btn" type="button" data-serv-step="${gi}:1">›</button>
            <span class="muted small">${t('common.portions') || 'Portionen'}</span>
          </div>
          <button class="btn ghost sm" type="button" data-delete-list="${gi}" title="Liste löschen">×</button>
        </header>
        <ul class="shop-list">
          ${g.items.map((it, ii) => {
            // --- qty=0 -> nur unit (z.b. "nach geschmack pfeffer")
            const qtyHtml = it.amount > 0
              ? `<span class="qty"><span class="num">${fmtQty(it.amount)}</span> ${esc(it.unit)}</span>`
              : `<span class="qty">${esc(it.unit || '')}</span>`;
            return `
            <li class="shop-item shop-item-grid ${it.checked ? 'is-done' : ''}" data-toggle="${gi}:${ii}">
              <span class="checkbox ${it.checked ? 'is-checked' : ''}"></span>
              ${qtyHtml}
              <span class="name">${esc(it.name)}</span>
            </li>
          `;
          }).join('')}
        </ul>
      </article>
    `).join('');
  }

  // --- extras (gleiche zeile wie rezept-items: checkbox, menge+einheit, name)
  extrasRoot.innerHTML = extras.map(e => {
    const qtyHtml = e.amount > 0
      ? `<span class="qty"><span class="num">${fmtQty(e.amount)}</span> ${esc(e.unit)}</span>`
      : `<span class="qty">${esc(e.unit || '')}</span>`;
    return `
    <li class="shop-item shop-item-grid shop-extra ${e.checked ? 'is-done' : ''}" data-extra-toggle="${e.id}">
      <span class="checkbox ${e.checked ? 'is-checked' : ''}"></span>
      ${qtyHtml}
      <span class="name">${esc(e.name)}</span>
      <button class="btn ghost sm extra-x" type="button" data-extra-remove="${e.id}">×</button>
    </li>
  `;
  }).join('');

  updateStats();
}

// --- bar + prozent zusammen per rAF animieren (unabhaengig von CSS-transition/reduced-motion)
let shownPct = 0;
let progressRAF = null;
function animateProgress(to) {
  const fill  = document.getElementById('progress-fill');
  const pctEl = document.getElementById('progress-pct');
  const from = shownPct;
  if (progressRAF) cancelAnimationFrame(progressRAF);
  const start = performance.now();
  const dur = 500;
  function tick(now) {
    const p = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    const val = from + (to - from) * eased;
    shownPct = val;
    fill.style.transform = `scaleX(${val / 100})`;
    pctEl.textContent = Math.round(val) + '%';
    if (p < 1) progressRAF = requestAnimationFrame(tick);
    else { shownPct = to; progressRAF = null; }
  }
  progressRAF = requestAnimationFrame(tick);
}

// --- fortschritt
function updateStats() {
  const allItems = lists.flatMap(g => g.items).concat(extras.map(e => ({ checked: e.checked })));
  const total = allItems.length;
  const done = allItems.filter(x => x.checked).length;
  const pct = total ? Math.round(done / total * 100) : 0;
  animateProgress(pct);
  document.getElementById('progress-text').textContent = `${done} / ${total}`;
}

// --- portionen einer liste aendern (debounced regenerate)
const servTimers = {};
function changeServings(gi, delta) {
  const g = lists[gi];
  if (!g) return;
  const next = Math.max(1, Math.min(99, g.servings + delta));
  if (next === g.servings) return;
  g.servings = next;
  const valEl = document.querySelector(`[data-serv-val="${gi}"]`);
  if (valEl) valEl.textContent = next;
  clearTimeout(servTimers[g.recipeId]);
  servTimers[g.recipeId] = setTimeout(async () => {
    const r = await generateShoppingForRecipe(g.recipeId, next);
    if (!r.ok) await showAlert(r.error, 'Fehler');
    await loadAll();
  }, 450);
}

// --- click-delegation. buttons (löschen/remove/portionen) VOR der ganze-zeile-toggle pruefen
document.body.addEventListener('click', async (e) => {
  // --- list löschen
  const del = e.target.closest('[data-delete-list]');
  if (del) {
    const gi = parseInt(del.dataset.deleteList, 10);
    if (!(await showConfirm('Liste löschen?', { danger: true }))) return;
    const r = await deleteShoppingList(lists[gi].id);
    if (!r.ok) { await showAlert(r.error, 'Fehler'); return; }
    await loadAll();
    return;
  }
  // --- portionen +/-
  const serv = e.target.closest('[data-serv-step]');
  if (serv) {
    const [gi, d] = serv.dataset.servStep.split(':').map(Number);
    changeServings(gi, d);
    return;
  }
  // --- extras remove
  const rm = e.target.closest('[data-extra-remove]');
  if (rm) {
    const r = await removeShoppingExtra(rm.dataset.extraRemove);
    if (!r.ok) { await showAlert(r.error, 'Fehler'); return; }
    await loadAll();
    return;
  }
  // --- favorit auf die liste setzen
  const fav = e.target.closest('.fav-add');
  if (fav) {
    const r = await generateShoppingForRecipe(fav.dataset.fav, parseInt(fav.dataset.serv, 10) || 1);
    if (!r.ok) { await showAlert(r.error, 'Fehler'); return; }
    showToast(t('shop.added'));
    await loadAll();
    return;
  }
  // --- recipe-item abhaken (ganze zeile, targeted toggle fuer animation)
  const tog = e.target.closest('[data-toggle]');
  if (tog) {
    const [gi, ii] = tog.dataset.toggle.split(':').map(Number);
    const list = lists[gi];
    const newState = !list.items[ii].checked;
    list.items[ii].checked = newState;
    tog.classList.toggle('is-done', newState);
    tog.querySelector('.checkbox').classList.toggle('is-checked', newState);
    updateStats();
    const r = await toggleShoppingItem(list.id, ii);
    if (!r.ok) { await showAlert(r.error, 'Fehler'); await loadAll(); }
    return;
  }
  // --- extra abhaken (ganze zeile)
  const ext = e.target.closest('[data-extra-toggle]');
  if (ext) {
    const id = ext.dataset.extraToggle;
    const itm = extras.find(x => x.id === id);
    const newState = itm ? !itm.checked : true;
    if (itm) itm.checked = newState;
    ext.classList.toggle('is-done', newState);
    ext.querySelector('.checkbox').classList.toggle('is-checked', newState);
    updateStats();
    const r = await toggleShoppingExtra(id);
    if (!r.ok) { await showAlert(r.error, 'Fehler'); await loadAll(); }
    return;
  }
});

// --- favoriten als quick-add quelle
async function loadFavPicker() {
  const r = await listFavourites();
  const favs = r.ok ? r.data : [];
  const el = document.getElementById('fav-picker');
  if (!favs.length) { el.innerHTML = `<div class="muted small fav-empty">${t('shop.noFavs')}</div>`; return; }
  el.innerHTML = favs.map(f => `
    <button class="fav-add" type="button" data-fav="${f.id}" data-serv="${f.portions}">
      <img src="${esc(f.imageUrl)}" alt="">
      <span class="fav-add-name">${esc(f.title)}</span>
      <span class="fav-add-plus">+</span>
    </button>
  `).join('');
}

// --- erlaubte einheiten (wie datalist) -> nur die kommen durch
const UNITS = ['g', 'kg', 'ml', 'l', 'EL', 'TL', 'Stk', 'Prise', 'Tasse', 'Zehe', 'Bund'];

// --- extras add (menge + einheit + name)
extrasForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const txt = extrasForm.text.value.trim();
  if (!txt) return;
  const qty = parseFloat(extrasForm.qty.value.replace(',', '.')) || 0;
  const typed = extrasForm.unit.value.trim();
  const unit = UNITS.find(u => u.toLowerCase() === typed.toLowerCase()) || '';
  const r = await addShoppingExtra(txt, qty, unit);
  if (!r.ok) { await showAlert(r.error, 'Fehler'); return; }
  extrasForm.reset();
  await loadAll();
});

// --- lokales ISO (nicht UTC -> sonst off-by-one)
function isoLocal(d) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

// --- aus wochenplan: dropdown fuer N tage ab heute
const genMenu = document.getElementById('gen-menu');
document.getElementById('regenerate').addEventListener('click', (e) => {
  e.stopPropagation();
  genMenu.classList.toggle('is-open');
});
genMenu.addEventListener('click', async (e) => {
  const opt = e.target.closest('[data-days]');
  if (!opt) return;
  genMenu.classList.remove('is-open');
  const r = await generateShoppingForWeek(isoLocal(new Date()), parseInt(opt.dataset.days, 10));
  if (!r.ok) { await showAlert(r.error, 'Fehler'); return; }
  await loadAll();
});
document.addEventListener('click', () => genMenu.classList.remove('is-open'));

// --- alle rezept-listen löschen
document.getElementById('clear-all').addEventListener('click', async () => {
  if (!lists.length) return;
  if (!(await showConfirm('Alle Rezepte von der Liste löschen?', { danger: true }))) return;
  const r = await clearAllShopping();
  if (!r.ok) { await showAlert(r.error, 'Fehler'); return; }
  await loadAll();
});

loadAll();
loadFavPicker();
applyI18n();
pageReady();
