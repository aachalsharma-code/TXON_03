/**
 * SkyCast – Real-Time Weather, Geocoding & Air Quality API Layer
 * Uses Open-Meteo's free public APIs (zero API key required, CORS-enabled).
 * All weather values are returned verbatim from live API responses.
 */

const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const AQI_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const REVERSE_GEO_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client';

const DEFAULT_TIMEOUT_MS = 10000;

async function fetchJSON(url, timeoutMs = DEFAULT_TIMEOUT_MS, label = 'API') {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      let detail = '';
      try {
        const errBody = await res.json();
        detail = errBody?.reason || errBody?.message || '';
      } catch {
        // non-JSON error body
      }
      const message = `HTTP ${res.status} (${label})${detail ? `: ${detail}` : ''}`;
      console.error(`[SkyCast API Error] ${message}`, { url, status: res.status });
      throw new Error(message);
    }
    return await res.json();
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutMsg = `Request timed out (${label}). Please check your connection and retry.`;
      console.error(`[SkyCast Timeout] ${timeoutMsg}`, { url });
      throw new Error(timeoutMsg);
    }
    if (err instanceof TypeError) {
      console.error(`[SkyCast Network/CORS Error] Failed to reach ${label}`, { url, error: err.message });
      throw new Error(`Network error while reaching ${label}. Check your internet connection or ad-blocker.`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Search cities worldwide via Open-Meteo Geocoding API
 */
export async function searchCities(query, count = 6) {
  const trimmed = String(query || '').trim();
  if (trimmed.length < 2) return [];

  const params = new URLSearchParams({
    name: trimmed,
    count: String(count),
    language: 'en',
    format: 'json'
  });

  const data = await fetchJSON(`${GEOCODE_URL}?${params.toString()}`, DEFAULT_TIMEOUT_MS, 'Geocoding API');
  if (!Array.isArray(data?.results)) return [];

  return data.results.map((r) => ({
    name: r.name,
    admin1: r.admin1 || '',
    country: r.country || '',
    countryCode: r.country_code || '',
    latitude: Number(r.latitude),
    longitude: Number(r.longitude),
    timezone: r.timezone || 'auto'
  }));
}

/**
 * Reverse geocode GPS coordinates to a human-readable city name
 */
export async function reverseGeocode(lat, lon) {
  try {
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      localityLanguage: 'en'
    });
    const data = await fetchJSON(`${REVERSE_GEO_URL}?${params.toString()}`, 6000, 'Reverse Geocoding API');
    return {
      name: data.city || data.locality || data.principalSubdivision || 'Current Location',
      admin1: data.principalSubdivision || '',
      country: data.countryName || '',
      latitude: Number(lat),
      longitude: Number(lon),
      timezone: 'auto'
    };
  } catch {
    return {
      name: `Location (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`,
      admin1: '',
      country: '',
      latitude: Number(lat),
      longitude: Number(lon),
      timezone: 'auto'
    };
  }
}

/**
 * Fetch comprehensive current weather, 24h+ hourly forecast, 5-day daily forecast,
 * and Air Quality Index in parallel for a given city object.
 */
