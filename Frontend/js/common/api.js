// --- API-Wrapper fuer alle Recipe/Favorite-Calls
//     wrapped Auth+Bearer, mappt Backend-Felder <-> Frontend-Felder
import { apiFetch, getUser } from './auth.js';

// --- backend -> frontend
function mapIn(r) {
  if (!r) return null;
  return {
    id:           r._id,
    title:        r.title,
    blurb:        r.description || '',
    cookTime:     r.cookTime,
    portions:     r.servings,
    level:        r.level || 'mittel',
    imageUrl:     r.image_url || '/uploads/default/stripes_diag_mint.webp',
    tags:         r.tags || [],
    ingredients:  (r.ingredients || []).map(i => ({
      qty:  i.amount,
      unit: i.unit,
      name: i.name
    })),
    steps:        r.steps || [],
    favouriteCount: r.favouriteCount || 0,
    isPublic:     !!r.is_public,
    author:       (getUser() || {}).name || ''
  };
}

// --- frontend-form -> backend-payload
function mapOut(form) {
  const out = {
    title:       form.title,
    description: form.blurb || '',
    is_public:   form.isPublic !== false,
    servings:    parseInt(form.portions, 10),
    cookTime:    parseInt(form.cookTime, 10),
    level:       form.level,
    tags:        form.tags || [],
    ingredients: (form.ingredients || []).map(i => ({
      name:     i.name,
      amount:   Number(i.qty) || 0,
      unit:     i.unit || '',
      category: 'other'
    })),
    steps:       form.steps || []
  };
  if (form.imageUrl) out.image_url = form.imageUrl;
  return out;
}

// --- low-level: post-json + json-parse + ok-flag
async function postJson(path, body) {
  let res;
  try {
    res = await apiFetch(path, { method: 'POST', body: body || {} });
  } catch (e) {
    return { ok: false, error: 'Backend nicht erreichbar' };
  }
  const data = await res.json().catch(() => ({}));
  if (res.ok) return { ok: true, data };
  return { ok: false, error: data.message || 'Fehler' };
}


// --- Recipes
export async function listRecipes() {
  const r = await postJson('/getrecipes', {});
  if (!r.ok) return r;
  return { ok: true, data: (r.data.payload || []).map(mapIn) };
}

export async function getRecipeById(id) {
  const r = await postJson('/getrecipes', { recipeId: id });
  if (!r.ok) return r;
  return { ok: true, data: mapIn(r.data.payload) };
}

export async function createRecipe(form) {
  const r = await postJson('/addrecipe', mapOut(form));
  if (!r.ok) return r;
  return { ok: true, data: { id: r.data.id } };
}

export async function updateRecipe(id, form) {
  const body = mapOut(form);
  body.recipeId = id;
  return postJson('/editrecipe', body);
}

export async function deleteRecipe(id) {
  return postJson('/deleterecipe', { recipeId: id });
}


// --- Image upload (multipart)
export async function uploadImage(file) {
  const fd = new FormData();
  fd.append('file', file);
  let res;
  try {
    res = await apiFetch('/upload-image', { method: 'POST', body: fd });
  } catch (e) {
    return { ok: false, error: 'Upload fehlgeschlagen' };
  }
  const data = await res.json().catch(() => ({}));
  if (res.ok) return { ok: true, data: { imageUrl: data.image_url } };
  return { ok: false, error: data.message || 'Upload fehlgeschlagen' };
}


// --- Favorites + cache (set von recipe-ids in localStorage)
const FAV_CACHE = 'ff_fav_ids';

export function getFavoriteIds() {
  try { return new Set(JSON.parse(localStorage.getItem(FAV_CACHE) || '[]')); }
  catch { return new Set(); }
}
function saveFavoriteIds(set) {
  localStorage.setItem(FAV_CACHE, JSON.stringify([...set]));
}
export function isFavorite(id) {
  return getFavoriteIds().has(id);
}

export async function listFavorites() {
  const r = await postJson('/getfavorites', {});
  if (!r.ok) return r;
  const list = (r.data.payload || []).map(mapIn);
  saveFavoriteIds(new Set(list.map(x => x.id)));
  return { ok: true, data: list };
}

export async function addFavorite(id) {
  const r = await postJson('/addfavorite', { recipeId: id });
  if (r.ok) {
    const set = getFavoriteIds();
    set.add(id);
    saveFavoriteIds(set);
  }
  return r;
}

export async function removeFavorite(id) {
  const r = await postJson('/removefavorite', { recipeId: id });
  if (r.ok) {
    const set = getFavoriteIds();
    set.delete(id);
    saveFavoriteIds(set);
  }
  return r;
}
