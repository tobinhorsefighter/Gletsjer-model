/* ==========================================================================
   js/coast.js — Japans Kustdorp (Tōhoku), Vissershaven met Pier & Vuurtoren,
   Beboste Kustheuvels (InstancedMesh) en Hooggelegen Tsunami-Evacuatiepunt.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.TsunamiNoise;

  function TsunamiCoast(scene, terrain) {
    this.scene = scene;
    this.terrain = terrain;
    this.group = new THREE.Group();
    this.group.name = 'TsunamiCoast';
    this.scene.add(this.group);

    this.seawallHigh = false;
    this.houses = [];

    this._buildHarborPier();
    this._buildCoastalTown();
    this._buildRoadsAndEvacuation();
    this._buildPreventionInfrastructure();
    this._buildForestHills();
  }

  /**
   * Vissershaven met betonnen pier, kademuur, bolderpalen en rood-witte vuurtoren.
   */
  TsunamiCoast.prototype._buildHarborPier = function () {
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x9c988e, roughness: 0.91 });
    const darkConcrete = new THREE.MeshStandardMaterial({ color: 0x76746e, roughness: 0.92 });

    // Zuidelijke havenpier die de zee in steekt (z = +53, x = 8..30)
    const southPier = new THREE.Mesh(new THREE.BoxGeometry(22, 4.8, 3.8), concreteMat);
    southPier.position.set(19, 0.2, 53);
    southPier.castShadow = true;
    southPier.receiveShadow = true;
    this.group.add(southPier);

    // Korte noordelijke golfbrekerarm (z = +13, x = 14..28)
    const northArm = new THREE.Mesh(new THREE.BoxGeometry(14, 4.6, 3.2), concreteMat);
    northArm.position.set(21, 0.1, 13);
    northArm.castShadow = true;
    northArm.receiveShadow = true;
    this.group.add(northArm);

    // Kademuur langs de havenkom (x = 28.5, z = 14..52)
    const quay = new THREE.Mesh(new THREE.BoxGeometry(3.4, 5.2, 39), darkConcrete);
    quay.position.set(28.5, 0.4, 33);
    quay.receiveShadow = true;
    this.group.add(quay);

    // Kleine aanlegsteiger in de haven
    const jetty = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.2, 2.2), darkConcrete);
    jetty.position.set(23.5, 1.0, 32);
    this.group.add(jetty);

    // Vuurtoren op de punt van de zuidelijke havenpier (x = 9.5, z = 53)
    const lh = new THREE.Group();
    lh.position.set(9.5, 2.6, 53);
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf0ede5, roughness: 0.82 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xb23b2c, roughness: 0.80 });
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.3, 3.2, 12), whiteMat);
    b1.position.y = 1.6;
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 2.4, 12), redMat);
    b2.position.y = 4.4;
    const b3 = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 1.8, 12), whiteMat);
    b3.position.y = 6.5;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.4, 12), redMat);
    cap.position.y = 8.1;
    b1.castShadow = true;
    b2.castShadow = true;
    lh.add(b1, b2, b3, cap);
    this.group.add(lh);
  };

  /**
   * Bouwt een herkenbaar Japans kustdorp (Tōhoku-stijl) met houten huizen,
   * donkere pannendaken en een stevig betonnen tsunami-evacuatiegebouw (school).
   */
  TsunamiCoast.prototype._buildCoastalTown = function () {
    const rng = N.createRNG(201103);
    const wallColors = [0xe8e3d7, 0xdcd6c8, 0xcfd1cd, 0xddd4c4, 0xc7bfb0];
    const roofColors = [0x353c42, 0x454d54, 0x2f4352, 0x4d433b];

    this.townRoot = new THREE.Group();
    this.group.add(this.townRoot);

    const buildHouse = (x, z, w, h, d, rotY, isConcrete) => {
      const y = this.terrain.getElevationAt(x, z, 0);
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = rotY;

      const wallMat = new THREE.MeshStandardMaterial({
        color: isConcrete ? 0xd4d2ca : wallColors[Math.floor(rng() * wallColors.length)],
        roughness: 0.88
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      body.position.y = h * 0.5;
      body.castShadow = true;
      body.receiveShadow = true;
      g.add(body);

      if (isConcrete) {
        // Plat betonnen dak met dakrand (stevig evacuatiegebouw / school)
        const rim = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.35, 0.55, d + 0.35),
          new THREE.MeshStandardMaterial({ color: 0x8d8f8c, roughness: 0.85 })
        );
        rim.position.y = h + 0.25;
        g.add(rim);
      } else {
        // Japans schild-/zadeldak
        const roofMat = new THREE.MeshStandardMaterial({
          color: roofColors[Math.floor(rng() * roofColors.length)],
          roughness: 0.86
        });
        const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.55, 4), roofMat);
        roof.rotation.y = Math.PI / 4;
        roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
        roof.position.y = h + h * 0.26;
        roof.castShadow = true;
        g.add(roof);
      }

      this.townRoot.add(g);
      this.houses.push({
        group: g,
        baseX: x,
        baseY: y,
        baseZ: z,
        baseRotY: rotY,
        isConcrete: isConcrete,
        vulnerability: isConcrete ? 0.0 : N.smoothstep(82, 34, x),
        tiltDirX: (rng() - 0.5) * 0.7,
        tiltDirZ: (rng() - 0.5) * 0.7,
        pushDist: 2.5 + rng() * 6.5
      });
    };

    // Stevig betonnen evacuatiegebouw / kustschool (blijft staan; dak als ankerpunt!)
    buildHouse(50, 32, 9.5, 6.2, 5.2, 0.05, true);
    buildHouse(66, 20, 7.6, 5.4, 4.8, -0.04, true);

    // Kustwijk achter de haven (x = 34..78, z = 6..58)
    const slots = [
      [36, 12], [43, 11], [51, 13], [59, 10], [68, 11], [75, 13],
      [37, 20], [44, 22], [58, 22], [75, 22],
      [37, 30], [42, 38], [58, 34], [66, 33], [74, 32],
      [36, 42], [47, 44], [55, 43], [63, 44], [72, 42],
      [38, 52], [46, 53], [54, 52], [62, 53], [71, 51],
      [41, 6], [53, 5], [64, 6], [73, 5]
    ];

    for (let i = 0; i < slots.length; i++) {
      const sx = slots[i][0] + (rng() - 0.5) * 2.2;
      const sz = slots[i][1] + (rng() - 0.5) * 2.0;
      const w = 3.2 + rng() * 2.0;
      const d = 2.8 + rng() * 1.6;
      const h = 2.2 + rng() * 1.5;
      buildHouse(sx, sz, w, h, d, (rng() - 0.5) * 0.25, false);
    }
  };

  /**
   * Kustweg, evacuatieroute omhoog naar de heuvels en het hooggelegen
   * tsunami-evacuatiepunt (> 25 m hoogte).
   */
  TsunamiCoast.prototype._buildRoadsAndEvacuation = function () {
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x5c5f60, roughness: 0.94 });

    // Kustweg langs dorp en Fukushima
    const coastRoad = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 110), roadMat);
    coastRoad.position.set(32.5, 3.0, 2);
    coastRoad.receiveShadow = true;
    this.group.add(coastRoad);

    // Weg het binnenland in richting heuvels / evacuatiezone
    const inlandRoad = new THREE.Mesh(new THREE.BoxGeometry(56, 0.25, 3.2), roadMat);
    inlandRoad.position.set(60, 2.95, 26);
    inlandRoad.receiveShadow = true;
    this.group.add(inlandRoad);

    // Hooggelegen evacuatie-verzamelpunt op de veilige heuvel (x = 104, z = 24)
    const ex = 104;
    const ez = 24;
    const ey = this.terrain.getElevationAt(ex, ez, 0);

    const evacGroup = new THREE.Group();
    evacGroup.position.set(ex, ey, ez);

    // Geëgaliseerd veilig platform
    const plat = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2, 8.6, 2.2, 16),
      new THREE.MeshStandardMaterial({ color: 0xbcb7aa, roughness: 0.9 })
    );
    plat.position.y = 0.2;
    plat.receiveShadow = true;
    evacGroup.add(plat);

    // Stevig evacuatie-paviljoen
    const shelter = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 3.4, 4.4),
      new THREE.MeshStandardMaterial({ color: 0xebe8df, roughness: 0.85 })
    );
    shelter.position.set(1.2, 2.9, -0.8);
    shelter.castShadow = true;
    evacGroup.add(shelter);

    // Groen-wit Tsunami Evacuatiebord (herkenbaar Japans groen symboolbord)
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 5.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x4b5359, roughness: 0.6 })
    );
    pole.position.set(-4.2, 3.6, 2.0);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 2.2, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x214037, roughness: 0.7 })
    );
    sign.position.set(-4.2, 5.8, 2.0);
    sign.rotation.y = -0.35;
    evacGroup.add(pole, sign);

    this.group.add(evacGroup);

    // Groene evacuatieroute-pijlen op de kustweg en weg omhoog naar de heuvels
    const arrowMat = new THREE.MeshBasicMaterial({ color: 0x2d7a55 });
    const arrowCoords = [
      [42, 26, 0], [56, 26, 0], [72, 26, 0], [86, 25, 0]
    ];
    for (let i = 0; i < arrowCoords.length; i++) {
      const ax = arrowCoords[i][0];
      const az = arrowCoords[i][2] !== undefined ? arrowCoords[i][1] : 26;
      const ay = this.terrain.getElevationAt(ax, az, 0) + 0.32;
      const aMesh = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.2, 3), arrowMat);
      aMesh.rotation.z = -Math.PI / 2;
      aMesh.scale.set(1, 1, 0.25);
      aMesh.position.set(ax, ay, az);
      this.group.add(aMesh);
    }
  };

  /**
   * Japanse tsunamipreventie aan de kust:
   * 1. Tsunami-evacuatietoren (Hinan Tower) op open betonnen pijlers (water stroomt eronderdoor)
   * 2. Bōsai Musen sirene-luidsprekermast (J-Alert waarschuwing met akoestische ringen)
   * 3. Na-2011 preventiepakket (zichtbaar bij 15 m / Preventie-modus):
   *    - Kustbeschermingsbos (bōchōrin) direct achter de zeewering
   *    - Verhoogde tweede dijk / kustweg
   *    - Nieuwe verplaatste woningen hoog op de veilige heuvel
   */
  TsunamiCoast.prototype._buildPreventionInfrastructure = function () {
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xd2cfc7, roughness: 0.86 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x3b444b, roughness: 0.65, metalness: 0.28 });
    const greenSignMat = new THREE.MeshStandardMaterial({ color: 0x1e5c45, roughness: 0.72 });

    const createEvacTower = (x, z) => {
      const y = this.terrain.getElevationAt(x, z, 0);
      const tg = new THREE.Group();
      tg.position.set(x, y, z);

      // 4 stevige open betonnen pijlers zodat de tsunami eronderdoor kan stromen
      const offsets = [[-2.0, -2.0], [2.0, -2.0], [-2.0, 2.0], [2.0, 2.0]];
      for (let i = 0; i < offsets.length; i++) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 8.6, 10), concreteMat);
        p.position.set(offsets[i][0], 4.3, offsets[i][1]);
        p.castShadow = true;
        tg.add(p);
      }

      // Diagonale schuine buitentrap naar het veilige platform
      const stair = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 9.6), steelMat);
      stair.position.set(-3.0, 4.4, 0);
      stair.rotation.x = 0.88;
      tg.add(stair);

      // Hoog veilig evacuatieplatform (+11.5 m boven zeeniveau)
      const deck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.75, 5.6), concreteMat);
      deck.position.y = 8.8;
      deck.castShadow = true;
      deck.receiveShadow = true;
      tg.add(deck);

      // Borstwering / hekwerk in herkenbaar Japans evacuatiegroen
      const rail1 = new THREE.Mesh(new THREE.BoxGeometry(5.7, 1.1, 0.22), greenSignMat);
      rail1.position.set(0, 9.65, 2.7);
      const rail2 = rail1.clone();
      rail2.position.z = -2.7;
      const rail3 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.1, 5.7), greenSignMat);
      rail3.position.set(2.7, 9.65, 0);
      const rail4 = rail3.clone();
      rail4.position.x = -2.7;
      tg.add(rail1, rail2, rail3, rail4);

      // Licht dakje boven het platform
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.3, 4.6), concreteMat);
      canopy.position.y = 11.4;
      tg.add(canopy);

      return tg;
    };

    // Hoofd-evacuatietoren in het kustdorp (altijd zichtbaar, stevig genoeg voor de vloedgolf!)
    this.evacTowerMain = createEvacTower(46, 47);
    this.group.add(this.evacTowerMain);

    // Bōsai Musen sirene- & luidsprekermast (J-Alert) midden in het dorp (x = 57, z = 25)
    const sx = 57;
    const sz = 25;
    const sy = this.terrain.getElevationAt(sx, sz, 0);
    const siren = new THREE.Group();
    siren.position.set(sx, sy, sz);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 11.5, 8), steelMat);
    mast.position.y = 5.75;
    mast.castShadow = true;
    siren.add(mast);
    for (let h = 0; h < 4; h++) {
      const ang = (h / 4) * Math.PI * 2;
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.25, 8), concreteMat);
      horn.position.set(Math.cos(ang) * 0.7, 10.9, Math.sin(ang) * 0.7);
      horn.rotation.z = -Math.PI / 2;
      horn.rotation.y = -ang;
      siren.add(horn);
    }
    this.group.add(siren);

    // Akoestische alarmringen rond de sirene-mast tijdens Fase 2..4
    this.sirenRings = [];
    for (let i = 0; i < 3; i++) {
      const rg = new THREE.RingGeometry(0.86, 1.0, 32);
      rg.rotateX(-Math.PI / 2);
      const rm = new THREE.MeshBasicMaterial({
        color: 0xc95238,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });
      const rMesh = new THREE.Mesh(rg, rm);
      rMesh.position.set(sx, sy + 11.2, sz);
      this.group.add(rMesh);
      this.sirenRings.push({ mesh: rMesh, mat: rm, phase: i / 3 });
    }

    // === EXTRA PREVENTIEPAKKET NA 2011 (zichtbaar in "Na 2011 · Preventie"-stand) ===
    this.post2011Group = new THREE.Group();
    this.post2011Group.visible = false;
    this.group.add(this.post2011Group);

    // A. Tweede evacuatietoren aan de noordzijde van het dorp
    this.post2011Group.add(createEvacTower(62, 12));

    // B. Kustbeschermingsbos (bōchōrin): dichte strook kustdennen achter de zeewering
    // die de waterkracht en drijvend puin afremt!
    const rng = N.createRNG(20110901);
    const beltCount = 68;
    const tGeom = new THREE.CylinderGeometry(0.14, 0.24, 1.6, 6);
    const cGeom = new THREE.ConeGeometry(1.2, 3.8, 7);
    const tMat = new THREE.MeshStandardMaterial({ color: 0x4e3e30, roughness: 0.94 });
    const cMat = new THREE.MeshStandardMaterial({ color: 0x1f4936, roughness: 0.88 });
    const trunks = new THREE.InstancedMesh(tGeom, tMat, beltCount);
    const crowns = new THREE.InstancedMesh(cGeom, cMat, beltCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < beltCount; i++) {
      const bx = 30.2 + (i % 3) * 1.45 + (rng() - 0.5) * 0.5;
      const bz = N.lerp(4, 58, i / (beltCount - 1));
      const by = this.terrain.getElevationAt(bx, bz, 0);
      const sc = 0.72 + rng() * 0.4;
      dummy.position.set(bx, by + 0.8 * sc, bz);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(bx, by + 2.8 * sc, bz);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
    }
    crowns.castShadow = true;
    this.post2011Group.add(trunks, crowns);

    // C. Verhoogde tweede beschermingsdijk / evacuatie-kustweg achter het dorp (x = 79)
    const secondLevee = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 3.2, 62),
      new THREE.MeshStandardMaterial({ color: 0x7b8078, roughness: 0.9 })
    );
    secondLevee.position.set(79, 4.4, 30);
    secondLevee.castShadow = true;
    secondLevee.receiveShadow = true;
    this.post2011Group.add(secondLevee);

    // D. Verplaatste woonwijk op hoog, veilig terrein naast het evacuatiepunt (x = 104..118, z = 6..38)
    const hillHomeCoords = [
      [108, 12], [114, 15], [107, 34], [113, 31], [117, 23], [111, 6]
    ];
    for (let i = 0; i < hillHomeCoords.length; i++) {
      const hx = hillHomeCoords[i][0];
      const hz = hillHomeCoords[i][1];
      const hy = this.terrain.getElevationAt(hx, hz, 0);
      const hg = new THREE.Group();
      hg.position.set(hx, hy, hz);
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 2.6, 3.2),
        new THREE.MeshStandardMaterial({ color: 0xede9df, roughness: 0.85 })
      );
      body.position.y = 1.3;
      body.castShadow = true;
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(2.8, 1.4, 4),
        new THREE.MeshStandardMaterial({ color: 0x264432, roughness: 0.85 })
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 3.2;
      hg.add(body, roof);
      this.post2011Group.add(hg);
    }
  };

  /**
   * Beboste Japanse kustheuvels met honderden naald- en cederbomen (InstancedMesh).
   */
  TsunamiCoast.prototype._buildForestHills = function () {
    const rng = N.createRNG(881122);
    const placements = [];

    for (let i = 0; i < 340; i++) {
      const x = N.lerp(82, 141, rng());
      const z = N.lerp(-67, 67, rng());

      // Laat evacuatieplatform (104, 24) en hoogspanningsmast (94, -30) vrij
      if (Math.hypot(x - 104, z - 24) < 12) continue;
      if (Math.hypot(x - 94, z + 30) < 7) continue;

      const y = this.terrain.getElevationAt(x, z, 0);
      if (y < 4.5) continue;

      placements.push({
        x: x,
        y: y,
        z: z,
        s: 0.75 + rng() * 0.85,
        rot: rng() * Math.PI * 2
      });
    }

    // Kustdennen aan de rand van de kustvlakte (zuid- en noordkaap)
    for (let i = 0; i < 45; i++) {
      const isNorth = i % 2 === 0;
      const x = N.lerp(42, 84, rng());
      const z = isNorth ? N.lerp(-68, -56, rng()) : N.lerp(57, 68, rng());
      const y = this.terrain.getElevationAt(x, z, 0);
      if (y < 2.2) continue;
      placements.push({ x: x, y: y, z: z, s: 0.7 + rng() * 0.55, rot: rng() * Math.PI * 2 });
    }

    const n = placements.length;
    const trunkGeom = new THREE.CylinderGeometry(0.18, 0.32, 1.9, 6);
    const crownGeom = new THREE.ConeGeometry(1.55, 4.6, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4f3e30, roughness: 0.94 });
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x264432, roughness: 0.90 });

    const trunks = new THREE.InstancedMesh(trunkGeom, trunkMat, n);
    const crowns = new THREE.InstancedMesh(crownGeom, crownMat, n);
    crowns.castShadow = true;
    crowns.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    for (let i = 0; i < n; i++) {
      const p = placements[i];
      dummy.position.set(p.x, p.y + 0.9 * p.s, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 3.4 * p.s, p.z);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);

      const shade = 0.84 + rng() * 0.32;
      col.setRGB(0.15 * shade, 0.29 * shade, 0.20 * shade);
      crowns.setColorAt(i, col);
    }

    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    this.group.add(trunks, crowns);
  };

  TsunamiCoast.prototype.setSeawallHigh = function (isHigh) {
    this.seawallHigh = !!isHigh;
    if (this.post2011Group) {
      this.post2011Group.visible = this.seawallHigh;
    }
  };

  TsunamiCoast.prototype.update = function (t, animTime) {
    // 0. Akoestische J-Alert sirene-ringen tijdens zeebeving & naderende tsunami (t = 0.18..0.66)
    const sirenOn = (t >= 0.18 && t <= 0.66);
    if (this.sirenRings) {
      for (let i = 0; i < this.sirenRings.length; i++) {
        const r = this.sirenRings[i];
        r.mesh.visible = sirenOn;
        if (sirenOn) {
          const cyc = (animTime * 0.85 + r.phase) % 1.0;
          const sc = 2.0 + cyc * 18.0;
          r.mesh.scale.set(sc, 1, sc);
          r.mat.opacity = (1 - cyc) * 0.65;
        }
      }
    }
    // 1. Seismische trilling in het kustdorp tijdens de zeebeving (t = 0.16..0.30)
    const quakeShake = N.gaussian(t, 0.22, 0.045);
    if (quakeShake > 0.03) {
      this.townRoot.position.x = Math.sin(animTime * 52 + 1.2) * quakeShake * 0.55;
      this.townRoot.position.z = Math.cos(animTime * 46) * quakeShake * 0.45;
    } else {
      this.townRoot.position.set(0, 0, 0);
    }

    // 2. Schade aan houten huizen door overslag & puinstroom (alleen als 5,7 m zeewering overstroomt)
    const hitProgress = !this.seawallHigh ? N.smoothstep(0.69, 0.83, t) : 0.0;

    for (let i = 0; i < this.houses.length; i++) {
      const h = this.houses[i];
      if (h.isConcrete || h.vulnerability < 0.05) continue;

      const localHit = N.clamp((hitProgress - (h.baseX - 34) * 0.0065) * 1.75, 0, 1) * h.vulnerability;
      h.group.position.x = h.baseX + localHit * h.pushDist;
      h.group.position.y = h.baseY - localHit * 0.55;
      h.group.rotation.x = localHit * h.tiltDirX;
      h.group.rotation.z = localHit * h.tiltDirZ - localHit * 0.25;
      h.group.rotation.y = h.baseRotY + localHit * 0.6;
    }
  };

  global.TsunamiCoast = TsunamiCoast;
})(window);
