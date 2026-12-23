/* Climate Change Glacier Retreat & Future Outlook System (Section 7): 1850 - 2100 Timeline + Proglacial Lake */
window.GlacierSim = window.GlacierSim || {};

(function (GS) {
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  // Compute realistic Alpine glacier climate metrics for any year (1850..2100) and scenario ('moderate' | 'high')
  function evaluateClimateState(year, scenario) {
    const y = clamp(year, 1850, 2100);
    const isHigh = scenario === 'high';

    // Historical warming (1850 -> 2025) is shared; post-2025 diverges by climate scenario
    let tempC = 0;
    if (y <= 1950) {
      tempC = lerp(0.0, 0.35, (y - 1850) / 100);
    } else if (y <= 2025) {
      const t = (y - 1950) / 75;
      tempC = 0.35 + Math.pow(t, 1.65) * 1.05; // ~+1.4°C in Alps by 2025
    } else {
      const t = (y - 2025) / 75;
      if (isHigh) {
        tempC = 1.40 + Math.pow(t, 1.25) * 2.40; // ~+3.8°C Alpine warming by 2100
      } else {
        tempC = 1.40 + (1 - Math.pow(1 - t, 1.9)) * 0.45; // Stabilizes around +1.85°C
      }
    }

    // Glacier length normalized (1.0 in 1850 Little Ice Age max -> retreats up-valley)
    let lengthT;
    if (y <= 1950) {
      lengthT = lerp(1.0, 0.84, (y - 1850) / 100);
    } else if (y <= 2025) {
      const t = (y - 1950) / 75;
      lengthT = lerp(0.84, 0.54, Math.pow(t, 1.45));
    } else {
      const t = (y - 2025) / 75;
      if (isHigh) {
        lengthT = lerp(0.54, 0.04, Math.pow(t, 1.15)); // Almost total disappearance by 2100
      } else {
        lengthT = lerp(0.54, 0.32, 1 - Math.pow(1 - t, 1.6)); // Stabilizes in upper valley
      }
    }

    const lengthKm = lerp(0.6, 8.6, lengthT);
    const volumePct = Math.round(Math.pow(clamp(lengthT, 0, 1), 1.45) * 100);
    const snowlineY = lerp(31.5, isHigh ? 64.0 : 50.0, clamp(tempC / 3.8, 0, 1));
    // Snout Z position matching glacier.js
    const snoutZ = lerp(-48.0, 34.5, clamp(lengthT, 0, 1));
    // Lake grows as snout retreats behind the overdeepened basin (z < 28)
    const lakeFill = smoothstep(29, -4, snoutZ);

    let phaseLabel = 'Kleine IJstijd (Maximum)';
    if (y >= 2060 && isHigh) phaseLabel = 'Vrijwel ijsvrij hooggebergte';
    else if (y >= 2035) phaseLabel = 'Sterke terugtrekking & gletsjermeer';
    else if (y >= 1990) phaseLabel = 'Versnelde opwarming';
    else if (y >= 1920) phaseLabel = 'Geleidelijke terugtrekking';

    return {
      year: Math.round(y),
      scenario,
      tempC,
      lengthT,
      lengthKm,
      volumePct,
      snowlineY,
      snoutZ,
      lakeFill,
      phaseLabel
    };
  }

  function createSplashFoamTexture() {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(size * 0.5, size * 0.5, 4, size * 0.5, size * 0.5, size * 0.48);
    g.addColorStop(0.0, 'rgba(248, 254, 255, 0.94)');
    g.addColorStop(0.35, 'rgba(224, 251, 255, 0.68)');
    g.addColorStop(0.70, 'rgba(153, 246, 228, 0.25)');
    g.addColorStop(1.0, 'rgba(94, 234, 212, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    const N = GS.createNoise(41827);
    for (let i = 0; i < 180; i++) {
      const a = N.rand() * Math.PI * 2;
      const r = Math.pow(N.rand(), 0.72) * size * 0.43;
      const px = size * 0.5 + Math.cos(a) * r;
      const py = size * 0.5 + Math.sin(a) * r;
      const rad = 1.2 + N.rand() * 3.8;
      const alpha = (1.0 - r / (size * 0.46)) * (0.28 + N.rand() * 0.5);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  // Dedicated streaky whitewater texture for the falling cascade overlay
  function createCascadeFoamStreakTexture() {
    const w = 256;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(w, h);
    const N = GS.createNoise(88421);

    for (let y = 0; y < h; y++) {
      const v = y / h;
      for (let x = 0; x < w; x++) {
        const u = x / w;
        // Seamless vertical tiling using sin/cos on v
        const cv = Math.cos(v * Math.PI * 2);
        const sv = Math.sin(v * Math.PI * 2);
        const streakA = N.fbm(u * 16.0, cv * 1.4 + sv * 1.4, 3) * 0.5 + 0.5;
        const streakB = N.ridged(u * 22.0 + 3.7, cv * 2.2 - sv * 1.6, 3);
        const foam = clamp(Math.pow(streakA, 1.35) * 0.55 + Math.max(0, streakB - 0.58) * 1.45, 0, 1);
        const idx = (y * w + x) * 4;
        img.data[idx] = Math.round(lerp(82, 252, foam));
        img.data[idx + 1] = Math.round(lerp(205, 255, foam));
        img.data[idx + 2] = Math.round(lerp(214, 255, foam));
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  function createRetreatSystem(scene, textures) {
    const group = new THREE.Group();
    group.visible = false;
    scene.add(group);

    const T = GS.Terrain;
    const N = GS.createNoise(61409);
    const erosionT = 1.0;

    // --- 1. TURQUOISE PROGLACIAL LAKE (GLETSJERMEER) DAMMED BEHIND THE 1850 EINDMORENE ---
    // Spans the overdeepened U-dal basin from z ~ -4 to z ~ +41.7
    const lakeSegX = 28;
    const lakeSegZ = 44;
    const lakeGeo = new THREE.BufferGeometry();
    const lakeVerts = new Float32Array((lakeSegX + 1) * (lakeSegZ + 1) * 3);
    const lakeUvs = new Float32Array((lakeSegX + 1) * (lakeSegZ + 1) * 2);
    const lakeIndices = [];

    for (let iz = 0; iz <= lakeSegZ; iz++) {
      for (let ix = 0; ix <= lakeSegX; ix++) {
        const idx = iz * (lakeSegX + 1) + ix;
        lakeUvs[idx * 2] = (ix / lakeSegX) * 4;
        lakeUvs[idx * 2 + 1] = (iz / lakeSegZ) * 6;
      }
    }
    for (let iz = 0; iz < lakeSegZ; iz++) {
      for (let ix = 0; ix < lakeSegX; ix++) {
        const a = iz * (lakeSegX + 1) + ix;
        const b = a + 1;
        const c = a + (lakeSegX + 1);
        const d = c + 1;
        lakeIndices.push(a, c, b, b, c, d);
      }
    }
    lakeGeo.setAttribute('position', new THREE.BufferAttribute(lakeVerts, 3));
    lakeGeo.setAttribute('uv', new THREE.BufferAttribute(lakeUvs, 2));
    lakeGeo.setIndex(lakeIndices);

    const lakeTex = textures.waterMap.clone();
    lakeTex.needsUpdate = true;
    lakeTex.wrapS = THREE.RepeatWrapping;
    lakeTex.wrapT = THREE.RepeatWrapping;

    const lakeMat = new THREE.MeshStandardMaterial({
      map: lakeTex,
      color: 0x2dd4bf, // Classic glacial rock-flour turquoise!
      emissive: 0x0f5156,
      emissiveIntensity: 0.28,
      roughness: 0.12,
      metalness: 0.35,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide
    });
    const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
    lakeMesh.receiveShadow = true;
    group.add(lakeMesh);

    // --- 2. MORAINE BREACH SPILLWAY & MINI-WATERFALL (CONNECTS GLETSJERMEER -> GLETSJERRIVIER) ---
    const outflowGroup = new THREE.Group();
    outflowGroup.visible = false;
    group.add(outflowGroup);

    // 2a. Wet rocky moraine threshold / cobble sill beneath the cascade (hides any hollow gap under lake lip)
    const SILL_U = 16;
    const SILL_V = 16;
    const sillGeo = new THREE.BufferGeometry();
    const sillVerts = new Float32Array((SILL_U + 1) * (SILL_V + 1) * 3);
    const sillUvs = new Float32Array((SILL_U + 1) * (SILL_V + 1) * 2);
    const sillIndices = [];
    for (let iv = 0; iv <= SILL_V; iv++) {
      for (let iu = 0; iu <= SILL_U; iu++) {
        const idx = iv * (SILL_U + 1) + iu;
        sillUvs[idx * 2] = (iu / SILL_U) * 2.2;
        sillUvs[idx * 2 + 1] = (iv / SILL_V) * 2.2;
      }
    }
    for (let iv = 0; iv < SILL_V; iv++) {
      for (let iu = 0; iu < SILL_U; iu++) {
        const a = iv * (SILL_U + 1) + iu;
        const b = a + 1;
        const c = a + (SILL_U + 1);
        const d = c + 1;
        sillIndices.push(a, c, b, b, c, d);
      }
    }
    sillGeo.setAttribute('position', new THREE.BufferAttribute(sillVerts, 3));
    sillGeo.setAttribute('uv', new THREE.BufferAttribute(sillUvs, 2));
    sillGeo.setIndex(sillIndices);

    const sillMat = new THREE.MeshStandardMaterial({
      map: textures.moraineMap,
      bumpMap: textures.moraineBump,
      bumpScale: 0.72,
      color: 0x6c655c, // Darker wet moraine cobbles beneath outflow
      roughness: 0.86,
      metalness: 0.04,
      side: THREE.DoubleSide
    });
    const sillMesh = new THREE.Mesh(sillGeo, sillMat);
    sillMesh.receiveShadow = true;
    sillMesh.castShadow = true;
    outflowGroup.add(sillMesh);

    // 2b. Animated cascading waterfall & foaming rapids sheet with per-vertex RGBA alpha feathering (zero rectangular seams)
    const WF_U = 20;
    const WF_V = 30;
    const wfGeo = new THREE.BufferGeometry();
    const wfVerts = new Float32Array((WF_U + 1) * (WF_V + 1) * 3);
    const wfCols = new Float32Array((WF_U + 1) * (WF_V + 1) * 4);
    const wfUvs = new Float32Array((WF_U + 1) * (WF_V + 1) * 2);
    const wfIndices = [];
    for (let iv = 0; iv <= WF_V; iv++) {
      for (let iu = 0; iu <= WF_U; iu++) {
        const idx = iv * (WF_U + 1) + iu;
        wfUvs[idx * 2] = (iu / WF_U) * 1.25;
        wfUvs[idx * 2 + 1] = (iv / WF_V) * 2.4;
      }
    }
    for (let iv = 0; iv < WF_V; iv++) {
      for (let iu = 0; iu < WF_U; iu++) {
        const a = iv * (WF_U + 1) + iu;
        const b = a + 1;
        const c = a + (WF_U + 1);
        const d = c + 1;
        wfIndices.push(a, c, b, b, c, d);
      }
    }
    wfGeo.setAttribute('position', new THREE.BufferAttribute(wfVerts, 3));
    wfGeo.setAttribute('color', new THREE.BufferAttribute(wfCols, 4));
    wfGeo.setAttribute('uv', new THREE.BufferAttribute(wfUvs, 2));
    wfGeo.setIndex(wfIndices);

    const wfWaterTex = createCascadeFoamStreakTexture();

    const wfMat = new THREE.MeshStandardMaterial({
      map: wfWaterTex,
      vertexColors: true,
      color: 0xffffff,
      emissive: 0x0e7490,
      emissiveIntensity: 0.36,
      roughness: 0.16,
      metalness: 0.16,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      side: THREE.DoubleSide
    });
    const wfMesh = new THREE.Mesh(wfGeo, wfMat);
    wfMesh.renderOrder = 2;
    wfMesh.receiveShadow = true;
    outflowGroup.add(wfMesh);

    // 2c. Frothy whitewater plunge pool / splash apron at the foot of the mini-waterfall
    const splashTex = createSplashFoamTexture();
    const splashGeo = new THREE.PlaneGeometry(8.0, 4.2, 8, 6);
    splashGeo.rotateX(-Math.PI / 2);
    const splashMat = new THREE.MeshBasicMaterial({
      map: splashTex,
      color: 0xf4feff,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3
    });
    const splashMesh = new THREE.Mesh(splashGeo, splashMat);
    splashMesh.renderOrder = 3;
    outflowGroup.add(splashMesh);

    // 2d. Animated sparkling mist & foam spray particles bouncing at the foot of the cascade
    const SPRAY_COUNT = 38;
    const sprayGeo = new THREE.BufferGeometry();
    const sprayPos = new Float32Array(SPRAY_COUNT * 3);
    const spraySeeds = [];
    for (let i = 0; i < SPRAY_COUNT; i++) {
      spraySeeds.push({
        u: (N.rand() - 0.5) * 2.0,
        phase: N.rand(),
        speed: 0.75 + N.rand() * 0.85,
        zJitter: (N.rand() - 0.5) * 1.1,
        arcH: 0.20 + N.rand() * 0.38
      });
    }
    sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
    const sprayMat = new THREE.PointsMaterial({
      map: textures.snowParticleMap,
      color: 0xe6fbff,
      size: 0.46,
      transparent: true,
      opacity: 0.36,
      depthWrite: false
    });
    const sprayPoints = new THREE.Points(sprayGeo, sprayMat);
    sprayPoints.renderOrder = 4;
    outflowGroup.add(sprayPoints);

    // 2e. Wet moraine cobbles framing the spillway lip & cascade flanks (firmly embedded in the cobble sill)
    const spillwayRockGeo = new THREE.DodecahedronGeometry(0.55, 0);
    const spillwayRockMat = new THREE.MeshStandardMaterial({
      map: textures.rockMap,
      color: 0x6a645c,
      roughness: 0.84,
      metalness: 0.06
    });
    const spillwayRockSpecs = [
      { zFrac: 0.24, u: -0.92, sc: 1.02 },
      { zFrac: 0.27, u: 0.90, sc: 1.08 },
      { zFrac: 0.48, u: -0.88, sc: 0.92 },
      { zFrac: 0.50, u: 0.88, sc: 0.96 },
      { zFrac: 0.72, u: -0.94, sc: 1.10 },
      { zFrac: 0.74, u: 0.92, sc: 0.90 },
      { zFrac: 0.30, u: -0.22, sc: 0.72 },
      { zFrac: 0.64, u: 0.30, sc: 0.68 }
    ];
    const spillwayRocks = spillwayRockSpecs.map((spec, idx) => {
      const m = new THREE.Mesh(spillwayRockGeo, spillwayRockMat);
      m.scale.set(spec.sc * 1.25, spec.sc * 0.62, spec.sc * 1.05);
      m.rotation.set(idx * 1.1, idx * 2.3, idx * 0.7);
      m.castShadow = true;
      m.receiveShadow = true;
      outflowGroup.add(m);
      return { mesh: m, spec };
    });

    // --- 3. SUBTLE 1850 HISTORICAL GLACIER MAXIMUM BOUNDARY MARKER ARC ---
    const arcPts = [];
    const snoutZ1850 = 34.5;
    const cx1850 = T.valleyCenterX(snoutZ1850);
    for (let i = 0; i <= 32; i++) {
      const a = lerp(-Math.PI * 0.48, Math.PI * 0.48, i / 32);
      const x = cx1850 + Math.sin(a) * 15.2;
      const z = snoutZ1850 + Math.cos(a) * 6.8;
      const y = T.getTerrainHeight(x, z, erosionT) + 3.6;
      arcPts.push(new THREE.Vector3(x, y, z));
    }
    const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPts);
    const arcLine = new THREE.Line(
      arcGeo,
      new THREE.LineDashedMaterial({ color: 0xfbbf24, dashSize: 1.5, gapSize: 0.9 })
    );
    arcLine.computeLineDistances();
    group.add(arcLine);

    const _colLake = new THREE.Color(0x2dd4bf);
    const _colFoam = new THREE.Color(0xf6feff);
    const _colRiver = new THREE.Color(0x5eead4);
    const _tmpCol = new THREE.Color();

    let cascadeCenterX = T.valleyCenterX(43.4);
    let cascadeFootY = 3.0;
    let cascadeFoamStrength = 0.0;

    function evalOutflowProfile(z, waterLevel, zLip, zFoot) {
      const cx = T.valleyCenterX(z);
      const terrY = T.getTerrainHeight(cx, z, erosionT);
      const riverY = terrY + 0.30;
      const s = clamp((z - zLip) / Math.max(0.1, zFoot - zLip), 0, 1);
      // Crisp alpine waterfall S-curve with subtle boulder-step cascade ledges
      const dropT = s * s * (3.0 - 2.0 * s);
      const stepRipple = Math.sin(s * Math.PI * 2.5) * 0.065 * Math.sin(s * Math.PI) * clamp((waterLevel - riverY) / 1.4, 0, 1);
      const lipDrawdown = smoothstep(zLip - 0.85, zLip, z) * (1.0 - smoothstep(zLip, zLip + 0.35, z)) * 0.04;
      const y = Math.max(riverY, lerp(waterLevel + 0.015, riverY + 0.04, dropT) - lipDrawdown + stepRipple);
      return { cx, y, terrY, riverY, dropT, s };
    }

    function rebuildOutflowCascade(waterLevel, lakeFill) {
      const zTop = 40.3;
      const zLip = 41.55;
      const zFoot = 43.35;
      const zTail = 45.1;

      // Rebuild rocky cobble sill directly underneath the waterfall (z = 40.2 -> 43.8)
      const sPos = sillGeo.attributes.position;
      for (let iv = 0; iv <= SILL_V; iv++) {
        const vt = iv / SILL_V;
        const z = lerp(40.2, 43.8, vt);
        const prof = evalOutflowProfile(z, waterLevel, zLip, zFoot);
        const sillHalfW = lerp(4.15, 4.35, vt);
        const endBurial = (1.0 - smoothstep(0.0, 0.16, vt)) * 0.78 + smoothstep(0.78, 1.0, vt) * 1.0;

        for (let iu = 0; iu <= SILL_U; iu++) {
          const u = (iu / SILL_U) * 2.0 - 1.0;
          const x = prof.cx + u * sillHalfW;
          const localTerrY = T.getTerrainHeight(x, z, erosionT);
          const shoulder = smoothstep(0.46, 0.78, Math.abs(u)) * (1.0 - smoothstep(0.78, 1.0, Math.abs(u))) * 0.34;
          const outerSink = smoothstep(0.78, 1.0, Math.abs(u)) * 1.12;
          const rockyNoise = (N.fbm(x * 0.55, z * 0.55, 2) * 0.5 + 0.5 - 0.5) * 0.24;
          const y = Math.max(localTerrY - 0.85, prof.y - 0.18 + shoulder + rockyNoise - outerSink - endBurial);
          const idx = iv * (SILL_U + 1) + iu;
          sPos.setXYZ(idx, x, y, z);
        }
      }
      sPos.needsUpdate = true;
      sillGeo.computeVertexNormals();

      // Rebuild cascading waterfall & whitewater rapids sheet (z = 40.3 -> 45.1)
      const wPos = wfGeo.attributes.position;
      const wCol = wfGeo.attributes.color;
      const dropHeight = Math.max(0, waterLevel - (T.getTerrainHeight(T.valleyCenterX(zFoot), zFoot, erosionT) + 0.30));
      const foamStrength = clamp(dropHeight / 1.35, 0.22, 1.0) * smoothstep(0.04, 0.35, lakeFill);
      cascadeFoamStrength = foamStrength;

      for (let iv = 0; iv <= WF_V; iv++) {
        const vt = iv / WF_V;
        const z = lerp(zTop, zTail, vt);
        const prof = evalOutflowProfile(z, waterLevel, zLip, zFoot);
        const pinch = Math.exp(-Math.pow((z - zLip) / 1.35, 2));
        const halfW = lerp(3.45, 3.75, vt) - pinch * 0.65;
        const riverDrift = smoothstep(zFoot, zTail, z) * 0.35;
        const centerX = prof.cx + riverDrift;

        for (let iu = 0; iu <= WF_U; iu++) {
          const u = (iu / WF_U) * 2.0 - 1.0;
          const x = centerX + u * halfW;
          const localTerrY = T.getTerrainHeight(x, z, erosionT);
          const edgeTuck = smoothstep(0.82, 1.0, Math.abs(u)) * 0.18;
          const wave = Math.sin(u * 10.5 + z * 2.6) * 0.05 * Math.sin(prof.s * Math.PI) * foamStrength;
          const y = Math.max(localTerrY + 0.24, prof.y + wave - edgeTuck);

          const idx = iv * (WF_U + 1) + iu;
          wPos.setXYZ(idx, x, y, z);

          // Rich frothy whitewater brightening over the steeper drop + bubbly plunge zone
          const cascadeZone = smoothstep(zLip - 0.25, zLip + 0.35, z) * (1.0 - smoothstep(zFoot - 0.05, zTail - 0.35, z));
          const plungeFoam = Math.exp(-Math.pow((z - zFoot) / 0.78, 2)) * (1.0 - Math.abs(u) * 0.28);
          const streak = (N.fbm(u * 5.2, vt * 8.0, 2) * 0.5 + 0.5);
          const foamAmt = clamp((cascadeZone * (0.68 + streak * 0.32) + plungeFoam * 0.92) * foamStrength, 0, 0.98);
          const riverMix = smoothstep(zLip + 0.3, zFoot + 0.5, z);

          _tmpCol.copy(_colLake).lerp(_colRiver, riverMix).lerp(_colFoam, foamAmt);
          // Smooth per-vertex alpha feathering at lake entry (top) and river merge (bottom)
          const edgeNoise = (N.fbm(u * 3.8, vt * 2.2, 2) * 0.5 + 0.5 - 0.5) * 0.08;
          const topAlpha = smoothstep(0.0, 0.20, vt + edgeNoise);
          const botAlpha = 1.0 - smoothstep(0.74, 1.0, vt - edgeNoise);
          const sideAlpha = 1.0 - smoothstep(0.88, 1.0, Math.abs(u)) * 0.65;
          const alpha = clamp(topAlpha * botAlpha * sideAlpha, 0, 1);
          wCol.setXYZW(idx, _tmpCol.r, _tmpCol.g, _tmpCol.b, alpha);
        }
      }
      wPos.needsUpdate = true;
      wCol.needsUpdate = true;
      wfGeo.computeVertexNormals();

      // Position & conform whitewater plunge-pool foam apron right at the cascade foot
      const footProf = evalOutflowProfile(zFoot + 0.1, waterLevel, zLip, zFoot);
      cascadeCenterX = footProf.cx + 0.15;
      cascadeFootY = footProf.riverY;
      splashMesh.position.set(cascadeCenterX, cascadeFootY + 0.09, zFoot + 0.3);
      const spScale = lerp(0.55, 1.08, foamStrength);
      splashMesh.scale.set(spScale, 1.0, spScale);
      splashMat.opacity = clamp(0.22 + foamStrength * 0.68, 0.14, 0.90);

      // Update spray mist visibility & base positions immediately (even when paused)
      sprayPoints.visible = foamStrength > 0.25;
      sprayMat.opacity = clamp(foamStrength * 0.38, 0.0, 0.40);
      updateSprayParticles(0, false);

      // Seat spillway rocks firmly into the cobble sill along the waterfall
      for (let i = 0; i < spillwayRocks.length; i++) {
        const r = spillwayRocks[i];
        const rz = lerp(zTop + 0.75, zFoot + 0.15, r.spec.zFrac);
        const rProf = evalOutflowProfile(rz, waterLevel, zLip, zFoot);
        const pinch = Math.exp(-Math.pow((rz - zLip) / 1.35, 2));
        const halfW = lerp(3.45, 3.75, r.spec.zFrac) - pinch * 0.65;
        const rx = rProf.cx + r.spec.u * halfW;
        const isMidRock = Math.abs(r.spec.u) < 0.5;
        const ry = isMidRock ? rProf.y - 0.16 : rProf.y + 0.04;
        r.mesh.position.set(rx, ry, rz);
      }
    }

    function updateSprayParticles(dt, isPlaying) {
      if (!sprayPoints.visible) return;
      const pos = sprayGeo.attributes.position;
      for (let i = 0; i < SPRAY_COUNT; i++) {
        const s = spraySeeds[i];
        if (isPlaying) {
          s.phase = (s.phase + dt * s.speed) % 1.0;
        }
        const arc = Math.sin(s.phase * Math.PI);
        const px = cascadeCenterX + s.u * 1.75;
        const pz = 43.35 + s.zJitter * 0.55 + s.phase * 0.95;
        const py = cascadeFootY + 0.08 + arc * s.arcH * cascadeFoamStrength;
        pos.setXYZ(i, px, py, pz);
      }
      pos.needsUpdate = true;
    }

    let lastSnoutZ = 999;
    let foamPulsePhase = 0;

    function updateLake(climate) {
      const showLake = climate.lakeFill > 0.03;
      lakeMesh.visible = showLake;
      outflowGroup.visible = showLake;
      arcLine.visible = climate.year > 1885;
      if (!showLake) return;

      if (Math.abs(climate.snoutZ - lastSnoutZ) < 0.08) return;
      lastSnoutZ = climate.snoutZ;

      const zBack = Math.max(-8.0, climate.snoutZ - 1.5);
      // Curved front boundary matching the exact horseshoe arc of the 1850 eindmorene
      // Eindmorene crest in moraines.js: center (valleyCenterX(z), 34.0), radiusX = 16.0, radiusZ = 8.2
      const moraineCenterZ = 34.0;
      const moraineRadiusX = 16.0;
      const moraineInnerRadiusZ = 7.65;

      // Lake water level sits snugly inside the glacially overdeepened U-trough basin behind the moraine dam
      const waterLevel = T.valleyFloorY(34, erosionT) + 2.15 * smoothstep(0.03, 0.65, climate.lakeFill);

      const pos = lakeGeo.attributes.position;
      const fillWidthScale = Math.sqrt(clamp(climate.lakeFill, 0.14, 1));
      for (let iz = 0; iz <= lakeSegZ; iz++) {
        const tz = iz / lakeSegZ;
        const backHalfW = 12.6 * fillWidthScale;
        const frontHalfW = 15.2 * fillWidthScale;
        const halfW = lerp(backHalfW, frontHalfW, smoothstep(0.15, 0.95, tz));

        for (let ix = 0; ix <= lakeSegX; ix++) {
          const ux = (ix / lakeSegX) * 2 - 1;
          const ellipseRatio = clamp((ux * frontHalfW) / moraineRadiusX, -0.98, 0.98);
          const zFrontLocal = moraineCenterZ + Math.sqrt(Math.max(0, 1 - ellipseRatio * ellipseRatio)) * moraineInnerRadiusZ;
          const z = lerp(zBack, zFrontLocal, tz);
          const cx = T.valleyCenterX(z);
          const x = cx + ux * halfW;

          // Keep lake surface flush into the spillway throat so water flows seamlessly into the waterfall,
          // while gently tucking the outer banks into the inner moraine slopes.
          const outsideSpillway = smoothstep(2.6, 5.2, Math.abs(ux * frontHalfW));
          const frontRimDip = smoothstep(0.88, 1.0, tz) * 0.25 * outsideSpillway;
          const y = waterLevel - frontRimDip;
          const idx = iz * (lakeSegX + 1) + ix;
          pos.setXYZ(idx, x, y, z);
        }
      }
      pos.needsUpdate = true;
      lakeGeo.computeVertexNormals();

      rebuildOutflowCascade(waterLevel, climate.lakeFill);
    }

    function animate(dt, isPlaying) {
      if (!group.visible) return;
      if (isPlaying && lakeMesh.visible) {
        lakeTex.offset.y -= dt * 0.08;
        lakeTex.offset.x += dt * 0.03;
        // Fast lively downstream whitewater streaks over the mini-waterfall & bubbling plunge-pool spray
        wfWaterTex.offset.y -= dt * 2.45;
        foamPulsePhase += dt * 4.2;
        splashMesh.position.z = 43.65 + Math.sin(foamPulsePhase * 0.8) * 0.08;
        splashMesh.rotation.y = Math.sin(foamPulsePhase * 0.5) * 0.04;
        wfMat.emissiveIntensity = 0.34 + Math.sin(foamPulsePhase) * 0.04;
        updateSprayParticles(dt, true);
      }
    }

    return {
      group,
      setVisible(v) { group.visible = v; },
      updateLake,
      animate
    };
  }

  GS.Retreat = {
    evaluateClimateState,
    createRetreatSystem
  };
})(window.GlacierSim);
