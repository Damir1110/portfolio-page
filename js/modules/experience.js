// Werdegang: Timeline aus JSON mit Filter nach Beruf und Ausbildung.
import { el, loadJson } from '../utils.js';

let entries = [];

export async function initExperience() {
  const list = document.querySelector('[data-timeline]');
  const filterBar = document.querySelector('[data-timeline-filter]');
  if (!list) return;

  try {
    entries = await loadJson('data/experience.json');
  } catch (error) {
    list.append(el('li', { className: 'status status--error', text: 'Der Werdegang konnte nicht geladen werden. Lade die Seite neu.' }));
    return;
  }

  renderTimeline(list, 'all');

  filterBar.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-filter]');
    if (!chip) return;
    filterBar.querySelectorAll('.chip').forEach((c) => {
      c.classList.toggle('is-active', c === chip);
      c.setAttribute('aria-pressed', String(c === chip));
    });
    renderTimeline(list, chip.dataset.filter);
  });
}

function renderTimeline(list, filter) {
  const visible = entries.filter((e) => filter === 'all' || e.type === filter);
  list.replaceChildren(...visible.map((entry) =>
    el('li', { className: `timeline__item timeline__item--${entry.type}` }, [
      el('div', { className: 'timeline__button' }, [
        el('span', { className: 'timeline__period', text: entry.period }),
        el('h3', { className: 'timeline__title', text: entry.title }),
        el('p', { className: 'timeline__org', text: entry.org }),
        el('ul', { className: 'timeline__details' }, entry.details.map((d) => el('li', { text: d })))
      ])
    ])
  ));
}
