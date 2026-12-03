/* ==========================================================================
   js/noise.js — Deterministische 2D-ruis en wiskundige hulpfuncties
   Gebruikt voor natuurlijk reliëf, kustbochten, rotsruwheid en texturen.
   ========================================================================== */

(function (global) {
  'use strict';

  // Deterministische permutatietabel zodat het landschap elke keer identiek opbouwt
  const PERM = new Uint8Array(512);
  (function initPerm() {
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    let seed = 133742;
    for (let i = 255; i > 0; i--) {
      seed = (seed * 16807) % 2147483647;
      const j = seed % (i + 1);
      const tmp = p[i];
      p[i] = p[j];
      p[j] = tmp;
    }
    for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
  })();

  const GRAD2 = [
    [1, 1], [-1, 1], [1, -1], [-1, -1],
    [1, 0], [-1, 0], [0, 1], [0, -1]
  ];

  function fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function noise2D(x, y) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf);
    const v = fade(yf);

    const aa = PERM[PERM[X] + Y] & 7;
    const ab = PERM[PERM[X] + Y + 1] & 7;
    const ba = PERM[PERM[X + 1] + Y] & 7;
    const bb = PERM[PERM[X + 1] + Y + 1] & 7;

    const x1 = lerp(
      GRAD2[aa][0] * xf + GRAD2[aa][1] * yf,
      GRAD2[ba][0] * (xf - 1) + GRAD2[ba][1] * yf,
      u
    );
    const x2 = lerp(
      GRAD2[ab][0] * xf + GRAD2[ab][1] * (yf - 1),
      GRAD2[bb][0] * (xf - 1) + GRAD2[bb][1] * (yf - 1),
      u
    );
    return lerp(x1, x2, v);
  }

  function fbm2D(x, y, octaves, lacunarity, gain) {
    const oct = octaves || 4;
    const lac = lacunarity || 2.0;
    const g = gain || 0.5;
    let amp = 0.5;
    let freq = 1.0;
    let sum = 0.0;
    let norm = 0.0;
    for (let i = 0; i < oct; i++) {
      sum += amp * noise2D(x * freq, y * freq);
      norm += amp;
      freq *= lac;
      amp *= g;
    }
    return sum / norm;
  }

  function ridged2D(x, y, octaves) {
    const oct = octaves || 3;
    let amp = 0.5;
    let freq = 1.0;
    let sum = 0.0;
    let norm = 0.0;
    for (let i = 0; i < oct; i++) {
      const n = 1.0 - Math.abs(noise2D(x * freq, y * freq));
      sum += amp * n * n;
      norm += amp;
      freq *= 2.1;
      amp *= 0.5;
    }
    return sum / norm;
  }

  // Deterministische pseudo-random generator voor reproduceerbare rotsblokken & begroeiing
  function createRNG(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  global.CoastNoise = {
    lerp: lerp,
    clamp: clamp,
    smoothstep: smoothstep,
    noise2D: noise2D,
    fbm2D: fbm2D,
    ridged2D: ridged2D,
    createRNG: createRNG
  };
})(window);
