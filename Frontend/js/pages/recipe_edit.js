import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import { getRecipeById, createRecipe, updateRecipe, uploadImage, aiImportFromUrl, aiImportFromImage, listRecipes, listFeed, getMe } from '../common/api.js';
import { showAlert } from '../common/dialog.js';
import { t, applyI18n } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';
import { esc } from '../common/escape.js';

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

let imageUrl = null;
let uploading = false;
let currentIsPublic = true;
let privateByImport = false;

// --- ingredient + step zeilen
function ingredientRow(i = { qty: '', unit: '', name: '' }) {
  const li = document.createElement('li');
  li.className = 'row-item';
  li.draggable = true;
  li.innerHTML = `
    <span class="row-handle" aria-hidden="true">⋮⋮</span>
    <input class="row-input qty-input ing-qty"  type="text" value="${esc(i.qty)}"  placeholder="${t('editor.ing.qty')}">
    <input class="row-input unit-input ing-unit" type="text" list="unit-suggestions" value="${esc(i.unit)}" placeholder="${t('editor.ing.unit')}">
    <input class="row-input name-input ing-name" type="text" value="${esc(i.name)}" placeholder="${t('editor.ing.name')}">
    <button class="row-remove" type="button" data-remove aria-label="entfernen">×</button>
  `;
  return li;
}

