/* ==========================================================================
   js/textures.js — Hoogwaardige procedurele PBR-texturen voor zand, water,
   windribbels, dennenbos, helmgras en zachte atmosferische deeltjes.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.DuneNoise;

  /**
   * Genereert PBR-texturen voor droog duinzand met duidelijke eolische windribbels:
   * - albedo (subtiele kleurnuance in kwarts-zand)
   * - bumpMap (scherpe, asymmetrische windribbels + fijne zandkorrel)
   * - roughnessMap (lichte variatie tussen ribbelkammen en dalen)
   * U-as = langs de kust (Z), V-as = landinwaarts (X), dus ribbels lopen
   * grotendeels parallel aan de kustlijn / loodrecht op de westenwind.
   */
  function createSandTextures() {
    const size = 512;

    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = size;
    colorCanvas.height = size;
    const cCtx = colorCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = size;
    roughCanvas.height = size;
    const rCtx = roughCanvas.getContext('2d');

    const cImg = cCtx.createImageData(size, size);
    const bImg = bCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);

    const cData = cImg.data;
    const bData = bImg.data;
    const rData = rImg.data;

    const TWO_PI = Math.PI * 2;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = (y * size + x) * 4;

        // Periodieke vervorming zodat textuur naadloos herhaalt (tiling)
        const warp =
          Math.sin(u * TWO_PI * 2.0 + Math.cos(v * TWO_PI * 1.0) * 1.1) * 0.24 +
          Math.sin(u * TWO_PI * 5.0 - v * TWO_PI * 2.0) * 0.09 +
          Math.cos(u * TWO_PI * 3.0 + v * TWO_PI * 3.0) * 0.07;

        // Asymmetrische windribbels (hoofdzakelijk langs U, schuin op ZW-wind)
        const rippleFreq = 26.0;
        const phase = (v * rippleFreq + u * 2.0 + warp) * TWO_PI;
        // Asymmetrische profielgolf (flauwe loefkant, steilere lijzijde van elke ribbel)
        const rWave = Math.sin(phase) + 0.28 * Math.sin(phase * 2.0 - 0.55);
        const ripple = N.clamp(rWave * 0.42 + 0.5, 0, 1);

        // Secundaire fijnere ribbels ertussen
        const finePhase = (v * 52.0 - u * 3.0 + warp * 1.6) * TWO_PI;
        const fineRipple = (Math.sin(finePhase) * 0.5 + 0.5) * 0.22;

        // Natuurlijke fijne kwartszandkorrels (periodiek benaderd)
        const grain1 = N.hash2((x * 1.0) % size, (y * 1.0) % size) - 0.5;
        const grain2 = N.fbm2D(
          Math.cos(u * TWO_PI) * 3.5 + 4.0,
          Math.sin(u * TWO_PI) * 3.5 + Math.cos(v * TWO_PI) * 3.5 + 4.0,
          3
        );

        const heightVal = N.clamp(ripple * 0.78 + fineRipple + grain1 * 0.14 + grain2 * 0.08, 0, 1);

        // Subtiele neutraal-warme kleurvariatie (wordt gecombineerd met vertexColors voor nat/droog/bosgrond)
        const lum = 232 + (heightVal - 0.5) * 24 + grain1 * 12;
        cData[idx] = N.clamp(Math.round(lum + 3), 185, 252);
        cData[idx + 1] = N.clamp(Math.round(lum), 180, 248);
        cData[idx + 2] = N.clamp(Math.round(lum - 6), 170, 240);
        cData[idx + 3] = 255;

        const bVal = N.clamp(Math.round(heightVal * 255), 0, 255);
        bData[idx] = bVal;
        bData[idx + 1] = bVal;
        bData[idx + 2] = bVal;
        bData[idx + 3] = 255;

        // Roughness: zand is vrij mat (0.76 - 0.94), met lichte schittering van kwartskorrels
        const rVal = N.clamp(Math.round((0.86 - (heightVal - 0.5) * 0.10 - grain1 * 0.09) * 255), 165, 248);
        rData[idx] = rVal;
        rData[idx + 1] = rVal;
        rData[idx + 2] = rVal;
        rData[idx + 3] = 255;
      }
    }

    cCtx.putImageData(cImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    const map = new THREE.CanvasTexture(colorCanvas);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(34, 28);
    map.anisotropy = 8;
    map.encoding = THREE.sRGBEncoding;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(34, 28);
    bumpMap.anisotropy = 8;

    const roughnessMap = new THREE.CanvasTexture(roughCanvas);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(34, 28);

    return { map: map, bumpMap: bumpMap, roughnessMap: roughnessMap };
  }

  /**
   * Fijne golf- en rimpeltekstuur (bumpMap) voor het Atlantische wateroppervlak.
   */
  function createWaterBumpTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const TWO_PI = Math.PI * 2;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = (y * size + x) * 4;

        const w1 = Math.sin((u * 5.0 + v * 2.0) * TWO_PI);
        const w2 = Math.sin((u * 9.0 - v * 6.0) * TWO_PI) * 0.55;
        const w3 = Math.cos((u * 14.0 + v * 11.0) * TWO_PI) * 0.3;
        const w4 = Math.sin((u * 23.0 - v * 17.0) * TWO_PI) * 0.18;

        const val = N.clamp(Math.round(((w1 + w2 + w3 + w4) * 0.25 + 0.5) * 255), 0, 255);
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
    tex.repeat.set(26, 26);
    return tex;
  }

  /**
   * Zachte ronde sprite voor zanddeeltjes, schuim, spray en wolken.
   */
  function createSoftParticleTexture() {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createRadialGradient(
      size * 0.5, size * 0.5, size * 0.04,
      size * 0.5, size * 0.5, size * 0.5
    );
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.96)');
    grad.addColorStop(0.36, 'rgba(246, 249, 252, 0.66)');
    grad.addColorStop(0.72, 'rgba(235, 242, 248, 0.20)');
    grad.addColorStop(1.0, 'rgba(235, 242, 248, 0.0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /**
   * Zachte wolkentextuur met subtiele rafelranden.
   */
  function createCloudTexture() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, size, size);
    const puffs = [
      { x: 0.50, y: 0.54, r: 0.34, a: 0.45 },
      { x: 0.34, y: 0.56, r: 0.26, a: 0.36 },
      { x: 0.66, y: 0.57, r: 0.25, a: 0.34 },
      { x: 0.46, y: 0.44, r: 0.24, a: 0.36 },
      { x: 0.58, y: 0.47, r: 0.22, a: 0.30 }
    ];

    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      const grad = ctx.createRadialGradient(
        p.x * size, p.y * size, 2,
        p.x * size, p.y * size, p.r * size
      );
      grad.addColorStop(0.0, 'rgba(252, 253, 255, ' + p.a + ')');
      grad.addColorStop(0.6, 'rgba(240, 245, 250, ' + (p.a * 0.45) + ')');
      grad.addColorStop(1.0, 'rgba(232, 240, 248, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /**
   * Schorstextuur voor zeedennen (Pinus pinaster).
   */
  function createPineBarkTexture() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const u = x / size;
        const v = y / size;
        const ridge = N.fbm2D(u * 14.0, v * 3.5, 3);
        const plate = N.noise2D(u * 26.0, v * 8.0);
        const r = 92 + ridge * 26 + plate * 10;
        const g = 68 + ridge * 20 + plate * 8;
        const b = 52 + ridge * 15 + plate * 6;
        data[idx] = N.clamp(Math.round(r), 42, 138);
        data[idx + 1] = N.clamp(Math.round(g), 32, 108);
        data[idx + 2] = N.clamp(Math.round(b), 24, 86);
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  global.DuneTextures = {
    createSandTextures: createSandTextures,
    createWaterBumpTexture: createWaterBumpTexture,
    createSoftParticleTexture: createSoftParticleTexture,
    createCloudTexture: createCloudTexture,
    createPineBarkTexture: createPineBarkTexture
  };
})(window);
