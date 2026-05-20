import { renderSidebar } from '../common/sidebar.js';
import { addDays, startOfWeek } from '../common/format.js';
import { getUser, requireAuth } from '../common/auth.js';
import { firstName } from '../common/name.js';
import { listRecipes, listFeed, getCalendarWeek } from '../common/api.js';
import { t, getLocaleTag, applyI18n } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';

if (!requireAuth()) throw new Error('redirecting');
const user = getUser();

renderSidebar('home');

// --- vorname aus user.name -> "Moritz Böhmwalder" => "Moritz"
document.getElementById('user-firstname').textContent = firstName(user.name);

// --- greeting nach tageszeit
function setGreeting() {
  const h = new Date().getHours();
  const greet = h < 11 ? t('dash.morning')
              : h < 18 ? t('dash.afternoon')
              :          t('dash.evening');
  document.getElementById('greeting').textContent = greet;
}

// --- hero: random pro refresh (TEMP zum testen; spaeter wieder auf date-seed)
async function renderHero() {
  const slot = document.getElementById('hero-slot');
  if (!slot) return;
  const res = await listFeed();
  const list = res.ok ? res.data : [];
  if (!list.length) { slot.outerHTML = ''; return; }
  const r = list[Math.floor(Math.random() * list.length)];
  slot.outerHTML = `
    <a class="panel hero-panel" href="recipe?id=${r.id}">
      <img class="hero-image" src="${r.imageUrl}" alt="${r.title}">
      <div class="hero-body">
        <div>
          <div class="hero-eyebrow" data-i18n="dash.todayDinner">Heute · Abendessen</div>
          <h2 class="hero-title">${r.title}</h2>
          <p>${r.blurb}</p>
        </div>
        <div>
          <div class="hero-meta">
            <span>${r.cookTime} ${t('common.minutes')}</span>
            <span>${r.portions} ${t('common.portions')}</span>
          </div>
          <div class="hero-cta">
            <span class="btn primary" data-i18n="dash.cookNow">Jetzt kochen</span>
          </div>
        </div>
      </div>
    </a>
  `;
}

// --- aktuelle woche aus backend (calendar/getweek) -> mo-so chips mit datum + tatsaechlich-geplanten rezepten
async function renderWeekStrip() {
  const root = document.getElementById('week-strip');
  if (!root) return;
  const today = new Date();
  const todayKey = today.toDateString();
  const monday = startOfWeek(today);
  const startIso = monday.toISOString().slice(0, 10);

  const res = await getCalendarWeek(startIso);
  const week = res.ok ? res.data : [];
  const byDate = {};
  week.forEach(day => { byDate[day.date] = day.planned_recipes || []; });

  const html = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(monday, i);
    const isToday = d.toDateString() === todayKey;
    const isLast  = i === 6;
    const wd = d.toLocaleDateString(getLocaleTag(), { weekday: 'short' });
    const planned = byDate[d.toISOString().slice(0, 10)] || [];
    const first = planned[0];  // wenn mehrere meals: ersten anzeigen, rest mit "+N"
    const more  = planned.length > 1 ? `<span class="more-meals">+${planned.length - 1}</span>` : '';
    const content = first
      ? `<div class="content">${first.title}${more}</div>`
      : `<div class="content content-empty"></div>`;
    html.push(`
      <a class="week-day ${isToday ? 'is-today' : ''} ${isLast ? 'is-last' : ''}" href="calendar">
        <div>
          <div class="wd">${wd}</div>
          <div class="num">${d.getDate()}</div>
        </div>
        ${content}
      </a>
    `);
  }
  root.innerHTML = html.join('');
}

// --- recent: erste 4 rezepte aus backend
async function renderRecent() {
  const grid = document.getElementById('recent-grid');
  if (!grid) return;
  const res = await listRecipes();
  const list = res.ok ? res.data.slice(0, 4) : [];
  if (!list.length) {
    grid.innerHTML = `
      <div class="empty-state-card span-all">
        <div class="empty-icon">🍳</div>
        <div class="empty-title">${t('dash.noRecent')}</div>
        <a class="btn primary" href="recipe_edit" data-i18n="dash.newRecipe">Neues Rezept</a>
      </div>`;
    return;
  }
  grid.innerHTML = list.map(r => `
    <a class="recipe-card" href="recipe?id=${r.id}">
      <img class="image" src="${r.imageUrl}" alt="${r.title}">
      <div class="card-body">
        <div class="title">${r.title}</div>
      </div>
    </a>
  `).join('');
}

setGreeting();
renderHero();
renderWeekStrip();
renderRecent();
applyI18n();
pageReady();
