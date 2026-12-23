/* Glacial Moraines System (Section 5 & 7): Zijmorene, Grondmorene, Eindmorene + Instanced Boulders */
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

  function createMoraineSystem(scene, textures, terrainSys) {
    const group = new THREE.Group();
    group.visible = false;
    scene.add(group);

    const N = GS.createNoise(22481);
    const T = GS.Terrain;
    const erosionT = 1.0;

    // Bilinear terrain surface sampler matching the exact 112x132 terrain mesh grid so moraine
    // skirts seat cleanly into steep curved U-dal walls with zero floating seams.
    const GRID_SEG_X = 112;
    const GRID_SEG_Z = 132;
    const WORLD_W = T.WORLD_W || 148;
    const WORLD_L = T.WORLD_L || 176;
    const terrainGridCache = new Map();

    function getGridNodeHeight(ix, iz) {
      const key = iz * (GRID_SEG_X + 1) + ix;
      let h = terrainGridCache.get(key);
      if (h === undefined) {
        const wx = (ix / GRID_SEG_X - 0.5) * WORLD_W;
        const wz = (iz / GRID_SEG_Z - 0.5) * WORLD_L;
        h = T.getTerrainHeight(wx, wz, erosionT);
        terrainGridCache.set(key, h);
      }
      return h;
    }

    function sampleTerrainSurface(x, z) {
      const gx = ((x + WORLD_W * 0.5) / WORLD_W) * GRID_SEG_X;
      const gz = ((z + WORLD_L * 0.5) / WORLD_L) * GRID_SEG_Z;
      if (gx >= 0 && gx < GRID_SEG_X && gz >= 0 && gz < GRID_SEG_Z) {
        const ix = gx | 0;
        const iz = gz | 0;
        const fx = gx - ix;
        const fz = gz - iz;
        const h00 = getGridNodeHeight(ix, iz);
        const h10 = getGridNodeHeight(ix + 1, iz);
        const h01 = getGridNodeHeight(ix, iz + 1);
        const h11 = getGridNodeHeight(ix + 1, iz + 1);
        const h0 = h00 + (h10 - h00) * fx;
        const h1 = h01 + (h11 - h01) * fx;
        return h0 + (h1 - h0) * fz;
      }
      return T.getTerrainHeight(x, z, erosionT);
    }

    const moraineMat = new THREE.MeshStandardMaterial({
      map: textures.moraineMap,
      bumpMap: textures.moraineBump,
      bumpScale: 0.82,
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.93,
      metalness: 0.03,
      side: THREE.DoubleSide
    });

    const groundMoraineMat = new THREE.MeshStandardMaterial({
      map: textures.moraineMap,
      bumpMap: textures.moraineBump,
      bumpScale: 0.55,
      color: 0x766e63,
      roughness: 0.95,
      metalness: 0.02,
      side: THREE.DoubleSide
    });

    // --- 1 & 2. CONTINUOUS HORSESHOE MORAINE SYSTEM (Left Zijmorene -> Eindmorene -> Right Zijmorene) ---
    // Built as a single C1-continuous ridge so the lateral moraines flow seamlessly around the glacier
    // snout into the breached crescent terminal moraine without gaps, steps, or ice-clipping holes.
    const latStartZ = -36.0;
    const snoutCenterZ = 34.0;
    const radiusX = 16.0;
    const radiusZ = 8.2;

    function getLateralEdgeDist(z) {
      // Widens gently into the Firnbekken head (-36..-22), hugs just outside the full glacier edge
      // (glacier halfWidth = 15.3) along the main valley, and eases smoothly with zero slope into
      // radiusX = 16.0 at z = 34.0 to join the eindmorene crescent with C1 continuity.
      const firnWiden = (1.0 - smoothstep(-36.0, -22.0, z)) * 1.1;
      const frontFlare = smoothstep(18.0, snoutCenterZ, z) * 0.1;
      return 15.9 + firnWiden + frontFlare;
    }

    const latSteps = 72;
    const endSteps = 56;
    const horseshoeSamples = [];
    const leftSamples = [];
    const rightSamples = [];
    const endSamples = [];

    function makeLateralSample(z, sideSign) {
      const cx = T.valleyCenterX(z);
      const edgeDist = getLateralEdgeDist(z);
      const x = cx + sideSign * edgeDist;
      const backFade = smoothstep(latStartZ, latStartZ + 12.0, z);
      const backDip = (1.0 - smoothstep(latStartZ, latStartZ + 3.5, z)) * 0.85;
      const joinBlend = smoothstep(20.0, snoutCenterZ, z);
      const ridgeUndul = (N.fbm(x * 0.08 + sideSign * 4.1, z * 0.08, 2) * 0.5 + 0.5 - 0.5) * 0.36;
      const width = lerp(3.15, 3.85, joinBlend) * lerp(0.55, 1.0, backFade);
      const height = Math.max(0, (lerp(2.85, 3.25, joinBlend) + ridgeUndul * (1.0 - joinBlend * 0.6)) * backFade);
      const endMix = lerp(0.0, 0.35, joinBlend);
      return {
        x,
        z,
        width,
        height,
        endMix,
        floorDip: backDip,
        zone: sideSign < 0 ? 'left' : 'right'
      };
    }

    // Left Zijmorene: z = -36 -> 34.0 (excluding exact join point, which starts Eindmorene)
    for (let i = 0; i < latSteps; i++) {
      const z = lerp(latStartZ, snoutCenterZ, i / latSteps);
      const s = makeLateralSample(z, -1);
      horseshoeSamples.push(s);
      leftSamples.push(s);
    }

    // Eindmorene Arc: angle = -PI/2 -> +PI/2 around snout front (z = 34.0 -> 42.2 -> 34.0)
    // Using T.valleyCenterX(z) gives exact C1 tangent continuity with both lateral moraines
    // and centers the central meltwater breach directly on the Gletsjerrivier channel.
    for (let i = 0; i <= endSteps; i++) {
      const t = i / endSteps;
      const angle = lerp(-Math.PI * 0.5, Math.PI * 0.5, t);
      const z = snoutCenterZ + Math.cos(angle) * radiusZ;
      const x = T.valleyCenterX(z) + Math.sin(angle) * radiusX;
      const frontWeight = smoothstep(0.0, 0.72, Math.cos(angle));
      const riverCut = Math.exp(-Math.pow(angle / 0.19, 2));
      const width = lerp(3.85, 4.35, frontWeight);
      const baseH = lerp(3.25, 4.25, frontWeight);
      const height = baseH * (1.0 - riverCut);
      const endMix = lerp(0.35, 1.0, frontWeight);
      const s = {
        x,
        z,
        width,
        height,
        endMix,
        floorDip: riverCut * 0.85,
        zone: 'end'
      };
      horseshoeSamples.push(s);
      endSamples.push(s);
      if (i === 0) leftSamples.push(s);
      if (i === endSteps) rightSamples.push(s);
    }

    // Right Zijmorene: z = 34.0 -> -36.0 (reverse traversal keeps outward normal consistent)
    const rightSamplesUp = [];
    for (let i = 1; i <= latSteps; i++) {
      const t = 1.0 - i / latSteps;
      const z = lerp(latStartZ, snoutCenterZ, t);
      const s = makeLateralSample(z, 1);
      horseshoeSamples.push(s);
      rightSamplesUp.push(s);
    }
    // Keep rightSamples ordered down-valley (-36 -> 34) for movingDebris animation
    for (let i = rightSamplesUp.length - 1; i >= 0; i--) {
      rightSamples.unshift(rightSamplesUp[i]);
    }

    // Precompute smooth tangents, outward normals, and cumulative arc length along the horseshoe
    let cumDist = 0;
    for (let i = 0; i < horseshoeSamples.length; i++) {
      const curr = horseshoeSamples[i];
      if (i > 0) {
        const prevPt = horseshoeSamples[i - 1];
        cumDist += Math.hypot(curr.x - prevPt.x, curr.z - prevPt.z);
      }
      curr.cumDist = cumDist;

      const prev = horseshoeSamples[Math.max(0, i - 1)];
      const next = horseshoeSamples[Math.min(horseshoeSamples.length - 1, i + 1)];
      let tx = next.x - prev.x;
      let tz = next.z - prev.z;
      const tLen = Math.hypot(tx, tz) || 1;
      tx /= tLen;
      tz /= tLen;
      // Outward perpendicular vector in XZ (points away from glacier along entire loop)
      curr.nx = -tz;
      curr.nz = tx;
    }

    function evaluateRidgeHeightAt(s, px, pz, u) {
      const baseY = sampleTerrainSurface(px, pz);
      const ridgeProfile = Math.pow(Math.max(0, 1 - u * u), 1.62);
      const jagMacro = (N.fbm(px * 0.16, pz * 0.16, 3) * 0.5 + 0.5);
      const jagFine = (N.fbm(px * 0.42 + 7.3, pz * 0.42 - 3.1, 2) * 0.5 + 0.5);
      const jag = jagMacro * 0.65 + jagFine * 0.35;
      const h = s.height * ridgeProfile * (0.72 + jag * 0.56);
      const skirtSink = smoothstep(0.68, 1.0, Math.abs(u)) * 1.15;
      return {
        y: baseY + h - skirtSink - (s.floorDip || 0),
        ridgeProfile,
        jag
      };
    }

    function buildContinuousRidgeMesh(samples, crossSegs, material) {
      const lenSegs = samples.length - 1;
      const vertCount = (lenSegs + 1) * (crossSegs + 1);
      const geo = new THREE.BufferGeometry();
      const verts = new Float32Array(vertCount * 3);
      const cols = new Float32Array(vertCount * 3);
      const uvs = new Float32Array(vertCount * 2);
      const indices = [];

      const latCol = new THREE.Color(0x8e867a);
      const endCol = new THREE.Color(0x9b9081);
      const tmpCol = new THREE.Color();

      for (let i = 0; i <= lenSegs; i++) {
        const s = samples[i];
        tmpCol.copy(latCol).lerp(endCol, s.endMix || 0);

        for (let j = 0; j <= crossSegs; j++) {
          const u = (j / crossSegs) * 2 - 1; // -1 (inner) .. +1 (outer)
          const px = s.x + s.nx * u * s.width;
          const pz = s.z + s.nz * u * s.width;
          const res = evaluateRidgeHeightAt(s, px, pz, u);

          const idx = i * (crossSegs + 1) + j;
          verts[idx * 3] = px;
          verts[idx * 3 + 1] = res.y;
          verts[idx * 3 + 2] = pz;

          const shade = lerp(0.84, 1.04, res.ridgeProfile) * (0.94 + res.jag * 0.12);
          cols[idx * 3] = clamp(tmpCol.r * shade, 0, 1);
          cols[idx * 3 + 1] = clamp(tmpCol.g * shade, 0, 1);
          cols[idx * 3 + 2] = clamp(tmpCol.b * shade, 0, 1);

          uvs[idx * 2] = (j / crossSegs) * 2.0;
          uvs[idx * 2 + 1] = s.cumDist * 0.14;
        }
      }

      for (let i = 0; i < lenSegs; i++) {
        for (let j = 0; j < crossSegs; j++) {
          const a = i * (crossSegs + 1) + j;
          const b = a + 1;
          const c = a + (crossSegs + 1);
          const d = c + 1;
          indices.push(a, b, c, b, d, c);
        }
      }

      geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();

      const mesh = new THREE.Mesh(geo, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    }

    const horseshoeMoraine = buildContinuousRidgeMesh(horseshoeSamples, 14, moraineMat);
    group.add(horseshoeMoraine);

    // --- 3. GRONDMORENE (Subglacial unsorted sediment blanket beneath the glacier) ---
    const gmSegX = 28;
    const gmSegZ = 48;
    const gmGeo = new THREE.BufferGeometry();
    const gmVerts = new Float32Array((gmSegX + 1) * (gmSegZ + 1) * 3);
    const gmUvs = new Float32Array((gmSegX + 1) * (gmSegZ + 1) * 2);
    const gmIndices = [];

    for (let iz = 0; iz <= gmSegZ; iz++) {
      const vz = iz / gmSegZ;
      const z = lerp(-36, 39.5, vz);
      const cx = T.valleyCenterX(z);
      // Follow the inner bowl of the horseshoe moraine so grondmorene tucks seamlessly under both lateral & terminal moraines
      const frontEllipse = z > snoutCenterZ
        ? Math.sqrt(Math.max(0.04, 1.0 - Math.pow((z - snoutCenterZ) / (radiusZ + 0.6), 2)))
        : 1.0;
      const halfW = lerp(15.2, 15.0, vz) * frontEllipse;

      for (let ix = 0; ix <= gmSegX; ix++) {
        const ux = (ix / gmSegX) * 2 - 1;
        const x = cx + ux * halfW;
        const baseY = sampleTerrainSurface(x, z);
        const backFade = smoothstep(0.0, 0.14, vz);
        const frontFade = 1.0 - smoothstep(0.86, 1.0, vz);
        const edgeFade = Math.pow(Math.max(0, 1 - ux * ux), 0.35) * backFade * frontFade;
        const bump = (N.fbm(x * 0.18, z * 0.18, 3) * 0.5 + 0.5) * 0.65;
        // Slight central depression for subglacial river channel
        const riverDip = Math.exp(-Math.pow((x - cx) / 2.8, 2)) * 0.38;
        const skirtSink = smoothstep(0.86, 1.0, Math.abs(ux)) * 0.45;
        const y = baseY + (0.28 + bump) * edgeFade - riverDip - skirtSink;

        const idx = iz * (gmSegX + 1) + ix;
        gmVerts[idx * 3] = x;
        gmVerts[idx * 3 + 1] = y;
        gmVerts[idx * 3 + 2] = z;
        gmUvs[idx * 2] = (ix / gmSegX) * 5;
        gmUvs[idx * 2 + 1] = vz * 12;
      }
    }
    for (let iz = 0; iz < gmSegZ; iz++) {
      for (let ix = 0; ix < gmSegX; ix++) {
        const a = iz * (gmSegX + 1) + ix;
        const b = a + 1;
        const c = a + (gmSegX + 1);
        const d = c + 1;
        gmIndices.push(a, c, b, b, c, d);
      }
    }
    gmGeo.setAttribute('position', new THREE.BufferAttribute(gmVerts, 3));
    gmGeo.setAttribute('uv', new THREE.BufferAttribute(gmUvs, 2));
    gmGeo.setIndex(gmIndices);
    gmGeo.computeVertexNormals();

    const grondmorene = new THREE.Mesh(gmGeo, groundMoraineMat);
    grondmorene.receiveShadow = true;
    group.add(grondmorene);

    // --- 4. INSTANCED BOULDERS & ERRATICS SCATTERED ON ALL MORAINES ---
    const boulderCount = 260;
    const boulderGeo = new THREE.DodecahedronGeometry(0.65, 0);
    const boulderMat = new THREE.MeshStandardMaterial({
      map: textures.rockMap,
      color: 0x807a71,
      roughness: 0.92
    });
    const boulders = new THREE.InstancedMesh(boulderGeo, boulderMat, boulderCount);
    boulders.castShadow = true;
    boulders.receiveShadow = true;

    const leftBoulderPool = leftSamples.filter((s) => s.height > 1.1);
    const rightBoulderPool = rightSamples.filter((s) => s.height > 1.1);
    const endLeftBoulderPool = endSamples.filter((s) => s.height > 1.25 && (s.x - T.valleyCenterX(s.z)) < -4.4);
    const endRightBoulderPool = endSamples.filter((s) => s.height > 1.25 && (s.x - T.valleyCenterX(s.z)) > 4.4);

    const dummy = new THREE.Object3D();
    for (let i = 0; i < boulderCount; i++) {
      let x, y, z;
      const sc = 0.35 + Math.pow(N.rand(), 1.8) * 1.35;
      const sx = sc * (0.8 + N.rand() * 0.5);
      const sy = sc * (0.6 + N.rand() * 0.4);
      const sz = sc * (0.8 + N.rand() * 0.5);

      if (i < 88) {
        // Left Zijmorene boulders seated directly on ridge surface
        const s = leftBoulderPool[Math.floor(N.rand() * leftBoulderPool.length)];
        const u = (N.rand() - 0.5) * 1.1;
        x = s.x + s.nx * u * s.width;
        z = s.z + s.nz * u * s.width;
        y = evaluateRidgeHeightAt(s, x, z, u).y + sy * 0.22;
      } else if (i < 176) {
        // Right Zijmorene boulders seated directly on ridge surface
        const s = rightBoulderPool[Math.floor(N.rand() * rightBoulderPool.length)];
        const u = (N.rand() - 0.5) * 1.1;
        x = s.x + s.nx * u * s.width;
        z = s.z + s.nz * u * s.width;
        y = evaluateRidgeHeightAt(s, x, z, u).y + sy * 0.22;
      } else if (i < 236) {
        // Eindmorene boulders balanced evenly across both crescent lobes (clear of central river breach)
        const pool = i < 206 ? endLeftBoulderPool : endRightBoulderPool;
        const s = pool[Math.floor(N.rand() * pool.length)];
        const u = (N.rand() - 0.5) * 1.1;
        x = s.x + s.nx * u * s.width;
        z = s.z + s.nz * u * s.width;
        y = evaluateRidgeHeightAt(s, x, z, u).y + sy * 0.22;
      } else {
        // Grondmorene subglacial cobbles (keep clear of the central meltwater tunnel & Gletsjerpoort channel)
        z = lerp(-28, 30, N.rand());
        const cx = T.valleyCenterX(z);
        const sideSign = N.rand() < 0.5 ? -1 : 1;
        x = cx + sideSign * lerp(4.6, 10.2, N.rand());
        y = sampleTerrainSurface(x, z) + 0.28;
      }

      dummy.position.set(x, y, z);
      dummy.rotation.set(N.rand() * 6.28, N.rand() * 6.28, N.rand() * 6.28);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      boulders.setMatrixAt(i, dummy.matrix);
    }
    boulders.instanceMatrix.needsUpdate = true;
    group.add(boulders);

    // --- 5. ANIMATED DEBRIS TRANSPORT ALONG MORAINES (Section 5 active flow) ---
    const movingDebris = [];
    const debMat = new THREE.MeshStandardMaterial({ color: 0x6f675d, roughness: 0.9 });
    const debGeo = new THREE.IcosahedronGeometry(0.5, 0);
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(debGeo, debMat);
      m.scale.set(0.8 + N.rand() * 0.7, 0.5 + N.rand() * 0.4, 0.7 + N.rand() * 0.7);
      group.add(m);
      movingDebris.push({
        mesh: m,
        side: i % 2 === 0 ? -1 : 1,
        phase: N.rand(),
        speed: 0.045 + N.rand() * 0.03
      });
    }

    function setCrossSection(enabled) {
      const planes = enabled ? [terrainSys.crossClipPlane] : [];
      moraineMat.clippingPlanes = planes;
      groundMoraineMat.clippingPlanes = planes;
      boulderMat.clippingPlanes = planes;
      debMat.clippingPlanes = planes;
    }

    function animate(dt, isPlaying, transportActive) {
      if (!group.visible) return;
      for (let i = 0; i < movingDebris.length; i++) {
        const d = movingDebris[i];
        d.mesh.visible = !!transportActive;
        if (!transportActive) continue;
        if (isPlaying) d.phase = (d.phase + dt * d.speed) % 1.0;
        const track = d.side < 0 ? leftSamples : rightSamples;
        const fIdx = clamp(d.phase, 0, 1) * (track.length - 1);
        const idx0 = Math.floor(fIdx);
        const idx1 = Math.min(track.length - 1, idx0 + 1);
        const frac = fIdx - idx0;
        const s0 = track[idx0];
        const s1 = track[idx1];
        const x = lerp(s0.x, s1.x, frac);
        const z = lerp(s0.z, s1.z, frac);
        const h = lerp(s0.height, s1.height, frac);
        const y = sampleTerrainSurface(x, z) + h * 0.92 + 0.32;
        d.mesh.position.set(x, y, z);
        if (isPlaying) d.mesh.rotation.y += dt * 0.6;
      }
    }

    return {
      group,
      setVisible(v) { group.visible = v; },
      setCrossSection,
      animate
    };
  }

  GS.Moraines = { createMoraineSystem };
})(window.GlacierSim);
