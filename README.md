# SkyCast – Your Weather, Beautifully Forecasted

SkyCast is a cinematic, real-time weather forecasting web application built with **HTML5**, **CSS3**, **Vanilla JavaScript (ES6+)**, and **Chart.js**. It pairs live meteorological and air quality data with full-screen **photorealistic weather backgrounds**, glassmorphism cards, smooth cross-fade transitions, and subtle atmospheric canvas animations.

---

## ✨ Features

### Dynamic Photographic Weather Backgrounds
The entire backdrop automatically transforms based on real live weather conditions and local day/night status:
- **Sunny** — Clear blue sky with warm golden sunlight and gentle sun glow
- **Cloudy** — Layered overcast grey skies with drifting cloud veil
- **Rainy** — Rainy twilight cityscape with animated falling raindrops
- **Thunderstorm** — Dark storm clouds with distant lightning flashes & heavy rain
- **Snowy** — Snow-covered alpine scenery with softly falling snow flurries
- **Foggy** — Misty atmospheric forest valley with animated drifting fog
- **Night** — Moonlit starry mountain lake with twinkling canvas stars

### Live Weather Dashboard
- **City Search & Autocomplete** — Worldwide search with Enter-key support, arrow-key navigation, recent search history, and popular city shortcuts
- **Current Location Detection** — One-click GPS geolocation with reverse geocoding
- **Live Local Clock** — Real-time ticking date and clock synced to the searched city's timezone
- **Hero Overview & Solar Arc** — Current temperature, condition icon, feels-like, daily high/low, plus an animated SVG sunrise/sunset progress arc
- **8 Atmospheric Detail Cards** — Humidity (with dew point), Wind speed & animated compass direction, Visibility, Atmospheric pressure, UV index (color-coded scale), Air Quality Index (US AQI + PM2.5, PM10, O₃), Cloud coverage, and Precipitation chance & totals

### Forecasts & Insights
- **Hourly Forecast** — Interactive **Chart.js** graph with switchable tabs (`Temperature`, `Rain %`, `Wind`) plus a scrollable 24-hour pill timeline
- **5-Day Forecast** — Clickable daily rows with dynamic min/max temperature gradient bars; clicking any day opens a detailed modal with rainfall totals, UV peak, wind bearing, sunrise/sunset, and 3-hour breakdowns
- **Smart Activity Suggestions** — Context-aware recommendations calculated directly from live temperature, UV, AQI, wind, visibility, and rain probability

