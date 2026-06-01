// --- API-Wrapper fuer alle Recipe/Favourite/Feed-Calls
//     wrapped Bearer-Auth, mappt Backend-Felder <-> Frontend-Felder
import { apiFetch, getUser } from './auth.js';
import { reportResponse, reportNetworkError } from './backend-status.js';

// --- localStorage-cache mit TTL fuer GET-aehnliche fetches
const CACHE_PREFIX = 'ff.cache.';
function cacheGet(key, ttlMs) {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const { ts, data } = JSON.parse(raw);
    if (Date.now() - ts > ttlMs) return null;
    return data;
  } catch { return null; }
}
function cacheSet(key, data) {
  try { localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ ts: Date.now(), data })); } catch {}
}
function cacheInvalidate(prefix) {
  for (const k of Object.keys(localStorage)) {
    if (k.startsWith(CACHE_PREFIX + prefix)) localStorage.removeItem(k);
  }
}

// --- backend -> frontend
function mapIn(r) {
  if (!r) return null;
  return {
    id:           r._id,
    title:        r.title,
    blurb:        r.description || '',
    cookTime:     r.cookTime,
    portions:     r.servings,
    level:        r.level || 'medium',
    imageUrl:     r.image_url || '/uploads/default/stripes_diag_mint.webp',
    tags:         r.tags || [],
    ingredients:  (r.ingredients || []).map(i => ({
      qty:   i.amount,
      unit:  i.unit,
      name:  i.name,
      group: i.group || ''
    })),
    steps:        r.steps || [],
    favouriteCount: r.favouriteCount || 0,
    isPublic:     !!r.is_public,
    author:       (r.author && r.author.name) || (getUser() || {}).name || '',
    authorId:     (r.author && r.author.id) || r.owner_id || ''
  };
}

