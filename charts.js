/**
 * SkyCast – Interactive Chart.js Hourly Forecast Visualization
 */

import { getWeatherMeta } from './weatherCodes.js';

let hourlyChartInstance = null;

function formatHourLabel(isoStr, index) {
  if (index === 0) return 'Now';
  const hour = Number(isoStr.slice(11, 13));
  if (hour === 0) return '12 AM';
  if (hour === 12) return '12 PM';
  return hour > 12 ? `${hour - 12} PM` : `${hour} AM`;
}

function toDisplayTemp(tempC, unit) {
  return unit === 'F' ? Math.round((tempC * 9) / 5 + 32) : Math.round(tempC);
}

function toDisplayWind(kmh, unit) {
  return unit === 'F' ? Math.round(kmh * 0.621371) : Math.round(kmh);
}

export function renderHourlyChart(hourly, mode = 'temp', unit = 'C') {
  const canvas = document.getElementById('hourlyChart');
  if (!canvas || typeof window.Chart === 'undefined') return;

  const ctx = canvas.getContext('2d');
  if (hourlyChartInstance) {
    hourlyChartInstance.destroy();
    hourlyChartInstance = null;
  }

  const slice = hourly.slice(0, 18); // crisp readable 18-hour curve
  const labels = slice.map((h, i) => formatHourLabel(h.time, i));

  let dataPoints = [];
  let label = '';
  let strokeColor = '#fbbf24';
  let fillStart = 'rgba(251, 191, 36, 0.36)';
  let fillEnd = 'rgba(251, 191, 36, 0.0)';
  let chartType = 'line';
  let unitSuffix = '';

  if (mode === 'rain') {
    chartType = 'bar';
    label = 'Precipitation Probability';
    dataPoints = slice.map((h) => Math.round(h.precipProb ?? 0));
    strokeColor = '#38bdf8';
    fillStart = 'rgba(56, 189, 248, 0.72)';
    fillEnd = 'rgba(14, 165, 233, 0.18)';
    unitSuffix = '%';
  } else if (mode === 'wind') {
    chartType = 'line';
    label = 'Wind Speed';
    dataPoints = slice.map((h) => toDisplayWind(h.windSpeedKmh, unit));
    strokeColor = '#a5b4fc';
    fillStart = 'rgba(165, 180, 252, 0.35)';
    fillEnd = 'rgba(165, 180, 252, 0.0)';
    unitSuffix = unit === 'F' ? ' mph' : ' km/h';
  } else {
    chartType = 'line';
    label = 'Temperature';
    dataPoints = slice.map((h) => toDisplayTemp(h.temperatureC, unit));
    strokeColor = '#fbbf24';
    fillStart = 'rgba(251, 191, 36, 0.38)';
    fillEnd = 'rgba(251, 191, 36, 0.0)';
    unitSuffix = `°${unit}`;
  }

  const gradient = ctx.createLinearGradient(0, 0, 0, 220);
  gradient.addColorStop(0, fillStart);
  gradient.addColorStop(1, fillEnd);

  hourlyChartInstance = new window.Chart(ctx, {
    type: chartType,
    data: {
      labels,
      datasets: [
        {
          label,
          data: dataPoints,
          borderColor: strokeColor,
          backgroundColor: gradient,
          borderWidth: chartType === 'bar' ? 0 : 3,
          borderRadius: chartType === 'bar' ? 8 : 0,
          tension: 0.42,
          fill: true,
          pointRadius: chartType === 'bar' ? 0 : 3.5,
          pointHoverRadius: 6,
          pointBackgroundColor: '#ffffff',
          pointBorderColor: strokeColor,
          pointBorderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(8, 15, 30, 0.92)',
          titleColor: '#f8fafc',
          bodyColor: '#e2e8f0',
          borderColor: 'rgba(255, 255, 255, 0.2)',
          borderWidth: 1,
          padding: 12,
          cornerRadius: 12,
          displayColors: false,
          callbacks: {
            title(items) {
              const idx = items[0].dataIndex;
              const entry = slice[idx];
              const meta = getWeatherMeta(entry.weatherCode, entry.isDay);
              return `${labels[idx]} · ${meta.label}`;
            },
            label(item) {
              const entry = slice[item.dataIndex];
              const lines = [`${label}: ${item.formattedValue}${unitSuffix}`];
              if (mode === 'temp') {
                lines.push(`Feels like: ${toDisplayTemp(entry.feelsLikeC, unit)}°${unit}`);
                lines.push(`Rain chance: ${Math.round(entry.precipProb ?? 0)}%`);
              } else if (mode === 'rain') {
                lines.push(`Temp: ${toDisplayTemp(entry.temperatureC, unit)}°${unit}`);
                lines.push(`Rainfall: ${Number(entry.precipitationMm ?? 0).toFixed(1)} mm`);
              } else {
                lines.push(`Temp: ${toDisplayTemp(entry.temperatureC, unit)}°${unit}`);
                lines.push(`Humidity: ${Math.round(entry.humidity ?? 0)}%`);
              }
              return lines;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: 'rgba(226, 232, 240, 0.72)',
            font: { family: 'Inter, sans-serif', size: 11, weight: '500' },
            maxRotation: 0,
            autoSkipPadding: 14
          }
        },
        y: {
          beginAtZero: mode === 'rain' || mode === 'wind',
          suggestedMax: mode === 'rain' ? 100 : undefined,
          grid: {
            color: 'rgba(255, 255, 255, 0.08)',
            drawBorder: false
          },
          border: { display: false },
          ticks: {
            color: 'rgba(226, 232, 240, 0.65)',
            font: { family: 'Inter, sans-serif', size: 11 },
            maxTicksLimit: 5,
            callback(val) {
              if (mode === 'rain') return `${val}%`;
              if (mode === 'wind') return `${val}`;
              return `${val}°`;
            }
          }
        }
      }
    }
  });
}
