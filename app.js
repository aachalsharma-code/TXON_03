/**
 * SkyCast – Main Application Controller
 */

import { searchCities, reverseGeocode, fetchFullWeather } from './api.js';
import { Storage, POPULAR_CITIES, cityId } from './storage.js';
import { getWeatherMeta } from './weatherCodes.js';
import { AtmosphericBackground } from './effects.js';
import { renderHourlyChart } from './charts.js';
import {
  renderQuickShortcuts,
  renderHero,
  renderSunCard,
  renderMetricsGrid,
  renderHourlyStrip,
  renderDailyList,
  renderActivities,
  renderDayModal,
  renderCompareGrid,
  formatCityLocalNow,
  showToast,
  escapeHTML
} from './ui.js';

const state = {
  currentCity: Storage.getLastCity(),
  weatherData: null,
  unit: Storage.getUnit(),
  themeMode: Storage.getThemeMode(), // 'auto' | 'day' | 'night'
  chartMode: 'temp',
  compareCities: Storage.getCompareCities(),
  compareEntries: [],
  clockTimer: null,
  searchDebounce: null,
  compareDebounce: null,
  activeSuggestionIdx: -1,
  lastSuggestions: [],
  lastFailedAction: null
};

const background = new AtmosphericBackground();

// DOM shortcuts
const els = {
  searchForm: document.getElementById('searchForm'),
  searchInput: document.getElementById('citySearchInput'),
  clearSearchBtn: document.getElementById('clearSearchBtn'),
  searchDropdown: document.getElementById('searchDropdown'),
  locateBtn: document.getElementById('locateBtn'),
  compareBtn: document.getElementById('compareBtn'),
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  themeIconSlot: document.getElementById('themeIconSlot'),
  refreshBtn: document.getElementById('refreshBtn'),
  unitBtns: document.querySelectorAll('.unit-btn'),
  chartTabs: document.querySelectorAll('.chart-tab'),
  quickCitiesRow: document.getElementById('quickCitiesRow'),
  dashboard: document.getElementById('dashboardContent'),
  skeleton: document.getElementById('loadingSkeleton'),
  errorBanner: document.getElementById('errorBanner'),
  errorTitle: document.getElementById('errorTitle'),
  errorMessage: document.getElementById('errorMessage'),
  retryBtn: document.getElementById('retryBtn'),
  dismissErrorBtn: document.getElementById('dismissErrorBtn'),
  heroCard: document.getElementById('heroCard'),
  dailyList: document.getElementById('dailyList'),
  dayModal: document.getElementById('dayModal'),
  compareModal: document.getElementById('compareModal'),
  compareSearchInput: document.getElementById('compareSearchInput'),
  compareSuggestions: document.getElementById('compareSuggestions'),
  addCurrentToCompareBtn: document.getElementById('addCurrentToCompareBtn'),
  compareGrid: document.getElementById('compareGrid'),
  compareCountBadge: document.getElementById('compareCountBadge'),
  brandHome: document.getElementById('brandHome')
};

/* ==========================================================================
   Theme & Background Sync
   ========================================================================== */
function updateThemeButtonIcon() {
  const icons = {
    auto: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor" opacity="0.55"/></svg>`,
    day: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7" stroke-linecap="round"/></svg>`,
    night: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" stroke-linejoin="round"/></svg>`
  };
  const labels = {
    auto: 'Theme: Auto (follows city daylight)',
    day: 'Theme: Daylight override',
    night: 'Theme: Night override'
  };
  els.themeIconSlot.innerHTML = icons[state.themeMode];
  els.themeToggleBtn.title = labels[state.themeMode];
  els.themeToggleBtn.setAttribute('aria-label', labels[state.themeMode]);
}

function applyDynamicScene() {
  if (!state.weatherData) {
    background.setScene('cloudy', true);
    return;
  }
  const { current } = state.weatherData;
  const effectiveIsDay =
    state.themeMode === 'auto' ? current.isDay : state.themeMode === 'day';
  const meta = getWeatherMeta(current.weatherCode, effectiveIsDay);
  background.setScene(meta.scene, effectiveIsDay);
}

/* ==========================================================================
   Live Local Clock for Current City
   ========================================================================== */
function startCityClock() {
  if (state.clockTimer) clearInterval(state.clockTimer);
  state.clockTimer = setInterval(() => {
    const clockEl = document.getElementById('liveCityClock');
    if (clockEl && state.weatherData?.city?.timezone) {
      clockEl.textContent = formatCityLocalNow(state.weatherData.city.timezone).timePart;
    }
  }, 1000);
}

