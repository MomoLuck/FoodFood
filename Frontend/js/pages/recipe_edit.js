import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import { getRecipeById, createRecipe, updateRecipe, uploadImage } from '../common/api.js';
import { t, applyI18n } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';

if (!requireAuth()) throw new Error('redirecting');

renderSidebar('recipes');

const params = new URLSearchParams(location.search);
const editingId = params.get('id');
const form = document.getElementById('editor-form');
const ingList  = document.getElementById('ingredients');
const stepList = document.getElementById('steps');
const imageDrop    = document.getElementById('image-drop');
const imageInput   = document.getElementById('image-input');
const imagePreview = imageDrop.querySelector('.image-drop-preview');
const imageHint    = imageDrop.querySelector('.image-drop-hint');

let imageUrl = null;        // gesetzt nach upload bzw. beim load eines existing recipe
let uploading = false;      // prevent doppel-uploads
let currentIsPublic = true; // public-toggle wird auf der view-page gesetzt; bei neu = default public

// --- ingredient/step zeilen
function ingredientRow(i = { qty: '', unit: '', name: '' }) {
  const li = document.createElement('li');
  li.className = 'dnd-item';
  li.draggable = true;
  li.innerHTML = `
    <span class="dnd-handle" aria-hidden="true">⋮⋮</span>
    <input class="input ing-qty" type="text" value="${i.qty}" placeholder="${t('editor.ing.qty')}" style="max-width:80px">
    <input class="input ing-unit" type="text" list="unit-suggestions" value="${i.unit}" placeholder="${t('editor.ing.unit')}" style="max-width:90px">
    <input class="input ing-name" type="text" value="${i.name}" placeholder="${t('editor.ing.name')}">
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
    <textarea class="input textarea step-text" rows="2" placeholder="${t('editor.step.placeholder')}">${text}</textarea>
    <button class="btn ghost sm" type="button" data-remove>×</button>
  `;
  return li;
}

// --- bestehendes rezept laden falls ?id=...
async function loadEditing() {
  if (!editingId) {
    ingList.appendChild(ingredientRow());
    stepList.appendChild(stepRow());
    return;
  }
  const res = await getRecipeById(editingId);
  if (!res.ok || !res.data) {
    alert(res.error || 'Rezept nicht gefunden');
    location.href = 'recipes';
    return;
  }
  const r = res.data;
  document.getElementById('editor-title').innerHTML = `<span>${t('editor.editTitle')}</span><em>.</em>`;
  form.title.value    = r.title;
  form.blurb.value    = r.blurb;
  form.cookTime.value = r.cookTime;
  form.portions.value = r.portions;
  form.level.value    = r.level;
  form.tags.value     = r.tags.join(', ');
  currentIsPublic     = !!r.isPublic;
  imageUrl            = r.imageUrl;
  setImagePreview(r.imageUrl);
  r.ingredients.forEach(i => ingList.appendChild(ingredientRow(i)));
  r.steps.forEach(s => stepList.appendChild(stepRow(s)));
}

// --- image-drop: preview + click-to-upload + drag&drop
function setImagePreview(url) {
  if (!url) {
    imagePreview.hidden = true;
    imagePreview.removeAttribute('src');
    imageHint.hidden = false;
    return;
  }
  imagePreview.src = url;
  imagePreview.hidden = false;
  imageHint.hidden = true;
}

async function handleFile(file) {
  if (!file || uploading) return;
  uploading = true;
  imageDrop.classList.add('is-uploading');
  const res = await uploadImage(file);
  uploading = false;
  imageDrop.classList.remove('is-uploading');
  if (!res.ok) { alert(res.error); return; }
  imageUrl = res.data.imageUrl;
  setImagePreview(imageUrl);
}

// --- click auf drop-zone -> input oeffnen (genau einmal)
imageDrop.addEventListener('click', () => imageInput.click());
imageDrop.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); imageInput.click(); }
});

// --- input change -> upload, dann input leeren damit gleiche datei wieder funktioniert
imageInput.addEventListener('change', async () => {
  const file = imageInput.files && imageInput.files[0];
  await handleFile(file);
  imageInput.value = '';
});

// --- drag&drop
imageDrop.addEventListener('dragover',  e => { e.preventDefault(); imageDrop.classList.add('is-drop'); });
imageDrop.addEventListener('dragleave', () => imageDrop.classList.remove('is-drop'));
imageDrop.addEventListener('drop', async (e) => {
  e.preventDefault();
  imageDrop.classList.remove('is-drop');
  const file = e.dataTransfer.files && e.dataTransfer.files[0];
  await handleFile(file);
});

// --- buttons + click-delegation
document.getElementById('add-ingredient').addEventListener('click', () => ingList.appendChild(ingredientRow()));
document.getElementById('add-step').addEventListener('click',       () => stepList.appendChild(stepRow()));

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

// --- form-werte einsammeln
function collectForm() {
  const ingredients = [...ingList.querySelectorAll('.dnd-item')].map(li => ({
    qty:  li.querySelector('.ing-qty').value,
    unit: li.querySelector('.ing-unit').value,
    name: li.querySelector('.ing-name').value
  })).filter(i => i.name.trim());

  const steps = [...stepList.querySelectorAll('.dnd-item')]
    .map(li => li.querySelector('.step-text').value.trim())
    .filter(Boolean);

  return {
    title:    form.title.value.trim(),
    blurb:    form.blurb.value.trim(),
    cookTime: form.cookTime.value,
    portions: form.portions.value,
    level:    form.level.value,
    tags:     form.tags.value.split(',').map(s => s.trim()).filter(Boolean),
    ingredients,
    steps,
    isPublic: currentIsPublic,
    imageUrl
  };
}

// --- submit -> create oder update
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = collectForm();
  if (!data.title) { alert('Titel fehlt'); return; }
  if (!data.ingredients.length) { alert('Mindestens eine Zutat'); return; }
  if (!data.cookTime || !data.portions) { alert('Zeit und Portionen ausfuellen'); return; }

  const res = editingId
    ? await updateRecipe(editingId, data)
    : await createRecipe(data);

  if (!res.ok) { alert(res.error); return; }
  location.href = 'recipes';
});

loadEditing();
applyI18n();
pageReady();
