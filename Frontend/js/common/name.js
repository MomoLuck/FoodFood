// --- name in worte zerlegen (whitespace-split, leere weg)
function parts(name) {
  return (name || '').trim().split(/\s+/).filter(Boolean);
}

// --- erstes wort -> "Moritz Böhmwalder" => "Moritz"
export function firstName(name) {
  const p = parts(name);
  return p[0] || '';
}

// --- vorname + initial des letzten worts -> "Anna Boehmwalder" => "Anna B."
export function authorShort(name) {
  const p = parts(name);
  if (p.length === 0) return '';
  if (p.length === 1) return p[0];
  return `${p[0]} ${p[p.length - 1][0].toUpperCase()}.`;
}

// --- avatar-initialen aus erstem + letztem wort -> "Moritz Böhmwalder" => "MB"
export function initials(name) {
  const p = parts(name);
  if (p.length === 0) return '';
  if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
  return (p[0][0] + p[p.length - 1][0]).toUpperCase();
}
