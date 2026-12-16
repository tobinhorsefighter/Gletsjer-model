/* ==========================================================================
   ITCZ & Moesson in India — 4 Interactieve Three.js 3D-Scènes
   01: Wereldbol & Luchtdruk
   02: Doorsnede Hadleycel
   03: ITCZ-verschuiving (met live jaarcyclus & Coriolis-omslag)
   04: Moesson in India (echt DEM 3D-reliëf, Zomer & Winter)
   ========================================================================== */

window.ITCZ_SCENES = (function () {
  'use strict';

  const DATA = window.ITCZ_MOESSON_DATA;
  const TEX = window.ITCZ_TEXTURES;

  // ========================================================================
  // Gemeenschappelijke hulpfuncties
  // ========================================================================

  // Exacte SphereGeometry UV-overeenkomst: lon [-180..180], lat [-90..90]
  function lonLatToVec3(lonDeg, latDeg, radius) {
    const phi = ((lonDeg + 180) * Math.PI) / 180;
    const theta = ((90 - latDeg) * Math.PI) / 180;
    return new THREE.Vector3(
      -radius * Math.cos(phi) * Math.sin(theta),
      radius * Math.cos(theta),
      radius * Math.sin(phi) * Math.sin(theta)
    );
  }

  // Maak een gekleurde buis langs een CatmullRomCurve3 met vertexkleuren
  function createGradientTube(curve, tubularSegs, radius, radialSegs, colorFn, opacity) {
    const geo = new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
    const count = geo.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const ringVerts = radialSegs + 1;
    const col = new THREE.Color();

    for (let i = 0; i <= tubularSegs; i++) {
      const t = i / tubularSegs;
      colorFn(t, col);
      for (let j = 0; j < ringVerts; j++) {
        const idx = (i * ringVerts + j) * 3;
        if (idx + 2 < colors.length) {
          colors[idx] = col.r;
          colors[idx + 1] = col.g;
          colors[idx + 2] = col.b;
        }
      }
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.35,
      metalness: 0.05,
      transparent: opacity < 1,
      opacity: opacity,
      emissive: new THREE.Color(0x111827),
      emissiveIntensity: 0.18
    });
    return new THREE.Mesh(geo, mat);
  }

  // Maak een set geanimeerde 3D-pijlkegels langs een curve
  function createFlowCones(curve, count, radius, height, colorHexOrFn, speed) {
    const group = new THREE.Group();
    const coneGeo = new THREE.ConeGeometry(radius, height, 10);
    // Standaard wijst ConeGeometry langs +Y; roteer naar +Z voor lookAt()
    coneGeo.rotateX(Math.PI / 2);

    const items = [];
    for (let i = 0; i < count; i++) {
      const baseT = i / count;
      const c = new THREE.Color();
      if (typeof colorHexOrFn === 'function') {
        colorHexOrFn(baseT, c);
      } else {
        c.setHex(colorHexOrFn);
      }
      const mat = new THREE.MeshStandardMaterial({
        color: c,
        emissive: c.clone().multiplyScalar(0.35),
        roughness: 0.3,
        metalness: 0.08
      });
      const mesh = new THREE.Mesh(coneGeo, mat);
      group.add(mesh);
      items.push({ mesh, offset: baseT, curve, speed, colorFn: typeof colorHexOrFn === 'function' ? colorHexOrFn : null });
    }

    return { group, items };
  }

  function updateFlowCones(items, elapsed) {
    const pos = new THREE.Vector3();
    const nextPos = new THREE.Vector3();
    const col = new THREE.Color();

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const t = (it.offset + elapsed * it.speed) % 1;
      const tNext = Math.min(0.999, t + 0.015);
      it.curve.getPointAt(t, pos);
      it.curve.getPointAt(tNext, nextPos);
      it.mesh.position.copy(pos);
      it.mesh.lookAt(nextPos);
      if (it.colorFn) {
        it.colorFn(t, col);
        it.mesh.material.color.copy(col);
        it.mesh.material.emissive.copy(col).multiplyScalar(0.35);
      }
    }
  }

  // Sterrenveld voor donkere ruimte-fasen (01 & 03)
  function createStarfield() {
    const count = 900;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 18 + Math.random() * 24;
      const theta = Math.acos(2 * Math.random() - 1);
      const phi = Math.random() * Math.PI * 2;
      positions[i * 3] = r * Math.sin(theta) * Math.cos(phi);
      positions[i * 3 + 1] = r * Math.cos(theta);
      positions[i * 3 + 2] = r * Math.sin(theta) * Math.sin(phi);
      const tint = 0.78 + Math.random() * 0.22;
      colors[i * 3] = tint * 0.92;
      colors[i * 3 + 1] = tint * 0.96;
      colors[i * 3 + 2] = tint;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.08,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    return new THREE.Points(geo, mat);
  }

  // Realistische 3D Aardbol + wolkenlaag + atmosferische Fresnel-randgloed
  function createEarthGlobe(earthTextures) {
    const group = new THREE.Group();
    const R = 1.0;

    const geo = new THREE.SphereGeometry(R, 84, 56);
    let mat;
    if (earthTextures.isSatellite) {
      mat = new THREE.MeshPhongMaterial({
        map: earthTextures.map,
        normalMap: earthTextures.normalMap || null,
        normalScale: new THREE.Vector2(0.85, 0.85),
        specularMap: earthTextures.specularMap || null,
        specular: new THREE.Color(0x284e73),
        shininess: 18
      });
    } else {
      mat = new THREE.MeshStandardMaterial({
        map: earthTextures.map,
        bumpMap: earthTextures.bumpMap,
        bumpScale: 0.018,
        roughnessMap: earthTextures.roughnessMap,
        roughness: 0.85,
        metalness: 0.06
      });
    }
    const earthMesh = new THREE.Mesh(geo, mat);
    group.add(earthMesh);

    // Subtiele semi-transparante satelliet-wolkenlaag
    let cloudMesh = null;
    if (earthTextures.cloudsMap) {
      const cloudGeo = new THREE.SphereGeometry(R * 1.007, 64, 42);
      const cloudMat = new THREE.MeshLambertMaterial({
        map: earthTextures.cloudsMap,
        transparent: true,
        opacity: 0.34,
        depthWrite: false
      });
      cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
      group.add(cloudMesh);
    }

    // Atmosferische rim-glow shader (subtiele blauwe dampkring langs de rand)
    const atmoGeo = new THREE.SphereGeometry(R * 1.036, 64, 40);
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: [
        'varying vec3 vNormal;',
        'varying vec3 vViewDir;',
        'void main() {',
        '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
        '  vNormal = normalize(normalMatrix * normal);',
        '  vViewDir = normalize(-mvPos.xyz);',
        '  gl_Position = projectionMatrix * mvPos;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'varying vec3 vNormal;',
        'varying vec3 vViewDir;',
        'void main() {',
        '  float rim = 1.0 - max(0.0, dot(vNormal, vViewDir));',
        '  float intensity = pow(rim, 3.6) * 0.68;',
        '  gl_FragColor = vec4(0.32, 0.72, 0.98, intensity);',
        '}'
      ].join('\n'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      depthWrite: false
    });
    group.add(new THREE.Mesh(atmoGeo, atmoMat));

    // Subtiel raster van breedtegraden (0°, ±30°, ±60°)
    const gridMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.09
    });
    [-60, -30, 0, 30, 60].forEach((lat) => {
      const pts = [];
      for (let lon = -180; lon <= 180; lon += 4) {
        pts.push(lonLatToVec3(lon, lat, R * 1.003));
      }
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      group.add(new THREE.Line(lineGeo, gridMat));
    });

    group.userData.cloudMesh = cloudMesh;
    return group;
  }

  // Breedtecirkel als gloeiende 3D-ring op de aardbol
  function createLatitudeBand(latDeg, radius, tubeRadius, colorHex, opacity) {
    const pts = [];
    for (let i = 0; i <= 120; i++) {
      const lon = -180 + (i / 120) * 360;
      pts.push(lonLatToVec3(lon, latDeg, radius));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const geo = new THREE.TubeGeometry(curve, 140, tubeRadius, 8, true);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: opacity
    });
    return new THREE.Mesh(geo, mat);
  }

  // Maak een golvende ITCZ-curve op de aardbol
  function buildItczCurveGeometry(latFn, radius, tubeRadius) {
    const pts = [];
    const steps = 144;
    for (let i = 0; i <= steps; i++) {
      const lon = -180 + (i / steps) * 360;
      const lat = latFn(lon);
      pts.push(lonLatToVec3(lon, lat, radius));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    return new THREE.TubeGeometry(curve, 160, tubeRadius, 8, true);
  }

  // ========================================================================
  // FASE 01: WERELDBOL & LUCHTDRUK
  // ========================================================================
  function buildPhase1Scene(earthTextures) {
    const root = new THREE.Group();
    root.add(createStarfield());

    const globeGroup = new THREE.Group();
    const earthObj = createEarthGlobe(earthTextures);
    globeGroup.add(earthObj);

    // Luchtdrukgordels: Evenaar (L - koraalrood), 30° NB & 30° ZB (H - lichtblauw)
    const eqRing = createLatitudeBand(0, 1.018, 0.011, 0xef4444, 0.92);
    const eqHalo = createLatitudeBand(0, 1.018, 0.024, 0xf87171, 0.25);
    const highN = createLatitudeBand(30, 1.016, 0.0085, 0x38bdf8, 0.85);
    const highNHalo = createLatitudeBand(30, 1.016, 0.019, 0x7dd3fc, 0.20);
    const highS = createLatitudeBand(-30, 1.016, 0.0085, 0x38bdf8, 0.85);
    const highSHalo = createLatitudeBand(-30, 1.016, 0.019, 0x7dd3fc, 0.20);
    globeGroup.add(eqRing, eqHalo, highN, highNHalo, highS, highSHalo);

    // Passaatwinden (NO-passaat & ZO-passaat met duidelijke Coriolis-afbuiging)
    const tradesGroup = new THREE.Group();
    const tradeFlowItems = [];

    for (let k = 0; k < 8; k++) {
      const startLon = -155 + k * 45;
      // Noordelijk halfrond: NO -> ZW (buigt naar rechts af in vliegrichting)
      const ptsN = [];
      for (let s = 0; s <= 14; s++) {
        const t = s / 14;
        const lat = 28 - t * 25.2;
        const lon = startLon - Math.pow(t, 1.35) * 28;
        ptsN.push(lonLatToVec3(lon, lat, 1.028 + Math.sin(t * Math.PI) * 0.012));
      }
      const curveN = new THREE.CatmullRomCurve3(ptsN);
      const tubeN = createGradientTube(curveN, 26, 0.0045, 6, (t, c) => {
        c.setHex(0x38bdf8).lerp(new THREE.Color(0xf97316), t);
      }, 0.82);
      const conesN = createFlowCones(curveN, 2, 0.013, 0.036, 0xfbbf24, 0.24);
      tradesGroup.add(tubeN, conesN.group);
      tradeFlowItems.push(...conesN.items);

      // Zuidelijk halfrond: ZO -> NW (buigt naar links af in vliegrichting)
      const ptsS = [];
      for (let s = 0; s <= 14; s++) {
        const t = s / 14;
        const lat = -28 + t * 25.2;
        const lon = startLon + 12 - Math.pow(t, 1.35) * 28;
        ptsS.push(lonLatToVec3(lon, lat, 1.028 + Math.sin(t * Math.PI) * 0.012));
      }
      const curveS = new THREE.CatmullRomCurve3(ptsS);
      const tubeS = createGradientTube(curveS, 26, 0.0045, 6, (t, c) => {
        c.setHex(0x38bdf8).lerp(new THREE.Color(0xf97316), t);
      }, 0.82);
      const conesS = createFlowCones(curveS, 2, 0.013, 0.036, 0xfbbf24, 0.24);
      tradesGroup.add(tubeS, conesS.group);
      tradeFlowItems.push(...conesS.items);
    }

    globeGroup.add(tradesGroup);
    root.add(globeGroup);

    const hudDefs = [
      { id: 'p1-eq', text: 'L • Evenaar (ITCZ)', dot: 'red', anchor: lonLatToVec3(12, 0, 1.06), globeBound: true },
      { id: 'p1-hn', text: 'H • 30° NB (Subtropisch Hoog)', dot: 'blue', anchor: lonLatToVec3(20, 31, 1.06), globeBound: true },
      { id: 'p1-hs', text: 'H • 30° ZB (Subtropisch Hoog)', dot: 'blue', anchor: lonLatToVec3(24, -27, 1.06), globeBound: true },
      { id: 'p1-no', text: 'NO-passaat (Coriolis → rechts)', dot: 'cyan', anchor: lonLatToVec3(38, 16, 1.07), globeBound: true, tradeOnly: true },
      { id: 'p1-zo', text: 'ZO-passaat (Coriolis → links)', dot: 'cyan', anchor: lonLatToVec3(42, -15, 1.07), globeBound: true, tradeOnly: true },
      { id: 'p1-cta', text: 'Klik op evenaar voor doorsnede', dot: 'amber', anchor: lonLatToVec3(44, -2, 1.08), globeBound: true, actionPhase: 2 }
    ];

    let showTrades = true;

    return {
      root,
      globeGroup,
      hudDefs,
      setTradesVisible(visible) {
        showTrades = visible;
        tradesGroup.visible = visible;
      },
      update(dt, elapsed, autoRotate) {
        if (autoRotate) {
          globeGroup.rotation.y += dt * 0.10;
        }
        if (earthObj.userData.cloudMesh) {
          earthObj.userData.cloudMesh.rotation.y += dt * 0.018;
        }
        if (showTrades) {
          updateFlowCones(tradeFlowItems, elapsed);
        }
        // Zachte ademende gloed op de ITCZ
        eqHalo.material.opacity = 0.20 + 0.10 * Math.sin(elapsed * 2.4);
      },
      isLabelAllowed(def) {
        if (def.tradeOnly && !showTrades) return false;
        return true;
      }
    };
  }

  // ========================================================================
  // FASE 02: DOORSNEDE HADLEYCEL (30° ZB — 30° NB)
  // ========================================================================
  function buildPhase2Scene() {
    const root = new THREE.Group();
    const W = 12.0; // X van -6 (30° ZB) tot +6 (30° NB)
    const D = 4.0;  // Z van -2 tot +2

    // 1. Gebeeldhouwde 3D-terreinbasis (Regenwoud bij 0°, Woestijnduinen bij ±30°)
    const segX = 120;
    const segZ = 40;
    const terrainGeo = new THREE.PlaneGeometry(W, D, segX, segZ);
    terrainGeo.rotateX(-Math.PI / 2);

    const posAttr = terrainGeo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    const col = new THREE.Color();

    function terrainHeight(x, z) {
      const ax = Math.abs(x);
      // Rivierdal op de evenaar (x ~ 0)
      const riverDip = -0.24 * Math.exp(-Math.pow((x - Math.sin(z * 1.1) * 0.25) / 0.55, 2));
      // Zachte regenwoudheuvels naast het dal
      const forestRolls = 0.12 * Math.exp(-Math.pow(ax / 2.2, 2)) * (0.5 + 0.5 * TEX.fbm(x * 0.8 + 4, z * 0.8 + 2, 3));
      // Subtropische woestijnruggen / duinen bij 30° (ax rond 4..6)
      const desertFactor = TEX.clamp((ax - 2.6) / 2.2, 0, 1);
      const dunes =
        desertFactor *
        (0.32 + 0.42 * Math.pow(Math.sin(x * 1.55 + Math.sin(z * 0.9) * 0.7) * 0.5 + 0.5, 1.4) +
          0.26 * TEX.fbm(x * 0.65, z * 0.65, 3));
      return riverDip + forestRolls + dunes;
    }

    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const y = terrainHeight(x, z);
      posAttr.setY(i, y);

      const ax = Math.abs(x);
      const n = TEX.fbm(x * 1.4 + 10, z * 1.4 + 5, 2);
      const riverDist = Math.abs(x - Math.sin(z * 1.1) * 0.25);

      if (riverDist < 0.34 && y < -0.06) {
        // Tropische rivier
        col.setRGB(0.14, 0.44, 0.68);
      } else if (ax < 2.2) {
        // Tropisch regenwoud (rijk diepgroen)
        const t = TEX.clamp((ax - 1.2) / 1.4, 0, 1);
        col.setRGB(
          TEX.lerp(0.14, 0.44, t) + (n - 0.5) * 0.06,
          TEX.lerp(0.45, 0.56, t) + (n - 0.5) * 0.07,
          TEX.lerp(0.18, 0.24, t)
        );
      } else if (ax < 3.6) {
        // Savanne / steppe overgang
        const t = (ax - 2.2) / 1.4;
        col.setRGB(
          TEX.lerp(0.44, 0.78, t) + (n - 0.5) * 0.06,
          TEX.lerp(0.56, 0.66, t) + (n - 0.5) * 0.05,
          TEX.lerp(0.24, 0.38, t)
        );
      } else {
        // Subtropische woestijn (oker / warm zandgeel)
        col.setRGB(
          0.83 + (n - 0.5) * 0.07,
          0.70 + (n - 0.5) * 0.06,
          0.42 + (n - 0.5) * 0.05
        );
      }

      colors[i * 3] = TEX.clamp(col.r, 0, 1);
      colors[i * 3 + 1] = TEX.clamp(col.g, 0, 1);
      colors[i * 3 + 2] = TEX.clamp(col.b, 0, 1);
    }

    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.02
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    root.add(terrainMesh);

    // Strakke maquette-zijkanten (bodemblok onder het terrein)
    const baseBoxGeo = new THREE.BoxGeometry(W, 0.85, D);
    const baseBoxMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.85,
      metalness: 0.05
    });
    const baseBox = new THREE.Mesh(baseBoxGeo, baseBoxMat);
    baseBox.position.y = -0.58;
    root.add(baseBox);

    // Subtiele glanzende rivier-waterstrip op 0°
    const waterGeo = new THREE.PlaneGeometry(0.68, D - 0.04);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x1d70a2,
      roughness: 0.18,
      metalness: 0.15
    });
    const waterStrip = new THREE.Mesh(waterGeo, waterMat);
    waterStrip.position.y = -0.10;
    root.add(waterStrip);

    // Kleine gestileerde regenwoud-kruinen langs de evenaar
    const treeMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.9 });
    const treeGeo = new THREE.DodecahedronGeometry(0.14, 0);
    for (let i = 0; i < 36; i++) {
      const tx = (Math.random() - 0.5) * 3.4;
      const tz = (Math.random() - 0.5) * (D - 0.45);
      if (Math.abs(tx - Math.sin(tz * 1.1) * 0.25) < 0.45) continue;
      const m = new THREE.Mesh(treeGeo, treeMat);
      const s = 0.65 + Math.random() * 0.85;
      m.scale.set(s, s * 0.78, s);
      m.position.set(tx, terrainHeight(tx, tz) + 0.07 * s, tz);
      root.add(m);
    }

    // 2. Dynamische Hadleycel-circulatiegroep (verschuifbaar met zonnestand!)
    const hadleyGroup = new THREE.Group();
    root.add(hadleyGroup);

    // Kleurfunctie langs een gesloten Hadley-lus:
    // t in [0..0.28]: stijgende warme lucht (oranje -> goudgeel)
    // t in [0.28..0.55]: koude bovenlucht divergentie (lichtblauw -> diepblauw)
    // t in [0.55..0.76]: dalende opwarmende lucht bij 30° (blauw -> oranje)
    // t in [0.76..1.0]: warme passaat terug naar de ITCZ (oranje -> koraalrood)
    function hadleyColor(t, outCol) {
      const cWarmRed = new THREE.Color(0xef4444);
      const cOrange = new THREE.Color(0xf97316);
      const cYellow = new THREE.Color(0xfacc15);
      const cSky = new THREE.Color(0x38bdf8);
      const cBlue = new THREE.Color(0x0284c7);

      if (t < 0.24) {
        outCol.copy(cOrange).lerp(cYellow, t / 0.24);
      } else if (t < 0.34) {
        outCol.copy(cYellow).lerp(cSky, (t - 0.24) / 0.10);
      } else if (t < 0.58) {
        outCol.copy(cSky).lerp(cBlue, (t - 0.34) / 0.24);
      } else if (t < 0.78) {
        outCol.copy(cBlue).lerp(cOrange, (t - 0.58) / 0.20);
      } else {
        outCol.copy(cOrange).lerp(cWarmRed, (t - 0.78) / 0.22);
      }
    }

    const hadleyCones = [];
    const cellSides = [-1, 1]; // -1 = zuidelijke cel (naar 30° ZB), +1 = noordelijke cel (naar 30° NB)

    cellSides.forEach((dir) => {
      const pts = [
        new THREE.Vector3(dir * 0.42, 0.55, 0),
        new THREE.Vector3(dir * 0.46, 2.35, 0),
        new THREE.Vector3(dir * 0.85, 3.65, 0),
        new THREE.Vector3(dir * 2.65, 3.88, 0),
        new THREE.Vector3(dir * 4.55, 3.60, 0),
        new THREE.Vector3(dir * 5.05, 2.25, 0),
        new THREE.Vector3(dir * 4.70, 0.82, 0),
        new THREE.Vector3(dir * 2.65, 0.56, 0),
        new THREE.Vector3(dir * 0.85, 0.52, 0)
      ];
      const curve = new THREE.CatmullRomCurve3(pts, true);

      // Hoofdlus in het midden (z = 0) + subtiele parallelle lussen voor 3D-diepte
      const tubeMain = createGradientTube(curve, 96, 0.115, 12, hadleyColor, 0.92);
      hadleyGroup.add(tubeMain);

      const cones = createFlowCones(curve, 7, 0.21, 0.46, hadleyColor, 0.14);
      hadleyGroup.add(cones.group);
      hadleyCones.push(...cones.items);
    });

    // 3. Volumetrische 3D Cumulonimbus-wolk bij de ITCZ
    const cloudGroup = new THREE.Group();
    const cloudTopMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.92,
      metalness: 0.0
    });
    const cloudBaseMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.95,
      metalness: 0.0
    });

    const puffSpecs = [
      // Donkere regenbasis
      { x: -0.72, y: 2.35, z: 0.10, r: 0.55, base: true },
      { x:  0.00, y: 2.30, z: 0.00, r: 0.68, base: true },
      { x:  0.72, y: 2.35, z: -0.10, r: 0.55, base: true },
      { x: -0.35, y: 2.40, z: 0.45, r: 0.46, base: true },
      { x:  0.35, y: 2.40, z: -0.45, r: 0.46, base: true },
      // Opstijgende stapelwolk-toren & aambeeld
      { x: -0.42, y: 2.88, z: 0.18, r: 0.56, base: false },
      { x:  0.38, y: 2.92, z: -0.15, r: 0.58, base: false },
      { x:  0.00, y: 3.35, z: 0.05, r: 0.66, base: false },
      { x: -0.95, y: 3.72, z: 0.00, r: 0.52, base: false },
      { x:  0.95, y: 3.72, z: 0.00, r: 0.52, base: false },
      { x:  0.00, y: 3.85, z: 0.00, r: 0.62, base: false }
    ];
    const puffGeo = new THREE.SphereGeometry(1, 18, 14);
    puffSpecs.forEach((p) => {
      const m = new THREE.Mesh(puffGeo, p.base ? cloudBaseMat : cloudTopMat);
      m.position.set(p.x, p.y, p.z);
      m.scale.set(p.r * 1.18, p.r * 0.85, p.r * 1.05);
      cloudGroup.add(m);
    });
    hadleyGroup.add(cloudGroup);

    // 4. Geanimeerde regenbuien onder de cumulonimbus
    const rainCount = 190;
    const rainPositions = new Float32Array(rainCount * 6); // 2 punten per regendruppel-streep
    const rainSeeds = [];
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 1.75;
      const rz = (Math.random() - 0.5) * 1.35;
      const ry = Math.random() * 2.15;
      const spd = 2.6 + Math.random() * 1.6;
      rainSeeds.push({ x: rx, z: rz, y: ry, spd });
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.75
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    hadleyGroup.add(rainLines);

    // 5. Zonnestand-indicator hoog boven de ITCZ
    const sunGroup = new THREE.Group();
    const sunCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    const sunGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: TEX.createSoftCircleTexture('rgba(251, 191, 36, 0.9)'),
        transparent: true,
        depthWrite: false
      })
    );
    sunGlow.scale.set(1.8, 1.8, 1);
    sunGroup.add(sunCore, sunGlow);
    sunGroup.position.set(0, 5.15, -0.4);
    hadleyGroup.add(sunGroup);

    let targetShiftX = 0;
    let currentShiftX = 0;

    const hudDefs = [
      { id: 'p2-rainforest', text: 'Tropisch Regenwoud (0°)', dot: 'slate', anchor: new THREE.Vector3(0, 0.05, 1.85) },
      { id: 'p2-des-n', text: 'Subtropische Woestijn (30° NB)', dot: 'slate', anchor: new THREE.Vector3(4.55, 0.72, 1.55) },
      { id: 'p2-des-s', text: 'Subtropische Woestijn (30° ZB)', dot: 'slate', anchor: new THREE.Vector3(-4.55, 0.72, 1.55) },
      { id: 'p2-rise', text: 'Stijgende warme lucht (L)', dot: 'red', anchor: new THREE.Vector3(0, 1.48, 0.55), shiftWithHadley: true },
      { id: 'p2-cloud', text: 'Cumulonimbus & Neerslag', dot: 'cyan', anchor: new THREE.Vector3(0, 4.10, 0.35), shiftWithHadley: true },
      { id: 'p2-div-n', text: 'Divergentie (Koude bovenlucht)', dot: 'blue', anchor: new THREE.Vector3(-2.65, 4.20, 0), shiftWithHadley: true },
      { id: 'p2-desc-n', text: 'Dalende lucht (Warmt op • H)', dot: 'blue', anchor: new THREE.Vector3(4.45, 2.35, 0), shiftWithHadley: true },
      { id: 'p2-desc-s', text: 'Dalende lucht (Warmt op • H)', dot: 'blue', anchor: new THREE.Vector3(-4.85, 2.35, 0), shiftWithHadley: true },
      { id: 'p2-back', text: '← Terug naar Wereldbol', dot: 'amber', anchor: new THREE.Vector3(-5.1, -0.15, 2.0), actionPhase: 1 },
      { id: 'p2-next', text: 'Naar ITCZ-verschuiving →', dot: 'amber', anchor: new THREE.Vector3(5.0, -0.15, 2.0), actionPhase: 3 }
    ];

    return {
      root,
      hudDefs,
      setSunMode(mode) {
        if (mode === 'jan') targetShiftX = -1.35;
        else if (mode === 'jul') targetShiftX = 1.45;
        else targetShiftX = 0;
      },
      getShiftX() {
        return currentShiftX;
      },
      update(dt, elapsed) {
        currentShiftX += (targetShiftX - currentShiftX) * Math.min(1, dt * 5.0);
        hadleyGroup.position.x = currentShiftX;

        updateFlowCones(hadleyCones, elapsed);

        // Regen animeren
        const arr = rainLines.geometry.attributes.position.array;
        for (let i = 0; i < rainCount; i++) {
          const s = rainSeeds[i];
          s.y -= dt * s.spd;
          if (s.y < 0.05) s.y = 2.15;
          const idx = i * 6;
          arr[idx] = s.x;
          arr[idx + 1] = s.y;
          arr[idx + 2] = s.z;
          arr[idx + 3] = s.x;
          arr[idx + 4] = Math.max(0.02, s.y - 0.20);
          arr[idx + 5] = s.z;
        }
        rainLines.geometry.attributes.position.needsUpdate = true;

        // Subtiele verticale ademhaling van de wolk
        cloudGroup.position.y = Math.sin(elapsed * 1.4) * 0.05;
      }
    };
  }

  // ========================================================================
  // FASE 03: ITCZ-VERSCHUIVING (Aardbol + Juli/Januari + Interactieve Maand)
  // ========================================================================
  function buildPhase3Scene(earthTextures) {
    const root = new THREE.Group();
    root.add(createStarfield());

    const globeGroup = new THREE.Group();
    const earthObj = createEarthGlobe(earthTextures);
    globeGroup.add(earthObj);

    // Rechte evenaar als referentie (subtiel wit-grijs)
    const eqRef = createLatitudeBand(0, 1.012, 0.0045, 0xcbd5e1, 0.45);
    globeGroup.add(eqRef);

    // Referentielijn ITCZ Juli (koraalrood)
    const julGeo = buildItczCurveGeometry(DATA.getItczLatJuly, 1.020, 0.0095);
    const julMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.90 });
    const julMesh = new THREE.Mesh(julGeo, julMat);
    const julGlowGeo = buildItczCurveGeometry(DATA.getItczLatJuly, 1.020, 0.022);
    const julGlow = new THREE.Mesh(julGlowGeo, new THREE.MeshBasicMaterial({ color: 0xf87171, transparent: true, opacity: 0.22 }));
    globeGroup.add(julMesh, julGlow);

    // Referentielijn ITCZ Januari (lichtblauw / cyaan)
    const janGeo = buildItczCurveGeometry(DATA.getItczLatJanuary, 1.018, 0.0095);
    const janMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.90 });
    const janMesh = new THREE.Mesh(janGeo, janMat);
    const janGlowGeo = buildItczCurveGeometry(DATA.getItczLatJanuary, 1.018, 0.022);
    const janGlow = new THREE.Mesh(janGlowGeo, new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.22 }));
    globeGroup.add(janMesh, janGlow);

    // Actieve maand-ITCZ band (helder goudgeel met gloed, zweeft net boven de referentielijnen!)
    let activeItczMesh = new THREE.Mesh(
      buildItczCurveGeometry((lon) => DATA.getItczLatForMonth(lon, 6), 1.030, 0.0135),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.96 })
    );
    globeGroup.add(activeItczMesh);

    // Subsolaire zon-indicator boven de Indische Oceaan (lon ~ 76°E)
    const sunMarker = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    const sunSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: TEX.createSoftCircleTexture('rgba(253, 224, 71, 0.95)'),
        transparent: true,
        depthWrite: false
      })
    );
    sunSprite.scale.set(0.24, 0.24, 1);
    sunMarker.add(sunSprite);
    globeGroup.add(sunMarker);

    // Dynamische windpijlen over de Indische Oceaan die de Coriolis-omslag tonen!
    const windGroup = new THREE.Group();
    globeGroup.add(windGroup);
    let windFlowItems = [];

    function rebuildMonthVisuals(monthFloat) {
      // Update actieve ITCZ-curve
      activeItczMesh.geometry.dispose();
      activeItczMesh.geometry = buildItczCurveGeometry(
        (lon) => DATA.getItczLatForMonth(lon, monthFloat),
        1.030,
        0.0135
      );

      // Update zon-positie
      const sunLat = DATA.getSunLatForMonth(monthFloat);
      sunMarker.position.copy(lonLatToVec3(76, sunLat, 1.09));

      // Vernieuw windstromen over Indische Oceaan -> India
      while (windGroup.children.length > 0) {
        const ch = windGroup.children.pop();
        if (ch.geometry) ch.geometry.dispose();
      }
      windFlowItems = [];

      // Seizoensfactor: 0 = Jan (NO-moesson), 1 = Jul (ZW-moesson)
      const summerT = 0.5 - 0.5 * Math.cos((monthFloat / 12) * Math.PI * 2);

      if (summerT >= 0.45) {
        // Zomer: ZO-passaat steekt de evenaar over en buigt door Coriolis naar rechts af (ZW-moesson!)
        const startLons = [58, 70, 82, 92];
        startLons.forEach((sLon) => {
          const pts = [];
          const targetLat = DATA.getItczLatForMonth(sLon + 6, monthFloat) - 2;
          for (let s = 0; s <= 16; s++) {
            const u = s / 16;
            const lat = TEX.lerp(-22, Math.max(8, targetLat), u);
            // Zuidelijk van evenaar: buigt naar west (links); noordelijk van evenaar: buigt scherp naar oost (rechts -> ZW-wind!)
            let lonOffset = 0;
            if (lat < 0) {
              const fracS = (lat + 22) / 22;
              lonOffset = -Math.sin(fracS * Math.PI * 0.5) * 9;
            } else {
              const fracN = lat / Math.max(8, targetLat);
              lonOffset = -9 + Math.pow(fracN, 1.35) * 18;
            }
            pts.push(lonLatToVec3(sLon + lonOffset, lat, 1.032 + Math.sin(u * Math.PI) * 0.012));
          }
          const curve = new THREE.CatmullRomCurve3(pts);
          const tube = createGradientTube(curve, 28, 0.0052, 6, (t, c) => {
            c.setHex(0xfb7185).lerp(new THREE.Color(0xfacc15), t);
          }, 0.85);
          const cones = createFlowCones(curve, 3, 0.014, 0.038, 0xfef08a, 0.25);
          windGroup.add(tube, cones.group);
          windFlowItems.push(...cones.items);
        });
      } else {
        // Winter: droge aflandige NO-wind vanaf Azië richting zuidelijke ITCZ
        const startLons = [68, 78, 88, 98];
        startLons.forEach((sLon) => {
          const pts = [];
          const targetLat = DATA.getItczLatForMonth(sLon - 10, monthFloat);
          for (let s = 0; s <= 14; s++) {
            const u = s / 14;
            const lat = TEX.lerp(28, targetLat, u);
            const lon = sLon - Math.pow(u, 1.15) * 15;
            pts.push(lonLatToVec3(lon, lat, 1.032 + Math.sin(u * Math.PI) * 0.010));
          }
          const curve = new THREE.CatmullRomCurve3(pts);
          const tube = createGradientTube(curve, 24, 0.005, 6, (t, c) => {
            c.setHex(0x7dd3fc).lerp(new THREE.Color(0x06b6d4), t);
          }, 0.82);
          const cones = createFlowCones(curve, 2, 0.014, 0.036, 0x38bdf8, 0.24);
          windGroup.add(tube, cones.group);
          windFlowItems.push(...cones.items);
        });
      }
    }

    let currentMonth = 6; // Start op Juli
    rebuildMonthVisuals(currentMonth);

    root.add(globeGroup);

    const hudDefs = [
      { id: 'p3-jul', text: 'ITCZ Juli (Noordelijke stand)', dot: 'red', anchor: lonLatToVec3(72, 30, 1.07), globeBound: true },
      { id: 'p3-jan', text: 'ITCZ Januari (Zuidelijke stand)', dot: 'blue', anchor: lonLatToVec3(68, -11, 1.07), globeBound: true },
      { id: 'p3-eq', text: 'Evenaar (0°)', dot: 'slate', anchor: lonLatToVec3(40, 0, 1.05), globeBound: true },
      { id: 'p3-coriolis', text: 'ZO-passaat → ZW-moesson (Coriolis)', dot: 'cyan', anchor: lonLatToVec3(58, 6, 1.08), globeBound: true, summerOnly: true },
      { id: 'p3-winterwind', text: 'Aflandige NO-moesson', dot: 'cyan', anchor: lonLatToVec3(64, 11, 1.08), globeBound: true, winterOnly: true },
      { id: 'p3-cta', text: 'Klik op India voor Moesson', dot: 'amber', anchor: lonLatToVec3(77, 19, 1.09), globeBound: true, actionPhase: 4 }
    ];

    return {
      root,
      globeGroup,
      hudDefs,
      setMonth(m) {
        if (Math.abs(m - currentMonth) > 0.02) {
          currentMonth = m;
          rebuildMonthVisuals(currentMonth);
        }
      },
      getMonth() {
        return currentMonth;
      },
      isLabelAllowed(def) {
        const summerT = 0.5 - 0.5 * Math.cos((currentMonth / 12) * Math.PI * 2);
        if (def.summerOnly && summerT < 0.45) return false;
        if (def.winterOnly && summerT >= 0.45) return false;
        return true;
      },
      update(dt, elapsed, autoRotate) {
        if (autoRotate) {
          globeGroup.rotation.y += dt * 0.06;
        }
        if (earthObj.userData.cloudMesh) {
          earthObj.userData.cloudMesh.rotation.y += dt * 0.015;
        }
        updateFlowCones(windFlowItems, elapsed);
        julGlow.material.opacity = 0.18 + 0.08 * Math.sin(elapsed * 2.2);
        janGlow.material.opacity = 0.18 + 0.08 * Math.cos(elapsed * 2.2);
      }
    };
  }

  // ========================================================================
  // FASE 04: MOESSON IN INDIA (Echt 3D DEM Reliëf, Zomer vs Winter)
  // ========================================================================
  function buildPhase4Scene(datasets) {
    const root = new THREE.Group();
    const W = 13.0; // X van -6.5 (60°E) tot +6.5 (100°E)
    const D = 11.0; // Z van -5.5 (38°N) tot +5.5 (4°N)

    function lonLatToWorld(lon, lat, extraY) {
      const uv = TEX.lonLatToIndiaUV(lon, lat);
      const x = (uv.u - 0.5) * W;
      const z = (uv.v - 0.5) * D;
      const s = TEX.sampleIndiaGeo(datasets, lon, lat);
      const isLand = s.landFrac > 0.46 || (s.elev > 20 && s.landFrac > 0.25);
      const baseH = isLand ? elevToWorldY(Math.max(0, s.elev)) : 0.0;
      return new THREE.Vector3(x, baseH + (extraY || 0), z);
    }

    function elevToWorldY(elevMeters) {
      if (elevMeters <= 0) return -0.05;
      // Niet-lineaire hoogte-overdrijving zodat zowel West-Ghats/Dekan (600-1800m) als Himalaya (5500-8000m) prachtig spreken
      return 0.06 + Math.pow(elevMeters / 6800, 0.78) * 1.95;
    }

    // 1. 3D Zuid-Azië Reliëf-mesh (160x136)
    const segX = 160;
    const segZ = 136;
    const reliefGeo = new THREE.PlaneGeometry(W, D, segX, segZ);
    reliefGeo.rotateX(-Math.PI / 2);

    const pos = reliefGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const u = x / W + 0.5;
      const v = z / D + 0.5;
      const lon = TEX.lerp(TEX.INDIA_BOUNDS.lonMin, TEX.INDIA_BOUNDS.lonMax, u);
      const lat = TEX.lerp(TEX.INDIA_BOUNDS.latMax, TEX.INDIA_BOUNDS.latMin, v);

      const s = TEX.sampleIndiaGeo(datasets, lon, lat);
      const isLand = s.landFrac > 0.45 || (s.elev > 20 && s.landFrac > 0.25);

      let y = -0.06;
      if (isLand) {
        const micro = (TEX.fbm(u * 22, v * 22, 3) - 0.45) * 0.14;
        y = elevToWorldY(Math.max(0, s.elev));
        if (s.elev > 1400) {
          y += micro * TEX.clamp((s.elev - 1200) / 3000, 0, 1.3);
        }
        // Versterk de West-Ghats kustrug subtiel voor didactische leesbaarheid (stuwingsregen!)
        if (lat >= 9.0 && lat <= 20.5) {
          const wgLon = 72.9 + (20.5 - lat) * 0.26;
          const wgBoost = 0.28 * Math.exp(-Math.pow((lon - (wgLon + 0.65)) / 0.85, 2));
          y += wgBoost;
        }
        y *= TEX.clamp((s.landFrac - 0.18) / 0.38, 0.25, 1.0);
      }
      pos.setY(i, y);
    }
    reliefGeo.computeVertexNormals();

    const summerTex = TEX.createIndiaTerrainTexture(datasets, 'summer');
    const winterTex = TEX.createIndiaTerrainTexture(datasets, 'winter');

    const reliefMat = new THREE.MeshStandardMaterial({
      map: summerTex,
      roughness: 0.78,
      metalness: 0.05
    });
    const reliefMesh = new THREE.Mesh(reliefGeo, reliefMat);
    reliefMesh.receiveShadow = true;
    root.add(reliefMesh);

    // Strakke maquette-sokkel onder het Zuid-Azië reliëf
    const plinthGeo = new THREE.BoxGeometry(W, 0.48, D);
    const plinthMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.85 });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -0.32;
    root.add(plinth);

    // Subtiele glanzende zeelaag
    const seaGeo = new THREE.PlaneGeometry(W - 0.02, D - 0.02);
    seaGeo.rotateX(-Math.PI / 2);
    const seaMat = new THREE.MeshStandardMaterial({
      color: 0x0c3566,
      transparent: true,
      opacity: 0.22,
      roughness: 0.16,
      metalness: 0.22
    });
    const seaPlane = new THREE.Mesh(seaGeo, seaMat);
    seaPlane.position.y = 0.01;
    root.add(seaPlane);

    // ======================================================================
    // 2. ZOMERMOESSON LAAG (Juli — Natte aanlandige ZW-moesson)
    // ======================================================================
    const summerGroup = new THREE.Group();
    root.add(summerGroup);

    // ITCZ / Thermisch Lagedrukband over Noord-India (koraalrood)
    const itczPts = [
      lonLatToWorld(64, 28.5, 0.45),
      lonLatToWorld(71, 28.0, 0.48),
      lonLatToWorld(78, 27.2, 0.48),
      lonLatToWorld(85, 25.8, 0.46),
      lonLatToWorld(92, 24.5, 0.46)
    ];
    const itczCurve = new THREE.CatmullRomCurve3(itczPts);
    const itczTube = new THREE.Mesh(
      new THREE.TubeGeometry(itczCurve, 48, 0.095, 10, false),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.88 })
    );
    const itczGlow = new THREE.Mesh(
      new THREE.TubeGeometry(itczCurve, 48, 0.20, 10, false),
      new THREE.MeshBasicMaterial({ color: 0xf87171, transparent: true, opacity: 0.26 })
    );
    summerGroup.add(itczTube, itczGlow);

    // 5 brede vloeiende ZW-moesson windstromen (Arabische Zee -> West-Ghats -> India & Golf van Bengalen -> Himalaya)
    const summerWindPaths = [
      // Tak 1: West-India / Gujarat
      [
        lonLatToWorld(61, 10, 0.42),
        lonLatToWorld(66, 15.5, 0.56),
        lonLatToWorld(71.5, 20.5, 0.65),
        lonLatToWorld(75.5, 25.5, 0.72)
      ],
      // Tak 2: Recht op de West-Ghats & Dekan
      [
        lonLatToWorld(62, 6.5, 0.42),
        lonLatToWorld(69, 12.2, 0.58),
        lonLatToWorld(74.5, 16.5, 0.92),
        lonLatToWorld(80.5, 22.0, 0.85)
      ],
      // Tak 3: Zuid-India / Kerala -> Midden-India
      [
        lonLatToWorld(66, 4.5, 0.42),
        lonLatToWorld(73.5, 9.5, 0.60),
        lonLatToWorld(79.5, 15.5, 0.75),
        lonLatToWorld(84.5, 22.5, 0.78)
      ],
      // Tak 4: Golf van Bengalen -> Bangladesh -> Himalaya-voet (krult naar NW langs de Gangesvlakte!)
      [
        lonLatToWorld(74, 4.5, 0.42),
        lonLatToWorld(83.5, 10.5, 0.56),
        lonLatToWorld(89.5, 19.0, 0.65),
        lonLatToWorld(88.5, 25.2, 0.82),
        lonLatToWorld(81.0, 27.5, 0.86)
      ],
      // Tak 5: Oostelijke Golf van Bengalen -> Assam / Oost-Himalaya
      [
        lonLatToWorld(82, 4.5, 0.42),
        lonLatToWorld(90, 12.0, 0.55),
        lonLatToWorld(93.5, 21.0, 0.68),
        lonLatToWorld(92.5, 26.8, 0.95)
      ]
    ];

    const summerFlowItems = [];
    function summerWindColor(t, outCol) {
      // Zalm/perzik boven oceaan -> warm goud-oranje boven land (exact GeoStudio kleurverloop)
      const cOcean = new THREE.Color(0xfb7185);
      const cMid = new THREE.Color(0xfb923c);
      const cLand = new THREE.Color(0xfacc15);
      if (t < 0.5) outCol.copy(cOcean).lerp(cMid, t * 2);
      else outCol.copy(cMid).lerp(cLand, (t - 0.5) * 2);
    }

    summerWindPaths.forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = createGradientTube(curve, 52, 0.082, 10, summerWindColor, 0.88);
      const cones = createFlowCones(curve, 4, 0.165, 0.38, 0xfde047, 0.22);
      summerGroup.add(tube, cones.group);
      summerFlowItems.push(...cones.items);
    });

    // Stuwingswolken & regengordijnen langs West-Ghats en Himalaya!
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.92,
      metalness: 0.0
    });
    const cloudUnderMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.95,
      metalness: 0.0
    });
    const puffGeo = new THREE.SphereGeometry(1, 14, 12);

    const rainZones = [];

    function addOrographicCloudCluster(lon, lat, scale) {
      const basePos = lonLatToWorld(lon, lat, 0.52);
      const g = new THREE.Group();
      g.position.copy(basePos);

      const offsets = [
        { x: -0.35, y: 0.0, z: 0.1, r: 0.34, under: true },
        { x:  0.00, y: 0.06, z: 0.0, r: 0.42, under: false },
        { x:  0.34, y: 0.0, z: -0.1, r: 0.32, under: true },
        { x:  0.08, y: 0.24, z: 0.05, r: 0.32, under: false }
      ];
      offsets.forEach((o) => {
        const m = new THREE.Mesh(puffGeo, o.under ? cloudUnderMat : cloudMat);
        m.position.set(o.x * scale, o.y * scale, o.z * scale);
        m.scale.set(o.r * scale * 1.25, o.r * scale * 0.78, o.r * scale * 1.05);
        g.add(m);
      });
      summerGroup.add(g);
      rainZones.push({ center: basePos.clone(), radius: 0.55 * scale });
    }

    // West-Ghats stuwingswolken
    addOrographicCloudCluster(73.4, 18.8, 0.85);
    addOrographicCloudCluster(74.2, 15.6, 0.95);
    addOrographicCloudCluster(75.4, 12.2, 0.90);
    // Himalaya & Assam stuwingswolken
    addOrographicCloudCluster(81.5, 28.5, 1.00);
    addOrographicCloudCluster(86.2, 27.3, 1.10);
    addOrographicCloudCluster(91.5, 26.2, 1.15);

    // Geanimeerde regenstrepen onder alle stuwingswolken
    const indiaRainCount = 260;
    const indiaRainPos = new Float32Array(indiaRainCount * 6);
    const indiaRainSeeds = [];
    for (let i = 0; i < indiaRainCount; i++) {
      const zObj = rainZones[i % rainZones.length];
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.random() * zObj.radius;
      const rx = zObj.center.x + Math.cos(ang) * rad;
      const rz = zObj.center.z + Math.sin(ang) * rad;
      const maxY = zObj.center.y - 0.05;
      const minY = Math.max(0.05, zObj.center.y - 0.65);
      indiaRainSeeds.push({
        x: rx,
        z: rz,
        y: minY + Math.random() * (maxY - minY),
        minY,
        maxY,
        spd: 1.5 + Math.random() * 1.0
      });
    }
    const indiaRainGeo = new THREE.BufferGeometry();
    indiaRainGeo.setAttribute('position', new THREE.BufferAttribute(indiaRainPos, 3));
    const indiaRainLines = new THREE.LineSegments(
      indiaRainGeo,
      new THREE.LineBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.80 })
    );
    summerGroup.add(indiaRainLines);

    // ======================================================================
    // 3. WINTERMOESSON LAAG (Januari — Droge aflandige NO-moesson)
    // ======================================================================
    const winterGroup = new THREE.Group();
    winterGroup.visible = false;
    root.add(winterGroup);

    // 4 strakke koele cyaan/ijsblauwe NO -> ZW windbanen (exact zoals GeoStudio winter-screenshot!)
    const winterWindPaths = [
      [
        lonLatToWorld(82, 34, 1.05),
        lonLatToWorld(76, 25, 0.92),
        lonLatToWorld(69, 15, 0.72),
        lonLatToWorld(61, 5.5, 0.50)
      ],
      [
        lonLatToWorld(88.5, 33, 1.05),
        lonLatToWorld(82, 23.5, 0.88),
        lonLatToWorld(74.5, 13.5, 0.68),
        lonLatToWorld(67.5, 4.5, 0.48)
      ],
      [
        lonLatToWorld(94.5, 32, 1.05),
        lonLatToWorld(88, 22, 0.85),
        lonLatToWorld(81, 12.5, 0.65),
        lonLatToWorld(75, 4.5, 0.48)
      ],
      [
        lonLatToWorld(98.5, 29, 0.95),
        lonLatToWorld(93, 19.5, 0.76),
        lonLatToWorld(87.5, 10.5, 0.60),
        lonLatToWorld(83, 4.5, 0.46)
      ]
    ];

    const winterFlowItems = [];
    function winterWindColor(t, outCol) {
      const cCold = new THREE.Color(0xbae6fd);
      const cCyan = new THREE.Color(0x22d3ee);
      outCol.copy(cCold).lerp(cCyan, t);
    }

    winterWindPaths.forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = createGradientTube(curve, 48, 0.086, 10, winterWindColor, 0.90);
      const cones = createFlowCones(curve, 4, 0.165, 0.36, 0x0284c7, 0.21);
      winterGroup.add(tube, cones.group);
      winterFlowItems.push(...cones.items);
    });

    // Zuidelijke ITCZ-rand langs de zuidrand van de Indische Oceaan
    const southItczPts = [
      lonLatToWorld(63, 4.8, 0.24),
      lonLatToWorld(75, 4.5, 0.24),
      lonLatToWorld(88, 4.6, 0.24),
      lonLatToWorld(97, 4.9, 0.24)
    ];
    const southItcz = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(southItczPts), 36, 0.075, 8, false),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.78 })
    );
    winterGroup.add(southItcz);

    let currentSeason = 'summer';

    // Geografische & seizoensgebonden HUD-labels (ruim gespreid, zonder overlap)
    const hudDefs = [
      // Altijd zichtbare reliëf-labels (slate)
      { id: 'p4-him', text: 'Himalaya', dot: 'slate', anchor: lonLatToWorld(83.0, 31.8, 0.55) },
      { id: 'p4-thar', text: 'Thar-woestijn', dot: 'slate', anchor: lonLatToWorld(69.5, 26.8, 0.28) },
      { id: 'p4-deccan', text: 'Hoogland van Dekan', dot: 'slate', anchor: lonLatToWorld(79.8, 16.5, 0.32) },
      { id: 'p4-ocean', text: 'Indische Oceaan', dot: 'slate', anchor: lonLatToWorld(65.5, 10.6, 0.22) },

      // Zomer labels
      { id: 'p4-sum-l', text: 'L • Thermisch Laag (Noord-India)', dot: 'red', anchor: lonLatToWorld(78.5, 27.6, 0.85), season: 'summer' },
      { id: 'p4-sum-h', text: 'H • Indische Oceaan', dot: 'blue', anchor: lonLatToWorld(73.5, 8.2, 0.35), season: 'summer' },
      { id: 'p4-sum-wg', text: 'Stuwingsregen (West-Ghats)', dot: 'cyan', anchor: lonLatToWorld(71.8, 15.8, 1.05), season: 'summer' },
      { id: 'p4-sum-hm', text: 'Stuwingsregen (Himalaya)', dot: 'cyan', anchor: lonLatToWorld(89.0, 26.6, 1.20), season: 'summer' },
      { id: 'p4-sum-w', text: 'Aanlandige ZW-moesson', dot: 'cyan', anchor: lonLatToWorld(64.5, 15.8, 0.78), season: 'summer' },

      // Winter labels
      { id: 'p4-win-h', text: 'H • Siberisch/Tibetaans Hoog', dot: 'blue', anchor: lonLatToWorld(81.5, 35.2, 1.25), season: 'winter' },
      { id: 'p4-win-l', text: 'L • Zuidelijke ITCZ (Oceaan)', dot: 'red', anchor: lonLatToWorld(76.5, 7.6, 0.45), season: 'winter' },
      { id: 'p4-win-w', text: 'Aflandige NO-moesson', dot: 'cyan', anchor: lonLatToWorld(83.2, 13.0, 0.92), season: 'winter' },
      { id: 'p4-win-dry', text: 'Heldere, droge lucht (India & Sri Lanka)', dot: 'cyan', anchor: lonLatToWorld(77.8, 21.6, 0.92), season: 'winter' },

      // Terug naar wereldbol
      { id: 'p4-back', text: '← Terug naar Wereldbol', dot: 'amber', anchor: lonLatToWorld(62.5, 7.2, 0.28), actionPhase: 3 }
    ];

    return {
      root,
      hudDefs,
      setSeason(season) {
        currentSeason = season === 'winter' ? 'winter' : 'summer';
        summerGroup.visible = currentSeason === 'summer';
        winterGroup.visible = currentSeason === 'winter';
        reliefMat.map = currentSeason === 'summer' ? summerTex : winterTex;
        reliefMat.needsUpdate = true;
      },
      getSeason() {
        return currentSeason;
      },
      isLabelAllowed(def) {
        if (def.season && def.season !== currentSeason) return false;
        return true;
      },
      update(dt, elapsed) {
        if (currentSeason === 'summer') {
          updateFlowCones(summerFlowItems, elapsed);
          itczGlow.material.opacity = 0.22 + 0.08 * Math.sin(elapsed * 2.5);

          // Stuwingsregen animeren
          const arr = indiaRainLines.geometry.attributes.position.array;
          for (let i = 0; i < indiaRainCount; i++) {
            const s = indiaRainSeeds[i];
            s.y -= dt * s.spd;
            if (s.y < s.minY) s.y = s.maxY;
            const idx = i * 6;
            arr[idx] = s.x;
            arr[idx + 1] = s.y;
            arr[idx + 2] = s.z;
            arr[idx + 3] = s.x + 0.04; // Lichte windschuinte met ZW-moesson mee
            arr[idx + 4] = Math.max(s.minY, s.y - 0.14);
            arr[idx + 5] = s.z - 0.04;
          }
          indiaRainLines.geometry.attributes.position.needsUpdate = true;
        } else {
          updateFlowCones(winterFlowItems, elapsed);
        }
      }
    };
  }

  return {
    buildPhase1Scene,
    buildPhase2Scene,
    buildPhase3Scene,
    buildPhase4Scene
  };
})();
