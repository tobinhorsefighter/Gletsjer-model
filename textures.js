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
    const size = 512;
    const albedoCanvas = makeCanvas(size, size);
    const bumpCanvas = makeCanvas(size, size);
    const actx = albedoCanvas.getContext('2d');
    const bctx = bumpCanvas.getContext('2d');

    const aImg = actx.createImageData(size, size);
    const bImg = bctx.createImageData(size, size);
    const N = GS.createNoise(104729);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        // Seamless tiling via domain warp
        const u = x / size;
        const v = y / size;
        const nx = Math.cos(u * Math.PI * 2) * 2.2;
        const ny = Math.sin(u * Math.PI * 2) * 2.2;
        const nz = Math.cos(v * Math.PI * 2) * 2.2;
        const nw = Math.sin(v * Math.PI * 2) * 2.2;

        const base = N.fbm(nx + nz * 0.4, ny + nw * 0.4, 5) * 0.5 + 0.5;
        const detail = N.ridged(nx * 2.8 + 4.1, ny * 2.8 + nw * 1.4, 4);
        const strata = Math.sin((v * 14.0 + base * 2.5) * Math.PI * 2) * 0.5 + 0.5;
        const micro = N.noise2D(x * 0.19, y * 0.19) * 0.5 + 0.5;

        const shade = Math.min(1, Math.max(0, base * 0.48 + detail * 0.34 + strata * 0.1 + micro * 0.08));
        const idx = (y * size + x) * 4;

        // Neutral bright granite-grey so vertex colors can tint snow, grass, scree, dark slate cleanly
        const r = Math.floor(175 + shade * 78);
        const g = Math.floor(176 + shade * 76);
        const b = Math.floor(180 + shade * 74);

        aImg.data[idx] = r;
        aImg.data[idx + 1] = g;
        aImg.data[idx + 2] = b;
        aImg.data[idx + 3] = 255;

        const bh = Math.floor(Math.min(255, Math.max(0, (detail * 0.65 + micro * 0.35) * 255)));
        bImg.data[idx] = bh;
        bImg.data[idx + 1] = bh;
        bImg.data[idx + 2] = bh;
        bImg.data[idx + 3] = 255;
      }
    }

    actx.putImageData(aImg, 0, 0);
    bctx.putImageData(bImg, 0, 0);

    const map = configureRepeat(new THREE.CanvasTexture(albedoCanvas), 12, 14);
    const bumpMap = configureRepeat(new THREE.CanvasTexture(bumpCanvas), 12, 14);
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
    const w = 1024;
    const h = 512;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const N = GS.createNoise(31415);

    const img = ctx.createImageData(w, h);
    const palette = [
      [88, 92, 98],   // Graniet / Gneis
      [112, 108, 101],// Kalksteen
      [74, 80, 88],   // Schist / Leisteen
      [126, 118, 106],// Zandsteen
      [62, 68, 76],   // Diep moedergesteente
      [96, 94, 92]    // Dolomiet
    ];

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const v = y / h;
        // Folded Alpine tectonic strata
        const fold = Math.sin(u * Math.PI * 4.0) * 0.08 + N.fbm(u * 5.0, v * 3.0, 4) * 0.09;
        const bandCoord = (v + fold) * 14.0;
        const bandIdx = Math.abs(Math.floor(bandCoord)) % palette.length;
        const nextIdx = (bandIdx + 1) % palette.length;
        const frac = bandCoord - Math.floor(bandCoord);
        const blend = frac > 0.85 ? (frac - 0.85) / 0.15 : 0;

        const c1 = palette[bandIdx];
        const c2 = palette[nextIdx];
        const grain = (N.noise2D(x * 0.15, y * 0.15) * 0.5 + 0.5) * 24 - 12;
        const depthDarken = 1.0 - v * 0.35;

        const idx = (y * w + x) * 4;
        img.data[idx] = Math.max(20, Math.min(255, ((c1[0] * (1 - blend) + c2[0] * blend) + grain) * depthDarken));
        img.data[idx + 1] = Math.max(20, Math.min(255, ((c1[1] * (1 - blend) + c2[1] * blend) + grain) * depthDarken));
        img.data[idx + 2] = Math.max(25, Math.min(255, ((c1[2] * (1 - blend) + c2[2] * blend) + grain) * depthDarken));
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Subtle geological bedding lines
    ctx.strokeStyle = 'rgba(20, 25, 32, 0.32)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 14; i++) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const u = x / w;
        const fold = Math.sin(u * Math.PI * 4.0) * 0.08 * h;
        const py = (i / 14) * h - fold;
        if (x === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 8;
    return tex;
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
      return {
        rockMap: rock.map,
        rockBump: rock.bumpMap,
        iceMap: ice.map,
        iceBump: ice.bumpMap,
        moraineMap: moraine.map,
        moraineBump: moraine.bumpMap,
        strataMap: createGeologicalStrataTexture(),
        firnCrossMap: createFirnCrossSectionTexture(),
        waterMap: createWaterTexture(),
        snowParticleMap: createSnowParticleTexture()
      };
    }
  };
})(window.GlacierSim);
