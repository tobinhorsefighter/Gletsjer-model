/* Glacial Erosion Visualizer (Section 4): Abrasion Striations, Plucking Rock Blocks & Debris Transport */
window.GlacierSim = window.GlacierSim || {};

(function (GS) {
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function createErosionSystem(scene, textures, glacierSys) {
    const group = new THREE.Group();
    group.visible = false;
    scene.add(group);

    const N = GS.createNoise(61057);

    // --- 1. ABRASION (SCHUREN): Basal rock clasts grinding striations along the bedrock ---
    const abrasionGroup = new THREE.Group();
    group.add(abrasionGroup);

    const scratchMat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide
    });
    const abrasionRockMat = new THREE.MeshStandardMaterial({
      map: textures.moraineMap,
      color: 0x7c7468,
      roughness: 0.88
    });

    const abrasionClasts = [];
    const clastGeo = new THREE.DodecahedronGeometry(0.65, 0);

    // Striation grooves painted directly onto the U-dal bed
    const striationRibbons = [];
    for (let s = 0; s < 10; s++) {
      const laneOffset = lerp(-10.5, 10.5, s / 9);
      const segs = 36;
      const g = new THREE.BufferGeometry();
      const verts = new Float32Array((segs + 1) * 2 * 3);
      const indices = [];
      for (let i = 0; i < segs; i++) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
      g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      g.setIndex(indices);
      const ribbon = new THREE.Mesh(g, scratchMat);
      abrasionGroup.add(ribbon);
      striationRibbons.push({ mesh: ribbon, geo: g, laneOffset, segs });
    }

    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(clastGeo, abrasionRockMat);
      m.scale.set(0.6 + N.rand() * 0.9, 0.4 + N.rand() * 0.5, 0.7 + N.rand() * 0.8);
      m.castShadow = true;
      abrasionGroup.add(m);
      abrasionClasts.push({
        mesh: m,
        uOffset: (N.rand() - 0.5) * 18,
        phase: N.rand(),
        speed: 0.08 + N.rand() * 0.05
      });
    }

    // --- 2. PLUCKING (LOSRUKKEN): Angular fractured granite boulders detaching from the lee side of bedrock step ---
    const pluckGroup = new THREE.Group();
    group.add(pluckGroup);

    const pluckMat = new THREE.MeshStandardMaterial({
      color: 0x635f59,
      map: textures.moraineMap,
      bumpMap: textures.moraineBump,
      bumpScale: 0.42,
      roughness: 0.92,
      metalness: 0.04
    });
    // Irregular angular fractured granite rock shape (replaces boxy white cubes!)
    const pluckGeo = new THREE.DodecahedronGeometry(0.82, 0);
    const pPos = pluckGeo.attributes.position;
    for (let v = 0; v < pPos.count; v++) {
      const vx = pPos.getX(v);
      const vy = pPos.getY(v);
      const vz = pPos.getZ(v);
      const jag = 0.78 + (N.noise2D(vx * 2.7 + 1.3, vz * 2.7 - vy * 1.9) * 0.5 + 0.5) * 0.44;
      pPos.setXYZ(v, vx * jag, vy * jag * 0.76, vz * jag);
    }
    pluckGeo.computeVertexNormals();

    const pluckBlocks = [];
    for (let i = 0; i < 12; i++) {
      const mesh = new THREE.Mesh(pluckGeo, pluckMat);
      mesh.scale.set(0.65 + N.rand() * 0.75, 0.55 + N.rand() * 0.55, 0.65 + N.rand() * 0.75);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      pluckGroup.add(mesh);
      pluckBlocks.push({
        mesh,
        laneX: (N.rand() - 0.5) * 15.0,
        phase: N.rand(),
        speed: 0.10 + N.rand() * 0.07,
        rotSpeed: (N.rand() - 0.5) * 1.4
      });
    }

    // --- 3. ROCK TRANSPORT (PUINTRANSPORT): Boulders carried on top & inside the glacier ---
    const transportGroup = new THREE.Group();
    group.add(transportGroup);
    const boulderMat = new THREE.MeshStandardMaterial({
      map: textures.moraineMap,
      color: 0x6e6962,
      roughness: 0.92
    });
    const boulderGeo = new THREE.IcosahedronGeometry(0.85, 0);
    const transportRocks = [];
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(boulderGeo, boulderMat);
      const sc = 0.45 + N.rand() * 1.05;
      m.scale.set(sc * 1.15, sc * 0.75, sc);
      m.castShadow = true;
      transportGroup.add(m);
      transportRocks.push({
        mesh: m,
        uNorm: (N.rand() - 0.5) * 1.75,
        phase: N.rand(),
        speed: 0.055 + N.rand() * 0.04,
        onTop: N.rand() > 0.45
      });
    }

    function updateStriations(erosionT, maxZ) {
      const T = GS.Terrain;
      const zEnd = maxZ === undefined ? 34 : Math.max(-20, maxZ);
      scratchMat.opacity = 0.08 + erosionT * 0.42;
      for (let r = 0; r < striationRibbons.length; r++) {
        const rb = striationRibbons[r];
        const pos = rb.geo.attributes.position;
        for (let i = 0; i <= rb.segs; i++) {
          const t = i / rb.segs;
          const z = lerp(-34, zEnd, t);
          const cx = T.valleyCenterX(z);
          const x = cx + rb.laneOffset * (0.55 + erosionT * 0.45);
          const y = (T.sampleCachedHeight ? T.sampleCachedHeight(x, z, erosionT) : T.getTerrainHeight(x, z, erosionT)) + 0.16;
          pos.setXYZ(i * 2, x - 0.14, y, z);
          pos.setXYZ(i * 2 + 1, x + 0.14, y, z);
        }
        pos.needsUpdate = true;
        rb.geo.computeVertexNormals();
      }
    }

    let lastErosionT = -1;
    let lastMaxZ = 999;

    function animate(dt, isPlaying, erosionT, maxZ) {
      if (!group.visible) return;
      const T = GS.Terrain;
      const zEnd = maxZ === undefined ? 34 : Math.max(-20, maxZ);

      if (Math.abs(erosionT - lastErosionT) > 0.015 || Math.abs(zEnd - lastMaxZ) > 0.6) {
        updateStriations(erosionT, zEnd);
        lastErosionT = erosionT;
        lastMaxZ = zEnd;
      }

      // Animate basal abrasion clasts scraping along the valley floor
      const clastEndZ = Math.min(32, zEnd - 0.8);
      for (let i = 0; i < abrasionClasts.length; i++) {
        const c = abrasionClasts[i];
        if (isPlaying) c.phase = (c.phase + dt * c.speed) % 1.0;
        const z = lerp(-32, clastEndZ, c.phase);
        const cx = T.valleyCenterX(z);
        const x = cx + c.uOffset * (0.4 + erosionT * 0.6);
        const y = (T.sampleCachedHeight ? T.sampleCachedHeight(x, z, erosionT) : T.getTerrainHeight(x, z, erosionT)) + 0.35;
        c.mesh.position.set(x, y, z);
        if (isPlaying) c.mesh.rotation.x += dt * 0.8;
      }

      // Animate plucking blocks fracturing off bedrock threshold (z = -6 -> min(+16, zEnd))
      const pluckEndZ = Math.min(16.0, zEnd - 0.5);
      for (let i = 0; i < pluckBlocks.length; i++) {
        const pb = pluckBlocks[i];
        if (isPlaying) pb.phase = (pb.phase + dt * (pb.speed || 0.13)) % 1.0;
        const z = lerp(-6.5, Math.max(-2.0, pluckEndZ), pb.phase);
        const cx = T.valleyCenterX(z);
        const x = cx + pb.laneX * (0.5 + erosionT * 0.5);
        const bedY = T.sampleCachedHeight ? T.sampleCachedHeight(x, z, erosionT) : T.getTerrainHeight(x, z, erosionT);
        // Lift block slightly off lee bedrock step then carry inside basal ice
        const lift = Math.sin(Math.min(1, pb.phase * 2.2) * Math.PI * 0.5) * 1.45;
        pb.mesh.position.set(x, bedY + 0.3 + lift, z);
        pb.mesh.rotation.set(pb.phase * 1.6, pb.phase * pb.rotSpeed, pb.phase * 0.9);
      }

      // Animate transported boulders riding on & inside glacier
      const rockEndZ = Math.min(32, zEnd - 1.0);
      for (let i = 0; i < transportRocks.length; i++) {
        const tr = transportRocks[i];
        if (isPlaying) tr.phase = (tr.phase + dt * tr.speed) % 1.0;
        const z = lerp(-36, rockEndZ, tr.phase);
        const cx = T.valleyCenterX(z);
        const cSample = glacierSys.sampleProfile(cx, z);
        const x = cx + tr.uNorm * cSample.halfWidth * 0.88;
        const s = glacierSys.sampleProfile(x, z);
        const y = tr.onTop ? s.topY + 0.22 : lerp(s.baseY + 0.5, s.topY - 0.5, 0.35);
        tr.mesh.position.set(x, y, z);
      }
    }

    return {
      group,
      setVisible(v) {
        group.visible = v;
        if (v) {
          lastErosionT = -1;
          lastMaxZ = 999;
        }
      },
      animate
    };
  }

  GS.Erosion = { createErosionSystem };
})(window.GlacierSim);
