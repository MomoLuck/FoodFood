// --- logout -> mockup phase: zurück zum login
//                phase 2: POST /api/v1/auth/logout, dann redirect
export function logout() {
  location.href = 'index.html';
}
