// Darstellung der GitHub-Daten: Profil, Repo-Karten mit Pagination und D3-Donut.
import {
  getProfile, getReposPage, RateLimitError, AuthError,
  getToken, verifyToken, clearToken, refreshRateLimit
} from './github-api.js';
import { clearCache } from './cache.js';
import { el, formatDate } from '../utils.js';
import { CONFIG } from '../config.js';

const LANGUAGE_COLORS = {
  JavaScript: '#f1e05a', HTML: '#e34c26', CSS: '#563d7c', Python: '#3572A5',
  TypeScript: '#3178c6', Java: '#b07219', 'Jupyter Notebook': '#DA5B0B', Shell: '#89e051'
};
const fallbackColor = () => '#8b98a8';
const languageColor = (name) => LANGUAGE_COLORS[name] ?? fallbackColor();

const state = { page: 1, repos: [], sort: 'updated', loading: false };
let dom = {};

export function initGithub() {
  dom = {
    profile: document.querySelector('[data-gh-profile]'),
    list: document.querySelector('[data-gh-list]'),
    status: document.querySelector('[data-gh-status]'),
    more: document.querySelector('[data-gh-more]'),
    sort: document.querySelector('[data-gh-sort]'),
    refresh: document.querySelector('[data-gh-refresh]'),
    chart: document.querySelector('[data-gh-languages]'),
    legend: document.querySelector('[data-gh-legend]'),
    quota: document.querySelector('[data-gh-quota]'),
    quotaText: document.querySelector('[data-gh-quota-text]'),
    authForm: document.querySelector('[data-gh-auth-form]'),
    authDetails: document.querySelector('[data-gh-auth-details]'),
    authError: document.querySelector('[data-gh-auth-error]'),
    authConnected: document.querySelector('[data-gh-auth-connected]'),
    authUser: document.querySelector('[data-gh-auth-user]'),
    logout: document.querySelector('[data-gh-auth-logout]')
  };
  if (!dom.list) return;

  if (CONFIG.githubUser.startsWith('DEIN-')) {
    setStatus('Bitte in js/config.js deinen GitHub-Benutzernamen eintragen.', true);
    return;
  }

  initAuth();
  dom.more.addEventListener('click', loadNextPage);
  dom.sort.addEventListener('change', () => {
    state.sort = dom.sort.value;
    renderRepos();
  });
  dom.refresh.addEventListener('click', reloadAll);

  loadProfile();
  loadNextPage();
}

function reloadAll() {
  clearCache();
  Object.assign(state, { page: 1, repos: [] });
  dom.list.replaceChildren();
  loadProfile();
  loadNextPage();
}

/* Authentifizierung & Kontingent ------------------------------------------ */
function initAuth() {
  document.addEventListener('ratelimit', ({ detail }) => renderQuota(detail));
  refreshRateLimit().catch(() => { dom.quotaText.textContent = 'nicht verfügbar'; });

  dom.authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = dom.authForm.elements.token;
    const token = input.value.trim();
    // Grobe Formatprüfung, bevor ein Request gesendet wird
    if (!/^(gh[pousr]_|github_pat_)[A-Za-z0-9_]{20,}$/.test(token)) {
      showAuthError(input, 'Das sieht nicht wie ein GitHub-Token aus. Es beginnt mit «github_pat_» oder «ghp_».');
      return;
    }
    const button = dom.authForm.querySelector('button');
    button.disabled = true;
    try {
      const user = await verifyToken(token);
      input.value = '';
      showAuthError(input, '');
      dom.authDetails.open = false;
      renderConnected(user.login);
      reloadAll();
    } catch (error) {
      showAuthError(input, error instanceof AuthError
        ? 'GitHub hat das Token abgelehnt. Prüfe, ob es kopiert und noch gültig ist.'
        : 'Verbindung zu GitHub fehlgeschlagen. Versuch es später nochmals.');
    } finally {
      button.disabled = false;
    }
  });

  dom.logout.addEventListener('click', () => {
    clearToken();
    renderConnected(null);
    refreshRateLimit().catch(() => {});
  });

  // Token aus einer früheren Anmeldung in diesem Tab wiederverwenden
  if (getToken()) {
    verifyToken(getToken()).then((user) => renderConnected(user.login)).catch(() => renderConnected(null));
  }
}