function groupHeaderRow(label = '') {
  const li = document.createElement('li');
  li.className = 'row-item ing-group-header';
  li.draggable = true;
  li.innerHTML = `
    <span class="row-handle" aria-hidden="true">⋮⋮</span>
    <span class="group-marker" aria-hidden="true">↳</span>
    <input class="row-input group-input" type="text" value="${esc(label)}" placeholder="${t('editor.ing.groupPh') || 'z.B. für Soße'}">
    <button class="row-remove" type="button" data-remove aria-label="entfernen">×</button>
  `;
  return li;
}
function stepRow(step = { title: '', text: '' }) {
  // --- backward-compatability
  if (typeof step === 'string') step = { title: '', text: step };
  const li = document.createElement('li');
  li.className = 'row-item step-row';
  li.draggable = true;
  li.innerHTML = `
    <span class="row-handle" aria-hidden="true">⋮⋮</span>
    <span class="step-num-badge" aria-hidden="true"></span>
    <div class="step-fields">
      <input class="row-input step-title" type="text" value="${esc(step.title || '')}" placeholder="${t('editor.step.titlePh') || 'Titel (optional)'}">
      <textarea class="row-input step-text" rows="2" placeholder="${t('editor.step.placeholder')}">${esc(step.text || '')}</textarea>
    </div>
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

// --- bestehendes rezept laden
async function loadEditing() {
  if (!editingId) {
    ingList.appendChild(ingredientRow());
    stepList.appendChild(stepRow());
    return;
  }
  const res = await getRecipeById(editingId);
  if (!res.ok || !res.data) {
    await showAlert(res.error || 'Rezept nicht gefunden', 'Fehler');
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
  // --- ingredients in reihenfolg (bei wechsel der groups einen header dazwischen einfuegen)
  let lastGroup = '';
  r.ingredients.forEach(i => {
    const g = (i.group || '').trim();
    if (g !== lastGroup) {
      if (g) ingList.appendChild(groupHeaderRow(g));
      lastGroup = g;
    }
    ingList.appendChild(ingredientRow(i));
  });
  r.steps.forEach(s => stepList.appendChild(stepRow(s)));
  renumberSteps();
}

// --- image-upload (preview + click-to-upload + drag&drop)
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
  if (!res.ok) { await showAlert(res.error, 'Fehler'); return; }
  imageUrl = res.data.imageUrl;
  setImagePreview(imageUrl);
  // --- eigenes foto statt importiertem -> wieder oeffentlich wie vorher
  if (privateByImport) { currentIsPublic = true; privateByImport = false; }
}

// --- click auf drop-zone -> input öffnen
imageDrop.addEventListener('click', () => imageInput.click());
imageDrop.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); imageInput.click(); }
});

// --- input change -> upload -> input clearen 
imageInput.addEventListener('change', async () => {
  const file = imageInput.files && imageInput.files[0];
  await handleFile(file);
  imageInput.value = '';
});

// --- drag & drop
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
document.getElementById('add-ingredient-group').addEventListener('click', () => ingList.appendChild(groupHeaderRow()));
document.getElementById('add-step').addEventListener('click',       () => { stepList.appendChild(stepRow()); renumberSteps(); });

[ingList, stepList].forEach(list => {
  list.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove]');
    if (btn) { btn.closest('.row-item').remove(); renumberSteps(); }
  });
});

// --- vanilla drag&drop für beide listen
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

// --- KI-Import (tabs URL | Bild)
const aiModal      = document.getElementById('ai-modal');
const aiOpenBtn    = document.getElementById('ai-open-btn');
const aiCloseBtn   = document.getElementById('ai-close-btn');
const aiCancelBtn  = document.getElementById('ai-cancel-btn');
const aiImportBtn  = document.getElementById('ai-import-btn');
const aiUrlInput   = document.getElementById('ai-url-input');
const aiImageDrop  = document.getElementById('ai-image-drop');
const aiImageInput = document.getElementById('ai-image-input');
const aiImagePreview = aiImageDrop.querySelector('.image-drop-preview');
const aiStatus     = document.getElementById('ai-status');

let aiTab = 'url';
let aiImageFile = null;

function setAiTab(tab) {
  aiTab = tab;
  document.querySelectorAll('[data-ai-tab]').forEach(el => el.classList.toggle('is-active', el.dataset.aiTab === tab));
  document.querySelectorAll('[data-ai-pane]').forEach(el => el.hidden = el.dataset.aiPane !== tab);
}
document.querySelectorAll('[data-ai-tab]').forEach(el => el.addEventListener('click', () => setAiTab(el.dataset.aiTab)));

function openAiModal()  { aiModal.hidden = false; setTimeout(() => aiUrlInput.focus(), 50); }
function closeAiModal() {
  aiModal.hidden = true;
  aiUrlInput.value = '';
  aiImageInput.value = '';
  aiImageFile = null;
  aiImagePreview.hidden = true;
  aiImagePreview.removeAttribute('src');
  aiImageDrop.querySelector('.image-drop-hint').hidden = false;
  aiStatus.hidden = true;
  aiStatus.textContent = '';
  setAiTab('url');
}

aiOpenBtn.addEventListener('click', openAiModal);
aiCloseBtn.addEventListener('click', closeAiModal);
aiCancelBtn.addEventListener('click', closeAiModal);
aiModal.addEventListener('click', (e) => { if (e.target === aiModal) closeAiModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !aiModal.hidden) closeAiModal(); });

// --- image-drop (für den AI-tab)
aiImageDrop.addEventListener('click', () => aiImageInput.click());
aiImageDrop.addEventListener('dragover',  e => { e.preventDefault(); aiImageDrop.classList.add('is-drop'); });
aiImageDrop.addEventListener('dragleave', () => aiImageDrop.classList.remove('is-drop'));
aiImageDrop.addEventListener('drop', e => {
  e.preventDefault();
  aiImageDrop.classList.remove('is-drop');
  const file = e.dataTransfer.files && e.dataTransfer.files[0];
  if (file) handleAiImage(file);
});
aiImageInput.addEventListener('change', () => {
  const file = aiImageInput.files && aiImageInput.files[0];
  if (file) handleAiImage(file);
});
function handleAiImage(file) {
  aiImageFile = file;
  aiImagePreview.src = URL.createObjectURL(file);
  aiImagePreview.hidden = false;
  aiImageDrop.querySelector('.image-drop-hint').hidden = true;
}

// --- recipe-json (backend -> form)
function fillFromRecipe(r) {
  if (r.title)       form.title.value    = r.title;
  if (r.description) form.blurb.value    = r.description;
  if (r.cookTime)    form.cookTime.value = r.cookTime;
  if (r.servings)    form.portions.value = r.servings;
  if (r.level && ['easy','medium','hard'].includes(r.level)) form.level.value = r.level;
  if (Array.isArray(r.tags))        form.tags.value = r.tags.join(', ');
  // --- AI-import kann image_url mitgeben (von der source-URL)
  //     fremdes foto -> nur in privaten rezepten, ein schon oeffentliches behaelt sein bild
  if (r.image_url && !(editingId && currentIsPublic)) {
    imageUrl = r.image_url;
    setImagePreview(r.image_url);
    if (currentIsPublic) { currentIsPublic = false; privateByImport = true; }
  }

  // --- ingredients + steps (mit group-headers ersetzen)
  if (Array.isArray(r.ingredients)) {
    ingList.innerHTML = '';
    let lastGroup = '';
    r.ingredients.forEach(i => {
      const g = (i.group || '').trim();
      if (g !== lastGroup) {
        if (g) ingList.appendChild(groupHeaderRow(g));
        lastGroup = g;
      }
      ingList.appendChild(ingredientRow({
        qty:  i.amount != null ? String(i.amount) : '',
        unit: i.unit || '',
        name: i.name || ''
      }));
    });
  }
  if (Array.isArray(r.steps)) {
    stepList.innerHTML = '';
    r.steps.forEach(s => {
      // --- step kann string (legacy) oder {title, text} (neu/AI) sein
      const obj = (typeof s === 'string') ? { title: '', text: s } : { title: s.title || '', text: s.text || '' };
      stepList.appendChild(stepRow(obj));
    });
    renumberSteps();
  }
}

aiImportBtn.addEventListener('click', async () => {
  aiImportBtn.disabled = true;
  aiStatus.hidden = false;
  aiStatus.textContent = t('editor.ai.loading') || 'Lade KI-Antwort…';

  let res;
  if (aiTab === 'url') {
    const url = aiUrlInput.value.trim();
    if (!url) { aiStatus.textContent = 'URL fehlt'; aiImportBtn.disabled = false; return; }
    res = await aiImportFromUrl(url);
  } else {
    if (!aiImageFile) { aiStatus.textContent = 'Bild fehlt'; aiImportBtn.disabled = false; return; }
    res = await aiImportFromImage(aiImageFile);
  }

  aiImportBtn.disabled = false;
  if (!res.ok) {
    // --- Anzeige falls Backend details mitgibt (Error / Info)
    const detail = res.data && res.data.detail;
    const detailMsg = detail ? (typeof detail === 'string' ? detail : (detail.error || JSON.stringify(detail).slice(0, 200))) : '';
    aiStatus.innerHTML = '❌ ' + esc(res.error || 'Fehler') + (detailMsg ? `<br><span style="opacity:0.7;font-size:13px">${esc(detailMsg)}</span>` : '');
    return;
  }

  const recipe = res.data && res.data.recipe;
  if (!recipe) { aiStatus.textContent = '❌ Keine Rezept-Daten erhalten'; return; }
  const wasPrivateByImport = privateByImport;
  fillFromRecipe(recipe);
  closeAiModal();
  if (privateByImport && !wasPrivateByImport) {
    await showAlert('Das Foto stammt von einer fremden Seite. Mit einem eigenen Foto wird das Rezept öffentlich.', 'Rezept bleibt privat');
  }
});

// --- form-werte; ingredients erben group vom letzten header
function collectForm() {
  const ingredients = [];
  let currentGroup = '';
  [...ingList.querySelectorAll('.row-item')].forEach(li => {
    if (li.classList.contains('ing-group-header')) {
      currentGroup = li.querySelector('.group-input').value.trim();
      return;
    }
    const name = li.querySelector('.ing-name').value.trim();
    if (!name) return;
    ingredients.push({
      qty:   li.querySelector('.ing-qty').value,
      unit:  li.querySelector('.ing-unit').value,
      name,
      group: currentGroup
    });
  });

  const steps = [...stepList.querySelectorAll('.row-item')]
    .map(li => ({
      title: li.querySelector('.step-title') ? li.querySelector('.step-title').value.trim() : '',
      text:  li.querySelector('.step-text').value.trim()
    }))
    .filter(s => s.text);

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

// --- submit -> create / update
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = collectForm();
  if (!data.title) { await showAlert('Titel fehlt', 'Fehlende Eingabe'); return; }
  if (!data.ingredients.length) { await showAlert('Mindestens eine Zutat erforderlich', 'Fehlende Eingabe'); return; }
  if (!data.cookTime || !data.portions) { await showAlert('Zeit und Portionen ausfüllen', 'Fehlende Eingabe'); return; }
  if (data.steps.some(s => !s.title || !s.text)) { await showAlert('Jeder Schritt braucht einen Titel UND einen Text', 'Fehlende Eingabe'); return; }

  const res = editingId
    ? await updateRecipe(editingId, data)
    : await createRecipe(data);

  if (!res.ok) { await showAlert(res.error, 'Fehler'); return; }
  location.href = 'recipes';
});

// --- tag-dropdown
let allTags = [];
const tagWrap    = document.querySelector('.tag-input-wrap');
const tagTrigger = document.getElementById('tag-dd-trigger');
const tagPanel   = document.getElementById('tag-dd-panel');
const tagListEl  = document.getElementById('tag-dd-list');

async function loadTags() {
  try {
    const [own, feed] = await Promise.all([listRecipes(), listFeed()]);
    const seen = new Set();
    [...(own.data || []), ...(feed.data || [])].forEach(r => {
      (r.tags || []).forEach(tag => {
        const k = tag.trim().toLowerCase();
        if (k && !seen.has(k)) { seen.add(k); allTags.push(tag.trim()); }
      });
    });
    allTags.sort((a, b) => a.localeCompare(b, 'de'));
    renderTagList();
  } catch (e) {}
}

// --- alle completed-tags (nach letztem komma; current-typing nicht eingeschlossen)
function getCompletedTags() {
  const v = form.tags.value;
  const idx = v.lastIndexOf(',');
  if (idx < 0) return [];
  return v.slice(0, idx).split(',').map(s => s.trim()).filter(Boolean);
}
// --- aktuelle tags (nach letztem komma)
function getCurrentTyping() {
  const v = form.tags.value;
  const idx = v.lastIndexOf(',');
  return (idx < 0 ? v : v.slice(idx + 1)).trim();
}

function pickTag(tag) {
  const completed = getCompletedTags();
  // --- wenn schon drin, nicht doppelt
  if (completed.some(t => t.toLowerCase() === tag.toLowerCase())) {
    form.tags.value = completed.join(', ') + ', ';
  } else {
    form.tags.value = [...completed, tag].join(', ') + ', ';
  }
  // --- tag noch nicht in allTags -> in-memory dazu
  if (!allTags.some(t => t.toLowerCase() === tag.toLowerCase())) {
    allTags.push(tag);
    allTags.sort((a, b) => a.localeCompare(b, 'de'));
  }
  form.tags.focus();
  renderTagList();
}

function renderTagList() {
  const filter = getCurrentTyping();
  const filterLow = filter.toLowerCase();
  const completed = new Set(getCompletedTags().map(t => t.toLowerCase()));
  const visible = allTags.filter(t => {
    if (completed.has(t.toLowerCase())) return false;
    if (!filterLow) return true;
    return t.toLowerCase().includes(filterLow);
  });

  // --- user tippt + kein exakter match -> "+ neu: X" als option oben
  const exactMatch = allTags.some(t => t.toLowerCase() === filterLow);
  const showNew = filter && !exactMatch && !completed.has(filterLow);

  let html = '';
  if (showNew) {
    html += `<li data-tag="${esc(filter)}" class="tag-dd-new"><span>+ Neu: ${esc(filter)}</span></li>`;
  }
  if (visible.length) {
    html += visible.map(tag => `<li data-tag="${esc(tag)}"><span>${esc(tag)}</span></li>`).join('');
  } else if (!showNew) {
    html = `<li class="tag-dd-empty">${filter ? 'keine treffer' : 'alle ausgewählt'}</li>`;
  }
  tagListEl.innerHTML = html;
}

function openTagPanel()  { tagPanel.hidden = false; tagWrap.classList.add('is-open'); renderTagList(); }
function closeTagPanel() { tagPanel.hidden = true;  tagWrap.classList.remove('is-open'); }

tagTrigger.addEventListener('click', (e) => {
  e.preventDefault();
  if (tagPanel.hidden) { form.tags.focus(); openTagPanel(); } else closeTagPanel();
});
form.tags.addEventListener('focus', openTagPanel);
form.tags.addEventListener('input', () => {
  if (tagPanel.hidden) openTagPanel();
  renderTagList();
});
tagListEl.addEventListener('mousedown', (e) => {
  // --- mousedown statt click ->  input-blur sichtbar
  const li = e.target.closest('li[data-tag]');
  if (!li) return;
  e.preventDefault();
  pickTag(li.dataset.tag);
});
document.addEventListener('click', (e) => {
  if (!tagPanel.hidden && !tagWrap.contains(e.target)) closeTagPanel();
});

// --- KI-button nur aktiv wenn provider + key im profil gesetzt ist
async function checkAiAvailable() {
  const r = await getMe();
  const u = r.ok ? r.data : null;
  const ready = !!(u && u.aiProvider && u.aiKeySet);
  aiOpenBtn.disabled = !ready;
  aiOpenBtn.classList.toggle('is-disabled-ai', !ready);
}

loadEditing();
loadTags();
checkAiAvailable();
applyI18n();
pageReady();
