/**
 * SkyCast – Dynamic Photographic Cross-Fader & Atmospheric Canvas Effects
 * Smoothly transitions background photography and renders subtle live
 * rain, snow, twinkling stars, and distant lightning overlays.
 */

import { BACKGROUND_SCENES } from './weatherCodes.js';

export class AtmosphericBackground {
  constructor() {
    this.layerA = document.getElementById('bgLayerA');
    this.layerB = document.getElementById('bgLayerB');
    this.lightningEl = document.getElementById('bgLightning');
    this.canvas = document.getElementById('weatherCanvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.moodLabel = document.getElementById('backgroundMoodLabel');

    this.activeLayer = 'A';
    this.currentScene = null;
    this.particles = [];
    this.rafId = null;
    this.lightningTimer = null;
    this.width = 0;
    this.height = 0;

    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.handleResize = this.handleResize.bind(this);
    this.animate = this.animate.bind(this);

    if (this.canvas) {
      this.handleResize();
      window.addEventListener('resize', this.handleResize);
    }

    // Preload all 7 photorealistic weather scenes so transitions are instantaneous
    Object.values(BACKGROUND_SCENES).forEach((s) => {
      const img = new Image();
      img.src = s.image;
    });
  }

  handleResize() {
    if (!this.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (this.currentScene) {
      this.seedParticles(this.currentScene);
    }
  }

  setScene(sceneKey, isDay = true) {
    const resolvedKey = BACKGROUND_SCENES[sceneKey] ? sceneKey : 'cloudy';
    const sceneMeta = BACKGROUND_SCENES[resolvedKey];

    document.body.dataset.weather = resolvedKey;
    document.body.dataset.time = isDay ? 'day' : 'night';

    if (this.moodLabel) {
      this.moodLabel.textContent = `Scene: ${sceneMeta.label}`;
    }

    // Cross-fade photographic layer only if changed
    if (this.currentScene !== resolvedKey) {
      const nextLayerEl = this.activeLayer === 'A' ? this.layerB : this.layerA;
      const prevLayerEl = this.activeLayer === 'A' ? this.layerA : this.layerB;

      nextLayerEl.style.backgroundImage = `url('${sceneMeta.image}')`;
      // Trigger reflow for clean opacity fade
      void nextLayerEl.offsetWidth;
      nextLayerEl.classList.add('is-active');
      prevLayerEl.classList.remove('is-active');
      this.activeLayer = this.activeLayer === 'A' ? 'B' : 'A';
      this.currentScene = resolvedKey;
    }

    this.stopEffects();
    if (!this.prefersReducedMotion) {
      this.seedParticles(resolvedKey);
      if (resolvedKey === 'rainy' || resolvedKey === 'thunderstorm' || resolvedKey === 'snowy' || resolvedKey === 'night') {
        this.rafId = requestAnimationFrame(this.animate);
      }
      if (resolvedKey === 'thunderstorm') {
        this.scheduleLightning();
      }
    }
  }

  stopEffects() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.lightningTimer) {
      clearTimeout(this.lightningTimer);
      this.lightningTimer = null;
    }
    if (this.lightningEl) {
      this.lightningEl.classList.remove('is-flash');
    }
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
  }

  scheduleLightning() {
    const delay = 4500 + Math.random() * 6500;
    this.lightningTimer = setTimeout(() => {
      if (this.currentScene !== 'thunderstorm' || !this.lightningEl) return;
      this.lightningEl.classList.add('is-flash');
      setTimeout(() => this.lightningEl.classList.remove('is-flash'), 110);
      // Occasional double flash
      if (Math.random() > 0.45) {
        setTimeout(() => {
          this.lightningEl.classList.add('is-flash');
          setTimeout(() => this.lightningEl.classList.remove('is-flash'), 90);
        }, 210);
      }
      this.scheduleLightning();
    }, delay);
  }

  seedParticles(sceneKey) {
    this.particles = [];
    const areaFactor = Math.min(Math.max((this.width * this.height) / (1280 * 720), 0.55), 1.4);

    if (sceneKey === 'rainy' || sceneKey === 'thunderstorm') {
      const count = Math.round((sceneKey === 'thunderstorm' ? 120 : 80) * areaFactor);
      for (let i = 0; i < count; i++) {
        this.particles.push({
          type: 'rain',
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          len: 14 + Math.random() * 18,
          speedY: 11 + Math.random() * 9,
          speedX: sceneKey === 'thunderstorm' ? -2.8 : -1.5,
          opacity: 0.14 + Math.random() * 0.25
        });
      }
    } else if (sceneKey === 'snowy') {
      const count = Math.round(75 * areaFactor);
      for (let i = 0; i < count; i++) {
        this.particles.push({
          type: 'snow',
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          r: 1.2 + Math.random() * 2.8,
          speedY: 0.55 + Math.random() * 1.15,
          drift: (Math.random() - 0.5) * 0.65,
          phase: Math.random() * Math.PI * 2,
          opacity: 0.35 + Math.random() * 0.5
        });
      }
    } else if (sceneKey === 'night') {
      const count = Math.round(65 * areaFactor);
      for (let i = 0; i < count; i++) {
        this.particles.push({
          type: 'star',
          x: Math.random() * this.width,
          y: Math.random() * this.height * 0.62,
          r: 0.7 + Math.random() * 1.5,
          baseAlpha: 0.2 + Math.random() * 0.65,
          phase: Math.random() * Math.PI * 2,
          speed: 0.015 + Math.random() * 0.03
        });
      }
    }
  }

  animate() {
    if (!this.ctx) return;
    this.ctx.clearRect(0, 0, this.width, this.height);

    for (const p of this.particles) {
      if (p.type === 'rain') {
        this.ctx.strokeStyle = `rgba(186, 230, 253, ${p.opacity})`;
        this.ctx.lineWidth = 1.15;
        this.ctx.beginPath();
        this.ctx.moveTo(p.x, p.y);
        this.ctx.lineTo(p.x + p.speedX * 1.6, p.y + p.len);
        this.ctx.stroke();

        p.x += p.speedX;
        p.y += p.speedY;
        if (p.y > this.height + 20) {
          p.y = -20 - Math.random() * 80;
          p.x = Math.random() * (this.width + 80);
        }
      } else if (p.type === 'snow') {
        p.phase += 0.016;
        p.x += p.drift + Math.sin(p.phase) * 0.35;
        p.y += p.speedY;

        this.ctx.fillStyle = `rgba(241, 245, 249, ${p.opacity})`;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        this.ctx.fill();

        if (p.y > this.height + 8) {
          p.y = -8;
          p.x = Math.random() * this.width;
        }
        if (p.x > this.width + 8) p.x = -8;
        if (p.x < -8) p.x = this.width + 8;
      } else if (p.type === 'star') {
        p.phase += p.speed;
        const alpha = p.baseAlpha * (0.55 + 0.45 * Math.sin(p.phase));
        this.ctx.fillStyle = `rgba(241, 245, 249, ${alpha})`;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }

    this.rafId = requestAnimationFrame(this.animate);
  }
}