function showAuthError(input, message) {
  dom.authError.textContent = message;
  input.setAttribute('aria-invalid', String(Boolean(message)));
}

function renderConnected(login) {
  dom.authConnected.classList.toggle('is-hidden', !login);
  dom.authDetails.classList.toggle('is-hidden', Boolean(login));
  dom.authUser.textContent = login ? `Verbunden als ${login}` : '';
}

function renderQuota({ remaining, limit, resetAt }) {
  if (remaining === null || !limit) return;
  const share = remaining / limit;
  dom.quota.style.setProperty('--quota', share.toFixed(3));
  dom.quota.classList.toggle('is-low', share < 0.15);
  const time = resetAt.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
  dom.quotaText.textContent = `${remaining} von ${limit} Anfragen frei, erneuert um ${time}`;
}

async function loadProfile() {
  try {
    const profile = await getProfile(CONFIG.githubUser);
    dom.profile.replaceChildren(
      el('img', { className: 'gh-profile__avatar', attrs: { src: profile.avatar_url, alt: `Avatar von ${profile.login}`, width: 72, height: 72, loading: 'lazy' } }),
      el('div', {}, [
        el('h3', { text: profile.name || profile.login }),
        el('a', { text: `@${profile.login}`, attrs: { href: profile.html_url, target: '_blank', rel: 'noopener' } })
      ]),
      el('div', { className: 'gh-profile__stats' }, [
        statItem(profile.public_repos, 'Repos'),
        statItem(profile.followers, 'Follower'),
        statItem(new Date(profile.created_at).getFullYear(), 'Beitritt')
      ])
    );
  } catch (error) {
    handleError(error);
  }
}

function statItem(value, label) {
  return el('div', { className: 'gh-profile__stat' }, [el('strong', { text: String(value) }), el('span', { text: label })]);
}

async function loadNextPage() {
  if (state.loading) return;
  state.loading = true;
  dom.more.disabled = true;
  showSkeletons(3);
  setStatus('Lade Repositories …');

  try {
    const { repos, hasMore } = await getReposPage(CONFIG.githubUser, state.page, CONFIG.reposPerPage);
    state.repos.push(...repos);
    state.page += 1;
    dom.more.classList.toggle('is-hidden', !hasMore);
    setStatus(`${state.repos.length} Repositories geladen.`);
    renderRepos();
    renderLanguageChart();
  } catch (error) {
    handleError(error);
  } finally {
    state.loading = false;
    dom.more.disabled = false;
    removeSkeletons();
  }
}

function sortedRepos() {
  const sorters = {
    updated: (a, b) => new Date(b.updated) - new Date(a.updated),
    stars: (a, b) => b.stars - a.stars,
    name: (a, b) => a.name.localeCompare(b.name, 'de')
  };
  return [...state.repos].sort(sorters[state.sort]);
}

function renderRepos() {
  dom.list.replaceChildren(...sortedRepos().map(repoCard));
}

function repoCard(repo) {
  const total = Object.values(repo.languages).reduce((sum, n) => sum + n, 0);
  const bar = el('div', { className: 'lang-bar', attrs: { role: 'img', 'aria-label': `Sprachen: ${Object.keys(repo.languages).join(', ') || 'keine'}` } },
    Object.entries(repo.languages).map(([lang, bytes]) => {
      const part = el('span', { className: 'lang-bar__part', attrs: { title: `${lang} ${Math.round((bytes / total) * 100)} %` } });
      part.style.setProperty('width', `${(bytes / total) * 100}%`);
      part.style.setProperty('background', languageColor(lang));
      return part;
    })
  );

  return el('article', { className: 'card' }, [
    el('h3', { className: 'card__title' }, [
      el('a', { text: repo.name, attrs: { href: repo.url, target: '_blank', rel: 'noopener' } })
    ]),
    el('p', { className: 'card__text', text: repo.description || 'Keine Beschreibung vorhanden.' }),
    total > 0 ? bar : null,
    el('div', { className: 'card__footer' }, [
      el('span', { text: `★ ${repo.stars}` }),
      el('span', { text: `Aktualisiert ${formatDate(repo.updated)}` })
    ])
  ]);
}

