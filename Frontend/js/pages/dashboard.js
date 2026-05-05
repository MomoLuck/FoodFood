import { renderSidebar } from '../common/sidebar.js';
import { addDays, startOfWeek } from '../common/format.js';
import { getUser, requireAuth } from '../common/auth.js';
import { firstName } from '../common/name.js';
import { t, getLocaleTag, applyI18n } from '../common/i18n.js';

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

// --- aktuelle woche -> mo-so chips mit datum
function renderWeekStrip() {
  const root = document.getElementById('week-strip');
  if (!root) return;
  const today = new Date();
  const todayKey = today.toDateString();
  const monday = startOfWeek(today);

  const html = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(monday, i);
    const isToday = d.toDateString() === todayKey;
    const isLast  = i === 6;
    const wd = d.toLocaleDateString(getLocaleTag(), { weekday: 'short' });
    html.push(`
      <a class="week-day ${isToday ? 'is-today' : ''} ${isLast ? 'is-last' : ''}" href="calendar.html">
        <div>
          <div class="wd">${wd}</div>
          <div class="num">${d.getDate()}</div>
        </div>
        <div class="content muted">${t('dash.empty')}</div>
      </a>
    `);
  }
  root.innerHTML = html.join('');
}

setGreeting();
renderWeekStrip();
applyI18n();
