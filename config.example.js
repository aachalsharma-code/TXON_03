/**
 * SkyCast Optional API Configuration Template
 * -------------------------------------------------------------------------
 * By default, SkyCast uses the free, public Open-Meteo APIs (Weather,
 * Geocoding, and Air Quality), which require NO API key and work out of
 * the box on localhost and Vercel deployments.
 *
 * If you ever decide to switch to OpenWeatherMap:
 *   1. Copy this file to `js/config.js` (already listed in .gitignore).
 *   2. Place your key below for LOCAL development only.
 *   3. NEVER commit `js/config.js` or expose production keys in client JS.
 *      For production deployments, route OpenWeatherMap calls through a
 *      Vercel Serverless Function (`/api/weather.js`) using process.env.
 */

export const SKYCAST_CONFIG = {
  // Default provider: 'open-meteo' (recommended, no API key required)
  provider: 'open-meteo',

  // Optional OpenWeatherMap key (used only if you extend api.js with a proxy)
  openWeatherMapApiKey: 'YOUR_OPENWEATHERMAP_API_KEY_HERE',

  // Default fallback city when geolocation is unavailable or skipped
  defaultCity: {
    name: 'London',
    country: 'United Kingdom',
    admin1: 'England',
    latitude: 51.5085,
    longitude: -0.1257,
    timezone: 'Europe/London'
  }
};
