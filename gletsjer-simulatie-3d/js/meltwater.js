/* Subglacial Meltwater System (Section 6): Gletsjertunnel, Gletsjerpoort, Braided Gletsjerrivier & Sediment Transport */
window.GlacierSim = window.GlacierSim || {};

(function (GS) {
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function createMeltwaterSystem(scene, textures) {
    const group = new THREE.Group();
    group.visible = false;
    scene.add(group);

    const T = GS.Terrain;
    const N = GS.createNoise(90127);
    const erosionT = 1.0;

    // --- 1. GLETSJERTUNNEL (Vaulted glowing crystalline ice tunnel beneath the glacier z = -4 -> +34) ---
    const tunnelGroup = new THREE.Group();
    group.add(tunnelGroup);

    const tunLenSegs = 46;
    const tunArcSegs = 16;
    const tunGeo = new THREE.BufferGeometry();
    const tunVerts = new Float32Array((tunLenSegs + 1) * (tunArcSegs + 1) * 3);
    const tunUvs = new Float32Array((tunLenSegs + 1) * (tunArcSegs + 1) * 2);
    const tunIndices = [];

    for (let il = 0; il <= tunLenSegs; il++) {
      const t = il / tunLenSegs;
      const z = lerp(-4.0, 34.4, t);
      const cx = T.valleyCenterX(z);
      const floorY = T.getTerrainHeight(cx, z, erosionT);
      const radiusX = lerp(2.3, 4.15, t);
      const radiusY = lerp(2.5, 4.5, t);

      for (let ia = 0; ia <= tunArcSegs; ia++) {
        const a = (ia / tunArcSegs) * Math.PI; // 0 (right) -> PI (left) over the arch
        const x = cx + Math.cos(a) * radiusX;
        const y = floorY + Math.sin(a) * radiusY - 0.15;
        const idx = il * (tunArcSegs + 1) + ia;
        tunVerts[idx * 3] = x;
        tunVerts[idx * 3 + 1] = y;
        tunVerts[idx * 3 + 2] = z;
        tunUvs[idx * 2] = ia / tunArcSegs;
        tunUvs[idx * 2 + 1] = t * 6.0;
      }
    }

    for (let il = 0; il < tunLenSegs; il++) {
      for (let ia = 0; ia < tunArcSegs; ia++) {
        const a = il * (tunArcSegs + 1) + ia;
        const b = a + 1;
        const c = a + (tunArcSegs + 1);
        const d = c + 1;
        tunIndices.push(a, b, c, b, d, c);
      }
    }

    tunGeo.setAttribute('position', new THREE.BufferAttribute(tunVerts, 3));
    tunGeo.setAttribute('uv', new THREE.BufferAttribute(tunUvs, 2));
    tunGeo.setIndex(tunIndices);
    tunGeo.computeVertexNormals();

    const tunnelIceMat = new THREE.MeshStandardMaterial({
      map: textures.iceMap,
      color: 0x38bdf8,
      emissive: 0x075985,
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      side: THREE.DoubleSide
    });
    const tunnelMesh = new THREE.Mesh(tunGeo, tunnelIceMat);
    tunnelGroup.add(tunnelMesh);

    // Subtle glowing turquoise interior light inside the Gletsjertunnel & Gletsjerpoort
    const portalZ = 32.0;
    const portalCX = T.valleyCenterX(portalZ);
    const portalY = T.getTerrainHeight(portalCX, portalZ, erosionT) + 2.2;
    const tunnelLight = new THREE.PointLight(0x38bdf8, 1.8, 30, 1.5);
    tunnelLight.position.set(portalCX, portalY, portalZ - 4.5);
    tunnelGroup.add(tunnelLight);

    // --- 2. GLETSJERPOORT (Organic sculpted jagged Alpine ice cavern arch flush with glacier snout) ---
    const poortGroup = new THREE.Group();
    group.add(poortGroup);

    const archShape = new THREE.Shape();
    archShape.absarc(0, 0, 5.2, 0, Math.PI, false);
    archShape.lineTo(-3.9, 0);
    archShape.absarc(0, 0, 3.9, Math.PI, 0, true);
    archShape.closePath();

    const extrudeGeo = new THREE.ExtrudeGeometry(archShape, {
      depth: 2.6,
      curveSegments: 22,
      steps: 4,
      bevelEnabled: true,
      bevelThickness: 0.55,
      bevelSize: 0.45,
      bevelSegments: 3
    });
    // Perturb vertices organically so it looks like naturally fractured Alpine glacier ice!
    const ep = extrudeGeo.attributes.position;
    for (let i = 0; i < ep.count; i++) {
      const vx = ep.getX(i);
      const vy = ep.getY(i);
      const vz = ep.getZ(i);
      const r = Math.hypot(vx, vy);
      const rough = r > 4.2 ? 0.55 : 0.22;
      const n1 = N.fbm(vx * 0.45 + 1.2, vy * 0.45 + vz * 0.35, 3);
      const n2 = N.fbm(vz * 0.5 - 2.1, vx * 0.35 + vy * 0.4, 3);
      ep.setXYZ(i, vx + n1 * rough, Math.max(-0.2, vy + n2 * rough), vz + n1 * 0.45);
    }
    ep.needsUpdate = true;
    extrudeGeo.computeVertexNormals();

    const poortMat = new THREE.MeshStandardMaterial({
      map: textures.iceMap,
      bumpMap: textures.iceBump,
      bumpScale: 0.28,
      color: 0xcbeafe,
      emissive: 0x0369a1,
      emissiveIntensity: 0.24,
      roughness: 0.24,
      metalness: 0.06
    });
    const poortArch = new THREE.Mesh(extrudeGeo, poortMat);
    poortArch.position.set(portalCX, T.getTerrainHeight(portalCX, portalZ, erosionT) - 0.15, portalZ - 1.8);
    poortArch.castShadow = true;
    poortGroup.add(poortArch);

    // --- 3. SUBGLACIAL WATER CHANNEL INSIDE TUNNEL + BRAIDED GLETSJERRIVIER ---
    const waterTex = textures.waterMap.clone();
    waterTex.needsUpdate = true;
    waterTex.wrapS = THREE.RepeatWrapping;
    waterTex.wrapT = THREE.RepeatWrapping;

    const meltWaterMat = new THREE.MeshStandardMaterial({
      map: waterTex,
      color: 0x5eead4,
      emissive: 0x0e7490,
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.24,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide
    });

    // Helper to build a flowing river ribbon along a custom centerline x(z) & width(z)
    function buildChannelRibbon(zStart, zEnd, segs, offsetFn, widthFn, yBoost) {
      const geo = new THREE.BufferGeometry();
      const verts = new Float32Array((segs + 1) * 2 * 3);
      const uvs = new Float32Array((segs + 1) * 2 * 2);
      const indices = [];

      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const z = lerp(zStart, zEnd, t);
        const cx = T.valleyCenterX(z) + offsetFn(t, z);
        const hw = widthFn(t, z);
        const yL = T.getTerrainHeight(cx - hw * 0.7, z, erosionT) + yBoost;
        const yC = T.getTerrainHeight(cx, z, erosionT) + yBoost;
        const yR = T.getTerrainHeight(cx + hw * 0.7, z, erosionT) + yBoost;
        const y = Math.max(yC, Math.min(yL, yR) + 0.12);

        const vi = i * 6;
        verts[vi] = cx - hw;
        verts[vi + 1] = y;
        verts[vi + 2] = z;

        verts[vi + 3] = cx + hw;
        verts[vi + 4] = y;
        verts[vi + 5] = z;

        const ui = i * 4;
        uvs[ui] = 0;
        uvs[ui + 1] = t * 10;
        uvs[ui + 2] = 1;
        uvs[ui + 3] = t * 10;

        if (i < segs) {
          const a = i * 2;
          indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }

      geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, meltWaterMat);
      mesh.receiveShadow = true;
      return mesh;
    }

    // Main subglacial stream inside Gletsjertunnel -> emerging through Gletsjerpoort -> down outwash plain
    const mainStream = buildChannelRibbon(
      -4.0, 86.5, 110,
      (t, z) => (z < 35 ? Math.sin(z * 0.25) * 0.45 : Math.sin((z - 35) * 0.14) * 2.8),
      (t, z) => (z < 35 ? lerp(1.5, 3.1, clamp((z + 4) / 39, 0, 1)) : lerp(3.2, 2.2, clamp((z - 35) / 51, 0, 1))),
      0.28
    );
    group.add(mainStream);

    // Braided river side channels (Vlechtende Gletsjerrivier on outwash sandr z = 36 -> 86.5)
    const braidGroup = new THREE.Group();
    group.add(braidGroup);

    const braidLeft = buildChannelRibbon(
      36.0, 86.5, 64,
      (t) => -Math.sin(t * Math.PI * 1.1) * (4.2 + Math.sin(t * 11.0) * 2.1),
      (t) => 1.15 + Math.sin(t * Math.PI) * 1.05,
      0.26
    );
    const braidRight = buildChannelRibbon(
      36.5, 86.5, 64,
      (t) => Math.sin(t * Math.PI * 1.05) * (4.6 + Math.cos(t * 9.5) * 2.2),
      (t) => 1.05 + Math.sin(t * Math.PI) * 1.15,
      0.26
    );
    const braidMid = buildChannelRibbon(
      43.0, 86.5, 52,
      (t) => Math.sin(t * 13.0 + 1.2) * 3.8,
      (t) => 0.85 + Math.sin(t * Math.PI) * 0.75,
      0.25
    );
    braidGroup.add(braidLeft, braidRight, braidMid);

    // Gravel / outwash sediment bars (sandr) + meltwater erosion banks between braided channels
    const sandrGeo = new THREE.PlaneGeometry(26, 52, 24, 36);
    sandrGeo.rotateX(-Math.PI / 2);
    const sp = sandrGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const lx = sp.getX(i);
      const lz = sp.getZ(i);
      const wz = 61 + lz;
      const cx = T.valleyCenterX(wz);
      const wx = cx + lx;
      const edgeFade = Math.max(0, 1 - Math.pow(lx / 13, 2));
      const bump = (N.fbm(wx * 0.22, wz * 0.22, 3) * 0.5 + 0.5) * 0.42 * edgeFade;
      sp.setXYZ(i, wx, T.getTerrainHeight(wx, wz, erosionT) + bump + 0.04, wz);
    }
    sp.needsUpdate = true;
    sandrGeo.computeVertexNormals();
    const sandrMesh = new THREE.Mesh(
      sandrGeo,
      new THREE.MeshStandardMaterial({
        map: textures.moraineMap,
        color: 0x9c9488,
        roughness: 0.94
      })
    );
    sandrMesh.receiveShadow = true;
    braidGroup.add(sandrMesh);

    // --- 4. ANIMATED SEDIMENT TRANSPORT PARTICLES & ERODED COBBLES IN WATER ---
    const sedimentCount = 95;
    const sedGeo = new THREE.DodecahedronGeometry(0.28, 0);
    const sedMat = new THREE.MeshStandardMaterial({ color: 0xb8ad9e, roughness: 0.88 });
    const sedMesh = new THREE.InstancedMesh(sedGeo, sedMat, sedimentCount);
    group.add(sedMesh);

    const sedimentItems = [];
    for (let i = 0; i < sedimentCount; i++) {
      sedimentItems.push({
        phase: N.rand(),
        speed: 0.075 + N.rand() * 0.09,
        branch: i % 4, // 0=main, 1=left, 2=right, 3=mid
        jitter: (N.rand() - 0.5) * 1.4,
        scale: 0.5 + N.rand() * 0.95
      });
    }

    // Animated meltwater flow foam streaks inside the tunnel & river
    const dummy = new THREE.Object3D();
    let flowIntensity = 1.0;
    const winterWaterCol = new THREE.Color(0x94b8cc);
    const summerWaterCol = new THREE.Color(0x5eead4);

    function setFlowIntensity(val) {
      flowIntensity = clamp(val === undefined ? 1.0 : val, 0.05, 1.0);
      braidLeft.visible = flowIntensity > 0.28;
      braidRight.visible = flowIntensity > 0.36;
      braidMid.visible = flowIntensity > 0.58;
      sedMesh.visible = flowIntensity > 0.22;
      meltWaterMat.opacity = lerp(0.42, 0.94, flowIntensity);
      meltWaterMat.color.copy(winterWaterCol).lerp(summerWaterCol, flowIntensity);
      meltWaterMat.emissiveIntensity = lerp(0.12, 0.42, flowIntensity);
    }

    function animate(dt, isPlaying) {
      if (!group.visible) return;
      const speedMult = lerp(0.15, 1.35, flowIntensity);
      if (isPlaying) {
        waterTex.offset.y -= dt * 1.85 * speedMult;
      }

      if (!sedMesh.visible) return;
      for (let i = 0; i < sedimentItems.length; i++) {
        const s = sedimentItems[i];
        if (isPlaying) {
          s.phase = (s.phase + dt * s.speed * speedMult) % 1.0;
        }
        const zMin = lakeClipZ !== null ? lakeClipZ : -2.0;
        const z = lerp(zMin, 85.5, s.phase);
        const cx = T.valleyCenterX(z);
        let ox = s.jitter * 0.6;
        if (z > 36) {
          const bt = clamp((z - 36) / 50.5, 0, 1);
          if (s.branch === 0) ox += Math.sin((z - 35) * 0.14) * 2.8;
          else if (s.branch === 1) ox += -Math.sin(bt * Math.PI * 1.1) * (4.2 + Math.sin(bt * 11.0) * 2.1);
          else if (s.branch === 2) ox += Math.sin(bt * Math.PI * 1.05) * (4.6 + Math.cos(bt * 9.5) * 2.2);
          else ox += Math.sin(bt * 13.0 + 1.2) * 3.8;
        } else {
          ox += Math.sin(z * 0.25) * 0.45;
        }
        const x = cx + ox;
        const y = T.getTerrainHeight(x, z, erosionT) + 0.34 + Math.abs(Math.sin(s.phase * 45 + i)) * 0.15;
        dummy.position.set(x, y, z);
        dummy.rotation.set(s.phase * 12, i, s.phase * 8);
        dummy.scale.setScalar(s.scale);
        dummy.updateMatrix();
        sedMesh.setMatrixAt(i, dummy.matrix);
      }
      sedMesh.instanceMatrix.needsUpdate = true;
    }

    const tunnelCutPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 2.5);
    const lakeClipPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -39.5);
    let lakeClipZ = null;

    function setTunnelVisible(showTunnelAndPoort, cutawayActive) {
      tunnelGroup.visible = showTunnelAndPoort;
      poortGroup.visible = showTunnelAndPoort;
      tunnelIceMat.clippingPlanes = cutawayActive ? [tunnelCutPlane] : [];
    }

    // Clip meltwater stream cleanly where the proglacial lake fills the basin behind the eindmorene
    function setLakeClipZ(zLimit) {
      if (lakeClipZ === zLimit) return;
      lakeClipZ = zLimit;
      if (zLimit !== null && zLimit !== undefined) {
        lakeClipPlane.constant = -zLimit;
        meltWaterMat.clippingPlanes = [lakeClipPlane];
      } else {
        meltWaterMat.clippingPlanes = [];
      }
    }

    return {
      group,
      setVisible(v) { group.visible = v; },
      setTunnelVisible,
      setFlowIntensity,
      setLakeClipZ,
      animate
    };
  }

  GS.Meltwater = { createMeltwaterSystem };
})(window.GlacierSim);
