// Easter Egg für Recruiter: «Über mich» als SAP-Geschäftspartner-Datensatz.
// Daten aus data/profile.json; die Felder füllen sich nacheinander wie bei einer Erfassung.
import { el, loadJson, prefersReducedMotion } from '../utils.js';

let dom = {};
let profile = null;
let showing = false;

export function initMasterRecord() {
  dom = {
    toggle: document.querySelector('[data-record-toggle]'),
    label: document.querySelector('[data-record-toggle-label]'),
    record: document.querySelector('[data-record]'),
    bento: document.querySelector('[data-bento]')
  };
  if (!dom.toggle) return;
  dom.toggle.addEventListener('click', toggleRecord);
}

export async function toggleRecord() {
  if (!profile) {
    try {
      profile = await loadJson('data/profile.json');
    } catch {
      dom.label.textContent = 'Datensatz nicht verfügbar';
      return;
    }
  }
  showing = !showing;
  const swap = () => {
    dom.record.classList.toggle('is-hidden', !showing);
    dom.bento.classList.toggle('is-hidden', showing);
    dom.toggle.setAttribute('aria-pressed', String(showing));
    dom.label.textContent = showing ? 'Normale Ansicht' : 'Als SAP-Stammdatensatz anzeigen';
    if (showing) render();
  };

  // Weicher Wechsel mit der View Transitions API, falls vorhanden
  if (document.startViewTransition && !prefersReducedMotion()) {
    document.startViewTransition(swap);
  } else {
    swap();
  }
  if (showing) document.getElementById('about').scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

function render() {
  const values = [];
  const header = el('header', { className: 'record__header' }, [
    el('div', {}, [
      el('p', { className: 'record__type', text: `${profile.objectType} ${profile.id}` }),
      el('h3', { className: 'record__title', text: profile.title }),
      el('p', { className: 'record__subtitle', text: profile.subtitle })
    ]),
    el('span', { className: 'record__status' }, [el('span', { className: 'status-dot', attrs: { 'aria-hidden': 'true' } }), el('span', { text: profile.status })])
  ]);

  const groups = profile.groups.map((group) => el('section', { className: 'record__group' }, [
    el('h4', { className: 'record__group-title', text: group.label }),
    el('dl', { className: 'record__fields' }, group.fields.flatMap((field) => {
      const value = el('dd', { className: 'record__value', dataset: { value: field.value } });
      values.push(value);
      return [el('dt', { className: 'record__label', text: field.label }), value];
    }))
  ]));

  dom.record.replaceChildren(header, el('div', { className: 'record__body' }, groups),
    el('p', { className: 'record__footer', text: 'Datensatz gesichert. Letzte Änderung: heute.' }));

  typeValues(values);
}

/** Werte nacheinander «eintippen»; bei reduzierter Bewegung sofort anzeigen. */
function typeValues(values) {
  if (prefersReducedMotion()) {
    values.forEach((v) => { v.textContent = v.dataset.value; });
    return;
  }
  let index = 0;
  const next = () => {
    if (index >= values.length || !showing) return;
    const node = values[index];
    const text = node.dataset.value;
    node.classList.add('is-typing');
    let i = 0;
    const step = () => {
      i = Math.min(text.length, i + 3);
      node.textContent = text.slice(0, i);
      if (i < text.length) {
        requestAnimationFrame(step);
      } else {
        node.classList.remove('is-typing');
        index += 1;
        setTimeout(next, 40);
      }
    };
    step();
  };
  next();
}
