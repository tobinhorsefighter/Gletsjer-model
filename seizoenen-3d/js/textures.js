/* ==========================================================================
   Zon, Aarde & Seizoenen 3D — Aardbol-texturen, Dag/Nacht-shader & Zon-corona
   Gebruikt hoge-resolutie NASA Blue Marble satelliettexturen via CDN met
   automatische lokale DEM/klimaat-fallback (../assets/maps/) en procedurele
   fallback voor volledig offline gebruik.
   ========================================================================== */

window.SEIZOENEN_TEXTURES = (function () {
  'use strict';

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function hash2(x, y) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function smoothNoise(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function fbm(x, y, octaves) {
    let v = 0;
    let amp = 0.5;
    let freq = 1;
    for (let i = 0; i < octaves; i++) {
      v += amp * smoothNoise(x * freq, y * freq);
      freq *= 2.03;
      amp *= 0.5;
    }
    return v;
  }

  function loadImageData(src) {
    return new Promise(function (resolve) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () {
        try {
          const c = document.createElement('canvas');
          c.width = img.width;
          c.height = img.height;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0);
          const data = ctx.getImageData(0, 0, img.width, img.height).data;
          resolve({ width: img.width, height: img.height, data: data });
        } catch (err) {
          resolve(null);
        }
      };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function sampleDemBilinear(dem, lon, lat) {
    const w = dem.width;
    const h = dem.height;
    const fx = ((lon + 180) / 360) * w - 0.5;
    const fy = ((90 - lat) / 180) * h - 0.5;
    const x0 = ((Math.floor(fx) % w) + w) % w;
    const x1 = (x0 + 1) % w;
    const y0 = clamp(Math.floor(fy), 0, h - 1);
    const y1 = clamp(y0 + 1, 0, h - 1);
    const tx = fx - Math.floor(fx);
    const ty = clamp(fy - y0, 0, 1);

    function readElev(gx, gy) {
      const off = (gy * w + gx) * 4;
      return (dem.data[off] * 256 + dem.data[off + 1]) - 12000;
    }
    return lerp(
      lerp(readElev(x0, y0), readElev(x1, y0), tx),
      lerp(readElev(x0, y1), readElev(x1, y1), tx),
      ty
    );
  }

  function sampleClimate(climate, lon, lat) {
    const w = climate.width;
    const h = climate.height;
    const fx = ((lon + 180) / 360) * w - 0.5;
    const fy = ((90 - lat) / 180) * h - 0.5;
    const x0 = ((Math.floor(fx) % w) + w) % w;
    const x1 = (x0 + 1) % w;
    const y0 = clamp(Math.floor(fy), 0, h - 1);
    const y1 = clamp(y0 + 1, 0, h - 1);
    const tx = fx - Math.floor(fx);
    const ty = clamp(fy - y0, 0, 1);

    function readCell(gx, gy) {
      const off = (gy * w + gx) * 4;
      return { zone: climate.data[off], land: climate.data[off + 2] > 128 ? 1 : 0 };
    }
    const c00 = readCell(x0, y0);
    const c10 = readCell(x1, y0);
    const c01 = readCell(x0, y1);
    const c11 = readCell(x1, y1);
    const landFrac = lerp(lerp(c00.land, c10.land, tx), lerp(c01.land, c11.land, tx), ty);
    const nx = ((Math.round(fx) % w) + w) % w;
    const ny = clamp(Math.round(fy), 0, h - 1);
    let zone = readCell(nx, ny).zone;
    if (zone === 0) zone = c00.zone || c10.zone || c01.zone || c11.zone || 6;
    return { landFrac: landFrac, zone: zone };
  }

  function getBiomeColorRGB(zone, elev, lat, nVal) {
    let r = 82, g = 114, b = 64;
    switch (zone) {
      case 1: r = 34; g = 92; b = 48; break;
      case 2: r = 98; g = 124; b = 64; break;
      case 3: r = 198; g = 174; b = 130; break;
      case 4: r = 158; g = 148; b = 104; break;
      case 5: r = 116; g = 128; b = 80; break;
      case 6: r = 74; g = 112; b = 66; break;
      case 7: r = 58; g = 94; b = 64; break;
      case 8: r = 124; g = 132; b = 116; break;
      case 9: r = 234; g = 242; b = 248; break;
      case 10: r = 144; g = 130; b = 108; break;
      default: r = 84; g = 116; b = 72;
    }
    if (zone !== 9) {
      if (elev > 1600) {
        const tRock = clamp((elev - 1600) / 2200, 0, 1);
        r = lerp(r, 140, tRock * 0.72);
        g = lerp(g, 124, tRock * 0.72);
        b = lerp(b, 100, tRock * 0.72);
      }
      const snowLine = Math.abs(lat) > 48 ? 2600 : 4550;
      if (elev > snowLine) {
        const tSnow = clamp((elev - snowLine) / 1100, 0, 1);
        r = lerp(r, 240, tSnow * 0.92);
        g = lerp(g, 245, tSnow * 0.92);
        b = lerp(b, 250, tSnow * 0.92);
      }
    }
    const delta = (nVal - 0.5) * 18;
    return [clamp(r + delta, 0, 255), clamp(g + delta * 0.95, 0, 255), clamp(b + delta * 0.85, 0, 255)];
  }

  function getOceanColorRGB(elev, nVal) {
    const depth = clamp(-elev, 0, 6000);
    const tShallow = Math.pow(1 - clamp(depth / 3600, 0, 1), 2.2);
    const shelf = clamp(1 - depth / 380, 0, 1);
    const r = lerp(10, 26, tShallow) + shelf * 20;
    const g = lerp(34, 78, tShallow) + shelf * 44;
    const b = lerp(74, 134, tShallow) + shelf * 36;
    const d = (nVal - 0.5) * 6;
    return [clamp(r + d, 0, 255), clamp(g + d, 0, 255), clamp(b + d, 0, 255)];
  }

  function buildFallbackEarthMap(datasets) {
    const W = 1280;
    const H = 640;
    const mapCanvas = document.createElement('canvas');
    mapCanvas.width = W;
    mapCanvas.height = H;
    const ctx = mapCanvas.getContext('2d');
    const img = ctx.createImageData(W, H);

    const specCanvas = document.createElement('canvas');
    specCanvas.width = W;
    specCanvas.height = H;
    const sCtx = specCanvas.getContext('2d');
    const sImg = sCtx.createImageData(W, H);

    const hasReal = Boolean(datasets && datasets.dem && datasets.climate);

    for (let y = 0; y < H; y++) {
      const lat = 90 - ((y + 0.5) / H) * 180;
      for (let x = 0; x < W; x++) {
        const lon = ((x + 0.5) / W) * 360 - 180;
        const idx = (y * W + x) * 4;
        const nVal = fbm(x * 0.04, y * 0.04, 4);

        let elev = -3000;
        let landFrac = 0;
        let zone = 6;

        if (hasReal) {
          elev = sampleDemBilinear(datasets.dem, lon, lat);
          const clSharp = sampleClimate(datasets.climate, lon, lat);
          landFrac = clSharp.landFrac;
          zone = clSharp.zone;
        } else {
          const p = fbm((lon + 180) * 0.025, (90 - lat) * 0.025, 4);
          landFrac = p > 0.53 ? 1 : 0;
          elev = landFrac > 0.5 ? (p - 0.53) * 7500 : -(0.53 - p) * 6000;
          if (Math.abs(lat) > 70) zone = 9;
          else if (Math.abs(lat) < 12) zone = 1;
          else if (Math.abs(lat) < 30) zone = 3;
          else zone = 6;
        }

        const isLand = landFrac > 0.48 || (elev > 25 && landFrac > 0.25);
        let rgb;
        let specVal = 200;

        if (isLand) {
          rgb = getBiomeColorRGB(zone, Math.max(0, elev), lat, nVal);
          specVal = zone === 9 ? 55 : 15;
        } else {
          rgb = getOceanColorRGB(Math.min(-10, elev), nVal);
          specVal = 210;
        }

        img.data[idx] = rgb[0];
        img.data[idx + 1] = rgb[1];
        img.data[idx + 2] = rgb[2];
        img.data[idx + 3] = 255;

        sImg.data[idx] = specVal;
        sImg.data[idx + 1] = specVal;
        sImg.data[idx + 2] = specVal;
        sImg.data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    sCtx.putImageData(sImg, 0, 0);

    const mapTex = new THREE.CanvasTexture(mapCanvas);
    mapTex.anisotropy = 8;
    const specTex = new THREE.CanvasTexture(specCanvas);
    return { map: mapTex, specularMap: specTex, cloudsMap: createProceduralCloudsTexture() };
  }

  function createProceduralCloudsTexture() {
    const W = 512;
    const H = 256;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const idx = (y * W + x) * 4;
        const n = fbm(x * 0.032, y * 0.048, 4);
        const alpha = clamp((n - 0.56) * 3.1, 0, 1) * 185;
        img.data[idx] = 255;
        img.data[idx + 1] = 255;
        img.data[idx + 2] = 255;
        img.data[idx + 3] = alpha;
      }
    }
    ctx.putImageData(img, 0, 0);
    return new THREE.CanvasTexture(c);
  }

  function loadExternalTexture(urls) {
    return new Promise(function (resolve) {
      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin('anonymous');
      let idx = 0;
      function tryNext() {
        if (idx >= urls.length) {
          resolve(null);
          return;
        }
        const url = urls[idx++];
        loader.load(
          url,
          function (tex) {
            tex.anisotropy = 8;
            resolve(tex);
          },
          undefined,
          function () { tryNext(); }
        );
      }
      tryNext();
    });
  }

  async function loadEarthTextures() {
    const cdnBases = [
      'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r147/examples/textures/planets/',
      'https://raw.githubusercontent.com/mrdoob/three.js/r147/examples/textures/planets/'
    ];

    const [satMap, specMap, cloudsMap] = await Promise.all([
      loadExternalTexture(cdnBases.map(function (b) { return b + 'earth_atmos_2048.jpg'; })),
      loadExternalTexture(cdnBases.map(function (b) { return b + 'earth_specular_2048.jpg'; })),
      loadExternalTexture(cdnBases.map(function (b) { return b + 'earth_clouds_1024.png'; }))
    ]);

    if (satMap) {
      return {
        map: satMap,
        specularMap: specMap || null,
        cloudsMap: cloudsMap || createProceduralCloudsTexture()
      };
    }

    const [dem, climate] = await Promise.all([
      loadImageData('../assets/maps/world-dem-grid.png'),
      loadImageData('../assets/maps/world-climate-grid.png')
    ]);
    return buildFallbackEarthMap({ dem: dem, climate: climate });
  }

  // =========================================================================
  // Realistische Dag/Nacht + Warme Schemeringsband GLSL Shader voor de Aardbol
  // =========================================================================
  function createEarthDayNightMaterial(textures, options) {
    const opts = options || {};
    const hasSpec = Boolean(textures.specularMap);
    const hasClouds = Boolean(textures.cloudsMap);

    // 1x1 dummy texture wanneer optionele map ontbreekt
    const dummyData = new Uint8Array([0, 0, 0, 0]);
    const dummyTex = new THREE.DataTexture(dummyData, 1, 1, THREE.RGBAFormat);
    dummyTex.needsUpdate = true;

    return new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: textures.map },
        uSpecMap: { value: hasSpec ? textures.specularMap : dummyTex },
        uHasSpec: { value: hasSpec ? 1.0 : 0.0 },
        uCloudsMap: { value: hasClouds ? textures.cloudsMap : dummyTex },
        uHasClouds: { value: hasClouds ? 1.0 : 0.0 },
        uCloudOpacity: { value: opts.cloudOpacity != null ? opts.cloudOpacity : 0.28 },
        uSunDir: { value: new THREE.Vector3(1, 0, 0) },
        uNightFloor: { value: opts.nightFloor != null ? opts.nightFloor : 0.14 },
        uTwilightStrength: { value: opts.twilightStrength != null ? opts.twilightStrength : 0.52 }
      },
      vertexShader: [
        'varying vec2 vUv;',
        'varying vec3 vWorldNormal;',
        'varying vec3 vWorldPos;',
        'void main() {',
        '  vUv = uv;',
        '  vec4 worldPos = modelMatrix * vec4(position, 1.0);',
        '  vWorldPos = worldPos.xyz;',
        '  vWorldNormal = normalize(mat3(modelMatrix) * normal);',
        '  gl_Position = projectionMatrix * viewMatrix * worldPos;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D uMap;',
        'uniform sampler2D uSpecMap;',
        'uniform float uHasSpec;',
        'uniform sampler2D uCloudsMap;',
        'uniform float uHasClouds;',
        'uniform float uCloudOpacity;',
        'uniform vec3 uSunDir;',
        'uniform float uNightFloor;',
        'uniform float uTwilightStrength;',
        'varying vec2 vUv;',
        'varying vec3 vWorldNormal;',
        'varying vec3 vWorldPos;',
        'void main() {',
        '  vec3 N = normalize(vWorldNormal);',
        '  vec3 L = normalize(uSunDir);',
        '  vec3 V = normalize(cameraPosition - vWorldPos);',
        '  float ndl = dot(N, L);',
        '',
        '  vec3 dayAlbedo = texture2D(uMap, vUv).rgb;',
        '  if (uHasClouds > 0.5) {',
        '    vec4 cl = texture2D(uCloudsMap, vUv);',
        '    float cAmt = max(cl.r, cl.a) * uCloudOpacity;',
        '    dayAlbedo = mix(dayAlbedo, vec3(0.95, 0.97, 1.0), clamp(cAmt, 0.0, 0.55));',
        '  }',
        '',
        '  // Vloeiende dag-naar-nacht overgang met natuurlijke lambert-verlichting',
        '  float dayMask = smoothstep(-0.08, 0.16, ndl);',
        '  float diffuse = pow(max(ndl, 0.0), 0.72);',
        '  vec3 dayCol = dayAlbedo * (0.34 + 0.86 * diffuse);',
        '',
        '  // Subtiele zonnespiegeling op oceanen',
        '  if (uHasSpec > 0.5 && ndl > 0.0) {',
        '    float oceanMask = texture2D(uSpecMap, vUv).r;',
        '    vec3 H = normalize(L + V);',
        '    float spec = pow(max(dot(N, H), 0.0), 26.0) * oceanMask * 0.28 * dayMask;',
        '    dayCol += vec3(0.95, 0.90, 0.80) * spec;',
        '  }',
        '',
        '  // Diep nachtblauw (continenten blijven subtiel herkenbaar)',
        '  vec3 nightTint = vec3(0.32, 0.48, 0.72);',
        '  vec3 nightCol = dayAlbedo * uNightFloor * nightTint;',
        '',
        '  vec3 col = mix(nightCol, dayCol, dayMask);',
        '',
        '  // Warme koper-oranje schemeringsband exact op de dag-nachtgrens (terminator)',
        '  float twilight = exp(-pow((ndl - 0.005) / 0.068, 2.0));',
        '  vec3 twilightColor = vec3(0.92, 0.48, 0.19);',
        '  col = mix(col, col + twilightColor * 0.62, twilight * uTwilightStrength);',
        '',
        '  // Lichte blauwe atmosferische randverstrooiing aan de dagzijde',
        '  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);',
        '  col += vec3(0.28, 0.62, 0.96) * fresnel * (0.14 + 0.28 * dayMask);',
        '',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });
  }

  function createAtmosphereRimMaterial(opacityScale) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: new THREE.Vector3(1, 0, 0) },
        uOpacity: { value: opacityScale != null ? opacityScale : 0.78 }
      },
      vertexShader: [
        'varying vec3 vNormal;',
        'varying vec3 vWorldNormal;',
        'varying vec3 vViewDir;',
        'void main() {',
        '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
        '  vNormal = normalize(normalMatrix * normal);',
        '  vWorldNormal = normalize(mat3(modelMatrix) * normal);',
        '  vViewDir = normalize(-mvPos.xyz);',
        '  gl_Position = projectionMatrix * mvPos;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uSunDir;',
        'uniform float uOpacity;',
        'varying vec3 vNormal;',
        'varying vec3 vWorldNormal;',
        'varying vec3 vViewDir;',
        'void main() {',
        '  float rim = 1.0 - max(0.0, dot(vNormal, vViewDir));',
        '  float sunSide = smoothstep(-0.35, 0.65, dot(normalize(vWorldNormal), normalize(uSunDir)));',
        '  float intensity = pow(rim, 3.0) * (0.28 + 0.72 * sunSide) * uOpacity;',
        '  gl_FragColor = vec4(0.35, 0.72, 1.0, intensity);',
        '}'
      ].join('\n'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      depthWrite: false
    });
  }

  // Zachte zon-corona textuur voor Sprite rondom de zon
  function createSunCoronaTexture() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.5);
    g.addColorStop(0.0, 'rgba(255, 249, 214, 0.95)');
    g.addColorStop(0.24, 'rgba(255, 232, 165, 0.58)');
    g.addColorStop(0.55, 'rgba(240, 194, 108, 0.16)');
    g.addColorStop(1.0, 'rgba(240, 194, 108, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(c);
  }

  // Sterrenveld op diep oceaandonker (#0B1722)
  function createStarfield(count, minR, maxR, pointSize) {
    const n = count || 800;
    const positions = new Float32Array(n * 3);
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = (minR || 22) + Math.random() * ((maxR || 45) - (minR || 22));
      const theta = Math.acos(2 * Math.random() - 1);
      const phi = Math.random() * Math.PI * 2;
      positions[i * 3] = r * Math.sin(theta) * Math.cos(phi);
      positions[i * 3 + 1] = r * Math.cos(theta);
      positions[i * 3 + 2] = r * Math.sin(theta) * Math.sin(phi);
      const b = 0.65 + Math.random() * 0.35;
      colors[i * 3] = b * 0.95;
      colors[i * 3 + 1] = b * 0.97;
      colors[i * 3 + 2] = b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size: pointSize || 0.11,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    return new THREE.Points(geo, mat);
  }

  return {
    loadEarthTextures: loadEarthTextures,
    createEarthDayNightMaterial: createEarthDayNightMaterial,
    createAtmosphereRimMaterial: createAtmosphereRimMaterial,
    createSunCoronaTexture: createSunCoronaTexture,
    createStarfield: createStarfield
  };
})();