/* ==========================================================================
   Main Weather Fetch & Render Pipeline
   ========================================================================== */
function setLoadingState(isInitialLoading) {
  if (isInitialLoading && !state.weatherData) {
    els.skeleton.hidden = false;
    els.dashboard.hidden = true;
  } else {
    els.skeleton.hidden = true;
    els.dashboard.hidden = false;
    els.dashboard.classList.toggle('is-updating', isInitialLoading);
  }
}

function showError(title, message) {
  els.errorTitle.textContent = title;
  els.errorMessage.textContent = message;
  els.errorBanner.hidden = false;
}

function hideError() {
  els.errorBanner.hidden = true;
}

function renderAll() {
  if (!state.weatherData) return;
  applyDynamicScene();
  renderQuickShortcuts(state.weatherData.city);
  renderHero(state.weatherData, state.unit);
  renderSunCard(state.weatherData);
  renderMetricsGrid(state.weatherData, state.unit);
  renderHourlyStrip(state.weatherData.hourly, state.unit);
  renderHourlyChart(state.weatherData.hourly, state.chartMode, state.unit);
  renderDailyList(state.weatherData.daily, state.unit);
  renderActivities(state.weatherData);
  startCityClock();
}

async function loadWeatherForCity(city, { addToHistory = true, silent = false } = {}) {
  state.currentCity = city;
  hideError();
  setLoadingState(true);
  els.refreshBtn.classList.add('is-spinning');

  try {
    const data = await fetchFullWeather(city);
    state.weatherData = data;
    state.currentCity = data.city;
    state.lastFailedAction = null;

    Storage.setLastCity(data.city);
    if (addToHistory) {
      Storage.addHistory(data.city);
    }

    els.skeleton.hidden = true;
    els.dashboard.hidden = false;
    els.dashboard.classList.remove('is-updating');
    renderAll();

    if (!silent) {
      showToast(`Live forecast loaded for ${data.city.name}`, 'success');
    }
  } catch (err) {
    console.error('[SkyCast Fetch Error]', err);
    els.skeleton.hidden = true;
    if (state.weatherData) {
      els.dashboard.hidden = false;
      els.dashboard.classList.remove('is-updating');
    }
    const msg = navigator.onLine
      ? err.message || 'Could not retrieve weather data right now.'
      : 'You appear to be offline. Check your internet connection and retry.';
    state.lastFailedAction = () => loadWeatherForCity(city, { addToHistory, silent: false });
    showError(`Unable to load ${city.name}`, msg);
    showToast(msg, 'error');
  } finally {
    els.refreshBtn.classList.remove('is-spinning');
  }
}

/* ==========================================================================
   City Search & Autocomplete Dropdown
   ========================================================================== */
function closeDropdown() {
  els.searchDropdown.hidden = true;
  els.searchInput.setAttribute('aria-expanded', 'false');
  state.activeSuggestionIdx = -1;
}

function renderDefaultDropdown() {
  const favs = Storage.getFavorites();
  const favIds = new Set(favs.map(cityId));
  const history = Storage.getHistory().filter((c) => !favIds.has(cityId(c)));
  const shownIds = new Set([...favIds, ...history.map(cityId)]);
  const popular = POPULAR_CITIES.filter((c) => !shownIds.has(cityId(c)));
  const rows = [];

  if (favs.length) {
    rows.push(`<div class="dropdown-section-title">Favorites</div>`);
    favs.forEach((c) => {
      rows.push(dropdownItemHTML(c, 'Saved'));
    });
  }
  if (history.length) {
    rows.push(`<div class="dropdown-section-title">Recent Searches</div>`);
    history.forEach((c) => {
      rows.push(dropdownItemHTML(c, 'Recent'));
    });
  }
  if (popular.length) {
    rows.push(`<div class="dropdown-section-title">Popular Cities</div>`);
    popular.forEach((c) => {
      rows.push(dropdownItemHTML(c, 'Popular'));
    });
  }

  state.lastSuggestions = [...favs, ...history, ...popular];
  els.searchDropdown.innerHTML = rows.join('');
  els.searchDropdown.hidden = false;
  els.searchInput.setAttribute('aria-expanded', 'true');
}

function dropdownItemHTML(city, tag = '') {
  const region = [city.admin1, city.country].filter(Boolean).join(', ');
  return `
    <button type="button" class="dropdown-item" role="option" data-select-city='${escapeHTML(JSON.stringify(city))}'>
      <div class="dropdown-item-main">
        <span class="dropdown-city">${escapeHTML(city.name)}</span>
        <span class="dropdown-meta">${escapeHTML(region || 'Global location')}</span>
      </div>
      ${tag ? `<span class="dropdown-tag">${escapeHTML(tag)}</span>` : ''}
    </button>
  `;
}

