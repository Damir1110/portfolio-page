// Projekte: Daten aus JSON, kombinierbar nach Tag filtern und durchsuchen.
// Ein Projekt öffnet sich wie ein Akkordeon; Medien folgen im nächsten Commit.
import { el, loadJson, renderChips, debounce } from '../utils.js';

const state = { projects: [], tag: 'all', query: '' };
let dom = {};

export async function initProjects() {
  dom = {
    list: document.querySelector('[data-project-list]'),
    empty: document.querySelector('[data-project-empty]'),
    search: document.querySelector('[data-project-search]'),
    filter: document.querySelector('[data-project-filter]')
  };
  if (!dom.list) return;

  try {
    state.projects = await loadJson('data/projects.json');
  } catch (error) {
    dom.list.append(el('li', { className: 'status status--error', text: 'Die Projekte konnten nicht geladen werden. Lade die Seite neu.' }));
    return;
  }

  const tags = [...new Set(state.projects.flatMap((p) => p.tags))].sort((a, b) => a.localeCompare(b, 'de'));
  renderChips(dom.filter, [{ value: 'all', label: 'Alle' }, ...tags.map((t) => ({ value: t, label: t }))], (tag) => {
    state.tag = tag;
    render();
  });

  dom.search.addEventListener('input', debounce((event) => {
    state.query = event.target.value.trim().toLowerCase();
    render();
  }, 200));

  dom.list.addEventListener('click', onListClick);
  render();
}

function matches(project) {
  const tagOk = state.tag === 'all' || project.tags.includes(state.tag);
  const text = `${project.title} ${project.context ?? ''} ${project.description} ${project.tags.join(' ')}`.toLowerCase();
  return tagOk && text.includes(state.query);
}

function render() {
  const visible = state.projects.filter(matches);
  dom.list.replaceChildren(...visible.map((project, i) => projectItem(project, i)));
  dom.empty.classList.toggle('is-hidden', visible.length > 0);
}

function projectItem(project, index) {
  const bodyId = `project-body-${index}`;
  const toggle = el('button', {
    className: 'project__toggle',
    attrs: { type: 'button', 'aria-expanded': 'false', 'aria-controls': bodyId }
  }, [
    el('span', { className: 'project__year', text: project.year }),
    el('h3', { className: 'project__title', text: project.title }),
    el('span', { className: 'project__tags' }, project.tags.map((t) => el('span', { className: 'tag', text: t })))
  ]);

  const body = el('div', { className: 'project__body', attrs: { id: bodyId } }, [
    el('div', { className: 'project__body-inner' }, [
      el('div', { className: 'project__info' }, [
        project.context ? el('p', { className: 'project__context', text: project.context }) : null,
        el('p', { className: 'project__text', text: project.description })
      ])
    ])
  ]);

  return el('li', { className: 'project' }, [toggle, body]);
}

/** Akkordeon: nur ein Projekt gleichzeitig offen. */
function onListClick(event) {
  const button = event.target.closest('.project__toggle');
  if (!button) return;
  const item = button.closest('.project');
  const willOpen = !item.classList.contains('is-open');

  dom.list.querySelectorAll('.project.is-open').forEach((open) => {
    open.classList.remove('is-open');
    open.querySelector('.project__toggle').setAttribute('aria-expanded', 'false');
  });

  item.classList.toggle('is-open', willOpen);
  button.setAttribute('aria-expanded', String(willOpen));
}
