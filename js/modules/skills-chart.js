// Responsives D3-Balkendiagramm mit Filter, Animation und Tooltip.
import { el, loadJson, renderChips, debounce } from '../utils.js';

// Farben kommen aus den CSS-Variablen, damit sie zum Farbschema passen
const CATEGORY_VARS = { Business: '--color-business', Technik: '--color-it', Methoden: '--color-ink' };
const categoryColor = (category) =>
  getComputedStyle(document.documentElement).getPropertyValue(CATEGORY_VARS[category] ?? '--color-text-muted').trim();

let skills = [];
let currentFilter = 'all';
let container;
let tooltip;

export async function initSkills() {
  container = document.querySelector('[data-skill-chart]');
  const filterBar = document.querySelector('[data-skill-filter]');
  if (!container) return;
  if (!window.d3) {
    container.append(el('p', { className: 'status status--error', text: 'Das Diagramm konnte nicht geladen werden. Prüfe die Internetverbindung und lade die Seite neu.' }));
    return;
  }

  try {
    skills = await loadJson('data/skills.json');
  } catch (error) {
    container.append(el('p', { className: 'status status--error', text: 'Die Skills konnten nicht geladen werden. Lade die Seite neu.' }));
    return;
  }

  const categories = [...new Set(skills.map((s) => s.category))];
  renderChips(
    filterBar,
    [{ value: 'all', label: 'Alle' }, ...categories.map((c) => ({ value: c, label: c }))],
    (value) => { currentFilter = value; draw(); }
  );

  tooltip = el('div', { className: 'chart__tooltip', attrs: { role: 'tooltip' } });
  document.body.append(tooltip);

  draw();
  // Neu zeichnen, wenn sich die Breite ändert (z. B. Rotation am Handy)
  new ResizeObserver(debounce(draw, 150)).observe(container);
  document.addEventListener('themechange', draw);
}

function draw() {
  const d3 = window.d3;
  const data = skills
    .filter((s) => currentFilter === 'all' || s.category === currentFilter)
    .sort((a, b) => b.level - a.level);

  const width = container.clientWidth;
  if (width === 0) return;
  const isNarrow = width < 520;
  const barHeight = 26;
  const margin = { top: 10, right: 44, bottom: 30, left: isNarrow ? 10 : 210 };
  const rowHeight = isNarrow ? barHeight + 30 : barHeight + 10;
  const height = margin.top + margin.bottom + data.length * rowHeight;

  const x = d3.scaleLinear().domain([0, 100]).range([margin.left, width - margin.right]);
  const y = (i) => margin.top + i * rowHeight + (isNarrow ? 22 : 0);

  container.replaceChildren();
  const svg = d3.select(container).append('svg')
    .attr('viewBox', `0 0 ${width} ${height}`)
    .attr('width', width)
    .attr('height', height)
    .attr('role', 'img')
    .attr('aria-label', 'Skills als Balkendiagramm');

  svg.append('g')
    .attr('class', 'chart__axis')
    .attr('transform', `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).ticks(isNarrow ? 4 : 5).tickFormat((d) => `${d}%`));

  const rows = svg.selectAll('.skill').data(data, (d) => d.name).join('g').attr('class', 'skill');

  rows.append('text')
    .attr('class', 'chart__label')
    .attr('x', isNarrow ? margin.left : margin.left - 10)
    .attr('y', (_, i) => (isNarrow ? y(i) - 6 : y(i) + barHeight / 2))
    .attr('dy', isNarrow ? 0 : '0.35em')
    .attr('text-anchor', isNarrow ? 'start' : 'end')
    .text((d) => d.name);

  rows.append('rect')
    .attr('class', 'chart__bar')
    .attr('x', x(0))
    .attr('y', (_, i) => y(i))
    .attr('height', barHeight)
    .attr('rx', 13)
    .attr('fill', (d) => categoryColor(d.category))
    .attr('width', 0)
    .on('mousemove', (event, d) => showTooltip(event, `${d.name}: ${d.level}/100 (${d.category})`))
    .on('mouseleave', hideTooltip)
    .transition()
    .duration(800)
    .delay((_, i) => i * 60)
    .attr('width', (d) => x(d.level) - x(0));

  rows.append('text')
    .attr('class', 'chart__value')
    .attr('x', (d) => x(d.level) + 6)
    .attr('y', (_, i) => y(i) + barHeight / 2)
    .attr('dy', '0.35em')
    .text((d) => d.level);
}

function showTooltip(event, text) {
  tooltip.textContent = text;
  tooltip.style.setProperty('left', `${event.clientX + 12}px`);
  tooltip.style.setProperty('top', `${event.clientY - 32}px`);
  tooltip.classList.add('is-visible');
}

function hideTooltip() {
  tooltip.classList.remove('is-visible');
}
