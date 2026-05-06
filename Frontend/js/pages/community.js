import { renderSidebar } from '../common/sidebar.js';
import { requireAuth } from '../common/auth.js';
import { recipes, authorOfWeek } from '../common/mockdata.js';
import { authorShort } from '../common/name.js';
import { t, applyI18n } from '../common/i18n.js';

if (!requireAuth()) throw new Error('redirecting');

renderSidebar('community');

// --- "Anna Boehmwalder" -> "Anna B."
document.getElementById('author-week-name').textContent = authorShort(authorOfWeek.name);

const feed = document.getElementById('community-feed');
feed.innerHTML = recipes.map(r => `
  <a class="recipe-card" href="recipe.html?id=${r.id}">
    <span class="image image-tone-${r.tone} pattern-${r.pattern}"></span>
    <div class="card-body">
      <div class="title">${r.title}</div>
      <div class="card-meta">
        <span>${t('com.by')} ${r.author}</span>
        <span>·</span>
        <span>${r.cookTime} ${t('common.minutes')}</span>
      </div>
    </div>
  </a>
`).join('');

applyI18n();
