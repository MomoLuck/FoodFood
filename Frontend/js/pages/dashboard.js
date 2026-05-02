import { renderSidebar } from '../common/sidebar.js';
import { addDays, startOfWeek } from '../common/format.js';

renderSidebar('home');

// --- greeting nach tageszeit
function setGreeting() {
  const h = new Date().getHours();
  const greet = h < 11 ? 'Guten Morgen'
              : h < 18 ? 'Guten Tag'
              :          'Guten Abend';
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
    const wd = d.toLocaleDateString('de-DE', { weekday: 'short' });
    html.push(`
      <a class="week-day ${isToday ? 'is-today' : ''} ${isLast ? 'is-last' : ''}" href="calendar.html">
        <div>
          <div class="wd">${wd}</div>
          <div class="num">${d.getDate()}</div>
        </div>
        <div class="content muted">frei</div>
      </a>
    `);
  }
  root.innerHTML = html.join('');
}

setGreeting();
renderWeekStrip();