/** Aggregiert die Sprachbytes aller geladenen Repos und zeichnet einen D3-Donut. */
function renderLanguageChart() {
  if (!window.d3 || !dom.chart) return;
  const d3 = window.d3;

  const totals = d3.rollups(
    state.repos.flatMap((repo) => Object.entries(repo.languages)),
    (entries) => d3.sum(entries, ([, bytes]) => bytes),
    ([lang]) => lang
  ).sort((a, b) => b[1] - a[1]);

  dom.chart.replaceChildren();
  dom.legend.replaceChildren();
  if (totals.length === 0) {
    dom.chart.append(el('p', { className: 'status', text: 'Die bisher geladenen Repositories enthalten noch keinen Code.' }));
    return;
  }

  const size = 240;
  const radius = size / 2;
  const sum = d3.sum(totals, ([, v]) => v);

  const svg = d3.select(dom.chart).append('svg')
    .attr('viewBox', `0 0 ${size} ${size}`)
    .attr('role', 'img')
    .attr('aria-label', 'Verteilung der Programmiersprachen');

  const group = svg.append('g').attr('transform', `translate(${radius},${radius})`);
  const pie = d3.pie().value(([, v]) => v).sort(null);
  const arc = d3.arc().innerRadius(radius * 0.58).outerRadius(radius - 4);

  group.selectAll('path')
    .data(pie(totals))
    .join('path')
    .attr('fill', (d) => languageColor(d.data[0]))
    .attr('stroke', 'var(--color-surface)')
    .attr('stroke-width', 2)
    .transition()
    .duration(700)
    .attrTween('d', (d) => {
      const interpolate = d3.interpolate({ startAngle: d.startAngle, endAngle: d.startAngle }, d);
      return (t) => arc(interpolate(t));
    });

  group.append('text')
    .attr('class', 'chart__label')
    .attr('text-anchor', 'middle')
    .attr('dy', '0.35em')
    .text(`${totals.length} Sprachen`);

  dom.legend.replaceChildren(...totals.slice(0, 8).map(([lang, bytes]) => {
    const swatch = el('span', { className: 'legend__swatch' });
    swatch.style.setProperty('background', languageColor(lang));
    return el('li', { className: 'legend__item' }, [swatch, el('span', { text: `${lang} – ${((bytes / sum) * 100).toFixed(1)} %` })]);
  }));
}

function showSkeletons(count) {
  for (let i = 0; i < count; i += 1) {
    dom.list.append(el('div', { className: 'card card--skeleton', attrs: { 'aria-hidden': 'true' } }));
  }
}

function removeSkeletons() {
  dom.list.querySelectorAll('.card--skeleton').forEach((node) => node.remove());
}

function setStatus(message, isError = false) {
  dom.status.textContent = message;
  dom.status.classList.toggle('status--error', isError);
}

function handleError(error) {
  if (error instanceof RateLimitError) {
    const time = error.resetAt.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
    setStatus(`GitHub-Limit erreicht. Ab ${time} Uhr geht es wieder, oder verbinde oben ein eigenes Token.`, true);
  } else if (error instanceof AuthError) {
    renderConnected(null);
    setStatus('Das Token ist nicht mehr gültig und wurde entfernt. Die Daten werden ohne Anmeldung geladen.', true);
  } else {
    setStatus('GitHub-Daten konnten nicht geladen werden. Prüfe deine Verbindung und klicke auf «Neu laden».', true);
    console.error(error);
  }
}
