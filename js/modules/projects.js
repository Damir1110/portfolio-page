// Projekte: Daten aus JSON, kombinierbar nach Tag filtern und durchsuchen.
// Aufgeklappte Projekte zeigen Bild, Video, Links oder einen eingebetteten Figma-Prototyp.
import { el, loadJson, renderChips, debounce, prefersReducedMotion } from '../utils.js';

const state = { projects: [], tag: 'all', query: '' };
let dom = {};

export async function initProjects() {
  dom = {
    list: document.querySelector('[data-project-list]'),
    empty: document.querySelector('[data-project-empty]'),
    search: document.querySelector('[data-project-search]'),
    filter: document.querySelector('[data-project-filter]'),
    dialog: document.querySelector('[data-proto-dialog]'),
    frame: document.querySelector('[data-proto-frame]'),
    dialogTitle: document.querySelector('[data-proto-title]'),
    dialogLink: document.querySelector('[data-proto-link]')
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
  initPrototypeDialog();
  initHoverPreview();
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

/* Darstellung --------------------------------------------------------------- */
function projectItem(project, index) {
  const bodyId = `project-body-${index}`;
  const hasMedia = Boolean(project.image || project.video);

  const toggle = el('button', {
    className: 'project__toggle',
    attrs: { type: 'button', 'aria-expanded': 'false', 'aria-controls': bodyId }
  }, [
    el('span', { className: 'project__year', text: project.year }),
    el('h3', { className: 'project__title', text: project.title }),
    el('span', { className: 'project__tags' }, [
      hasMedia ? el('span', { className: 'tag tag--media', text: project.video ? 'Video' : 'Bild' }) : null,
      ...project.tags.map((t) => el('span', { className: 'tag', text: t }))
    ])
  ]);

  const body = el('div', { className: 'project__body', attrs: { id: bodyId } }, [
    el('div', { className: `project__body-inner${hasMedia ? ' project__body-inner--media' : ''}` }, [
      hasMedia ? mediaFor(project) : null,
      el('div', { className: 'project__info' }, [
        project.context ? el('p', { className: 'project__context', text: project.context }) : null,
        el('p', { className: 'project__text', text: project.description }),
        actionsFor(project)
      ])
    ])
  ]);

  const preview = project.image || project.video?.poster;
  return el('li', { className: 'project', dataset: preview ? { preview } : {} }, [toggle, body]);
}

function mediaFor(project) {
  if (project.video) {
    // Das Video wird erst beim Aufklappen erzeugt: kein Download, solange es niemand ansieht
    return el('div', {
      className: 'project__media project__media--video',
      dataset: { videoSrc: project.video.src, videoPoster: project.video.poster ?? '', videoTitle: project.title }
    }, [project.video.poster
      ? el('img', { className: 'project__image', attrs: { src: project.video.poster, alt: '', loading: 'lazy', decoding: 'async' } })
      : null]);
  }
  return el('figure', { className: 'project__media' }, [
    el('img', { className: 'project__image', attrs: { src: project.image, alt: project.imageAlt ?? '', loading: 'lazy', decoding: 'async' } })
  ]);
}

function actionsFor(project) {
  const links = (project.links ?? []).filter((link) => link.url);
  const buttons = [];
  if (project.prototype) {
    buttons.push(el('button', {
      className: 'btn btn--small btn--primary',
      text: 'Prototyp ausprobieren',
      attrs: { type: 'button' },
      dataset: { prototype: project.prototype, prototypeTitle: project.title }
    }));
  }
  links.forEach((link) => {
    const isExternal = /^https?:/.test(link.url);
    buttons.push(el('a', {
      className: 'btn btn--small btn--ghost',
      text: link.label,
      attrs: isExternal ? { href: link.url, target: '_blank', rel: 'noopener' } : { href: link.url, target: '_blank' }
    }));
  });
  return buttons.length ? el('div', { className: 'project__actions' }, buttons) : null;
}

/* Interaktion --------------------------------------------------------------- */
function onListClick(event) {
  const protoButton = event.target.closest('[data-prototype]');
  if (protoButton) {
    openPrototype(protoButton.dataset.prototype, protoButton.dataset.prototypeTitle);
    return;
  }

  const button = event.target.closest('.project__toggle');
  if (!button) return;
  const item = button.closest('.project');
  const willOpen = !item.classList.contains('is-open');

  // Akkordeon: nur ein Projekt offen, Videos der anderen pausieren
  dom.list.querySelectorAll('.project.is-open').forEach((open) => {
    open.classList.remove('is-open');
    open.querySelector('.project__toggle').setAttribute('aria-expanded', 'false');
    open.querySelector('video')?.pause();
  });

  item.classList.toggle('is-open', willOpen);
  button.setAttribute('aria-expanded', String(willOpen));
  if (willOpen) mountVideo(item);
}

function mountVideo(item) {
  const holder = item.querySelector('[data-video-src]');
  if (!holder || holder.querySelector('video')) return;
  const video = el('video', {
    className: 'project__video',
    attrs: {
      src: holder.dataset.videoSrc,
      poster: holder.dataset.videoPoster,
      controls: '',
      preload: 'metadata',
      playsinline: '',
      'aria-label': holder.dataset.videoTitle
    }
  });
  holder.replaceChildren(video);
}

/* Vorschaubild folgt dem Mauszeiger (nur Geräte mit Maus) ------------------- */
function initHoverPreview() {
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!canHover || prefersReducedMotion()) return;

  const img = el('img', { attrs: { alt: '', decoding: 'async' } });
  const preview = el('div', { className: 'project-preview', attrs: { 'aria-hidden': 'true' } }, [img]);
  document.body.append(preview);

  const target = { x: 0, y: 0 };
  const current = { x: 0, y: 0 };
  let active = null;
  let frame = null;

  // Weiches Nachziehen (lineare Interpolation), Neigung je nach Tempo
  const animate = () => {
    const dx = target.x - current.x;
    current.x += dx * 0.18;
    current.y += (target.y - current.y) * 0.18;
    preview.style.setProperty('--x', `${current.x}px`);
    preview.style.setProperty('--y', `${current.y}px`);
    preview.style.setProperty('--r', `${Math.max(-8, Math.min(8, dx * 0.08))}deg`);
    frame = active ? requestAnimationFrame(animate) : null;
  };

  dom.list.addEventListener('pointermove', (event) => {
    const item = event.target.closest('.project');
    const show = item && item.dataset.preview && !item.classList.contains('is-open') && event.target.closest('.project__toggle');
    target.x = event.clientX + 24;
    target.y = event.clientY - 110;
    if (!show) { hide(); return; }
    if (active !== item) {
      if (!active) { current.x = target.x; current.y = target.y; }
      active = item;
      img.src = item.dataset.preview;
      preview.classList.add('is-visible');
    }
    if (!frame) frame = requestAnimationFrame(animate);
  });
  dom.list.addEventListener('pointerleave', hide);
  dom.list.addEventListener('click', hide);

  function hide() {
    active = null;
    preview.classList.remove('is-visible');
  }
}

/* Figma-Prototyp im Dialog --------------------------------------------------- */
function initPrototypeDialog() {
  if (!dom.dialog) return;
  dom.dialog.querySelector('[data-proto-close]').addEventListener('click', () => dom.dialog.close());
  // Klick auf den Hintergrund schliesst den Dialog
  dom.dialog.addEventListener('click', (event) => { if (event.target === dom.dialog) dom.dialog.close(); });
  // iframe leeren, damit der Prototyp nicht im Hintergrund weiterläuft
  dom.dialog.addEventListener('close', () => { dom.frame.src = 'about:blank'; });
}

/** Wandelt einen geteilten Figma-Link in die Embed-Variante um. */
export function toFigmaEmbed(url) {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith('figma.com')) return null;
    parsed.hostname = 'embed.figma.com';
    parsed.searchParams.set('embed-host', 'portfolio');
    return parsed.toString();
  } catch {
    return null;
  }
}

function openPrototype(url, title) {
  const embed = toFigmaEmbed(url);
  if (!embed || !dom.dialog?.showModal) {
    window.open(url, '_blank', 'noopener');
    return;
  }
  dom.dialogTitle.textContent = `${title}: Prototyp`;
  dom.dialogLink.href = url;
  dom.frame.title = `Figma-Prototyp ${title}`;
  dom.frame.src = embed;
  dom.dialog.showModal();
}
