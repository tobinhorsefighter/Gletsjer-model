/* ==========================================================================
   js/textures.js — Procedurele PBR-texturen voor Stroomgebied van de Rijn 3D:
   - Hoogdetail terrein-oppervlak (albedo micro-structuur + reliëf bump)
   - Rijke geologische dwarsdoorsnede-texturen (gesteentelagen, plooiing,
     zandsteen, kalksteen, rivierklei, veen en grindkorrels + bump)
   - Stromend water normal/bump en zachte deeltjestexturen
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.RiverNoise;

  /**
   * Multi-schaal reliëf bump-textuur voor het landschapsoppervlak (512x512).
   */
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
        // Periodieke coördinaten via sin/cos voor naadloze tegeling
        const n1 = N.fbm2D(u * 10.0, v * 10.0, 4) * 0.5 + 0.5;
        const n2 = N.ridge2D(u * 18.0 + 4.3, v * 18.0 - 2.1, 3);
        const grain = N.noise2D(u * 54.0 + 11.4, v * 54.0 - 5.2) * 0.5 + 0.5;
        const val = Math.floor(N.clamp((n1 * 0.50 + n2 * 0.30 + grain * 0.20) * 255, 0, 255));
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
    tex.repeat.set(11, 7);
    tex.needsUpdate = true;
    return tex;
  }

  /**
   * Subtiele organische micro-structuur (albedo-vermenigvuldiging) voor de bodem:
   * geeft gras, rotsen en zandbanken een tactiele museummaquette-korrel zonder kleuren te verdonkeren.
   */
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
        const broad = N.fbm2D(u * 12.0 + 1.5, v * 12.0 + 3.2, 3);
        const fine = N.noise2D(u * 48.0 - 2.7, v * 48.0 + 8.4);
        const speck = N.hash2(x, y) - 0.5;
        // Rond 0.94 gecentreerd (218..255) zodat vertexColors helder en natuurlijk blijven
        const lum = N.clamp(0.935 + broad * 0.055 + fine * 0.038 + speck * 0.035, 0.78, 1.0);
        const r = Math.floor(lum * 255);
        const g = Math.floor(N.clamp(lum + 0.004, 0, 1) * 255);
        const b = Math.floor(N.clamp(lum - 0.008, 0, 1) * 255);
        const idx = (y * size + x) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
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

  /**
   * Hoogwaardige geologische dwarsdoorsnede-textuur (1024x512 albedo + bump)
   * voor de lange voor- en achterzijde (u = 0 Alpen -> u = 1 Noordzee, v = 0 top -> v = 1 basis):
   * - Links (Alpen): geplooide donkere gneis/graniet, kwartsaders & kalksteen
   * - Midden (Duitsland): gelaagde bontzandsteen, kalksteen met breuklijnen & leisteen
   * - Rechts (Nederland): dik Kwartair pakket van rivierzand, klei, donkere veenlagen & grind
   */
  function createStrataTextures() {
    const W = 1024;
    const H = 512;

    const colCanvas = document.createElement('canvas');
    colCanvas.width = W;
    colCanvas.height = H;
    const colCtx = colCanvas.getContext('2d');
    const colImg = colCtx.createImageData(W, H);
    const cData = colImg.data;

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = W;
    bumpCanvas.height = H;
    const bumpCtx = bumpCanvas.getContext('2d');
    const bumpImg = bumpCtx.createImageData(W, H);
    const bData = bumpImg.data;

    // Aardse geologische laagkleuren (museum-maquette palet)
    const palette = {
      humus:      [72, 68, 49],    // Donkere toplaag / graszode
      holoSand:   [198, 173, 125], // Warm holoceen rivierzand / oeverwal
      riverClay:  [112, 108, 92],  // Grijsgroene rivierklei
      peat:       [69, 55, 43],    // Donkerbruin Nederlands veen
      pleistGrav: [164, 145, 114], // Pleistoceen grof zand & grind
      sandstone:  [175, 138, 88],  // Warme oker bontzandsteen (Duitsland)
      limestone:  [154, 150, 138], // Lichtgrijze kalksteen
      shale:      [98, 102, 104],  // Donkergrijze leisteen
      alpineRock: [88, 93, 99],    // Kristallijn Alpengesteente (gneis/graniet)
      bedrock:    [62, 68, 74]     // Diep moedergesteente
    };

    function mixRGB(a, b, t) {
      const k = N.clamp(t, 0, 1);
      return [
        a[0] + (b[0] - a[0]) * k,
        a[1] + (b[1] - a[1]) * k,
        a[2] + (b[2] - a[2]) * k
      ];
    }

    for (let y = 0; y < H; y++) {
      const v = y / (H - 1); // 0 = oppervlak, 1 = onderkant blok

      for (let x = 0; x < W; x++) {
        const u = x / (W - 1); // 0 = Alpen, 1 = Noordzee

        // Regionale overgangsgewichten langs het Rijn-lengteprofiel
        const alpineW = 1.0 - N.smoothstep(0.18, 0.42, u);
        const deltaW = N.smoothstep(0.56, 0.80, u);

        // Natuurlijke golving van de gesteentelagen (sterkere plooiing in de Alpen, rustiger in NL)
        const foldAmp = N.lerp(0.085, 0.018, N.smoothstep(0.1, 0.72, u));
        const fold =
          Math.sin(u * Math.PI * 5.2 + 0.6) * foldAmp +
          Math.sin(u * Math.PI * 13.0 - 1.1) * foldAmp * 0.35 +
          N.fbm2D(u * 9.0 + 2.1, v * 4.5, 3) * 0.032;

        // Effectieve laagdiepte (met regionale verschuiving)
        const dv = v + fold;

        // 1. Bereken alle drie de regionale geologische pakketten en meng ze vloeiend (geen verticale naad!)
        let rgb;
        let layerEdge = 0;
        let grainStrength = 16;

        // Dunne donkere teelaarde / wortellaag direct aan de bovenrand
        if (v < 0.036 + N.noise2D(u * 26, 1.3) * 0.008) {
          rgb = palette.humus.slice();
          grainStrength = 10;
        } else {
          // A. Middenloop (Duitsland: bontzandsteen, kalksteen, leisteen, moedergesteente)
          let midRgb;
          let midEdge = 0;
          if (dv < 0.20) {
            midRgb = palette.sandstone;
            midEdge = Math.exp(-Math.pow((dv - 0.20) / 0.008, 2));
          } else if (dv < 0.37) {
            midRgb = palette.limestone;
            midEdge = Math.exp(-Math.pow((dv - 0.37) / 0.008, 2));
          } else if (dv < 0.52) {
            midRgb = palette.sandstone;
            midEdge = Math.exp(-Math.pow((dv - 0.52) / 0.009, 2));
          } else if (dv < 0.72) {
            midRgb = palette.shale;
            midEdge = Math.exp(-Math.pow((dv - 0.72) / 0.010, 2));
          } else {
            midRgb = palette.bedrock;
          }

          // B. Bovenloop (Alpen: geplooide metamorfe banden, kalksteen & graniet)
          const tilt = v * 0.72 + u * 0.65 + N.fbm2D(u * 11.0, v * 11.0, 4) * 0.11;
          const band = Math.sin(tilt * Math.PI * 7.5);
          let alpRgb;
          if (v < 0.18 + fold * 0.6) {
            alpRgb = mixRGB(palette.limestone, palette.alpineRock, 0.45);
          } else if (band > 0.35) {
            alpRgb = palette.limestone;
          } else if (band > -0.25) {
            alpRgb = palette.alpineRock;
          } else {
            alpRgb = palette.bedrock;
          }
          const alpEdge = Math.pow(1.0 - Math.min(1.0, Math.abs(band)), 5) * 0.65;

          // C. Benedenloop (Nederland: steeds dikker Kwartair pakket van zand, klei, veen & grind)
          const sd = v + N.noise2D(u * 14.0, v * 6.0) * 0.018;
          let sedRgb;
          let sedEdge = 0;
          let sedGrain = 18;
          if (sd < 0.14) {
            sedRgb = palette.holoSand;
            sedEdge = Math.exp(-Math.pow((sd - 0.14) / 0.008, 2));
          } else if (sd < 0.23) {
            sedRgb = palette.riverClay;
            sedEdge = Math.exp(-Math.pow((sd - 0.23) / 0.007, 2));
          } else if (sd < 0.31) {
            sedRgb = palette.peat;
            sedEdge = Math.exp(-Math.pow((sd - 0.31) / 0.007, 2));
          } else if (sd < 0.46) {
            sedRgb = palette.pleistGrav;
            sedGrain = 28;
            sedEdge = Math.exp(-Math.pow((sd - 0.46) / 0.009, 2));
          } else if (sd < 0.64) {
            sedRgb = palette.riverClay;
            sedEdge = Math.exp(-Math.pow((sd - 0.64) / 0.010, 2));
          } else if (sd < 0.80) {
            sedRgb = palette.shale;
            sedEdge = Math.exp(-Math.pow((sd - 0.80) / 0.012, 2));
          } else {
            sedRgb = palette.bedrock;
          }

          // Vloeiende overgang: Alpen -> Duitsland -> Nederland (natuurlijke wigvormige facies-overgang!)
          const alpBlend = N.smootherstep(0.0, 1.0, alpineW);
          const delBlend = N.smootherstep(0.0, 1.0, deltaW) * (1.0 - N.smoothstep(0.68, 0.88, v));

          rgb = mixRGB(midRgb, alpRgb, alpBlend);
          rgb = mixRGB(rgb, sedRgb, delBlend);

          layerEdge = N.lerp(midEdge, alpEdge, alpBlend);
          layerEdge = N.lerp(layerEdge, sedEdge, delBlend);
          grainStrength = N.lerp(N.lerp(17, 22, alpBlend), sedGrain, delBlend);
        }

        // 2. Fijne horizontale sediment-laminatie binnen elke laag
        const lamFreq = alpineW > 0.55 ? 55.0 : 92.0;
        const lamWave = Math.sin((dv * lamFreq + N.noise2D(u * 18.0, v * 28.0) * 1.4) * Math.PI);
        const microNoise = N.fbm2D(u * 42.0 + 7.1, v * 32.0 - 3.4, 3);
        const pebble = (N.hash2(x, y) - 0.5) * grainStrength;

        // 3. Subtiele verticale gesteentebreuken / voeglijnen in kalksteen en rots
        const crackNoise = Math.abs(N.noise2D(u * 24.0 + v * 3.5, v * 12.0 + 4.1));
        const crack = crackNoise < 0.032 && v > 0.08 && deltaW < 0.65 ? (1.0 - crackNoise / 0.032) * 0.55 : 0;

        // 4. Diepteschaduw naar de onderkant van het blok + contactschaduw aan bovenrand
        const depthShade = N.lerp(1.03, 0.76, Math.pow(v, 1.35));
        const topLipShadow = v < 0.06 ? N.lerp(0.84, 1.0, v / 0.06) : 1.0;

        const shade =
          (1.0 + lamWave * 0.065 + microNoise * 0.11 - layerEdge * 0.28 - crack * 0.34) *
          depthShade *
          topLipShadow;

        const idx = (y * W + x) * 4;
        cData[idx]     = Math.floor(N.clamp(rgb[0] * shade + pebble, 18, 245));
        cData[idx + 1] = Math.floor(N.clamp(rgb[1] * shade + pebble, 18, 245));
        cData[idx + 2] = Math.floor(N.clamp(rgb[2] * shade + pebble, 18, 245));
        cData[idx + 3] = 255;

        // Overeenkomstige bump-hoogte (groeven op laagovergangen & scheuren, korrel op zand/grind)
        const bumpVal = N.clamp(
          0.56 + lamWave * 0.14 + microNoise * 0.18 + (pebble / 45.0) - layerEdge * 0.42 - crack * 0.48,
          0,
          1
        );
        const bv = Math.floor(bumpVal * 255);
        bData[idx] = bv;
        bData[idx + 1] = bv;
        bData[idx + 2] = bv;
        bData[idx + 3] = 255;
      }
    }

    colCtx.putImageData(colImg, 0, 0);
    bumpCtx.putImageData(bumpImg, 0, 0);

    const map = new THREE.CanvasTexture(colCanvas);
    map.encoding = THREE.sRGBEncoding;
    map.wrapS = THREE.ClampToEdgeWrapping;
    map.wrapT = THREE.ClampToEdgeWrapping;
    map.needsUpdate = true;

    const bump = new THREE.CanvasTexture(bumpCanvas);
    bump.wrapS = THREE.ClampToEdgeWrapping;
    bump.wrapT = THREE.ClampToEdgeWrapping;
    bump.needsUpdate = true;

    return { map: map, bump: bump };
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
        const wave1 = Math.sin((u * 10.0 + N.noise2D(u * 4, v * 4) * 0.45) * Math.PI * 2);
        const wave2 = Math.sin((v * 18.0 - u * 6.0) * Math.PI * 2) * 0.5;
        const micro = N.noise2D(u * 22.0 + 3.1, v * 22.0 + 7.4) * 0.4;
        const val = Math.floor(N.clamp((0.5 + (wave1 * 0.24 + wave2 * 0.16 + micro * 0.14)) * 255, 0, 255));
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
    tex.repeat.set(8, 3);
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
    grad.addColorStop(0.45, 'rgba(255,255,255,0.72)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  function createCloudTexture() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    const blobs = [
      { x: 64, y: 66, r: 42, a: 0.45 },
      { x: 44, y: 70, r: 30, a: 0.38 },
      { x: 86, y: 68, r: 32, a: 0.38 },
      { x: 62, y: 50, r: 32, a: 0.34 }
    ];
    for (let i = 0; i < blobs.length; i++) {
      const b = blobs[i];
      const g = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, b.r);
      g.addColorStop(0, 'rgba(255,255,255,' + b.a + ')');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  global.RiverTextures = {
    createTerrainBumpTexture: createTerrainBumpTexture,
    createTerrainDetailTexture: createTerrainDetailTexture,
    createStrataTextures: createStrataTextures,
    createWaterBumpTexture: createWaterBumpTexture,
    createSoftParticleTexture: createSoftParticleTexture,
    createCloudTexture: createCloudTexture
  };
})(window);
