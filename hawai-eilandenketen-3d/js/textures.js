/* ==========================================================================
   js/textures.js — Procedurele hoge-resolutie PBR-texturen voor Schildvulkaan 3D:
   basalt- en pāhoehoe-bump, fijne horizontale basaltgelaagdheid voor de doorsnede,
   heet vloeiend basaltmagma, realistische gloeiende lavastroom met donkere korst
   en vertakte scheuren, oceaanrimpels en zachte stoom/gas-deeltjes.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.ShieldNoise;

  function createRockBumpTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = (x / size) * 8.0;
        const v = (y / size) * 8.0;
        // Basalt-touwplooien + ruwe blaasjesstructuur
        const ropy = Math.sin((u * 2.2 + N.fbm2D(u * 1.1, v * 1.1, 3) * 1.8) * Math.PI) * 0.5 + 0.5;
        const ridge = N.ridged2D(u * 1.3 + 4.2, v * 1.3 - 2.1, 3);
        const micro = N.fbm2D(u * 3.4 + 11.7, v * 3.4 - 6.3, 3) * 0.5 + 0.5;
        const val = Math.floor(N.clamp((ropy * 0.28 + ridge * 0.42 + micro * 0.30) * 255, 0, 255));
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
    tex.repeat.set(7, 7);
    tex.needsUpdate = true;
    return tex;
  }

  function createStrataBumpTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = (x / size) * 5.0;
        const v = (y / size) * 18.0; // fijnere, dunnere basaltlagen
        const band = Math.sin(v * Math.PI * 2 + N.noise2D(u * 1.2, v * 0.35) * 0.9) * 0.5 + 0.5;
        const grain = N.fbm2D(u * 4.5 + 3.2, v * 2.6 + 8.4, 3) * 0.5 + 0.5;
        const val = Math.floor(N.clamp((band * 0.48 + grain * 0.52) * 255, 0, 255));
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
    tex.repeat.set(3, 2.5);
    tex.needsUpdate = true;
    return tex;
  }

  /**
   * Heet, dun-vloeibaar basaltmagma (512x512, naadloos periodiek) met
   * rijke dieprode stromingsbanden en levendige oranje-gouden aderen.
   */
  function createMagmaTextures() {
    const size = 512;
    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = size;
    colorCanvas.height = size;
    const cCtx = colorCanvas.getContext('2d');
    const cImg = cCtx.createImageData(size, size);
    const cData = cImg.data;

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');
    const bImg = bCtx.createImageData(size, size);
    const bData = bImg.data;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      const ay = v * Math.PI * 2;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const ax = u * Math.PI * 2;

        const wx = Math.cos(ax) * 1.45 + Math.sin(ay * 2.0) * 0.5;
        const wy = Math.sin(ax) * 1.45 + Math.cos(ay) * 1.45;
        const warp1 = N.fbm2D(wx * 1.7 + 4.2, wy * 1.7 - 1.7, 4);
        const warp2 = N.fbm2D(wx * 2.5 - 2.8 + warp1 * 1.15, wy * 2.5 + 3.5 + warp1 * 1.05, 3);

        const ridge = 1.0 - Math.abs(warp2);
        const vein = Math.pow(N.clamp(ridge, 0, 1), 2.4);
        const baseHeat = N.clamp(0.46 + warp1 * 0.32 + vein * 0.54, 0, 1);

        let r, g, b;
        if (baseHeat < 0.34) {
          const t = baseHeat / 0.34;
          r = N.lerp(76, 152, t);
          g = N.lerp(18, 32, t);
          b = N.lerp(14, 15, t);
        } else if (baseHeat < 0.70) {
          const t = (baseHeat - 0.34) / 0.36;
          r = N.lerp(152, 234, t);
          g = N.lerp(32, 92, t);
          b = N.lerp(15, 20, t);
        } else {
          const t = (baseHeat - 0.70) / 0.30;
          r = N.lerp(234, 255, t);
          g = N.lerp(92, 186, t);
          b = N.lerp(20, 72, t);
        }

        const idx = (y * size + x) * 4;
        cData[idx] = Math.floor(r);
        cData[idx + 1] = Math.floor(g);
        cData[idx + 2] = Math.floor(b);
        cData[idx + 3] = 255;

        const bv = Math.floor(N.clamp((0.55 + warp1 * 0.25 - vein * 0.30) * 255, 0, 255));
        bData[idx] = bv;
        bData[idx + 1] = bv;
        bData[idx + 2] = bv;
        bData[idx + 3] = 255;
      }
    }

    cCtx.putImageData(cImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);

    const map = new THREE.CanvasTexture(colorCanvas);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(1.5, 1.5);
    map.encoding = THREE.sRGBEncoding;
    map.needsUpdate = true;

    const bump = new THREE.CanvasTexture(bumpCanvas);
    bump.wrapS = THREE.RepeatWrapping;
    bump.wrapT = THREE.RepeatWrapping;
    bump.repeat.set(1.5, 1.5);
    bump.needsUpdate = true;

    return { map: map, bump: bump };
  }

  /**
   * Realistische Hawaïaanse basalt-lavastroom (512x512):
   * donkere, geplooide pāhoehoe-korst aan de randen met een brede, heet gloeiende
   * centrale stroomgeul en vertakte gloeischeuren (albedo + emissive + bump).
   */
  function createLavaFlowTextures() {
    const size = 512;
    const albedoCanvas = document.createElement('canvas');
    albedoCanvas.width = size;
    albedoCanvas.height = size;
    const aCtx = albedoCanvas.getContext('2d');
    const aImg = aCtx.createImageData(size, size);
    const aData = aImg.data;

    const emissiveCanvas = document.createElement('canvas');
    emissiveCanvas.width = size;
    emissiveCanvas.height = size;
    const eCtx = emissiveCanvas.getContext('2d');
    const eImg = eCtx.createImageData(size, size);
    const eData = eImg.data;

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');
    const bImg = bCtx.createImageData(size, size);
    const bData = bImg.data;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      const ay = v * Math.PI * 2;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        // Midden van de basalt-lavarivier is heet & open, randen vormen donkere korstwallen (levees)
        const distCenter = Math.abs(u * 2.0 - 1.0);
        const centerChannel = 1.0 - Math.pow(distCenter, 1.85);
        const sx = u * 5.0;
        const sy = Math.cos(ay) * 2.2;
        const sz = Math.sin(ay) * 2.2;

        const crustNoise = N.fbm2D(sx * 1.45 + sy * 0.9, sz * 1.8 + sx * 0.55, 4);
        const ropyFold = Math.sin((v * 15.0 + Math.pow(u - 0.5, 2) * 7.0 + crustNoise * 0.9) * Math.PI * 2);
        const crackField = 1.0 - Math.abs(N.fbm2D(sx * 1.8 + 7.2 + crustNoise * 0.75, sy * 1.7 - sz * 1.5, 3));

        const rawCrack = N.smoothstep(0.58, 0.93, crackField);
        const ropyCrack = N.smoothstep(0.62, 0.96, ropyFold * 0.5 + 0.5) * 0.55;
        const coreHeat = N.smoothstep(0.38, 0.92, centerChannel + crustNoise * 0.22) * 0.78;
        const edgeFade = 1.0 - N.smoothstep(0.76, 1.0, distCenter);
        const glow = N.clamp((coreHeat + rawCrack * 0.75 + ropyCrack * 0.5) * edgeFade, 0, 1);

        const rockTone = N.clamp(0.11 + (crustNoise * 0.5 + 0.5) * 0.11 + ropyFold * 0.025, 0.06, 0.25);
        const ar = N.lerp(rockTone * 1.05, 0.96, glow);
        const ag = N.lerp(rockTone * 0.98, 0.44, glow);
        const ab = N.lerp(rockTone * 1.00, 0.10, glow);

        const idx = (y * size + x) * 4;
        aData[idx] = Math.floor(ar * 255);
        aData[idx + 1] = Math.floor(ag * 255);
        aData[idx + 2] = Math.floor(ab * 255);
        aData[idx + 3] = 255;

        const er = glow > 0.06 ? N.lerp(0.12, 1.0, glow) : 0;
        const eg = glow > 0.06 ? N.lerp(0.02, 0.60, Math.pow(glow, 1.3)) : 0;
        const eb = glow > 0.06 ? N.lerp(0.0, 0.16, Math.pow(glow, 2.1)) : 0;
        eData[idx] = Math.floor(er * 255);
        eData[idx + 1] = Math.floor(eg * 255);
        eData[idx + 2] = Math.floor(eb * 255);
        eData[idx + 3] = 255;

        const bv = Math.floor(N.clamp((0.68 + ropyFold * 0.17 + crustNoise * 0.16 - glow * 0.42) * 255, 0, 255));
        bData[idx] = bv;
        bData[idx + 1] = bv;
        bData[idx + 2] = bv;
        bData[idx + 3] = 255;
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    eCtx.putImageData(eImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);

    const map = new THREE.CanvasTexture(albedoCanvas);
    map.wrapS = THREE.ClampToEdgeWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.encoding = THREE.sRGBEncoding;
    map.needsUpdate = true;

    const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
    emissiveMap.wrapS = THREE.ClampToEdgeWrapping;
    emissiveMap.wrapT = THREE.RepeatWrapping;
    emissiveMap.encoding = THREE.sRGBEncoding;
    emissiveMap.needsUpdate = true;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.ClampToEdgeWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.needsUpdate = true;

    return { map: map, emissiveMap: emissiveMap, bumpMap: bumpMap };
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
        const w1 = Math.sin((u * 9.0 + N.noise2D(u * 4, v * 4) * 0.45) * Math.PI * 2);
        const w2 = Math.cos((v * 11.0 - u * 4.5) * Math.PI * 2) * 0.5;
        const micro = N.noise2D(u * 20.0 + 2.3, v * 20.0 + 6.1) * 0.35;
        const val = Math.floor(N.clamp((0.5 + (w1 * 0.22 + w2 * 0.16 + micro * 0.14)) * 255, 0, 255));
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
    tex.repeat.set(5, 5);
    tex.needsUpdate = true;
    return tex;
  }

  function createSoftParticleTexture() {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.42, 'rgba(255,255,255,0.75)');
    grad.addColorStop(0.76, 'rgba(255,255,255,0.22)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  function createPlumePuffTexture() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    const puffs = [
      { x: 64, y: 64, r: 46, a: 0.65 },
      { x: 46, y: 58, r: 34, a: 0.52 },
      { x: 82, y: 60, r: 34, a: 0.52 },
      { x: 62, y: 46, r: 32, a: 0.48 },
      { x: 66, y: 78, r: 30, a: 0.44 }
    ];

    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.r);
      g.addColorStop(0, 'rgba(255,255,255,' + p.a + ')');
      g.addColorStop(0.65, 'rgba(255,255,255,' + (p.a * 0.42) + ')');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  global.ShieldTextures = {
    createRockBumpTexture: createRockBumpTexture,
    createStrataBumpTexture: createStrataBumpTexture,
    createMagmaTextures: createMagmaTextures,
    createLavaFlowTextures: createLavaFlowTextures,
    createWaterBumpTexture: createWaterBumpTexture,
    createSoftParticleTexture: createSoftParticleTexture,
    createPlumePuffTexture: createPlumePuffTexture
  };
})(window);
