// Befehlsmenü wie in VS Code: Bereiche anspringen und Aktionen ausführen.
// Die Tastatursteuerung folgt im nächsten Commit.
import { CONFIG } from '../config.js';
import { el } from '../utils.js';
import { toggleTheme } from './ui.js';

let dom = {};
let commands = [];
let visible = [];
let selected = 0;
let lastFocus = null;

function buildCommands() {
  const sections = [...document.querySelectorAll('main section[id]')].map((section) => ({
    label: section.querySelector('h2, h1')?.getAttribute('aria-label') || section.querySelector('h2, h1')?.textContent.trim(),
    group: 'Bereich',
    run: () => section.scrollIntoView({ behavior: 'smooth' })
  }));

  return [
    ...sections.filter((s) => s.label),
    { label: 'Farbschema wechseln', group: 'Aktion', run: toggleTheme },
    ...CONFIG.social.map(({ label, url }) => ({ label: `${label} öffnen`, group: 'Link', run: () => window.open(url, '_blank', 'noopener') })),
    { label: 'Nach oben', group: 'Aktion', run: () => window.scrollTo({ top: 0, behavior: 'smooth' }) }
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
    return;
  }

  dom.list.replaceChildren(...visible.map((command, i) => el('li', {
    className: 'palette__item',
    attrs: { role: 'option', id: `palette-option-${i}`, 'aria-selected': String(i === selected) },
    dataset: { index: i }
  }, [el('span', { text: command.label }), el('span', { className: 'palette__group', text: command.group })])));
}

function onInputKey(event) {
  if (event.key === 'Enter') {
    event.preventDefault();
    if (visible.length) execute(selected);
  } else if (event.key === 'Escape') {
    close();
  }
}

function execute(index) {
  const command = visible[index];
  close();
  command?.run();
}