async function handleAutocomplete(query) {
  const q = query.trim();
  if (q.length < 2) {
    renderDefaultDropdown();
    return;
  }

  try {
    const results = await searchCities(q, 6);
    state.lastSuggestions = results;
    state.activeSuggestionIdx = -1;

    if (results.length === 0) {
      els.searchDropdown.innerHTML = `<div class="dropdown-empty">No cities found matching "${escapeHTML(q)}". Try a different spelling.</div>`;
    } else {
      els.searchDropdown.innerHTML =
        `<div class="dropdown-section-title">Matches</div>` +
        results.map((c) => dropdownItemHTML(c, c.countryCode || '')).join('');
    }
    els.searchDropdown.hidden = false;
    els.searchInput.setAttribute('aria-expanded', 'true');
  } catch {
    els.searchDropdown.innerHTML = `<div class="dropdown-empty">Search temporarily unavailable. Please try again.</div>`;
    els.searchDropdown.hidden = false;
  }
}

async function handleSearchSubmit(query) {
  const q = query.trim();
  if (!q) {
    showToast('Please enter a city name to search.', 'warning');
    els.searchInput.focus();
    return;
  }

  closeDropdown();
  els.searchInput.blur();
  try {
    const results = await searchCities(q, 1);
    if (!results.length) {
      state.lastFailedAction = () => handleSearchSubmit(q);
      showError('City Not Found', `We couldn't find "${q}". Try searching with a city name like "Mumbai", "Nagpur", or "Delhi".`);
      showToast(`No city found for "${q}"`, 'warning');
      return;
    }
    state.lastFailedAction = null;
    els.searchInput.value = '';
    els.clearSearchBtn.hidden = true;
    await loadWeatherForCity(results[0]);
  } catch (err) {
    console.error('[SkyCast Search Error]', { query: q, error: err.message });
    state.lastFailedAction = () => handleSearchSubmit(q);
    showError('Search Failed', err.message || 'Unable to search cities right now.');
    showToast('City search failed. Check your connection.', 'error');
  }
}

/* ==========================================================================
   Geolocation Detection
   ========================================================================== */
function detectCurrentLocation() {
  if (!navigator.geolocation) {
    showToast('Geolocation is not supported by your browser.', 'warning');
    return;
  }

  showToast('Detecting your current location…', 'info');
  els.locateBtn.disabled = true;

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        const { latitude, longitude } = pos.coords;
        const city = await reverseGeocode(latitude, longitude);
        await loadWeatherForCity(city);
      } catch (err) {
        showToast(err.message || 'Failed to load local weather.', 'error');
      } finally {
        els.locateBtn.disabled = false;
      }
    },
    (err) => {
      els.locateBtn.disabled = false;
      const messages = {
        1: 'Location permission denied. Please search for a city manually.',
        2: 'Location unavailable right now. Try searching for your city.',
        3: 'Location request timed out. Please try again.'
      };
      showToast(messages[err.code] || 'Could not detect location.', 'warning');
    },
    { enableHighAccuracy: false, timeout: 9000, maximumAge: 300000 }
  );
}

/* ==========================================================================
   City Comparison Modal
   ========================================================================== */
async function refreshCompareData() {
  state.compareEntries = state.compareCities.map((city) => ({ city, data: null, error: null }));
  renderCompareGrid(state.compareEntries, state.unit);

  const results = await Promise.all(
    state.compareCities.map(async (city) => {
      try {
        const data = await fetchFullWeather(city);
        return { city: data.city, data, error: null };
      } catch (err) {
        return { city, data: null, error: err.message || 'Unavailable' };
      }
    })
  );

  state.compareEntries = results;
  renderCompareGrid(state.compareEntries, state.unit);
}

function openCompareModal() {
  els.compareModal.hidden = false;
  document.body.style.overflow = 'hidden';
  refreshCompareData();
}

function closeModal(modalEl) {
  if (!modalEl) return;
  modalEl.hidden = true;
  document.body.style.overflow = '';
}

function addCityToCompare(city) {
  const id = cityId(city);
  if (state.compareCities.some((c) => cityId(c) === id)) {
    showToast(`${city.name} is already in comparison.`, 'warning');
    return;
  }
  if (state.compareCities.length >= 4) {
    showToast('You can compare up to 4 cities at once.', 'warning');
    return;
  }
  state.compareCities.push(city);
  Storage.setCompareCities(state.compareCities);
  showToast(`Added ${city.name} to comparison`, 'success');
  refreshCompareData();
}