export async function fetchFullWeather(city) {
  const lat = Number(city.latitude);
  const lon = Number(city.longitude);
  if (Number.isNaN(lat) || Number.isNaN(lon)) {
    throw new Error('Invalid coordinates for the selected location.');
  }

  const weatherParams = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    timezone: 'auto',
    forecast_days: '6',
    current: [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'rain',
      'weather_code',
      'cloud_cover',
      'surface_pressure',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m'
    ].join(','),
    hourly: [
      'temperature_2m',
      'relative_humidity_2m',
      'dew_point_2m',
      'apparent_temperature',
      'precipitation_probability',
      'precipitation',
      'weather_code',
      'surface_pressure',
      'cloud_cover',
      'visibility',
      'wind_speed_10m',
      'wind_direction_10m',
      'uv_index',
      'is_day'
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'apparent_temperature_max',
      'apparent_temperature_min',
      'sunrise',
      'sunset',
      'uv_index_max',
      'precipitation_sum',
      'precipitation_hours',
      'precipitation_probability_max',
      'wind_speed_10m_max',
      'wind_gusts_10m_max',
      'wind_direction_10m_dominant'
    ].join(',')
  });

  const aqiParams = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    timezone: 'auto',
    current: [
      'us_aqi',
      'european_aqi',
      'pm10',
      'pm2_5',
      'ozone',
      'nitrogen_dioxide'
    ].join(',')
  });

  const [weatherRes, aqiResult] = await Promise.all([
    fetchJSON(`${FORECAST_URL}?${weatherParams.toString()}`, DEFAULT_TIMEOUT_MS, 'Forecast API'),
    fetchJSON(`${AQI_URL}?${aqiParams.toString()}`, DEFAULT_TIMEOUT_MS, 'Air Quality API').catch((err) => {
      console.warn('[SkyCast Warning] Air quality fetch unavailable; continuing with forecast data.', err?.message);
      return null;
    })
  ]);

  if (!weatherRes?.current || !weatherRes?.hourly || !weatherRes?.daily) {
    throw new Error('Incomplete weather data received from provider.');
  }

  // Locate current hour index in hourly array (matching API local time string)
  const currentTimeStr = weatherRes.current.time; // e.g. "2026-12-20T17:15"
  const currentHourPrefix = currentTimeStr.slice(0, 13);
  let startIdx = weatherRes.hourly.time.findIndex((t) => t.startsWith(currentHourPrefix));
  if (startIdx < 0) startIdx = 0;

  const currentVisibilityM = weatherRes.hourly.visibility?.[startIdx] ?? 10000;
  const currentUv = weatherRes.hourly.uv_index?.[startIdx] ?? 0;
  const currentDewPointC = weatherRes.hourly.dew_point_2m?.[startIdx] ?? null;
  const currentPrecipProb = weatherRes.hourly.precipitation_probability?.[startIdx] ?? 0;

  const current = {
    time: currentTimeStr,
    temperatureC: weatherRes.current.temperature_2m,
    feelsLikeC: weatherRes.current.apparent_temperature,
    humidity: weatherRes.current.relative_humidity_2m,
    isDay: weatherRes.current.is_day === 1,
    precipitationMm: weatherRes.current.precipitation ?? 0,
    precipProb: currentPrecipProb,
    weatherCode: weatherRes.current.weather_code,
    cloudCover: weatherRes.current.cloud_cover,
    pressureHpa: weatherRes.current.surface_pressure,
    windSpeedKmh: weatherRes.current.wind_speed_10m,
    windDirection: weatherRes.current.wind_direction_10m,
    windGustsKmh: weatherRes.current.wind_gusts_10m ?? weatherRes.current.wind_speed_10m,
    visibilityKm: currentVisibilityM / 1000,
    uvIndex: currentUv,
    dewPointC: currentDewPointC
  };

  // Next 24 hours array
  const hourly = weatherRes.hourly.time.slice(startIdx, startIdx + 24).map((time, offset) => {
    const i = startIdx + offset;
    return {
      time,
      temperatureC: weatherRes.hourly.temperature_2m[i],
      feelsLikeC: weatherRes.hourly.apparent_temperature[i],
      humidity: weatherRes.hourly.relative_humidity_2m[i],
      precipProb: weatherRes.hourly.precipitation_probability?.[i] ?? 0,
      precipitationMm: weatherRes.hourly.precipitation?.[i] ?? 0,
      weatherCode: weatherRes.hourly.weather_code[i],
      cloudCover: weatherRes.hourly.cloud_cover[i],
      pressureHpa: weatherRes.hourly.surface_pressure[i],
      visibilityKm: (weatherRes.hourly.visibility?.[i] ?? 10000) / 1000,
      windSpeedKmh: weatherRes.hourly.wind_speed_10m[i],
      windDirection: weatherRes.hourly.wind_direction_10m[i],
      uvIndex: weatherRes.hourly.uv_index?.[i] ?? 0,
      isDay: weatherRes.hourly.is_day?.[i] === 1
    };
  });

  // Full hourly indexed by date string for Day Detail Modal
  const hourlyByDate = {};
  weatherRes.hourly.time.forEach((time, i) => {
    const dateKey = time.slice(0, 10);
    if (!hourlyByDate[dateKey]) hourlyByDate[dateKey] = [];
    hourlyByDate[dateKey].push({
      time,
      temperatureC: weatherRes.hourly.temperature_2m[i],
      precipProb: weatherRes.hourly.precipitation_probability?.[i] ?? 0,
      weatherCode: weatherRes.hourly.weather_code[i],
      windSpeedKmh: weatherRes.hourly.wind_speed_10m[i],
      humidity: weatherRes.hourly.relative_humidity_2m[i],
      isDay: weatherRes.hourly.is_day?.[i] === 1
    });
  });

  // 5-Day Daily Forecast
  const daily = weatherRes.daily.time.slice(0, 5).map((date, i) => ({
    date,
    weatherCode: weatherRes.daily.weather_code[i],
    tempMaxC: weatherRes.daily.temperature_2m_max[i],
    tempMinC: weatherRes.daily.temperature_2m_min[i],
    feelsMaxC: weatherRes.daily.apparent_temperature_max[i],
    feelsMinC: weatherRes.daily.apparent_temperature_min[i],
    sunrise: weatherRes.daily.sunrise[i],
    sunset: weatherRes.daily.sunset[i],
    uvMax: weatherRes.daily.uv_index_max[i] ?? 0,
    precipSumMm: weatherRes.daily.precipitation_sum[i] ?? 0,
    precipHours: weatherRes.daily.precipitation_hours[i] ?? 0,
    precipProbMax: weatherRes.daily.precipitation_probability_max[i] ?? 0,
    windMaxKmh: weatherRes.daily.wind_speed_10m_max[i] ?? 0,
    windGustsMaxKmh: weatherRes.daily.wind_gusts_10m_max[i] ?? 0,
    windDominantDir: weatherRes.daily.wind_direction_10m_dominant[i] ?? 0,
    hourly: hourlyByDate[date] || []
  }));

  const airQuality = aqiResult?.current
    ? {
        usAqi: aqiResult.current.us_aqi ?? null,
        europeanAqi: aqiResult.current.european_aqi ?? null,
        pm25: aqiResult.current.pm2_5 ?? null,
        pm10: aqiResult.current.pm10 ?? null,
        ozone: aqiResult.current.ozone ?? null,
        no2: aqiResult.current.nitrogen_dioxide ?? null
      }
    : null;

  return {
    city: {
      ...city,
      timezone: weatherRes.timezone || city.timezone || 'UTC',
      utcOffsetSeconds: weatherRes.utc_offset_seconds ?? 0
    },
    current,
    hourly,
    daily,
    airQuality,
    fetchedAt: new Date()
  };
}
