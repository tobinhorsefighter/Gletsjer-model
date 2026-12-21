/* ==========================================================================
   js/vegetation.js — Achterliggend zeedennenbos (Forêt des Landes) met
   dynamische bedekking onder het migrerende duin + bewegend helmgras op de
   duinvoet en lagere zeehelling.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.DuneNoise;

  function CoastalVegetation(scene, terrain, textures) {
    this.scene = scene;
    this.terrain = terrain;
    this.textures = textures;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.time = 0;
    this.lastProgress = -1;
    this.burialPulse = 0; // extra nadruk wanneer Hotspot 6 actief is

    this._dummy = new THREE.Object3D();
    this._tmpColor = new THREE.Color();

    this._buildPineForest();
    this._buildMarramGrass();
    this.updateGeometryForProgress(6.0);
  }

  /**
   * Bouwt ~1.350 instanced zeedennen (Pinus pinaster) met karakteristieke
   * hoge licht gebogen stammen en brede, gelaagde parasolkronen.
   */
  CoastalVegetation.prototype._buildPineForest = function () {
    const rng = N.createRNG(314159);
    const trees = [];

    // 1. Zeer dicht, aaneengesloten zeedennenbos (Forêt des Landes) aan de oostzijde
    const mainCount = 2150;
    let attempts = 0;
    while (trees.length < mainCount && attempts < 9000) {
      attempts++;
      const z = N.lerp(-215, 215, rng());
      const curve = this.terrain.getCoastCurveX(z);
      const u = rng();
      const xLocal = u < 0.62
        ? N.lerp(30.0, 102.0, rng())
        : N.lerp(102.0, 210.0, rng());
      const x = curve + xLocal + N.noise2D(z * 0.04, 2.3) * 3.2;

      const cluster = N.fbm2D(x * 0.038, z * 0.038, 2);
      if (cluster < -0.46 && x > curve + 64) continue;

      const forestY = this.terrain.getForestBaseY(x, z);
      const height = 4.8 + rng() * 3.2;
      const crownScale = 1.08 + rng() * 0.52;
      const leanX = 0.04 + rng() * 0.08;
      const leanZ = (rng() - 0.5) * 0.07;
      const rotY = rng() * Math.PI * 2;
      const shade = 0.76 + rng() * 0.42;

      trees.push({
        x: x,
        z: z,
        forestY: forestY,
        height: height,
        crownScale: crownScale,
        leanX: leanX,
        leanZ: leanZ,
        rotY: rotY,
        shade: shade,
        swayPhase: rng() * Math.PI * 2,
        isEdgeHero: false
      });
    }

    // 2. Zuidelijk bos (voorgrond in vogelvlucht): sluit strak om de zuidkop van het duin heen tot bij het strand!
    const southCount = 720;
    let sAttempts = 0;
    while (sAttempts < 3800 && trees.length < mainCount + southCount) {
      sAttempts++;
      const z = N.lerp(66, 214, rng());
      const profNow = this.terrain.getProfileAt(z, 6.0);
      const minX = profNow.longitudinalEnv > 0.015
        ? profNow.slipToeX - 3.5
        : profNow.shorelineX + 12.5;
      const maxX = Math.max(minX + 14.0, this.terrain.getCoastCurveX(z) + 52.0);
      const x = N.lerp(minX, maxX, rng());

      const forestY = this.terrain.getForestBaseY(x, z);
      const height = 4.6 + rng() * 3.0;
      trees.push({
        x: x,
        z: z,
        forestY: forestY,
        height: height,
        crownScale: 1.08 + rng() * 0.50,
        leanX: 0.04 + rng() * 0.08,
        leanZ: (rng() - 0.5) * 0.07,
        rotY: rng() * Math.PI * 2,
        shade: 0.74 + rng() * 0.42,
        swayPhase: rng() * Math.PI * 2,
        isEdgeHero: false
      });
    }

    // 3. Noordelijk bos (achtergrond in vogelvlucht): omsluit de noordkop van het duin tot aan de kustlijn!
    const northCount = 720;
    let nAttempts = 0;
    while (nAttempts < 3800 && trees.length < mainCount + southCount + northCount) {
      nAttempts++;
      const z = N.lerp(-214, -76, rng());
      const profNow = this.terrain.getProfileAt(z, 6.0);
      const minX = profNow.longitudinalEnv > 0.015
        ? profNow.slipToeX - 3.5
        : profNow.shorelineX + 12.5;
      const maxX = Math.max(minX + 14.0, this.terrain.getCoastCurveX(z) + 52.0);
      const x = N.lerp(minX, maxX, rng());

      const forestY = this.terrain.getForestBaseY(x, z);
      const height = 4.6 + rng() * 3.0;
      trees.push({
        x: x,
        z: z,
        forestY: forestY,
        height: height,
        crownScale: 1.08 + rng() * 0.50,
        leanX: 0.04 + rng() * 0.08,
        leanZ: (rng() - 0.5) * 0.07,
        rotY: rng() * Math.PI * 2,
        shade: 0.74 + rng() * 0.42,
        swayPhase: rng() * Math.PI * 2,
        isEdgeHero: false
      });
    }

    // 4. Extra bomen langs de volledige gebogen rand van de afschuivingswand (oost + noord- en zuidboog)
    for (let i = 0; i < 320; i++) {
      const z = N.lerp(-116, 106, rng());
      const profNow = this.terrain.getProfileAt(z, 6.0);
      const x = profNow.slipToeX + N.lerp(-9.5, 8.5, rng());
      if (x < profNow.shorelineX + 12.0) continue;
      const forestY = this.terrain.getForestBaseY(x, z);
      const height = 5.2 + rng() * 2.8;
      trees.push({
        x: x,
        z: z,
        forestY: forestY,
        height: height,
        crownScale: 1.05 + rng() * 0.44,
        leanX: 0.05 + rng() * 0.08,
        leanZ: (rng() - 0.5) * 0.07,
        rotY: rng() * Math.PI * 2,
        shade: 0.78 + rng() * 0.38,
        swayPhase: rng() * Math.PI * 2,
        isEdgeHero: true
      });
    }

    this.trees = trees;
    const count = trees.length;

    // Geometrie stam (licht taps toelopend, wortel op y = 0)
    const trunkGeom = new THREE.CylinderGeometry(0.16, 0.30, 1.0, 6, 1);
    trunkGeom.translate(0, 0.5, 0);

    const trunkMat = new THREE.MeshStandardMaterial({
      map: this.textures.pineBark,
      color: 0x8b6b52,
      roughness: 0.92,
      metalness: 0.0
    });

    // Geometrie onderste brede parasolkroon (zeeden)
    const crownLowerGeom = new THREE.DodecahedronGeometry(2.15, 1);
    crownLowerGeom.scale(1.22, 0.56, 1.18);
    // Organische kleine onregelmatigheid op de kroonvertices
    const lPos = crownLowerGeom.attributes.position;
    for (let i = 0; i < lPos.count; i++) {
      const vx = lPos.getX(i);
      const vy = lPos.getY(i);
      const vz = lPos.getZ(i);
      const bump = 1.0 + N.noise2D(vx * 1.3 + vy, vz * 1.3) * 0.16;
      lPos.setXYZ(i, vx * bump, vy * bump, vz * bump);
    }
    crownLowerGeom.computeVertexNormals();

    // Geometrie bovenste kroonlaag
    const crownUpperGeom = new THREE.DodecahedronGeometry(1.52, 1);
    crownUpperGeom.scale(1.15, 0.54, 1.12);
    const uPos = crownUpperGeom.attributes.position;
    for (let i = 0; i < uPos.count; i++) {
      const vx = uPos.getX(i);
      const vy = uPos.getY(i);
      const vz = uPos.getZ(i);
      const bump = 1.0 + N.noise2D(vx * 1.6 - vy, vz * 1.6) * 0.15;
      uPos.setXYZ(i, vx * bump, vy * bump, vz * bump);
    }
    crownUpperGeom.computeVertexNormals();

    const crownMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.02,
      flatShading: true
    });

    this.trunkInst = new THREE.InstancedMesh(trunkGeom, trunkMat, count);
    this.trunkInst.castShadow = true;
    this.trunkInst.receiveShadow = true;

    this.crownLowerInst = new THREE.InstancedMesh(crownLowerGeom, crownMat, count);
    this.crownLowerInst.castShadow = true;
    this.crownLowerInst.receiveShadow = true;

    this.crownUpperInst = new THREE.InstancedMesh(crownUpperGeom, crownMat, count);
    this.crownUpperInst.castShadow = true;
    this.crownUpperInst.receiveShadow = true;

    this.group.add(this.trunkInst);
    this.group.add(this.crownLowerInst);
    this.group.add(this.crownUpperInst);
  };

  /**
   * Maakt een organische meerbladige helmgras-pol (Ammophila arenaria) als BufferGeometry.
   */
  CoastalVegetation.prototype._createMarramTuftGeometry = function () {
    const blades = 10;
    const segments = 3;
    const positions = [];
    const normals = [];
    const indices = [];

    let vertIdx = 0;
    const rng = N.createRNG(90210);

    for (let b = 0; b < blades; b++) {
      const angle = (b / blades) * Math.PI * 2 + (rng() - 0.5) * 0.45;
      const tilt = 0.24 + rng() * 0.48;
      const bladeH = 0.72 + rng() * 0.52;
      const baseWidth = 0.055 + rng() * 0.025;
      const dx = Math.cos(angle);
      const dz = Math.sin(angle);
      const px = -dz;
      const pz = dx;
      const ox = dx * (0.04 + rng() * 0.14);
      const oz = dz * (0.04 + rng() * 0.14);

      for (let s = 0; s <= segments; s++) {
        const t = s / segments;
        // Sierlijk overbuigend grasspriet-profiel
        const arch = Math.pow(t, 1.55) * tilt * bladeH;
        const y = t * bladeH - Math.pow(t, 2.4) * tilt * 0.28;
        const w = baseWidth * (1.0 - t * 0.88);

        const cx = ox + dx * arch;
        const cz = oz + dz * arch;

        positions.push(cx - px * w, y, cz - pz * w);
        positions.push(cx + px * w, y, cz + pz * w);

        normals.push(dx * 0.35, 0.9, dz * 0.35);
        normals.push(dx * 0.35, 0.9, dz * 0.35);
      }

      for (let s = 0; s < segments; s++) {
        const r0 = vertIdx + s * 2;
        const r1 = r0 + 2;
        indices.push(r0, r0 + 1, r1);
        indices.push(r0 + 1, r1 + 1, r1);
      }
      vertIdx += (segments + 1) * 2;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  };

  /**
   * Bouwt ~1.250 bewegende helmgraspollen langs de duinvoet en lagere zeehellingen.
   */
  CoastalVegetation.prototype._buildMarramGrass = function () {
    const rng = N.createRNG(618033);
    const tufts = [];
    const targetCount = 1250;

    let attempts = 0;
    while (tufts.length < targetCount && attempts < 4500) {
      attempts++;
      const z = N.lerp(-104, 94, rng());
      // Helmgras groeit natuurlijk in pollen op de voorduin / duinvoet langs de zeezijde van het duin
      const isFlank = Math.abs(z + 6) > 74;
      // Relatieve fractie over de flauwe zeehelling (0 = duinvoet, 1 = kam)
      const slopeFrac = isFlank
        ? N.lerp(0.02, 0.52, Math.pow(rng(), 1.2))
        : N.lerp(-0.04, 0.30, Math.pow(rng(), 1.45));

      // Natuurlijke pollenclusters (niet egaal als een gazon)
      const patch = N.fbm2D(z * 0.045 + 3.1, slopeFrac * 6.5, 2);
      if (patch < -0.18 && !isFlank) continue;

      tufts.push({
        z: z,
        slopeFrac: slopeFrac,
        jitterX: (rng() - 0.5) * 3.5,
        scale: 0.78 + rng() * 0.85,
        rotY: rng() * Math.PI * 2,
        phase: rng() * Math.PI * 2,
        shade: 0.82 + rng() * 0.32,
        worldX: 0,
        worldY: 0,
        visibleScale: 1
      });
    }

    this.tufts = tufts;
    const tuftGeom = this._createMarramTuftGeometry();
    const tuftMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.90,
      metalness: 0.0,
      side: THREE.DoubleSide
    });

    this.grassInst = new THREE.InstancedMesh(tuftGeom, tuftMat, tufts.length);
    this.grassInst.castShadow = false;
    this.grassInst.receiveShadow = true;

    // Natuurlijk gedempt blauwgroen-geelgroen helmgraspalet (LINEAIRE RGB voor sRGB)
    for (let i = 0; i < tufts.length; i++) {
      const s = tufts[i].shade;
      this._tmpColor.setRGB(
        N.clamp(0.14 * s, 0.05, 0.34),
        N.clamp(0.21 * s, 0.08, 0.42),
        N.clamp(0.08 * s, 0.03, 0.22)
      );
      this.grassInst.setColorAt(i, this._tmpColor);
    }
    this.grassInst.instanceColor.needsUpdate = true;

    this.group.add(this.grassInst);
  };

  /**
   * Werkt de boomposities (inclusief zandbedekking) en helmgras-posities bij
   * wanneer de ontwikkelingsfase verandert.
   */
  CoastalVegetation.prototype.updateGeometryForProgress = function (progress) {
    if (Math.abs(progress - this.lastProgress) < 0.002) return;
    this.lastProgress = progress;

    const dummy = this._dummy;

    // 1. Update Dennenbos & dynamische bedekking door migrerend duin
    for (let i = 0; i < this.trees.length; i++) {
      const tr = this.trees[i];
      const surf = this.terrain.sampleSurface(tr.x, tr.z, progress);
      const burial = surf.y - tr.forestY;

      // Wanneer het zand hoger komt dan de gehele boom, of het water/strand hier ligt in vroege fasen, verberg de boom
      if (burial > tr.height + 0.85 || surf.distFromShore < 10.5) {
        dummy.position.set(tr.x, tr.forestY - 10, tr.z);
        dummy.scale.set(0.001, 0.001, 0.001);
        dummy.updateMatrix();
        this.trunkInst.setMatrixAt(i, dummy.matrix);
        this.crownLowerInst.setMatrixAt(i, dummy.matrix);
        this.crownUpperInst.setMatrixAt(i, dummy.matrix);
        continue;
      }

      // Boom blijft geworteld op oorspronkelijke bosbodem -> stijgend duinzand bedekt de stam!
      const burialRatio = N.clamp(burial / tr.height, 0, 1);

      // Stam
      dummy.position.set(tr.x, tr.forestY - 0.15, tr.z);
      dummy.rotation.set(tr.leanZ, tr.rotY, -tr.leanX);
      dummy.scale.set(1.0, tr.height * 0.86, 1.0);
      dummy.updateMatrix();
      this.trunkInst.setMatrixAt(i, dummy.matrix);

      // Kroonpositie bovenaan de stam
      const topX = tr.x + Math.sin(tr.leanX) * tr.height * 0.72;
      const topZ = tr.z + Math.sin(tr.leanZ) * tr.height * 0.72;

      // Onderste kroon (verdwijnt eerst als het zand hoog oprukt)
      const lowerScale = tr.crownScale * (1.0 - N.smoothstep(0.55, 0.88, burialRatio) * 0.45);
      dummy.position.set(topX, tr.forestY + tr.height * 0.74, topZ);
      dummy.rotation.set(0, tr.rotY, 0);
      dummy.scale.set(lowerScale, lowerScale, lowerScale);
      dummy.updateMatrix();
      this.crownLowerInst.setMatrixAt(i, dummy.matrix);

      // Bovenste kroon
      const upperScale = tr.crownScale * (1.0 - N.smoothstep(0.70, 0.96, burialRatio) * 0.35);
      dummy.position.set(topX + 0.25, tr.forestY + tr.height * 0.93, topZ - 0.18);
      dummy.rotation.set(0, tr.rotY + 1.1, 0);
      dummy.scale.set(upperScale, upperScale, upperScale);
      dummy.updateMatrix();
      this.crownUpperInst.setMatrixAt(i, dummy.matrix);

      // Diep Atlantisch zeedengroen in LINEAIRE RGB (bomen die bedolven raken kleuren subtiel verdroogd olijf/bruin)
      const stress = N.smoothstep(0.26, 0.78, burialRatio);
      const sh = tr.shade;
      const r = N.lerp(0.022, 0.15, stress) * sh;
      const g = N.lerp(0.072, 0.13, stress) * sh;
      const b = N.lerp(0.028, 0.042, stress) * sh;

      this._tmpColor.setRGB(r, g, b);
      this.crownLowerInst.setColorAt(i, this._tmpColor);

      this._tmpColor.setRGB(r * 1.24, g * 1.22, b * 1.15);
      this.crownUpperInst.setColorAt(i, this._tmpColor);
    }

    this.trunkInst.instanceMatrix.needsUpdate = true;
    this.crownLowerInst.instanceMatrix.needsUpdate = true;
    this.crownUpperInst.instanceMatrix.needsUpdate = true;
    if (this.crownLowerInst.instanceColor) this.crownLowerInst.instanceColor.needsUpdate = true;
    if (this.crownUpperInst.instanceColor) this.crownUpperInst.instanceColor.needsUpdate = true;

    // 2. Update Helmgras-ankers (verschijnt vanaf Fase 4 wanneer duinvorming op gang komt)
    const grassGrowth = N.smoothstep(2.1, 3.6, progress);
    for (let i = 0; i < this.tufts.length; i++) {
      const tf = this.tufts[i];
      const prof = this.terrain.getProfileAt(tf.z, progress);
      const wx = prof.duneFootSeaX + tf.slopeFrac * prof.windwardWidth + tf.jitterX;
      const surf = this.terrain.sampleSurface(wx, tf.z, progress);

      tf.worldX = wx;
      tf.worldY = surf.y - 0.06;

      // Alleen zichtbaar op droog zand boven vloedlijn langs de duinvoet, buiten het bos en de afschuivingswand
      const valid =
        grassGrowth > 0.02 &&
        prof.footprintMask > 0.15 &&
        surf.distFromShore > 9.0 &&
        surf.y > 1.7 &&
        surf.isSlipFace < 0.05;

      tf.visibleScale = valid ? tf.scale * grassGrowth : 0.0001;
    }
  };

  /**
   * Animeert het zachte wiegen van het helmgras in de aanlandige zeewind.
   */
  CoastalVegetation.prototype.update = function (dt, progress) {
    const safeDt = Math.min(dt, 0.05);
    this.time += safeDt;

    this.updateGeometryForProgress(progress);

    const dummy = this._dummy;
    const t = this.time;

    for (let i = 0; i < this.tufts.length; i++) {
      const tf = this.tufts[i];
      const s = tf.visibleScale;
      if (s < 0.01) {
        dummy.position.set(0, -30, 0);
        dummy.scale.set(0.001, 0.001, 0.001);
        dummy.updateMatrix();
        this.grassInst.setMatrixAt(i, dummy.matrix);
        continue;
      }

      // Golvende windvlaag vanuit het zuidwesten (+X, -Z) door de helmgraspollen
      const gust = Math.sin(t * 1.9 + tf.worldX * 0.07 + tf.z * 0.05 + tf.phase);
      const swayZ = -(0.12 + gust * 0.14); // leunt zachtjes landinwaarts (+X)
      const swayX = Math.cos(t * 1.45 + tf.phase) * 0.07 - 0.04;

      dummy.position.set(tf.worldX, tf.worldY, tf.z);
      dummy.rotation.set(swayX, tf.rotY, swayZ);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      this.grassInst.setMatrixAt(i, dummy.matrix);
    }

    this.grassInst.instanceMatrix.needsUpdate = true;
  };

  global.CoastalVegetation = CoastalVegetation;
})(window);
