/**
 * SkyCast – LocalStorage Persistence Layer
 */

const KEYS = {
  unit: 'skycast_unit',
  themeMode: 'skycast_theme_mode', // 'auto' | 'day' | 'night'
  favorites: 'skycast_favorites',
  history: 'skycast_history',
  compare: 'skycast_compare_cities',
  lastCity: 'skycast_last_city'
};

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Gracefully ignore storage quota / privacy mode errors
  }
}

export function cityId(city) {
  return `${Number(city.latitude).toFixed(3)}_${Number(city.longitude).toFixed(3)}`;
}

export const POPULAR_CITIES = [
  { name: 'London', admin1: 'England', country: 'United Kingdom', latitude: 51.5085, longitude: -0.1257, timezone: 'Europe/London' },
  { name: 'Tokyo', admin1: 'Tokyo', country: 'Japan', latitude: 35.6895, longitude: 139.6917, timezone: 'Asia/Tokyo' },
  { name: 'New York', admin1: 'New York', country: 'United States', latitude: 40.7143, longitude: -74.006, timezone: 'America/New_York' },
  { name: 'Paris', admin1: 'Île-de-France', country: 'France', latitude: 48.8534, longitude: 2.3488, timezone: 'Europe/Paris' },
  { name: 'Sydney', admin1: 'New South Wales', country: 'Australia', latitude: -33.8678, longitude: 151.2073, timezone: 'Australia/Sydney' },
  { name: 'Mumbai', admin1: 'Maharashtra', country: 'India', latitude: 19.0728, longitude: 72.8826, timezone: 'Asia/Kolkata' }
];

export const Storage = {
  getUnit() {
    const u = localStorage.getItem(KEYS.unit);
    return u === 'F' ? 'F' : 'C';
  },
  setUnit(unit) {
    try { localStorage.setItem(KEYS.unit, unit === 'F' ? 'F' : 'C'); } catch {}
  },

  getThemeMode() {
    const mode = localStorage.getItem(KEYS.themeMode);
    return ['auto', 'day', 'night'].includes(mode) ? mode : 'auto';
  },
  setThemeMode(mode) {
    try { localStorage.setItem(KEYS.themeMode, mode); } catch {}
  },

  getLastCity() {
    return readJSON(KEYS.lastCity, POPULAR_CITIES[0]);
  },
  setLastCity(city) {
    if (city && typeof city.latitude === 'number') {
      writeJSON(KEYS.lastCity, city);
    }
  },

  getFavorites() {
    return readJSON(KEYS.favorites, []);
  },
  isFavorite(city) {
    const id = cityId(city);
    return this.getFavorites().some((c) => cityId(c) === id);
  },
  toggleFavorite(city) {
    const list = this.getFavorites();
    const id = cityId(city);
    const exists = list.some((c) => cityId(c) === id);
    const updated = exists
      ? list.filter((c) => cityId(c) !== id)
      : [city, ...list].slice(0, 8);
    writeJSON(KEYS.favorites, updated);
    return { added: !exists, list: updated };
  },
  removeFavorite(city) {
    const id = cityId(city);
    const updated = this.getFavorites().filter((c) => cityId(c) !== id);
    writeJSON(KEYS.favorites, updated);
    return updated;
  },

  getHistory() {
    return readJSON(KEYS.history, []);
  },
  addHistory(city) {
    const id = cityId(city);
    const list = this.getHistory().filter((c) => cityId(c) !== id);
    const updated = [city, ...list].slice(0, 6);
    writeJSON(KEYS.history, updated);
    return updated;
  },
  removeHistory(city) {
    const id = cityId(city);
    const updated = this.getHistory().filter((c) => cityId(c) !== id);
    writeJSON(KEYS.history, updated);
    return updated;
  },

  getCompareCities() {
    return readJSON(KEYS.compare, [POPULAR_CITIES[0], POPULAR_CITIES[1]]);
  },
  setCompareCities(list) {
    writeJSON(KEYS.compare, list.slice(0, 4));
  }
};
