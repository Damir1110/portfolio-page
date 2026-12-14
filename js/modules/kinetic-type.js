// Kinetische Typografie: Die Buchstaben des Namens werden leichter und färben sich,
// wenn der Cursor sich nähert (variable Schrift: Achsen wght und wdth).
import { prefersReducedMotion } from '../utils.js';

const RADIUS = 260;

export function initKineticType() {
  const title = document.querySelector('[data-kinetic]');
  if (!title) return;

  const text = title.textContent.trim();
  title.setAttribute('aria-label', text);
  title.textContent = '';

  // Wörter zusammenhalten, damit der Zeilenumbruch nur zwischen Wörtern passiert
  let index = 0;
  const chars = [];
  text.split(' ').forEach((word, w, words) => {
    const wordEl = document.createElement('span');
    wordEl.setAttribute('aria-hidden', 'true');
    wordEl.className = 'kinetic__word';
    [...word].forEach((char) => {
      const span = document.createElement('span');
      span.className = 'kinetic__char';
      span.textContent = char;
      span.style.setProperty('--i', index);
      index += 1;
      chars.push(span);
      wordEl.append(span);
    });
    title.append(wordEl);
    if (w < words.length - 1) title.append(' ');
  });

  if (prefersReducedMotion() || window.matchMedia('(hover: none)').matches) return;

  let frame = null;
  let pointerX = 0;
  let pointerY = 0;

  const update = () => {
    frame = null;
    const nearColor = pointerX < window.innerWidth / 2 ? 'var(--color-business)' : 'var(--color-it)';
    chars.forEach((char) => {
      const rect = char.getBoundingClientRect();
      const d = Math.hypot(rect.left + rect.width / 2 - pointerX, rect.top + rect.height / 2 - pointerY);
      const strength = Math.max(0, 1 - d / RADIUS);
      char.style.setProperty('--wght', Math.round(760 - strength * 540));
      char.style.setProperty('--wdth', Math.round(96 + strength * 4));
      char.style.setProperty('--near-color', nearColor);
      char.classList.toggle('is-near', strength > 0.35);
    });
  };

  title.closest('.hero').addEventListener('pointermove', (event) => {
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (!frame) frame = requestAnimationFrame(update);
  });

  title.closest('.hero').addEventListener('pointerleave', () => {
    chars.forEach((char) => {
      char.style.removeProperty('--wght');
      char.style.removeProperty('--wdth');
      char.classList.remove('is-near');
    });
  });
}
