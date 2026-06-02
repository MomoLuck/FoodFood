export function pageReady() {
  requestAnimationFrame(() => document.body.classList.add('loaded'));
}
