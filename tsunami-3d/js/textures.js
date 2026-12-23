/* ==========================================================================
   js/textures.js — Procedurele PBR-texturen voor Tsunami & Fukushima 3D
   GeoAtlas Editorial & Geological Museum Theme: matte, tactiele materialen.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.TsunamiNoise;

  function createTerrainBumpTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const n1 = N.fbm2D(u * 10.0, v * 10.0, 4) * 0.5 + 0.5;
        const n2 = N.ridge2D(u * 18.0 + 3.1, v * 18.0 - 1.7, 3);
        const grain = N.noise2D(u * 52.0 + 8.2, v * 52.0 - 4.4) * 0.5 + 0.5;
        const val = Math.floor(N.clamp((n1 * 0.48 + n2 * 0.30 + grain * 0.22) * 255, 0, 255));
        const idx = (y * size + x) * 4;
        data[idx] = val;
        data[idx + 1] = val;
        data[idx + 2] = val;
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 6);
    tex.needsUpdate = true;
    return tex;
  }

  function createTerrainDetailTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const broad = N.fbm2D(u * 11.0 + 2.1, v * 11.0 + 4.3, 3);
        const fine = N.noise2D(u * 44.0 - 3.4, v * 44.0 + 7.1);
        const speck = N.hash2(x, y) - 0.5;
        const lum = N.clamp(0.93 + broad * 0.055 + fine * 0.036 + speck * 0.034, 0.78, 1.0);
        const idx = (y * size + x) * 4;
        data[idx] = Math.floor(lum * 255);
        data[idx + 1] = Math.floor(N.clamp(lum + 0.003, 0, 1) * 255);
        data[idx + 2] = Math.floor(N.clamp(lum - 0.006, 0, 1) * 255);
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(12, 8);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function createRockCutawayTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const strata = Math.sin((v * 26.0 + N.fbm2D(u * 5.0, v * 4.0, 3) * 1.4) * Math.PI);
        const grain = N.fbm2D(u * 20.0, v * 20.0, 3);
        const lum = N.clamp(0.90 + strata * 0.06 + grain * 0.06, 0.72, 1.0);
        const idx = (y * size + x) * 4;
        data[idx] = Math.floor(lum * 255);
        data[idx + 1] = Math.floor(lum * 252);
        data[idx + 2] = Math.floor(lum * 246);
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 2);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function createWaterBumpTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const w1 = Math.sin(u * Math.PI * 12 + N.noise2D(u * 6, v * 6) * 1.5);
        const w2 = N.fbm2D(u * 14.0 + 3.2, v * 14.0 - 1.8, 3);
        const val = Math.floor(N.clamp((0.5 + w1 * 0.22 + w2 * 0.28) * 255, 0, 255));
        const idx = (y * size + x) * 4;
        data[idx] = val;
        data[idx + 1] = val;
        data[idx + 2] = val;
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(14, 8);
    tex.needsUpdate = true;
    return tex;
  }

  /**
   * Fukushima Daiichi reactorgebouw-gevel: iconische blauw-grijze geribbelde
   * metalen bekleding met lichte horizontale banden (zoals Units 1 t/m 4).
   */
  function createReactorFacadeTexture() {
    const W = 256;
    const H = 256;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Onderste betonnen sokkel
    ctx.fillStyle = '#B8B4AA';
    ctx.fillRect(0, 0, W, H);

    // Bovenste lichtblauwe/grijze gevelbanden (Fukushima Daiichi herkenbare kleuren)
    ctx.fillStyle = '#C8CED3';
    ctx.fillRect(0, 0, W, H * 0.65);

    ctx.fillStyle = '#6D8DA2';
    ctx.fillRect(0, H * 0.14, W, H * 0.26);

    ctx.fillStyle = '#89A6B8';
    ctx.fillRect(0, H * 0.42, W, H * 0.10);

    // Verticale gevelribbels
    ctx.fillStyle = 'rgba(18, 38, 52, 0.08)';
    for (let x = 0; x < W; x += 8) {
      ctx.fillRect(x, 0, 2, H * 0.68);
    }

    // Subtiele ventilatieroosters & ramen
    ctx.fillStyle = '#2B3B45';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(18 + i * 38, H * 0.72, 22, 12);
    }

    // Horizontale voegen
    ctx.fillStyle = 'rgba(18, 38, 52, 0.16)';
    ctx.fillRect(0, H * 0.65, W, 3);
    ctx.fillRect(0, H * 0.14, W, 2);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  /**
   * Zachte radiale sprite-textuur voor stoom, rook, opspattend water en radioactieve pluim.
   */
  function createSoftParticleTexture() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.42, 'rgba(255, 255, 255, 0.55)');
    grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.14)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  global.TsunamiTextures = {
    createTerrainBumpTexture: createTerrainBumpTexture,
    createTerrainDetailTexture: createTerrainDetailTexture,
    createRockCutawayTexture: createRockCutawayTexture,
    createWaterBumpTexture: createWaterBumpTexture,
    createReactorFacadeTexture: createReactorFacadeTexture,
    createSoftParticleTexture: createSoftParticleTexture
  };
})(window);
