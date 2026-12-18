// Allgemeine UI: Farbschema, Navigation, Scroll-Fortschritt, Kennzahlen, Footer.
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

  let lockedScrollY = 0;

  const setOpen = (open) => {
    if (open === menu.classList.contains('is-open')) return;
    if (open) {
      // Scrollposition merken, damit die Seite beim Schliessen an derselben Stelle steht
      lockedScrollY = window.scrollY;
      document.body.style.setProperty('--scroll-lock-top', `-${lockedScrollY}px`);
    }
    menu.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('is-menu-open', open);
    if (!open) {
      document.body.style.removeProperty('--scroll-lock-top');
      window.scrollTo({ top: lockedScrollY, behavior: 'instant' });
    }
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Menü schliessen' : 'Menü öffnen');
  };

  toggle.addEventListener('click', () => setOpen(!menu.classList.contains('is-open')));
  links.forEach((link) => link.addEventListener('click', () => setOpen(false)));

  // Interne Links sanft anspringen, ohne «#bereich» in die Adresse zu schreiben.
  // So startet ein Neuladen immer oben beim Namen, auch auf dem iPhone.
  history.scrollRestoration = 'manual';
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    const target = link?.hash && document.querySelector(link.hash);
    if (!target || event.defaultPrevented) return;
    event.preventDefault();
    setOpen(false);
    target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    // Fokus für Tastatur und Screenreader mitnehmen, ohne nochmals zu springen
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });

  // Kommt jemand über einen Link mit «#bereich», springt der Browser dorthin;
  // danach wird die Adresse bereinigt, damit Neuladen wieder oben beginnt
  if (window.location.hash) {
    window.addEventListener('load', () => {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }, { once: true });
  }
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

/* Scroll-Fortschritt ------------------------------------------------------ */
export function initScrollProgress() {
  const bar = document.querySelector('[data-scroll-progress]');
  if (!bar) return;
  let ticking = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.setProperty('--progress', max > 0 ? (window.scrollY / max).toFixed(4) : 0);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  update();
}

/* Kennzahlen zählen hoch, sobald sie sichtbar werden ---------------------- */
export function initStats() {
  const values = document.querySelectorAll('[data-count]');
  if (!values.length || prefersReducedMotion()) return;

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      animateCount(entry.target);
      obs.unobserve(entry.target);
    });
  }, { threshold: 0.6 });

  values.forEach((value) => {
    value.textContent = `0${value.dataset.suffix ?? ''}`;
    observer.observe(value);
  });
}

function animateCount(node) {
  const target = Number(node.dataset.count);
  const decimals = Number.isInteger(target) ? 0 : 1;
  const duration = 1400;
  const begin = performance.now();

  const step = (now) => {
    const progress = Math.min((now - begin) / duration, 1);
    const eased = 1 - (1 - progress) ** 4;
    node.textContent = `${(target * eased).toFixed(decimals)}${node.dataset.suffix ?? ''}`;
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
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
