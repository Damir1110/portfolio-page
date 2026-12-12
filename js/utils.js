// Kleine, wiederverwendbare Hilfsfunktionen.

/**
 * Erstellt ein DOM-Element. Texte werden über textContent gesetzt,
 * damit Daten aus APIs nie als HTML interpretiert werden (Schutz vor XSS).
 */
export function el(tag, options = {}, children = []) {
  const node = document.createElement(tag);
  const { className, text, attrs = {}, dataset = {} } = options;

  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
  Object.entries(dataset).forEach(([key, value]) => { node.dataset[key] = value; });
  children.filter(Boolean).forEach((child) => node.append(child));

  return node;
}

/** Lädt eine lokale JSON-Datei. */
export async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path} konnte nicht geladen werden (${response.status})`);
  return response.json();
}

/** Führt fn erst aus, wenn für `wait` ms keine neuen Aufrufe kamen. */
export function debounce(fn, wait = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

const dateFormatter = new Intl.DateTimeFormat('de-CH', { day: '2-digit', month: 'short', year: 'numeric' });

export function formatDate(isoString) {
  return dateFormatter.format(new Date(isoString));
}

/** Erzeugt eine Filterleiste mit Chips; ruft onChange(wert) beim Klick auf. */
export function renderChips(container, values, onChange, active = 'all') {
  container.replaceChildren(
    ...values.map(({ value, label }) => el('button', {
      className: `chip${value === active ? ' is-active' : ''}`,
      text: label,
      attrs: { type: 'button', 'aria-pressed': String(value === active) },
      dataset: { filter: value }
    }))
  );

  container.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-filter]');
    if (!chip) return;
    container.querySelectorAll('.chip').forEach((c) => {
      const isActive = c === chip;
      c.classList.toggle('is-active', isActive);
      c.setAttribute('aria-pressed', String(isActive));
    });
    onChange(chip.dataset.filter);
  });
}

export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