/* ==========================================================================
   Event Wiring
   ========================================================================== */
function bindEvents() {
  // Brand resets scroll
  els.brandHome.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Search form submit (Enter key + Search button)
  els.searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (state.activeSuggestionIdx >= 0 && state.lastSuggestions[state.activeSuggestionIdx]) {
      const chosen = state.lastSuggestions[state.activeSuggestionIdx];
      closeDropdown();
      els.searchInput.blur();
      els.searchInput.value = '';
      els.clearSearchBtn.hidden = true;
      loadWeatherForCity(chosen);
      return;
    }
    handleSearchSubmit(els.searchInput.value);
  });

  // Search input live autocomplete
  els.searchInput.addEventListener('focus', () => {
    if (els.searchInput.value.trim().length < 2) {
      renderDefaultDropdown();
    }
  });

  els.searchInput.addEventListener('input', () => {
    const val = els.searchInput.value;
    els.clearSearchBtn.hidden = val.length === 0;
    clearTimeout(state.searchDebounce);
    state.searchDebounce = setTimeout(() => handleAutocomplete(val), 240);
  });

  // Keyboard navigation in search dropdown
  els.searchInput.addEventListener('keydown', (e) => {
    if (els.searchDropdown.hidden) return;
    const items = els.searchDropdown.querySelectorAll('.dropdown-item');
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      state.activeSuggestionIdx = (state.activeSuggestionIdx + 1) % items.length;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      state.activeSuggestionIdx = (state.activeSuggestionIdx - 1 + items.length) % items.length;
    } else if (e.key === 'Escape') {
      closeDropdown();
      return;
    } else {
      return;
    }
    items.forEach((btn, idx) => btn.classList.toggle('is-active', idx === state.activeSuggestionIdx));
  });

  els.clearSearchBtn.addEventListener('click', () => {
    els.searchInput.value = '';
    els.clearSearchBtn.hidden = true;
    els.searchInput.focus();
    renderDefaultDropdown();
  });

  // Selecting from dropdown
  els.searchDropdown.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-select-city]');
    if (!btn) return;
    const city = JSON.parse(btn.dataset.selectCity);
    closeDropdown();
    els.searchInput.value = '';
    els.clearSearchBtn.hidden = true;
    loadWeatherForCity(city);
  });

  // Click outside closes dropdowns
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#searchWrapper')) {
      closeDropdown();
    }
    if (!e.target.closest('.compare-search-wrap')) {
      els.compareSuggestions.hidden = true;
    }
  });

  // Quick city shortcut chips + favorite removal
  els.quickCitiesRow.addEventListener('click', (e) => {
    const removeBtn = e.target.closest('[data-remove-fav]');
    if (removeBtn) {
      e.stopPropagation();
      const city = JSON.parse(removeBtn.dataset.removeFav);
      Storage.removeFavorite(city);
      renderQuickShortcuts(state.currentCity);
      if (state.weatherData) renderHero(state.weatherData, state.unit);
      showToast(`Removed ${city.name} from favorites`, 'info');
      return;
    }
    const chip = e.target.closest('[data-city-json]');
    if (chip) {
      const city = JSON.parse(chip.dataset.cityJson);
      loadWeatherForCity(city);
    }
  });

  // Favorite toggle in Hero card
  els.heroCard.addEventListener('click', (e) => {
    if (!e.target.closest('#heroFavBtn') || !state.weatherData) return;
    const { added } = Storage.toggleFavorite(state.weatherData.city);
    renderHero(state.weatherData, state.unit);
    renderQuickShortcuts(state.weatherData.city);
    showToast(
      added
        ? `Saved ${state.weatherData.city.name} to favorites`
        : `Removed ${state.weatherData.city.name} from favorites`,
      added ? 'success' : 'info'
    );
  });

  // Locate, Compare, Theme Cycle, Refresh
  els.locateBtn.addEventListener('click', detectCurrentLocation);
  els.compareBtn.addEventListener('click', openCompareModal);

  els.themeToggleBtn.addEventListener('click', () => {
    const order = ['auto', 'day', 'night'];
    const next = order[(order.indexOf(state.themeMode) + 1) % order.length];
    state.themeMode = next;
    Storage.setThemeMode(next);
    updateThemeButtonIcon();
    applyDynamicScene();
    const labelMap = {
      auto: 'Auto theme (matches local daylight)',
      day: 'Day theme enabled',
      night: 'Night theme enabled'
    };
    showToast(labelMap[next], 'info');
  });

  els.refreshBtn.addEventListener('click', () => {
    loadWeatherForCity(state.currentCity, { addToHistory: false });
  });

  // °C / °F Unit Toggle
  els.unitBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const newUnit = btn.dataset.unit;
      if (newUnit === state.unit) return;
      state.unit = newUnit;
      Storage.setUnit(newUnit);
      syncUnitButtons();
      if (state.weatherData) renderAll();
      if (!els.compareModal.hidden) {
        renderCompareGrid(state.compareEntries, state.unit);
      }
      showToast(`Switched to °${newUnit}`, 'info');
    });
  });

  // Chart Metric Tabs
  els.chartTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const mode = tab.dataset.chartMode;
      state.chartMode = mode;
      els.chartTabs.forEach((t) => {
        const active = t.dataset.chartMode === mode;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      if (state.weatherData) {
        renderHourlyChart(state.weatherData.hourly, state.chartMode, state.unit);
      }
    });
  });

  // 5-Day Forecast Row Click → Open Detail Modal
  els.dailyList.addEventListener('click', (e) => {
    const row = e.target.closest('[data-day-index]');
    if (!row || !state.weatherData) return;
    const idx = Number(row.dataset.dayIndex);
    const day = state.weatherData.daily[idx];
    if (!day) return;
    renderDayModal(day, idx, state.weatherData.city.name, state.unit);
    els.dayModal.hidden = false;
    document.body.style.overflow = 'hidden';
  });

  // Error Banner Retry / Dismiss
  els.retryBtn.addEventListener('click', () => {
    hideError();
    if (typeof state.lastFailedAction === 'function') {
      state.lastFailedAction();
    } else {
      loadWeatherForCity(state.currentCity, { addToHistory: false });
    }
  });
  els.dismissErrorBtn.addEventListener('click', hideError);

  // Compare Modal Search & Actions
  els.addCurrentToCompareBtn.addEventListener('click', () => {
    if (state.weatherData?.city) addCityToCompare(state.weatherData.city);
  });

  els.compareSearchInput.addEventListener('input', () => {
    const q = els.compareSearchInput.value.trim();
    clearTimeout(state.compareDebounce);
    if (q.length < 2) {
      els.compareSuggestions.hidden = true;
      return;
    }
    state.compareDebounce = setTimeout(async () => {
      try {
        const results = await searchCities(q, 5);
        if (!results.length) {
          els.compareSuggestions.innerHTML = `<div class="dropdown-empty">No matching cities found.</div>`;
        } else {
          els.compareSuggestions.innerHTML = results
            .map((c) => dropdownItemHTML(c, c.countryCode || ''))
            .join('');
        }
        els.compareSuggestions.hidden = false;
      } catch {
        els.compareSuggestions.hidden = true;
      }
    }, 260);
  });

  els.compareSuggestions.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-select-city]');
    if (!btn) return;
    const city = JSON.parse(btn.dataset.selectCity);
    els.compareSearchInput.value = '';
    els.compareSuggestions.hidden = true;
    addCityToCompare(city);
  });

  els.compareGrid.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-remove-compare]');
    if (!rm) return;
    const idx = Number(rm.dataset.removeCompare);
    state.compareCities.splice(idx, 1);
    Storage.setCompareCities(state.compareCities);
    state.compareEntries.splice(idx, 1);
    renderCompareGrid(state.compareEntries, state.unit);
  });

  // Close Modals (close button, backdrop click, Escape key)
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeModal(document.getElementById(btn.dataset.closeModal));
    });
  });

  [els.dayModal, els.compareModal].forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal(modal);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal(els.dayModal);
      closeModal(els.compareModal);
      closeDropdown();
    }
  });
}

function syncUnitButtons() {
  els.unitBtns.forEach((btn) => {
    const active = btn.dataset.unit === state.unit;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

/* ==========================================================================
   Bootstrap Application
   ========================================================================== */
function init() {
  syncUnitButtons();
  updateThemeButtonIcon();
  renderQuickShortcuts(state.currentCity);
  background.setScene('cloudy', true);

  if (els.compareCountBadge) {
    els.compareCountBadge.hidden = state.compareCities.length === 0;
    els.compareCountBadge.textContent = String(state.compareCities.length);
  }

  bindEvents();
  loadWeatherForCity(state.currentCity, { addToHistory: false, silent: true });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
