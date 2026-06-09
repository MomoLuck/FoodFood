// --- html-escape: user-content (rezept-titel, namen, tags...) darf nicht als markup interpretiert werden -> XSS-schutz
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, c => MAP[c]);
}
