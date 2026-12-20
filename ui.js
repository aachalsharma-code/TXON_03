/**
 * SkyCast – Pure UI Renderers for Dashboard Cards, Forecast & Modals
 */

import {
  getWeatherMeta,
  getWeatherIconSVG,
  getCompassDirection,
  getUVMeta,
  getAQIMeta,
  buildActivitySuggestions
} from './weatherCodes.js';
import { Storage, POPULAR_CITIES, cityId } from './storage.js';

export function formatTemp(tempC, unit = 'C', includeUnit = false) {
  if (tempC === null || tempC === undefined || Number.isNaN(tempC)) return '—';
  const val = unit === 'F' ? Math.round((tempC * 9) / 5 + 32) : Math.round(tempC);
  return includeUnit ? `${val}°${unit}` : `${val}°`;
}

export function formatWind(kmh, unit = 'C') {
  if (kmh === null || kmh === undefined || Number.isNaN(kmh)) return { val: '—', unit: '' };
  if (unit === 'F') {
    return { val: (kmh * 0.621371).toFixed(1), unit: 'mph' };
  }
  return { val: Math.round(kmh), unit: 'km/h' };
}

export function formatVisibility(km, unit = 'C') {
  if (km === null || km === undefined || Number.isNaN(km)) return { val: '—', unit: '' };
  if (unit === 'F') {
    return { val: (km * 0.621371).toFixed(1), unit: 'mi' };
  }
  return { val: km >= 10 ? km.toFixed(0) : km.toFixed(1), unit: 'km' };
}

