// Befehlsmenü wie in VS Code: ⌘K / Ctrl+K oder «/» öffnet es.
// Bereiche anspringen und Aktionen ausführen, komplett per Tastatur bedienbar.
import { CONFIG } from '../config.js';
import { el } from '../utils.js';
import { toggleTheme } from './ui.js';
import { copyEmail } from './contact-form.js';
import { toggleRecord } from './master-record.js';

let dom = {};
let commands = [];
let visible = [];
let selected = 0;
let lastFocus = null;

function buildCommands() {
  // Gleiche Namen wie in der Navigation, damit man sich überall gleich zurechtfindet
  const navLabel = (id) => document.querySelector(`.nav__link[href="#${id}"]`)?.textContent.trim();
  const sections = [...document.querySelectorAll('main section[id]')].map((section) => ({
    label: section.id === 'hero' ? 'Start' : navLabel(section.id) || section.querySelector('h2')?.textContent.trim(),
    group: 'Bereich',
    run: () => section.scrollIntoView({ behavior: 'smooth' })
  }));

  return [
    ...sections.filter((s) => s.label),
    { label: 'Farbschema wechseln', group: 'Aktion', run: toggleTheme },
    { label: 'E-Mail-Adresse kopieren', group: 'Aktion', run: copyEmail },
    { label: 'Profil als SAP-Stammdatensatz anzeigen', group: 'Aktion', run: toggleRecord },
    ...CONFIG.social.map(({ label, url }) => ({ label: `${label} öffnen`, group: 'Link', run: () => window.open(url, '_blank', 'noopener') }))
  ];
}

export function initCommandPalette() {
  dom = {
    root: document.querySelector('[data-palette]'),
    input: document.querySelector('[data-palette-input]'),
    list: document.querySelector('[data-palette-list]')
  };
  if (!dom.root) return;
  commands = buildCommands();

  document.querySelectorAll('[data-palette-open]').forEach((button) => button.addEventListener('click', open));
  dom.root.querySelector('[data-palette-close]').addEventListener('click', close);
  dom.input.addEventListener('input', () => { selected = 0; render(); });
  dom.input.addEventListener('keydown', onInputKey);
  dom.list.addEventListener('click', (event) => {
    const item = event.target.closest('[data-index]');
    if (item) execute(Number(item.dataset.index));
  });

  // Auf Mac ⌘, sonst Ctrl anzeigen
  if (!/Mac|iPhone|iPad/.test(navigator.platform)) {
    document.querySelectorAll('kbd').forEach((kbd) => { kbd.textContent = kbd.textContent.replace('⌘', 'Ctrl+'); });
  }

  document.addEventListener('keydown', (event) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      dom.root.hidden ? open() : close();
    } else if (event.key === '/' && !typing && dom.root.hidden) {
      event.preventDefault();
      open();
    }
  });
}

function open() {
  lastFocus = document.activeElement;
  dom.root.hidden = false;
  dom.input.value = '';
  selected = 0;
  render();
  dom.input.focus();
  document.body.style.setProperty('overflow', 'hidden');
}

function close() {
  dom.root.hidden = true;
  document.body.style.removeProperty('overflow');
  lastFocus?.focus?.();
}

function render() {
  const query = dom.input.value.trim().toLowerCase();
  visible = commands.filter((c) => `${c.label} ${c.group}`.toLowerCase().includes(query));

  if (visible.length === 0) {
    dom.list.replaceChildren(el('li', { className: 'palette__empty', text: 'Nichts gefunden. Versuch «Projekte» oder «E-Mail».' }));
    dom.input.removeAttribute('aria-activedescendant');
    return;
  }

  dom.list.replaceChildren(...visible.map((command, i) => el('li', {
    className: 'palette__item',
    attrs: { role: 'option', id: `palette-option-${i}`, 'aria-selected': String(i === selected) },
    dataset: { index: i }
  }, [el('span', { text: command.label }), el('span', { className: 'palette__group', text: command.group })])));

  dom.input.setAttribute('aria-activedescendant', `palette-option-${selected}`);
  document.getElementById(`palette-option-${selected}`)?.scrollIntoView({ block: 'nearest' });
}

function onInputKey(event) {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (!visible.length) return;
    const step = event.key === 'ArrowDown' ? 1 : -1;
    selected = (selected + step + visible.length) % visible.length;
    render();
  } else if (event.key === 'Enter') {
    event.preventDefault();
    if (visible.length) execute(selected);
  } else if (event.key === 'Escape') {
    event.preventDefault(); // Esc schliesst nur das Menü
    close();
  } else if (event.key === 'Tab') {
    event.preventDefault(); // Fokus bleibt im Dialog
  }
}

function execute(index) {
  const command = visible[index];
  close();
  command?.run();
}
