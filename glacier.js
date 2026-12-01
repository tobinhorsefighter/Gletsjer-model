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
    // Taper width near snout
    const snoutTaper = 1.0 - smoothstep(snoutZ - 14, snoutZ + 0.5, z);
    const headTaper = smoothstep(headZ - 2, headZ + 12, z);
    const halfWidth = Math.max(0.5, baseHalfWidth * Math.sqrt(clamp(snoutTaper, 0, 1)) * (0.4 + 0.6 * headTaper));

    const normX = absDx / Math.max(0.001, halfWidth);
    const terrainY = T.getTerrainHeight(x, z, erosionT);

    if (z < headZ || z > snoutZ || normX >= 1.0 || formationT <= 0.01) {
      return { baseY: terrainY, topY: terrainY, thickness: 0, halfWidth, normX, snoutZ };
    }

    // Parabolic cross-sectional ice thickness (thickest in center, rounded parabolic dome)
    const crossProfile = Math.pow(Math.max(0, 1.0 - normX * normX), 0.62);

    // Longitudinal thickness profile: thick in Firnbekken & middle tongue, rounded snout wall at front
    const snoutSlope = Math.pow(clamp((snoutZ - z) / 14.0, 0, 1), 0.48);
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
      const tunnelHalfW = lerp(2.2, 4.1, smoothstep(-4, snoutZ, z));
      if (absDx < tunnelHalfW) {
        const u = absDx / tunnelHalfW;
        const archHeight = Math.sqrt(Math.max(0, 1.0 - u * u)) * lerp(2.4, 4.4, smoothstep(-4, snoutZ, z));
        // Taper smoothly so tunnel opens cleanly at the Gletsjerpoort snout
        const tunnelMask = smoothstep(-4, 6, z);
        baseLift = archHeight * tunnelMask;
      }
    }

    const baseY = terrainY + baseLift;
    const topY = Math.max(baseY + 0.15, terrainY + thickness);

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

    // Grid resolution for high-detail smooth glacier surface + crevasses
    const SEG_U = 56; // across glacier width (-1..+1)
    const SEG_V = 96; // along glacier length (headZ..snoutZ)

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
          phase: i / count
        });
      }
    }

    // --- 6. DEFORMATION SURVEY STAKES (Shows parabolic faster center ice flow in Section 3) ---
    const stakesGroup = new THREE.Group();
    stakesGroup.visible = false;
    group.add(stakesGroup);
    const stakes = [];
    const stakeMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xc2410c,
      emissiveIntensity: 0.35,
      roughness: 0.4
    });
    const stakeLineGeo = new THREE.BufferGeometry();
    const stakeCount = 11;
    const stakeLinePos = new Float32Array(stakeCount * 3);
    stakeLineGeo.setAttribute('position', new THREE.BufferAttribute(stakeLinePos, 3));
    const stakeLine = new THREE.Line(
      stakeLineGeo,
      new THREE.LineBasicMaterial({ color: 0xfb923c, linewidth: 2 })
    );
    stakesGroup.add(stakeLine);

    for (let i = 0; i < stakeCount; i++) {
      const u = lerp(-0.78, 0.78, i / (stakeCount - 1));
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.8, 8), stakeMat);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), stakeMat);
      cap.position.y = 1.4;
      pole.add(cap);
      stakesGroup.add(pole);
      stakes.push({ mesh: pole, u });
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
        crossWallMesh.visible = false;
        firnCutMesh.visible = false;
        return;
      }

      topMesh.visible = true;
      underMesh.visible = true;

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

          // Underside sits cleanly above terrain (prevents z-fighting when flying beneath the ice!)
          const isEdge = Math.abs(uNorm) > 0.96 || iv === 0 || iv === SEG_V;
          const underY = isEdge ? s.topY : Math.min(s.topY - 0.12, s.baseY + 0.22);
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

          // Deep glacial cyan inside crevasses!
          if (crevDip > 0.08) {
            r = lerp(r, 0.16, crevDip * 0.92);
            g = lerp(g, 0.56, crevDip * 0.72);
            b = lerp(b, 0.88, crevDip * 0.35);
          }

          // Subtle moraine dust along edges & ablation zone snout
          const dust = nearMargin * 0.38 * (1 - inFirn) + nearSnout * 0.16;
          r = lerp(r, 0.66, dust);
          g = lerp(g, 0.68, dust);
          b = lerp(b, 0.72, dust);

          tmpCol.setRGB(r, g, b);
          col.setXYZ(idx, tmpCol.r, tmpCol.g, tmpCol.b);
        }
      }

      pos.needsUpdate = true;
      col.needsUpdate = true;
      topGeo.computeVertexNormals();

      uPos.needsUpdate = true;
      underGeo.computeVertexNormals();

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

          // Map vertical strata based on compression stage (formationT)
          const strataBottomV = lerp(0.32, 1.0, clamp(state.formationT, 0, 1));
          cuv.setXY(topIdx, t * 3.0, 0.0);
          cuv.setXY(botIdx, t * 3.0, strataBottomV);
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
        const strataVMax = lerp(0.28, 1.0, clamp(state.formationT, 0, 1));

        for (let i = 0; i <= firnCutSegs; i++) {
          const t = i / firnCutSegs;
          const uNorm = t * 2 - 1;
          const x = cx + uNorm * hw;
          const s = sampleGlacierProfile(x, zSlice, state);
          const topIdx = i * 2;
          const botIdx = topIdx + 1;
          fp.setXYZ(topIdx, x, s.topY, zSlice);
          fp.setXYZ(botIdx, x, s.baseY, zSlice);
          fuv.setXY(topIdx, t * 2.2, 0.0);
          fuv.setXY(botIdx, t * 2.2, strataVMax);
        }
        fp.needsUpdate = true;
        fuv.needsUpdate = true;
        firnCutGeo.computeVertexNormals();
      }
    }

    function updateFlowVisuals(dt, isPlaying) {
      arrowsGroup.visible = state.visible && state.showArrows;
      stakesGroup.visible = state.visible && state.showArrows;
      if (!arrowsGroup.visible) return;

      const T = GS.Terrain;
      const snoutZ = lerp(-48.0, 34.5, clamp(state.lengthT, 0, 1));
      const startZ = -48;
      const endZ = Math.max(startZ + 12, snoutZ - 4);

      for (let i = 0; i < flowArrows.length; i++) {
        const fa = flowArrows[i];
        if (isPlaying) {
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

        fa.mesh.position.set(x, pHere.topY + 1.35, z);
        fa.mesh.lookAt(xAhead, pAhead.topY + 1.35, zAhead);
      }

      // Parabolic deformation line of survey stakes around z = -12 -> +6
      const cycle = (state.flowPhase * 0.28) % 1.0;
      const baseZ = -18 + cycle * 14;
      const linePos = stakeLineGeo.attributes.position;

      for (let i = 0; i < stakes.length; i++) {
        const st = stakes[i];
        // Parabolic velocity profile: center moves much further downslope than margins!
        const deformOffset = (1.0 - st.u * st.u) * cycle * 11.5;
        const z = baseZ + deformOffset;
        const cx = T.valleyCenterX(z);
        const s0 = sampleGlacierProfile(cx, z, state);
        const x = cx + st.u * s0.halfWidth;
        const s = sampleGlacierProfile(x, z, state);
        st.mesh.position.set(x, s.topY + 1.1, z);
        linePos.setXYZ(i, x, s.topY + 2.35, z);
      }
      linePos.needsUpdate = true;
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

      if (state.semiTransparent) {
        iceMat.opacity = 0.48;
        iceMat.depthWrite = false;
      } else {
        iceMat.opacity = 0.96;
        iceMat.depthWrite = true;
      }
    }

    let dirty = true;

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
      if (changed) {
        dirty = true;
        updateMaterials();
      }
    }

    function animate(dt, isPlaying) {
      if (isPlaying && state.visible) {
        state.flowPhase += dt * 0.45;
        textures.iceMap.offset.y -= dt * 0.045;
        textures.iceBump.offset.y -= dt * 0.045;
        // Rebuild surface smoothly during movement/crevasse animations
        if (state.crevasseAmt > 0.2 || state.showArrows) {
          dirty = true;
        }
      }
      if (dirty) {
        rebuildGlacierMeshes();
        dirty = false;
      }
      updateFlowVisuals(dt, isPlaying);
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
    sampleGlacierProfile,
    createGlacierSystem
  };
})(window.GlacierSim);
