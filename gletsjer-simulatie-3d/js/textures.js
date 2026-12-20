/* Procedural High-Resolution PBR Textures for Alpine Rock, Snow, Firn, Glacier Ice, Moraine & Strata */
window.GlacierSim = window.GlacierSim || {};

(function (GS) {
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function configureRepeat(tex, rx, ry) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }

  function createAlpineRockTextures() {
    // Authentic Aletschgletsjer (Aar Massif) crystalline surface rock:
    // Central Aar Granite & Altkristallin Gneiss — blocky facets, fine salt-and-pepper mineral grain,
    // subtle steeply-sheared metamorphic foliation & natural Alpine joints (no artificial sine-wave stripes)
    const size = 512;
    const albedoCanvas = makeCanvas(size, size);
    const bumpCanvas = makeCanvas(size, size);
    const actx = albedoCanvas.getContext('2d');
    const bctx = bumpCanvas.getContext('2d');

    const aImg = actx.createImageData(size, size);
    const bImg = bctx.createImageData(size, size);
    const N = GS.createNoise(104729);
    const TAU = Math.PI * 2;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        // Seamless 4D torus coordinates for zero-seam tiling
        const u = x / size;
        const v = y / size;
        const cx = Math.cos(u * TAU);
        const sx = Math.sin(u * TAU);
        const cy = Math.cos(v * TAU);
        const sy = Math.sin(v * TAU);

        // Broad crystalline granite mass & subtle gneiss foliation warp
        const macro = N.fbm(cx * 1.9 + cy * 0.6, sx * 1.9 + sy * 0.6, 4) * 0.5 + 0.5;
        const warp = N.fbm(cx * 3.1 - sy * 1.3 + 4.2, sx * 3.1 + cy * 1.3 - 2.1, 3);

        // Steeply sheared metamorphic gneiss streaks (organic domain-warped bands, never regular corduroy)
        const gneiss = N.fbm(
          cx * 4.4 + cy * 2.1 + warp * 1.35,
          sx * 4.4 - sy * 2.1 + warp * 1.15,
          4
        ) * 0.5 + 0.5;

        // Angular granite slab facets & tectonic rock joints (klieven)
        const ridgeA = N.ridged(cx * 3.2 + warp * 0.7 + 7.3, sx * 3.2 + cy * 1.9, 4);
        const ridgeB = N.ridged(cy * 4.8 - warp * 0.6 - 3.4, sy * 4.8 + sx * 1.8, 3);
        const jointCrease = Math.max(0, (ridgeA - 0.78) / 0.22) * 0.55 + Math.max(0, (ridgeB - 0.82) / 0.18) * 0.45;

        // Salt-and-pepper crystalline granite grain (pale quartz/feldspar + dark biotite mica specks)
        const grain = N.noise2D(cx * 22.0 + cy * 11.0, sx * 22.0 + sy * 11.0) * 0.5 + 0.5;
        const speckle = grain > 0.78 ? 0.12 : grain < 0.20 ? -0.14 : (grain - 0.5) * 0.12;

        const shade = Math.min(
          1,
          Math.max(0, macro * 0.34 + gneiss * 0.26 + ridgeA * 0.24 + ridgeB * 0.16 - jointCrease * 0.22 + speckle)
        );
        const idx = (y * size + x) * 4;

        // Silvery neutral Aar granite base (high brightness so vertex colors tint snow, meadow & dark amphibolite cleanly)
        const r = Math.floor(182 + shade * 68);
        const g = Math.floor(184 + shade * 67);
        const b = Math.floor(188 + shade * 65);

        aImg.data[idx] = r;
        aImg.data[idx + 1] = g;
        aImg.data[idx + 2] = b;
        aImg.data[idx + 3] = 255;

        const bh = Math.floor(
          Math.min(255, Math.max(0, (ridgeA * 0.45 + gneiss * 0.25 + grain * 0.30 - jointCrease * 0.38) * 255))
        );
        bImg.data[idx] = bh;
        bImg.data[idx + 1] = bh;
        bImg.data[idx + 2] = bh;
        bImg.data[idx + 3] = 255;
      }
    }

    actx.putImageData(aImg, 0, 0);
    bctx.putImageData(bImg, 0, 0);

    const map = configureRepeat(new THREE.CanvasTexture(albedoCanvas), 9, 11);
    const bumpMap = configureRepeat(new THREE.CanvasTexture(bumpCanvas), 9, 11);
    return { map, bumpMap };
  }

  function createGlacierIceTextures() {
    const size = 512;
    const albedoCanvas = makeCanvas(size, size);
    const bumpCanvas = makeCanvas(size, size);
    const actx = albedoCanvas.getContext('2d');
    const bctx = bumpCanvas.getContext('2d');

    const aImg = actx.createImageData(size, size);
    const bImg = bctx.createImageData(size, size);
    const N = GS.createNoise(88123);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;

        // Subtle longitudinal flow ogives (curved bands) + smooth snow-ice crystalline grain
        const flowBand = Math.sin((v * 6.0 + Math.cos(u * Math.PI * 2) * 0.45) * Math.PI * 2) * 0.5 + 0.5;
        const grain = N.fbm(u * 8, v * 8, 4) * 0.5 + 0.5;
        const crackNoise = N.ridged(u * 4.5, v * 9.0, 3);
        const crack = crackNoise > 0.86 ? (crackNoise - 0.86) / 0.14 : 0.0;

        const idx = (y * size + x) * 4;

        // Luminous Alpine snow-ice surface with soft glacial cyan streaks
        const r = Math.floor(224 + grain * 24 - flowBand * 14 - crack * 62);
        const g = Math.floor(239 + grain * 14 - flowBand * 8 - crack * 26);
        const b = Math.floor(250 + grain * 5 - crack * 6);

        aImg.data[idx] = Math.max(115, Math.min(255, r));
        aImg.data[idx + 1] = Math.max(175, Math.min(255, g));
        aImg.data[idx + 2] = Math.max(220, Math.min(255, b));
        aImg.data[idx + 3] = 255;

        const bh = Math.floor(Math.max(0, Math.min(255, (0.72 + grain * 0.22 - crack * 0.45) * 255)));
        bImg.data[idx] = bh;
        bImg.data[idx + 1] = bh;
        bImg.data[idx + 2] = bh;
        bImg.data[idx + 3] = 255;
      }
    }

    actx.putImageData(aImg, 0, 0);
    bctx.putImageData(bImg, 0, 0);

    const map = configureRepeat(new THREE.CanvasTexture(albedoCanvas), 4, 9);
    const bumpMap = configureRepeat(new THREE.CanvasTexture(bumpCanvas), 4, 9);
    return { map, bumpMap };
  }

  function createMoraineTexture() {
    const size = 512;
    const c = makeCanvas(size, size);
    const b = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    const bctx = b.getContext('2d');
    const N = GS.createNoise(51923);

    // Base gritty glacial till
    ctx.fillStyle = '#6c665d';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    // Thousands of angular unsorted glacial clasts (till / keileem / puin)
    for (let i = 0; i < 4200; i++) {
      const px = N.rand() * size;
      const py = N.rand() * size;
      const rad = 1.2 + Math.pow(N.rand(), 2.4) * 11;
      const tone = Math.floor(65 + N.rand() * 110);
      const warm = Math.floor((N.rand() - 0.5) * 22);
      ctx.fillStyle = `rgb(${tone + warm}, ${tone + Math.floor(warm * 0.5)}, ${tone - 6})`;
      ctx.beginPath();
      ctx.ellipse(px, py, rad, rad * (0.55 + N.rand() * 0.45), N.rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();

      const bv = Math.floor(110 + N.rand() * 145);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.beginPath();
      bctx.ellipse(px, py, rad, rad * 0.7, N.rand() * Math.PI, 0, Math.PI * 2);
      bctx.fill();
    }

    const map = configureRepeat(new THREE.CanvasTexture(c), 8, 8);
    const bumpMap = configureRepeat(new THREE.CanvasTexture(b), 8, 8);
    return { map, bumpMap };
  }

  function createGeologicalStrataTexture() {
    // Authentic Aletschgletsjer bedrock (Aar Massif):
    // Massive speckled Central Aar Granite & Granodiorite interleaved with steeply-dipping
    // Altkristallin Gneiss foliation, dark biotite/amphibolite shear bands, pale quartz veins & Alpine joints
    const w = 1024;
    const h = 512;
    const c = makeCanvas(w, h);
    const b = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const bctx = b.getContext('2d');
    const N = GS.createNoise(31415);
    const TAU = Math.PI * 2;

    const img = ctx.createImageData(w, h);
    const bImg = bctx.createImageData(w, h);

    // Aar Massif crystalline lithologies (silvery granite, warm orthogneiss, biotite gneiss, dark amphibolite)
    const colGraniteLight = [146, 148, 150]; // Licht Centraal Aaregraniet (kwarts & veldspaat)
    const colGraniteMid   = [116, 119, 123]; // Massief graniet / granodioriet
    const colGneissWarm   = [128, 122, 114]; // Verweerde orthogneis
    const colBiotiteDark  = [82, 87, 94];    // Biotiet-gneis / glimmerrijke band
    const colAmphibolite  = [56, 61, 68];    // Donkere amfiboliet-insluiting

    function mixCol(a, bCol, t) {
      return [
        a[0] + (bCol[0] - a[0]) * t,
        a[1] + (bCol[1] - a[1]) * t,
        a[2] + (bCol[2] - a[2]) * t
      ];
    }

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const v = y / h; // 0 = top (shallow weathered rock), 1 = bottom (deep crystalline basement)

        // Horizontally seamless coordinates so walls never show vertical seams or periodic sine humps
        const cx = Math.cos(u * TAU);
        const sx = Math.sin(u * TAU);

        // Large-scale crystalline pluton vs metamorphic gneiss zones
        const plutonMask = N.fbm(cx * 1.4 + 2.1, sx * 1.4 + v * 1.6, 4) * 0.5 + 0.5;
        const shearWarp = N.fbm(cx * 2.6 - 1.3, sx * 2.6 + v * 2.4 + 4.7, 4);

        // Steeply tilted Alpine gneiss foliation (~55-65 deg dip, characteristic of the Aar Massif)
        const dipCoord = u * 3.0 + v * 1.55 + shearWarp * 0.42;
        const folNoise = N.fbm(
          Math.cos(dipCoord * TAU) * 1.6 + cx * 0.8,
          Math.sin(dipCoord * TAU) * 1.6 + v * 2.8,
          4
        ) * 0.5 + 0.5;
        const fineFol = N.fbm(
          cx * 5.2 + v * 3.8 + shearWarp * 1.8,
          sx * 5.2 - v * 2.4 + shearWarp * 1.5,
          3
        ) * 0.5 + 0.5;

        // Occasional dark amphibolite / biotite-schist lenses sheared inside the gneiss
        const lensField = N.ridged(cx * 2.4 + v * 1.9 + shearWarp * 0.9, sx * 2.4 + v * 2.6, 3);
        const amphibAmt = lensField > 0.78 ? Math.pow((lensField - 0.78) / 0.22, 1.4) * 0.72 : 0.0;

        // Natural crystalline fracture / blocky joint shading
        const blockFacet = N.ridged(cx * 3.8 + 5.1, sx * 3.8 + v * 4.2, 3);

        // Salt-and-pepper granite mineral crystals (quartz, feldspar, dark biotite)
        const crystal = N.noise2D(cx * 36.0 + v * 18.0, sx * 36.0 + v * 48.0) * 0.5 + 0.5;
        const fineGrain = (N.noise2D(x * 0.24, y * 0.24) * 0.5 + 0.5) * 16 - 8;
        const speckle = crystal > 0.80 ? 14 : crystal < 0.19 ? -15 : 0;

        // Blend lithologies organically: massive granite zones vs foliated gneiss zones
        let baseCol = mixCol(colGraniteMid, colGraniteLight, Math.min(1, Math.max(0, plutonMask * 0.75 + fineFol * 0.25)));
        const warmMix = Math.min(1, Math.max(0, (folNoise - 0.35) * 1.4)) * (1.0 - v * 0.35);
        baseCol = mixCol(baseCol, colGneissWarm, warmMix * 0.52);

        const gneissDarkMix = Math.min(1, Math.max(0, (0.52 - folNoise) * 1.9)) * (0.45 + (1.0 - plutonMask) * 0.55);
        baseCol = mixCol(baseCol, colBiotiteDark, gneissDarkMix * 0.78);
        baseCol = mixCol(baseCol, colAmphibolite, amphibAmt);

        // Subtle weathering crust near top surface + natural depth darkening into the massif
        const shallowWeather = Math.max(0, 1.0 - v / 0.14) * 0.15;
        const depthShade = 1.0 - v * 0.26 + shallowWeather;
        const facetLight = (blockFacet - 0.5) * 14;

        const idx = (y * w + x) * 4;
        img.data[idx]     = Math.max(24, Math.min(235, (baseCol[0] + fineGrain + speckle + facetLight) * depthShade));
        img.data[idx + 1] = Math.max(26, Math.min(235, (baseCol[1] + fineGrain + speckle + facetLight) * depthShade));
        img.data[idx + 2] = Math.max(28, Math.min(238, (baseCol[2] + fineGrain + speckle + facetLight) * depthShade));
        img.data[idx + 3] = 255;

        const bv = Math.max(0, Math.min(255, Math.floor((blockFacet * 0.45 + folNoise * 0.25 + crystal * 0.30) * 255)));
        bImg.data[idx] = bv;
        bImg.data[idx + 1] = bv;
        bImg.data[idx + 2] = bv;
        bImg.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    bctx.putImageData(bImg, 0, 0);

    // Subtle Alpine tectonic joints (klieven) & delicate pale quartz veins (characteristic of Aar granite/gneiss)
    const jointRng = GS.createNoise(42719);
    for (let j = 0; j < 18; j++) {
      const startX = jointRng.rand() * w;
      const startY = jointRng.rand() * h * 0.35;
      const isQuartz = j % 5 === 0;
      const slopeX = (isQuartz ? -0.45 : -0.62) + (jointRng.rand() - 0.5) * 0.45;
      const len = h * (0.35 + jointRng.rand() * 0.72);
      const steps = 16;

      ctx.beginPath();
      bctx.beginPath();
      let px = startX;
      let py = startY;
      ctx.moveTo(px, py);
      bctx.moveTo(px, py);
      for (let s = 1; s <= steps; s++) {
        const dt = len / steps;
        px += slopeX * dt + (jointRng.rand() - 0.5) * 9;
        py += dt;
        ctx.lineTo(px, py);
        bctx.lineTo(px, py);
      }

      if (isQuartz) {
        ctx.strokeStyle = 'rgba(218, 222, 226, 0.25)';
        ctx.lineWidth = 1.4 + jointRng.rand() * 1.3;
        ctx.stroke();
        bctx.strokeStyle = 'rgba(210, 210, 210, 0.35)';
        bctx.lineWidth = 2;
        bctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(26, 31, 38, 0.24)';
        ctx.lineWidth = 1.1 + jointRng.rand() * 1.1;
        ctx.stroke();
        bctx.strokeStyle = 'rgba(40, 40, 40, 0.42)';
        bctx.lineWidth = 2;
        bctx.stroke();
      }
    }

    const map = new THREE.CanvasTexture(c);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.ClampToEdgeWrapping;
    map.anisotropy = 8;

    const bumpMap = new THREE.CanvasTexture(b);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.ClampToEdgeWrapping;
    bumpMap.anisotropy = 8;
    return { map, bumpMap };
  }
  function createFirnCrossSectionTexture() {
    // Detailed cross-section texture: Top = fresh white Sneeuw -> Middle = granular blue-white Firn -> Bottom = dense crystalline blue Gletsjerijs
    const w = 512;
    const h = 512;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const N = GS.createNoise(9973);

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.00, '#ffffff'); // Verse sneeuw
    grad.addColorStop(0.22, '#f1f7fc'); // Samengepakte sneeuw
    grad.addColorStop(0.28, '#dbeefe'); // Overgang naar firn
    grad.addColorStop(0.56, '#9fd3f7'); // Firn (korrelig)
    grad.addColorStop(0.64, '#54aee8'); // Overgang naar gletsjerijs
    grad.addColorStop(0.88, '#1e78be'); // Gletsjerijs
    grad.addColorStop(1.00, '#124e82'); // Basaal drukijs met gruis
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Annual snow/firn accumulation bands
    for (let i = 0; i < 24; i++) {
      const y = (i / 24) * h;
      ctx.strokeStyle = i < 7 ? 'rgba(180,210,235,0.45)' : i < 15 ? 'rgba(100,165,215,0.42)' : 'rgba(10,45,82,0.35)';
      ctx.lineWidth = i < 7 ? 2.5 : 1.5;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const wave = Math.sin(x * 0.03 + i * 0.7) * 4;
        if (x === 0) ctx.moveTo(x, y + wave);
        else ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }

    // Granular firn crystals in middle zone & trapped air bubbles in ice
    for (let i = 0; i < 1800; i++) {
      const x = N.rand() * w;
      const y = N.rand() * h;
      const v = y / h;
      if (v > 0.22 && v < 0.65) {
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(x, y, 1.2 + N.rand() * 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (v >= 0.65 && v < 0.94) {
        ctx.fillStyle = 'rgba(220,245,255,0.28)';
        ctx.beginPath();
        ctx.ellipse(x, y, 3.0, 1.0, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (v >= 0.92) {
        // Basal debris / grondmorene fragments
        ctx.fillStyle = 'rgba(65,60,55,0.65)';
        ctx.fillRect(x, y, 3 + N.rand() * 4, 2 + N.rand() * 3);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 8;
    return tex;
  }

  function createWaterTexture() {
    const size = 512;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    const N = GS.createNoise(7731);

    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const streak = N.fbm(u * 14, v * 4.5, 4) * 0.5 + 0.5;
        const foam = N.ridged(u * 10, v * 5.0, 3);
        const f = foam > 0.72 ? (foam - 0.72) / 0.28 : 0;

        const idx = (y * size + x) * 4;
        // Glacial milk turquoise water with frothy white rapids
        img.data[idx] = Math.min(255, Math.floor(38 + streak * 48 + f * 185));
        img.data[idx + 1] = Math.min(255, Math.floor(148 + streak * 55 + f * 95));
        img.data[idx + 2] = Math.min(255, Math.floor(182 + streak * 45 + f * 65));
        img.data[idx + 3] = 235;
      }
    }
    ctx.putImageData(img, 0, 0);
    return configureRepeat(new THREE.CanvasTexture(c), 2, 10);
  }

  function createSnowParticleTexture() {
    const size = 64;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(235,248,255,0.85)');
    g.addColorStop(1, 'rgba(220,242,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(c);
  }

  GS.Textures = {
    init() {
      const rock = createAlpineRockTextures();
      const ice = createGlacierIceTextures();
      const moraine = createMoraineTexture();
      const strata = createGeologicalStrataTexture();
      return {
        rockMap: rock.map,
        rockBump: rock.bumpMap,
        iceMap: ice.map,
        iceBump: ice.bumpMap,
        moraineMap: moraine.map,
        moraineBump: moraine.bumpMap,
        strataMap: strata.map,
        strataBump: strata.bumpMap,
        firnCrossMap: createFirnCrossSectionTexture(),
        waterMap: createWaterTexture(),
        snowParticleMap: createSnowParticleTexture()
      };
    }
  };
})(window.GlacierSim);
