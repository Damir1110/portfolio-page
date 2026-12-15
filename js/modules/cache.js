// Einfacher Cache mit Ablaufzeit (TTL) auf Basis von localStorage.
// Spart API-Aufrufe und schont das GitHub-Rate-Limit (60 Requests/Stunde ohne Login).

const PREFIX = 'portfolio-cache:';

export function getCached(key) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const { expires, value } = JSON.parse(raw);
    if (Date.now() > expires) {
      localStorage.removeItem(PREFIX + key);
      return null;
    }
    return value;
  } catch {
    return null; // z. B. privater Modus oder defekter Eintrag
  }
}

export function setCached(key, value, ttlMinutes) {
  try {
    const entry = { expires: Date.now() + ttlMinutes * 60_000, value };
    localStorage.setItem(PREFIX + key, JSON.stringify(entry));
  } catch {
    // Speicher voll oder nicht verfügbar – App funktioniert trotzdem ohne Cache
  }
}

export function clearCache() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // ignorieren
  }
}
