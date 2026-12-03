/* ==========================================================================
   js/seaCaveArch.js — Vooruitstekende rotskaap aan de rechterzijde van de kust
   met volledige erosiecyclus (zoals in het aardrijkskundemodel):
     Fase 1: Massieve rotskaap met eerste zwakke plek aan de waterlijn
     Fase 2: Golven slaan een donkere zeegrot uit in de flank van de kaap
     Fase 3: De grot breekt door de kaap heen -> echte 3D natuurlijke rotsboog
     Fase 4: De boog stort zichtbaar in zee -> vrijstaande brandingspilaar (stack)
             met graspluk bovenop; dichter bij de kust ontstaat een nieuwe grot
     Fase 5: Puin van de ingestorte boog spoelt weg; de pilaar wordt smaller
     Fase 6: De pilaar erodeert tot een lage, afgeronde rotsstomp (stump) in zee
             terwijl de achterliggende kustlijn zich verder terugtrekt.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.CoastNoise;

  // Positie van de vooruitstekende kaap (duidelijk zichtbaar aan de rechterkant in helikopterzicht)
  const HEADLAND_Z = 21.5;
  const ARCH_COLLAPSE_P = 3.28; // Stort in tijdens Fase 4

  /**
   * Projecteert consistente horizontale wereld-UV's op elke rotsgeometrie,
   * zodat horizontale geologische sedimentlagen naadloos doorlopen over
   * binnenkaap, boogbrug, buitenpijler en rotsstomp (zonder textuurbreuk).
   */
  function applyWorldStrataUVs(geom) {
    const pos = geom.attributes.position;
    const uv = geom.attributes.uv;
    if (!uv) return;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      uv.setXY(i, (x + z) * 0.055, y * 0.095);
    }
    uv.needsUpdate = true;
  }

  /**
   * Kleurt een 3D-rotsgeometrie in met exact dezelfde natuurlijke sedimentlagen
   * en begroeide groene toplaag als de hoofdklif in CoastTerrain.
   */
  function applyStrataVertexColors(geom, topGreenY, rockHeight, darkBaseY) {
    const pos = geom.attributes.position;
    const count = pos.count;
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);

      const layerWave = Math.sin(y * 1.75 + N.noise2D(x * 0.14, z * 0.14) * 1.2);
      const limestoneBand = N.smoothstep(-0.2, 0.8, layerWave);
      const ochreBand = N.smoothstep(0.3, 0.95, Math.sin(y * 0.95 + 1.6));

      let r = 0.58 + limestoneBand * 0.14 + ochreBand * 0.06;
      let g = 0.55 + limestoneBand * 0.13 + ochreBand * 0.03;
      let b = 0.48 + limestoneBand * 0.11 - ochreBand * 0.03;

      // Vochtige donkere brandingszone nabij zeeniveau
      const wet = 1.0 - N.smoothstep(darkBaseY, darkBaseY + 2.6, y);
      r -= wet * 0.14;
      g -= wet * 0.13;
      b -= wet * 0.10;

      // Begroeide groene graslaag op het bovenvlak
      if (topGreenY !== null) {
        const grassMix = N.smoothstep(topGreenY - 0.65, topGreenY + 0.25, y);
        const gNoise = N.fbm2D(x * 0.18, z * 0.18, 3);
        const gr = 0.36 + gNoise * 0.08;
        const gg = 0.46 + gNoise * 0.06;
        const gb = 0.29 + gNoise * 0.04;
        r = N.lerp(r, gr, grassMix);
        g = N.lerp(g, gg, grassMix);
        b = N.lerp(b, gb, grassMix);
      }

      colors[i * 3] = N.clamp(r, 0.15, 0.9);
      colors[i * 3 + 1] = N.clamp(g, 0.15, 0.9);
      colors[i * 3 + 2] = N.clamp(b, 0.15, 0.9);
    }

    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    applyWorldStrataUVs(geom);
  }

  /**
   * Bouwt een organisch vervormde, taps toelopende rotskolom / pijler met gelaagde
   * structuur en vlakke begroeide bovenkant.
   */
  function createSculptedRockPillar(radiusBottomX, radiusBottomZ, radiusTopX, radiusTopZ, height, seed) {
    const segR = 22;
    const segH = 16;
    const geom = new THREE.CylinderGeometry(1.0, 1.0, height, segR, segH, false);
    // Verschuif zodat y loopt van 0 tot height
    geom.translate(0, height * 0.5, 0);

    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      const t = N.clamp(y / height, 0, 1);
      const rx = N.lerp(radiusBottomX, radiusTopX, Math.pow(t, 0.85));
      const rz = N.lerp(radiusBottomZ, radiusTopZ, Math.pow(t, 0.85));

      const angle = Math.atan2(z, x);
      const isCap = Math.hypot(x, z) < 0.98;
      const radialScale = isCap ? Math.hypot(x, z) : 1.0;

      // Horizontale sedimentrichels + natuurlijke rotsruwheid
      const strata = Math.sin(y * 1.9 + seed) * 0.16;
      const crag = N.fbm2D(Math.cos(angle) * 1.4 + seed, y * 0.28 + Math.sin(angle) * 1.4, 3) * 0.55;
      // Lichte insnoering op golfslaghoogte (onderkant wordt aangetast door golven)
      const waveNotch = Math.exp(-Math.pow((y - 2.3) / 1.5, 2)) * 0.35;

      const finalRx = Math.max(0.6, rx + strata + crag - waveNotch);
      const finalRz = Math.max(0.6, rz + strata * 0.85 + crag * 0.8 - waveNotch * 0.7);

      x = Math.cos(angle) * finalRx * radialScale;
      z = Math.sin(angle) * finalRz * radialScale;

      // Subtiele heuveling op de top
      if (t > 0.95) {
        y += N.noise2D(x * 0.25 + seed, z * 0.25) * 0.38;
      }

      pos.setXYZ(i, x, y, z);
    }

    geom.computeVertexNormals();
    applyStrataVertexColors(geom, height - 0.35, height, 1.8);
    return geom;
  }

  /**
   * Bouwt het gewelfde dak van de natuurlijke rotsboog (brug tussen binnenkaap en buitenpijler).
   * De onderkant heeft een realistische holle boogcurve; de bovenkant is een begroeid plateau.
   */
  function createArchBridgeGeometry(spanX, widthZ, topY, archCrownY, legDropY) {
    const nx = 22;
    const ny = 12;
    const nz = 12;
    const geom = new THREE.BoxGeometry(spanX, 1.0, widthZ, nx, ny, nz);
    const pos = geom.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i); // -spanX/2 .. +spanX/2
      let yNorm = pos.getY(i) + 0.5; // 0 (onderkant) .. 1 (bovenkant)
      let z = pos.getZ(i);

      const u = x / (spanX * 0.5); // -1 .. +1
      // Vloeiende gewelfde boogcurve: loopt organisch omhoog naar het midden
      const archCurve = Math.max(0, 1.0 - u * u);
      const bottomY = N.lerp(legDropY, archCrownY, Math.pow(archCurve, 0.72));
      const localTopY = topY - (1.0 - archCurve) * 0.35 + N.noise2D(x * 0.22, z * 0.22) * 0.26;

      let y = N.lerp(bottomY, localTopY, yNorm);

      // Rond de uiteinden (bij de pijlers) en de onder-/bovenrand af zodat er geen rechte blokhoeken zijn
      const endTaper = N.lerp(0.72, 1.0, Math.pow(archCurve, 0.35));
      const vertRound = 0.86 + 0.14 * Math.sin(yNorm * Math.PI);
      const roughZ = N.fbm2D(x * 0.32 + 4.1, y * 0.38, 3) * 0.42;
      const strata = Math.sin(y * 1.85) * 0.12;
      const signZ = z >= 0 ? 1 : -1;
      const edgeFactor = Math.abs(z) / (widthZ * 0.5);

      z = z * endTaper * vertRound + signZ * (roughZ + strata) * edgeFactor;

      // Ruwe steenstructuur aan de holle onderkant van de boog
      if (yNorm < 0.14) {
        y += N.noise2D(x * 0.55, z * 0.55) * 0.28;
      }

      pos.setXYZ(i, x, y, z);
    }

    geom.computeVertexNormals();
    applyStrataVertexColors(geom, topY - 0.5, topY, 1.2);
    return geom;
  }

  /**
   * Bouwt een hoekig rotsblok voor de instortende boogbrug.
   */
  function createBridgeRubbleGeometry(seed) {
    const geom = new THREE.DodecahedronGeometry(0.95, 1);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const f = 0.8 + N.noise2D(vx * 2.1 + seed, vz * 2.1 - seed) * 0.28;
      pos.setXYZ(i, vx * f * 1.15, vy * f * 0.8, vz * f * 1.05);
    }
    geom.computeVertexNormals();
    return geom;
  }

  function SeaCaveArchSystem(scene, terrain, ocean, textures) {
    this.scene = scene;
    this.terrain = terrain;
    this.ocean = ocean;
    this.textures = textures;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.initCoastX = this.terrain.getInitialCoastX(HEADLAND_Z);
    this.cliffHeight = this.terrain.getLandElevation(this.initCoastX + 2.0, HEADLAND_Z);

    // X-coördinaten van de verschillende onderdelen van de kaap (richting -X de zee in)
    this.innerPillarX = this.initCoastX - 2.2;  // steekt voor de hoofdkust uit
    this.archCenterX = this.initCoastX - 7.6;   // midden van de grot / boog
    this.outerPillarX = this.initCoastX - 13.0; // uiteinde van de kaap -> wordt brandingspilaar -> stomp

    this.lastProgress = 0;
    this.bridgeFallAge = -1;
    this.bridgeFallDuration = 1.25;
    this.bridgeSplashed = false;
    this.sprayTimer = 0;

    this._buildMaterials();
    this._buildHeadlandStructure();
    this._buildCavePlugAndDarkInterior();
    this._buildSecondaryNewCave();
    this._buildArchCollapseBoulders();
    this._buildDustParticles();

    this.update(0.016, 0.0);
  }

  SeaCaveArchSystem.prototype._buildMaterials = function () {
    this.rockMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.textures.cliffMap,
      bumpMap: this.textures.cliffBumpMap,
      bumpScale: 0.34,
      roughness: 0.88,
      metalness: 0.02
    });

    this.darkCaveMat = new THREE.MeshStandardMaterial({
      color: 0x16191b,
      roughness: 0.96,
      metalness: 0.0
    });

    this.rubbleMat = new THREE.MeshStandardMaterial({
      map: this.textures.rockMap,
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.02
    });
  };

  /**
   * Bouwt de hoofdonderdelen van de rotskaap:
   *  1. Aansluiting/binnenkaap (verbindt de kaap stevig met de hoofdklif)
   *  2. Buitenpijler (wordt later vrijstaande brandingspilaar en daarna rotsstomp)
   *  3. Gewelfde boogbrug (stort in Fase 4 in)
   */
  SeaCaveArchSystem.prototype._buildHeadlandStructure = function () {
    const baseY = -2.2;
    const h = this.cliffHeight - baseY - 0.4;

    // 1. Landwaartse verbinding / binnenkaap (reikt diep de klif in zodat hij altijd netjes aansluit)
    const neckGeom = createSculptedRockPillar(6.8, 4.4, 6.2, 3.8, h, 1.3);
    this.innerNeckMesh = new THREE.Mesh(neckGeom, this.rockMat);
    this.innerNeckMesh.position.set(this.initCoastX + 3.2, baseY, HEADLAND_Z);
    this.innerNeckMesh.castShadow = true;
    this.innerNeckMesh.receiveShadow = true;
    this.group.add(this.innerNeckMesh);

    // 1b. Binnenste boogpijler (links/landzijde van de grot/boog)
    const innerGeom = createSculptedRockPillar(3.6, 3.6, 3.0, 3.1, h - 0.3, 2.7);
    this.innerPillarMesh = new THREE.Mesh(innerGeom, this.rockMat);
    this.innerPillarMesh.position.set(this.innerPillarX, baseY, HEADLAND_Z);
    this.innerPillarMesh.castShadow = true;
    this.innerPillarMesh.receiveShadow = true;
    this.group.add(this.innerPillarMesh);

    // 2. Buitenpijler -> wordt in Fase 4 de vrijstaande brandingspilaar (sea stack)
    //    en slijt in Fase 6 af tot een lage rotsstomp (stump).
    const outerGeom = createSculptedRockPillar(3.4, 3.4, 2.2, 2.2, h - 0.8, 5.4);
    this.outerPillarMesh = new THREE.Mesh(outerGeom, this.rockMat);
    this.outerPillarMesh.position.set(this.outerPillarX, baseY, HEADLAND_Z);
    this.outerPillarMesh.castShadow = true;
    this.outerPillarMesh.receiveShadow = true;
    this.group.add(this.outerPillarMesh);

    // 2b. Afzonderlijke afgeronde rotsstomp-mesh voor Fase 6 (komt vloeiend tevoorschijn
    //     wanneer de hoge brandingspilaar afbreekt en wegslijt)
    const stumpGeom = createSculptedRockPillar(2.8, 2.7, 1.85, 1.75, 4.3, 8.9);
    // Haal het groene gras van de rotsstomp af (een geërodeerde stomp staat kaal in de branding)
    applyStrataVertexColors(stumpGeom, null, 4.3, 1.5);
    this.stumpMesh = new THREE.Mesh(stumpGeom, this.rockMat);
    this.stumpMesh.position.set(this.outerPillarX, baseY, HEADLAND_Z);
    this.stumpMesh.castShadow = true;
    this.stumpMesh.receiveShadow = true;
    this.stumpMesh.visible = false;
    this.group.add(this.stumpMesh);

    // 3. De gewelfde boogbrug boven de grot/boogopening
    const bridgeTopY = this.cliffHeight - 0.65;
    const bridgeGeom = createArchBridgeGeometry(11.6, 5.4, bridgeTopY, 6.2, 3.2);
    this.archBridgeMesh = new THREE.Mesh(bridgeGeom, this.rockMat);
    this.archBridgeMesh.position.set(this.archCenterX, 0, HEADLAND_Z);
    this.archBridgeMesh.castShadow = true;
    this.archBridgeMesh.receiveShadow = true;
    this.group.add(this.archBridgeMesh);
  };

  /**
   * Bouwt de rotsplug onder de boogbrug zodat:
   * - in Fase 1 de kaap nog massief dicht is (alleen een zwakke rotsspleet),
   * - in Fase 2 aan de zee-/voorflank (+Z) een echte diepe donkere ZEEGROT ontstaat
   *   terwijl de achterkant (-Z) nog dicht is,
   * - in Fase 3 de achterwand doorbreekt en volledig verdwijnt, zodat een
   *   echte open, doorzichtige 3D-ROTSBOOG overblijft!
   */
  SeaCaveArchSystem.prototype._buildCavePlugAndDarkInterior = function () {
    // Voorste rotswand (slijt in Fase 2 weg om de grot te openen)
    const frontPlugGeom = createSculptedRockPillar(3.6, 1.8, 3.2, 1.6, 8.2, 11.2);
    applyStrataVertexColors(frontPlugGeom, null, 8.2, 1.5);
    this.frontPlugMesh = new THREE.Mesh(frontPlugGeom, this.rockMat);
    this.frontPlugMesh.position.set(this.archCenterX, -1.5, HEADLAND_Z + 1.15);
    this.frontPlugMesh.castShadow = true;
    this.frontPlugMesh.receiveShadow = true;
    this.group.add(this.frontPlugMesh);

    // Achterste rotswand (blijft dicht in Fase 2 als achterwand van de zeegrot,
    // en breekt in Fase 3 door zodat de grot een open boog wordt!)
    const backPlugGeom = createSculptedRockPillar(3.7, 1.85, 3.3, 1.65, 8.2, 13.7);
    applyStrataVertexColors(backPlugGeom, null, 8.2, 1.5);
    this.backPlugMesh = new THREE.Mesh(backPlugGeom, this.rockMat);
    this.backPlugMesh.position.set(this.archCenterX, -1.5, HEADLAND_Z - 1.15);
    this.backPlugMesh.castShadow = true;
    this.backPlugMesh.receiveShadow = true;
    this.group.add(this.backPlugMesh);

    // Donkere grot-uitholling (schaduwkoepel zichtbaar in de mond van de grot in Fase 2)
    const caveGeom = new THREE.SphereGeometry(2.75, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65);
    const cPos = caveGeom.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      cPos.setXYZ(i, cPos.getX(i) * 1.12, cPos.getY(i) * 1.75, cPos.getZ(i) * 0.72);
    }
    caveGeom.computeVertexNormals();
    this.caveDarkMesh = new THREE.Mesh(caveGeom, this.darkCaveMat);
    this.caveDarkMesh.position.set(this.archCenterX, -0.35, HEADLAND_Z + 0.15);
    this.group.add(this.caveDarkMesh);
  };

  /**
   * Nieuwe donkere uitholling (beginnende nieuwe grot) strak tegen de onderkant
   * van de binnenpijler vanaf Fase 4–6, zonder naar buiten uit te steken.
   */
  SeaCaveArchSystem.prototype._buildSecondaryNewCave = function () {
    const shape = new THREE.Shape();
    shape.moveTo(-1.4, 0);
    shape.quadraticCurveTo(-1.35, 2.35, 0, 2.55);
    shape.quadraticCurveTo(1.35, 2.35, 1.4, 0);
    shape.closePath();

    const geom = new THREE.ShapeGeometry(shape, 12);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x16191c,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide
    });
    this.newCaveMesh = new THREE.Mesh(geom, mat);
    this.newCaveMesh.position.set(this.innerPillarX + 0.4, -0.1, HEADLAND_Z + 3.25);
    this.newCaveMesh.visible = false;
    this.group.add(this.newCaveMesh);
  };

  /**
   * 18 hoekige 3D-rotsblokken die losbreken wanneer de rotsboog in Fase 4 instort
   * en in Fase 5 door de golven worden afgevoerd.
   */
  SeaCaveArchSystem.prototype._buildArchCollapseBoulders = function () {
    const rng = N.createRNG(88123);
    const count = 18;
    const geom = createBridgeRubbleGeometry(3.7);
    this.boulderMesh = new THREE.InstancedMesh(geom, this.rubbleMat, count);
    this.boulderMesh.castShadow = true;
    this.boulderMesh.receiveShadow = true;
    this.boulderMesh.frustumCulled = false;

    this.archBoulders = [];
    const color = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const startX = this.archCenterX + (rng() - 0.5) * 7.2;
      const startY = N.lerp(6.0, this.cliffHeight - 1.2, rng());
      const startZ = HEADLAND_Z + (rng() - 0.5) * 3.6;

      const restX = this.archCenterX + (rng() - 0.5) * 6.5;
      const restY = -0.15 + rng() * 1.15;
      const restZ = HEADLAND_Z + (rng() - 0.5) * 5.8;

      const shade = 0.72 + rng() * 0.22;
      color.setRGB(shade * 0.96, shade * 0.92, shade * 0.82);
      this.boulderMesh.setColorAt(i, color);

      this.archBoulders.push({
        startX: startX,
        startY: startY,
        startZ: startZ,
        restX: restX,
        restY: restY,
        restZ: restZ,
        scale: 0.55 + rng() * 1.15,
        delay: rng() * 0.28,
        spinX: (rng() - 0.5) * 5.0,
        spinY: (rng() - 0.5) * 4.0,
        spinZ: (rng() - 0.5) * 5.0,
        rotX: rng() * Math.PI * 2,
        rotY: rng() * Math.PI * 2,
        rotZ: rng() * Math.PI * 2,
        driftX: -4.5 - rng() * 7.0,
        driftZ: 3.5 + rng() * 7.5
      });
    }

    this.boulderMesh.instanceColor.needsUpdate = true;
    this.group.add(this.boulderMesh);
  };

  SeaCaveArchSystem.prototype._buildDustParticles = function () {
    const count = 44;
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
      size: 3.2,
      map: this.textures.sprayMap,
      color: 0xddd4c2,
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

  SeaCaveArchSystem.prototype._emitDust = function () {
    const pos = this.dustGeom.attributes.position.array;
    for (let i = 0; i < this.dustCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 2.4;
      pos[i * 3] = this.archCenterX + (Math.random() - 0.5) * 5.5;
      pos[i * 3 + 1] = 4.5 + Math.random() * 4.5;
      pos[i * 3 + 2] = HEADLAND_Z + (Math.random() - 0.5) * 3.0;

      this.dustVel[i * 3] = Math.cos(a) * spd;
      this.dustVel[i * 3 + 1] = 0.7 + Math.random() * 2.0;
      this.dustVel[i * 3 + 2] = Math.sin(a) * spd;

      this.dustLife[i] = 0;
      this.dustMaxLife[i] = 1.2 + Math.random() * 0.9;
    }
    this.dustGeom.attributes.position.needsUpdate = true;
  };

  SeaCaveArchSystem.prototype.replayCollapse = function () {
    this.bridgeFallAge = -0.35;
    this.bridgeSplashed = false;
  };

  /**
   * Geeft de actuele naam, begripssleutel en 3D-ankerpositie voor het dynamische
   * grot/boog/pilaar-label aan de rechterkant.
   */
  SeaCaveArchSystem.prototype.getLabelInfo = function (progress) {
    if (progress < 2.15) {
      return {
        text: 'Zeegrot',
        termKey: 'Zeegrot',
        x: this.archCenterX,
        y: 4.0,
        z: HEADLAND_Z + 2.4,
        emphasized: progress >= 1.0 && progress < 2.0
      };
    } else if (progress < ARCH_COLLAPSE_P) {
      return {
        text: 'Natuurlijke boog',
        termKey: 'Natuurlijke boog',
        x: this.archCenterX,
        y: 7.4,
        z: HEADLAND_Z + 1.2,
        emphasized: true
      };
    } else if (progress < 5.25) {
      return {
        text: 'Brandingspilaar',
        termKey: 'Brandingspilaar',
        x: this.outerPillarX,
        y: 7.8,
        z: HEADLAND_Z + 0.6,
        emphasized: progress >= 3.28 && progress < 5.0
      };
    } else {
      return {
        text: 'Rotsstomp',
        termKey: 'Rotsstomp',
        x: this.outerPillarX,
        y: 4.1,
        z: HEADLAND_Z + 0.4,
        emphasized: true
      };
    }
  };

  SeaCaveArchSystem.prototype.update = function (dt, progress) {
    const safeDt = Math.min(dt, 0.05);
    const p = N.clamp(progress, 0, 6);

    // Detecteer sprong direct naar Fase 4 zodat de instorting van de boog zichtbaar afspeelt
    if (this.lastProgress < 3.1 && p >= 3.35 && p <= 4.15) {
      this.replayCollapse();
    }

    // --- 1. BINNENKAAP SCHUIFT IN FASE 6 GELEIDELIJK MEE MET TERUGWIJKENDE KUST ---
    const lateRetreat = N.smoothstep(4.9, 6.0, p);
    this.innerNeckMesh.position.x = this.initCoastX + 3.2 + lateRetreat * 7.5;
    this.innerPillarMesh.position.x = this.innerPillarX + lateRetreat * 4.8;
    // Binnenpijler wordt in fase 5-6 ook iets smaller door voortgaande erosie
    const innerErode = 1.0 - lateRetreat * 0.22;
    this.innerPillarMesh.scale.set(innerErode, 1.0 - lateRetreat * 0.06, innerErode);

    // --- 2. FASE 1 -> 2 -> 3: DICHTE KAAP -> ZEEGROT -> OPEN NATUURLIJKE BOOG ---
    // Fase 1->2: voorste rotsplug wijkt weg zodat de donkere zeegrot opengaat
    const caveOpen = N.smoothstep(0.65, 1.65, p);
    // Fase 2->3: achterste rotsplug breekt volledig door vóór Fase 3 doelpositie (p=2.65)
    const archBreakthrough = N.smoothstep(1.92, 2.48, p);

    // Voorste plug (dicht in Fase 1, verdwijnt in Fase 2)
    const frontScale = 1.0 - caveOpen;
    this.frontPlugMesh.visible = frontScale > 0.04 && p < ARCH_COLLAPSE_P;
    if (this.frontPlugMesh.visible) {
      this.frontPlugMesh.scale.set(1.0, 0.65 + frontScale * 0.35, frontScale);
      this.frontPlugMesh.position.z = HEADLAND_Z + 1.15 - caveOpen * 0.8;
    }

    // Achterste plug (vormt achterwand van de zeegrot in Fase 2, breekt volledig weg in Fase 3)
    const backScale = 1.0 - archBreakthrough;
    this.backPlugMesh.visible = backScale > 0.05 && p < ARCH_COLLAPSE_P;
    if (this.backPlugMesh.visible) {
      this.backPlugMesh.scale.set(1.0, 0.6 + backScale * 0.4, backScale);
      this.backPlugMesh.position.z = HEADLAND_Z - 1.15 - archBreakthrough * 0.6;
    }

    // Donkere grotmond: zichtbaar in Fase 2 en verdwijnt zodra de boog volledig doorbreekt
    const caveMouthFactor = N.smoothstep(0.35, 1.5, p) * (1.0 - N.smoothstep(1.95, 2.42, p));
    this.caveDarkMesh.visible = caveMouthFactor > 0.03;
    if (this.caveDarkMesh.visible) {
      const s = 0.38 + caveMouthFactor * 0.72;
      this.caveDarkMesh.scale.set(s, s, 0.6 + caveMouthFactor * 0.5);
    }

    // --- 3. NIEUWE GROT AAN DE BINNENKAAP (FASE 4 -> 6) ---
    const newCaveFactor = N.smoothstep(3.45, 4.7, p);
    this.newCaveMesh.visible = newCaveFactor > 0.04;
    if (this.newCaveMesh.visible) {
      this.newCaveMesh.position.x = this.innerPillarMesh.position.x + 0.1;
      this.newCaveMesh.position.z = HEADLAND_Z + 3.25 * innerErode;
      const ns = 0.45 + newCaveFactor * 0.65;
      this.newCaveMesh.scale.set(ns, ns, 1.0);
    }

    // --- 4. BOOGBRUG & INSTORTING IN FASE 4 ---
    const dummy = new THREE.Object3D();
    const removal = N.smoothstep(4.08, 5.15, p);

    if (p < ARCH_COLLAPSE_P) {
      this.bridgeFallAge = -1;
      this.bridgeSplashed = false;
      this.archBridgeMesh.visible = true;
      // In Fase 3 wordt de brug heel subtiel dunner/verweerder vlak voor instorting
      const thin = N.smoothstep(2.1, 3.2, p);
      this.archBridgeMesh.scale.set(1.0, 1.0 - thin * 0.05, 1.0 - thin * 0.14);
      this.archBridgeMesh.position.set(this.archCenterX, thin * 0.25, HEADLAND_Z);

      // Verberg de vallende boogblokken
      for (let i = 0; i < this.archBoulders.length; i++) {
        dummy.position.set(0, -60, 0);
        dummy.scale.setScalar(0.0001);
        dummy.updateMatrix();
        this.boulderMesh.setMatrixAt(i, dummy.matrix);
      }
      this.boulderMesh.instanceMatrix.needsUpdate = true;
    } else {
      // Boogbrug is ingestort!
      if (p > 4.2 && this.bridgeFallAge < this.bridgeFallDuration) {
        this.bridgeFallAge = this.bridgeFallDuration;
        this.bridgeSplashed = true;
      } else if (this.bridgeFallAge === -1) {
        this.bridgeFallAge = 0;
      } else if (this.bridgeFallAge < this.bridgeFallDuration) {
        this.bridgeFallAge += safeDt;
      }

      // Tijdens de korte replay-delay tonen we de brug nog één moment voordat hij instort
      this.archBridgeMesh.visible = this.bridgeFallAge < 0;

      if (this.bridgeFallAge >= 0 && !this.bridgeSplashed && this.bridgeFallAge > 0.12) {
        this.bridgeSplashed = true;
        this._emitDust();
        if (this.ocean) {
          this.ocean.triggerSplash(this.archCenterX, HEADLAND_Z, 2.2);
          this.ocean.triggerSplash(this.archCenterX + 1.8, HEADLAND_Z + 1.2, 1.6);
        }
      }

      // Animeer de 18 neerstortende boogblokken + afvoer in Fase 5
      for (let i = 0; i < this.archBoulders.length; i++) {
        const b = this.archBoulders[i];
        const localAge = this.bridgeFallAge - b.delay;

        if (localAge < 0) {
          dummy.position.set(0, -60, 0);
          dummy.scale.setScalar(0.0001);
        } else if (localAge < 0.95) {
          const u = localAge / 0.95;
          const x = N.lerp(b.startX, b.restX, u);
          const y = N.lerp(b.startY, b.restY, u * u);
          const z = N.lerp(b.startZ, b.restZ, u);
          dummy.position.set(x, y, z);
          dummy.rotation.set(b.rotX + u * b.spinX, b.rotY + u * b.spinY, b.rotZ + u * b.spinZ);
          dummy.scale.setScalar(b.scale);
        } else {
          // Ligt als puin in de branding -> spoelt in Fase 5 weg
          const rem = N.smoothstep((i % 4) * 0.08, 0.85, removal);
          const sc = b.scale * (1.0 - rem);
          if (sc < 0.05) {
            dummy.position.set(0, -60, 0);
            dummy.scale.setScalar(0.0001);
          } else {
            dummy.position.set(
              b.restX + b.driftX * rem * rem,
              N.lerp(b.restY, -0.65, rem),
              b.restZ + b.driftZ * rem
            );
            dummy.rotation.set(b.rotX + rem * 2.5, b.rotY, b.rotZ + rem * 2.0);
            dummy.scale.setScalar(sc);
          }
        }
        dummy.updateMatrix();
        this.boulderMesh.setMatrixAt(i, dummy.matrix);
      }
      this.boulderMesh.instanceMatrix.needsUpdate = true;
    }

    // --- 5. BUITENPIJLER -> BRANDINGSPILAAR (FASE 4-5) -> GEËRODEERDE ROTSSTOMP (FASE 6) ---
    // In Fase 4-5 wordt de brandingspilaar zichtbaar slanker (golfslag rondom!)
    const stackNarrow = N.smoothstep(3.4, 5.1, p);
    // In Fase 6 breekt de bovenkant van de brandingspilaar af en blijft de lage rotsstomp over
    const stumpTransition = N.smoothstep(5.05, 5.65, p);

    if (stumpTransition < 0.95) {
      this.outerPillarMesh.visible = true;
      const sx = N.lerp(1.0, 0.66, stackNarrow) * (1.0 - stumpTransition * 0.45);
      const sy = N.lerp(1.0, 0.92, stackNarrow) * (1.0 - stumpTransition * 0.72);
      const sz = N.lerp(1.0, 0.68, stackNarrow) * (1.0 - stumpTransition * 0.45);
      this.outerPillarMesh.scale.set(sx, sy, sz);
    } else {
      this.outerPillarMesh.visible = false;
    }

    this.stumpMesh.visible = stumpTransition > 0.15;
    if (this.stumpMesh.visible) {
      const stScale = N.smoothstep(0.15, 0.85, stumpTransition);
      const lateWear = 1.0 - N.smoothstep(5.65, 6.0, p) * 0.18;
      this.stumpMesh.scale.set(stScale * lateWear, stScale * lateWear, stScale * lateWear);
    }

    // --- 6. SUBTIELE EXTRA GOLFSPLAY BIJ DE GROT / BOOG / PILAAR ---
    this.sprayTimer += safeDt;
    if (this.ocean && this.sprayTimer > 0.34) {
      this.sprayTimer = 0;
      // Spatwater tegen de grotmond / buitenpijler
      const targetX = p < ARCH_COLLAPSE_P ? this.archCenterX : this.outerPillarX;
      this.ocean.triggerSplash(targetX - 1.0, HEADLAND_Z + 2.4, 0.55);
    }

    // --- 7. UPDATE STOFWOLK ---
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

    this.lastProgress = p;
  };

  SeaCaveArchSystem.HEADLAND_Z = HEADLAND_Z;

  global.SeaCaveArchSystem = SeaCaveArchSystem;
})(window);