export function formatClockTime(isoStr) {
  if (!isoStr || !isoStr.includes('T')) return '—';
  const [hStr, mStr] = isoStr.split('T')[1].split(':');
  const h = Number(hStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${mStr} ${period}`;
}

export function formatHourShort(isoStr, isFirst = false) {
  if (isFirst) return 'Now';
  const hour = Number(isoStr.slice(11, 13));
  if (hour === 0) return '12 AM';
  if (hour === 12) return '12 PM';
  return hour > 12 ? `${hour - 12} PM` : `${hour} AM`;
}

export function formatCityLocalNow(timezone) {
  try {
    const now = new Date();
    const datePart = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'long',
      month: 'short',
      day: 'numeric'
    }).format(now);
    const timePart = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    }).format(now);
    return { datePart, timePart };
  } catch {
    return { datePart: 'Local Time', timePart: new Date().toLocaleTimeString() };
  }
}

export function escapeHTML(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getDayLabel(dateStr, idx) {
  if (idx === 0) return 'Today';
  if (idx === 1) return 'Tomorrow';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
}

function getShortDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

/**
 * Render quick shortcuts row (Favorites, Recent Searches, Popular)
 */
export function renderQuickShortcuts(currentCity) {
  const container = document.getElementById('quickCitiesRow');
  if (!container) return;

  const currentId = currentCity ? cityId(currentCity) : '';
  const favs = Storage.getFavorites();
  const history = Storage.getHistory().filter((h) => !favs.some((f) => cityId(f) === cityId(h)));
  const popular = POPULAR_CITIES.filter(
    (p) => !favs.some((f) => cityId(f) === cityId(p)) && !history.some((h) => cityId(h) === cityId(p))
  );

  const chunks = [];

  if (favs.length > 0) {
    chunks.push(`<span class="shortcut-label">Saved</span>`);
    favs.forEach((city) => {
      const id = cityId(city);
      chunks.push(`
        <button type="button" class="shortcut-chip ${id === currentId ? 'is-active' : ''}" data-city-json='${escapeHTML(JSON.stringify(city))}'>
          <span class="star-dot" aria-hidden="true">★</span>
          <span>${escapeHTML(city.name)}</span>
          <span class="chip-remove" data-remove-fav='${escapeHTML(JSON.stringify(city))}' title="Remove favorite" role="button" aria-label="Remove ${escapeHTML(city.name)} from favorites">×</span>
        </button>
      `);
    });
    chunks.push(`<span class="shortcut-divider" aria-hidden="true"></span>`);
  }

  if (history.length > 0) {
    chunks.push(`<span class="shortcut-label">Recent</span>`);
    history.slice(0, 4).forEach((city) => {
      const id = cityId(city);
      chunks.push(`
        <button type="button" class="shortcut-chip ${id === currentId ? 'is-active' : ''}" data-city-json='${escapeHTML(JSON.stringify(city))}'>
          <span>${escapeHTML(city.name)}</span>
        </button>
      `);
    });
    chunks.push(`<span class="shortcut-divider" aria-hidden="true"></span>`);
  }

  chunks.push(`<span class="shortcut-label">Popular</span>`);
  popular.forEach((city) => {
    const id = cityId(city);
    chunks.push(`
      <button type="button" class="shortcut-chip ${id === currentId ? 'is-active' : ''}" data-city-json='${escapeHTML(JSON.stringify(city))}'>
        <span>${escapeHTML(city.name)}</span>
      </button>
    `);
  });

  container.innerHTML = chunks.join('');
}

/**
 * Render Hero Weather Card
 */
export function renderHero(data, unit) {
  const heroEl = document.getElementById('heroCard');
  if (!heroEl) return;

  const { city, current, daily } = data;
  const today = daily[0];
  const meta = getWeatherMeta(current.weatherCode, current.isDay);
  const { datePart, timePart } = formatCityLocalNow(city.timezone);
  const isFav = Storage.isFavorite(city);
  const wind = formatWind(current.windSpeedKmh, unit);
  const rainChance = Math.round(today?.precipProbMax ?? current.precipProb ?? 0);

  const regionLine = [city.admin1, city.country].filter(Boolean).join(', ');

  heroEl.innerHTML = `
    <div class="hero-top">
      <div>
        <div class="location-heading">
          <h1 class="city-name">${escapeHTML(city.name)}</h1>
          ${regionLine ? `<span class="country-badge">${escapeHTML(regionLine)}</span>` : ''}
        </div>
        <p class="local-datetime">
          <span>${escapeHTML(datePart)}</span>
          <span aria-hidden="true">•</span>
          <span id="liveCityClock">${escapeHTML(timePart)}</span>
          <span aria-hidden="true">•</span>
          <span>${meta.isDay ? 'Daytime' : 'Nighttime'}</span>
        </p>
      </div>
      <div class="hero-actions">
        <button type="button" id="heroFavBtn" class="fav-btn ${isFav ? 'is-fav' : ''}" title="${isFav ? 'Remove from favorites' : 'Save to favorites'}" aria-label="${isFav ? 'Remove from favorites' : 'Save to favorites'}">
          <svg viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.9">
            <path d="m12 3 2.75 5.6 6.18.9-4.46 4.35 1.05 6.15L12 17.1 6.48 20l1.05-6.15-4.46-4.35 6.18-.9L12 3Z" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>
    </div>

    <div class="hero-main">
      <div class="temp-display-wrap">
        ${getWeatherIconSVG(meta.icon, meta.isDay, 'hero-weather-icon')}
        <div class="hero-temp">${formatTemp(current.temperatureC, unit)}</div>
      </div>
      <div class="hero-temp-meta">
        <div class="hero-condition">${escapeHTML(meta.label)}</div>
        <div class="hero-hilo">
          <span>Feels like <strong>${formatTemp(current.feelsLikeC, unit)}</strong></span>
          <span>H: <strong>${formatTemp(today?.tempMaxC, unit)}</strong></span>
          <span>L: <strong>${formatTemp(today?.tempMinC, unit)}</strong></span>
        </div>
      </div>
    </div>

    <div class="hero-bottom-stats">
      <div class="hero-stat-pill">
        <span class="hero-stat-label">Rain Chance</span>
        <span class="hero-stat-value">${rainChance}%</span>
      </div>
      <div class="hero-stat-pill">
        <span class="hero-stat-label">Humidity</span>
        <span class="hero-stat-value">${Math.round(current.humidity)}%</span>
      </div>
      <div class="hero-stat-pill">
        <span class="hero-stat-label">Wind</span>
        <span class="hero-stat-value">${wind.val} ${wind.unit}</span>
      </div>
      <div class="hero-stat-pill">
        <span class="hero-stat-label">Air Quality</span>
        <span class="hero-stat-value">${data.airQuality?.usAqi != null ? `AQI ${Math.round(data.airQuality.usAqi)}` : 'N/A'}</span>
      </div>
    </div>
  `;
}

/**
 * Render Sunrise & Sunset Solar Arc Card
 */
export function renderSunCard(data) {
  const el = document.getElementById('sunCard');
  if (!el) return;

  const today = data.daily[0];
  if (!today) return;

  const sunriseStr = today.sunrise; // YYYY-MM-DDTHH:MM
  const sunsetStr = today.sunset;
  const nowStr = data.current.time;

  const toMinutes = (iso) => {
    const [h, m] = iso.split('T')[1].split(':').map(Number);
    return h * 60 + m;
  };

  const riseMin = toMinutes(sunriseStr);
  const setMin = toMinutes(sunsetStr);
  const nowMin = toMinutes(nowStr);
  const totalDayMin = Math.max(setMin - riseMin, 1);

  const rawProgress = (nowMin - riseMin) / totalDayMin;
  const progress = Math.min(Math.max(rawProgress, 0), 1);
  const isSunUp = nowMin >= riseMin && nowMin <= setMin;

  // Semicircle path from (20,112) to (240,112), center (130,112), radius 110
  const angle = Math.PI * (1 - progress);
  const sunX = 130 + 110 * Math.cos(angle);
  const sunY = 112 - 110 * Math.sin(angle);

  const durH = Math.floor(totalDayMin / 60);
  const durM = totalDayMin % 60;

  let remainingText = 'Nighttime';
  if (isSunUp) {
    const rem = Math.max(setMin - nowMin, 0);
    remainingText = `${Math.floor(rem / 60)}h ${rem % 60}m left`;
  } else if (nowMin < riseMin) {
    const rem = riseMin - nowMin;
    remainingText = `Rise in ${Math.floor(rem / 60)}h ${rem % 60}m`;
  }

  const arcLen = Math.PI * 110;
  const dashOffset = arcLen * (1 - progress);

  el.innerHTML = `
    <div class="sun-card-head">
      <h2 class="sun-card-title">Solar Schedule</h2>
      <span class="sun-status-pill">${isSunUp ? '☀ Daylight' : '☾ Night'}</span>
    </div>

    <div class="sun-arc-wrap">
      <svg class="sun-arc-svg" viewBox="0 0 260 132" aria-label="Sun position arc">
        <defs>
          <linearGradient id="solarArcGrad" x1="20" y1="112" x2="240" y2="112" gradientUnits="userSpaceOnUse">
            <stop stop-color="#f59e0b"/>
            <stop offset="0.5" stop-color="#fde047"/>
            <stop offset="1" stop-color="#fb7185"/>
          </linearGradient>
        </defs>
        <line x1="12" y1="112" x2="248" y2="112" stroke="rgba(255,255,255,0.22)" stroke-width="1.5" stroke-dasharray="4 4"/>
        <path d="M 20 112 A 110 110 0 0 1 240 112" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="4" stroke-linecap="round"/>
        <path d="M 20 112 A 110 110 0 0 1 240 112" fill="none" stroke="url(#solarArcGrad)" stroke-width="4.5" stroke-linecap="round"
          stroke-dasharray="${arcLen.toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}"/>
        ${
          isSunUp
            ? `<circle cx="${sunX.toFixed(1)}" cy="${sunY.toFixed(1)}" r="12" fill="rgba(253,224,71,0.28)"/>
               <circle cx="${sunX.toFixed(1)}" cy="${sunY.toFixed(1)}" r="6.5" fill="#fef08a" stroke="#f59e0b" stroke-width="2"/>`
            : `<circle cx="${nowMin < riseMin ? 20 : 240}" cy="112" r="5" fill="#a5b4fc" opacity="0.85"/>`
        }
      </svg>
    </div>

    <div class="sun-times-row">
      <div class="sun-time-box">
        <div class="sun-time-label">↑ Sunrise</div>
        <div class="sun-time-val">${formatClockTime(sunriseStr)}</div>
      </div>
      <div class="sun-time-box">
        <div class="sun-time-label">↓ Sunset</div>
        <div class="sun-time-val">${formatClockTime(sunsetStr)}</div>
      </div>
    </div>

    <div class="sun-footer-meta">
      <span>Daylight: <strong>${durH}h ${durM}m</strong></span>
      <span>${escapeHTML(remainingText)}</span>
    </div>
  `;
}

/**
 * Render 8 Core Atmospheric Detail Cards
 */
export function renderMetricsGrid(data, unit) {
  const grid = document.getElementById('metricsGrid');
  if (!grid) return;

  const { current, daily, airQuality } = data;
  const today = daily[0];
  const wind = formatWind(current.windSpeedKmh, unit);
  const gust = formatWind(current.windGustsKmh, unit);
  const windDir = getCompassDirection(current.windDirection);
  const vis = formatVisibility(current.visibilityKm, unit);
  const uv = current.uvIndex ?? 0;
  const uvMeta = getUVMeta(uv);
  const uvPct = Math.min((uv / 12) * 100, 100);

  const aqi = airQuality?.usAqi ?? null;
  const aqiMeta = getAQIMeta(aqi);
  const aqiPct = aqi != null ? Math.min((aqi / 220) * 100, 100) : 0;

  const pressureVal = unit === 'F'
    ? (current.pressureHpa * 0.02953).toFixed(2)
    : Math.round(current.pressureHpa);
  const pressureUnit = unit === 'F' ? 'inHg' : 'hPa';
  const pressurePct = Math.min(Math.max(((current.pressureHpa - 960) / 80) * 100, 5), 100);
  const pressureLabel = current.pressureHpa >= 1020 ? 'High' : current.pressureHpa <= 1000 ? 'Low' : 'Normal';

  const humidityLabel = current.humidity < 30 ? 'Dry' : current.humidity <= 60 ? 'Comfortable' : 'Humid';
  const humidityTone = current.humidity <= 60 && current.humidity >= 30 ? 'is-good' : 'is-mod';

  const visLabel = current.visibilityKm >= 10 ? 'Clear' : current.visibilityKm >= 5 ? 'Moderate' : 'Hazy';
  const visTone = current.visibilityKm >= 10 ? 'is-good' : current.visibilityKm >= 5 ? 'is-mod' : 'is-poor';
  const visPct = Math.min((current.visibilityKm / 24) * 100, 100);

  const rainProb = Math.round(today?.precipProbMax ?? current.precipProb ?? 0);
  const dewStr = current.dewPointC != null ? formatTemp(current.dewPointC, unit) : '—';

  grid.innerHTML = `
    <!-- 1. Humidity -->
    <article class="metric-card glass-panel">
      <div class="metric-head">
        <div class="metric-label-wrap">
          <span class="metric-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2.8s6.5 6.8 6.5 11.4a6.5 6.5 0 1 1-13 0C5.5 9.6 12 2.8 12 2.8Z"/></svg>
          </span>
          <span class="metric-label">Humidity</span>
        </div>
        <span class="metric-badge ${humidityTone}">${humidityLabel}</span>
      </div>
      <div class="metric-value">${Math.round(current.humidity)}<span class="metric-unit">%</span></div>
      <div>
        <div class="meter-track"><div class="meter-fill" style="width:${Math.min(current.humidity, 100)}%"></div></div>
        <div class="metric-note" style="margin-top:8px;">Dew point around <strong>${dewStr}</strong></div>
      </div>
    </article>

    <!-- 2. Wind Speed & Direction -->
    <article class="metric-card glass-panel">
      <div class="metric-head">
        <div class="metric-label-wrap">
          <span class="metric-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 8h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 18h8" stroke-linecap="round"/></svg>
          </span>
          <span class="metric-label">Wind</span>
        </div>
        <span class="metric-badge">${windDir}</span>
      </div>
      <div class="metric-value-row">
        <div class="metric-value">${wind.val}<span class="metric-unit">${wind.unit}</span></div>
        <div class="wind-compass" title="Wind direction: ${Math.round(current.windDirection)}° (${windDir})">
          <svg class="wind-arrow" viewBox="0 0 24 24" fill="currentColor" style="transform: rotate(${Math.round(current.windDirection)}deg)">
            <path d="M12 2 6.5 19l5.5-3.2L17.5 19 12 2Z"/>
          </svg>
        </div>
      </div>
      <div class="metric-note">Direction ${Math.round(current.windDirection)}° · Gusts up to <strong>${gust.val} ${gust.unit}</strong></div>
    </article>

    <!-- 3. Visibility -->
    <article class="metric-card glass-panel">
      <div class="metric-head">
        <div class="metric-label-wrap">
          <span class="metric-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>
          </span>
          <span class="metric-label">Visibility</span>
        </div>
        <span class="metric-badge ${visTone}">${visLabel}</span>
      </div>
      <div class="metric-value">${vis.val}<span class="metric-unit">${vis.unit}</span></div>
      <div>
        <div class="meter-track"><div class="meter-fill" style="width:${visPct}%"></div></div>
        <div class="metric-note" style="margin-top:8px;">${current.visibilityKm >= 10 ? 'Crisp, unrestricted horizon view.' : 'Reduced sightline due to mist or haze.'}</div>
      </div>
    </article>

    <!-- 4. Atmospheric Pressure -->
    <article class="metric-card glass-panel">
      <div class="metric-head">
        <div class="metric-label-wrap">
          <span class="metric-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 12l4-4M12 7v1" stroke-linecap="round"/></svg>
          </span>
          <span class="metric-label">Pressure</span>
        </div>
        <span class="metric-badge">${pressureLabel}</span>
      </div>
      <div class="metric-value">${pressureVal}<span class="metric-unit">${pressureUnit}</span></div>
      <div>
        <div class="meter-track"><div class="meter-fill" style="width:${pressurePct}%"></div></div>
        <div class="metric-note" style="margin-top:8px;">Surface level atmospheric reading.</div>
      </div>
    </article>

    <!-- 5. UV Index -->
    <article class="metric-card glass-panel">
      <div class="metric-head">
        <div class="metric-label-wrap">
          <span class="metric-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" stroke-linecap="round"/></svg>
          </span>
          <span class="metric-label">UV Index</span>
        </div>
        <span class="metric-badge ${uvMeta.tone}">${uvMeta.label}</span>
      </div>
      <div class="metric-value">${uv.toFixed(1)}</div>
      <div>
        <div class="meter-track">
          <div class="meter-fill uv-scale"></div>
          <span class="meter-marker" style="left:${uvPct}%"></span>
        </div>
        <div class="metric-note" style="margin-top:8px;">${escapeHTML(uvMeta.advice)}</div>
      </div>
    </article>

    <!-- 6. Air Quality Index -->
    <article class="metric-card glass-panel">
      <div class="metric-head">
        <div class="metric-label-wrap">
          <span class="metric-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>
          </span>
          <span class="metric-label">Air Quality</span>
        </div>
        <span class="metric-badge ${aqiMeta.tone}">${aqiMeta.label}</span>
      </div>
      <div class="metric-value">${aqi != null ? Math.round(aqi) : '—'}<span class="metric-unit">${aqi != null ? 'US AQI' : ''}</span></div>
      <div>
        <div class="meter-track">
          <div class="meter-fill aqi-scale"></div>
          ${aqi != null ? `<span class="meter-marker" style="left:${aqiPct}%"></span>` : ''}
        </div>
        ${
          airQuality
            ? `<div class="aqi-pollutants" style="margin-top:8px;">
                 ${airQuality.pm25 != null ? `<span class="pollutant-pill">PM2.5: ${airQuality.pm25.toFixed(1)}</span>` : ''}
                 ${airQuality.pm10 != null ? `<span class="pollutant-pill">PM10: ${airQuality.pm10.toFixed(0)}</span>` : ''}
                 ${airQuality.ozone != null ? `<span class="pollutant-pill">O₃: ${airQuality.ozone.toFixed(0)}</span>` : ''}
               </div>`
            : `<div class="metric-note" style="margin-top:8px;">${escapeHTML(aqiMeta.advice)}</div>`
        }
      </div>
    </article>

    <!-- 7. Cloud Coverage -->
    <article class="metric-card glass-panel">
      <div class="metric-head">
        <div class="metric-label-wrap">
          <span class="metric-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6.5 19h11a4.5 4.5 0 0 0 .6-8.96A6 6 0 0 0 6.8 11.2 4 4 0 0 0 6.5 19Z"/></svg>
          </span>
          <span class="metric-label">Cloud Cover</span>
        </div>
        <span class="metric-badge">${current.cloudCover < 25 ? 'Clear' : current.cloudCover < 70 ? 'Partial' : 'Dense'}</span>
      </div>
      <div class="metric-value">${Math.round(current.cloudCover)}<span class="metric-unit">%</span></div>
      <div>
        <div class="meter-track"><div class="meter-fill" style="width:${Math.min(current.cloudCover, 100)}%"></div></div>
        <div class="metric-note" style="margin-top:8px;">Sky coverage overhead right now.</div>
      </div>
    </article>

    <!-- 8. Precipitation Chance -->
    <article class="metric-card glass-panel">
      <div class="metric-head">
        <div class="metric-label-wrap">
          <span class="metric-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a7 7 0 0 0-7 7h14a7 7 0 0 0-7-7Z"/><path d="M12 10v9a2 2 0 0 1-4 0" stroke-linecap="round"/></svg>
          </span>
          <span class="metric-label">Precipitation</span>
        </div>
        <span class="metric-badge">${rainProb >= 60 ? 'Likely' : rainProb >= 25 ? 'Possible' : 'Low'}</span>
      </div>
      <div class="metric-value">${rainProb}<span class="metric-unit">%</span></div>
      <div>
        <div class="meter-track"><div class="meter-fill" style="width:${Math.min(rainProb, 100)}%; background: linear-gradient(90deg, #38bdf8, #2563eb);"></div></div>
        <div class="metric-note" style="margin-top:8px;">Current: <strong>${Number(current.precipitationMm).toFixed(1)} mm</strong> · Today: <strong>${Number(today?.precipSumMm ?? 0).toFixed(1)} mm</strong></div>
      </div>
    </article>
  `;

  const updatedChip = document.getElementById('lastUpdatedChip');
  if (updatedChip && data.fetchedAt) {
    updatedChip.textContent = `Updated ${data.fetchedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }
}

/**
 * Render Horizontal Hourly Forecast Pills
 */
export function renderHourlyStrip(hourly, unit) {
  const el = document.getElementById('hourlyStrip');
  if (!el) return;

  el.innerHTML = hourly
    .slice(0, 24)
    .map((h, i) => {
      const meta = getWeatherMeta(h.weatherCode, h.isDay);
      return `
        <div class="hour-pill ${i === 0 ? 'is-now' : ''}" role="listitem" title="${escapeHTML(meta.label)} · Wind ${Math.round(h.windSpeedKmh)} km/h">
          <span class="hour-time">${formatHourShort(h.time, i === 0)}</span>
          ${getWeatherIconSVG(meta.icon, meta.isDay, 'hour-icon')}
          <span class="hour-temp">${formatTemp(h.temperatureC, unit)}</span>
          <span class="hour-rain">💧 ${Math.round(h.precipProb ?? 0)}%</span>
        </div>
      `;
    })
    .join('');
}

/**
 * Render 5-Day Clickable Forecast List with Scaled Min/Max Bars
 */
export function renderDailyList(daily, unit) {
  const el = document.getElementById('dailyList');
  if (!el) return;

  const globalMin = Math.min(...daily.map((d) => d.tempMinC));
  const globalMax = Math.max(...daily.map((d) => d.tempMaxC));
  const span = Math.max(globalMax - globalMin, 1);

  el.innerHTML = daily
    .map((d, i) => {
      const meta = getWeatherMeta(d.weatherCode, true);
      const leftPct = ((d.tempMinC - globalMin) / span) * 100;
      const widthPct = Math.max(((d.tempMaxC - d.tempMinC) / span) * 100, 12);

      return `
        <button type="button" class="day-row" data-day-index="${i}" aria-label="View detailed forecast for ${getDayLabel(d.date, i)}">
          <div>
            <span class="day-name">${getDayLabel(d.date, i)}</span>
            <span class="day-date">${getShortDate(d.date)}</span>
          </div>
          ${getWeatherIconSVG(meta.icon, true, 'day-icon')}
          <span class="day-condition">${escapeHTML(meta.label)}</span>
          <span class="day-rain">💧 ${Math.round(d.precipProbMax)}%</span>
          <div class="day-temp-range">
            <span class="day-min">${formatTemp(d.tempMinC, unit)}</span>
            <div class="range-track">
              <div class="range-bar" style="left:${leftPct.toFixed(1)}%; width:${widthPct.toFixed(1)}%;"></div>
            </div>
            <span class="day-max">${formatTemp(d.tempMaxC, unit)}</span>
          </div>
          <svg class="day-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="m9 6 6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      `;
    })
    .join('');
}

/**
 * Render Smart Activity Suggestions
 */
export function renderActivities(data) {
  const el = document.getElementById('activitiesList');
  if (!el) return;

  const items = buildActivitySuggestions(data);
  el.innerHTML = items
    .map(
      (item) => `
      <article class="activity-card">
        <div class="activity-icon" aria-hidden="true">${item.icon}</div>
        <div class="activity-body">
          <div class="activity-top">
            <h3 class="activity-title">${escapeHTML(item.title)}</h3>
            <span class="activity-rating ${item.ratingClass}">${escapeHTML(item.rating)}</span>
          </div>
          <p class="activity-desc">${escapeHTML(item.desc)}</p>
        </div>
      </article>
    `
    )
    .join('');
}

/**
 * Populate Day Detail Modal when clicking any 5-day forecast row
 */
export function renderDayModal(day, index, cityName, unit) {
  const titleEl = document.getElementById('dayModalTitle');
  const subtitleEl = document.getElementById('dayModalSubtitle');
  const bodyEl = document.getElementById('dayModalBody');
  if (!titleEl || !subtitleEl || !bodyEl) return;

  const meta = getWeatherMeta(day.weatherCode, true);
  const maxWind = formatWind(day.windMaxKmh, unit);
  const uvMeta = getUVMeta(day.uvMax);

  subtitleEl.textContent = `${cityName} · Detailed Forecast`;
  titleEl.textContent = `${getDayLabel(day.date, index)} — ${getShortDate(day.date)}`;

  const sampleHours = day.hourly.filter((_, idx) => idx % 3 === 0);

  bodyEl.innerHTML = `
    <div class="day-modal-hero">
      <div class="day-modal-hero-left">
        ${getWeatherIconSVG(meta.icon, true)}
        <div>
          <div style="font-size:1.1rem;font-weight:700;">${escapeHTML(meta.label)}</div>
          <div style="font-size:0.84rem;color:var(--text-muted);">Feels like ${formatTemp(day.feelsMaxC, unit)} / ${formatTemp(day.feelsMinC, unit)}</div>
        </div>
      </div>
      <div class="day-modal-temps">${formatTemp(day.tempMaxC, unit)} <span>/ ${formatTemp(day.tempMinC, unit)}</span></div>
    </div>

    <div class="day-detail-grid">
      <div class="day-detail-stat">
        <span>Rain Probability</span>
        <strong>${Math.round(day.precipProbMax)}%</strong>
      </div>
      <div class="day-detail-stat">
        <span>Total Rainfall</span>
        <strong>${Number(day.precipSumMm).toFixed(1)} mm</strong>
      </div>
      <div class="day-detail-stat">
        <span>UV Peak</span>
        <strong>${day.uvMax.toFixed(1)} (${uvMeta.label})</strong>
      </div>
      <div class="day-detail-stat">
        <span>Max Wind</span>
        <strong>${maxWind.val} ${maxWind.unit} ${getCompassDirection(day.windDominantDir)}</strong>
      </div>
      <div class="day-detail-stat">
        <span>Sunrise</span>
        <strong>${formatClockTime(day.sunrise)}</strong>
      </div>
      <div class="day-detail-stat">
        <span>Sunset</span>
        <strong>${formatClockTime(day.sunset)}</strong>
      </div>
    </div>

    <div class="modal-hourly-title">3-Hour Breakdown</div>
    <div class="hourly-strip">
      ${sampleHours
        .map((h) => {
          const hm = getWeatherMeta(h.weatherCode, h.isDay);
          return `
            <div class="hour-pill">
              <span class="hour-time">${formatHourShort(h.time, false)}</span>
              ${getWeatherIconSVG(hm.icon, hm.isDay, 'hour-icon')}
              <span class="hour-temp">${formatTemp(h.temperatureC, unit)}</span>
              <span class="hour-rain">💧 ${Math.round(h.precipProb ?? 0)}%</span>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

/**
 * Render City Comparison Modal Grid & Highlights
 */
export function renderCompareGrid(entries, unit) {
  const highlightsEl = document.getElementById('compareHighlights');
  const gridEl = document.getElementById('compareGrid');
  const badgeEl = document.getElementById('compareCountBadge');

  if (badgeEl) {
    badgeEl.hidden = entries.length === 0;
    badgeEl.textContent = String(entries.length);
  }
  if (!gridEl || !highlightsEl) return;

  if (entries.length === 0) {
    highlightsEl.innerHTML = '';
    gridEl.innerHTML = `<div class="compare-empty">Add 2 or more cities above to compare real-time weather side by side.</div>`;
    return;
  }

  const valid = entries.filter((e) => e.data);
  if (valid.length >= 2) {
    const warmest = valid.reduce((a, b) => (a.data.current.temperatureC >= b.data.current.temperatureC ? a : b));
    const coolest = valid.reduce((a, b) => (a.data.current.temperatureC <= b.data.current.temperatureC ? a : b));
    const windiest = valid.reduce((a, b) => (a.data.current.windSpeedKmh >= b.data.current.windSpeedKmh ? a : b));
    const aqiValid = valid.filter((v) => v.data.airQuality?.usAqi != null);
    const cleanest = aqiValid.length
      ? aqiValid.reduce((a, b) => (a.data.airQuality.usAqi <= b.data.airQuality.usAqi ? a : b))
      : null;

    highlightsEl.innerHTML = `
      <span class="highlight-pill">🌡 Warmest: <strong>${escapeHTML(warmest.city.name)}</strong> (${formatTemp(warmest.data.current.temperatureC, unit)})</span>
      <span class="highlight-pill">❄ Coolest: <strong>${escapeHTML(coolest.city.name)}</strong> (${formatTemp(coolest.data.current.temperatureC, unit)})</span>
      <span class="highlight-pill">💨 Windiest: <strong>${escapeHTML(windiest.city.name)}</strong> (${formatWind(windiest.data.current.windSpeedKmh, unit).val} ${formatWind(windiest.data.current.windSpeedKmh, unit).unit})</span>
      ${cleanest ? `<span class="highlight-pill">🌿 Cleanest Air: <strong>${escapeHTML(cleanest.city.name)}</strong> (AQI ${Math.round(cleanest.data.airQuality.usAqi)})</span>` : ''}
    `;
  } else {
    highlightsEl.innerHTML = '';
  }

  gridEl.innerHTML = entries
    .map(({ city, data, error }, idx) => {
      if (error || !data) {
        return `
          <div class="compare-card">
            <div class="compare-card-head">
              <div>
                <h4 class="compare-city">${escapeHTML(city.name)}</h4>
                <span class="compare-country">${escapeHTML(city.country || '')}</span>
              </div>
              <button type="button" class="compare-remove" data-remove-compare="${idx}" aria-label="Remove ${escapeHTML(city.name)}">×</button>
            </div>
            <p style="font-size:0.84rem;color:#fca5a5;">${escapeHTML(error || 'Loading live data…')}</p>
          </div>
        `;
      }

      const meta = getWeatherMeta(data.current.weatherCode, data.current.isDay);
      const today = data.daily[0];
      const wind = formatWind(data.current.windSpeedKmh, unit);

      return `
        <div class="compare-card">
          <div class="compare-card-head">
            <div>
              <h4 class="compare-city">${escapeHTML(city.name)}</h4>
              <span class="compare-country">${escapeHTML(city.country || '')}</span>
            </div>
            <button type="button" class="compare-remove" data-remove-compare="${idx}" aria-label="Remove ${escapeHTML(city.name)}">×</button>
          </div>
          <div class="compare-temp-row">
            <span class="compare-temp">${formatTemp(data.current.temperatureC, unit)}</span>
            ${getWeatherIconSVG(meta.icon, meta.isDay)}
          </div>
          <div style="font-size:0.88rem;font-weight:600;color:var(--text-secondary);">${escapeHTML(meta.label)}</div>
          <div class="compare-rows">
            <div class="compare-row"><span>Feels like</span><strong>${formatTemp(data.current.feelsLikeC, unit)}</strong></div>
            <div class="compare-row"><span>High / Low</span><strong>${formatTemp(today?.tempMaxC, unit)} / ${formatTemp(today?.tempMinC, unit)}</strong></div>
            <div class="compare-row"><span>Humidity</span><strong>${Math.round(data.current.humidity)}%</strong></div>
            <div class="compare-row"><span>Wind</span><strong>${wind.val} ${wind.unit}</strong></div>
            <div class="compare-row"><span>Rain Chance</span><strong>${Math.round(today?.precipProbMax ?? 0)}%</strong></div>
            <div class="compare-row"><span>Air Quality</span><strong>${data.airQuality?.usAqi != null ? `AQI ${Math.round(data.airQuality.usAqi)}` : 'N/A'}</strong></div>
          </div>
        </div>
      `;
    })
    .join('');
}

/**
 * Show floating toast notification
 */
export function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast is-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('is-leaving');
    setTimeout(() => toast.remove(), 260);
  }, 3400);
}
