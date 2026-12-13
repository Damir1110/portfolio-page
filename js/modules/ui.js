// Allgemeine UI: Farbschema, Navigation und Fusszeile. Animationen folgen im nächsten Commit.
import { CONFIG } from '../config.js';
import { el, prefersReducedMotion } from '../utils.js';

const THEME_KEY = 'portfolio-theme';

/* Farbschema -------------------------------------------------------------- */
export function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch { /* kein Storage verfügbar */ }
  const preferred = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  applyTheme(saved ?? preferred);

  document.querySelector('[data-theme-toggle]')?.addEventListener('click', toggleTheme);
}

/**
 * Wechselt das Farbschema. Mit View Transitions API breitet sich das neue Schema
 * als Kreis vom Klickpunkt (oder von der Bildschirmmitte) über die Seite aus.
 */
export function toggleTheme(event) {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  const save = () => {
    applyTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch { /* ignorieren */ }
  };

  if (!document.startViewTransition || prefersReducedMotion()) {
    save();
    return;
  }

  const x = event?.clientX || window.innerWidth / 2;
  const y = event?.clientY || window.innerHeight / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  const transition = document.startViewTransition(save);
  transition.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
    );
  }).catch(() => {});
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const toggle = document.querySelector('[data-theme-toggle]');
  toggle?.setAttribute('aria-label', theme === 'dark' ? 'Helles Farbschema einschalten' : 'Dunkles Farbschema einschalten');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0e1a2e' : '#f1f3ef');
  // Andere Module (Canvas, Diagramme) zeichnen ihre Farben neu
  document.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
}

/* Navigation -------------------------------------------------------------- */
export function initNavigation() {
  const toggle = document.querySelector('.nav__toggle');
  const menu = document.getElementById('nav-menu');
  const links = [...document.querySelectorAll('.nav__link')];

  const setOpen = (open) => {
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Menü schliessen' : 'Menü öffnen');
  };

  toggle.addEventListener('click', () => setOpen(!menu.classList.contains('is-open')));
  links.forEach((link) => link.addEventListener('click', () => setOpen(false)));
  menu.querySelector('[data-palette-open]')?.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') setOpen(false); });

  // Aktiven Abschnitt hervorheben
  const observer = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach((entry) => {
      links.forEach((link) => link.classList.toggle('is-active', link.hash === `#${entry.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });

  links.forEach((link) => {
    const section = document.querySelector(link.hash);
    if (section) observer.observe(section);
  });
}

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