### Interactive Tools
- **°C / °F Unit Toggle** — Converts temperature, wind speed (`km/h` ↔ `mph`), visibility (`km` ↔ `mi`), and pressure (`hPa` ↔ `inHg`) across the dashboard, charts, modals, and comparisons
- **Favorite Cities & Search History** — Persisted in `localStorage` with quick-access pills
- **City Comparison Modal** — Compare up to 4 cities live side by side with automatic highlights (*Warmest*, *Coolest*, *Windiest*, *Cleanest Air*)
- **Dynamic Day/Night Theme Cycle** — Toggle between `Auto` (matches the city's real daylight), `Day`, and `Night`
- **Refresh Button, Skeleton Loaders & Friendly Error Toasts** — Graceful handling of invalid cities, timeouts, geolocation denials, and offline states

---

## 🛠 Tech Stack

| Layer | Technology |
| --- | --- |
| Structure | HTML5 (semantic markup, accessible ARIA labels) |
| Styling | CSS3 (custom properties, glassmorphism, grid/flexbox, keyframes, responsive breakpoints) |
| Logic | Vanilla JavaScript ES6+ Modules (`fetch`, `async/await`, `AbortController`, `localStorage`) |
| Charts | [Chart.js 4.4.7](https://www.chartjs.org/) |
| Weather & Geocoding API | [Open-Meteo](https://open-meteo.com/) (Weather Forecast, Geocoding & Air Quality APIs) |
| Reverse Geocoding | [BigDataCloud Client Reverse Geocoding](https://www.bigdatacloud.com/free-api/free-reverse-geocode-to-city-api) |
| Typography | Google Fonts (`Plus Jakarta Sans` & `Inter`) |

---

## 📁 Project Structure

```text
skycast/
├── index.html
├── vercel.json
├── .gitignore
├── README.md
├── assets/
│   └── backgrounds/
│       ├── sunny.jpg
│       ├── cloudy.jpg
│       ├── rainy.jpg
│       ├── thunderstorm.jpg
│       ├── snowy.jpg
│       ├── foggy.jpg
│       └── night.jpg
├── css/
│   ├── styles.css         # Core design system, glassmorphism & responsive layout
│   └── effects.css        # Cross-fade background stage & atmospheric animations
└── js/
    ├── config.example.js  # Optional OpenWeatherMap config template (safe to commit)
    ├── weatherCodes.js    # WMO code mapping, SVG icons & smart activity engine
    ├── api.js             # Live Open-Meteo Weather, Geocoding & AQI fetch layer
    ├── storage.js         # localStorage wrapper (favorites, history, units, compare)
    ├── effects.js         # Background cross-fader & canvas rain/snow/star renderer
    ├── charts.js          # Chart.js interactive hourly curve / bars
    ├── ui.js              # Pure HTML template renderers & toast helper
    └── app.js             # Main controller, events, clock & modal wiring
```

---

## 🌐 API Setup & Protecting Credentials

### Default: Open-Meteo (Zero Setup, No API Key Required)
SkyCast uses **Open-Meteo's free public APIs** out of the box:
- **Forecast API**: `https://api.open-meteo.com/v1/forecast`
- **Geocoding API**: `https://geocoding-api.open-meteo.com/v1/search`
- **Air Quality API**: `https://air-quality-api.open-meteo.com/v1/air-quality`

All values displayed in SkyCast come directly from live API responses — no fabricated or mock weather data is ever used.

### Optional: Using OpenWeatherMap Safely
If you prefer to integrate OpenWeatherMap instead:
1. Copy `js/config.example.js` to `js/config.js` (already excluded by `.gitignore`).
2. Never commit real keys or `.env` files to GitHub. Check `git status` before pushing.
3. **Important limitation of frontend API keys:** Any API key bundled inside browser JavaScript (`HTML`, `CSS`, or `JS`) is publicly visible to anyone who opens DevTools → Network or Sources. For production apps using paid/private keys, **always proxy requests through a backend or Vercel Serverless Function** (e.g., `/api/weather.js`) that reads `process.env.OPENWEATHER_API_KEY` from Vercel Environment Variables.

---

## 🚀 Local Installation

Because SkyCast uses native ES6 JavaScript modules (`<script type="module">`), serve it over HTTP rather than opening `index.html` via `file://`:

### Option 1: VS Code Live Server
Open the project folder in VS Code and click **Go Live** on `index.html`.

### Option 2: Python HTTP Server
```bash
python -m http.server 8000
```
Then open `http://localhost:8000`.

### Option 3: Node (`serve`)
```bash
npx serve .
```

---

## ☁️ Deploying to Vercel

SkyCast is a zero-build static site with a ready-to-use `vercel.json` (clean URLs, immutable asset caching, and security headers).

### Deploy via GitHub (Recommended)
1. Push this folder to a GitHub repository.
2. Visit [vercel.com](https://vercel.com) → **Add New Project** → import your repository.
3. Keep the defaults:
   - **Framework Preset:** `Other`
   - **Build Command:** *(leave empty)*
   - **Output Directory:** `.`
4. Click **Deploy**.

### Deploy via Vercel CLI
```bash
npm install -g vercel
vercel --prod
```

---

## 📄 Notes
- Ensure all 7 files inside `assets/backgrounds/` are included when pushing to GitHub/Vercel so dynamic scenes transition cleanly.
- If a user denies browser geolocation permissions, SkyCast falls back gracefully to search or the last saved city.
