/* 3D Mountain Glacier System: Firnbekken Strata, Ice Deformation, Crevasses, Flow Arrows & Cutaways */
window.GlacierSim = window.GlacierSim || {};

(function (GS) {
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // Time-based glacier flow kinematics (Section 3: Beweging over 0..50 jaar)
  const MOVEMENT_START_Z = -26.0;
  const MOVEMENT_MAX_YEARS = 50.0;
  const SPEED_CENTER_M_YR = 85.0; // m/jaar in midden
  const SPEED_EDGE_M_YR = 28.0;   // m/jaar bij rand (|u| = 0.80)
  const METERS_TO_WORLD = 0.0108; // 4250 m -> ~45.9 world units

  function getFlowSpeedMetersPerYear(u) {
    const uNorm = clamp(Math.abs(u) / 0.8, 0, 1);
    return SPEED_EDGE_M_YR + (SPEED_CENTER_M_YR - SPEED_EDGE_M_YR) * (1.0 - uNorm * uNorm);
  }

  function getStakePositionZ(u, years) {
    return MOVEMENT_START_Z + getFlowSpeedMetersPerYear(u) * Math.max(0, years) * METERS_TO_WORLD;
  }

  function getMovementLengthT(years) {
    const p = clamp((years || 0) / MOVEMENT_MAX_YEARS, 0, 1);
    return lerp(0.72, 0.99, p);
  }

  function getMovementErosionT(years) {
    const p = clamp((years || 0) / MOVEMENT_MAX_YEARS, 0, 1);
    return lerp(0.24, 0.92, p);
  }

  function createRibbonGeometry(numPoints) {
    const geo = new THREE.BufferGeometry();
    const verts = new Float32Array(numPoints * 2 * 3);
    const indices = [];
    for (let i = 0; i < numPoints - 1; i++) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geo.setIndex(indices);
    return geo;
  }

  // Computes glacier half-width and vertical ice thickness at any world (x, z)
  // Returns { baseY, topY, thickness, halfWidth, normX, snoutZ }
  function sampleGlacierProfile(x, z, state) {
    const T = GS.Terrain;
    const cx = T.valleyCenterX(z);
    const dx = x - cx;
    const absDx = Math.abs(dx);

    const erosionT = state.erosionT || 0;
    const formationT = state.formationT === undefined ? 1 : state.formationT;
    const lengthT = state.lengthT === undefined ? 1 : state.lengthT;
    const crevasseAmt = state.crevasseAmt || 0;
    const flowPhase = state.flowPhase || 0;
    const tunnelOpen = !!state.tunnelOpen;

    // Glacier spans from headwall z = -68 down to dynamic snoutZ
    const headZ = -68;
    // During formation (Section 2), snout expands from -40 to +14; full glacier reaches +34; retreats in Section 7
    const maxSnoutZ = 34.5;
    const minSnoutZ = -48.0;
    const snoutZ = lerp(minSnoutZ, maxSnoutZ, clamp(lengthT, 0, 1));

    // Glacier half-width: wide bowl in Firnbekken (-68 to -34), streamlined tongue in valley
    const inFirn = 1.0 - smoothstep(-60, -28, z);
    const baseHalfWidth = lerp(11.5 + erosionT * 3.8, 22.5, inFirn) * lerp(0.55, 1.0, smoothstep(0.05, 0.75, formationT));
    // Taper width near snout (keep broad natural ice shoulders around Gletsjerpoort when tunnelOpen)
    const snoutTaperRaw = 1.0 - smoothstep(snoutZ - 14, snoutZ + 0.5, z);
    const snoutTaper = tunnelOpen ? lerp(0.28, 1.0, snoutTaperRaw) : snoutTaperRaw;
    const headTaper = smoothstep(headZ - 2, headZ + 12, z);
    const halfWidth = Math.max(0.5, baseHalfWidth * Math.sqrt(clamp(snoutTaper, 0, 1)) * (0.4 + 0.6 * headTaper));

    const normX = absDx / Math.max(0.001, halfWidth);
    const terrainY = T.sampleCachedHeight ? T.sampleCachedHeight(x, z, erosionT) : T.getTerrainHeight(x, z, erosionT);

    if (z < headZ || z > snoutZ || normX >= 1.0 || formationT <= 0.01) {
      return { baseY: terrainY, topY: terrainY, thickness: 0, halfWidth, normX, snoutZ };
    }

    // Parabolic cross-sectional ice thickness (thickest in center, rounded parabolic dome)
    const crossProfile = Math.pow(Math.max(0, 1.0 - normX * normX), 0.62);

    // Longitudinal thickness profile: thick in Firnbekken & middle tongue, sculpted rounded snout brow at front
    const snoutSlopeRaw = Math.pow(clamp((snoutZ - z) / 14.0, 0, 1), 0.48);
    // When Gletsjerpoort is open, preserve a realistic sculpted ice brow (~5.6 units at center) arching cleanly over the portal!
    const snoutSlope = tunnelOpen ? lerp(0.49, 1.0, snoutSlopeRaw) : snoutSlopeRaw;
    const headSlope = smoothstep(headZ, headZ + 14, z);
    const baseMaxThick = lerp(11.8, 15.6, inFirn) * lerp(0.18, 1.0, formationT) * lerp(0.45, 1.0, clamp(lengthT, 0, 1));
    let thickness = baseMaxThick * crossProfile * snoutSlope * headSlope;

    // Subtle longitudinal wave deformation (glacier flow ogives / creep undulations)
    const centerSpeedBoost = 1.0 - normX * normX;
    const ogive = Math.sin((z * 0.34 - flowPhase * 1.4 - centerSpeedBoost * 2.2)) * 0.32 * smoothstep(-32, 24, z);
    thickness += ogive * crossProfile;

    // Dramatic transverse CREVASSES (gletsjerspleten) over the convex bedrock step around z = -6
    if (crevasseAmt > 0.01 && z > -24 && z < 16) {
      const zoneMask = Math.exp(-Math.pow((z + 5.5) / 11.5, 2)) * (1.0 - smoothstep(0.65, 0.96, normX));
      // Parabolic curved crevasses bending forward in center due to faster flow!
      const curvedZ = z - (1.0 - normX * normX) * 2.6 - flowPhase * 1.8;
      const wave = Math.sin(curvedZ * 1.38);
      if (wave > 0.42) {
        const crackDepth = Math.pow((wave - 0.42) / 0.58, 1.55) * 4.6 * zoneMask * crevasseAmt;
        thickness = Math.max(0.6, thickness - crackDepth);
      }
      // Marginal chevron crevasses near glacier edges
      const edgeMask = smoothstep(0.45, 0.85, normX) * (1.0 - smoothstep(0.85, 0.99, normX));
      const chevWave = Math.sin((z + absDx * 0.75 - flowPhase * 1.2) * 1.5);
      if (chevWave > 0.55) {
        thickness = Math.max(0.4, thickness - ((chevWave - 0.55) / 0.45) * 2.4 * edgeMask * crevasseAmt);
      }
    }

    // Subglacial Gletsjertunnel & Gletsjerpoort arch cavity at the base near the glacier front!
    let baseLift = 0;
    if (tunnelOpen && z > -4 && z <= snoutZ + 0.5) {
      const tProg = smoothstep(-4, snoutZ, z);
      const tunnelHalfW = lerp(2.15, 3.88, tProg);
      if (absDx < tunnelHalfW) {
        const u = absDx / tunnelHalfW;
        const archHeight = Math.sqrt(Math.max(0, 1.0 - u * u)) * lerp(2.25, 3.9, tProg);
        // Taper smoothly so tunnel opens cleanly at the Gletsjerpoort snout
        const tunnelMask = smoothstep(-4, 6, z);
        baseLift = archHeight * tunnelMask;
      }
    }

    const baseY = terrainY + baseLift;
    // Keep solid contoured ice above the tunnel arch so the glacier brow wraps smoothly around the Gletsjerpoort
    const minRoofClearance = tunnelOpen && baseLift > 0.05 ? 1.55 : 0.15;
    const topY = Math.max(baseY + minRoofClearance, terrainY + thickness);

    return {
      baseY,
      topY,
      thickness: Math.max(0, topY - baseY),
      halfWidth,
      normX,
      snoutZ
    };
  }

  function createGlacierSystem(scene, textures, terrainSys) {
    const group = new THREE.Group();
    scene.add(group);

    // Grid resolution tuned for smooth glacier surface + crevasses at high FPS
    const SEG_U = 42; // across glacier width (-1..+1)
    const SEG_V = 72; // along glacier length (headZ..snoutZ)

    // --- 1. MAIN GLACIER TOP SURFACE MESH ---
    const topGeo = new THREE.BufferGeometry();
    const vertCount = (SEG_U + 1) * (SEG_V + 1);
    const positions = new Float32Array(vertCount * 3);
    const colors = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices = [];

    for (let iv = 0; iv <= SEG_V; iv++) {
      for (let iu = 0; iu <= SEG_U; iu++) {
        const idx = iv * (SEG_U + 1) + iu;
        uvs[idx * 2] = iu / SEG_U;
        uvs[idx * 2 + 1] = iv / SEG_V;
      }
    }
    for (let iv = 0; iv < SEG_V; iv++) {
      for (let iu = 0; iu < SEG_U; iu++) {
        const a = iv * (SEG_U + 1) + iu;
        const b = a + 1;
        const c = a + (SEG_U + 1);
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    topGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    topGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    topGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    topGeo.setIndex(indices);

    const iceMat = new THREE.MeshStandardMaterial({
      map: textures.iceMap,
      bumpMap: textures.iceBump,
      bumpScale: 0.2,
      vertexColors: true,
      roughness: 0.26,
      metalness: 0.05,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide
    });

    const topMesh = new THREE.Mesh(topGeo, iceMat);
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    group.add(topMesh);

    // --- 2. GLACIER UNDERSIDE (SUBGLACIAL ICE CEILING — lets user fly UNDERNEATH the glacier!) ---
    const underGeo = new THREE.BufferGeometry();
    const underPositions = new Float32Array(vertCount * 3);
    underGeo.setAttribute('position', new THREE.BufferAttribute(underPositions, 3));
    underGeo.setAttribute('uv', new THREE.BufferAttribute(uvs.slice(), 2));
    const underIndices = [];
    for (let iv = 0; iv < SEG_V; iv++) {
      for (let iu = 0; iu < SEG_U; iu++) {
        const a = iv * (SEG_U + 1) + iu;
        const b = a + 1;
        const c = a + (SEG_U + 1);
        const d = c + 1;
        underIndices.push(a, b, c, b, d, c);
      }
    }
    underGeo.setIndex(underIndices);

    const underMat = new THREE.MeshStandardMaterial({
      map: textures.iceMap,
      color: 0x3898d4,
      emissive: 0x0b3556,
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.08,
      side: THREE.DoubleSide
    });
    const underMesh = new THREE.Mesh(underGeo, underMat);
    group.add(underMesh);

    // --- 2b. SCULPTED SEAMLESS GLACIER SNOUT BROW / PORTAL FACE (carved straight from glacier ice!) ---
    const SNOUT_ROWS = 4;
    const snoutFaceGeo = new THREE.BufferGeometry();
    const snoutFaceVertCount = (SEG_U + 1) * (SNOUT_ROWS + 1);
    const snoutFacePos = new Float32Array(snoutFaceVertCount * 3);
    const snoutFaceCol = new Float32Array(snoutFaceVertCount * 3);
    const snoutFaceUvs = new Float32Array(snoutFaceVertCount * 2);
    const snoutFaceIdx = [];
    for (let ir = 0; ir <= SNOUT_ROWS; ir++) {
      for (let iu = 0; iu <= SEG_U; iu++) {
        const idx = ir * (SEG_U + 1) + iu;
        // Match topMesh UV texel density seamlessly so there is zero texture seam across the snout brow!
        snoutFaceUvs[idx * 2] = iu / SEG_U;
        snoutFaceUvs[idx * 2 + 1] = 1.0 + (ir / SNOUT_ROWS) * 0.055;
      }
    }
    for (let ir = 0; ir < SNOUT_ROWS; ir++) {
      for (let iu = 0; iu < SEG_U; iu++) {
        const a = ir * (SEG_U + 1) + iu;
        const b = a + 1;
        const c = a + (SEG_U + 1);
        const d = c + 1;
        snoutFaceIdx.push(a, c, b, b, c, d);
      }
    }
    snoutFaceGeo.setAttribute('position', new THREE.BufferAttribute(snoutFacePos, 3));
    snoutFaceGeo.setAttribute('color', new THREE.BufferAttribute(snoutFaceCol, 3));
    snoutFaceGeo.setAttribute('uv', new THREE.BufferAttribute(snoutFaceUvs, 2));
    snoutFaceGeo.setIndex(snoutFaceIdx);
    const snoutFaceMesh = new THREE.Mesh(snoutFaceGeo, iceMat);
    snoutFaceMesh.castShadow = true;
    snoutFaceMesh.receiveShadow = true;
    snoutFaceMesh.visible = false;
    group.add(snoutFaceMesh);

    // --- 3. LONGITUDINAL STRATIFIED ICE CROSS-SECTION WALL (Sneeuw -> Firn -> Gletsjerijs) ---
    // Exposed whenever Geological Cross-Section Mode OR Section 2 Firnbekken cutaway is active!
    const crossGeo = new THREE.BufferGeometry();
    const crossVerts = new Float32Array((SEG_V + 1) * 2 * 3);
    const crossUvs = new Float32Array((SEG_V + 1) * 2 * 2);
    const crossIndices = [];
    for (let i = 0; i < SEG_V; i++) {
      const a = i * 2;
      crossIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    crossGeo.setAttribute('position', new THREE.BufferAttribute(crossVerts, 3));
    crossGeo.setAttribute('uv', new THREE.BufferAttribute(crossUvs, 2));
    crossGeo.setIndex(crossIndices);

    const crossMat = new THREE.MeshStandardMaterial({
      map: textures.firnCrossMap,
      roughness: 0.32,
      metalness: 0.05,
      side: THREE.DoubleSide
    });
    const crossWallMesh = new THREE.Mesh(crossGeo, crossMat);
    crossWallMesh.visible = false;
    group.add(crossWallMesh);

    // --- 4. SECTION 2 FIRNBEKKEN DEDICATED TRANSVERSE STRATA CUTAWAY ---
    // Clean geological cross-section slice right across the Firnbekken bowl showing Snow -> Firn -> Ice compression!
    const firnCutSegs = 40;
    const firnCutGeo = new THREE.BufferGeometry();
    const firnCutVerts = new Float32Array((firnCutSegs + 1) * 2 * 3);
    const firnCutUvs = new Float32Array((firnCutSegs + 1) * 2 * 2);
    const firnCutIndices = [];
    for (let i = 0; i < firnCutSegs; i++) {
      const a = i * 2;
      firnCutIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    firnCutGeo.setAttribute('position', new THREE.BufferAttribute(firnCutVerts, 3));
    firnCutGeo.setAttribute('uv', new THREE.BufferAttribute(firnCutUvs, 2));
    firnCutGeo.setIndex(firnCutIndices);

    const firnCutMesh = new THREE.Mesh(firnCutGeo, crossMat);
    firnCutMesh.visible = false;
    group.add(firnCutMesh);

    // --- 5. ANIMATED 3D MOVEMENT ARROWS (Section 3: Glacier Movement) ---
    const arrowsGroup = new THREE.Group();
    arrowsGroup.visible = false;
    group.add(arrowsGroup);

    const arrowMatCenter = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.65,
      roughness: 0.25
    });
    const arrowMatSide = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      emissive: 0x2563eb,
      emissiveIntensity: 0.45,
      roughness: 0.3
    });

    function buildArrowMesh(isCenter) {
      const g = new THREE.Group();
      const mat = isCenter ? arrowMatCenter : arrowMatSide;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 3.2, 10), mat);
      shaft.rotation.x = Math.PI / 2;
      shaft.position.z = -1.2;
      g.add(shaft);

      const head = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.9, 12), mat);
      head.rotation.x = Math.PI / 2;
      head.position.z = 1.2;
      g.add(head);
      return g;
    }

    const flowArrows = [];
    const lanes = [
      { u: 0.0, speed: 1.0, scale: 1.15, isCenter: true },
      { u: -0.52, speed: 0.62, scale: 0.82, isCenter: false },
      { u: 0.52, speed: 0.62, scale: 0.82, isCenter: false }
    ];
    for (let l = 0; l < lanes.length; l++) {
      const count = lanes[l].isCenter ? 6 : 5;
      for (let i = 0; i < count; i++) {
        const mesh = buildArrowMesh(lanes[l].isCenter);
        mesh.scale.setScalar(lanes[l].scale);
        arrowsGroup.add(mesh);
        flowArrows.push({
          mesh,
          laneU: lanes[l].u,
          speed: lanes[l].speed,
          basePhase: i / count,
          phase: i / count
        });
      }
    }

    // --- 6. TIME-BASED DEFORMATION SURVEY STAKES, BASELINE, TRAILS & DECADE SNAPSHOTS (Section 3) ---
    const stakesGroup = new THREE.Group();
    stakesGroup.visible = false;
    group.add(stakesGroup);

    // 6a. Fixed Start Reference Line (t = 0 jaar) + Bedrock Anchor Beacons on Valley Walls
    const BASELINE_PTS = 25;
    const baselineGeo = createRibbonGeometry(BASELINE_PTS);
    const baselineMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const baselineMesh = new THREE.Mesh(baselineGeo, baselineMat);
    baselineMesh.frustumCulled = false;
    stakesGroup.add(baselineMesh);

    const anchorMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.3,
      roughness: 0.35
    });
    const anchorTopMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.55,
      roughness: 0.3
    });
    const anchorBeacons = [-1.07, 1.07].map((sideU) => {
      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.8, 10), anchorMat);
      post.position.y = 1.9;
      g.add(post);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 12), anchorTopMat);
      beacon.position.y = 3.9;
      g.add(beacon);
      stakesGroup.add(g);
      return { mesh: g, sideU };
    });

    // 6b. 10-Year Milestone Parabolic Ghost Curves (10 jr, 20 jr, 30 jr, 40 jr)
    const DECADE_MARKS = [10, 20, 30, 40];
    const DECADE_PTS = 21;
    const decadeCurves = DECADE_MARKS.map((yr) => {
      const geo = createRibbonGeometry(DECADE_PTS);
      const mat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      stakesGroup.add(mesh);
      return { years: yr, geo, mat, mesh };
    });

    // 6c. Displacement Trails behind each Survey Stake (from t = 0 to current time)
    const stakeCount = 11;
    const TRAIL_PTS = 18;
    const trailMat = new THREE.MeshBasicMaterial({
      color: 0xfdba74,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const stakeTrails = [];

    // 6d. Live Survey Stakes + Bold Parabolic Surface Ribbon + Cap Wire
    const stakes = [];
    const stakeMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xc2410c,
      emissiveIntensity: 0.42,
      roughness: 0.38
    });
    const stakeCapMat = new THREE.MeshStandardMaterial({
      color: 0xffedd5,
      emissive: 0xf97316,
      emissiveIntensity: 0.65,
      roughness: 0.25
    });

    const STAKE_RIBBON_PTS = 25;
    const stakeRibbonGeo = createRibbonGeometry(STAKE_RIBBON_PTS);
    const stakeRibbonMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const stakeRibbonMesh = new THREE.Mesh(stakeRibbonGeo, stakeRibbonMat);
    stakeRibbonMesh.frustumCulled = false;
    stakesGroup.add(stakeRibbonMesh);

    const stakeLineGeo = new THREE.BufferGeometry();
    const stakeLinePos = new Float32Array(stakeCount * 3);
    stakeLineGeo.setAttribute('position', new THREE.BufferAttribute(stakeLinePos, 3));
    const stakeLine = new THREE.Line(
      stakeLineGeo,
      new THREE.LineBasicMaterial({ color: 0xfdba74, linewidth: 2 })
    );
    stakeLine.frustumCulled = false;
    stakesGroup.add(stakeLine);

    for (let i = 0; i < stakeCount; i++) {
      const u = lerp(-0.8, 0.8, i / (stakeCount - 1));
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.0, 8), stakeMat);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 10), stakeCapMat);
      cap.position.y = 1.55;
      pole.add(cap);
      stakesGroup.add(pole);
      stakes.push({ mesh: pole, u });

      const tGeo = createRibbonGeometry(TRAIL_PTS);
      const tMesh = new THREE.Mesh(tGeo, trailMat);
      tMesh.visible = false;
      tMesh.frustumCulled = false;
      stakesGroup.add(tMesh);
      stakeTrails.push({ geo: tGeo, mesh: tMesh, u });
    }

    // --- 7. MOVING SURFACE TRACER BOULDERS ("Lopende band" van gletsjerijs over tijd) ---
    const bouldersGroup = new THREE.Group();
    bouldersGroup.visible = false;
    group.add(bouldersGroup);

    const boulderTrailsGroup = new THREE.Group();
    boulderTrailsGroup.visible = false;
    group.add(boulderTrailsGroup);

    const boulderMat = new THREE.MeshStandardMaterial({
      color: 0x5c5349,
      roughness: 0.88,
      metalness: 0.06
    });
    const boulderRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide
    });
    const boulderTrailMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    const tracerBoulderSpecs = [
      { startZ: -44.0, u: -0.14, size: 1.05, sx: 1.2, sy: 0.82, sz: 1.0, rot: 0.4 },
      { startZ: -44.0, u: 0.58,  size: 0.92, sx: 1.0, sy: 0.78, sz: 1.18, rot: 1.3 },
      { startZ: -35.0, u: 0.16,  size: 1.12, sx: 1.15, sy: 0.85, sz: 0.95, rot: 2.1 },
      { startZ: -35.0, u: -0.62, size: 0.96, sx: 0.95, sy: 0.8, sz: 1.12, rot: 0.9 },
      { startZ: -19.0, u: -0.06, size: 1.08, sx: 1.18, sy: 0.84, sz: 1.05, rot: 2.8 },
      { startZ: -19.0, u: 0.60,  size: 0.90, sx: 1.05, sy: 0.76, sz: 1.15, rot: 1.7 }
    ];

    const BOULDER_TRAIL_PTS = 16;
    const tracerBoulders = tracerBoulderSpecs.map((spec) => {
      const holder = new THREE.Group();
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(spec.size, 0), boulderMat);
      rock.scale.set(spec.sx, spec.sy, spec.sz);
      rock.rotation.set(spec.rot, spec.rot * 1.4, spec.rot * 0.6);
      rock.castShadow = true;
      rock.receiveShadow = true;
      holder.add(rock);

      const halo = new THREE.Mesh(new THREE.RingGeometry(spec.size * 1.05, spec.size * 1.35, 18), boulderRingMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = -spec.size * 0.35;
      holder.add(halo);
      bouldersGroup.add(holder);

      const trailGeo = createRibbonGeometry(BOULDER_TRAIL_PTS);
      const trailMesh = new THREE.Mesh(trailGeo, boulderTrailMat);
      trailMesh.visible = false;
      trailMesh.frustumCulled = false;
      boulderTrailsGroup.add(trailMesh);

      return { spec, mesh: holder, rock, trailGeo, trailMesh };
    });

    // --- 7. LAND IMPACT AT ADVANCING SNOUT (Section 3: Opgeduwde puinwal / stuwwal & schuurpuin) ---
    const pushImpactGroup = new THREE.Group();
    pushImpactGroup.visible = false;
    group.add(pushImpactGroup);

    const PUSH_ARC_SEGS = 24;
    const PUSH_CROSS_SEGS = 6;
    const pushRidgeGeo = new THREE.BufferGeometry();
    const pushVerts = new Float32Array((PUSH_ARC_SEGS + 1) * (PUSH_CROSS_SEGS + 1) * 3);
    const pushUvs = new Float32Array((PUSH_ARC_SEGS + 1) * (PUSH_CROSS_SEGS + 1) * 2);
    const pushIndices = [];
    for (let i = 0; i <= PUSH_ARC_SEGS; i++) {
      for (let j = 0; j <= PUSH_CROSS_SEGS; j++) {
        const idx = i * (PUSH_CROSS_SEGS + 1) + j;
        pushUvs[idx * 2] = (j / PUSH_CROSS_SEGS) * 1.5;
        pushUvs[idx * 2 + 1] = (i / PUSH_ARC_SEGS) * 5.0;
      }
    }
    for (let i = 0; i < PUSH_ARC_SEGS; i++) {
      for (let j = 0; j < PUSH_CROSS_SEGS; j++) {
        const a = i * (PUSH_CROSS_SEGS + 1) + j;
        const b = a + 1;
        const c = a + (PUSH_CROSS_SEGS + 1);
        const d = c + 1;
        pushIndices.push(a, c, b, b, c, d);
      }
    }
    pushRidgeGeo.setAttribute('position', new THREE.BufferAttribute(pushVerts, 3));
    pushRidgeGeo.setAttribute('uv', new THREE.BufferAttribute(pushUvs, 2));
    pushRidgeGeo.setIndex(pushIndices);

    const pushRidgeMat = new THREE.MeshStandardMaterial({
      map: textures.moraineMap,
      bumpMap: textures.moraineBump,
      bumpScale: 0.75,
      color: 0x8d8170,
      roughness: 0.94,
      metalness: 0.03,
      side: THREE.DoubleSide
    });
    const pushRidgeMesh = new THREE.Mesh(pushRidgeGeo, pushRidgeMat);
    pushRidgeMesh.castShadow = true;
    pushRidgeMesh.receiveShadow = true;
    pushRidgeMesh.frustumCulled = false;
    pushImpactGroup.add(pushRidgeMesh);

    // Angular boulders bulldozed along the advancing front arc
    const pushRockGeo = new THREE.DodecahedronGeometry(0.75, 0);
    const pushRockMat = new THREE.MeshStandardMaterial({
      map: textures.moraineMap,
      color: 0x6f675b,
      roughness: 0.92
    });
    const pushBoulders = [];
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(pushRockGeo, pushRockMat);
      const frac = i / 17;
      const sc = 0.65 + ((i * 37) % 10) * 0.095;
      m.scale.set(sc * 1.2, sc * 0.8, sc);
      m.castShadow = true;
      m.receiveShadow = true;
      pushImpactGroup.add(m);
      pushBoulders.push({
        mesh: m,
        arcT: frac,
        radialJitter: (((i * 29) % 11) / 10 - 0.5) * 1.4,
        rotOffset: i * 0.73,
        scaleY: sc * 0.8
      });
    }

    // Clipping planes for Geological Cross-Section OR Section 6 Lower Meltwater Cutaway
    const meltCutPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 2.5);

    // State container
    const state = {
      visible: false,
      erosionT: 0,
      formationT: 1,
      lengthT: 1,
      crevasseAmt: 0.3,
      flowPhase: 0,
      flowSpeedMult: 1.0,
      movementYears: 0,
      timeDrivenFlow: false,
      seasonSnowlineZ: null,
      seasonSnowCover: null,
      tunnelOpen: false,
      crossSectionActive: false,
      firnCutawayActive: false,
      meltwaterCutawayActive: false,
      semiTransparent: false,
      showArrows: false
    };

    const tmpCol = new THREE.Color();

    function rebuildGlacierMeshes() {
      if (!state.visible || state.formationT <= 0.01) {
        topMesh.visible = false;
        underMesh.visible = false;
        snoutFaceMesh.visible = false;
        crossWallMesh.visible = false;
        firnCutMesh.visible = false;
        return;
      }

      topMesh.visible = true;
      underMesh.visible = !state.semiTransparent;

      const T = GS.Terrain;
      const headZ = -68;
      const snoutZ = lerp(-48.0, 34.5, clamp(state.lengthT, 0, 1));
      // If Section 2 Firnbekken transverse cutaway is active, slice glacier at z = -34 to show snow->firn->ice bowl!
      const effectiveEndZ = state.firnCutawayActive ? Math.min(snoutZ, -32.5) : snoutZ;

      const pos = topGeo.attributes.position;
      const col = topGeo.attributes.color;
      const uPos = underGeo.attributes.position;

      for (let iv = 0; iv <= SEG_V; iv++) {
        const vT = iv / SEG_V;
        const z = lerp(headZ, effectiveEndZ, vT);
        const cx = T.valleyCenterX(z);

        // Determine local halfWidth once for this row
        const centerSample = sampleGlacierProfile(cx, z, state);
        const hw = centerSample.halfWidth;

        for (let iu = 0; iu <= SEG_U; iu++) {
          const uNorm = (iu / SEG_U) * 2.0 - 1.0; // -1..+1
          const x = cx + uNorm * hw;
          const idx = iv * (SEG_U + 1) + iu;

          const s = sampleGlacierProfile(x, z, state);
          pos.setXYZ(idx, x, s.topY, z);

          // Underside sits cleanly above terrain (keep front mouth open when Gletsjerpoort is active!)
          const isEdge = Math.abs(uNorm) > 0.96 || iv === 0 || (iv === SEG_V && !state.tunnelOpen);
          const underY = isEdge ? s.topY : Math.min(s.topY - 0.12, s.baseY + (state.tunnelOpen && iv >= SEG_V - 2 ? 0.08 : 0.22));
          uPos.setXYZ(idx, x, underY, z);

          // Vertex coloring: crisp bright snow in Firnbekken -> luminous blue-white glacier ice -> deep cyan inside crevasses & dirty debris near edges/snout
          const inFirn = 1.0 - smoothstep(-58, -24, z);
          const nearSnout = smoothstep(effectiveEndZ - 16, effectiveEndZ, z);
          const nearMargin = smoothstep(0.68, 0.98, Math.abs(uNorm));

          // Detect crevasse dip by comparing to expected smooth thickness
          const expectedThick = lerp(11.8, 15.6, inFirn) * lerp(0.18, 1.0, state.formationT) *
            Math.pow(Math.max(0, 1.0 - uNorm * uNorm), 0.62) *
            Math.pow(clamp((snoutZ - z) / 14.0, 0, 1), 0.48);
          const crevDip = clamp((expectedThick - s.thickness) / 3.8, 0, 1);

          let r = lerp(0.84, 0.98, inFirn);
          let g = lerp(0.93, 0.99, inFirn);
          let b = lerp(0.99, 1.00, inFirn);

          // Seasonal snow cover vs exposed bare summer glacier ice below seasonal snowline
          if (state.seasonSnowlineZ !== null) {
            const aboveSnowline = 1.0 - smoothstep(state.seasonSnowlineZ - 4.5, state.seasonSnowlineZ + 5.5, z);
            const winterBlanket = state.seasonSnowCover !== null ? state.seasonSnowCover : 0;
            const snowFactor = clamp(Math.max(aboveSnowline, winterBlanket * 0.92), 0, 1);
            // Exposed bare glacier ice (ablation zone in summer) vs fresh winter snow
            r = lerp(0.66, 0.98, snowFactor);
            g = lerp(0.82, 0.99, snowFactor);
            b = lerp(0.94, 1.00, snowFactor);
          }

          // Parabolic ogive flow bands when demonstrating glacier movement (makes bulk ice flow unmistakable!)
          if (state.timeDrivenFlow && z > -46) {
            const centerLead = (1.0 - uNorm * uNorm) * 4.4;
            const ogiveWave = Math.sin((z - centerLead - state.flowPhase * 2.2) * 0.44);
            const bandMask = smoothstep(-46, -24, z) * (1.0 - nearMargin * 0.65);
            const bandAmt = (ogiveWave * 0.5 + 0.5) * 0.17 * bandMask;
            r = lerp(r, 0.56, bandAmt);
            g = lerp(g, 0.80, bandAmt);
            b = lerp(b, 0.96, bandAmt);
          }

          // Deep glacial cyan inside crevasses!
          if (crevDip > 0.08) {
            r = lerp(r, 0.16, crevDip * 0.92);
            g = lerp(g, 0.56, crevDip * 0.72);
            b = lerp(b, 0.88, crevDip * 0.35);
          }

          // Subtle moraine dust along edges & ablation zone snout
          const seasonDustMult = state.seasonSnowCover !== null ? lerp(1.45, 0.25, state.seasonSnowCover) : 1.0;
          const dust = (nearMargin * 0.38 * (1 - inFirn) + nearSnout * 0.16) * seasonDustMult;
          r = lerp(r, 0.66, clamp(dust, 0, 0.72));
          g = lerp(g, 0.68, clamp(dust, 0, 0.72));
          b = lerp(b, 0.72, clamp(dust, 0, 0.72));

          tmpCol.setRGB(r, g, b);
          col.setXYZ(idx, tmpCol.r, tmpCol.g, tmpCol.b);
        }
      }

      pos.needsUpdate = true;
      col.needsUpdate = true;
      topGeo.computeVertexNormals();

      uPos.needsUpdate = true;
      if (state.tunnelOpen || state.crossSectionActive || state.meltwaterCutawayActive) {
        underGeo.computeVertexNormals();
      }

      // Update Sculpted Seamless Glacier Snout Brow & Portal Arch Face (connects top brow smoothly down to arch/ground)
      const showSnoutFace = state.tunnelOpen && !state.firnCutawayActive;
      snoutFaceMesh.visible = showSnoutFace;
      if (showSnoutFace) {
        const sp = snoutFaceGeo.attributes.position;
        const sc = snoutFaceGeo.attributes.color;
        const zFront = effectiveEndZ;
        const cxFront = T.valleyCenterX(zFront);
        const cFront = sampleGlacierProfile(cxFront, zFront, state);
        const hwFront = cFront.halfWidth;
        const lastRowBase = SEG_V * (SEG_U + 1);

        for (let iu = 0; iu <= SEG_U; iu++) {
          const uNorm = (iu / SEG_U) * 2.0 - 1.0;
          const x = cxFront + uNorm * hwFront;
          const s = sampleGlacierProfile(x, zFront, state);
          const topIdx = lastRowBase + iu;
          const tr = col.getX(topIdx);
          const tg = col.getY(topIdx);
          const tb = col.getZ(topIdx);
          const isOverPortal = s.baseY > (T.sampleCachedHeight ? T.sampleCachedHeight(x, zFront, state.erosionT) : T.getTerrainHeight(x, zFront, state.erosionT)) + 0.15;

          for (let ir = 0; ir <= SNOUT_ROWS; ir++) {
            const rt = ir / SNOUT_ROWS;
            const y = lerp(s.topY, s.baseY, rt);
            // Organic rounded ice-cliff brow curving gently outward then tucking back into the ice cave lip
            const zCurve = Math.sin(rt * Math.PI) * 0.48 * (1.0 - uNorm * uNorm);
            const idx = ir * (SEG_U + 1) + iu;
            sp.setXYZ(idx, x, y, zFront + zCurve);

            // Smooth color transition from surface snow/ice at brow to luminous glacial cyan near portal rim
            const iceTint = isOverPortal ? rt * 0.58 : rt * 0.32;
            sc.setXYZ(
              idx,
              lerp(tr, 0.34, iceTint),
              lerp(tg, 0.72, iceTint),
              lerp(tb, 0.94, iceTint)
            );
          }
        }
        sp.needsUpdate = true;
        sc.needsUpdate = true;
        snoutFaceGeo.computeVertexNormals();
      }

      // Update Longitudinal Cross-Section Wall (Snow -> Firn -> Ice strata along active clipping plane)
      const showLongCross = state.crossSectionActive || state.meltwaterCutawayActive;
      crossWallMesh.visible = showLongCross;
      if (showLongCross) {
        const cp = crossGeo.attributes.position;
        const cuv = crossGeo.attributes.uv;
        const cutX = state.crossSectionActive ? 0.2 : 2.5;
        const cutStartZ = state.meltwaterCutawayActive && !state.crossSectionActive ? -14 : headZ;
        for (let iv = 0; iv <= SEG_V; iv++) {
          const t = iv / SEG_V;
          const z = lerp(cutStartZ, effectiveEndZ, t);
          const s = sampleGlacierProfile(cutX, z, state);
          const topIdx = iv * 2;
          const botIdx = topIdx + 1;
          cp.setXYZ(topIdx, cutX, s.topY, z);
          cp.setXYZ(botIdx, cutX, s.baseY, z);

          // Map vertical strata based on compression stage (formationT):
          // Three.js CanvasTexture has flipY=true -> v=1.0 is canvas top (white snow), v=0.0 is canvas bottom (deep blue glacial ice)
          const strataDepth = lerp(0.32, 1.0, clamp(state.formationT, 0, 1));
          cuv.setXY(topIdx, t * 3.0, 1.0);
          cuv.setXY(botIdx, t * 3.0, 1.0 - strataDepth);
        }
        cp.needsUpdate = true;
        cuv.needsUpdate = true;
        crossGeo.computeVertexNormals();
      }

      // Update Section 2 Firnbekken Transverse Strata Cutaway Wall at z = effectiveEndZ
      firnCutMesh.visible = state.firnCutawayActive;
      if (state.firnCutawayActive) {
        const fp = firnCutGeo.attributes.position;
        const fuv = firnCutGeo.attributes.uv;
        const zSlice = effectiveEndZ;
        const cx = T.valleyCenterX(zSlice);
        const cSample = sampleGlacierProfile(cx, zSlice, state);
        const hw = cSample.halfWidth;
        const strataDepth = lerp(0.28, 1.0, clamp(state.formationT, 0, 1));

        for (let i = 0; i <= firnCutSegs; i++) {
          const t = i / firnCutSegs;
          const uNorm = t * 2 - 1;
          const x = cx + uNorm * hw;
          const s = sampleGlacierProfile(x, zSlice, state);
          const topIdx = i * 2;
          const botIdx = topIdx + 1;
          fp.setXYZ(topIdx, x, s.topY, zSlice);
          fp.setXYZ(botIdx, x, s.baseY, zSlice);
          // v=1.0 at top (white snow) -> v=1.0-strataDepth at bottom (firn -> deep blue glacial ice)
          fuv.setXY(topIdx, t * 2.2, 1.0);
          fuv.setXY(botIdx, t * 2.2, 1.0 - strataDepth);
        }
        fp.needsUpdate = true;
        fuv.needsUpdate = true;
        firnCutGeo.computeVertexNormals();
      }
    }

    // Pre-allocated scratch buffers for ribbon updates (zero per-frame allocations)
    const _ribbonPtsX = new Float32Array(32);
    const _ribbonPtsY = new Float32Array(32);
    const _ribbonPtsZ = new Float32Array(32);

    function fillTransverseCurveRibbon(geo, numPts, years, yOffset, halfWidth, uSpan, maxZ) {
      const T = GS.Terrain;
      const pos = geo.attributes.position;
      for (let i = 0; i < numPts; i++) {
        const u = lerp(-uSpan, uSpan, i / (numPts - 1));
        const z = Math.min(maxZ, getStakePositionZ(u, years));
        const cx = T.valleyCenterX(z);
        const s0 = sampleGlacierProfile(cx, z, state);
        const x = cx + u * s0.halfWidth;
        const s = sampleGlacierProfile(x, z, state);
        _ribbonPtsX[i] = x;
        _ribbonPtsY[i] = s.topY + yOffset;
        _ribbonPtsZ[i] = z;
      }
      for (let i = 0; i < numPts; i++) {
        const i0 = Math.max(0, i - 1);
        const i1 = Math.min(numPts - 1, i + 1);
        const dx = _ribbonPtsX[i1] - _ribbonPtsX[i0];
        const dz = _ribbonPtsZ[i1] - _ribbonPtsZ[i0];
        const len = Math.hypot(dx, dz) || 1;
        // Perpendicular in XZ plane for uniform ribbon thickness even on steep parabolic flanks
        const nx = (-dz / len) * halfWidth;
        const nz = (dx / len) * halfWidth;
        pos.setXYZ(i * 2, _ribbonPtsX[i] - nx, _ribbonPtsY[i], _ribbonPtsZ[i] - nz);
        pos.setXYZ(i * 2 + 1, _ribbonPtsX[i] + nx, _ribbonPtsY[i], _ribbonPtsZ[i] + nz);
      }
      pos.needsUpdate = true;
    }

    function fillLongitudinalTrailRibbon(geo, numPts, u, zStart, zEnd, yOffset, halfWidthX) {
      const T = GS.Terrain;
      const pos = geo.attributes.position;
      for (let i = 0; i < numPts; i++) {
        const t = i / (numPts - 1);
        const z = lerp(zStart, zEnd, t);
        const cx = T.valleyCenterX(z);
        const s0 = sampleGlacierProfile(cx, z, state);
        const x = cx + u * s0.halfWidth;
        const s = sampleGlacierProfile(x, z, state);
        const y = s.topY + yOffset;
        pos.setXYZ(i * 2, x - halfWidthX, y, z);
        pos.setXYZ(i * 2 + 1, x + halfWidthX, y, z);
      }
      pos.needsUpdate = true;
    }

    function updateFlowVisuals(dt, isPlaying) {
      const showOverlay = state.visible && state.showArrows;
      const showBoulders = state.visible && state.timeDrivenFlow;

      arrowsGroup.visible = showOverlay;
      stakesGroup.visible = showOverlay;
      bouldersGroup.visible = showBoulders;
      boulderTrailsGroup.visible = showBoulders && state.showArrows;
      pushImpactGroup.visible = showBoulders;

      if (!showOverlay && !showBoulders) return;

      const T = GS.Terrain;
      const snoutZ = lerp(-48.0, 34.5, clamp(state.lengthT, 0, 1));
      const startZ = -48;
      const endZ = Math.max(startZ + 12, snoutZ - 4);
      const years = clamp(state.movementYears || 0, 0, MOVEMENT_MAX_YEARS);

      // 1. Animated 3D Flow Arrows
      if (showOverlay) {
        for (let i = 0; i < flowArrows.length; i++) {
          const fa = flowArrows[i];
          if (state.timeDrivenFlow) {
            fa.phase = (fa.basePhase + years * 0.042 * fa.speed) % 1.0;
          } else if (isPlaying) {
            fa.phase = (fa.phase + dt * 0.095 * fa.speed) % 1.0;
          }
          const z = lerp(startZ, endZ, fa.phase);
          const zAhead = z + 2.2;
          const cx = T.valleyCenterX(z);
          const cxAhead = T.valleyCenterX(zAhead);
          const s = sampleGlacierProfile(cx, z, state);
          const x = cx + fa.laneU * s.halfWidth;
          const xAhead = cxAhead + fa.laneU * s.halfWidth;
          const pHere = sampleGlacierProfile(x, z, state);
          const pAhead = sampleGlacierProfile(xAhead, zAhead, state);

          fa.mesh.position.set(x, pHere.topY + 1.45, z);
          fa.mesh.lookAt(xAhead, pAhead.topY + 1.45, zAhead);
        }

        // 2. Fixed Start Baseline (t = 0 jaar) & Bedrock Anchor Beacons
        const maxRibbonZ = snoutZ - 2.0;
        const baseCx = T.valleyCenterX(MOVEMENT_START_Z);
        const baseSample = sampleGlacierProfile(baseCx, MOVEMENT_START_Z, state);
        fillTransverseCurveRibbon(baselineGeo, BASELINE_PTS, 0, 0.44, 0.24, 0.96, maxRibbonZ);

        for (let i = 0; i < anchorBeacons.length; i++) {
          const ab = anchorBeacons[i];
          const ax = baseCx + ab.sideU * baseSample.halfWidth;
          const ay = T.getTerrainHeight(ax, MOVEMENT_START_Z, state.erosionT);
          ab.mesh.position.set(ax, ay - 0.15, MOVEMENT_START_Z);
        }

        // 3. 10-Year Milestone Parabolic Ghost Curves (10, 20, 30, 40 jr)
        for (let i = 0; i < decadeCurves.length; i++) {
          const dc = decadeCurves[i];
          if (years >= dc.years) {
            dc.mesh.visible = true;
            dc.mat.opacity = 0.36 * clamp((years - dc.years) / 1.5 + 0.35, 0.35, 1.0);
            fillTransverseCurveRibbon(dc.geo, DECADE_PTS, dc.years, 0.32, 0.14, 0.8, maxRibbonZ);
          } else {
            dc.mesh.visible = false;
          }
        }

        // 4. Live Survey Stakes, Parabolic Ribbon & Displacement Trails
        fillTransverseCurveRibbon(stakeRibbonGeo, STAKE_RIBBON_PTS, years, 0.48, 0.24, 0.8, maxRibbonZ);

        const linePos = stakeLineGeo.attributes.position;
        const showTrails = years > 0.25;
        for (let i = 0; i < stakes.length; i++) {
          const st = stakes[i];
          const z = Math.min(snoutZ - 2.0, getStakePositionZ(st.u, years));
          const cx = T.valleyCenterX(z);
          const s0 = sampleGlacierProfile(cx, z, state);
          const x = cx + st.u * s0.halfWidth;
          const s = sampleGlacierProfile(x, z, state);
          st.mesh.position.set(x, s.topY + 1.35, z);
          linePos.setXYZ(i, x, s.topY + 2.85, z);

          const tr = stakeTrails[i];
          tr.mesh.visible = showTrails;
          if (showTrails) {
            const w = lerp(0.18, 0.12, Math.abs(st.u));
            fillLongitudinalTrailRibbon(tr.geo, TRAIL_PTS, st.u, MOVEMENT_START_Z, z, 0.36, w);
          }
        }
        linePos.needsUpdate = true;
      }

      // 5. Moving Surface Tracer Boulders & Their Trails
      if (showBoulders) {
        const showBTrails = state.showArrows && years > 0.3;
        for (let i = 0; i < tracerBoulders.length; i++) {
          const tb = tracerBoulders[i];
          const sp = tb.spec;
          const speed = getFlowSpeedMetersPerYear(sp.u);
          const zRaw = sp.startZ + speed * years * METERS_TO_WORLD;
          const z = Math.min(snoutZ - 2.2, zRaw);
          const cx = T.valleyCenterX(z);
          const s0 = sampleGlacierProfile(cx, z, state);
          const x = cx + sp.u * s0.halfWidth;
          const s = sampleGlacierProfile(x, z, state);

          tb.mesh.position.set(x, s.topY + sp.size * 0.45, z);
          tb.rock.rotation.x = sp.rot + years * 0.025;

          tb.trailMesh.visible = showBTrails;
          if (showBTrails) {
            fillLongitudinalTrailRibbon(tb.trailGeo, BOULDER_TRAIL_PTS, sp.u, sp.startZ, z, 0.30, 0.13);
          }
        }

        // 6. Advancing Bulldozed Push-Ridge (Opgeduwde puinwal / stuwwal direct vóór de gletsjertong)
        const prog = clamp(years / MOVEMENT_MAX_YEARS, 0, 1);
        const ridgeHeight = lerp(0.85, 3.35, Math.pow(prog, 0.78));
        const ridgeHalfWidth = lerp(1.85, 3.45, prog);
        const snoutCx = T.valleyCenterX(snoutZ);
        const snoutSample = sampleGlacierProfile(snoutCx, snoutZ - 5.0, state);
        const arcRadiusX = Math.max(7.2, snoutSample.halfWidth * 0.94);
        const arcRadiusZ = lerp(3.4, 5.2, prog);

        const pPos = pushRidgeGeo.attributes.position;
        for (let i = 0; i <= PUSH_ARC_SEGS; i++) {
          const arcFrac = i / PUSH_ARC_SEGS; // 0..1 across left -> center -> right
          const ang = lerp(-Math.PI * 0.62, Math.PI * 0.62, arcFrac);
          const endTaper = Math.sin(arcFrac * Math.PI);
          const dirX = Math.sin(ang);
          const dirZ = Math.cos(ang);
          const centerX = snoutCx + dirX * arcRadiusX;
          const centerZ = (snoutZ - 1.5) + dirZ * arcRadiusZ;
          const localH = ridgeHeight * (0.38 + 0.62 * Math.pow(endTaper, 0.7));
          const localW = ridgeHalfWidth * (0.62 + 0.38 * endTaper);

          for (let j = 0; j <= PUSH_CROSS_SEGS; j++) {
            const u = (j / PUSH_CROSS_SEGS) * 2.0 - 1.0;
            const px = centerX + dirX * u * localW;
            const pz = centerZ + dirZ * u * localW;
            const baseY = T.sampleCachedHeight ? T.sampleCachedHeight(px, pz, state.erosionT) : T.getTerrainHeight(px, pz, state.erosionT);
            const mound = Math.pow(Math.max(0, 1.0 - u * u), 1.35);
            const jag = 0.85 + Math.sin(i * 1.9 + j * 1.1) * 0.15;
            const py = baseY + localH * mound * jag - (Math.abs(u) > 0.92 ? 0.35 : 0);
            const idx = i * (PUSH_CROSS_SEGS + 1) + j;
            pPos.setXYZ(idx, px, py, pz);
          }
        }
        pPos.needsUpdate = true;
        pushRidgeGeo.computeVertexNormals();

        for (let i = 0; i < pushBoulders.length; i++) {
          const pb = pushBoulders[i];
          const ang = lerp(-Math.PI * 0.56, Math.PI * 0.56, pb.arcT);
          const dirX = Math.sin(ang);
          const dirZ = Math.cos(ang);
          const bx = snoutCx + dirX * (arcRadiusX + pb.radialJitter);
          const bz = (snoutZ - 1.3) + dirZ * (arcRadiusZ + pb.radialJitter * 0.6);
          const baseY = T.sampleCachedHeight ? T.sampleCachedHeight(bx, bz, state.erosionT) : T.getTerrainHeight(bx, bz, state.erosionT);
          const endTaper = Math.sin(pb.arcT * Math.PI);
          const moundY = ridgeHeight * (0.35 + 0.55 * endTaper) * 0.62;
          const scBoost = lerp(0.72, 1.18, prog);
          pb.mesh.position.set(bx, baseY + moundY + pb.scaleY * 0.35 * scBoost, bz);
          pb.mesh.rotation.set(pb.rotOffset + years * 0.12, pb.rotOffset * 1.3, pb.rotOffset * 0.5 + years * 0.05);
        }
      }
    }

    function updateMaterials() {
      const planes = [];
      if (state.crossSectionActive) {
        planes.push(terrainSys.crossClipPlane);
      } else if (state.meltwaterCutawayActive) {
        planes.push(meltCutPlane);
      }
      iceMat.clippingPlanes = planes;
      underMat.clippingPlanes = planes;
      pushRidgeMat.clippingPlanes = state.crossSectionActive ? [terrainSys.crossClipPlane] : [];
      pushRockMat.clippingPlanes = state.crossSectionActive ? [terrainSys.crossClipPlane] : [];

      if (state.semiTransparent) {
        iceMat.opacity = 0.44;
        iceMat.depthWrite = false;
        underMesh.visible = false;
      } else {
        iceMat.opacity = 0.96;
        iceMat.depthWrite = true;
        underMesh.visible = state.visible && state.formationT > 0.01;
      }
    }

    let dirty = true;
    let lastBuiltFlowPhase = -999;
    let lastFlowVisualYears = -999;
    let lastFlowOverlayState = null;

    function configure(opts) {
      let changed = false;
      const keys = Object.keys(opts);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (state[k] !== opts[k]) {
          state[k] = opts[k];
          changed = true;
        }
      }
      if (state.timeDrivenFlow) {
        const targetPhase = (state.movementYears || 0) * 0.52;
        if (Math.abs(state.flowPhase - targetPhase) > 0.025) {
          state.flowPhase = targetPhase;
          changed = true;
        }
        textures.iceMap.offset.y = -((state.movementYears || 0) * 0.085) % 1.0;
        textures.iceBump.offset.y = -((state.movementYears || 0) * 0.085) % 1.0;
      }
      if (changed) {
        dirty = true;
        updateMaterials();
      }
    }

    function animate(dt, isPlaying) {
      if (state.visible) {
        if (state.timeDrivenFlow) {
          const targetPhase = (state.movementYears || 0) * 0.52;
          if (Math.abs(state.flowPhase - targetPhase) > 0.025) {
            state.flowPhase = targetPhase;
            dirty = true;
          }
          textures.iceMap.offset.y = -((state.movementYears || 0) * 0.085) % 1.0;
          textures.iceBump.offset.y = -((state.movementYears || 0) * 0.085) % 1.0;
        } else if (isPlaying) {
          const mult = state.flowSpeedMult || 1.0;
          state.flowPhase += dt * 0.45 * mult;
          textures.iceMap.offset.y -= dt * 0.045 * mult;
          textures.iceBump.offset.y -= dt * 0.045 * mult;
          // Throttle mesh wave rebuilds (~15-20 Hz) while UV scrolling runs at full 60+ FPS
          if ((state.crevasseAmt > 0.2 || state.showArrows) && Math.abs(state.flowPhase - lastBuiltFlowPhase) >= 0.045) {
            dirty = true;
          }
        }
      }
      let didRebuild = false;
      if (dirty) {
        rebuildGlacierMeshes();
        lastBuiltFlowPhase = state.flowPhase;
        dirty = false;
        didRebuild = true;
      }
      const overlayKey = `${state.visible}|${state.showArrows}|${state.timeDrivenFlow}`;
      const yrsChanged = Math.abs((state.movementYears || 0) - lastFlowVisualYears) >= 0.015;
      if (!state.timeDrivenFlow || didRebuild || yrsChanged || overlayKey !== lastFlowOverlayState) {
        updateFlowVisuals(dt, isPlaying);
        lastFlowVisualYears = state.movementYears || 0;
        lastFlowOverlayState = overlayKey;
      }
    }

    return {
      group,
      state,
      configure,
      animate,
      forceRebuild: () => { dirty = true; rebuildGlacierMeshes(); dirty = false; },
      sampleProfile: (x, z) => sampleGlacierProfile(x, z, state)
    };
  }

  GS.Glacier = {
    MOVEMENT_START_Z,
    MOVEMENT_MAX_YEARS,
    SPEED_CENTER_M_YR,
    SPEED_EDGE_M_YR,
    getFlowSpeedMetersPerYear,
    getStakePositionZ,
    getMovementLengthT,
    getMovementErosionT,
    sampleGlacierProfile,
    createGlacierSystem
  };
})(window.GlacierSim);
