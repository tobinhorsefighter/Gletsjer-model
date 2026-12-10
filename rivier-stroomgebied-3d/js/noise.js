/* ==========================================================================
   js/noise.js — Deterministische 2D-ruis, FBM, ridge-noise en wiskundige
   hulpfuncties voor het 3D-stroomgebied van de Rijn (Alpen -> Noordzee).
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

  /**
   * Kleinste afstand van punt (px, pz) tot lijnsegment (ax, az) - (bx, bz).
   * Geeft { dist, t, cx, cz } terug.
   */
  function distToSegment2D(px, pz, ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const lenSq = dx * dx + dz * dz;
    let t = 0;
    if (lenSq > 1e-8) {
      t = clamp(((px - ax) * dx + (pz - az) * dz) / lenSq, 0, 1);
    }
    const cx = ax + dx * t;
    const cz = az + dz * t;
    const ex = px - cx;
    const ez = pz - cz;
    return {
      dist: Math.sqrt(ex * ex + ez * ez),
      t: t,
      cx: cx,
      cz: cz
    };
  }

  /**
   * Kleinste afstand van punt (px, pz) tot een polylijn [{x, z}, ...].
   * Geeft { dist, u (0..1 langs polylijn), cx, cz } terug.
   */
  function distToPolyline2D(px, pz, pts) {
    let bestDist = 1e9;
    let bestU = 0;
    let bestCx = pts[0].x;
    let bestCz = pts[0].z;
    const segCount = pts.length - 1;

    for (let i = 0; i < segCount; i++) {
      const res = distToSegment2D(px, pz, pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z);
      if (res.dist < bestDist) {
        bestDist = res.dist;
        bestU = (i + res.t) / segCount;
        bestCx = res.cx;
        bestCz = res.cz;
      }
    }
    return {
      dist: bestDist,
      u: bestU,
      cx: bestCx,
      cz: bestCz
    };
  }

  global.RiverNoise = {
    clamp: clamp,
    lerp: lerp,
    smoothstep: smoothstep,
    smootherstep: smootherstep,
    createRNG: createRNG,
    hash2: hash2,
    noise2D: noise2D,
    fbm2D: fbm2D,
    ridge2D: ridge2D,
    distToSegment2D: distToSegment2D,
    distToPolyline2D: distToPolyline2D
  };
})(window);
