/* ==========================================================================
   js/noise.js — Deterministische 2D-ruis, FBM, ridge-noise en wiskundige
   hulpfuncties voor Tsunami & Fukushima 3D (De Grote Oost-Japanse Ramp).
   ========================================================================== */

(function (global) {
  'use strict';

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function smootherstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function createRNG(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash2(ix, iy) {
    const h = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
    return h - Math.floor(h);
  }

  function noise2D(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;

    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);

    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);

    const val = lerp(lerp(a, b, u), lerp(c, d, u), v);
    return val * 2 - 1;
  }

  function fbm2D(x, y, octaves) {
    const oct = octaves || 4;
    let sum = 0;
    let amp = 0.5;
    let freq = 1.0;
    let norm = 0;

    for (let i = 0; i < oct; i++) {
      sum += noise2D(x * freq, y * freq) * amp;
      norm += amp;
      freq *= 2.03;
      amp *= 0.5;
    }
    return sum / norm;
  }

  function ridge2D(x, y, octaves) {
    const oct = octaves || 4;
    let sum = 0;
    let amp = 0.5;
    let freq = 1.0;
    let norm = 0;

    for (let i = 0; i < oct; i++) {
      const n = 1.0 - Math.abs(noise2D(x * freq, y * freq));
      sum += n * n * amp;
      norm += amp;
      freq *= 2.04;
      amp *= 0.5;
    }
    return sum / norm;
  }

  function gaussian(x, center, sigma) {
    const d = (x - center) / Math.max(sigma, 1e-4);
    return Math.exp(-0.5 * d * d);
  }

  global.TsunamiNoise = {
    clamp: clamp,
    lerp: lerp,
    smoothstep: smoothstep,
    smootherstep: smootherstep,
    createRNG: createRNG,
    hash2: hash2,
    noise2D: noise2D,
    fbm2D: fbm2D,
    ridge2D: ridge2D,
    gaussian: gaussian
  };
})(window);
