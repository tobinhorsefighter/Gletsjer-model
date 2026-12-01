/* Glacial Moraines System (Section 5 & 7): Zijmorene, Grondmorene, Eindmorene + Instanced Boulders */
window.GlacierSim = window.GlacierSim || {};

(function (GS) {
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function createMoraineSystem(scene, textures, terrainSys) {
    const group = new THREE.Group();
    group.visible = false;
    scene.add(group);

    const N = GS.createNoise(22481);

    const moraineMat = new THREE.MeshStandardMaterial({
      map: textures.moraineMap,
      bumpMap: textures.moraineBump,
      bumpScale: 0.75,
      color: 0x8e867a,
      roughness: 0.94,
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

    const endMoraineMat = new THREE.MeshStandardMaterial({
      map: textures.moraineMap,
      bumpMap: textures.moraineBump,
      bumpScale: 0.9,
      color: 0x9b9081,
      roughness: 0.92,
      metalness: 0.04,
      side: THREE.DoubleSide
    });

    // Helper: build an organic mound ridge along a path of {x, z, width, height}
    function buildRidgeMesh(samples, crossSegs, material, erosionT) {
      const T = GS.Terrain;
      const lenSegs = samples.length - 1;
      const geo = new THREE.BufferGeometry();
      const verts = new Float32Array((lenSegs + 1) * (crossSegs + 1) * 3);
      const uvs = new Float32Array((lenSegs + 1) * (crossSegs + 1) * 2);
      const indices = [];

      for (let i = 0; i <= lenSegs; i++) {
        const s = samples[i];
        const prev = samples[Math.max(0, i - 1)];
        const next = samples[Math.min(lenSegs, i + 1)];
        let tx = next.x - prev.x;
        let tz = next.z - prev.z;
        const tLen = Math.hypot(tx, tz) || 1;
        tx /= tLen;
        tz /= tLen;
        // Perpendicular vector in XZ
        const nx = -tz;
        const nz = tx;

        for (let j = 0; j <= crossSegs; j++) {
          const u = (j / crossSegs) * 2 - 1; // -1..+1
          const px = s.x + nx * u * s.width;
          const pz = s.z + nz * u * s.width;
          const baseY = T.getTerrainHeight(px, pz, erosionT);
          const ridgeProfile = Math.pow(Math.max(0, 1 - u * u), 1.45);
          const jag = (N.fbm(px * 0.25, pz * 0.25, 3) * 0.5 + 0.5) * 0.65;
          const h = s.height * ridgeProfile * (0.72 + jag * 0.55);
          const py = baseY + h - (Math.abs(u) > 0.92 ? 0.35 : 0);

          const idx = i * (crossSegs + 1) + j;
          verts[idx * 3] = px;
          verts[idx * 3 + 1] = py;
          verts[idx * 3 + 2] = pz;
          uvs[idx * 2] = j / crossSegs * 2.0;
          uvs[idx * 2 + 1] = i / lenSegs * 8.0;
        }
      }

      for (let i = 0; i < lenSegs; i++) {
        for (let j = 0; j < crossSegs; j++) {
          const a = i * (crossSegs + 1) + j;
          const b = a + 1;
          const c = a + (crossSegs + 1);
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }

      geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();

      const mesh = new THREE.Mesh(geo, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    }

    // --- 1. ZIJMORENEN (Left & Right lateral moraine ridges along glacier edges) ---
    const erosionT = 1.0;
    const T = GS.Terrain;
    const leftSamples = [];
    const rightSamples = [];
    const latSteps = 44;

    for (let i = 0; i <= latSteps; i++) {
      const t = i / latSteps;
      const z = lerp(-36, 33.5, t);
      const cx = T.valleyCenterX(z);
      // Match glacier edge width nicely
      const snoutTaper = 1.0 - Math.max(0, (z - 22) / 14);
      const edgeDist = lerp(15.2, 13.8, t) * (0.72 + 0.28 * Math.sqrt(clamp(snoutTaper, 0.15, 1)));
      const endFade = Math.sin(clamp(t, 0, 1) * Math.PI);
      const h = (1.65 + 1.45 * endFade);

      leftSamples.push({ x: cx - edgeDist, z, width: 2.8, height: h });
      rightSamples.push({ x: cx + edgeDist, z, width: 2.8, height: h });
    }

    const leftZijmorene = buildRidgeMesh(leftSamples, 10, moraineMat, erosionT);
    const rightZijmorene = buildRidgeMesh(rightSamples, 10, moraineMat, erosionT);
    group.add(leftZijmorene);
    group.add(rightZijmorene);

    // --- 2. EINDMORENE (Large horseshoe crescent terminal moraine at glacier front z ~ +35..+41) ---
    const endSamples = [];
    const endSteps = 40;
    const snoutCenterZ = 34.0;
    const snoutCX = T.valleyCenterX(snoutCenterZ);
    for (let i = 0; i <= endSteps; i++) {
      const t = i / endSteps;
      const angle = lerp(-Math.PI * 0.52, Math.PI * 0.52, t);
      const radiusX = 16.0;
      const radiusZ = 8.2;
      const x = snoutCX + Math.sin(angle) * radiusX;
      const z = snoutCenterZ + Math.cos(angle) * radiusZ;
      // Leave a natural breached gap right in the center where the Gletsjerrivier cuts through!
      const centerRiverNotch = 1.0 - Math.exp(-Math.pow(angle / 0.18, 2)) * 0.72;
      const taperEnds = Math.sin(t * Math.PI);
      const height = (3.4 * taperEnds + 0.8) * centerRiverNotch;
      endSamples.push({ x, z, width: 4.1, height });
    }
    const eindmorene = buildRidgeMesh(endSamples, 12, endMoraineMat, erosionT);
    group.add(eindmorene);

    // --- 3. GRONDMORENE (Subglacial unsorted sediment blanket beneath the glacier) ---
    const gmSegX = 28;
    const gmSegZ = 48;
    const gmGeo = new THREE.BufferGeometry();
    const gmVerts = new Float32Array((gmSegX + 1) * (gmSegZ + 1) * 3);
    const gmUvs = new Float32Array((gmSegX + 1) * (gmSegZ + 1) * 2);
    const gmIndices = [];

    for (let iz = 0; iz <= gmSegZ; iz++) {
      const vz = iz / gmSegZ;
      const z = lerp(-38, 36, vz);
      const cx = T.valleyCenterX(z);
      const halfW = lerp(13.2, 11.8, vz);

      for (let ix = 0; ix <= gmSegX; ix++) {
        const ux = (ix / gmSegX) * 2 - 1;
        const x = cx + ux * halfW;
        const baseY = T.getTerrainHeight(x, z, erosionT);
        const edgeFade = Math.pow(Math.max(0, 1 - ux * ux), 0.55) * Math.sin(vz * Math.PI);
        const bump = (N.fbm(x * 0.18, z * 0.18, 3) * 0.5 + 0.5) * 0.65;
        // Slight central depression for subglacial river channel
        const riverDip = Math.exp(-Math.pow((x - cx) / 2.8, 2)) * 0.35;
        const y = baseY + (0.28 + bump) * edgeFade - riverDip;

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

    const dummy = new THREE.Object3D();
    for (let i = 0; i < boulderCount; i++) {
      let x, z, yOff = 0.5;
      if (i < 90) {
        // Left Zijmorene boulders
        const s = leftSamples[Math.floor(N.rand() * leftSamples.length)];
        x = s.x + (N.rand() - 0.5) * 3.8;
        z = s.z + (N.rand() - 0.5) * 2.5;
        yOff = s.height * 0.7;
      } else if (i < 180) {
        // Right Zijmorene boulders
        const s = rightSamples[Math.floor(N.rand() * rightSamples.length)];
        x = s.x + (N.rand() - 0.5) * 3.8;
        z = s.z + (N.rand() - 0.5) * 2.5;
        yOff = s.height * 0.7;
      } else if (i < 235) {
        // Eindmorene boulders (keep clear of the central river outflow breach in front of Gletsjerpoort)
        const s = endSamples[Math.floor(N.rand() * endSamples.length)];
        x = s.x + (N.rand() - 0.5) * 4.5;
        z = s.z + (N.rand() - 0.5) * 3.5;
        const rCx = T.valleyCenterX(z);
        if (Math.abs(x - rCx) < 5.4) {
          x = rCx + (x >= rCx ? 5.6 : -5.6) + (N.rand() - 0.5) * 2.0;
        }
        yOff = s.height * 0.75;
      } else {
        // Grondmorene subglacial cobbles (keep clear of the central meltwater tunnel & Gletsjerpoort channel)
        z = lerp(-28, 30, N.rand());
        const cx = T.valleyCenterX(z);
        const sideSign = N.rand() < 0.5 ? -1 : 1;
        x = cx + sideSign * lerp(4.6, 10.2, N.rand());
        yOff = 0.35;
      }
      const y = T.getTerrainHeight(x, z, erosionT) + yOff;
      const sc = 0.35 + Math.pow(N.rand(), 1.8) * 1.35;
      dummy.position.set(x, y, z);
      dummy.rotation.set(N.rand() * 6.28, N.rand() * 6.28, N.rand() * 6.28);
      dummy.scale.set(sc * (0.8 + N.rand() * 0.5), sc * (0.6 + N.rand() * 0.4), sc * (0.8 + N.rand() * 0.5));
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
      endMoraineMat.clippingPlanes = planes;
      boulderMat.clippingPlanes = planes;
    }

    function animate(dt, isPlaying, transportActive) {
      if (!group.visible) return;
      for (let i = 0; i < movingDebris.length; i++) {
        const d = movingDebris[i];
        d.mesh.visible = !!transportActive;
        if (!transportActive) continue;
        if (isPlaying) d.phase = (d.phase + dt * d.speed) % 1.0;
        const z = lerp(-34, 34, d.phase);
        const cx = T.valleyCenterX(z);
        const edge = lerp(14.8, 12.6, d.phase);
        const x = cx + d.side * edge;
        const y = T.getTerrainHeight(x, z, erosionT) + 2.45;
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
