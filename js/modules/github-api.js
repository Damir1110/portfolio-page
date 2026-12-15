// Datenzugriff auf die GitHub REST API (ohne Darstellung).
// - Caching mit Ablaufzeit (cache.js)
// - Pagination über die Parameter page/per_page
// - Datenkombination: Repos + Sprachen pro Repo
// - Optionale Authentifizierung mit einem Personal Access Token (Bearer)
import { getCached, setCached } from './cache.js';
import { CONFIG } from '../config.js';

const API = 'https://api.github.com';
const TOKEN_KEY = 'portfolio-gh-token';

export class RateLimitError extends Error {
  constructor(resetAt) {
    super('GitHub API Rate-Limit erreicht');
    this.resetAt = resetAt;
  }
}

export class AuthError extends Error {}

/** Aktuelles Kontingent aus den Antwort-Headern der API. */
export const rateLimit = { remaining: null, limit: null, resetAt: null };

/* Token-Verwaltung ---------------------------------------------------------
   Das Token bleibt nur in sessionStorage dieses Tabs (wird beim Schliessen gelöscht)
   und wird ausschliesslich an api.github.com gesendet. */
export function getToken() {
  try { return sessionStorage.getItem(TOKEN_KEY); } catch { return null; }
}

export function setToken(token) {
  try { sessionStorage.setItem(TOKEN_KEY, token); } catch { /* ignorieren */ }
}

export function clearToken() {
  try { sessionStorage.removeItem(TOKEN_KEY); } catch { /* ignorieren */ }
}

function headers() {
  const result = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  const token = getToken();
  if (token) result.Authorization = `Bearer ${token}`;
  return result;
}

function readRateLimit(response) {
  const remaining = response.headers.get('X-RateLimit-Remaining');
  if (remaining === null) return;
  rateLimit.remaining = Number(remaining);
  rateLimit.limit = Number(response.headers.get('X-RateLimit-Limit'));
  rateLimit.resetAt = new Date(Number(response.headers.get('X-RateLimit-Reset')) * 1000);
  document.dispatchEvent(new CustomEvent('ratelimit', { detail: { ...rateLimit } }));
}

/** GET mit Cache: zuerst localStorage, sonst Netzwerk. */
async function fetchJson(url, { useCache = true } = {}) {
  if (useCache) {
    const cached = getCached(url);
    if (cached) return cached;
  }

  const response = await fetch(url, { headers: headers() });
  readRateLimit(response);

  if (response.status === 401) {
    clearToken();
    throw new AuthError('Das Token ist ungültig oder abgelaufen.');
  }
  if ((response.status === 403 || response.status === 429) && rateLimit.remaining === 0) {
    throw new RateLimitError(rateLimit.resetAt);
  }
  if (!response.ok) throw new Error(`GitHub API Fehler ${response.status}`);

  const data = await response.json();
  if (useCache) setCached(url, data, CONFIG.cacheTtlMinutes);
  return data;
}

/** Prüft ein Token, indem der dazugehörige Benutzer abgefragt wird (nie gecacht). */
export async function verifyToken(token) {
  setToken(token);
  try {
    return await fetchJson(`${API}/user`, { useCache: false });
  } catch (error) {
    clearToken();
    throw error;
  }
}

/** Fragt nur das Kontingent ab (zählt selbst nicht gegen das Limit). */
export async function refreshRateLimit() {
  const data = await fetchJson(`${API}/rate_limit`, { useCache: false });
  const core = data.resources?.core;
  if (core) {
    Object.assign(rateLimit, { remaining: core.remaining, limit: core.limit, resetAt: new Date(core.reset * 1000) });
    document.dispatchEvent(new CustomEvent('ratelimit', { detail: { ...rateLimit } }));
  }
}

export function getProfile(user) {
  return fetchJson(`${API}/users/${encodeURIComponent(user)}`);
}

/**
 * Lädt eine Seite Repositories (Pagination) und kombiniert jedes Repo
 * mit seinen Sprachstatistiken aus einem zweiten Endpoint.
 */
export async function getReposPage(user, page, perPage) {
  const url = `${API}/users/${encodeURIComponent(user)}/repos?sort=updated&per_page=${perPage}&page=${page}`;
  const rawRepos = await fetchJson(url);
  const repos = rawRepos.filter((repo) => !repo.fork);

  const enriched = await Promise.all(
    repos.map(async (repo) => {
      let languages = {};
      try {
        languages = await fetchJson(repo.languages_url);
      } catch (error) {
        if (error instanceof RateLimitError || error instanceof AuthError) throw error;
      }
      return {
        name: repo.name,
        description: repo.description,
        url: repo.html_url,
        homepage: repo.homepage,
        stars: repo.stargazers_count,
        topics: repo.topics ?? [],
        updated: repo.pushed_at,
        languages
      };
    })
  );

  // Ist die Seite voll, gibt es wahrscheinlich eine weitere
  return { repos: enriched, hasMore: rawRepos.length === perPage };
}
