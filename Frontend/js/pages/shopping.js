import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import { addDays, startOfWeek } from '../common/format.js';
import {
  getShoppingLists, generateShoppingForWeek, toggleShoppingItem, deleteShoppingList, clearCheckedShopping,
  getShoppingExtras, addShoppingExtra, toggleShoppingExtra, removeShoppingExtra
} from '../common/api.js';
import { t, applyI18n } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';
import { showAlert, showConfirm, showToast } from '../common/dialog.js';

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
          <img class="thumb" src="${g.recipeImage || '/uploads/default/checks_blush.webp'}" alt="">
          <h4>${g.recipeTitle}</h4>
          <span class="muted small">${g.servings} ${t('common.portions') || 'Portionen'}</span>
          <button class="btn ghost sm" type="button" data-delete-list="${gi}" title="Liste löschen">×</button>
        </header>
        <ul class="shop-list">
          ${g.items.map((it, ii) => {
            // --- qty=0 -> nur unit (z.b. "nach geschmack pfeffer")
            const qtyHtml = it.amount > 0
              ? `<span class="qty"><span class="num">${fmtQty(it.amount)}</span> ${it.unit}</span>`
              : (it.unit ? `<span class="qty">${it.unit}</span>` : '');
            return `
            <li class="shop-item ${it.checked ? 'is-done' : ''}">
              <label>
                <span class="checkbox ${it.checked ? 'is-checked' : ''}" data-toggle="${gi}:${ii}"></span>
                ${qtyHtml}
                <span class="name">${it.name}</span>
              </label>
            </li>
          `;
          }).join('')}
        </ul>
      </article>
    `).join('');
  }

  // --- extras
  extrasRoot.innerHTML = extras.map(e => `
    <li class="shop-item ${e.checked ? 'is-done' : ''}">
      <label>
        <span class="checkbox ${e.checked ? 'is-checked' : ''}" data-extra-toggle="${e.id}"></span>
        <span class="name">${e.name}</span>
      </label>
      <button class="btn ghost sm" type="button" data-extra-remove="${e.id}">×</button>
    </li>
  `).join('');

  updateStats();
}

// --- nur die stats neu machen (ohne ganzes grid neu zu rendern)
function updateStats() {
  const allItems = lists.flatMap(g => g.items).concat(extras.map(e => ({ checked: e.checked })));
  const done = allItems.filter(x => x.checked).length;
  document.getElementById('stat-total').textContent = allItems.length;
  document.getElementById('stat-done').textContent  = done;
  document.getElementById('stat-open').textContent  = allItems.length - done;
}

// --- click-delegation
document.body.addEventListener('click', async (e) => {
  // --- recipe-list item toggle (kein full-rerender -> targeted class-toggle)
  const tog = e.target.closest('[data-toggle]');
  if (tog) {
    const [gi, ii] = tog.dataset.toggle.split(':').map(Number);
    const list = lists[gi];
    const newState = !list.items[ii].checked;
    list.items[ii].checked = newState;
    // --- nur item + checkbox class-toggle (kein full-rerender -> targeted class-toggle)
    const itemEl = tog.closest('.shop-item');
    if (itemEl) {
      itemEl.classList.toggle('is-done', newState);
      tog.classList.toggle('is-checked', newState);
    }
    updateStats();
    const r = await toggleShoppingItem(list.id, ii);
    if (!r.ok) { await showAlert(r.error, 'Fehler'); await loadAll(); }
    return;
  }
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
  // --- extras toggle (kein full-rerender -> targeted class-toggle)
  const ext = e.target.closest('[data-extra-toggle]');
  if (ext) {
    const id = ext.dataset.extraToggle;
    const itm = extras.find(x => x.id === id);
    const newState = itm ? !itm.checked : true;
    if (itm) itm.checked = newState;
    const itemEl = ext.closest('.shop-item');
    if (itemEl) {
      itemEl.classList.toggle('is-done', newState);
      ext.classList.toggle('is-checked', newState);
    }
    updateStats();
    const r = await toggleShoppingExtra(id);
    if (!r.ok) { await showAlert(r.error, 'Fehler'); await loadAll(); }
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
});

// --- extras add
extrasForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const txt = extrasForm.text.value.trim();
  if (!txt) return;
  const r = await addShoppingExtra(txt);
  if (!r.ok) { await showAlert(r.error, 'Fehler'); return; }
  extrasForm.reset();
  await loadAll();
});

// --- montag der woche als lokales ISO (nicht UTC -> sonst off-by-one)
function isoLocal(d) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

// --- aus wochenplan generieren
document.getElementById('regenerate').addEventListener('click', async () => {
  const monday = isoLocal(startOfWeek(new Date()));
  const r = await generateShoppingForWeek(monday);
  if (!r.ok) { await showAlert(r.error, 'Fehler'); return; }
  await loadAll();
});

// --- erledigte aufräumen
document.getElementById('clear-checked').addEventListener('click', async () => {
  if (!(await showConfirm('Erledigte Einträge wirklich löschen?', { danger: true }))) return;
  const r = await clearCheckedShopping();
  if (!r.ok) { await showAlert(r.error, 'Fehler'); return; }
  await loadAll();
});

loadAll();
applyI18n();
pageReady();
