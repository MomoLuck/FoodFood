// --- mark page as loaded -> overlay+spinner fade out via CSS
export function pageReady() {
  // --- requestAnimationFrame damit der spinner mind. ein frame sichtbar war
  requestAnimationFrame(() => document.body.classList.add('loaded'));
}
