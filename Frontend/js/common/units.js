// --- metric <-> imperial conversion fuer ingredient-amounts
// --- nicht alle units sind konvertierbar (stk, prise, zehe etc.) -> bleiben as-is

const TO_IMPERIAL = {
  // --- gewicht
  g:  { factor: 0.035274, unit: 'oz' },
  kg: { factor: 2.20462,  unit: 'lb' },
  // --- volumen
  ml: { factor: 0.033814, unit: 'fl-oz' },
  l:  { factor: 4.22675,  unit: 'cup' }
};
const TO_METRIC = {
  oz:      { factor: 28.3495, unit: 'g' },
  lb:      { factor: 0.453592, unit: 'kg' },
  'fl-oz': { factor: 29.5735, unit: 'ml' },
  cup:     { factor: 0.236588, unit: 'l' }
};

// --- ein einzelnes ingredient {qty, unit, name} -> ggf. konvertiert
export function convertIngredient(i, system) {
  if (!i) return i;
  const u = String(i.unit || '').toLowerCase().trim();
  let entry;
  if (system === 'imperial') entry = TO_IMPERIAL[u];
  else if (system === 'metric') entry = TO_METRIC[u];
  if (!entry) return i;
  return { ...i, qty: i.qty * entry.factor, unit: entry.unit };
}

// --- liste mappen
export function convertIngredients(list, system) {
  if (!system || system === 'metric') {
    // --- default metric: keine conversion (DB-werte sind metric)
    return list;
  }
  return (list || []).map(i => convertIngredient(i, system));
}
