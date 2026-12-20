/**
 * SkyCast – WMO Weather Code Mapping, Premium SVG Icons & Smart Suggestions
 */

export const BACKGROUND_SCENES = {
  sunny: {
    image: 'assets/backgrounds/sunny.jpg',
    label: 'Sunny Sky'
  },
  cloudy: {
    image: 'assets/backgrounds/cloudy.jpg',
    label: 'Overcast Clouds'
  },
  rainy: {
    image: 'assets/backgrounds/rainy.jpg',
    label: 'Rainy Cityscape'
  },
  thunderstorm: {
    image: 'assets/backgrounds/thunderstorm.jpg',
    label: 'Thunderstorm'
  },
  snowy: {
    image: 'assets/backgrounds/snowy.jpg',
    label: 'Snowfall'
  },
  foggy: {
    image: 'assets/backgrounds/foggy.jpg',
    label: 'Misty Fog'
  },
  night: {
    image: 'assets/backgrounds/night.jpg',
    label: 'Moonlit Night'
  }
};

export const WMO_CODES = {
  0: { label: 'Clear Sky', scene: 'sunny', icon: 'clear' },
  1: { label: 'Mainly Clear', scene: 'sunny', icon: 'partly' },
  2: { label: 'Partly Cloudy', scene: 'cloudy', icon: 'partly' },
  3: { label: 'Overcast', scene: 'cloudy', icon: 'cloudy' },
  45: { label: 'Foggy', scene: 'foggy', icon: 'fog' },
  48: { label: 'Depositing Rime Fog', scene: 'foggy', icon: 'fog' },
  51: { label: 'Light Drizzle', scene: 'rainy', icon: 'drizzle' },
  53: { label: 'Moderate Drizzle', scene: 'rainy', icon: 'drizzle' },
  55: { label: 'Dense Drizzle', scene: 'rainy', icon: 'rain' },
  56: { label: 'Freezing Drizzle', scene: 'snowy', icon: 'sleet' },
  57: { label: 'Heavy Freezing Drizzle', scene: 'snowy', icon: 'sleet' },
  61: { label: 'Slight Rain', scene: 'rainy', icon: 'rain' },
  63: { label: 'Moderate Rain', scene: 'rainy', icon: 'rain' },
  65: { label: 'Heavy Rain', scene: 'rainy', icon: 'heavy-rain' },
  66: { label: 'Light Freezing Rain', scene: 'snowy', icon: 'sleet' },
  67: { label: 'Heavy Freezing Rain', scene: 'snowy', icon: 'sleet' },
  71: { label: 'Light Snowfall', scene: 'snowy', icon: 'snow' },
  73: { label: 'Moderate Snowfall', scene: 'snowy', icon: 'snow' },
  75: { label: 'Heavy Snowfall', scene: 'snowy', icon: 'heavy-snow' },
  77: { label: 'Snow Grains', scene: 'snowy', icon: 'snow' },
  80: { label: 'Rain Showers', scene: 'rainy', icon: 'rain' },
  81: { label: 'Moderate Showers', scene: 'rainy', icon: 'rain' },
  82: { label: 'Violent Rain Showers', scene: 'thunderstorm', icon: 'heavy-rain' },
  85: { label: 'Light Snow Showers', scene: 'snowy', icon: 'snow' },
  86: { label: 'Heavy Snow Showers', scene: 'snowy', icon: 'heavy-snow' },
  95: { label: 'Thunderstorm', scene: 'thunderstorm', icon: 'storm' },
  96: { label: 'Thunderstorm with Hail', scene: 'thunderstorm', icon: 'storm' },
  99: { label: 'Severe Thunderstorm', scene: 'thunderstorm', icon: 'storm' }
};

export function getWeatherMeta(code, isDay = true) {
  const entry = WMO_CODES[code] || { label: 'Variable Conditions', scene: 'cloudy', icon: 'cloudy' };
  let scene = entry.scene;

  // At night, clear/partly cloudy uses the moonlit night scene;
  // rainy/stormy/snowy/foggy keep their dramatic photography with night tint.
  if (!isDay && (scene === 'sunny' || (scene === 'cloudy' && code <= 2))) {
    scene = 'night';
  }

  return {
    code,
    label: entry.label,
    scene,
    baseScene: entry.scene,
    icon: entry.icon,
    isDay: Boolean(isDay)
  };
}

let svgUidCounter = 0;

/**
 * Generates crisp multi-tone SVG weather icons (day & night aware)
 */
