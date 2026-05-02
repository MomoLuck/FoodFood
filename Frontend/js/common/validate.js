// --- name -> 3-50
export function validateName(v) {
  if (!v) return 'Name eingeben';
  if (v.length < 3) return 'Mind. 3 Zeichen';
  if (v.length > 50) return 'Max. 50 Zeichen';
  return null;
}

// --- username -> 3-20
export function validateUsername(v) {
  if (!v) return 'Username eingeben';
  if (v.length < 3) return 'Mind. 3 Zeichen';
  if (v.length > 20) return 'Max. 20 Zeichen';
  return null;
}

// --- passwort -> >=8, mind. 1 zahl, mind. 1 sonderzeichen
export function validatePassword(v) {
  if (!v) return 'Passwort eingeben';
  if (v.length < 8) return 'Mind. 8 Zeichen';
  if (!/[0-9]/.test(v)) return 'Mind. 1 Zahl';
  if (!/[^a-zA-Z0-9]/.test(v)) return 'Mind. 1 Sonderzeichen';
  return null;
}
