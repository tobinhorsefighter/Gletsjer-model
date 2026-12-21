/* ==========================================================================
   js/textures.js — Procedurele hoge-resolutie PBR-texturen voor Vulkanen 3D:
   vulkanisch gesteente bump, gelaagde doorsnede-korrel, vloeiend diep magma,
   realistische gestolde lavakorst met gloeiende scheuren (albedo + emissive),
   waterrimpels voor het calderameer en zachte rook/as-deeltjes.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.VolcanoNoise;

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
        const ridge = N.ridged2D(u, v, 4);
        const micro = N.fbm2D(u * 2.7 + 13.1, v * 2.7 - 7.3, 3) * 0.5 + 0.5;
        const val = Math.floor(N.clamp((ridge * 0.62 + micro * 0.38) * 255, 0, 255));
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
    tex.repeat.set(6, 6);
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
        const v = (y / size) * 14.0;
        const band = Math.sin(v * Math.PI * 2 + N.noise2D(u * 1.4, v * 0.4) * 1.2) * 0.5 + 0.5;
        const grain = N.fbm2D(u * 4.2 + 5.1, v * 2.8 + 9.4, 3) * 0.5 + 0.5;
        const val = Math.floor(N.clamp((band * 0.42 + grain * 0.58) * 255, 0, 255));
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
    tex.repeat.set(3, 2);
    tex.needsUpdate = true;
    return tex;
  }

  /**
   * Diepe, vloeiende magmatextuur (512x512, naadloos/periodiek via cos/sin warping)
   * met rijke donkerrode stromingsbanden en warme oranje-gouden aderen (geen felle neonvlekken).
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

        // Periodieke domein-warping voor zijdezachte naadloze herhaling
        const wx = Math.cos(ax) * 1.45 + Math.sin(ay * 2.0) * 0.55;
        const wy = Math.sin(ax) * 1.45 + Math.cos(ay) * 1.45;
        const warp1 = N.fbm2D(wx * 1.6 + 4.2, wy * 1.6 - 1.7, 4);
        const warp2 = N.fbm2D(wx * 2.4 - 2.8 + warp1 * 1.2, wy * 2.4 + 3.5 + warp1 * 1.1, 3);

        // Organische gloei-aderen (dunner en natuurlijker dan grote gele vlekken)
        const ridge = 1.0 - Math.abs(warp2);
        const vein = Math.pow(N.clamp(ridge, 0, 1), 2.8);
        const baseHeat = N.clamp(0.42 + warp1 * 0.34 + vein * 0.56, 0, 1);

        let r, g, b;
        if (baseHeat < 0.36) {
          // Donker kersenrood / half gestolde magmakorst
          const t = baseHeat / 0.36;
          r = N.lerp(64, 132, t);
          g = N.lerp(16, 26, t);
          b = N.lerp(14, 15, t);
        } else if (baseHeat < 0.72) {
          // Rijk gesmolten vermiljoen-oranje
          const t = (baseHeat - 0.36) / 0.36;
          r = N.lerp(132, 218, t);
          g = N.lerp(26, 78, t);
          b = N.lerp(15, 18, t);
        } else {
          // Warme goudoranje gloeikern (zacht en realistisch, niet spierwit)
          const t = (baseHeat - 0.72) / 0.28;
          r = N.lerp(218, 250, t);
          g = N.lerp(78, 168, t);
          b = N.lerp(18, 62, t);
        }

        const idx = (y * size + x) * 4;
        cData[idx] = Math.floor(r);
        cData[idx + 1] = Math.floor(g);
        cData[idx + 2] = Math.floor(b);
        cData[idx + 3] = 255;

        const bv = Math.floor(N.clamp((0.55 + warp1 * 0.25 - vein * 0.32) * 255, 0, 255));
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
   * Realistische oppervlakte-lava (512x512): donkere, ruwe gestolde basaltkorst
   * met smalle, vertakte gloeiende scheuren (albedo + emissive + bump).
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
        // Duidelijke donkere gestolde lavawallen aan de zijkanten + helder gloeiend middenkanaal met donkere schotsen
        const distFromCenter = Math.abs(u * 2.0 - 1.0); // 0 in het midden, 1 aan de rand
        const channelMask = 1.0 - N.smoothstep(0.32, 0.82, distFromCenter);
        const sx = u * 5.2;
        const sy = Math.cos(ay) * 2.1;
        const sz = Math.sin(ay) * 2.1;

        const crustNoise = N.fbm2D(sx * 1.4 + sy * 0.9, sz * 1.8 + sx * 0.6, 4);
        const ropyFold = Math.sin((v * 11.0 + Math.pow(u - 0.5, 2) * 5.5 + crustNoise * 0.9) * Math.PI * 2);
        const crustPlate = N.fbm2D(sx * 1.8 + 7.2 + crustNoise * 0.7, sy * 1.6 - sz * 1.5, 3) * 0.5 + 0.5;

        // In het middenkanaal stroomt heldere gloeiende lava met donkere drijvende korstschotsen;
        // aan de zijkanten overheerst donkere, ruwe gestolde basaltkorst met fijne scheurtjes.
        const moltenCore = channelMask * N.smoothstep(0.26, 0.72, 1.0 - crustPlate * 0.65 + ropyFold * 0.22);
        const sideCrack = (1.0 - channelMask) * N.smoothstep(0.74, 0.96, 1.0 - Math.abs(crustNoise)) * 0.65;
        const glow = N.clamp(Math.max(moltenCore, sideCrack), 0, 1);

        // Donkere ruwe lavakorst -> vurig rood-oranje -> goudoranje kern
        const rockTone = N.clamp(0.12 + (crustNoise * 0.5 + 0.5) * 0.11 + ropyFold * 0.025, 0.08, 0.25);
        const ar = N.lerp(rockTone * 1.08, 0.98, glow);
        const ag = N.lerp(rockTone * 0.96, 0.46, Math.pow(glow, 1.1));
        const ab = N.lerp(rockTone * 0.95, 0.12, Math.pow(glow, 1.6));

        const idx = (y * size + x) * 4;
        aData[idx] = Math.floor(ar * 255);
        aData[idx + 1] = Math.floor(ag * 255);
        aData[idx + 2] = Math.floor(ab * 255);
        aData[idx + 3] = 255;

        // Emissive map: korst is donker (0), het vloeibare middenkanaal gloeit rijk oranje-goud
        const er = glow > 0.08 ? N.lerp(0.08, 1.0, glow) : 0;
        const eg = glow > 0.08 ? N.lerp(0.02, 0.62, Math.pow(glow, 1.25)) : 0;
        const eb = glow > 0.08 ? N.lerp(0.0, 0.18, Math.pow(glow, 2.0)) : 0;
        eData[idx] = Math.floor(er * 255);
        eData[idx + 1] = Math.floor(eg * 255);
        eData[idx + 2] = Math.floor(eb * 255);
        eData[idx + 3] = 255;

        // Bump: donkere korstwallen en drijvende schotsen liggen hoger dan het hete middenkanaal
        const bv = Math.floor(N.clamp((0.72 + ropyFold * 0.14 + crustNoise * 0.16 - glow * 0.48) * 255, 0, 255));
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

  /**
   * Realistische 2D-isotrope textuur voor de lavaprop en lava-ophoping in de kraterkom:
   * 82% ruwe, donkere gestolde andesiet/basaltkorst (polygonale schotsen) met
   * smalle, diep gloeiende rood-oranje barsten ertussen (geen tijgerstrepen).
   */
  function createCraterDomeTextures() {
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
      const v = (y / size) * 6.5;
      for (let x = 0; x < size; x++) {
        const u = (x / size) * 6.5;

        // Realistische donkere basalt-/andesiet-rotsplaten met heel smalle gloeiende scheuren
        const warpX = N.fbm2D(u * 0.75 + 1.3, v * 0.75 - 2.1, 3) * 1.1;
        const warpY = N.fbm2D(u * 0.75 - 3.4, v * 0.75 + 4.2, 3) * 1.1;
        const n1 = Math.abs(N.fbm2D(u + warpX, v + warpY, 4));
        const n2 = Math.abs(N.fbm2D(u * 1.9 - warpY + 5.1, v * 1.9 + warpX - 1.7, 3));
        const grain = N.fbm2D(u * 5.2 + 8.2, v * 5.2 - 3.9, 3) * 0.5 + 0.5;

        // Smalle, scherpe barsten (~12% van het oppervlak, 88% ruwe donkere rots!)
        const crack1 = 1.0 - N.smoothstep(0.0, 0.042, n1);
        const crack2 = (1.0 - N.smoothstep(0.0, 0.032, n2)) * 0.55;
        const crack = N.clamp(Math.max(crack1, crack2), 0, 1);

        // Diepe matte vulkanische basaltkorst (donker houtskoolgrijs)
        const rockBase = N.clamp(0.11 + grain * 0.11 + Math.min(n1, 0.45) * 0.14, 0.08, 0.27);
        const ar = N.lerp(rockBase * 1.03, 0.92, crack);
        const ag = N.lerp(rockBase * 0.98, 0.34, crack);
        const ab = N.lerp(rockBase * 0.97, 0.08, crack);

        const idx = (y * size + x) * 4;
        aData[idx] = Math.floor(ar * 255);
        aData[idx + 1] = Math.floor(ag * 255);
        aData[idx + 2] = Math.floor(ab * 255);
        aData[idx + 3] = 255;

        // Emissive: rotskorst is 100% zwart (0), alleen in de diepste smalle spleet gloeit oranje-rood
        const er = crack > 0.14 ? N.lerp(0.0, 1.0, (crack - 0.14) / 0.86) : 0;
        const eg = crack > 0.14 ? N.lerp(0.0, 0.42, Math.pow((crack - 0.14) / 0.86, 1.45)) : 0;
        const eb = crack > 0.14 ? N.lerp(0.0, 0.08, Math.pow((crack - 0.14) / 0.86, 2.2)) : 0;
        eData[idx] = Math.floor(er * 255);
        eData[idx + 1] = Math.floor(eg * 255);
        eData[idx + 2] = Math.floor(eb * 255);
        eData[idx + 3] = 255;

        // Bump: hoge ruwe basaltplaten, diep ingesneden barsten
        const bv = Math.floor(N.clamp((0.66 + grain * 0.28 - crack * 0.62) * 255, 0, 255));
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
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.encoding = THREE.sRGBEncoding;
    map.needsUpdate = true;

    const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
    emissiveMap.wrapS = THREE.RepeatWrapping;
    emissiveMap.wrapT = THREE.RepeatWrapping;
    emissiveMap.encoding = THREE.sRGBEncoding;
    emissiveMap.needsUpdate = true;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.needsUpdate = true;

    return { map: map, emissiveMap: emissiveMap, bumpMap: bumpMap };
  }

  /**
   * 100% naadloze, zacht golvende waterrimpel-bumptextuur (512x512).
   * Gebruikt puur organische toroïdale fBM-ruis zonder gekruiste sinus-rasters,
   * zodat er nooit vierkante tegels of witte blokjes in het zonlicht ontstaan.
   */
  function createWaterBumpTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const TAU = Math.PI * 2;

    for (let y = 0; y < size; y++) {
      const ay = (y / size) * TAU;
      const cy = Math.cos(ay);
      const sy = Math.sin(ay);
      for (let x = 0; x < size; x++) {
        const ax = (x / size) * TAU;
        const cx = Math.cos(ax);
        const sx = Math.sin(ax);

        // Organische, 100% naadloze waterbeweging op twee verschillende schalen (geen rasterpatroon!)
        const n1 = N.fbm2D(cx * 1.9 + sy * 0.9 + 2.4, sx * 1.9 + cy * 1.9 - 1.3, 4);
        const n2 = N.fbm2D(cx * 3.6 - cy * 1.7 - 4.1, sy * 3.6 + sx * 1.5 + 3.2, 3);
        const n3 = N.fbm2D(sx * 6.2 + cy * 3.1 + 7.0, cx * 6.2 - sy * 3.1 - 2.6, 2);

        const h = 0.5 + n1 * 0.24 + n2 * 0.14 + n3 * 0.06;
        const val = Math.floor(N.clamp(h * 255, 0, 255));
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
    tex.repeat.set(2.5, 2.5);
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
    grad.addColorStop(0.42, 'rgba(255,255,255,0.72)');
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

  /**
   * 3D-geschaduwde bloemkool-aswolktextuur (256x256):
   * Lichte zonbeschenen rand linksboven en diepe donkere roet-schaduw rechtsonder,
   * waardoor de eruptiekolom veel krachtiger afsteekt tegen de heldere lucht.
   */
  function createAshCloudTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const half = size * 0.5;

    // 7 overlappende bloemkoollobben met eigen 3D-bolschaduw
    const lobes = [
      { x: 0.0,   y: 0.0,   r: 0.54 },
      { x: -0.26, y: -0.18, r: 0.36 },
      { x: 0.28,  y: -0.14, r: 0.35 },
      { x: -0.28, y: 0.22,  r: 0.34 },
      { x: 0.26,  y: 0.24,  r: 0.35 },
      { x: 0.02,  y: -0.32, r: 0.32 },
      { x: -0.04, y: 0.30,  r: 0.30 }
    ];

    for (let py = 0; py < size; py++) {
      const ny = (py - half) / half;
      for (let px = 0; px < size; px++) {
        const nx = (px - half) / half;

        const turb = N.fbm2D(nx * 3.8 + 4.2, ny * 3.8 - 2.7, 4);
        const fine = N.ridged2D(nx * 6.5 - 1.3, ny * 6.5 + 3.1, 3);

        let maxDensity = 0.0;
        let shadeAccum = 0.0;
        let weightSum = 0.0;

        for (let i = 0; i < lobes.length; i++) {
          const lb = lobes[i];
          const dx = nx - lb.x;
          const dy = ny - lb.y;
          const d = Math.hypot(dx, dy) / lb.r + turb * 0.20;
          if (d < 1.0) {
            const dens = Math.pow(1.0 - d * d, 0.72);
            if (dens > maxDensity) maxDensity = dens;
            // Belichting van linksboven (-0.6, -0.7), diepe schaduw rechtsonder
            const lit = N.clamp(0.58 - (dx / lb.r) * 0.36 - (dy / lb.r) * 0.42 + (fine - 0.5) * 0.28, 0.16, 1.0);
            shadeAccum += lit * dens;
            weightSum += dens;
          }
        }

        const alpha = N.clamp(N.smoothstep(0.06, 0.55, maxDensity) * 0.96, 0, 1);
        const shade = weightSum > 0.001 ? shadeAccum / weightSum : 0.4;
        // Sterk contrast tussen heldere bloemkoolkop en donkere onderkant (zoals Mount St. Helens!)
        const lum = Math.floor(N.clamp((0.26 + shade * 0.72) * 255, 0, 255));

        const idx = (py * size + px) * 4;
        data[idx] = lum;
        data[idx + 1] = Math.floor(lum * 0.99);
        data[idx + 2] = Math.floor(lum * 0.98);
        data[idx + 3] = Math.floor(alpha * 255);
      }
    }

    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  global.VolcanoTextures = {
    createRockBumpTexture: createRockBumpTexture,
    createStrataBumpTexture: createStrataBumpTexture,
    createMagmaTextures: createMagmaTextures,
    createLavaFlowTextures: createLavaFlowTextures,
    createCraterDomeTextures: createCraterDomeTextures,
    createWaterBumpTexture: createWaterBumpTexture,
    createSoftParticleTexture: createSoftParticleTexture,
    createPlumePuffTexture: createPlumePuffTexture,
    createAshCloudTexture: createAshCloudTexture
  };
})(window);
