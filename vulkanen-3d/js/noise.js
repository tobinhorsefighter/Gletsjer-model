/* ==========================================================================
   js/noise.js — Deterministische 2D-ruis, fBM, ridged noise & math helpers
   voor realistische vulkaanhellingen, erosiegeulen (barrancos) en calderarand.
   ========================================================================== */

(function (global) {
  'use strict';

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    if (edge0 === edge1) return x < edge0 ? 0 : 1;
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function hash2(ix, iy) {
    const s = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function noise2D(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;

    const ux = fx * fx * (3.0 - 2.0 * fx);
    const uy = fy * fy * (3.0 - 2.0 * fy);

    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);

    const val = lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
    return val * 2.0 - 1.0;
  }

  function fbm2D(x, y, octaves) {
    const oct = octaves || 4;
    let sum = 0.0;
    let amp = 0.5;
    let freq = 1.0;
    let norm = 0.0;

    for (let i = 0; i < oct; i++) {
      sum += noise2D(x * freq, y * freq) * amp;
      norm += amp;
      freq *= 2.04;
      amp *= 0.5;
    }
    return sum / norm;
  }

  function ridged2D(x, y, octaves) {
    const oct = octaves || 4;
    let sum = 0.0;
    let amp = 0.5;
    let freq = 1.0;
    let norm = 0.0;

    for (let i = 0; i < oct; i++) {
      const n = 1.0 - Math.abs(noise2D(x * freq, y * freq));
      sum += n * n * amp;
      norm += amp;
      freq *= 2.08;
      amp *= 0.5;
    }
    return sum / norm;
  }

  global.VolcanoNoise = {
    clamp: clamp,
    lerp: lerp,
    smoothstep: smoothstep,
    hash2: hash2,
    noise2D: noise2D,
    fbm2D: fbm2D,
    ridged2D: ridged2D
  };
})(window);
