/* ==========================================================================
   js/landscape.js — 3D-landschapsdetails langs het hele stroomgebied:
   - Alpiene naaldbomen & Duitse heuvelbossen (InstancedMesh)
   - Loofbomen langs rivierdal, hoefijzermeer en oeverwallen
   - Grove keien & grindblokken in het V-dal en op de puinwaaier
   - Nederlandse molens, dijkhuizen & riviervrachtschepen in de benedenloop
   - Zachte wolken boven de Zwitserse Alpen
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.RiverNoise;

  function RhineLandscape(scene, terrain, textures) {
    this.scene = scene;
    this.terrain = terrain;
    this.textures = textures;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.time = 0;
    this.boats = [];
    this.windmillBlades = [];
    this.clouds = [];

    this._buildForests();
    this._buildAlpineBoulders();
    this._buildHumanGeography();
    this._buildRiverBarges();
    this._buildAlpineClouds();
  }

  RhineLandscape.prototype._buildForests = function () {
    const rng = N.createRNG(42077);
    const coniferTransforms = [];
    const broadleafTransforms = [];
    const dummy = new THREE.Object3D();

    // Plaats ~520 bomen op realistische locaties (nooit in water, sneeuw of zee)
    let attempts = 0;
    while ((coniferTransforms.length < 340 || broadleafTransforms.length < 180) && attempts < 4500) {
      attempts++;
      const x = N.lerp(-118, 92, rng());
      const z = N.lerp(-84, 84, rng());
      const s = this.terrain.sampleSurface(x, z);

      // Niet in rivier, hoefijzermeer, zandbank of zee
      if (s.inChannel > 0.08 || s.inOxbow > 0.08 || s.isPointBar > 0.15 || s.isCoastSand > 0.1) continue;
      if (s.y < 0.7 || s.y > 30.5) continue; // Boven boomgrens in Alpen geen bomen
      if (x > s.coastX - 6) continue;

      // Controleer helling via buren (geen bomen op verticale rotswanden)
      const yDx = this.terrain.getElevationAt(x + 1.5, z);
      const yDz = this.terrain.getElevationAt(x, z + 1.5);
      const slope = Math.sqrt(Math.pow((yDx - s.y) / 1.5, 2) + Math.pow((yDz - s.y) / 1.5, 2));
      if (slope > 0.85) continue;

      const isConifer = x < 34 && (x < -28 || rng() < 0.68);
      if (isConifer && coniferTransforms.length < 340) {
        const sc = 0.65 + rng() * 0.65;
        dummy.position.set(x, s.y - 0.1, z);
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        dummy.scale.set(sc, sc * (0.9 + rng() * 0.35), sc);
        dummy.updateMatrix();
        coniferTransforms.push(dummy.matrix.clone());
      } else if (!isConifer && x > -25 && broadleafTransforms.length < 180) {
        // In NL vooral langs oeverwallen en dorpen (open weidelandschap behouden)
        if (x > 52 && rng() > 0.32) continue;
        const sc = 0.65 + rng() * 0.55;
        dummy.position.set(x, s.y - 0.08, z);
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        broadleafTransforms.push(dummy.matrix.clone());
      }
    }

    // 1. Naaldbomen (kegelvormig donkergroen sparrenbos)
    const pineCrownGeom = new THREE.ConeGeometry(1.15, 3.6, 6);
    pineCrownGeom.translate(0, 2.3, 0);
    const pineMat = new THREE.MeshStandardMaterial({
      color: 0x2a4f34,
      roughness: 0.92,
      flatShading: true
    });
    const pineTrunkGeom = new THREE.CylinderGeometry(0.16, 0.22, 1.1, 5);
    pineTrunkGeom.translate(0, 0.55, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.95 });

    const pineCrowns = new THREE.InstancedMesh(pineCrownGeom, pineMat, coniferTransforms.length);
    const pineTrunks = new THREE.InstancedMesh(pineTrunkGeom, trunkMat, coniferTransforms.length);
    const colTone = new THREE.Color();
    for (let i = 0; i < coniferTransforms.length; i++) {
      pineCrowns.setMatrixAt(i, coniferTransforms[i]);
      pineTrunks.setMatrixAt(i, coniferTransforms[i]);
      const shade = 0.84 + rng() * 0.32;
      colTone.setRGB(0.17 * shade, 0.32 * shade, 0.21 * shade);
      pineCrowns.setColorAt(i, colTone);
    }
    pineCrowns.castShadow = true;
    pineCrowns.receiveShadow = true;
    this.group.add(pineCrowns);
    this.group.add(pineTrunks);

    // 2. Loofbomen (rondere lichtgroene kruinen in midden- en benedenloop)
    const leafGeom = new THREE.IcosahedronGeometry(1.25, 0);
    leafGeom.translate(0, 2.1, 0);
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x4b743f,
      roughness: 0.88,
      flatShading: true
    });
    const leafCrowns = new THREE.InstancedMesh(leafGeom, leafMat, broadleafTransforms.length);
    const leafTrunks = new THREE.InstancedMesh(pineTrunkGeom, trunkMat, broadleafTransforms.length);
    for (let i = 0; i < broadleafTransforms.length; i++) {
      leafCrowns.setMatrixAt(i, broadleafTransforms[i]);
      leafTrunks.setMatrixAt(i, broadleafTransforms[i]);
      const shade = 0.86 + rng() * 0.28;
      colTone.setRGB(0.30 * shade, 0.47 * shade, 0.25 * shade);
      leafCrowns.setColorAt(i, colTone);
    }
    leafCrowns.castShadow = true;
    leafCrowns.receiveShadow = true;
    this.group.add(leafCrowns);
    this.group.add(leafTrunks);
  };

  /**
   * Grove keien en rotsblokken in het V-dal (bovenloop) en op de puinwaaier.
   */
  RhineLandscape.prototype._buildAlpineBoulders = function () {
    const rng = N.createRNG(88123);
    const mats = [];
    const dummy = new THREE.Object3D();

    for (let i = 0; i < 85; i++) {
      // Cluster in het steile V-dal en op de puinwaaier (x = -112 .. -36)
      const x = N.lerp(-112, -36, rng());
      const rz = this.terrain.getMainRiverZ(x);
      const side = rng() > 0.5 ? 1 : -1;
      const spread = x > -58 ? 2.5 + rng() * 11.5 : 1.8 + rng() * 6.5;
      const z = rz + side * spread;
      const y = this.terrain.getElevationAt(x, z);

      const sc = (x < -60 ? 0.55 : 0.38) + rng() * 0.55;
      dummy.position.set(x, y - 0.12, z);
      dummy.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      dummy.scale.set(sc * 1.25, sc * 0.72, sc);
      dummy.updateMatrix();
      mats.push(dummy.matrix.clone());
    }

    const geom = new THREE.DodecahedronGeometry(1.0, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x7e7d78,
      roughness: 0.94,
      flatShading: true
    });
    const inst = new THREE.InstancedMesh(geom, mat, mats.length);
    for (let i = 0; i < mats.length; i++) {
      inst.setMatrixAt(i, mats[i]);
    }
    inst.castShadow = true;
    inst.receiveShadow = true;
    this.group.add(inst);
  };

  /**
   * Subtiele menselijke landschapselementen op maquetteschaal:
   * - Duitse burcht op een steile rotsbocht in de middenloop (Loreley-stijl)
   * - Kleine Nederlandse molens & boerderijen achter de winterdijk in de benedenloop
   */
  RhineLandscape.prototype._buildHumanGeography = function () {
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe4dccb, roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x9b4d38, roughness: 0.82 });
    const darkRoofMat = new THREE.MeshStandardMaterial({ color: 0x454c54, roughness: 0.82 });
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xf7f3ea, roughness: 0.7, side: THREE.DoubleSide });

    // 1. Middeleeuwse Rijnburcht op de heuvel bij de middenloop (rond x = -2, z = 14)
    const castleX = -4;
    const castleZ = this.terrain.getMainRiverZ(castleX) + 13.5;
    const castleY = this.terrain.getElevationAt(castleX, castleZ);
    const castle = new THREE.Group();
    castle.position.set(castleX, castleY - 0.2, castleZ);

    const keep = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.8, 2.2), wallMat);
    keep.position.y = 1.4;
    keep.castShadow = true;
    castle.add(keep);

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 4.2, 8), wallMat);
    tower.position.set(1.2, 2.1, -0.6);
    tower.castShadow = true;
    castle.add(tower);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.8, 8), darkRoofMat);
    spire.position.set(1.2, 5.0, -0.6);
    castle.add(spire);
    this.group.add(castle);

    // 2. Nederlandse poldermolens in de benedenloop (achter de winterdijken)
    const millSpots = [
      { x: 66, z: 22 },
      { x: 82, z: -26 },
      { x: 74, z: 32 }
    ];

    for (let i = 0; i < millSpots.length; i++) {
      const sp = millSpots[i];
      const y = this.terrain.getElevationAt(sp.x, sp.z);
      if (y < 0.4) continue;

      const mill = new THREE.Group();
      mill.position.set(sp.x, y - 0.1, sp.z);
      mill.rotation.y = 0.5 + i * 0.7;

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.92, 3.0, 8), wallMat);
      body.position.y = 1.5;
      body.castShadow = true;
      mill.add(body);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.9, 8), darkRoofMat);
      cap.position.y = 3.4;
      mill.add(cap);

      const hub = new THREE.Group();
      hub.position.set(0, 2.85, 0.68);
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.1, 0.06), sailMat);
        blade.position.y = 1.05;
        const arm = new THREE.Group();
        arm.rotation.z = (b * Math.PI) / 2;
        arm.add(blade);
        hub.add(arm);
      }
      mill.add(hub);
      this.windmillBlades.push(hub);
      this.group.add(mill);
    }

    // 3. Kleine dijkhuizen / stadjes langs de midden- en benedenloop (Keulen / Rotterdam-sfeer)
    const houseClusters = [
      { x: 26, z: 14, count: 5 },   // Rivierstadje middenloop
      { x: 60, z: -12, count: 5 },  // Splitsingsstadje (Nijmegen/Arnhem-sfeer)
      { x: 88, z: 8, count: 6 }     // Haven/deltastadje benedenloop
    ];

    const rng = N.createRNG(9031);
    for (let c = 0; c < houseClusters.length; c++) {
      const cl = houseClusters[c];
      for (let h = 0; h < cl.count; h++) {
        const hx = cl.x + (rng() - 0.5) * 8.5;
        const hz = cl.z + (rng() - 0.5) * 8.5;
        const s = this.terrain.sampleSurface(hx, hz);
        if (s.inChannel > 0.05 || s.y < 0.6) continue;

        const house = new THREE.Group();
        house.position.set(hx, s.y - 0.05, hz);
        house.rotation.y = rng() * Math.PI;

        const w = 1.0 + rng() * 0.7;
        const d = 0.8 + rng() * 0.5;
        const bh = 0.85 + rng() * 0.55;
        const box = new THREE.Mesh(new THREE.BoxGeometry(w, bh, d), wallMat);
        box.position.y = bh * 0.5;
        box.castShadow = true;
        house.add(box);

        const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 0.7, 4), roofMat);
        roof.position.y = bh + 0.35;
        roof.rotation.y = Math.PI / 4;
        house.add(roof);

        this.group.add(house);
      }
    }
  };

  /**
   * Kleine binnenvaartschepen die rustig over de bevaarbare midden- en benedenloop varen!
   */
  RhineLandscape.prototype._buildRiverBarges = function () {
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x263844, roughness: 0.7 });
    const cargoMat = new THREE.MeshStandardMaterial({ color: 0xb56b45, roughness: 0.8 });
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.7 });

    const configs = [
      { u: 0.44, dir: 1, speed: 0.011, offset: 0.8 },
      { u: 0.64, dir: -1, speed: 0.009, offset: -0.9 },
      { u: 0.82, dir: 1, speed: 0.010, offset: 1.0 }
    ];

    for (let i = 0; i < configs.length; i++) {
      const cfg = configs[i];
      const grp = new THREE.Group();

      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 0.78), hullMat);
      hull.position.y = 0.16;
      grp.add(hull);

      const cargo = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.32, 0.58), cargoMat);
      cargo.position.set(0.15, 0.46, 0);
      grp.add(cargo);

      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.58), cabinMat);
      cabin.position.set(-0.85, 0.58, 0);
      grp.add(cabin);

      this.group.add(grp);
      this.boats.push({
        mesh: grp,
        u: cfg.u,
        dir: cfg.dir,
        speed: cfg.speed,
        offset: cfg.offset
      });
    }
  };

  /**
   * Zachte witte wolken hoog boven de Zwitserse Alpen (symboliseren ook neerslag/voeding).
   */
  RhineLandscape.prototype._buildAlpineClouds = function () {
    const mat = new THREE.SpriteMaterial({
      map: this.textures.cloud,
      color: 0xffffff,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });

    const positions = [
      { x: -116, y: 74, z: -26, sc: 26 },
      { x: -94, y: 70, z: 22, sc: 22 },
      { x: -124, y: 78, z: 10, sc: 24 },
      { x: -72, y: 66, z: -38, sc: 20 }
    ];

    for (let i = 0; i < positions.length; i++) {
      const p = positions[i];
      const sp = new THREE.Sprite(mat.clone());
      sp.position.set(p.x, p.y, p.z);
      sp.scale.set(p.sc * 1.5, p.sc * 0.78, 1);
      this.group.add(sp);
      this.clouds.push({ sprite: sp, baseX: p.x, baseZ: p.z, phase: i * 1.7 });
    }
  };

  RhineLandscape.prototype.update = function (dt) {
    this.time += dt;

    // Draai Nederlandse windmolens rustig rond
    for (let i = 0; i < this.windmillBlades.length; i++) {
      this.windmillBlades[i].rotation.z -= dt * (1.2 + i * 0.15);
    }

    // Laat binnenvaartschepen varen tussen middenloop (x = -18) en delta (x = 96)
    for (let i = 0; i < this.boats.length; i++) {
      const b = this.boats[i];
      b.u += dt * b.speed * b.dir;
      if (b.u > 0.94) { b.u = 0.38; }
      if (b.u < 0.36) { b.u = 0.92; }

      const x = N.lerp(-110, 108, b.u);
      const z = this.terrain.getMainRiverZ(x) + b.offset;
      const y = this.terrain.getRiverWaterY(x) + 0.04;
      const slope = this.terrain.getMainRiverSlopeZ(x);
      const angle = Math.atan2(-slope, 1.0) + (b.dir < 0 ? Math.PI : 0);

      b.mesh.position.set(x, y, z);
      b.mesh.rotation.y = angle;
    }

    // Zachte wolkbeweging boven de Alpen
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.sprite.position.x = c.baseX + Math.sin(this.time * 0.12 + c.phase) * 5.0;
      c.sprite.position.z = c.baseZ + Math.cos(this.time * 0.09 + c.phase) * 3.5;
    }
  };

  global.RhineLandscape = RhineLandscape;
})(window);
