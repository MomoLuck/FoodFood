import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import { getRecipe } from '../common/mockdata.js';
import { t, applyI18n } from '../common/i18n.js';

if (!requireAuth()) throw new Error('redirecting');

renderSidebar('recipes');

// --- bestehendes rezept laden falls ?id=...
const params = new URLSearchParams(location.search);
const editing = getRecipe(params.get('id'));
const form = document.getElementById('editor-form');

if (editing) {
  document.getElementById('editor-title').innerHTML = `<span>${t('editor.editTitle')}</span><em>.</em>`;
  form.title.value    = editing.title;
  form.blurb.value    = editing.blurb;
  form.cookTime.value = editing.cookTime;
  form.portions.value = editing.portions;
  form.level.value    = editing.level;
  form.tags.value     = editing.tags.join(', ');
}

// --- ingredient/step zeilen
const ingList  = document.getElementById('ingredients');
const stepList = document.getElementById('steps');

function ingredientRow(i = { qty: '', unit: '', name: '' }) {
  const li = document.createElement('li');
  li.className = 'dnd-item';
  li.draggable = true;
  li.innerHTML = `
    <span class="dnd-handle" aria-hidden="true">⋮⋮</span>
    <input class="input" type="text" value="${i.qty}" placeholder="${t('editor.ing.qty')}" style="max-width:80px">
    <input class="input" type="text" value="${i.unit}" placeholder="${t('editor.ing.unit')}" style="max-width:90px">
    <input class="input" type="text" value="${i.name}" placeholder="${t('editor.ing.name')}">
    <button class="btn ghost sm" type="button" data-remove>×</button>
  `;
  return li;
}
function stepRow(text = '') {
  const li = document.createElement('li');
  li.className = 'dnd-item';
  li.draggable = true;
  li.innerHTML = `
    <span class="dnd-handle" aria-hidden="true">⋮⋮</span>
    <textarea class="input textarea" rows="2" placeholder="${t('editor.step.placeholder')}">${text}</textarea>
    <button class="btn ghost sm" type="button" data-remove>×</button>
  `;
  return li;
}

// --- bestehende daten in listen befuellen oder einen leeren eintrag
if (editing) {
  editing.ingredients.forEach(i => ingList.appendChild(ingredientRow(i)));
  editing.steps.forEach(s => stepList.appendChild(stepRow(s)));
} else {
  ingList.appendChild(ingredientRow());
  stepList.appendChild(stepRow());
}

document.getElementById('add-ingredient').addEventListener('click', () => ingList.appendChild(ingredientRow()));
document.getElementById('add-step').addEventListener('click',       () => stepList.appendChild(stepRow()));

// --- entfernen-button (delegation)
[ingList, stepList].forEach(list => {
  list.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove]');
    if (btn) btn.closest('.dnd-item').remove();
  });
});

// --- vanilla drag&drop fuer beide listen
[ingList, stepList].forEach(list => {
  let dragged = null;
  list.addEventListener('dragstart', (e) => {
    const item = e.target.closest('.dnd-item');
    if (!item) return;
    dragged = item;
    item.classList.add('is-dragging');
  });
  list.addEventListener('dragend', () => {
    if (dragged) dragged.classList.remove('is-dragging');
    dragged = null;
  });
  list.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (!dragged) return;
    const items = [...list.querySelectorAll('.dnd-item:not(.is-dragging)')];
    const after = items.find(it => {
      const r = it.getBoundingClientRect();
      return e.clientY < r.top + r.height / 2;
    });
    if (after) list.insertBefore(dragged, after);
    else list.appendChild(dragged);
  });
});

// --- submit (mockup-pass -> zurueck zur liste)
form.addEventListener('submit', (e) => {
  e.preventDefault();
  location.href = 'recipes.html';
});

applyI18n();
