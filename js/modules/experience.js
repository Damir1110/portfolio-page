// Werdegang: Timeline aus JSON + verknüpfte Leaflet-Karte.
import { el, loadJson } from '../utils.js';

let entries = [];
let map;
const markers = new Map();

export async function initExperience() {
  const list = document.querySelector('[data-timeline]');
  const filterBar = document.querySelector('[data-timeline-filter]');
  if (!list) return;

  try {
    entries = await loadJson('data/experience.json');
  } catch (error) {
    list.append(el('li', { className: 'status status--error', text: 'Werdegang konnte nicht geladen werden.' }));
    return;
  }

  initMap();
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

  // Event Delegation: ein Listener für alle Einträge
  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-entry]');
    if (!button) return;
    list.querySelectorAll('.timeline__button').forEach((b) => b.classList.toggle('is-selected', b === button));
    focusOnMap(button.dataset.entry);
  });
}

function renderTimeline(list, filter) {
  const visible = entries.filter((e) => filter === 'all' || e.type === filter);
  list.replaceChildren(...visible.map((entry) =>
    el('li', { className: `timeline__item timeline__item--${entry.type}` }, [
      el('button', { className: 'timeline__button', attrs: { type: 'button' }, dataset: { entry: entry.id } }, [
        el('span', { className: 'timeline__period', text: entry.period }),
        el('h3', { className: 'timeline__title', text: entry.title }),
        el('p', { className: 'timeline__org', text: entry.org }),
        el('ul', { className: 'timeline__details' }, entry.details.map((d) => el('li', { text: d })))
      ])
    ])
  ));

  // Karte auf die sichtbaren Einträge zoomen
  if (map && visible.length) {
    map.fitBounds(window.L.latLngBounds(visible.map((e) => e.coords)), { padding: [40, 40], maxZoom: 11 });
  }
}

function initMap() {
  const L = window.L;
  const target = document.getElementById('map');
  if (!L || !target) return;

  map = L.map(target, { scrollWheelZoom: false });
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);

  entries.forEach((entry) => {
    const popup = el('div', {}, [el('strong', { text: entry.title }), el('br'), el('span', { text: entry.org })]);
    const marker = L.marker(entry.coords, { title: entry.org }).addTo(map).bindPopup(popup);
    markers.set(entry.id, marker);
  });

  map.fitBounds(L.latLngBounds(entries.map((e) => e.coords)), { padding: [40, 40] });
}

function focusOnMap(id) {
  const marker = markers.get(id);
  if (!map || !marker) return;
  map.flyTo(marker.getLatLng(), 13, { duration: 0.8 });
  marker.openPopup();
  if (window.innerWidth <= 1024) {
    document.getElementById('map').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}
