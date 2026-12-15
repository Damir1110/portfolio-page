// Datenzugriff auf die GitHub REST API (ohne Darstellung).
// - Caching mit Ablaufzeit (cache.js)
// - Pagination über die Parameter page/per_page
// - Datenkombination: Repos + Sprachen pro Repo
import { getCached, setCached } from './cache.js';
import { CONFIG } from '../config.js';

const API = 'https://api.github.com';

export class RateLimitError extends Error {
  constructor(resetAt) {
    super('GitHub API Rate-Limit erreicht');
    this.resetAt = resetAt;
  }
}

/** GET mit Cache: zuerst localStorage, sonst Netzwerk. */
async function fetchJson(url) {
  const cached = getCached(url);
  if (cached) return cached;

  const response = await fetch(url, {
    headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }
  });

  if ((response.status === 403 || response.status === 429) && response.headers.get('X-RateLimit-Remaining') === '0') {
    throw new RateLimitError(new Date(Number(response.headers.get('X-RateLimit-Reset')) * 1000));
  }
  if (!response.ok) throw new Error(`GitHub API Fehler ${response.status}`);

  const data = await response.json();
  setCached(url, data, CONFIG.cacheTtlMinutes);
  return data;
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
        if (error instanceof RateLimitError) throw error;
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
