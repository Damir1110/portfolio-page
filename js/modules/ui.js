// Allgemeine UI: wird in den nächsten Commits um Farbschema, Navigation und Animationen erweitert.
import { CONFIG } from '../config.js';
import { el } from '../utils.js';

/* Footer ------------------------------------------------------------------ */
export function initFooter() {
  const year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();

  const social = document.querySelector('[data-social]');
  if (social) {
    social.replaceChildren(...CONFIG.social.map(({ label, url }) =>
      el('li', {}, [el('a', { text: label, attrs: { href: url, target: '_blank', rel: 'noopener' } })])
    ));
  }
}
