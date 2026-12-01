/* ==========================================================================
   GeoAtlas — Procedural 3D Geological Models Builder (All 8 Curriculum Models)
   Palette: Deep Ocean #122634, Forest #214037, Sand #C9B28A, Basalt #3E4347
   ========================================================================== */

window.GeoModelsBuilder = (function () {
  'use strict';

  const PALETTE = {
    oceanDark: 0x122634,
    oceanMid: 0x1f4b66,
    oceanLight: 0x3b718c,
    forestDeep: 0x214037,
    forestMid: 0x345e4e,
    meadow: 0x4c7356,
    sandLight: 0xe3d7be,
    sandMid: 0xc9b28a,
    sandDark: 0x9b8259,
    loess: 0xd4be92,
    chalk: 0xe6decb,
    basalt: 0x3e4347,
    basaltDark: 0x292d31,
    granite: 0x80796e,
    mantle: 0x7d3d29,
    magma: 0xb84a27,
    magmaBright: 0xd66b3a,
    snow: 0xf4f2eb,
    ice: 0x9ab7c7,
    iceDeep: 0x628599,
    clayBase: 0x37393b
  };

  function mat(color, roughness = 0.86, metalness = 0.04, extra = {}) {
    return new THREE.MeshStandardMaterial(Object.assign({
      color,
      roughness,
      metalness,
      flatShading: false
    }, extra));
  }

  function createPlinthBase(w, d, yBottom = -2.2) {
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.16, 0.14, d + 0.16),
      mat(0x1b2b36, 0.9, 0.05)
    );
    plinth.position.y = yBottom;
    plinth.receiveShadow = true;
    return plinth;
  }

  // Deterministic pseudo-noise for sculpted geological heightfields
  function fbm(x, z) {
    return (
      Math.sin(x * 0.85 + 0.4) * Math.cos(z * 0.75) * 0.45 +
      Math.sin(x * 1.9 - z * 1.4) * 0.22 +
      Math.cos(x * 3.1 + z * 2.7) * 0.09
    );
  }

  // Helper: build a solid closed geological block with a sculpted top height function
  function createTerrainBlock(width, depth, segX, segZ, baseY, heightFn, colorFn) {
    const group = new THREE.Group();

    const topGeo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    topGeo.rotateX(-Math.PI / 2);
    const pos = topGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = heightFn(x, z);
      pos.setY(i, y);
      c.setHex(colorFn(x, z, y));
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    topGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    topGeo.computeVertexNormals();

    const topMesh = new THREE.Mesh(
      topGeo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.88,
        metalness: 0.03
      })
    );
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    group.add(topMesh);

    // Build 4 crisp geological cutaway side skirts matching the sculpted top edge
    const sideMat = mat(PALETTE.basaltDark, 0.92, 0.02, { side: THREE.DoubleSide });
    const makeSkirt = (pointsTop) => {
      const verts = [];
      const indices = [];
      for (let i = 0; i < pointsTop.length; i++) {
        const p = pointsTop[i];
        verts.push(p.x, p.y, p.z);
        verts.push(p.x, baseY, p.z);
      }
      for (let i = 0; i < pointsTop.length - 1; i++) {
        const a = i * 2;
        const b = a + 1;
        const cIdx = a + 2;
        const dIdx = a + 3;
        indices.push(a, b, cIdx, b, dIdx, cIdx);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setIndex(indices);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, sideMat);
      m.receiveShadow = true;
      return m;
    };

    const frontPts = [], backPts = [], leftPts = [], rightPts = [];
    for (let i = 0; i <= segX; i++) {
      const x = -width / 2 + (i / segX) * width;
      frontPts.push({ x, y: heightFn(x, depth / 2), z: depth / 2 });
      backPts.push({ x, y: heightFn(x, -depth / 2), z: -depth / 2 });
    }
    for (let j = 0; j <= segZ; j++) {
      const z = -depth / 2 + (j / segZ) * depth;
      leftPts.push({ x: -width / 2, y: heightFn(-width / 2, z), z });
      rightPts.push({ x: width / 2, y: heightFn(width / 2, z), z });
    }
    group.add(makeSkirt(frontPts), makeSkirt(backPts), makeSkirt(leftPts), makeSkirt(rightPts));

    // Bottom cap
    const bottom = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), sideMat);
    bottom.rotation.x = Math.PI / 2;
    bottom.position.y = baseY;
    group.add(bottom);

    return { group, topMesh, topGeo };
  }

  /* ========================================================================
     1. SUBDUCTIEZONES
     ======================================================================== */
  function buildSubduction(root) {
    root.add(createPlinthBase(8.0, 4.4, -2.25));

    // Asthenosphere / upper mantle block
    const mantle = new THREE.Mesh(
      new THREE.BoxGeometry(8.0, 1.8, 4.2),
      mat(PALETTE.mantle, 0.92, 0.03)
    );
    mantle.position.set(0, -1.3, 0);
    mantle.receiveShadow = true;
    root.add(mantle);

    // Continental crust block (right side)
    const contGroup = new THREE.Group();
    const contLower = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 1.0, 4.2),
      mat(PALETTE.granite, 0.88)
    );
    contLower.position.set(1.6, -0.05, 0);
    contLower.castShadow = true;
    contLower.receiveShadow = true;
    contGroup.add(contLower);

    // Sculpted coastal mountain range (Andes-style)
    const contTop = createTerrainBlock(
      4.8, 4.2, 32, 24, 0.42,
      (x, z) => {
        // x in [-2.4, 2.4] relative to contTop
        const wx = x + 1.6;
        const ridge = Math.exp(-Math.pow((wx - 2.1) / 1.1, 2)) * 1.15;
        const coastSlope = wx < 0.2 ? (wx + 0.8) * 0.4 : 0.4;
        return 0.45 + Math.max(0, coastSlope) + ridge + fbm(wx * 1.2, z * 1.2) * 0.16;
      },
      (x, z, y) => {
        if (y > 1.75) return PALETTE.snow;
        if (y > 1.35) return PALETTE.basalt;
        if (y > 0.72) return PALETTE.forestDeep;
        return PALETTE.sandMid;
      }
    );
    contTop.group.position.set(1.6, 0, 0);
    contGroup.add(contTop.group);
    root.add(contGroup);

    // Subducting oceanic plate (curved extruded slab diving from left down to bottom-right)
    const slabShape = new THREE.Shape();
    slabShape.moveTo(-4.0, 0.2);
    slabShape.lineTo(-2.1, 0.15);
    slabShape.quadraticCurveTo(-1.1, -0.1, 0.4, -1.3);
    slabShape.lineTo(1.75, -2.15);
    slabShape.lineTo(1.1, -2.18);
    slabShape.lineTo(-0.1, -1.45);
    slabShape.quadraticCurveTo(-1.45, -0.55, -2.3, -0.35);
    slabShape.lineTo(-4.0, -0.35);
    slabShape.closePath();

    const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
      depth: 4.18,
      bevelEnabled: false
    });
    slabGeo.translate(0, 0, -2.09);
    const slabMesh = new THREE.Mesh(slabGeo, mat(PALETTE.basaltDark, 0.85, 0.08));
    slabMesh.castShadow = true;
    slabMesh.receiveShadow = true;
    root.add(slabMesh);

    // Accretionary wedge (sediment scraped at trench)
    const wedgeGeo = new THREE.ConeGeometry(0.68, 0.72, 5);
    wedgeGeo.scale(1.2, 0.75, 4.1);
    const wedge = new THREE.Mesh(wedgeGeo, mat(PALETTE.sandDark, 0.92));
    wedge.position.set(-1.35, 0.18, 0);
    root.add(wedge);

    // Ocean water volume (left side filling trench)
    const waterGroup = new THREE.Group();
    const water = new THREE.Mesh(
      new THREE.BoxGeometry(3.45, 0.68, 4.16),
      mat(PALETTE.oceanMid, 0.25, 0.1, { transparent: true, opacity: 0.76 })
    );
    water.position.set(-2.28, 0.42, 0);
    waterGroup.add(water);
    root.add(waterGroup);

    // Volcanic cones on the continental arc
    const volcanoGroup = new THREE.Group();
    const coneSpecs = [
      { x: 2.2, z: -0.2, r: 0.85, h: 1.35 },
      { x: 2.45, z: -1.35, r: 0.62, h: 0.95 },
      { x: 1.95, z: 1.1, r: 0.68, h: 1.05 }
    ];
    const cones = coneSpecs.map((s) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(s.r, s.h, 24),
        mat(PALETTE.basalt, 0.88)
      );
      cone.position.set(s.x, 1.35 + s.h * 0.35, s.z);
      cone.castShadow = true;
      volcanoGroup.add(cone);

      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(s.r * 0.26, s.h * 0.22, 16),
        mat(PALETTE.magma, 0.65, 0.05)
      );
      cap.position.set(s.x, 1.35 + s.h * 0.76, s.z);
      volcanoGroup.add(cap);
      return cone;
    });
    root.add(volcanoGroup);

    // Magma chamber & rising diapirs (visible in cross-section)
    const processGroup = new THREE.Group();
    const magmaMat = mat(PALETTE.magmaBright, 0.55, 0.05, { emissive: 0x5c1d0c, emissiveIntensity: 0.45 });
    const magmaChamber = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 16), magmaMat);
    magmaChamber.scale.set(1.2, 0.65, 0.9);
    magmaChamber.position.set(1.9, -1.05, 1.65);
    processGroup.add(magmaChamber);

    const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 2.55, 14), magmaMat);
    conduit.position.set(2.15, 0.45, 1.55);
    conduit.rotation.z = -0.1;
    processGroup.add(conduit);

    // Wadati-Benioff hypocenter markers along slab interface
    const quakeMarkers = [];
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      const q = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        mat(PALETTE.sandLight, 0.4, 0.1, { emissive: 0x8a5828, emissiveIntensity: 0.35 })
      );
      q.position.set(-1.35 + t * 2.45, -0.15 - t * 1.75, 2.13);
      processGroup.add(q);
      quakeMarkers.push(q);
    }

    // Subtle directional movement arrows on oceanic plate
    const arrowMat = mat(PALETTE.sandLight, 0.5);
    for (let i = 0; i < 3; i++) {
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.06), arrowMat);
      shaft.position.set(-3.2 + i * 0.15, 0.78, -1.2 + i * 1.2);
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 4), arrowMat);
      head.rotation.z = -Math.PI / 2;
      head.position.set(-2.82 + i * 0.15, 0.78, -1.2 + i * 1.2);
      processGroup.add(shaft, head);
    }
    root.add(processGroup);

    let timelineT = 0.75;
    function applyState(t) {
      timelineT = t;
      slabMesh.position.x = -0.35 + t * 0.35;
      slabMesh.position.y = 0.15 - t * 0.15;
      magmaChamber.scale.set(0.65 + t * 0.6, 0.4 + t * 0.35, 0.65 + t * 0.35);
      conduit.scale.y = Math.max(0.12, (t - 0.2) / 0.8);
      conduit.visible = t > 0.25;
      volcanoGroup.scale.y = 0.65 + t * 0.42;
      quakeMarkers.forEach((q, idx) => {
        q.visible = t >= idx * 0.15;
      });
    }
    applyState(0.75);

    return {
      defaultView: { pos: [7.8, 5.4, 9.6], target: [0.2, 0.1, 0] },
      setTimelineState: applyState,
      setLayerVisible(name, visible) {
        if (name === 'water') waterGroup.visible = visible;
        if (name === 'processen') processGroup.visible = visible;
      },
      update(dt, elapsed) {
        magmaChamber.position.y = -1.05 + Math.sin(elapsed * 1.1) * 0.025;
      }
    };
  }

  /* ========================================================================
     2. VULKANEN (Stratovulkaan in kwart-doorsnede)
     ======================================================================== */
  function buildVolcano(root) {
    root.add(createPlinthBase(7.2, 7.2, -2.15));

    // Base bedrock strata
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(7.0, 1.8, 7.0),
      mat(PALETTE.basaltDark, 0.92)
    );
    base.position.y = -1.2;
    base.receiveShadow = true;
    root.add(base);

    // Cutaway quarter-removed stratovolcano shell (270 degrees visible so interior strata show!)
    const strataGroup = new THREE.Group();
    const layers = [
      { rBottom: 3.15, rTop: 0.42, h: 2.85, color: PALETTE.forestDeep, y: 1.12 },
      { rBottom: 2.75, rTop: 0.38, h: 2.6, color: PALETTE.basalt, y: 1.0 },
      { rBottom: 2.25, rTop: 0.34, h: 2.25, color: PALETTE.sandDark, y: 0.82 },
      { rBottom: 1.7, rTop: 0.28, h: 1.82, color: PALETTE.basaltDark, y: 0.62 }
    ];

    layers.forEach((l, i) => {
      const geo = new THREE.CylinderGeometry(l.rTop, l.rBottom, l.h, 36, 1, false, Math.PI * 0.5, Math.PI * 1.5);
      const mesh = new THREE.Mesh(geo, mat(l.color, 0.88 - i * 0.02, 0.04, { side: THREE.DoubleSide }));
      mesh.position.y = l.y - 0.3;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      strataGroup.add(mesh);
    });

    // Cutaway cross-section face planes so the strata look architectural and crisp
    const faceMat = mat(PALETTE.basalt, 0.9, 0.03, { side: THREE.DoubleSide });
    const shapeFace = new THREE.Shape();
    shapeFace.moveTo(0, -0.3);
    shapeFace.lineTo(3.15, -0.3);
    shapeFace.lineTo(0.42, 2.55);
    shapeFace.lineTo(0, 2.55);
    shapeFace.closePath();

    const cutA = new THREE.Mesh(new THREE.ShapeGeometry(shapeFace), faceMat);
    cutA.position.z = 0.005;
    const cutB = new THREE.Mesh(new THREE.ShapeGeometry(shapeFace), faceMat);
    cutB.rotation.y = Math.PI / 2;
    cutB.position.x = 0.005;
    strataGroup.add(cutA, cutB);

    // Subtle alternating ash/lava stripe lines on the cutaway faces
    const stripeMat = mat(PALETTE.sandMid, 0.92);
    for (let k = 1; k <= 5; k++) {
      const ratio = k / 6;
      const w = 3.0 * (1 - ratio * 0.84);
      const y = -0.25 + ratio * 2.6;
      const barA = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.03), stripeMat);
      barA.position.set(w / 2 + 0.08, y, 0.02);
      barA.rotation.z = -0.18;
      strataGroup.add(barA);
    }

    // Parasitic cinder cone on west flank
    const sideCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.68, 0.85, 20),
      mat(PALETTE.basalt, 0.9)
    );
    sideCone.position.set(-1.75, 0.32, 0.65);
    sideCone.castShadow = true;
    strataGroup.add(sideCone);

    root.add(strataGroup);

    // Magma system: chamber, central conduit, side dike, summit lava & structured ash column
    const magmaGroup = new THREE.Group();
    const magmaMat = mat(PALETTE.magmaBright, 0.48, 0.06, { emissive: 0x73200a, emissiveIntensity: 0.55 });

    const chamber = new THREE.Mesh(new THREE.SphereGeometry(1.1, 24, 18), magmaMat);
    chamber.scale.set(1.3, 0.62, 1.15);
    chamber.position.set(0, -1.45, 0.2);
    magmaGroup.add(chamber);

    const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 3.9, 18), magmaMat);
    conduit.position.set(0, 0.62, 0.02);
    magmaGroup.add(conduit);

    const dike = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 2.0, 12), magmaMat);
    dike.position.set(-0.9, 0.15, 0.35);
    dike.rotation.z = 1.05;
    dike.rotation.y = -0.35;
    magmaGroup.add(dike);

    // Cooling lava flow ribbon on front-right slope
    const lavaFlow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.28, 2.35, 10),
      mat(PALETTE.magma, 0.62, 0.04, { emissive: 0x521708, emissiveIntensity: 0.35 })
    );
    lavaFlow.position.set(1.18, 1.38, -0.45);
    lavaFlow.rotation.z = -0.78;
    lavaFlow.rotation.y = 0.32;
    magmaGroup.add(lavaFlow);

    // Sculpted layered ash cloud column (calm museum geometry, no messy particles)
    const plumeGroup = new THREE.Group();
    const ashMat = mat(0x7c8285, 0.96, 0.0, { transparent: true, opacity: 0.78 });
    const plumeSpecs = [
      { y: 2.85, r: 0.35 },
      { y: 3.25, r: 0.52 },
      { y: 3.7, r: 0.78 },
      { y: 4.15, r: 1.05 },
      { y: 4.25, r: 0.72, x: 0.65, z: -0.25 }
    ];
    plumeSpecs.forEach((p) => {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(p.r, 1), ashMat);
      puff.position.set(p.x || 0, p.y, p.z || 0);
      puff.scale.set(1.15, 0.72, 1.05);
      plumeGroup.add(puff);
    });
    magmaGroup.add(plumeGroup);
    root.add(magmaGroup);

    function applyState(t) {
      chamber.scale.set(1.0 + t * 0.35, 0.5 + t * 0.18, 0.95 + t * 0.25);
      conduit.scale.y = 0.45 + t * 0.58;
      conduit.position.y = -0.45 + conduit.scale.y * 1.1;
      dike.visible = t > 0.35;
      lavaFlow.visible = t > 0.6;
      lavaFlow.scale.y = Math.max(0.2, (t - 0.55) / 0.45);
      plumeGroup.visible = t > 0.55;
      const pScale = Math.max(0.05, Math.min(1.05, (t - 0.5) * 2.1));
      plumeGroup.scale.set(pScale, pScale, pScale);
      plumeGroup.position.y = (1 - pScale) * 2.2;
    }
    applyState(0.85);

    return {
      defaultView: { pos: [7.6, 5.2, 8.6], target: [0.1, 0.7, 0] },
      setTimelineState: applyState,
      setLayerVisible(name, visible) {
        if (name === 'doorsnede') {
          cutA.visible = visible;
          cutB.visible = visible;
        }
        if (name === 'processen') magmaGroup.visible = visible;
      },
      update(dt, elapsed) {
        if (plumeGroup.visible) {
          plumeGroup.rotation.y = elapsed * 0.08;
        }
      }
    };
  }

  /* ========================================================================
     3. PLATENTEKTONIEK (Mid-Oceanische Rug & Spreiding)
     ======================================================================== */
  function buildPlateTectonics(root) {
    root.add(createPlinthBase(8.2, 5.2, -2.18));

    // Asthenosphere base
    const mantle = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 1.7, 5.0),
      mat(PALETTE.mantle, 0.92)
    );
    mantle.position.y = -1.25;
    root.add(mantle);

    // Upwelling mantle ridge in the center
    const upwelling = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.85, 2.2, 16),
      mat(PALETTE.magma, 0.7, 0.04, { emissive: 0x5c1f0e, emissiveIntensity: 0.38 })
    );
    upwelling.rotation.x = Math.PI / 2;
    upwelling.scale.set(1.0, 2.25, 0.8);
    upwelling.position.set(0, -0.65, 0);
    root.add(upwelling);

    // Left and right diverging plates (split into northern & southern transform segments!)
    const leftPlate = new THREE.Group();
    const rightPlate = new THREE.Group();

    const stripeColors = [PALETTE.basaltDark, PALETTE.basalt, 0x4b5359, PALETTE.basaltDark];
    function buildHalfPlate(dir, targetGroup) {
      for (let s = 0; s < 4; s++) {
        const segW = 0.78;
        const dist = 0.42 + s * segW;
        const height = 0.82 - s * 0.1;
        // Southern segment
        const south = new THREE.Mesh(
          new THREE.BoxGeometry(segW - 0.03, height, 2.8),
          mat(stripeColors[s], 0.88)
        );
        south.position.set(dir * dist, -0.05 + height * 0.35 - s * 0.06, 1.0);
        south.castShadow = true;
        south.receiveShadow = true;
        targetGroup.add(south);

        // Northern segment (offset along transform fault!)
        const north = new THREE.Mesh(
          new THREE.BoxGeometry(segW - 0.03, height, 2.1),
          mat(stripeColors[s], 0.88)
        );
        north.position.set(dir * dist - 0.65, -0.05 + height * 0.35 - s * 0.06, -1.48);
        north.castShadow = true;
        north.receiveShadow = true;
        targetGroup.add(north);
      }

      // Passive continental margin at outer edges
      const cont = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 1.05, 5.0),
        mat(PALETTE.sandMid, 0.88)
      );
      cont.position.set(dir * 3.55, 0.15, 0);
      const land = new THREE.Mesh(
        new THREE.BoxGeometry(1.02, 0.24, 4.92),
        mat(PALETTE.forestDeep, 0.9)
      );
      land.position.set(dir * 3.55, 0.76, 0);
      targetGroup.add(cont, land);
    }

    buildHalfPlate(-1, leftPlate);
    buildHalfPlate(1, rightPlate);
    root.add(leftPlate, rightPlate);

    // Transform fracture line marker
    const processGroup = new THREE.Group();
    const faultLine = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.06, 0.07),
      mat(PALETTE.sandLight, 0.45)
    );
    faultLine.position.set(-0.32, 0.64, -0.42);
    processGroup.add(faultLine);

    // Spreading direction arrows
    const arrowMat = mat(PALETTE.sandLight, 0.5);
    [-1, 1].forEach((dir) => {
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.08), arrowMat);
      shaft.position.set(dir * 1.4, 0.75, 1.0);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 4), arrowMat);
      tip.rotation.z = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      tip.position.set(dir * 1.85, 0.75, 1.0);
      processGroup.add(shaft, tip);
    });
    root.add(processGroup);

    // Ocean water sheet
    const water = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 0.58, 4.96),
      mat(PALETTE.oceanMid, 0.24, 0.1, { transparent: true, opacity: 0.72 })
    );
    water.position.set(0, 0.44, 0);
    root.add(water);

    function applyState(t) {
      const spread = (t - 0.5) * 0.75;
      leftPlate.position.x = -Math.max(0, spread);
      rightPlate.position.x = Math.max(0, spread);
      upwelling.scale.x = 0.7 + t * 0.55;
    }
    applyState(0.78);

    return {
      defaultView: { pos: [7.4, 6.0, 8.8], target: [0, 0.1, 0] },
      setTimelineState: applyState,
      setLayerVisible(name, visible) {
        if (name === 'water') water.visible = visible;
        if (name === 'processen') processGroup.visible = visible;
      }
    };
  }

  /* ========================================================================
     4. RIVIERSYSTEMEN (Bovenloop -> Meanders -> Hoefijzermeer -> Delta)
     ======================================================================== */
  function buildRiverSystem(root) {
    root.add(createPlinthBase(8.4, 5.4, -1.35));

    // River centerline function z(x)
    function riverZ(x, meanderAmp) {
      if (x < -1.4) return -1.35 + (x + 4.2) * 0.34;
      if (x < 2.2) {
        const u = (x + 1.4) / 3.6;
        return -0.4 + Math.sin(u * Math.PI * 2.15) * meanderAmp;
      }
      return 0.35 + (x - 2.2) * 0.08;
    }

    let currentAmp = 0.95;
    const terrain = createTerrainBlock(
      8.4, 5.4, 68, 46, -1.25,
      (x, z) => {
        // Mountain height on left (x < -1.2), sloping gently to sea on right (x > 2.6)
        const mountain = x < -0.5
          ? Math.pow(Math.max(0, (-0.5 - x) / 3.7), 1.45) * 2.45 + Math.max(0, (-1.0 - x) * 0.18) * (0.6 + Math.abs(Math.sin(z * 1.4)))
          : 0;
        const plain = x < 2.75 ? Math.max(0.06, (2.75 - x) * 0.08) : -0.18;
        const ridgeNoise = (x < -0.6 ? 0.28 : 0.04) * fbm(x * 1.1, z * 1.1);

        // Carve V-valley in mountains and river channel in floodplain
        const rz = riverZ(x, currentAmp);
        const dist = Math.abs(z - rz);
        const channelW = x < -1.4 ? 0.55 : (x < 2.2 ? 0.34 : 0.55);
        const carveDepth = x < -1.4 ? 0.72 : 0.18;
        const carve = Math.exp(-Math.pow(dist / channelW, 2)) * carveDepth;

        // Oxbow lake depression in north floodplain
        const oxDist = Math.abs(Math.hypot(x - 1.35, z + 0.95) - 0.42);
        const oxCarve = (x > 0.85 && x < 1.85 && z < -0.55) ? Math.exp(-Math.pow(oxDist / 0.16, 2)) * 0.16 : 0;

        return Math.max(-0.35, mountain + plain + ridgeNoise - carve - oxCarve);
      },
      (x, z, y) => {
        if (y > 1.85) return PALETTE.snow;
        if (y > 1.15) return PALETTE.basalt;
        if (x > 2.4 && y < 0.12) return PALETTE.sandMid;
        if (y < 0.06) return PALETTE.sandDark;
        if (x > -0.8) return PALETTE.meadow;
        return PALETTE.forestDeep;
      }
    );
    root.add(terrain.group);

    // River water ribbon & delta branches
    const waterGroup = new THREE.Group();
    const waterMat = mat(PALETTE.oceanLight, 0.2, 0.12, { transparent: true, opacity: 0.86 });

    function makeRiverTube(points, radius) {
      const curve = new THREE.CatmullRomCurve3(points);
      const geo = new THREE.TubeGeometry(curve, 56, radius, 8, false);
      geo.scale(1, 0.25, 1);
      return new THREE.Mesh(geo, waterMat);
    }

    const mainPts = [];
    for (let i = 0; i <= 40; i++) {
      const x = -3.9 + (i / 40) * 6.8;
      const z = riverZ(x, 0.95);
      const y = x < -1.2 ? 0.22 + Math.pow((-1.2 - x) / 2.8, 1.5) * 1.45 : Math.max(0.03, (2.6 - x) * 0.045);
      mainPts.push(new THREE.Vector3(x, y, z));
    }
    waterGroup.add(makeRiverTube(mainPts, 0.17));

    // Delta distributary branches
    const deltaGroup = new THREE.Group();
    const branchOffsets = [-0.75, -0.25, 0.35, 0.85];
    branchOffsets.forEach((bo) => {
      const pts = [
        new THREE.Vector3(2.35, 0.04, 0.35),
        new THREE.Vector3(3.0, 0.02, 0.35 + bo * 0.55),
        new THREE.Vector3(3.75, 0.0, 0.35 + bo)
      ];
      deltaGroup.add(makeRiverTube(pts, 0.1));
    });
    // Sandbar islands in the delta
    const sandMat = mat(PALETTE.sandMid, 0.9);
    [[-0.45, 3.1], [0.08, 3.3], [0.58, 3.15]].forEach(([zo, xo]) => {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 0.12, 12), sandMat);
      bar.scale.set(1.5, 1, 0.65);
      bar.position.set(xo, 0.02, 0.35 + zo);
      deltaGroup.add(bar);
    });
    waterGroup.add(deltaGroup);

    // Oxbow lake (hoefijzermeer)
    const oxbowPts = [];
    for (let a = 0.2; a <= Math.PI * 1.35; a += 0.22) {
      oxbowPts.push(new THREE.Vector3(1.35 + Math.cos(a) * 0.42, 0.06, -0.95 - Math.sin(a) * 0.42));
    }
    const oxbowMesh = makeRiverTube(oxbowPts, 0.11);
    waterGroup.add(oxbowMesh);

    // Coastal sea on right edge
    const sea = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.3, 5.38),
      mat(PALETTE.oceanDark, 0.22, 0.12, { transparent: true, opacity: 0.84 })
    );
    sea.position.set(3.32, -0.14, 0);
    waterGroup.add(sea);
    root.add(waterGroup);

    function applyState(t) {
      oxbowMesh.visible = t >= 0.6;
      const dScale = 0.45 + t * 0.6;
      deltaGroup.scale.set(dScale, 1, 0.7 + t * 0.35);
      deltaGroup.position.x = (1 - dScale) * 2.35;
    }
    applyState(0.8);

    return {
      defaultView: { pos: [7.2, 6.0, 9.2], target: [0.0, 0.2, 0] },
      setTimelineState: applyState,
      setLayerVisible(name, visible) {
        if (name === 'water') waterGroup.visible = visible;
      }
    };
  }

  /* ========================================================================
     5. GLETSJERS (Alpiene Dalgletsjer, U-dal & Morenen)
     ======================================================================== */
  function buildGlacier(root) {
    root.add(createPlinthBase(8.4, 5.4, -1.35));

    // Alpine U-shaped valley terrain
    const terrain = createTerrainBlock(
      8.4, 5.4, 62, 44, -1.25,
      (x, z) => {
        const slope = Math.max(0, (2.4 - x) / 6.6) * 2.1;
        // Steep U-shaped valley walls on both sides of z=0
        const wall = Math.pow(Math.min(1, Math.abs(z) / 2.2), 2.1) * 1.95;
        // Cirque headwall at x < -3.0
        const headwall = x < -2.6 ? Math.pow((-2.6 - x) / 1.6, 1.8) * 1.35 : 0;
        const alpinePeaks = (Math.abs(z) > 1.2 || x < -2.5)
          ? Math.abs(fbm(x * 1.1, z * 1.1)) * 0.65
          : fbm(x * 1.6, z * 1.6) * 0.05;
        return 0.05 + slope * 0.72 + wall + headwall + alpinePeaks;
      },
      (x, z, y) => {
        if (y > 2.25) return PALETTE.snow;
        if (y > 1.25) return PALETTE.basalt;
        if (x > 1.6 && Math.abs(z) < 1.1) return PALETTE.meadow;
        return PALETTE.forestDeep;
      }
    );
    root.add(terrain.group);

    // Valley glacier body (animated advance / retreat via timeline!)
    const glacierGroup = new THREE.Group();
    const glacierGeo = new THREE.PlaneGeometry(5.6, 1.85, 36, 14);
    glacierGeo.rotateX(-Math.PI / 2);
    const gPos = glacierGeo.attributes.position;
    for (let i = 0; i < gPos.count; i++) {
      const lx = gPos.getX(i); // -2.8 .. 2.8
      const lz = gPos.getZ(i); // -0.92 .. 0.92
      const normX = (lx + 2.8) / 5.6; // 0 at cirque, 1 at snout
      const crown = Math.cos((lz / 0.95) * (Math.PI / 2));
      const thickness = (0.48 - normX * 0.24) * Math.max(0.05, crown);
      const snoutTaper = normX > 0.85 ? (1 - (normX - 0.85) / 0.15) : 1;
      const crevasse = (normX > 0.35 && normX < 0.85) ? Math.sin(lx * 11.0) * 0.035 : 0;
      const bedY = 0.08 + Math.max(0, (2.2 - (lx - 0.4)) / 6.6) * 1.5;
      gPos.setY(i, bedY + thickness * snoutTaper + crevasse);
    }
    glacierGeo.computeVertexNormals();
    const glacierMesh = new THREE.Mesh(
      glacierGeo,
      mat(PALETTE.ice, 0.42, 0.08, { transparent: true, opacity: 0.92 })
    );
    glacierMesh.position.set(-0.6, 0.02, 0);
    glacierMesh.castShadow = true;
    glacierGroup.add(glacierMesh);

    // Brighter snow/firn accumulation cap on upper half
    const firnCap = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 20, 14),
      mat(PALETTE.snow, 0.78, 0.02)
    );
    firnCap.scale.set(1.25, 0.32, 0.95);
    firnCap.position.set(-2.45, 1.85, 0);
    glacierGroup.add(firnCap);
    root.add(glacierGroup);

    // Lateral & Terminal Moraine ridges
    const moraineGroup = new THREE.Group();
    const moraineMat = mat(PALETTE.sandDark, 0.95);
    [-0.95, 0.95].forEach((mz) => {
      const lateral = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 4.4, 12), moraineMat);
      lateral.rotation.z = Math.PI / 2 - 0.2;
      lateral.position.set(0.0, 0.82, mz);
      moraineGroup.add(lateral);
    });
    // Arc-shaped terminal moraine ridge
    const termPts = [];
    for (let a = -1.1; a <= 1.1; a += 0.2) {
      termPts.push(new THREE.Vector3(2.15 + Math.cos(a) * 0.45, 0.22, Math.sin(a) * 1.05));
    }
    const termMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(termPts), 24, 0.16, 8, false),
      moraineMat
    );
    moraineGroup.add(termMesh);
    root.add(moraineGroup);

    // Meltwater braided stream + proglacial lake (emerges as glacier retreats!)
    const waterGroup = new THREE.Group();
    const stream = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.05, 0.24),
      mat(PALETTE.oceanLight, 0.24, 0.08)
    );
    stream.position.set(2.75, 0.12, 0);
    waterGroup.add(stream);

    const proglacialLake = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.75, 0.08, 24),
      mat(PALETTE.oceanMid, 0.18, 0.1, { transparent: true, opacity: 0.88 })
    );
    proglacialLake.scale.set(1.25, 1, 0.8);
    proglacialLake.position.set(1.35, 0.28, 0);
    waterGroup.add(proglacialLake);
    root.add(waterGroup);

    function applyState(t) {
      // t = 0: Little Ice Age (full advance); t = 1: 2080 retreat
      const lenScale = 1.05 - t * 0.58;
      glacierMesh.scale.set(lenScale, 1.0 - t * 0.25, 1.0 - t * 0.12);
      glacierMesh.position.x = -0.55 - (1.05 - lenScale) * 2.55;
      glacierMesh.position.y = 0.04 + (1.05 - lenScale) * 0.48;
      proglacialLake.visible = t > 0.5;
      const lScale = Math.max(0.2, (t - 0.45) / 0.55);
      proglacialLake.scale.set(1.25 * lScale, 1, 0.8 * lScale);
    }
    applyState(0.35);

    return {
      defaultView: { pos: [7.4, 5.6, 8.6], target: [0.0, 0.5, 0] },
      setTimelineState: applyState,
      setLayerVisible(name, visible) {
        if (name === 'water') waterGroup.visible = visible;
        if (name === 'processen') moraineGroup.visible = visible;
      }
    };
  }

  /* ========================================================================
     6. KARSTLANDSCHAPPEN (Kalksteenplateau, Dolines & Druipsteengrot)
     ======================================================================== */
  function buildKarst(root) {
    root.add(createPlinthBase(8.0, 4.8, -2.18));

    // Impermeable clay/shale base
    const clayBase = new THREE.Mesh(
      new THREE.BoxGeometry(8.0, 0.65, 4.6),
      mat(PALETTE.clayBase, 0.94)
    );
    clayBase.position.y = -1.78;
    root.add(clayBase);

    // Sculpted Limestone Plateau Top (with doline sinkhole & flat polje depression)
    const plateau = createTerrainBlock(
      8.0, 4.6, 54, 34, 0.15,
      (x, z) => {
        const baseH = 1.45 + fbm(x * 0.8, z * 0.8) * 0.16;
        // Steep funnel doline at (-1.7, 0.3)
        const d1 = Math.hypot(x + 1.7, z - 0.3);
        const doline1 = Math.exp(-Math.pow(d1 / 0.65, 2)) * 0.92;
        // Smaller second doline
        const d2 = Math.hypot(x - 0.2, z + 0.9);
        const doline2 = Math.exp(-Math.pow(d2 / 0.45, 2)) * 0.55;
        // Flat-floored polje at (1.5, -0.8)
        const poljeDist = Math.hypot((x - 1.5) * 0.72, z + 0.8);
        const polje = poljeDist < 1.15 ? 0.52 * (1 - Math.pow(poljeDist / 1.15, 3)) : 0;
        // Steep limestone escarpment on right edge toward karst spring
        const cliff = x > 2.8 ? (x - 2.8) * 1.45 : 0;
        return Math.max(0.2, baseH - doline1 - doline2 - polje - cliff);
      },
      (x, z, y) => {
        const poljeDist = Math.hypot((x - 1.5) * 0.72, z + 0.8);
        if (poljeDist < 0.85) return 0x8f5d42; // terra rossa clay in polje
        if (y < 0.85) return PALETTE.chalk;
        return PALETTE.forestDeep;
      }
    );
    root.add(plateau.group);

    // Cutaway limestone front face with recessed cavern chamber!
    const limeMat = mat(PALETTE.chalk, 0.9, 0.02);
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.75, 4.56), limeMat);
    leftPillar.position.set(-2.78, -0.62, 0);
    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.75, 4.56), limeMat);
    rightPillar.position.set(2.45, -0.62, 0);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.75, 2.7), limeMat);
    backWall.position.set(-0.08, -0.62, -0.92);
    root.add(leftPillar, rightPillar, backWall);

    // Dark cavern interior cavity
    const cavernBack = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.55, 0.15),
      mat(0x1f2224, 0.98)
    );
    cavernBack.position.set(-0.08, -0.65, 0.45);
    root.add(cavernBack);

    // Speleothems (stalactites hanging from roof + stalagmites rising from floor)
    const speleoGroup = new THREE.Group();
    const calciteMat = mat(PALETTE.sandLight, 0.65, 0.06);
    const stalactites = [];
    const stalagmites = [];
    for (let i = 0; i < 9; i++) {
      const sx = -1.35 + i * 0.32;
      const sz = 0.85 + (i % 3) * 0.42;
      const lenT = 0.35 + (i % 3) * 0.18;
      const stTop = new THREE.Mesh(new THREE.ConeGeometry(0.075, lenT, 10), calciteMat);
      stTop.rotation.x = Math.PI;
      stTop.position.set(sx, 0.14 - lenT * 0.5, sz);
      speleoGroup.add(stTop);
      stalactites.push(stTop);

      if (i % 2 === 0) {
        const lenB = 0.3 + ((i + 1) % 3) * 0.16;
        const stBot = new THREE.Mesh(new THREE.ConeGeometry(0.085, lenB, 10), calciteMat);
        stBot.position.set(sx + 0.04, -1.35 + lenB * 0.5, sz);
        speleoGroup.add(stBot);
        stalagmites.push(stBot);
      }
    }
    root.add(speleoGroup);

    // Subterranean karst river & karst spring outflow
    const waterGroup = new THREE.Group();
    const subRiver = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.24, 1.65),
      mat(PALETTE.oceanMid, 0.18, 0.12, { transparent: true, opacity: 0.88 })
    );
    subRiver.position.set(1.1, -1.32, 1.32);
    waterGroup.add(subRiver);

    // Vertical percolation shaft from doline to cavern
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.15, 1.6, 12),
      mat(PALETTE.oceanLight, 0.28, 0.1, { transparent: true, opacity: 0.72 })
    );
    shaft.position.set(-1.65, -0.3, 1.1);
    waterGroup.add(shaft);
    root.add(waterGroup);

    function applyState(t) {
      const growth = 0.15 + t * 0.9;
      speleoGroup.scale.y = growth;
      speleoGroup.visible = t > 0.3;
      subRiver.scale.z = 0.55 + t * 0.5;
    }
    applyState(0.82);

    return {
      defaultView: { pos: [6.8, 4.8, 9.4], target: [0.2, -0.1, 0.2] },
      setTimelineState: applyState,
      setLayerVisible(name, visible) {
        if (name === 'water') waterGroup.visible = visible;
        if (name === 'processen') speleoGroup.visible = visible;
      }
    };
  }

  /* ========================================================================
     7. ZUID-LIMBURGSE GEOLOGIE (Carboon -> Krijt/Mergel -> Maasterrassen -> Löss)
     ======================================================================== */
  function buildZuidLimburg(root) {
    root.add(createPlinthBase(8.2, 5.0, -2.18));

    // 1. Carboniferous bedrock + black coal seams at bottom
    const carboon = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.85, 4.8),
      mat(PALETTE.basaltDark, 0.94)
    );
    carboon.position.y = -1.65;
    root.add(carboon);

    const coalMat = mat(0x16181a, 0.65, 0.12);
    [-1.48, -1.78].forEach((cy) => {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(8.24, 0.08, 4.84), coalMat);
      seam.position.y = cy;
      seam.rotation.z = 0.04;
      root.add(seam);
    });

    // 2. Cretaceous chalk / Maastrichtian mergel layer + dark flint bands + quarry arches
    const krijt = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 1.15, 4.8),
      mat(PALETTE.chalk, 0.9)
    );
    krijt.position.y = -0.65;
    root.add(krijt);

    // Flint band (vuursteenlaag)
    const flint = new THREE.Mesh(
      new THREE.BoxGeometry(8.24, 0.055, 4.84),
      mat(0x3a3f42, 0.6)
    );
    flint.position.y = -0.42;
    root.add(flint);

    // Historic marl quarry gallery entrances on front cutaway face
    const quarryGroup = new THREE.Group();
    const archMat = mat(0x1d1d1c, 0.98);
    [0.3, 1.1, 1.9].forEach((qx) => {
      const arch = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.45, 0.14), archMat);
      arch.position.set(qx, -0.78, 2.38);
      quarryGroup.add(arch);
    });
    root.add(quarryGroup);

    // 3. Pleistocene Maas gravel terrace layer + sculpted South Limburg hills & terraces + loess cap
    const terraceMesh = createTerrainBlock(
      8.2, 4.8, 58, 34, -0.1,
      (x, z) => {
        // Maas valley on far left (x < -2.3), ascending stepped river terraces to rolling loess plateau on right
        let h = 0.02;
        if (x < -2.2) {
          h = 0.02; // Maas dalbodem
        } else if (x < -1.1) {
          h = 0.48; // Laagterras
        } else if (x < 0.3) {
          h = 0.92; // Middenterras
        } else {
          h = 1.38 + Math.sin(x * 0.7) * 0.12; // Hoogterras / plateau met löss
        }
        // Smooth terrace risers
        const smoothStep = (edge, width, val) => {
          const u = Math.max(0, Math.min(1, (x - edge) / width));
          return u * u * (3 - 2 * u) * val;
        };
        const terraced = 0.04 +
          smoothStep(-2.45, 0.55, 0.44) +
          smoothStep(-1.25, 0.6, 0.46) +
          smoothStep(0.15, 0.75, 0.48);

        // Incised hollow lane (holle weg) cutting diagonally down the flank
        const laneDist = Math.abs((z + 0.45) - (x + 1.1) * 0.35);
        const lane = (x > -2.0 && x < 1.2) ? Math.exp(-Math.pow(laneDist / 0.18, 2)) * 0.24 : 0;

        return terraced + fbm(x * 0.9, z * 0.9) * 0.08 - lane;
      },
      (x, z, y) => {
        if (y < 0.12) return PALETTE.sandDark;
        if (y > 1.18) return PALETTE.meadow; // agricultural loess plateau
        if (x > -1.8 && x < 0.5) return PALETTE.forestDeep; // hellingbos on terrace risers
        return PALETTE.forestMid;
      }
    );
    root.add(terraceMesh.group);

    // Exposed golden-ochre loess mantle strip along the front cutaway top edge
    const loessGroup = new THREE.Group();
    const loessTrim = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.24, 4.78),
      mat(PALETTE.loess, 0.92)
    );
    loessTrim.position.set(2.18, 1.24, 0);
    loessGroup.add(loessTrim);
    root.add(loessGroup);

    // Maas river flowing through the valley on the left
    const waterGroup = new THREE.Group();
    const maas = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.12, 4.82),
      mat(PALETTE.oceanMid, 0.22, 0.1, { transparent: true, opacity: 0.86 })
    );
    maas.position.set(-3.15, 0.06, 0);
    waterGroup.add(maas);
    root.add(waterGroup);

    function applyState(t) {
      terraceMesh.group.scale.y = 0.25 + t * 0.75;
      loessGroup.visible = t >= 0.7;
      quarryGroup.visible = t >= 0.85;
    }
    applyState(1.0);

    return {
      defaultView: { pos: [-7.0, 4.9, 9.2], target: [0.0, 0.0, 0] },
      setTimelineState: applyState,
      setLayerVisible(name, visible) {
        if (name === 'water') waterGroup.visible = visible;
        if (name === 'processen') loessGroup.visible = visible;
      }
    };
  }

  /* ========================================================================
     8. KLIMAATZONES (3D Aardbol met Köppen-gordels, ITCZ & Hadley-cellen)
     ======================================================================== */
  function createClimateGlobeTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    // Deep ocean background with subtle latitudinal shading
    const oceanGrad = ctx.createLinearGradient(0, 0, 0, 512);
    oceanGrad.addColorStop(0.0, '#1c3647');
    oceanGrad.addColorStop(0.18, '#142b3b');
    oceanGrad.addColorStop(0.5, '#102433');
    oceanGrad.addColorStop(0.82, '#142b3b');
    oceanGrad.addColorStop(1.0, '#1c3647');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle Köppen climate zone tint bands over ocean
    const bands = [
      { y: 0, h: 52, color: 'rgba(244, 242, 235, 0.22)' },     // E Polar N
      { y: 52, h: 78, color: 'rgba(52, 94, 78, 0.14)' },       // C/D Temperate N
      { y: 130, h: 72, color: 'rgba(201, 178, 138, 0.16)' },   // B Subtropical N
      { y: 202, h: 108, color: 'rgba(33, 64, 55, 0.22)' },     // A Tropical
      { y: 310, h: 72, color: 'rgba(201, 178, 138, 0.16)' },   // B Subtropical S
      { y: 382, h: 78, color: 'rgba(52, 94, 78, 0.14)' },      // C Temperate S
      { y: 460, h: 52, color: 'rgba(244, 242, 235, 0.22)' }    // E Polar S
    ];
    bands.forEach((b) => {
      ctx.fillStyle = b.color;
      ctx.fillRect(0, b.y, 1024, b.h);
    });

    // Draw stylized yet recognizable continents colored by climate zone
    const landCanvas = document.createElement('canvas');
    landCanvas.width = 1024;
    landCanvas.height = 512;
    const lctx = landCanvas.getContext('2d');

    function poly(pts) {
      lctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? lctx.moveTo(x, y) : lctx.lineTo(x, y)));
      lctx.closePath();
      lctx.fill();
    }

    // Climate gradient fill for landmasses
    const landGrad = lctx.createLinearGradient(0, 0, 0, 512);
    landGrad.addColorStop(0.0, '#f2f0e8');  // Polar ice
    landGrad.addColorStop(0.12, '#d8d5c9'); // Tundra
    landGrad.addColorStop(0.22, '#2d5347'); // Boreal / Temperate
    landGrad.addColorStop(0.34, '#c9b28a'); // Subtropical desert belt (Sahara/SW US/Arabia)
    landGrad.addColorStop(0.45, '#214037'); // Tropical rainforest
    landGrad.addColorStop(0.55, '#214037'); // Tropical rainforest
    landGrad.addColorStop(0.67, '#c9b28a'); // Southern desert belt (Kalahari/Australia)
    landGrad.addColorStop(0.8, '#365e4d');  // Southern temperate
    landGrad.addColorStop(0.9, '#f2f0e8');  // Antarctica
    lctx.fillStyle = landGrad;

    // North America
    poly([[85, 82], [160, 62], [275, 68], [308, 118], [268, 178], [220, 212], [195, 224], [156, 175], [110, 128]]);
    // Greenland
    poly([[338, 40], [412, 34], [424, 82], [372, 98]]);
    // South America
    poly([[248, 228], [308, 240], [344, 294], [312, 380], [282, 434], [262, 368], [244, 295]]);
    // Europe
    poly([[462, 74], [546, 62], [588, 96], [568, 146], [504, 152], [462, 134]]);
    // Africa
    poly([[456, 168], [548, 166], [608, 216], [596, 286], [556, 368], [522, 376], [492, 294], [446, 232]]);
    // Asia
    poly([[576, 64], [748, 54], [892, 82], [872, 152], [816, 212], [750, 234], [696, 218], [648, 214], [596, 174]]);
    // SE Asia / Indonesia islands
    poly([[776, 250], [835, 258], [848, 276], [786, 274]]);
    // Australia
    poly([[796, 306], [896, 302], [912, 364], [842, 386], [786, 356]]);
    // Antarctica
    poly([[0, 466], [1024, 466], [1024, 512], [0, 512]]);

    ctx.drawImage(landCanvas, 0, 0);

    // Fine cartographic graticule lines
    ctx.strokeStyle = 'rgba(246, 244, 238, 0.14)';
    ctx.lineWidth = 1;
    for (let lat = 1; lat < 6; lat++) {
      const y = (lat / 6) * 512;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }
    for (let lon = 1; lon < 12; lon++) {
      const x = (lon / 12) * 1024;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    // Emphasized Equator line
    ctx.strokeStyle = 'rgba(201, 178, 138, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(1024, 256);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function buildClimateZones(root) {
    const globeTilt = new THREE.Group();
    globeTilt.rotation.z = (23.5 * Math.PI) / 180 * 0.35; // gentle visible axial tilt

    const tex = createClimateGlobeTexture();
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(2.38, 56, 40),
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.78,
        metalness: 0.05
      })
    );
    globe.rotation.y = -Math.PI * 0.5;
    globeTilt.add(globe);

    // Axial meridian brass-sand rod (museum globe mount)
    const axisMat = mat(PALETTE.sandMid, 0.45, 0.35);
    const axisRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 5.5, 12), axisMat);
    globeTilt.add(axisRod);

    // ITCZ equatorial rain belt ring (slides north/south with season timeline!)
    const itczRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.46, 0.032, 12, 96),
      mat(PALETTE.sandLight, 0.45, 0.1, { emissive: 0x6b5228, emissiveIntensity: 0.35 })
    );
    itczRing.rotation.x = Math.PI / 2;
    globeTilt.add(itczRing);

    // Atmospheric Hadley & Ferrel circulation arcs around the limb
    const atmosGroup = new THREE.Group();
    const cellMat = mat(PALETTE.sandMid, 0.5, 0.1, { transparent: true, opacity: 0.72 });
    const arcRadii = [
      { lat: 0.28, span: 0.42 },
      { lat: -0.28, span: 0.42 },
      { lat: 0.82, span: 0.38 },
      { lat: -0.82, span: 0.38 }
    ];
    [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach((lon) => {
      arcRadii.forEach((a) => {
        const pts = [];
        for (let k = 0; k <= 12; k++) {
          const u = k / 12;
          const phi = a.lat - a.span * 0.5 + u * a.span;
          const r = 2.48 + Math.sin(u * Math.PI) * 0.34;
          pts.push(new THREE.Vector3(
            r * Math.cos(phi) * Math.sin(lon),
            r * Math.sin(phi),
            r * Math.cos(phi) * Math.cos(lon)
          ));
        }
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.02, 6, false),
          cellMat
        );
        atmosGroup.add(tube);
      });
    });
    globeTilt.add(atmosGroup);
    root.add(globeTilt);

    function applyState(t) {
      // Shift ITCZ ring between northern summer (t=0.55) and southern summer (t=1.0)
      const seasonAngle = (t - 0.25) * Math.PI * 2;
      const latShift = Math.sin(seasonAngle) * 0.42;
      itczRing.position.y = latShift;
      const ringScale = Math.cos(Math.asin(Math.min(0.95, Math.abs(latShift) / 2.46)));
      itczRing.scale.set(ringScale, ringScale, 1);
    }
    applyState(0.25);

    return {
      defaultView: { pos: [3.2, 2.5, 8.0], target: [0, 0, 0] },
      setTimelineState: applyState,
      setLayerVisible(name, visible) {
        if (name === 'processen') {
          atmosGroup.visible = visible;
          itczRing.visible = visible;
        }
      },
      update(dt) {
        globe.rotation.y += dt * 0.045;
      }
    };
  }

  return {
    build(modelId, root) {
      switch (modelId) {
        case 'subductiezones': return buildSubduction(root);
        case 'vulkanen': return buildVolcano(root);
        case 'platentektoniek': return buildPlateTectonics(root);
        case 'riviersystemen': return buildRiverSystem(root);
        case 'gletsjers': return buildGlacier(root);
        case 'karstlandschappen': return buildKarst(root);
        case 'zuid-limburg': return buildZuidLimburg(root);
        case 'klimaatzones': return buildClimateZones(root);
        default: return buildSubduction(root);
      }
    }
  };
})();
