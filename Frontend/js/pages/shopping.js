import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import { recipes, weekPlan } from '../common/mockdata.js';
import { t, applyI18n } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';

if (!requireAuth()) throw new Error('redirecting');

renderSidebar('shopping');

// --- liste aus geplanten rezepten generieren, gleiche zutat+einheit zusammenfuehren
function buildList() {
  const groups = [];
  const planned = weekPlan.filter(Boolean).map(id => recipes.find(r => r.id === id));
  planned.forEach(r => {
    const items = r.ingredients.map(i => ({
      key:  `${i.name}__${i.unit}`,
      name: i.name,
      qty:  i.qty,
      unit: i.unit,
      done: false
    }));
    groups.push({ recipeId: r.id, title: r.title, imageUrl: r.imageUrl, items });
  });
  return groups;
}

let groups = buildList();
let extras = [];

const groupRoot = document.getElementById('recipe-groups');
const extrasRoot = document.getElementById('extras-list');
const extrasForm = document.getElementById('extras-form');

// --- rendert alle gruppen + summen
function render() {
  groupRoot.innerHTML = groups.map((g, gi) => `
    <article class="shop-group">
      <header class="shop-group-head">
        <img class="thumb" src="${g.imageUrl}" alt="">
        <h4>${g.title}</h4>
        <button class="btn ghost sm" type="button" data-bulk="${gi}">${t('shop.bulk')}</button>
      </header>
      <ul class="shop-list">
        ${g.items.map((it, ii) => `
          <li class="shop-item ${it.done ? 'is-done' : ''}">
            <label>
              <span class="checkbox ${it.done ? 'is-checked' : ''}" data-toggle="${gi}:${ii}"></span>
              <span class="qty"><span class="num">${it.qty}</span> ${it.unit}</span>
              <span class="name">${it.name}</span>
            </label>
          </li>
        `).join('')}
      </ul>
    </article>
  `).join('') || `<div class="empty-state">${t('shop.empty')}</div>`;

  extrasRoot.innerHTML = extras.map((e, i) => `
    <li class="shop-item ${e.done ? 'is-done' : ''}">
      <label>
        <span class="checkbox ${e.done ? 'is-checked' : ''}" data-extra="${i}"></span>
        <span class="name">${e.text}</span>
      </label>
      <button class="btn ghost sm" type="button" data-extra-remove="${i}">×</button>
    </li>
  `).join('');

  // --- summen
  const all  = groups.flatMap(g => g.items).concat(extras);
  const done = all.filter(x => x.done).length;
  document.getElementById('stat-total').textContent = all.length;
  document.getElementById('stat-done').textContent  = done;
  document.getElementById('stat-open').textContent  = all.length - done;
}

// --- click-delegation
document.body.addEventListener('click', (e) => {
  const tog = e.target.closest('[data-toggle]');
  if (tog) {
    const [gi, ii] = tog.dataset.toggle.split(':').map(Number);
    groups[gi].items[ii].done = !groups[gi].items[ii].done;
    render();
    return;
  }
  const ex = e.target.closest('[data-extra]');
  if (ex) {
    const i = parseInt(ex.dataset.extra, 10);
    extras[i].done = !extras[i].done;
    render();
    return;
  }
  const rm = e.target.closest('[data-extra-remove]');
  if (rm) {
    extras.splice(parseInt(rm.dataset.extraRemove, 10), 1);
    render();
    return;
  }
  const bulk = e.target.closest('[data-bulk]');
  if (bulk) {
    const gi = parseInt(bulk.dataset.bulk, 10);
    const allDone = groups[gi].items.every(it => it.done);
    groups[gi].items.forEach(it => it.done = !allDone);
    render();
  }
});

extrasForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const txt = extrasForm.text.value.trim();
  if (!txt) return;
  extras.push({ text: txt, done: false });
  extrasForm.reset();
  render();
});

document.getElementById('regenerate').addEventListener('click', () => {
  groups = buildList();
  render();
});
document.getElementById('clear-checked').addEventListener('click', () => {
  groups.forEach(g => g.items = g.items.filter(it => !it.done));
  extras = extras.filter(e => !e.done);
  render();
});

render();
applyI18n();
pageReady();
