/* ==========================================================================
   js/coastalHouse.js — Realistische 3D-kustwoning aan de rand van de klif
   Functie: maakt de schaal en de gevolgen van klifinstorting direct zichtbaar.
   - Fase 1–2: staat stevig op het begroeide klifplateau nabij de rand.
   - Fase 3:   de brandingsnis holt de ondergrond uit en achter het huis opent
               een spanningsscheur; het huis begint licht zeewaarts te hellen.
   - Fase 4:   stort mee met het afbrekende klifblok naar beneden, breekt bij
               impact in dak- en muurdelen en belandt tussen het puin.
   - Fase 5–6: de brokstukken worden door de golfslag afgevoerd totdat het huis
               en de grond waarop het stond volledig verdwenen zijn.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.CoastNoise;

  // Coördinaten van de kustwoning op de centrale instortingssectie
  const HOUSE_Z = -1.2;
  const HOUSE_OFFSET_FROM_INIT_X = 3.25;
  const TRIGGER_PROGRESS = 3.16; // Synchroniseert met centrale instorting (3.12..3.42)

  function CoastalHouse(scene, terrain, ocean, textures) {
    this.scene = scene;
    this.terrain = terrain;
    this.ocean = ocean;
    this.textures = textures;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.baseX = this.terrain.getInitialCoastX(HOUSE_Z) + HOUSE_OFFSET_FROM_INIT_X;
    this.baseZ = HOUSE_Z;
    this.baseY = this.terrain.getLandElevation(this.baseX, this.baseZ);

    this.lastProgress = 0;
    this.fallAge = -1;
    this.fallDuration = 1.38;
    this.impactTriggered = false;

    this._buildMaterials();
    this._buildHouseAssembly();
    this._buildHouseDebris();
    this._buildDustPuff();
  }

  CoastalHouse.prototype._buildMaterials = function () {
    // Gedempte, natuurgetrouwe kustmaterialen (geen felle speelgoedkleuren)
    this.wallMat = new THREE.MeshStandardMaterial({
      color: 0xe6dfd2, // verweerd witgepleisterd kalksteen/stucwerk
      roughness: 0.9,
      metalness: 0.02
    });

    this.stoneMat = new THREE.MeshStandardMaterial({
      map: this.textures.rockMap,
      color: 0x8f877b, // natuurstenen fundering
      roughness: 0.92,
      metalness: 0.02
    });

    this.roofMat = new THREE.MeshStandardMaterial({
      color: 0x6f4b3e, // gedempt verweerd dakpannen-terracotta/bruinrood
      roughness: 0.84,
      metalness: 0.04
    });

    this.trimMat = new THREE.MeshStandardMaterial({
      color: 0x3b4448, // donker leigrijs houtwerk/kozijnen
      roughness: 0.78
    });

    this.glassMat = new THREE.MeshStandardMaterial({
      color: 0x2c424f,
      roughness: 0.25,
      metalness: 0.25
    });

    this.chimneyMat = new THREE.MeshStandardMaterial({
      color: 0x7b5648,
      roughness: 0.9
    });
  };

  /**
   * Bouwt de kustwoning in losse subgroepen (fundering, romp, zadeldak, schoorsteen)
   * zodat ze tijdens Fase 1–3 één geheel vormen en bij impact in Fase 4 zichtbaar
   * kunnen breken en kantelen.
   */
  CoastalHouse.prototype._buildHouseAssembly = function () {
    // 1. Hoofdgruppe die als geheel meebeweegt tijdens het kantelen en vallen
    this.houseRoot = new THREE.Group();
    this.group.add(this.houseRoot);

    // Natuurstenen fundering (steekt diep in het hellende terrein zodat niets zweeft)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.35, 3.25), this.stoneMat);
    plinth.position.set(0, -0.45, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    this.houseRoot.add(plinth);
    this.plinthMesh = plinth;

    // 2. Romp van het huis (muren, ramen, deur)
    this.bodyGroup = new THREE.Group();
    this.houseRoot.add(this.bodyGroup);

    const bodyW = 2.25;
    const bodyH = 1.65;
    const bodyL = 3.05;

    const walls = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, bodyL), this.wallMat);
    walls.position.set(0, 0.22 + bodyH * 0.5, 0);
    walls.castShadow = true;
    walls.receiveShadow = true;
    this.bodyGroup.add(walls);

    // Geveltoppen (driehoeken onder het zadeldak op +Z en -Z)
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-bodyW * 0.5, 0);
    gableShape.lineTo(bodyW * 0.5, 0);
    gableShape.lineTo(0, 0.96);
    gableShape.closePath();

    const gableGeom = new THREE.ExtrudeGeometry(gableShape, {
      depth: bodyL,
      bevelEnabled: false
    });
    gableGeom.translate(0, 0, -bodyL * 0.5);
    const gables = new THREE.Mesh(gableGeom, this.wallMat);
    gables.position.set(0, 0.22 + bodyH, 0);
    gables.castShadow = true;
    gables.receiveShadow = true;
    this.bodyGroup.add(gables);

    // Ramen aan de zeezijde (-X) en kopse kanten
    const winFrameGeom = new THREE.BoxGeometry(0.08, 0.58, 0.52);
    const winGlassGeom = new THREE.BoxGeometry(0.10, 0.46, 0.40);

    const addSeaWindow = (zOff, yOff) => {
      const f = new THREE.Mesh(winFrameGeom, this.trimMat);
      f.position.set(-bodyW * 0.5 - 0.01, yOff, zOff);
      this.bodyGroup.add(f);
      const g = new THREE.Mesh(winGlassGeom, this.glassMat);
      g.position.set(-bodyW * 0.5 - 0.02, yOff, zOff);
      this.bodyGroup.add(g);
    };
    addSeaWindow(-0.78, 1.12);
    addSeaWindow(0.78, 1.12);

    // Ramen aan de landzijde (+X)
    const addLandWindow = (zOff, yOff) => {
      const f = new THREE.Mesh(winFrameGeom, this.trimMat);
      f.position.set(bodyW * 0.5 + 0.01, yOff, zOff);
      this.bodyGroup.add(f);
      const g = new THREE.Mesh(winGlassGeom, this.glassMat);
      g.position.set(bodyW * 0.5 + 0.02, yOff, zOff);
      this.bodyGroup.add(g);
    };
    addLandWindow(-0.78, 1.12);

    // Voordeur aan landzijde (+X) en klein raampje in de zuidgevel (+Z)
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.05, 0.58), this.trimMat);
    door.position.set(bodyW * 0.5 + 0.01, 0.74, 0.55);
    this.bodyGroup.add(door);

    const endWin = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.09), this.glassMat);
    endWin.position.set(0, 1.15, bodyL * 0.5 + 0.01);
    this.bodyGroup.add(endWin);

    // 3. Zadeldak (losse groep zodat het dak bij impact kan verschuiven/breken)
    this.roofGroup = new THREE.Group();
    this.roofGroup.position.set(0, 0.22 + bodyH + 0.48, 0);
    this.houseRoot.add(this.roofGroup);

    const slopeLen = Math.hypot(bodyW * 0.5 + 0.24, 1.04);
    const roofAngle = Math.atan2(1.02, bodyW * 0.5 + 0.16);
    const roofPlateGeom = new THREE.BoxGeometry(slopeLen, 0.14, bodyL + 0.34);

    const leftRoof = new THREE.Mesh(roofPlateGeom, this.roofMat);
    leftRoof.position.set(-bodyW * 0.28, 0.02, 0);
    leftRoof.rotation.z = roofAngle;
    leftRoof.castShadow = true;
    leftRoof.receiveShadow = true;
    this.roofGroup.add(leftRoof);

    const rightRoof = new THREE.Mesh(roofPlateGeom, this.roofMat);
    rightRoof.position.set(bodyW * 0.28, 0.02, 0);
    rightRoof.rotation.z = -roofAngle;
    rightRoof.castShadow = true;
    rightRoof.receiveShadow = true;
    this.roofGroup.add(rightRoof);

    // Nokbalk
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, bodyL + 0.38), this.trimMat);
    ridge.position.set(0, 0.52, 0);
    this.roofGroup.add(ridge);

    // 4. Kleine schoorsteen (breekt af bij impact)
    this.chimneyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.92, 0.42), this.chimneyMat);
    this.chimneyMesh.position.set(0.32, 0.22 + bodyH + 0.98, -0.78);
    this.chimneyMesh.castShadow = true;
    this.houseRoot.add(this.chimneyMesh);
  };

  /**
   * Extra losse brokstukken (muurresten, dakpannen, balken) die bij de instorting
   * rondom het ingestorte huis op de puinhelling terechtkomen.
   */
  CoastalHouse.prototype._buildHouseDebris = function () {
    const rng = N.createRNG(314159);
    this.debrisItems = [];

    const specs = [
      { w: 1.1, h: 0.22, d: 1.35, mat: this.roofMat },
      { w: 0.95, h: 0.20, d: 1.15, mat: this.roofMat },
      { w: 0.85, h: 0.65, d: 0.55, mat: this.wallMat },
      { w: 0.72, h: 0.58, d: 0.70, mat: this.wallMat },
      { w: 0.65, h: 0.45, d: 0.60, mat: this.stoneMat },
      { w: 0.18, h: 0.16, d: 1.75, mat: this.trimMat },
      { w: 0.16, h: 0.16, d: 1.45, mat: this.trimMat },
      { w: 0.55, h: 0.42, d: 0.50, mat: this.chimneyMat }
    ];

    // Landingszone midden op de puinhelling aan de voet van de centrale instorting
    const restCenterX = this.terrain.getInitialCoastX(HOUSE_Z) + 1.65;
    const restCenterZ = HOUSE_Z + 0.35;

    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sp.w, sp.h, sp.d), sp.mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.visible = false;
      this.group.add(mesh);

      this.debrisItems.push({
        mesh: mesh,
        xRest: restCenterX + (rng() - 0.5) * 4.4,
        yRest: 0.55 + rng() * 1.45,
        zRest: restCenterZ + (rng() - 0.5) * 4.8,
        rotX: (rng() - 0.5) * 1.4,
        rotY: rng() * Math.PI * 2,
        rotZ: (rng() - 0.5) * 1.4,
        driftX: -5.5 - rng() * 9.0,
        driftZ: 3.5 + rng() * 9.5
      });
    }
  };

  CoastalHouse.prototype._buildDustPuff = function () {
    const count = 42;
    this.dustCount = count;
    const positions = new Float32Array(count * 3);
    this.dustVel = new Float32Array(count * 3);
    this.dustLife = new Float32Array(count);
    this.dustMaxLife = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3 + 1] = -40;
      this.dustLife[i] = 99;
      this.dustMaxLife[i] = 1;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      size: 2.9,
      map: this.textures.sprayMap,
      color: 0xded5c5,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      sizeAttenuation: true
    });

    this.dustGeom = geom;
    this.dustPoints = new THREE.Points(geom, mat);
    this.dustPoints.frustumCulled = false;
    this.group.add(this.dustPoints);
  };

  CoastalHouse.prototype._emitImpactDust = function (x, y, z) {
    const pos = this.dustGeom.attributes.position.array;
    for (let i = 0; i < this.dustCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 2.4;
      pos[i * 3] = x + (Math.random() - 0.5) * 2.0;
      pos[i * 3 + 1] = y + Math.random() * 1.2;
      pos[i * 3 + 2] = z + (Math.random() - 0.5) * 2.0;

      this.dustVel[i * 3] = Math.cos(ang) * spd - 0.8;
      this.dustVel[i * 3 + 1] = 1.0 + Math.random() * 2.2;
      this.dustVel[i * 3 + 2] = Math.sin(ang) * spd;

      this.dustLife[i] = 0;
      this.dustMaxLife[i] = 1.1 + Math.random() * 0.9;
    }
    this.dustGeom.attributes.position.needsUpdate = true;
  };

  /**
   * Herstart de val-animatie van het huis (gesynchroniseerd met Fase 4 replay).
   */
  CoastalHouse.prototype.replayCollapse = function () {
    this.fallAge = -0.18; // fractie van een seconde na de eerste stenen
    this.impactTriggered = false;
  };

  /**
   * Werkt positie, helling, instorting en puinafvoer van de kustwoning bij.
   */
  CoastalHouse.prototype.update = function (dt, progress) {
    const safeDt = Math.min(dt, 0.05);

    // Detecteer directe sprong naar Fase 4 zodat de instorting altijd zichtbaar afspeelt
    const jumpedIntoCollapse =
      this.lastProgress < 3.1 && progress >= 3.35 && progress <= 4.15;
    if (jumpedIntoCollapse) {
      this.replayCollapse();
    }

    // Doelpositie van het ingestorte huis op de puinhelling aan de klifvoet
    const crashX = this.terrain.getInitialCoastX(HOUSE_Z) + 1.85;
    const crashY = 1.15;
    const crashZ = HOUSE_Z + 0.45;

    // Verwijdering van huispuin in Fase 5
    const removal = N.smoothstep(4.06, 5.15, progress);

    if (progress < TRIGGER_PROGRESS) {
      // --- FASE 1, 2 EN 3: HUIS STAAT OP DE KLIFRAND ---
      this.fallAge = -1;
      this.impactTriggered = false;

      // In het laatste deel van Fase 3 begint de ondermijnde klifrand licht zeewaarts te hellen
      const preLean = N.smoothstep(2.45, 3.12, progress);
      const tiltRad = preLean * 0.14; // ~8 graden dreigende helling richting zee
      const settleDrop = preLean * 0.22;

      this.houseRoot.visible = true;
      this.houseRoot.position.set(this.baseX, this.baseY - settleDrop, this.baseZ);
      this.houseRoot.rotation.set(0.02 * preLean, 0.06, tiltRad);
      this.houseRoot.scale.setScalar(1.0);

      // Subgroepen netjes op hun oorspronkelijke plek
      this.plinthMesh.visible = true;
      this.bodyGroup.position.set(0, 0, 0);
      this.bodyGroup.rotation.set(0, 0, 0);
      this.roofGroup.position.set(0, 0.22 + 1.65 + 0.48, 0);
      this.roofGroup.rotation.set(0, 0, 0);
      this.chimneyMesh.visible = true;
      this.chimneyMesh.position.set(0.32, 0.22 + 1.65 + 0.98, -0.78);
      this.chimneyMesh.rotation.set(0, 0, 0);

      for (let i = 0; i < this.debrisItems.length; i++) {
        this.debrisItems[i].mesh.visible = false;
      }
    } else {
      // --- FASE 4, 5 EN 6: INSTORTING EN AFVOER ---
      if (progress > 4.2 && this.fallAge < this.fallDuration) {
        this.fallAge = this.fallDuration;
        this.impactTriggered = true;
      } else if (this.fallAge === -1) {
        this.fallAge = 0;
      } else if (this.fallAge < this.fallDuration) {
        this.fallAge += safeDt;
      }

      if (this.fallAge < 0) {
        // Korte pauze vlak voor het losbreken bij replay: nog net hellend op de rand
        this.houseRoot.visible = true;
        this.houseRoot.position.set(this.baseX, this.baseY - 0.22, this.baseZ);
        this.houseRoot.rotation.set(0.02, 0.06, 0.16);
        this.houseRoot.scale.setScalar(1.0);
      } else if (this.fallAge < this.fallDuration) {
        // --- ACTIEVE VAL OVER DE KLIFRAND ---
        const u = this.fallAge / this.fallDuration; // 0..1
        this.houseRoot.visible = true;
        this.plinthMesh.visible = u < 0.65;

        let x, y, z, rx, ry, rz;
        if (u < 0.72) {
          // Versnellende val + kanteling over de afbrokkelende klifrand richting zee
          const fu = u / 0.72;
          const easeX = Math.pow(fu, 0.9);
          const gravY = fu * fu;
          x = N.lerp(this.baseX, crashX, easeX);
          y = N.lerp(this.baseY - 0.22, crashY, gravY);
          z = N.lerp(this.baseZ, crashZ, fu);

          // Kantelt voorover zeewaarts (+Z rotatie kantelt -X zijde omlaag)
          rx = fu * 0.42;
          ry = 0.06 + fu * 0.55;
          rz = 0.14 + fu * 1.48;
        } else {
          // Impact op de puinhelling + korte zware stuiter en opbreken van dak & schoorsteen
          if (!this.impactTriggered) {
            this.impactTriggered = true;
            this._emitImpactDust(crashX, crashY + 0.6, crashZ);
            if (this.ocean) {
              this.ocean.triggerSplash(crashX - 1.2, crashZ, 1.8);
            }
          }
          const bu = (u - 0.72) / 0.28;
          const bounce = Math.sin(bu * Math.PI) * 0.55;
          x = crashX - bu * 0.35;
          y = crashY + bounce;
          z = crashZ + bu * 0.15;
          rx = 0.42 + bu * 0.18;
          ry = 0.61 + bu * 0.12;
          rz = 1.62 + bu * 0.36;

          // Dak schuift los en breekt schuin af bij impact
          this.roofGroup.position.set(-0.55 * bu, 2.35 - 0.55 * bu, 0.45 * bu);
          this.roofGroup.rotation.set(0.28 * bu, 0.22 * bu, 0.48 * bu);
          this.chimneyMesh.visible = false;
        }

        this.houseRoot.position.set(x, y, z);
        this.houseRoot.rotation.set(rx, ry, rz);
        this.houseRoot.scale.setScalar(1.0);

        // Losse brokstukken verschijnen direct na impact
        const showDebris = u >= 0.72;
        const spreadT = showDebris ? N.clamp((u - 0.72) / 0.28, 0, 1) : 0;
        for (let i = 0; i < this.debrisItems.length; i++) {
          const d = this.debrisItems[i];
          d.mesh.visible = showDebris;
          if (showDebris) {
            d.mesh.position.set(
              N.lerp(crashX, d.xRest, spreadT),
              N.lerp(crashY + 1.0, d.yRest, spreadT) + Math.sin(spreadT * Math.PI) * 0.7,
              N.lerp(crashZ, d.zRest, spreadT)
            );
            d.mesh.rotation.set(d.rotX, d.rotY, d.rotZ);
            d.mesh.scale.setScalar(1.0);
          }
        }
      } else {
        // --- GELAND ALS WRAK OP DE PUINHELLING -> AFVOER IN FASE 5 -> WEG IN FASE 6 ---
        const hullScale = 1.0 - N.smoothstep(0.0, 0.82, removal);
        if (hullScale < 0.04) {
          this.houseRoot.visible = false;
        } else {
          this.houseRoot.visible = true;
          this.plinthMesh.visible = false;
          this.chimneyMesh.visible = false;

          const driftT = Math.pow(removal, 1.3);
          this.houseRoot.position.set(
            crashX - 0.35 - driftT * 6.5,
            N.lerp(crashY, -0.85, driftT),
            crashZ + 0.15 + driftT * 5.2
          );
          this.houseRoot.rotation.set(0.60, 0.73 + driftT * 0.8, 1.98 + driftT * 0.5);
          this.houseRoot.scale.setScalar(hullScale);

          this.roofGroup.position.set(-0.55, 1.80, 0.45);
          this.roofGroup.rotation.set(0.28, 0.22, 0.48);
        }

        // Losse brokstukken spoelen eveneens weg met de kuststroming
        for (let i = 0; i < this.debrisItems.length; i++) {
          const d = this.debrisItems[i];
          const localRem = N.smoothstep(0.05 + (i % 3) * 0.08, 0.88, removal);
          const sc = 1.0 - localRem;
          if (sc < 0.04) {
            d.mesh.visible = false;
          } else {
            d.mesh.visible = true;
            d.mesh.position.set(
              d.xRest + d.driftX * Math.pow(localRem, 1.3),
              N.lerp(d.yRest, -0.5, localRem),
              d.zRest + d.driftZ * Math.pow(localRem, 1.2)
            );
            d.mesh.rotation.set(d.rotX + localRem * 2.2, d.rotY, d.rotZ + localRem * 1.8);
            d.mesh.scale.setScalar(sc);
          }
        }
      }
    }

    // Update stofwolk van het instortende huis
    const dPos = this.dustGeom.attributes.position.array;
    let dustActive = false;
    for (let i = 0; i < this.dustCount; i++) {
      if (this.dustLife[i] >= this.dustMaxLife[i]) {
        dPos[i * 3 + 1] = -40;
        continue;
      }
      dustActive = true;
      this.dustLife[i] += safeDt;
      dPos[i * 3] += this.dustVel[i * 3] * safeDt;
      dPos[i * 3 + 1] += this.dustVel[i * 3 + 1] * safeDt;
      dPos[i * 3 + 2] += this.dustVel[i * 3 + 2] * safeDt;
      this.dustVel[i * 3 + 1] *= 0.95;
    }
    if (dustActive) {
      this.dustGeom.attributes.position.needsUpdate = true;
    }

    this.lastProgress = progress;
  };

  CoastalHouse.HOUSE_Z = HOUSE_Z;
  CoastalHouse.HOUSE_OFFSET_FROM_INIT_X = HOUSE_OFFSET_FROM_INIT_X;

  global.CoastalHouse = CoastalHouse;
})(window);