// --- frontend-form -> backend-payload
function mapOut(form) {
  const out = {
    title:       form.title,
    description: form.blurb || '',
    is_public:   form.isPublic === true,
    servings:    parseInt(form.portions, 10),
    cookTime:    parseInt(form.cookTime, 10),
    level:       form.level,
    tags:        form.tags || [],
    ingredients: (form.ingredients || []).map(i => ({
      name:     i.name,
      amount:   Number(i.qty) || 0,
      unit:     i.unit || '',
      category: 'other',
      group:    i.group || ''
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
  // --- data auch bei error mitliefern, damit frontend backend-details (z.b. detail-feld) anzeigen kann
  return { ok: false, error: data.message || 'Fehler', data };
}


// --- Recipes (mit 60s cache, invalidated bei mutations)
export async function listRecipes(filters = {}) {
  const body = {};
  if (filters.tags && filters.tags.length) body.tags = filters.tags;
  if (filters.level)                       body.level = filters.level;
  if (filters.cookTimeMax)                 body.cookTimeMax = filters.cookTimeMax;
  if (filters.q)                           body.q = filters.q;
  if (filters.offset)                      body.offset = filters.offset;
  const key = 'listRecipes:' + JSON.stringify(body);
  const cached = cacheGet(key, 60000);
  if (cached) return { ok: true, data: cached };
  const r = await postJson('/recipes/getrecipes', body);
  if (!r.ok) return r;
  const mapped = (r.data.payload || []).map(mapIn);
  cacheSet(key, mapped);
  return { ok: true, data: mapped };
}

export async function getRecipeById(id) {
  const r = await postJson('/recipes/getrecipes', { recipeId: id });
  if (!r.ok) return r;
  return { ok: true, data: mapIn(r.data.payload) };
}

// --- public-fetch ohne auth (fuer link-sharing zu ausgeloggten besuchern)
export async function getPublicRecipeById(id) {
  let res;
  try {
    res = await fetch('/api/recipes/getpublic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipeId: id })
    });
  } catch (e) {
    reportNetworkError();
    return { ok: false, error: 'Backend nicht erreichbar' };
  }
  reportResponse(res);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, error: data.message || 'Fehler' };
  return { ok: true, data: mapIn(data.payload) };
}

export async function createRecipe(form) {
  const r = await postJson('/recipes/addrecipe', mapOut(form));
  if (!r.ok) return r;
  cacheInvalidate('listRecipes'); cacheInvalidate('listFeed');
  return { ok: true, data: { id: r.data.id } };
}

export async function updateRecipe(id, form) {
  const body = mapOut(form);
  body.recipeId = id;
  const r = await postJson('/recipes/editrecipe', body);
  if (r.ok) { cacheInvalidate('listRecipes'); cacheInvalidate('listFeed'); }
  return r;
}

// --- public/private toggle vom view-page-button
export async function setRecipePublic(id, isPublic) {
  const r = await postJson('/recipes/editrecipe', { recipeId: id, is_public: !!isPublic });
  if (r.ok) { cacheInvalidate('listRecipes'); cacheInvalidate('listFeed'); }
  return r;
}

export async function deleteRecipe(id) {
  const r = await postJson('/recipes/deleterecipe', { recipeId: id });
  if (r.ok) { cacheInvalidate('listRecipes'); cacheInvalidate('listFeed'); }
  return r;
}


// --- Image upload (multipart)
export async function uploadImage(file) {
  const fd = new FormData();
  fd.append('file', file);
  let res;
  try {
    res = await apiFetch('/uploadimage', { method: 'POST', body: fd });
  } catch (e) {
    return { ok: false, error: 'Upload fehlgeschlagen' };
  }
  const data = await res.json().catch(() => ({}));
  if (res.ok) return { ok: true, data: { imageUrl: data.image_url } };
  return { ok: false, error: data.message || 'Upload fehlgeschlagen' };
}


// --- Favourites + cache (set von recipe-ids in localStorage)
const FAV_CACHE = 'ff_fav_ids';

export function getFavouriteIds() {
  try { return new Set(JSON.parse(localStorage.getItem(FAV_CACHE) || '[]')); }
  catch { return new Set(); }
}
function saveFavouriteIds(set) {
  localStorage.setItem(FAV_CACHE, JSON.stringify([...set]));
}
export function isFavourite(id) {
  return getFavouriteIds().has(id);
}

export async function listFavourites() {
  const r = await postJson('/favourites/getfavourites', {});
  if (!r.ok) return r;
  const list = (r.data.payload || []).map(mapIn);
  saveFavouriteIds(new Set(list.map(x => x.id)));
  return { ok: true, data: list };
}

// --- self-healing favs: wenn cache "fav" sagt, backend aber nicht (oder umgekehrt),
//     behandeln wir 409 ("Already favourited") / 404 ("Not favourited") als erfolgreich,
//     damit die UI nicht haengen bleibt
export async function addFavourite(id) {
  const r = await postJson('/favourites/addfavourite', { recipeId: id });
  if (r.ok || r.error === 'Already favourited') {
    const set = getFavouriteIds();
    set.add(id);
    saveFavouriteIds(set);
    return { ok: true, data: r.data || {} };
  }
  return r;
}

export async function removeFavourite(id) {
  const r = await postJson('/favourites/removefavourite', { recipeId: id });
  if (r.ok || r.error === 'Not favourited') {
    const set = getFavouriteIds();
    set.delete(id);
    saveFavouriteIds(set);
    return { ok: true, data: r.data || {} };
  }
  return r;
}


// --- Feed + AOW (mit 60s cache)
export async function listFeed(filters = {}) {
  const body = { offset: filters.offset || 0 };
  if (filters.tags && filters.tags.length) body.tags = filters.tags;
  if (filters.level)                       body.level = filters.level;
  if (filters.cookTimeMax)                 body.cookTimeMax = filters.cookTimeMax;
  if (filters.q)                           body.q = filters.q;
  if (filters.authorId)                    body.authorId = filters.authorId;
  const key = 'listFeed:' + JSON.stringify(body);
  const cached = cacheGet(key, 60000);
  if (cached) return { ok: true, data: cached };
  const r = await postJson('/feed/getfeed', body);
  if (!r.ok) return r;
  const mapped = (r.data.feed || []).map(mapIn);
  cacheSet(key, mapped);
  return { ok: true, data: mapped };
}

export async function getAuthorOfWeek() {
  const r = await postJson('/feed/getaow', {});
  if (!r.ok) return r;
  return { ok: true, data: r.data.aow || {} };
}

// --- public user profile
export async function getUserById(userId) {
  const r = await postJson('/users/getuser', { userId });
  if (!r.ok) return r;
  return { ok: true, data: r.data.user || null };
}

// --- Me + profile-updates (30s cache, invalidated on update)
export async function getMe() {
  const cached = cacheGet('getMe', 30000);
  if (cached) return { ok: true, data: cached };
  const r = await postJson('/users/getme', {});
  if (!r.ok) return r;
  const u = r.data.user || null;
  if (u) cacheSet('getMe', u);
  return { ok: true, data: u };
}

export async function updateProfile(changes) {
  const r = await postJson('/users/updateprofile', changes);
  if (r.ok) cacheInvalidate('getMe');
  return r;
}

export async function updateUsername(username) {
  const r = await postJson('/users/updateusername', { username });
  if (r.ok) cacheInvalidate('getMe');
  return r;
}

export async function changePassword(oldPassword, newPassword) {
  return postJson('/auth/changepassword', { oldPassword, newPassword });
}

// --- konto wirklich loeschen: cascade alle eigenen daten weg, session weg
export async function deleteAccount() {
  return postJson('/users/deleteme', {});
}


// --- Calendar
export async function getCalendarWeek(startDate) {
  const r = await postJson('/calendar/getweek', { start: startDate });
  if (!r.ok) return r;
  return { ok: true, data: r.data.week || [] };
}

export async function addCalendarMeal(date, recipeId, mealType = 'other') {
  return postJson('/calendar/addmeal', { date, recipeId, mealType });
}

export async function removeCalendarMeal(date, recipeId, mealType = 'other') {
  return postJson('/calendar/removemeal', { date, recipeId, mealType });
}

export async function moveCalendarMeal(fromDate, toDate, recipeId, mealType = 'other') {
  return postJson('/calendar/movemeal', { fromDate, toDate, recipeId, mealType });
}


// --- Shopping
export async function getShoppingLists() {
  const r = await postJson('/shopping/getlists', {});
  if (!r.ok) return r;
  return { ok: true, data: r.data.lists || [] };
}

export async function generateShoppingForRecipe(recipeId, servings) {
  return postJson('/shopping/generaterecipe', { recipeId, servings });
}

export async function generateShoppingForWeek(startDate) {
  return postJson('/shopping/generateweek', { start: startDate });
}

export async function toggleShoppingItem(listId, itemIndex) {
  return postJson('/shopping/toggleitem', { listId, itemIndex });
}

export async function deleteShoppingList(listId) {
  return postJson('/shopping/deletelist', { listId });
}

export async function clearCheckedShopping() {
  return postJson('/shopping/clearchecked', {});
}

export async function getShoppingExtras() {
  const r = await postJson('/shopping/extras/get', {});
  if (!r.ok) return r;
  return { ok: true, data: r.data.extras || [] };
}

export async function addShoppingExtra(name) {
  return postJson('/shopping/extras/add', { name });
}

export async function toggleShoppingExtra(extraId) {
  return postJson('/shopping/extras/toggle', { extraId });
}

export async function removeShoppingExtra(extraId) {
  return postJson('/shopping/extras/remove', { extraId });
}


// --- AI-Import (provider+model+key kommen aus user-profil im backend wenn nicht uebergeben)
export async function aiImportFromUrl(url) {
  return postJson('/ai/importurl', { url });
}

export async function aiImportFromImage(file) {
  const fd = new FormData();
  fd.append('file', file);
  let res;
  try {
    res = await apiFetch('/ai/importimage', { method: 'POST', body: fd });
  } catch (e) {
    return { ok: false, error: 'Backend nicht erreichbar' };
  }
  const data = await res.json().catch(() => ({}));
  if (res.ok) return { ok: true, data };
  return { ok: false, error: data.message || 'AI-Import fehlgeschlagen' };
}
