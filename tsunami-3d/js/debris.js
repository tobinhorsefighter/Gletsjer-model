/* ==========================================================================
   js/debris.js — Boten op open oceaan, Vissersvloot & Groot Vrachtschip in
   de haven, Zeecontainers, Auto's en Kolkend Wrakhout (Puinstroom / Backwash).
   Toont expliciet hoe puin vanaf zee en haven door de tsunami wordt opgepakt,
   het land in gesleurd (inclusief boten tussen huizen en op een dak!) en bij
   de terugstroom weer deels de oceaan op spoelt.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.TsunamiNoise;

  function TsunamiDebris(scene, terrain, ocean) {
    this.scene = scene;
    this.terrain = terrain;
    this.ocean = ocean;
    this.group = new THREE.Group();
    this.group.name = 'TsunamiDebris';
    this.scene.add(this.group);

    this.seawallHigh = false;

    this._buildOpenOceanBoats();
    this._buildHarborVessels();
    this._buildContainersAndCars();
    this._buildDebrisField();
  }

  /**
   * Bouwt een herkenbare Japanse vissersboot (witte romp, blauwe streep, stuurhut, mast).
   */
  TsunamiDebris.prototype._createFishingBoat = function (scale, stripeHex) {
    const g = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xefede6, roughness: 0.78 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: stripeHex || 0x1e5372, roughness: 0.72 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x7b898d, roughness: 0.84 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x24333d, roughness: 0.6 });

    // Romp + spitse boeg
    const hull = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.0, 1.8), hullMat);
    hull.position.y = 0.4;
    hull.castShadow = true;
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.8, 4), hullMat);
    bow.rotation.z = -Math.PI / 2;
    bow.rotation.x = Math.PI / 4;
    bow.scale.set(0.75, 1.0, 1.2);
    bow.position.set(2.9, 0.45, 0);

    // Gekleurde waterlijnstreep
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.32, 1.88), stripeMat);
    stripe.position.y = 0.25;

    // Stuurhut
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.25, 1.35), hullMat);
    cabin.position.set(-0.5, 1.45, 0);
    cabin.castShadow = true;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.45, 1.15), darkMat);
    win.position.set(0.35, 1.6, 0);

    // Mast
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 6), deckMat);
    mast.position.set(-0.2, 2.8, 0);

    g.add(hull, bow, stripe, cabin, win, mast);
    g.scale.setScalar(scale || 1.0);
    return g;
  };

  /**
   * Bouwt een groot vracht- / kustschip (~11 units) dat vanuit de haven door
   * de vloedgolf over de kade heen het kustdorp in wordt gesleurd!
   */
  TsunamiDebris.prototype._createCargoShip = function () {
    const g = new THREE.Group();
    const redHull = new THREE.MeshStandardMaterial({ color: 0x8f372a, roughness: 0.80 });
    const darkHull = new THREE.MeshStandardMaterial({ color: 0x26343e, roughness: 0.82 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1efe7, roughness: 0.75 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x5c686e, roughness: 0.85 });

    const lower = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.2, 3.2), redHull);
    lower.position.y = 0.45;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.1, 3.3), darkHull);
    upper.position.y = 1.5;
    upper.castShadow = true;

    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.65, 3.0, 4), darkHull);
    bow.rotation.z = -Math.PI / 2;
    bow.rotation.x = Math.PI / 4;
    bow.scale.set(0.75, 1, 1.25);
    bow.position.set(6.2, 1.2, 0);

    // Brug achterop
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, 2.8), whiteMat);
    bridge.position.set(-3.2, 3.4, 0);
    bridge.castShadow = true;
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 1.8, 10), redHull);
    funnel.position.set(-3.4, 5.5, 0);

    // Laadruim + 2 containers op dek
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.5, 2.4), deckMat);
    hatch.position.set(1.2, 2.25, 0);
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 1.1), new THREE.MeshStandardMaterial({ color: 0x2e5b75, roughness: 0.8 }));
    c1.position.set(0.8, 3.0, -0.55);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 1.1), new THREE.MeshStandardMaterial({ color: 0xb57b3b, roughness: 0.8 }));
    c2.position.set(1.6, 3.0, 0.62);

    g.add(lower, upper, bow, bridge, funnel, hatch, c1, c2);
    return g;
  };

  /**
   * 1. Twee vissersboten op diepe open oceaan: dobberen nauwelijks merkbaar
   * over de 800 km/u snelle maar 0,8 m lage tsunami heen!
   */
  TsunamiDebris.prototype._buildOpenOceanBoats = function () {
    this.openOceanBoats = [];
    const specs = [
      { x: -94, z: -18, rotY: 0.35, scale: 1.05, color: 0x1e5372 },
      { x: -42, z: 22,  rotY: -0.42, scale: 1.0,  color: 0x214037 }
    ];

    for (let i = 0; i < specs.length; i++) {
      const s = specs[i];
      const mesh = this._createFishingBoat(s.scale, s.color);
      this.group.add(mesh);
      this.openOceanBoats.push({ mesh: mesh, x: s.x, z: s.z, rotY: s.rotY });
    }
  };

  /**
   * 2. Havenboten & Groot Vrachtschip:
   * - Fase 4 (terugtrekkende zee): liggen scheef op drooggevallen havenbodem
   * - Fase 5 (overslag): worden door de watermuur over kade/dijk het dorp in gesleurd
   *   (1 boot strandt op het dak van het betonnen kustgebouw, vrachtschip midden in het dorp!)
   * - Fase 6 (terugstroom): 2 kleinere boten worden deels mee terug naar zee gezogen.
   */
  TsunamiDebris.prototype._buildHarborVessels = function () {
    this.harborVessels = [];

    // Groot vrachtschip: van havenkom (x=15, z=43) -> dwars het dorp in (x=43, z=41)
    const cargo = this._createCargoShip();
    this.group.add(cargo);
    this.harborVessels.push({
      mesh: cargo,
      isCargo: true,
      startX: 15.5, startZ: 43.0, startRotY: -0.25,
      inlandX: 43.5, inlandZ: 39.5, inlandRotY: 0.85,
      backwashX: 41.0, backwashZ: 40.5, // blijft gestrand midden in het kustdorp!
      strandedOnRoof: false,
      tiltOnDry: 0.34,
      finalRoll: 0.28,
      finalPitch: -0.08
    });

    // Vissersboot #1: wordt spectaculair bovenop het dak van het betonnen kustgebouw (50, 32) gespoeld!
    const roofBoat = this._createFishingBoat(1.15, 0x9e3a2b);
    this.group.add(roofBoat);
    this.harborVessels.push({
      mesh: roofBoat,
      startX: 20.5, startZ: 31.0, startRotY: 0.1,
      inlandX: 50.2, inlandZ: 32.0, inlandRotY: 0.62,
      backwashX: 50.2, backwashZ: 32.0,
      strandedOnRoof: true,
      roofY: 9.2,
      tiltOnDry: -0.44,
      finalRoll: 0.22,
      finalPitch: 0.14
    });

    // Overige 5 vissersboten in de haven en vlak voor de kust
    const boatRoutes = [
      // Gesleurd het dorp in en daar gestrand tussen huizen
      { sx: 21.5, sz: 22.0, sr: 0.2,  ix: 56.0, iz: 18.5, ir: -1.1, bx: 54.0, bz: 19.5, col: 0x1e5372, backwash: false },
      { sx: 18.0, sz: 37.5, sr: -0.3, ix: 63.0, iz: 46.0, ir: 1.4,  bx: 60.5, bz: 46.5, col: 0x214037, backwash: false },
      // Meegesleurd richting Fukushima-voorterrein
      { sx: 16.0, sz: -16.0, sr: 0.4, ix: 37.5, iz: -14.0, ir: 1.8, bx: 35.0, bz: -12.0, col: 0x2e5b75, backwash: false },
      // Deze 2 boten worden bij Fase 6 door de terugstroom (backwash) mee terug de zee op gezogen!
      { sx: 22.0, sz: 47.0, sr: -0.1, ix: 46.0, iz: 50.0, ir: 2.3,  bx: -6.0, bz: 45.0, col: 0xb07c38, backwash: true },
      { sx: 17.0, sz: 18.0, sr: 0.5,  ix: 42.0, iz: 14.0, ir: -2.1, bx: -14.0, bz: 22.0, col: 0x8f372a, backwash: true }
    ];

    for (let i = 0; i < boatRoutes.length; i++) {
      const r = boatRoutes[i];
      const boat = this._createFishingBoat(0.95 + (i % 2) * 0.15, r.col);
      this.group.add(boat);
      this.harborVessels.push({
        mesh: boat,
        startX: r.sx, startZ: r.sz, startRotY: r.sr,
        inlandX: r.ix, inlandZ: r.iz, inlandRotY: r.ir,
        backwashX: r.bx, backwashZ: r.bz,
        strandedOnRoof: false,
        driftsBack: r.backwash,
        tiltOnDry: (i % 2 === 0 ? 1 : -1) * 0.48,
        finalRoll: (i % 2 === 0 ? 1 : -1) * 0.42,
        finalPitch: 0.12
      });
    }
  };

  /**
   * 3. Zeecontainers op de havenkade & auto's op de kustweg die worden opgetild
   * en als verwoestend puin worden meegesleurd.
   */
  TsunamiDebris.prototype._buildContainersAndCars = function () {
    const rng = N.createRNG(774411);
    const contColors = [0x8e3a2d, 0x234f6e, 0x2a5241, 0xb2823c, 0x4f565c];
    this.containers = [];

    for (let i = 0; i < 14; i++) {
      const col = contColors[i % contColors.length];
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 1.45, 1.45),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.82, metalness: 0.12 })
      );
      mesh.castShadow = true;
      this.group.add(mesh);

      const row = i % 5;
      const stack = Math.floor(i / 5);
      const sx = 29.8 + (stack === 2 ? 4.0 : 0);
      const sz = 16.0 + row * 3.1;
      const sy = this.terrain.getElevationAt(sx, sz, 0) + 0.72 + (stack === 1 ? 1.46 : 0);

      const backwash = i % 3 === 0;
      this.containers.push({
        mesh: mesh,
        sx: sx, sy: sy, sz: sz,
        ix: sx + 14 + rng() * 32,
        iz: sz + (rng() - 0.4) * 26,
        bx: backwash ? -18 + rng() * 30 : sx + 12 + rng() * 28,
        bz: backwash ? sz + (rng() - 0.5) * 24 : sz + (rng() - 0.4) * 26,
        backwash: backwash,
        spinX: (rng() - 0.5) * 1.4,
        spinY: (rng() - 0.5) * 4.2,
        spinZ: (rng() - 0.5) * 1.2
      });
    }

    // Auto's langs de kustweg (worden meegesleurd!)
    this.cars = [];
    const carColors = [0xd8d5cc, 0x3b4852, 0x8a3a2f, 0x5c6860, 0x252c31];
    for (let i = 0; i < 16; i++) {
      const car = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: carColors[i % carColors.length], roughness: 0.65, metalness: 0.2 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.58, 0.95), mat);
      body.position.y = 0.35;
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.45, 0.85), mat);
      top.position.set(-0.1, 0.78, 0);
      car.add(body, top);
      this.group.add(car);

      const sx = 32.2 + (i % 2) * 1.2;
      const sz = -10 + i * 4.4;
      const sy = this.terrain.getElevationAt(sx, sz, 0);
      const backwash = i % 4 === 0;
      this.cars.push({
        mesh: car,
        sx: sx, sy: sy, sz: sz,
        ix: sx + 14 + rng() * 34,
        iz: sz + (rng() - 0.5) * 18,
        bx: backwash ? -8 + rng() * 26 : sx + 16 + rng() * 30,
        bz: backwash ? sz + (rng() - 0.5) * 18 : sz + (rng() - 0.5) * 18,
        backwash: backwash,
        rot: (rng() - 0.5) * 4.0
      });
    }
  };

  /**
   * 4. Drijvend puinveld (InstancedMesh: 180 houten balken, planken, wrakstukken)
   * dat bij overslag het water donker en kolkend maakt en bij backwash als een
   * groot puinveld de Stille Oceaan op drijft!
   */
  TsunamiDebris.prototype._buildDebrisField = function () {
    const count = 180;
    const rng = N.createRNG(311999);
    const geom = new THREE.BoxGeometry(1.8, 0.32, 0.68);
    const mat = new THREE.MeshStandardMaterial({ color: 0x6e5b47, roughness: 0.92 });

    const inst = new THREE.InstancedMesh(geom, mat, count);
    const col = new THREE.Color();
    this.debrisItems = [];

    for (let i = 0; i < count; i++) {
      const shade = 0.65 + rng() * 0.6;
      col.setRGB(0.36 * shade, 0.31 * shade, 0.25 * shade);
      inst.setColorAt(i, col);

      this.debrisItems.push({
        sx: N.lerp(20, 44, rng()),
        sz: N.lerp(-42, 58, rng()),
        ix: N.lerp(34, 84, rng()),
        iz: N.lerp(-46, 62, rng()),
        bx: N.lerp(-58, 38, rng()),
        bz: N.lerp(-54, 62, rng()),
        scaleX: 0.6 + rng() * 1.4,
        scaleZ: 0.5 + rng() * 1.2,
        phase: rng() * Math.PI * 2,
        speed: 0.7 + rng() * 0.8
      });
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;

    this.debrisInst = inst;
    this.debrisDummy = new THREE.Object3D();
    this.group.add(inst);
  };

  TsunamiDebris.prototype.setSeawallHigh = function (isHigh) {
    this.seawallHigh = !!isHigh;
  };

  TsunamiDebris.prototype.update = function (t, animTime) {
    // 1. Open-oceaan vissersboten: volgen rustig het wateroppervlak (bewijst lage hoogte op diep water!)
    for (let i = 0; i < this.openOceanBoats.length; i++) {
      const b = this.openOceanBoats[i];
      const w = this.ocean.sampleWave(b.x, b.z, t, animTime);
      const wFront = this.ocean.sampleWave(b.x + 2.5, b.z, t, animTime);
      const pitch = Math.atan2(wFront.y - w.y, 2.5);

      b.mesh.position.set(b.x, w.y - 0.1, b.z);
      b.mesh.rotation.set(
        Math.sin(animTime * 1.5 + i) * 0.05,
        b.rotY,
        pitch * 0.75
      );
    }

    // 2. Havenboten & Groot Vrachtschip
    const surgeIn = N.smoothstep(0.66, 0.81, t);
    const backwash = N.smoothstep(0.84, 0.99, t);
    const drawDown = N.smoothstep(0.49, 0.58, t) * (1 - N.smoothstep(0.62, 0.67, t));

    for (let i = 0; i < this.harborVessels.length; i++) {
      const v = this.harborVessels[i];
      let x = v.startX;
      let z = v.startZ;
      let rotY = v.startRotY;
      let roll = Math.sin(animTime * 1.8 + i) * 0.05;
      let pitch = 0;
      let y = 0;

      if (t < 0.66) {
        // Rustige haven -> daarna terugtrekkende zee: boten zakken op droge havenbodem en vallen scheef!
        const w = this.ocean.sampleWave(x, z, t, animTime);
        const groundY = this.terrain.getElevationAt(x, z, t);
        y = Math.max(w.y - 0.15, groundY + 0.2);
        const grounded = w.y <= groundY + 0.55;
        roll = grounded ? v.tiltOnDry * N.clamp(drawDown * 1.4, 0.25, 1) : roll;
      } else if (!this.seawallHigh) {
        // 2011 (5,7 m muur): boten worden opgetild en het kustdorp in gesleurd!
        x = N.lerp(v.startX, v.inlandX, surgeIn);
        z = N.lerp(v.startZ, v.inlandZ, surgeIn);
        rotY = N.lerp(v.startRotY, v.inlandRotY, surgeIn);

        if (backwash > 0.001) {
          x = N.lerp(x, v.backwashX, backwash);
          z = N.lerp(z, v.backwashZ, backwash);
          if (v.driftsBack) {
            rotY += backwash * 2.2;
          }
        }

        const w = this.ocean.sampleWave(x, z, t, animTime);
        const groundY = this.terrain.getElevationAt(x, z, t);

        if (v.strandedOnRoof) {
          // Boot #1 wordt hoog op de golf gedragen en landt bovenop het betonnen kustgebouw!
          const liftArc = Math.sin(surgeIn * Math.PI) * 3.8;
          const onRoof = N.smoothstep(0.75, 0.82, t);
          y = N.lerp(Math.max(w.y, groundY + 0.4) + liftArc, v.roofY, onRoof);
          roll = N.lerp(Math.sin(animTime * 4) * 0.35, v.finalRoll, onRoof);
          pitch = N.lerp(0.25, v.finalPitch, onRoof);
        } else {
          const riding = N.smoothstep(0.66, 0.72, t) * (1 - N.smoothstep(0.84, 0.92, t));
          y = Math.max(w.y - 0.15, groundY + 0.35);
          roll = v.driftsBack && backwash > 0.3
            ? Math.sin(animTime * 2.4 + i) * 0.22
            : N.lerp(Math.sin(animTime * 4.5 + i) * 0.35 * riding, v.finalRoll, N.smoothstep(0.78, 0.88, t));
          pitch = N.lerp(0.2 * riding, v.finalPitch, N.smoothstep(0.78, 0.88, t));
        }
      } else {
        // Na 2011 (15 m zeewering): boten worden tegen de hoge muur gekeerd en spoelen niet het dorp in!
        const pushWall = N.smoothstep(0.66, 0.76, t) * (1 - N.smoothstep(0.82, 0.96, t));
        x = Math.min(23.2, v.startX + pushWall * 4.5 - backwash * 6.0);
        z = v.startZ + Math.sin(animTime * 2 + i) * pushWall * 1.4;
        const w = this.ocean.sampleWave(x, z, t, animTime);
        const groundY = this.terrain.getElevationAt(x, z, t);
        y = Math.max(w.y - 0.1, groundY + 0.3);
        roll = Math.sin(animTime * 3.5 + i) * 0.32 * pushWall;
        rotY = v.startRotY + pushWall * 0.9;
      }

      v.mesh.position.set(x, y, z);
      v.mesh.rotation.set(roll, rotY, pitch);
    }

    // 3. Zeecontainers & Auto's
    const carry = !this.seawallHigh ? N.smoothstep(0.67, 0.82, t) : 0.0;
    const ret = !this.seawallHigh ? N.smoothstep(0.84, 0.99, t) : 0.0;

    for (let i = 0; i < this.containers.length; i++) {
      const c = this.containers[i];
      let x = N.lerp(c.sx, c.ix, carry);
      let z = N.lerp(c.sz, c.iz, carry);
      if (ret > 0) {
        x = N.lerp(x, c.bx, ret);
        z = N.lerp(z, c.bz, ret);
      }
      const w = this.ocean.sampleWave(x, z, t, animTime);
      const gy = this.terrain.getElevationAt(x, z, t);
      const y = carry < 0.02 ? c.sy : Math.max(w.y - 0.25, gy + 0.72);
      c.mesh.position.set(x, y, z);
      c.mesh.rotation.set(c.spinX * carry, c.spinY * carry + ret * 1.2, c.spinZ * carry);
    }

    for (let i = 0; i < this.cars.length; i++) {
      const c = this.cars[i];
      let x = N.lerp(c.sx, c.ix, carry);
      let z = N.lerp(c.sz, c.iz, carry);
      if (ret > 0) {
        x = N.lerp(x, c.bx, ret);
        z = N.lerp(z, c.bz, ret);
      }
      const w = this.ocean.sampleWave(x, z, t, animTime);
      const gy = this.terrain.getElevationAt(x, z, t);
      const y = carry < 0.02 ? c.sy : Math.max(w.y - 0.15, gy + 0.2);
      c.mesh.position.set(x, y, z);
      c.mesh.rotation.set(carry * 0.35, c.rot * carry, carry * 0.25);
    }

    // 4. Drijvend puinveld (InstancedMesh): verschijnt bij overslag en vormt groot terugstroom-puinveld op zee!
    const debrisVis = !this.seawallHigh ? N.smoothstep(0.65, 0.71, t) : N.smoothstep(0.66, 0.74, t) * 0.25;
    this.debrisInst.visible = debrisVis > 0.02;

    if (this.debrisInst.visible) {
      const dummy = this.debrisDummy;
      const inP = N.smoothstep(0.67, 0.83, t);
      const outP = N.smoothstep(0.84, 1.0, t);

      for (let i = 0; i < this.debrisItems.length; i++) {
        const d = this.debrisItems[i];
        let x, z;
        if (this.seawallHigh) {
          // Alleen beperkt havenpuin voor de muur
          x = Math.min(24.0, d.sx - 10 - outP * 14);
          z = d.sz;
        } else {
          x = N.lerp(d.sx, d.ix, inP);
          z = N.lerp(d.sz, d.iz, inP);
          if (outP > 0) {
            x = N.lerp(x, d.bx, outP);
            z = N.lerp(z, d.bz, outP);
          }
        }
        const w = this.ocean.sampleWave(x, z, t, animTime);
        const gy = this.terrain.getElevationAt(x, z, t);
        const y = Math.max(w.y + 0.05, gy + 0.18);

        dummy.position.set(x, y, z);
        dummy.rotation.set(
          Math.sin(animTime * d.speed + d.phase) * 0.25,
          d.phase + (inP + outP) * 3.5,
          Math.cos(animTime * d.speed + d.phase) * 0.22
        );
        dummy.scale.set(d.scaleX * debrisVis, 1.0 * debrisVis, d.scaleZ * debrisVis);
        dummy.updateMatrix();
        this.debrisInst.setMatrixAt(i, dummy.matrix);
      }
      this.debrisInst.instanceMatrix.needsUpdate = true;
    }
  };

  global.TsunamiDebris = TsunamiDebris;
})(window);
