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
  li.className = 'row-item';
  li.draggable = true;
  li.innerHTML = `
    <span class="row-handle" aria-hidden="true">⋮⋮</span>
    <input class="row-input qty-input ing-qty"  type="text" value="${i.qty}"  placeholder="${t('editor.ing.qty')}">
    <input class="row-input unit-input ing-unit" type="text" list="unit-suggestions" value="${i.unit}" placeholder="${t('editor.ing.unit')}">
    <input class="row-input name-input ing-name" type="text" value="${i.name}" placeholder="${t('editor.ing.name')}">
    <button class="row-remove" type="button" data-remove aria-label="entfernen">×</button>
  `;
  return li;
}
function stepRow(text = '') {
  const li = document.createElement('li');
  li.className = 'row-item';
  li.draggable = true;
  // --- step-num wird per CSS counter dynamisch über ol-counter gemacht; hier eine badge mit ::before
  li.innerHTML = `
    <span class="row-handle" aria-hidden="true">⋮⋮</span>
    <span class="step-num-badge" aria-hidden="true"></span>
    <textarea class="row-input step-text" rows="2" placeholder="${t('editor.step.placeholder')}">${text}</textarea>
    <button class="row-remove" type="button" data-remove aria-label="entfernen">×</button>
  `;
  return li;
}

// --- step-nummern neu durchnummerieren wenn liste sich aendert
function renumberSteps() {
  [...stepList.querySelectorAll('.step-num-badge')].forEach((badge, i) => {
    badge.textContent = i + 1;
  });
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
  renumberSteps();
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
document.getElementById('add-step').addEventListener('click',       () => { stepList.appendChild(stepRow()); renumberSteps(); });

[ingList, stepList].forEach(list => {
  list.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove]');
    if (btn) { btn.closest('.row-item').remove(); renumberSteps(); }
  });
});

// --- vanilla drag&drop fuer beide listen
[ingList, stepList].forEach(list => {
  let dragged = null;
  list.addEventListener('dragstart', (e) => {
    const item = e.target.closest('.row-item');
    if (!item) return;
    dragged = item;
    item.classList.add('is-dragging');
  });
  list.addEventListener('dragend', () => {
    if (dragged) dragged.classList.remove('is-dragging');
    dragged = null;
    renumberSteps();
  });
  list.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (!dragged) return;
    const items = [...list.querySelectorAll('.row-item:not(.is-dragging)')];
    const after = items.find(it => {
      const r = it.getBoundingClientRect();
      return e.clientY < r.top + r.height / 2;
    });
    if (after) list.insertBefore(dragged, after);
    else list.appendChild(dragged);
  });
});

// --- KI-Import modal
const aiModal     = document.getElementById('ai-modal');
const aiOpenBtn   = document.getElementById('ai-open-btn');
const aiCloseBtn  = document.getElementById('ai-close-btn');
const aiCancelBtn = document.getElementById('ai-cancel-btn');
const aiImportBtn = document.getElementById('ai-import-btn');
const aiUrlInput  = document.getElementById('ai-url-input');

function openAiModal()  { aiModal.hidden = false; setTimeout(() => aiUrlInput.focus(), 50); }
function closeAiModal() { aiModal.hidden = true; aiUrlInput.value = ''; }

aiOpenBtn.addEventListener('click', openAiModal);
aiCloseBtn.addEventListener('click', closeAiModal);
aiCancelBtn.addEventListener('click', closeAiModal);
aiModal.addEventListener('click', (e) => { if (e.target === aiModal) closeAiModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !aiModal.hidden) closeAiModal(); });
aiImportBtn.addEventListener('click', () => {
  // --- backend-endpoint kommt spaeter (deadline 28.05.). vorerst placeholder.
  alert(t('editor.ai.notReady') || 'KI-Import ist noch nicht eingebaut. URL gemerkt: ' + aiUrlInput.value);
  closeAiModal();
});

// --- form-werte einsammeln
function collectForm() {
  const ingredients = [...ingList.querySelectorAll('.row-item')].map(li => ({
    qty:  li.querySelector('.ing-qty').value,
    unit: li.querySelector('.ing-unit').value,
    name: li.querySelector('.ing-name').value
  })).filter(i => i.name.trim());

  const steps = [...stepList.querySelectorAll('.row-item')]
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
