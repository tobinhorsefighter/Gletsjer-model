/* ==========================================================================
   js/fukushima.js — Kerncentrale Fukushima Daiichi (Units 1–4), schakelbare
   zeewering (5,7 m 2011 vs. 15 m na 2011), noodgeneratoren, reactor-cutaway,
   waterstofexplosies, radioactieve pluim & 20 km evacuatie-indicator.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.TsunamiNoise;

  function FukushimaComplex(scene, terrain, textures) {
    this.scene = scene;
    this.terrain = terrain;
    this.textures = textures;
    this.group = new THREE.Group();
    this.group.name = 'FukushimaComplex';
    this.scene.add(this.group);

    this.seawallHigh = false;
    this.cutawayMode = false;

    this._buildSeawall();
    this._buildPlantBuildings();
    this._buildPowerLines();
    this._buildElevatedBackupGenerators();
    this._buildPlumesAndAlert();
  }

  /**
   * Schakelbare betonnen zeewering langs de kustlijn (x = 27).
   * - 2011: 5,7 m hoog (y = 4.6) -> ruim overspoeld door 14–15 m tsunami.
   * - Na 2011: 15 m hoog (y = 10.6) -> beschermt kerncentrale en kustdorp.
   */
  FukushimaComplex.prototype._buildSeawall = function () {
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xa6a39a,
      roughness: 0.90,
      metalness: 0.04
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x85827a,
      roughness: 0.85,
      metalness: 0.05
    });

    this.seawallGroup = new THREE.Group();
    this.group.add(this.seawallGroup);

    // Noordelijke hoofdmuur voor Fukushima Daiichi (z = -64 .. +14)
    this.wallSegments = [];
    const buildSegment = (zStart, zEnd) => {
      const len = zEnd - zStart;
      const zMid = (zStart + zEnd) * 0.5;
      const segGroup = new THREE.Group();

      // Vaste basis (5,7 m hoogte, top op y = 4.6)
      const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 7.6, len), wallMat);
      base.position.set(27.0, 0.8, zMid);
      base.castShadow = true;
      base.receiveShadow = true;
      segGroup.add(base);

      // Verhogingsblok voor na-2011 (15 m zeewering, schuift omhoog tot y = 10.6)
      const ext = new THREE.Mesh(new THREE.BoxGeometry(2.6, 6.2, len), capMat);
      ext.position.set(27.0, 7.5, zMid);
      ext.castShadow = true;
      ext.receiveShadow = true;
      ext.visible = false;
      segGroup.add(ext);

      this.seawallGroup.add(segGroup);
      this.wallSegments.push({ ext: ext, baseY: 7.5 });
    };

    // Muur voor Fukushima & noorddorp (-66 tot +16) en zuidkust (+44 tot +68)
    // Tussen z = +16 en +44 ligt de haveningang (bij 15 m modus komt er een hoge vloedkering!)
    buildSegment(-66, 16);
    buildSegment(44, 68);

    // Extra vloedkering / schuifwand bij de haveningang in 15 m modus
    const harborGate = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 8.6, 26),
      new THREE.MeshStandardMaterial({ color: 0x6f7b82, roughness: 0.72, metalness: 0.18 })
    );
    harborGate.position.set(27.0, 5.4, 30);
    harborGate.castShadow = true;
    harborGate.visible = false;
    this.harborFloodGate = harborGate;
    this.seawallGroup.add(harborGate);

    // Tetrapod / betonnen golfbrekerblokken aan de zeezijde van de muur
    const blockGeom = new THREE.DodecahedronGeometry(1.35, 0);
    const blockMat = new THREE.MeshStandardMaterial({ color: 0x8f8c83, roughness: 0.94 });
    const count = 48;
    const blocks = new THREE.InstancedMesh(blockGeom, blockMat, count);
    const dummy = new THREE.Object3D();
    const rng = N.createRNG(4411);
    let idx = 0;
    for (let i = 0; i < count; i++) {
      let z = N.lerp(-63, 65, i / (count - 1));
      if (z > 15 && z < 45) z = -60 + rng() * 68;
      dummy.position.set(24.6 + (rng() - 0.5) * 1.4, 0.2 + rng() * 0.9, z);
      dummy.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
      dummy.scale.setScalar(0.85 + rng() * 0.4);
      dummy.updateMatrix();
      blocks.setMatrixAt(idx++, dummy.matrix);
    }
    blocks.receiveShadow = true;
    this.seawallGroup.add(blocks);
  };

  /**
   * Bouwt de 4 reactorgebouwen (Units 1–4), turbinehallen, zichtbare noodgeneratoren,
   * inwendige reactorkernen (cutaway) en de rood-witte ventilatieschoorsteen.
   */
  FukushimaComplex.prototype._buildPlantBuildings = function () {
    const baseY = 3.5;
    this.plantRoot = new THREE.Group();
    this.group.add(this.plantRoot);

    // Verhoogd betonnen plateau voor het centrale-terrein
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(42, 1.4, 54),
      new THREE.MeshStandardMaterial({ color: 0x99978f, roughness: 0.92 })
    );
    pad.position.set(50, baseY - 0.6, -28);
    pad.receiveShadow = true;
    this.plantRoot.add(pad);

    const turbineMat = new THREE.MeshStandardMaterial({ color: 0xc2c5c6, roughness: 0.82, metalness: 0.06 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x676f75, roughness: 0.86 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x3b4349, roughness: 0.65, metalness: 0.35 });

    this.reactors = [];
    const unitZs = [-46, -34, -22, -10];

    for (let i = 0; i < 4; i++) {
      const z = unitZs[i];
      const uGroup = new THREE.Group();
      uGroup.position.set(54, baseY, z);

      // Reactorgebouw (herkenbare Fukushima blauw-grijze gevel)
      const facadeMat = new THREE.MeshStandardMaterial({
        map: this.textures.reactorFacade,
        roughness: 0.78,
        metalness: 0.08,
        transparent: true,
        opacity: 1.0
      });
      const shell = new THREE.Mesh(new THREE.BoxGeometry(9.6, 11.2, 8.8), facadeMat);
      shell.position.y = 5.6;
      shell.castShadow = true;
      shell.receiveShadow = true;
      uGroup.add(shell);

      // Bovenste dakplaat (wordt bij Unit 1 en 3 weggeblazen door waterstofexplosie!)
      const roof = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.4, 9.0), roofMat.clone());
      roof.position.y = 11.4;
      roof.castShadow = true;
      uGroup.add(roof);

      // Stalen dakspanten (zichtbaar na waterstofexplosie op Unit 1 en Unit 3!)
      const frameGroup = new THREE.Group();
      frameGroup.position.y = 10.6;
      for (let b = -3.6; b <= 3.6; b += 2.4) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.35, 0.35), steelMat);
        beam.position.set(0, 0.4, b);
        frameGroup.add(beam);
      }
      for (let p = -3.8; p <= 3.8; p += 3.8) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.2, 0.4), steelMat);
        col.position.set(p, -0.3, -3.8);
        frameGroup.add(col);
        const col2 = col.clone();
        col2.position.z = 3.8;
        frameGroup.add(col2);
      }
      frameGroup.visible = false;
      uGroup.add(frameGroup);

      // Inwendig reactorvat & splijtstofkern (vat wordt in cutaway half-transparant zodat kern helder gloeit)
      const vesselMat = new THREE.MeshStandardMaterial({
        color: 0x4b5359,
        roughness: 0.55,
        metalness: 0.35,
        transparent: true,
        opacity: 1.0
      });
      const vessel = new THREE.Mesh(
        new THREE.CylinderGeometry(2.1, 2.1, 6.2, 14),
        vesselMat
      );
      vessel.position.y = 4.2;
      uGroup.add(vessel);

      const coreMat = new THREE.MeshStandardMaterial({
        color: 0x3b7b59,
        emissive: 0x1a4f33,
        emissiveIntensity: 0.45,
        roughness: 0.35
      });
      const core = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 4.1, 14), coreMat);
      core.position.y = 3.7;
      uGroup.add(core);

      // Laaggelegen turbinehal aan de zeezijde (x = -12 t.o.v. reactor -> wereld x = 42)
      const turbMat = turbineMat.clone();
      turbMat.transparent = true;
      const turbine = new THREE.Mesh(new THREE.BoxGeometry(11.0, 5.2, 8.6), turbMat);
      turbine.position.set(-11.2, 2.6, 0);
      turbine.castShadow = true;
      turbine.receiveShadow = true;
      uGroup.add(turbine);

      // Diesel-noodgenerator in de kelder/onderbouw van de turbinehal (opvallend geel/donker blok)
      const genMat = new THREE.MeshStandardMaterial({
        color: 0xc99c38,
        emissive: 0x225c3c,
        emissiveIntensity: 0.15,
        roughness: 0.5
      });
      const generator = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 3.2), genMat);
      generator.position.set(-11.5, 1.2, 0);
      uGroup.add(generator);

      // Statuslampje bovenop elk reactorgebouw (groen -> amber -> rood)
      const statusMat = new THREE.MeshBasicMaterial({ color: 0x2f8a5b });
      const statusBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 10), statusMat);
      statusBeacon.position.set(0, 12.9, 0);
      uGroup.add(statusBeacon);

      this.plantRoot.add(uGroup);
      this.reactors.push({
        index: i + 1,
        group: uGroup,
        facadeMat: facadeMat,
        turbMat: turbMat,
        vesselMat: vesselMat,
        roof: roof,
        frameGroup: frameGroup,
        coreMat: coreMat,
        genMat: genMat,
        statusMat: statusMat,
        statusBeacon: statusBeacon
      });
    }

    // Iconische hoge rood-witte ventilatieschoorstenen (tussen Unit 1–2 en 3–4)
    const buildChimney = (zPos) => {
      const ch = new THREE.Group();
      const segH = 4.2;
      for (let s = 0; s < 6; s++) {
        const mat = new THREE.MeshStandardMaterial({
          color: s % 2 === 0 ? 0xe8e5dc : 0xb54434,
          roughness: 0.8
        });
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.85 - s * 0.06, 0.92 - s * 0.06, segH, 12),
          mat
        );
        cyl.position.y = segH * 0.5 + s * segH;
        cyl.castShadow = true;
        ch.add(cyl);
      }
      ch.position.set(62.5, baseY, zPos);
      this.plantRoot.add(ch);
    };
    buildChimney(-40);
    buildChimney(-16);

    // Koelwater-inlaatpijpen vanaf de zeezijde
    const pipeMat = new THREE.MeshStandardMaterial({ color: 0x5c666d, roughness: 0.72, metalness: 0.2 });
    for (let i = 0; i < 4; i++) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 12, 8), pipeMat);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(33, baseY + 0.6, unitZs[i]);
      this.plantRoot.add(pipe);
    }
  };

  /**
   * Hoogspanningsmasten achter de centrale: een mast knakt om tijdens de M 9,1 zeebeving,
   * waardoor de externe stroomvoorziening uitvalt en de diesel-noodgeneratoren moeten starten.
   */
  FukushimaComplex.prototype._buildPowerLines = function () {
    this.pylons = [];
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x4b5359, roughness: 0.7, metalness: 0.3 });

    const createPylon = (x, z) => {
      const g = new THREE.Group();
      const y = this.terrain.getElevationAt(x, z, 0);
      g.position.set(x, y, z);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.25, 13.5, 4), steelMat);
      trunk.position.y = 6.75;
      trunk.castShadow = true;
      g.add(trunk);

      const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.35, 6.2), steelMat);
      arm1.position.y = 10.6;
      const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.35, 4.6), steelMat);
      arm2.position.y = 12.6;
      g.add(arm1, arm2);

      this.group.add(g);
      return g;
    };

    this.pylonNear = createPylon(73, -28);
    this.pylonHill = createPylon(94, -30);
  };

  /**
   * Na-2011 veiligheidsles bij Fukushima & Japanse kerncentrales:
   * Hooggelegen diesel-noodgeneratoren en mobiele koelpompen op een veilig
   * betonnen terras op de heuvel (+25 m boven zeeniveau), ver buiten bereik van tsunami's!
   */
  FukushimaComplex.prototype._buildElevatedBackupGenerators = function () {
    const gx = 90;
    const gz = -22;
    const gy = this.terrain.getElevationAt(gx, gz, 0);

    const g = new THREE.Group();
    g.visible = false;

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 2.0, 14.0),
      new THREE.MeshStandardMaterial({ color: 0xb0ada4, roughness: 0.9 })
    );
    pad.position.set(gx, gy + 0.6, gz);
    pad.castShadow = true;
    pad.receiveShadow = true;
    g.add(pad);

    const genMat = new THREE.MeshStandardMaterial({
      color: 0x2d7a55,
      emissive: 0x164a30,
      emissiveIntensity: 0.35,
      roughness: 0.55
    });
    for (let i = 0; i < 2; i++) {
      const unit = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.8, 3.6), genMat);
      unit.position.set(gx, gy + 2.9, gz - 2.8 + i * 5.6);
      unit.castShadow = true;
      g.add(unit);
    }

    // Duidelijke noodstroom-kabelleiding van de hoge heuvel omlaag naar de reactoren
    const pts = [
      new THREE.Vector3(gx - 5.5, gy + 2.2, gz),
      new THREE.Vector3(74, 8.2, -24),
      new THREE.Vector3(59, 6.2, -26)
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 20, 0.32, 6, false),
      new THREE.MeshStandardMaterial({ color: 0x2d7a55, emissive: 0x1a5438, emissiveIntensity: 0.35 })
    );
    g.add(cable);

    this.elevatedGenGroup = g;
    this.group.add(g);
  };

  /**
   * Explosie-stoompluim (Reactor 1 & 3), subtiele radioactieve windpluim en
   * gestippelde 20 km evacuatie-indicator rond Fukushima Daiichi.
   */
  FukushimaComplex.prototype._buildPlumesAndAlert = function () {
    // 1. Rook-/stoompluim uit Reactor 1 & 3 na waterstofexplosies
    const count = 96;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);
    const rng = N.createRNG(311001);
    for (let i = 0; i < count; i++) {
      seeds[i * 3] = rng();
      seeds[i * 3 + 1] = rng();
      seeds[i * 3 + 2] = rng();
    }
    const pGeom = new THREE.BufferGeometry();
    pGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    this.smokeMat = new THREE.PointsMaterial({
      map: this.textures.softParticle,
      color: 0xd8d6cf,
      size: 9.5,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    this.smokeSeeds = seeds;
    this.smokeGeom = pGeom;
    this.smokePoints = new THREE.Points(pGeom, this.smokeMat);
    this.smokePoints.renderOrder = 7;
    this.group.add(this.smokePoints);

    // 2. Radioactieve windpluim (subtiele geel-oker-grijze waas landinwaarts)
    const radCount = 64;
    const radPos = new Float32Array(radCount * 3);
    const radSeeds = new Float32Array(radCount * 3);
    for (let i = 0; i < radCount; i++) {
      radSeeds[i * 3] = rng();
      radSeeds[i * 3 + 1] = rng();
      radSeeds[i * 3 + 2] = rng();
    }
    const rGeom = new THREE.BufferGeometry();
    rGeom.setAttribute('position', new THREE.BufferAttribute(radPos, 3));
    this.radMat = new THREE.PointsMaterial({
      map: this.textures.softParticle,
      color: 0xd9a84e,
      size: 14.0,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    this.radSeeds = radSeeds;
    this.radGeom = rGeom;
    this.radPoints = new THREE.Points(rGeom, this.radMat);
    this.radPoints.renderOrder = 7;
    this.group.add(this.radPoints);

    // 3. Evacuatiezone-boog op de grond (subtiele museum-indicator rond Fukushima)
    const evacGeom = new THREE.RingGeometry(29.5, 31.0, 48, 1, -Math.PI * 0.45, Math.PI * 0.9);
    evacGeom.rotateX(-Math.PI / 2);
    this.evacMat = new THREE.MeshBasicMaterial({
      color: 0xc95238,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    this.evacRing = new THREE.Mesh(evacGeom, this.evacMat);
    this.evacRing.position.set(52, 4.3, -28);
    this.group.add(this.evacRing);
  };

  FukushimaComplex.prototype.setSeawallHigh = function (isHigh) {
    this.seawallHigh = !!isHigh;
    for (let i = 0; i < this.wallSegments.length; i++) {
      this.wallSegments[i].ext.visible = this.seawallHigh;
    }
    this.harborFloodGate.visible = this.seawallHigh;
    if (this.elevatedGenGroup) {
      this.elevatedGenGroup.visible = this.seawallHigh;
    }
  };

  FukushimaComplex.prototype.setCutawayMode = function (enabled) {
    this.cutawayMode = !!enabled;
  };

  FukushimaComplex.prototype.update = function (t, animTime) {
    // 1. Seismisch schudden tijdens de M 9,1 zeebeving (t = 0.16..0.30)
    const quakeShake = N.gaussian(t, 0.22, 0.045);
    if (quakeShake > 0.03) {
      this.plantRoot.position.x = Math.sin(animTime * 48) * quakeShake * 0.55;
      this.plantRoot.position.z = Math.cos(animTime * 41) * quakeShake * 0.45;
    } else {
      this.plantRoot.position.set(0, 0, 0);
    }

    // 2. Hoogspanningsmast knakt om bij de zeebeving (t > 0.20)
    const pylonFall = N.smoothstep(0.19, 0.27, t);
    this.pylonNear.rotation.z = -pylonFall * 0.88;
    this.pylonNear.rotation.x = pylonFall * 0.24;

    // 3. Reactorstatus, noodgeneratoren & meltdown-sequentie
    const flooded = !this.seawallHigh && t >= 0.70;
    const meltdown = !this.seawallHigh && t >= 0.85;
    const exploded1 = !this.seawallHigh && t >= 0.88;
    const exploded3 = !this.seawallHigh && t >= 0.92;
    const pulse = 0.5 + 0.5 * Math.sin(animTime * 6.5);

    for (let i = 0; i < this.reactors.length; i++) {
      const r = this.reactors[i];
      const isDamagedUnit = (r.index === 1 && exploded1) || (r.index === 3 && exploded3);

      // Cutaway maakt gevels & vat half-transparant zodat reactorkern & noodgeneratoren helder zichtbaar zijn!
      const wallOpacity = this.cutawayMode ? 0.28 : 1.0;
      r.facadeMat.opacity = wallOpacity;
      r.facadeMat.depthWrite = !this.cutawayMode;
      r.turbMat.opacity = this.cutawayMode ? 0.26 : 1.0;
      r.turbMat.depthWrite = !this.cutawayMode;
      r.vesselMat.opacity = this.cutawayMode ? 0.30 : 1.0;
      r.vesselMat.depthWrite = !this.cutawayMode;

      // Dak weggeblazen bij waterstofexplosie (Units 1 en 3)
      r.roof.visible = !isDamagedUnit;
      r.frameGroup.visible = isDamagedUnit;

      if (t < 0.17) {
        // Normaal bedrijf
        r.coreMat.color.setHex(0x3a7d5c);
        r.coreMat.emissive.setHex(0x1b4d34);
        r.coreMat.emissiveIntensity = 0.3;
        r.genMat.color.setHex(0x88928e);
        r.genMat.emissive.setHex(0x111111);
        r.statusMat.color.setHex(0x2d8a59);
      } else if (!flooded) {
        // SCRAM noodstop + Diesel-noodgeneratoren actief (amber/groen)
        r.coreMat.color.setHex(0xc98b34);
        r.coreMat.emissive.setHex(0x7a4a12);
        r.coreMat.emissiveIntensity = 0.45;
        r.genMat.color.setHex(0xd9a838);
        r.genMat.emissive.setHex(0x8f6614);
        r.genMat.emissiveIntensity = 0.4 + pulse * 0.25;
        r.statusMat.color.setHex(this.seawallHigh && t > 0.72 ? 0x2d8a59 : 0xd99b26);
      } else if (!meltdown) {
        // BLACKOUT: Noodgeneratoren onder water!
        r.coreMat.color.setHex(0xd95826);
        r.coreMat.emissive.setHex(0x9e2b14);
        r.coreMat.emissiveIntensity = 0.7 + pulse * 0.4;
        r.genMat.color.setHex(0x252d30);
        r.genMat.emissive.setHex(0x5c1111);
        r.genMat.emissiveIntensity = 0.25;
        r.statusMat.color.setHex(pulse > 0.5 ? 0xd93829 : 0x551611);
      } else {
        // KERNSMELTING (Units 1–3)
        const isCoreMelted = r.index <= 3;
        r.coreMat.color.setHex(isCoreMelted ? 0xff451a : 0xc97b2c);
        r.coreMat.emissive.setHex(isCoreMelted ? 0xd9250a : 0x6b3a10);
        r.coreMat.emissiveIntensity = isCoreMelted ? 1.15 + pulse * 0.55 : 0.4;
        r.genMat.color.setHex(0x202629);
        r.genMat.emissive.setHex(0x3a0c0c);
        r.statusMat.color.setHex(pulse > 0.45 ? 0xff3322 : 0x66140d);
      }
    }

    // 4. Waterstofexplosie-rookpluim & radioactieve windpluim
    const smokeVis = !this.seawallHigh ? N.smoothstep(0.86, 0.91, t) : 0.0;
    this.smokePoints.visible = smokeVis > 0.02;
    this.smokeMat.opacity = smokeVis * 0.62;

    if (this.smokePoints.visible) {
      const sPos = this.smokeGeom.attributes.position;
      const seeds = this.smokeSeeds;
      for (let i = 0; i < seeds.length / 3; i++) {
        const s0 = seeds[i * 3];
        const s1 = seeds[i * 3 + 1];
        const s2 = seeds[i * 3 + 2];
        const life = (animTime * (0.22 + s2 * 0.14) + s0) % 1.0;
        // Helft uit Reactor 1 (z = -46), helft uit Reactor 3 (z = -22)
        const srcZ = i % 2 === 0 ? -46 : -22;
        const spread = life * 9.5;
        const px = 54 + life * 22.0 + Math.sin(life * 5 + s1 * 6) * spread * 0.35;
        const py = 14.5 + life * 26.0;
        const pz = srcZ + (s1 - 0.5) * spread + life * 6.0;
        sPos.setXYZ(i, px, py, pz);
      }
      sPos.needsUpdate = true;
    }

    const radVis = !this.seawallHigh ? N.smoothstep(0.89, 0.96, t) : 0.0;
    this.radPoints.visible = radVis > 0.02;
    this.radMat.opacity = radVis * 0.34;
    this.evacRing.visible = radVis > 0.02;
    this.evacMat.opacity = radVis * (0.35 + pulse * 0.22);

    if (this.radPoints.visible) {
      const rPos = this.radGeom.attributes.position;
      const seeds = this.radSeeds;
      for (let i = 0; i < seeds.length / 3; i++) {
        const s0 = seeds[i * 3];
        const s1 = seeds[i * 3 + 1];
        const s2 = seeds[i * 3 + 2];
        const life = (animTime * (0.12 + s2 * 0.08) + s0) % 1.0;
        const px = 56 + life * 72.0;
        const py = 18.0 + life * 18.0 + Math.sin(life * 4 + s1 * 5) * 2.5;
        const pz = -32 + (s1 - 0.5) * (10 + life * 34) + life * 12;
        rPos.setXYZ(i, px, py, pz);
      }
      rPos.needsUpdate = true;
    }
  };

  global.FukushimaComplex = FukushimaComplex;
})(window);
