/* ==========================================================================
   js/textures.js — Procedurele kusttexturen (gesteentelagen, gras, strand, spray)
   Volledig zonder externe afbeeldingen zodat alles snel en betrouwbaar laadt.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.CoastNoise;

  /**
   * Genereert een gelaagde sedimentaire rots-textuur + bump map.
   * UV-mapping op de klifmesh gebruikt U = langs de kust, V = hoogte/profiel,
   * waardoor horizontale geologische lagen (kalksteen, zandsteen, kleisteen)
   * overtuigend zichtbaar zijn in de rotswand.
   */
  function createCliffTextures() {
    const width = 512;
    const height = 512;

    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = width;
    colorCanvas.height = height;
    const cCtx = colorCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = width;
    bumpCanvas.height = height;
    const bCtx = bumpCanvas.getContext('2d');

    const cImg = cCtx.createImageData(width, height);
    const bImg = bCtx.createImageData(width, height);
    const cData = cImg.data;
    const bData = bImg.data;

    // Horizontale geologische laagkleuren (gedempte natuurlijke kusttinten)
    for (let y = 0; y < height; y++) {
      const v = y / height;
      // Gelaagde banden met subtiele golving
      for (let x = 0; x < width; x++) {
        const u = x / width;
        const idx = (y * width + x) * 4;

        // Zachte golving in sedimentlagen langs de kust
        const wave = N.fbm2D(u * 4.0, v * 2.0, 3) * 0.025;
        const sv = v + wave;

        // Sterke horizontale sedimentbanden + fijnere laagjes
        const majorBand = Math.sin(sv * Math.PI * 14.0) * 0.5 + 0.5;
        const minorBand = Math.sin(sv * Math.PI * 46.0 + 1.3) * 0.5 + 0.5;
        const grain = N.fbm2D(u * 24.0, v * 24.0, 4);
        const fine = N.noise2D(u * 64.0, v * 64.0);

        // Verticale verwerings- en krimpscheuren (joints) in kalk/zandsteen
        const crackNoise = Math.abs(N.noise2D(u * 15.0 + sv * 1.4, sv * 3.5));
        const crack = crackNoise < 0.045 ? (1.0 - crackNoise / 0.045) : 0.0;

        // Basistinten: warme zandsteen-grijs en kalk-oker
        let r = 152 + majorBand * 24 + minorBand * 10 + grain * 18 + fine * 8;
        let g = 143 + majorBand * 21 + minorBand * 8 + grain * 16 + fine * 7;
        let b = 127 + majorBand * 15 + minorBand * 6 + grain * 14 + fine * 6;

        // Enkele donkerdere klei-/leisteenbanden ertussen
        const shaleBand = N.smoothstep(0.68, 0.92, Math.sin(sv * Math.PI * 7.5 + 0.8) * 0.5 + 0.5);
        r -= shaleBand * 24;
        g -= shaleBand * 22;
        b -= shaleBand * 18;

        // Scheuren subtiel donkerder voor natuurlijke verwering
        r -= crack * 26;
        g -= crack * 25;
        b -= crack * 22;

        cData[idx] = N.clamp(Math.round(r), 35, 225);
        cData[idx + 1] = N.clamp(Math.round(g), 35, 220);
        cData[idx + 2] = N.clamp(Math.round(b), 32, 208);
        cData[idx + 3] = 255;

        // Bumpwaarde: lagen steken licht uit, scheuren liggen iets dieper
        const bumpVal = N.clamp(
          Math.round(135 + majorBand * 35 + minorBand * 18 + grain * 42 + fine * 18 - crack * 55),
          10,
          250
        );
        bData[idx] = bumpVal;
        bData[idx + 1] = bumpVal;
        bData[idx + 2] = bumpVal;
        bData[idx + 3] = 255;
      }
    }

    cCtx.putImageData(cImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);

    const map = new THREE.CanvasTexture(colorCanvas);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(4, 2);
    map.encoding = THREE.sRGBEncoding;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(4, 2);

    return { map: map, bumpMap: bumpMap };
  }

  /**
   * Zachte ronde sprite voor opspattend water (spray), schuim en instortingsstof.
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
    grad.addColorStop(0.38, 'rgba(244, 249, 252, 0.65)');
    grad.addColorStop(0.75, 'rgba(232, 242, 248, 0.2)');
    grad.addColorStop(1.0, 'rgba(232, 242, 248, 0.0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /**
   * Subtiele ruwe rotstextuur voor losvallende puinblokken.
   */
  function createRockTexture() {
    const size = 256;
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
        const n = N.fbm2D(u * 10, v * 10, 4);
        const strata = Math.sin(v * Math.PI * 10 + n * 1.5) * 10;
        const r = 148 + n * 34 + strata;
        const g = 140 + n * 30 + strata * 0.9;
        const b = 125 + n * 24 + strata * 0.8;
        data[idx] = N.clamp(Math.round(r), 55, 215);
        data[idx + 1] = N.clamp(Math.round(g), 52, 208);
        data[idx + 2] = N.clamp(Math.round(b), 48, 195);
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

  global.CoastTextures = {
    createCliffTextures: createCliffTextures,
    createSoftParticleTexture: createSoftParticleTexture,
    createRockTexture: createRockTexture
  };
})(window);