export function getWeatherIconSVG(iconKey, isDay = true, className = '') {
  const uid = ++svgUidCounter;
  const sunId = `scSun${uid}`;
  const moonId = `scMoon${uid}`;
  const cloudId = `scCloud${uid}`;
  const darkCloudId = `scDarkCloud${uid}`;
  const cls = className ? ` class="${className}"` : '';

  const sunOrb = `
    <circle cx="32" cy="32" r="12" fill="url(#${sunId})"/>
    <g stroke="#fcd34d" stroke-width="3" stroke-linecap="round">
      <line x1="32" y1="9" x2="32" y2="14"/>
      <line x1="32" y1="50" x2="32" y2="55"/>
      <line x1="9" y1="32" x2="14" y2="32"/>
      <line x1="50" y1="32" x2="55" y2="32"/>
      <line x1="15.7" y1="15.7" x2="19.3" y2="19.3"/>
      <line x1="44.7" y1="44.7" x2="48.3" y2="48.3"/>
      <line x1="48.3" y1="15.7" x2="44.7" y2="19.3"/>
      <line x1="19.3" y1="44.7" x2="15.7" y2="48.3"/>
    </g>`;

  const moonOrb = `
    <path d="M39 14a16 16 0 1 0 11 26.5A14.5 14.5 0 0 1 39 14Z" fill="url(#${moonId})"/>
    <circle cx="19" cy="18" r="1.8" fill="#e0e7ff"/>
    <circle cx="48" cy="15" r="1.4" fill="#c7d2fe"/>
    <circle cx="14" cy="31" r="1.2" fill="#e0e7ff"/>`;

  const cloudShape = (fill = `url(#${cloudId})`) =>
    `<path d="M18 46h27a10.5 10.5 0 0 0 1.4-20.9A14 14 0 0 0 19.6 28a9 9 0 0 0-1.6 18Z" fill="${fill}"/>`;

  const defs = `
    <defs>
      <linearGradient id="${sunId}" x1="20" y1="18" x2="44" y2="46" gradientUnits="userSpaceOnUse">
        <stop stop-color="#fef08a"/><stop offset="1" stop-color="#f59e0b"/>
      </linearGradient>
      <linearGradient id="${moonId}" x1="18" y1="12" x2="48" y2="46" gradientUnits="userSpaceOnUse">
        <stop stop-color="#f1f5f9"/><stop offset="1" stop-color="#a5b4fc"/>
      </linearGradient>
      <linearGradient id="${cloudId}" x1="12" y1="18" x2="52" y2="48" gradientUnits="userSpaceOnUse">
        <stop stop-color="#ffffff"/><stop offset="1" stop-color="#cbd5e1"/>
      </linearGradient>
      <linearGradient id="${darkCloudId}" x1="12" y1="18" x2="52" y2="48" gradientUnits="userSpaceOnUse">
        <stop stop-color="#cbd5e1"/><stop offset="1" stop-color="#475569"/>
      </linearGradient>
    </defs>`;

  let inner = '';
  switch (iconKey) {
    case 'clear':
      inner = isDay ? sunOrb : moonOrb;
      break;
    case 'partly':
      inner = isDay
        ? `<g transform="translate(9,-9) scale(0.76)">${sunOrb}</g>${cloudShape()}`
        : `<g transform="translate(9,-8) scale(0.76)">${moonOrb}</g>${cloudShape()}`;
      break;
    case 'cloudy':
      inner = `<g transform="translate(6,-8) scale(0.78)" opacity="0.72">${cloudShape(`url(#${darkCloudId})`)}</g>${cloudShape()}`;
      break;
    case 'fog':
      inner = `
        <g transform="translate(0,-5)">${cloudShape(`url(#${cloudId})`)}</g>
        <g stroke="#cbd5e1" stroke-width="3" stroke-linecap="round" opacity="0.9">
          <line x1="12" y1="45" x2="50" y2="45"/>
          <line x1="17" y1="52" x2="47" y2="52"/>
        </g>`;
      break;
    case 'drizzle':
      inner = `
        <g transform="translate(0,-6)">${cloudShape()}</g>
        <g stroke="#7dd3fc" stroke-width="2.8" stroke-linecap="round">
          <line x1="22" y1="44" x2="20" y2="50"/>
          <line x1="33" y1="44" x2="31" y2="50"/>
          <line x1="44" y1="44" x2="42" y2="50"/>
        </g>`;
      break;
    case 'rain':
    case 'heavy-rain':
      inner = `
        <g transform="translate(0,-7)">${cloudShape(iconKey === 'heavy-rain' ? `url(#${darkCloudId})` : `url(#${cloudId})`)}</g>
        <g stroke="#38bdf8" stroke-width="3" stroke-linecap="round">
          <line x1="20" y1="43" x2="16" y2="53"/>
          <line x1="31" y1="43" x2="27" y2="55"/>
          <line x1="42" y1="43" x2="38" y2="53"/>
          ${iconKey === 'heavy-rain' ? '<line x1="49" y1="43" x2="46" y2="51"/>' : ''}
        </g>`;
      break;
    case 'sleet':
    case 'snow':
    case 'heavy-snow':
      inner = `
        <g transform="translate(0,-7)">${cloudShape()}</g>
        <g fill="#e0f2fe">
          <circle cx="21" cy="47" r="3"/>
          <circle cx="32" cy="52" r="3"/>
          <circle cx="43" cy="47" r="3"/>
          ${iconKey === 'sleet' ? '<line x1="26" y1="43" x2="24" y2="50" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round"/>' : ''}
        </g>`;
      break;
    case 'storm':
      inner = `
        <g transform="translate(0,-8)">${cloudShape(`url(#${darkCloudId})`)}</g>
        <path d="M34 36 24 49h8l-3 11 13-15h-8l4-9Z" fill="#fde047" stroke="#f59e0b" stroke-width="1"/>`;
      break;
    default:
      inner = cloudShape();
  }

  return `<svg${cls} viewBox="0 0 64 64" fill="none" aria-hidden="true">${defs}${inner}</svg>`;
}

export function getCompassDirection(deg) {
  if (deg === null || deg === undefined || Number.isNaN(deg)) return '—';
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];
}

export function getUVMeta(uv) {
  const val = Number(uv ?? 0);
  if (val < 3) return { label: 'Low', tone: 'is-good', advice: 'Minimal sun protection needed.' };
  if (val < 6) return { label: 'Moderate', tone: 'is-mod', advice: 'Wear sunglasses & SPF 30+ outdoors.' };
  if (val < 8) return { label: 'High', tone: 'is-poor', advice: 'Seek shade during midday hours.' };
  if (val < 11) return { label: 'Very High', tone: 'is-bad', advice: 'Extra protection essential; avoid peak sun.' };
  return { label: 'Extreme', tone: 'is-bad', advice: 'Stay out of direct sun if possible.' };
}

export function getAQIMeta(aqi) {
  if (aqi === null || aqi === undefined || Number.isNaN(aqi)) {
    return { label: 'Unavailable', tone: '', advice: 'Air quality reading not reported.' };
  }
  if (aqi <= 50) return { label: 'Good', tone: 'is-good', advice: 'Clean, fresh air — ideal for outdoor activity.' };
  if (aqi <= 100) return { label: 'Moderate', tone: 'is-mod', advice: 'Acceptable air quality for most people.' };
  if (aqi <= 150) return { label: 'Sensitive', tone: 'is-poor', advice: 'Sensitive groups should limit long exertion.' };
  if (aqi <= 200) return { label: 'Unhealthy', tone: 'is-bad', advice: 'Reduce prolonged outdoor workouts.' };
  return { label: 'Very Poor', tone: 'is-bad', advice: 'Stay indoors and keep windows closed.' };
}

/**
 * Generates contextual activity suggestions strictly from real live weather data
 */
export function buildActivitySuggestions(data) {
  const { current, daily, airQuality } = data;
  const meta = getWeatherMeta(current.weatherCode, current.isDay);
  const temp = current.temperatureC;
  const wind = current.windSpeedKmh;
  const uv = current.uvIndex ?? 0;
  const rainProb = daily[0]?.precipProbMax ?? current.precipProb ?? 0;
  const aqi = airQuality?.usAqi ?? null;

  const suggestions = [];

  // 1. Primary Outdoor / Indoor recommendation
  if (meta.scene === 'thunderstorm') {
    suggestions.push({
      icon: '🏠',
      title: 'Stay Indoors & Unplug Sensitive Gear',
      rating: 'Safety First',
      ratingClass: 'is-indoor',
      desc: `Active thunderstorm conditions detected with winds around ${Math.round(wind)} km/h. Avoid open fields and tall trees.`
    });
  } else if (meta.scene === 'rainy' || rainProb >= 60) {
    suggestions.push({
      icon: '☂️',
      title: 'Carry Waterproof Layers',
      rating: 'Rain Prep',
      ratingClass: 'is-caution',
      desc: `${rainProb}% precipitation chance today. A great day for museums, cafes, or cozy indoor reading.`
    });
  } else if (meta.scene === 'snowy') {
    suggestions.push({
      icon: '🧥',
      title: 'Dress in Insulated Layers',
      rating: 'Winter Mode',
      ratingClass: 'is-caution',
      desc: `Current temperature is ${Math.round(temp)}°C with wintry conditions. Wear waterproof boots with good grip.`
    });
  } else if (!current.isDay && meta.scene === 'night') {
    suggestions.push({
      icon: '🌌',
      title: 'Evening Walk & Stargazing',
      rating: 'Clear Night',
      ratingClass: '',
      desc: `Calm night sky with ${current.cloudCover}% cloud cover. Clear skies make it ideal for late-evening stargazing.`
    });
  } else if (temp >= 15 && temp <= 27 && wind < 28) {
    suggestions.push({
      icon: '🏃',
      title: 'Great for Running & Cycling',
      rating: 'Ideal Outside',
      ratingClass: '',
      desc: `Comfortable ${Math.round(temp)}°C with light winds (${Math.round(wind)} km/h). Perfect window for outdoor fitness.`
    });
  } else if (temp > 30) {
    suggestions.push({
      icon: '💧',
      title: 'Hydrate & Pace Outdoor Activity',
      rating: 'Heat Care',
      ratingClass: 'is-caution',
      desc: `Warm conditions at ${Math.round(temp)}°C. Schedule intense workouts for early morning or after sunset.`
    });
  } else {
    suggestions.push({
      icon: '🚶',
      title: 'Brisk Walk or Scenic Outing',
      rating: 'Good Window',
      ratingClass: '',
      desc: `${meta.label} with mild atmospheric flow. A light jacket keeps things comfortable.`
    });
  }

  // 2. UV & Sun Advice
  if (current.isDay) {
    const uvInfo = getUVMeta(uv);
    suggestions.push({
      icon: uv >= 6 ? '🕶️' : '☀️',
      title: uv >= 6 ? 'High UV Protection Needed' : 'Comfortable Daylight Exposure',
      rating: `UV ${uv.toFixed(1)} · ${uvInfo.label}`,
      ratingClass: uv >= 6 ? 'is-caution' : '',
      desc: uvInfo.advice
    });
  } else {
    suggestions.push({
      icon: '📸',
      title: 'Night Photography Window',
      rating: `${current.visibilityKm.toFixed(0)} km Visibility`,
      ratingClass: current.visibilityKm >= 8 ? '' : 'is-caution',
      desc: current.visibilityKm >= 8
        ? 'Sharp atmospheric clarity — city reflections and long exposures will look crisp.'
        : 'Light haze may soften distant lights — try moody ambient shots nearby.'
    });
  }

  // 3. Air Quality / Commute tip
  if (aqi !== null) {
    const aqiInfo = getAQIMeta(aqi);
    suggestions.push({
      icon: aqi <= 100 ? '🌿' : '😷',
      title: aqi <= 100 ? 'Open Windows for Fresh Air' : 'Keep Indoor Air Filtered',
      rating: `AQI ${Math.round(aqi)} · ${aqiInfo.label}`,
      ratingClass: aqi <= 50 ? '' : aqi <= 100 ? 'is-caution' : 'is-indoor',
      desc: aqiInfo.advice
    });
  }

  // 4. Driving / Visibility / Wind tip
  if (meta.scene === 'foggy' || current.visibilityKm < 4) {
    suggestions.push({
      icon: '🚗',
      title: 'Low-Visibility Driving Caution',
      rating: `${current.visibilityKm.toFixed(1)} km Vis`,
      ratingClass: 'is-caution',
      desc: 'Use fog lights or low beams, slow down early, and keep extra distance from vehicles ahead.'
    });
  } else if (wind >= 30) {
    suggestions.push({
      icon: '💨',
      title: 'Gusty Winds Advisory',
      rating: `${Math.round(wind)} km/h`,
      ratingClass: 'is-caution',
      desc: `Breezy ${getCompassDirection(current.windDirection)} winds may affect cycling, umbrellas, and loose patio items.`
    });
  } else {
    suggestions.push({
      icon: '🧺',
      title: 'Laundry & Ventilation Check',
      rating: `${current.humidity}% Humidity`,
      ratingClass: current.humidity <= 65 && rainProb < 35 ? '' : 'is-indoor',
      desc: current.humidity <= 65 && rainProb < 35
        ? 'Dry air and low rain probability make outdoor drying quick and easy.'
        : 'Elevated moisture or rain risk — consider indoor drying today.'
    });
  }

  return suggestions.slice(0, 4);
}
