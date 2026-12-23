/* ==========================================================================
   js/ocean.js — Dynamische 3D-Oceaan, Transparante Dwarsdoorsnede-Waterwand
   & Realistische Tsunami-golffysica (opbolling -> 800 km/u -> terugtrekkende
   zee -> opstuwing -> overslag over 5,7 m zeewering -> modderige terugstroom).
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.TsunamiNoise;

  function TsunamiOcean(scene, terrain, textures) {
    this.scene = scene;
    this.terrain = terrain;
    this.textures = textures;
    this.group = new THREE.Group();
    this.group.name = 'TsunamiOcean';
    this.scene.add(this.group);

    this.seawallHigh = false; // false = 2011 (5,7 m muur), true = na 2011 (15 m muur)

    this._buildWaterSurface();
    this._buildFrontWaterWall();
    this._buildSprayParticles();
    this._buildDartBuoy();
  }

  /**
   * Centrale tsunami-golffunctie op wereldpositie (x, z) bij tijdlijn t (0..1).
   * Geeft terug: { y, vx, mud, foam, submerged }
   */
  TsunamiOcean.prototype.sampleWave = function (x, z, t, animTime) {
    const wallX = 27.0;
    const seawallHigh = this.seawallHigh;
    const gentleSwell =
      Math.sin(x * 0.085 - animTime * 1.65 + z * 0.03) * 0.22 +
      Math.cos(x * 0.14 + z * 0.09 - animTime * 1.1) * 0.12;

    let y = gentleSwell;
    let vx = 0.0;
    let mud = 0.0;
    let foam = 0.0;

    // 1. Opbolling boven het breukvlak tijdens de zeebeving (t = 0.16 .. 0.34)
    if (t >= 0.16 && t < 0.42) {
      const rise = N.smoothstep(0.16, 0.24, t);
      const decay = 1.0 - N.smoothstep(0.25, 0.40, t);
      const bulge = N.gaussian(x, -56, 22) * 3.8 * rise * decay;
      y += bulge;
      foam += bulge * 0.12;
    }

    // 2. Reizende hoofdgolf van breukvlak (x = -56) naar kust (x = +27) en landinwaarts
    // Positie van de golftop als functie van t:
    // t=0.22 -> x=-56 | t=0.50 -> x=-4 | t=0.66 -> x=+24 | t=0.78 -> x=+72 | t=0.90 -> terugstroom
    let crestX = -999;
    let waveAmp = 0;
    let waveSigma = 22;

    if (t >= 0.20 && t <= 0.90) {
      if (t < 0.50) {
        // Snelle voortplanting over diepe oceaan (laag en breed)
        const u = (t - 0.20) / 0.30;
        crestX = N.lerp(-56, -6, u);
        waveAmp = N.lerp(2.6, 2.0, u) * N.smoothstep(0.20, 0.26, t);
        waveSigma = N.lerp(24, 17, u);
        vx = 18.0;
      } else if (t < 0.66) {
        // Continentale helling: opstuwing (shoaling)! Golf remt af, wordt smal en torenhoog!
        const u = (t - 0.50) / 0.16;
        crestX = N.lerp(-6, 23, u);
        waveAmp = N.lerp(2.0, 10.6, N.smoothstep(0.0, 1.0, u));
        waveSigma = N.lerp(17, 7.2, u);
        vx = N.lerp(14.0, 6.5, u);
      } else if (t < 0.84) {
        // Overslag over de zeewering en vloedgolf het land in
        const u = (t - 0.66) / 0.18;
        crestX = N.lerp(23, 76, u);
        waveAmp = N.lerp(10.6, 7.6, u);
        waveSigma = N.lerp(7.2, 13.5, u);
        vx = N.lerp(6.5, 2.5, u);
      } else {
        // Begin terugstroom
        const u = (t - 0.84) / 0.06;
        crestX = N.lerp(76, 62, u);
        waveAmp = N.lerp(7.6, 3.2, u);
        waveSigma = 16;
        vx = -4.5;
      }

      // Secundaire golf richting open oceaan (links) tijdens beginfase
      if (t < 0.52) {
        const uBack = (t - 0.20) / 0.32;
        const backX = N.lerp(-60, -148, uBack);
        y += N.gaussian(x, backX, 16) * 1.45 * N.smoothstep(0.20, 0.26, t) * (1 - N.smoothstep(0.42, 0.52, t));
      }

      // Asymmetrische steile voorwand (watermuur) bij ondiep water
      const dist = x - crestX;
      const sigmaSide = dist > 0 ? waveSigma * 0.52 : waveSigma * 1.35;
      const crestShape = Math.exp(-0.5 * (dist / sigmaSide) * (dist / sigmaSide));

      // Blijvende stijging (vloedplateau) achter de golftop op het land
      const boreTail =
        x > 14 && x < crestX
          ? N.smoothstep(14, 26, x) * (1 - N.smoothstep(0.80, 0.94, t)) * 5.6
          : 0;

      // Golf-impact op zeezijde vs landzijde van de zeewering
      if (seawallHigh && x > wallX) {
        // 15 m zeewering houdt de hoofdgolf tegen! Alleen kleine overspatting bij de havenopening (z = 22..40)
        const harborGap = N.smoothstep(16, 24, z) * (1 - N.smoothstep(38, 46, z));
        const blockedFactor = 0.06 + harborGap * 0.24;
        y += (crestShape * waveAmp + boreTail * 0.5) * blockedFactor;
        foam += crestShape * 0.45 * blockedFactor;
      } else {
        y += crestShape * waveAmp + boreTail;
        // Opspattend schuim op de steile voorwand
        if (dist > -waveSigma * 0.3 && dist < waveSigma * 0.85 && crestX > 0) {
          foam += crestShape * N.smoothstep(-4, 24, crestX) * 0.92;
        }
      }

      // Opspattend schuim wanneer golf op de 15 m muur knalt!
      if (seawallHigh && x > wallX - 9 && x <= wallX + 1.5 && t > 0.62 && t < 0.84) {
        const splash = N.gaussian(x, wallX - 2.5, 4.5) * N.smoothstep(0.62, 0.68, t) * (1 - N.smoothstep(0.78, 0.84, t));
        y += splash * 2.8;
        foam += splash * 1.1;
      }
    }

    // 3. Terugtrekkende zee (draw-down) vóór de golftop in de haven & kustzone (t = 0.48 .. 0.66)
    if (t >= 0.46 && t <= 0.68) {
      const ddEnv = N.smoothstep(0.46, 0.56, t) * (1 - N.smoothstep(0.61, 0.67, t));
      const ddZone = N.smoothstep(-16, 12, x) * (1 - N.smoothstep(26, 34, x));
      y -= ddEnv * ddZone * 3.9;
    }

    // 4. Overstromingswater op de kustvlakte & modderige terugstroom (backwash, t = 0.66 .. 1.00)
    if (t >= 0.66) {
      const surgeIn = N.smoothstep(0.66, 0.76, t);
      const recede = 1.0 - N.smoothstep(0.84, 1.00, t);

      if (!seawallHigh) {
        // Volledige 2011-overstroming: tot x = 86 (kustdorp + Fukushima-terrein)
        const reachX = N.lerp(28, 88, N.smoothstep(0.66, 0.80, t));
        const inlandMask = N.smoothstep(20, 29, x) * (1 - N.smoothstep(reachX - 10, reachX + 4, x));
        const floodHeight = N.lerp(7.6, 2.8, N.smoothstep(26, 86, x)) * surgeIn * (0.32 + 0.68 * recede);

        // Terugstroom-effect: golft terug naar zee met vuil zwart water
        if (x > 22) {
          y = Math.max(y, floodHeight + Math.sin(x * 0.25 + animTime * (t > 0.84 ? 4.2 : -5.2)) * 0.28);
          mud = N.clamp(N.smoothstep(18, 34, x) * 0.92 + (t > 0.84 ? 0.35 : 0), 0, 1);
          if (t > 0.84) {
            vx = -7.5;
          }
        }
        // Modderpluim die tijdens backwash de zee in stroomt (x = -35 .. +26)
        if (t > 0.82 && x <= 26) {
          const plumeReach = N.lerp(26, -42, N.smoothstep(0.82, 1.0, t));
          const backwashMask = N.smoothstep(plumeReach - 16, plumeReach + 12, x);
          mud = Math.max(mud, backwashMask * 0.78);
          foam += backwashMask * 0.22;
          vx = -5.5;
        }
        void inlandMask;
      } else {
        // Met 15 m zeewering: kustvlakte en Fukushima blijven beschermd!
        // Alleen een kleine hoeveelheid terugstromend water in de havenkom
        if (x > wallX) {
          const harborGap = N.smoothstep(18, 25, z) * (1 - N.smoothstep(37, 44, z));
          const minorFlood = harborGap * (1 - N.smoothstep(27, 40, x)) * 2.2 * surgeIn * recede;
          y = Math.min(y, minorFlood);
          mud = harborGap * 0.35;
        }
      }
    }

    // Zorg dat het water bij rustig weer niet boven de kustvlakte uitsteekt
    if (x > 25 && t < 0.65) {
      y = Math.min(y, -0.5);
    }

    const groundY = this.terrain.getElevationAt(x, z, t);
    const depth = y - groundY;

    return {
      y: y,
      vx: vx,
      mud: N.clamp(mud, 0, 1),
      foam: N.clamp(foam, 0, 1),
      depth: depth,
      submerged: depth > 0.12
    };
  };

  TsunamiOcean.prototype._buildWaterSurface = function () {
    const b = this.terrain.bounds;
    // Watermesh loopt van oceaanrand (-145) tot de voet van de kustheuvels (+98)
    this.waterXMin = b.X_MIN;
    this.waterXMax = 98;
    const width = this.waterXMax - this.waterXMin;
    const depth = b.Z_MAX - b.Z_MIN;
    const segX = 148;
    const segZ = 54;

    const geom = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geom.rotateX(-Math.PI / 2);
    geom.translate((this.waterXMin + this.waterXMax) * 0.5, 0, 0);

    const count = geom.attributes.position.count;
    const colors = new Float32Array(count * 3);
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      bumpMap: this.textures.waterBump,
      bumpScale: 0.32,
      roughness: 0.24,
      metalness: 0.08,
      transparent: true,
      opacity: 0.93,
      side: THREE.DoubleSide
    });

    this.surfaceGeom = geom;
    this.surfaceMat = mat;
    this.surfaceMesh = new THREE.Mesh(geom, mat);
    this.surfaceMesh.receiveShadow = true;
    this.group.add(this.surfaceMesh);
  };

  /**
   * Transparante voorste waterwand (z = +72) die exact aansluit tussen de
   * zeebodem en het bewegende wateroppervlak — kenmerkende museummaquette-doorsnede!
   */
  TsunamiOcean.prototype._buildFrontWaterWall = function () {
    const b = this.terrain.bounds;
    const segX = 128;
    const vertCount = (segX + 1) * 2;
    const positions = new Float32Array(vertCount * 3);
    const colors = new Float32Array(vertCount * 3);
    const indices = [];

    for (let ix = 0; ix < segX; ix++) {
      const topA = ix;
      const topB = ix + 1;
      const botA = segX + 1 + ix;
      const botB = segX + 1 + ix + 1;
      indices.push(topA, botA, topB, topB, botA, botB);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.setIndex(indices);

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.18,
      metalness: 0.05,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    this.frontWallGeom = geom;
    this.frontWallSegX = segX;
    this.frontWallMesh = new THREE.Mesh(geom, mat);
    this.frontWallMesh.renderOrder = 4;
    this.group.add(this.frontWallMesh);

    // Linker waterwand (x = -145)
    const sideSegZ = 40;
    const sPositions = new Float32Array((sideSegZ + 1) * 2 * 3);
    const sIndices = [];
    for (let iz = 0; iz < sideSegZ; iz++) {
      const a = iz;
      const b = iz + 1;
      const c = sideSegZ + 1 + iz;
      const d = sideSegZ + 1 + iz + 1;
      sIndices.push(a, b, c, b, d, c);
    }
    const sGeom = new THREE.BufferGeometry();
    sGeom.setAttribute('position', new THREE.BufferAttribute(sPositions, 3));
    sGeom.setIndex(sIndices);
    const sMat = new THREE.MeshStandardMaterial({
      color: 0x1a4b6b,
      roughness: 0.22,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.leftWallGeom = sGeom;
    this.leftWallSegZ = sideSegZ;
    this.leftWallMesh = new THREE.Mesh(sGeom, sMat);
    this.leftWallMesh.renderOrder = 4;
    this.group.add(this.leftWallMesh);
  };

  /**
   * Opspattend schuim / nevel langs de aanrollende tsunamigolf en zeewering-botsing.
   */
  TsunamiOcean.prototype._buildSprayParticles = function () {
    const count = 240;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);
    const rng = N.createRNG(20110311);

    for (let i = 0; i < count; i++) {
      seeds[i * 3] = rng();
      seeds[i * 3 + 1] = rng();
      seeds[i * 3 + 2] = rng();
      positions[i * 3 + 1] = -999;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      map: this.textures.softParticle,
      color: 0xf4f6f4,
      size: 4.8,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });

    this.sprayGeom = geom;
    this.spraySeeds = seeds;
    this.sprayMat = mat;
    this.sprayPoints = new THREE.Points(geom, mat);
    this.sprayPoints.renderOrder = 6;
    this.group.add(this.sprayPoints);
  };

  /**
   * DART-tsunamiboei & zeebodemsensor (S-net) op open oceaan (x = -34, z = -34):
   * Meet drukveranderingen van een passerende tsunami en seint via satelliet
   * het J-Alert waarschuwingssysteem op land aan.
   */
  TsunamiOcean.prototype._buildDartBuoy = function () {
    const bx = -34;
    const bz = -34;
    const bedY = this.terrain.getElevationAt(bx, bz, 0);

    this.buoyX = bx;
    this.buoyZ = bz;

    // Druksensor op de zeebodem (BPR / S-net knooppunt)
    const sensorGroup = new THREE.Group();
    const sensorBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.6, 1.3, 12),
      new THREE.MeshStandardMaterial({ color: 0x3b444a, roughness: 0.75, metalness: 0.25 })
    );
    const sensorCap = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.4, 0.9, 10),
      new THREE.MeshStandardMaterial({ color: 0xd4a438, roughness: 0.6 })
    );
    sensorCap.position.y = 1.0;
    sensorGroup.add(sensorBase, sensorCap);
    sensorGroup.position.set(bx, bedY + 0.65, bz);
    this.buoySensor = sensorGroup;
    this.group.add(sensorGroup);

    // Akoestische verbindingslijn / kabel tussen zeebodemsensor en oppervlakteboei
    const cablePts = [new THREE.Vector3(bx, bedY + 1.4, bz), new THREE.Vector3(bx, 0, bz)];
    const cableGeom = new THREE.BufferGeometry().setFromPoints(cablePts);
    const cableMat = new THREE.LineDashedMaterial({
      color: 0xe6d3a7,
      dashSize: 1.5,
      gapSize: 1.2,
      transparent: true,
      opacity: 0.72
    });
    this.buoyCable = new THREE.Line(cableGeom, cableMat);
    this.buoyCable.computeLineDistances();
    this.group.add(this.buoyCable);

    // Drijvende geel-witte DART-oppervlakteboei met antennemast
    const buoy = new THREE.Group();
    const floatRing = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 1.8, 1.1, 14),
      new THREE.MeshStandardMaterial({ color: 0xd9a632, roughness: 0.55, metalness: 0.1 })
    );
    floatRing.position.y = 0.2;
    floatRing.castShadow = true;
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.9, 2.8, 8),
      new THREE.MeshStandardMaterial({ color: 0xf0ede5, roughness: 0.65 })
    );
    tower.position.y = 2.0;
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xd94b2b })
    );
    beacon.position.y = 3.6;
    buoy.add(floatRing, tower, beacon);
    buoy.position.set(bx, 0, bz);
    this.buoyGroup = buoy;
    this.buoyBeaconMat = beacon.material;
    this.group.add(buoy);

    // Uitstralende J-Alert / satelliet-signaalringen boven de boei
    this.buoyRings = [];
    for (let i = 0; i < 3; i++) {
      const rg = new THREE.RingGeometry(0.84, 1.0, 32);
      rg.rotateX(-Math.PI / 2);
      const rm = new THREE.MeshBasicMaterial({
        color: 0xd9a632,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });
      const rMesh = new THREE.Mesh(rg, rm);
      rMesh.position.set(bx, 4.2, bz);
      this.group.add(rMesh);
      this.buoyRings.push({ mesh: rMesh, mat: rm, phase: i / 3 });
    }
  };

  TsunamiOcean.prototype.setSeawallHigh = function (isHigh) {
    this.seawallHigh = !!isHigh;
  };

  TsunamiOcean.prototype.update = function (t, animTime) {
    const b = this.terrain.bounds;

    // 1. Scroll subtiele water-bump
    this.textures.waterBump.offset.x = -animTime * 0.04;
    this.textures.waterBump.offset.y = Math.sin(animTime * 0.25) * 0.03;

    // 2. Update 3D-wateroppervlak en kleur (oceaanblauw -> ondiep -> wit schuim -> modderzwart)
    const pos = this.surfaceGeom.attributes.position;
    const col = this.surfaceGeom.attributes.color;
    const count = pos.count;

    for (let i = 0; i < count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const w = this.sampleWave(x, z, t, animTime);
      const groundY = this.terrain.getElevationAt(x, z, t);

      // Verberg het water net onder het terrein op droge delen zodat er geen z-fighting ontstaat
      const finalY = w.depth > 0.08 ? w.y : groundY - 0.55;
      pos.setY(i, finalY);

      // Kleurbepaling
      const shallowT = N.smoothstep(-28, -2, groundY);
      let r = N.lerp(0.09, 0.18, shallowT);
      let g = N.lerp(0.28, 0.43, shallowT);
      let bl = N.lerp(0.41, 0.50, shallowT);

      // Donkere modderige puinstroom aan land en tijdens backwash (historisch zwart-slib water)
      if (w.mud > 0.01) {
        const m = N.clamp(w.mud, 0, 1);
        r = N.lerp(r, 0.055, m);
        g = N.lerp(g, 0.068, m);
        bl = N.lerp(bl, 0.062, m);
      }

      // Helder wit schuim op de brekende voorrand en bij zeewering
      if (w.foam > 0.01) {
        const f = N.clamp(w.foam, 0, 1);
        r = N.lerp(r, 0.92, f);
        g = N.lerp(g, 0.94, f);
        bl = N.lerp(bl, 0.93, f);
      }

      col.setXYZ(i, r, g, bl);
    }

    pos.needsUpdate = true;
    col.needsUpdate = true;
    this.surfaceGeom.computeVertexNormals();

    // 3. Update voorste waterwand (z = +72)
    const fwPos = this.frontWallGeom.attributes.position;
    const fwCol = this.frontWallGeom.attributes.color;
    const segX = this.frontWallSegX;
    const zFront = b.Z_MAX + 0.08;

    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const x = N.lerp(this.waterXMin, this.waterXMax, u);
      const groundY = this.terrain.getElevationAt(x, b.Z_MAX, t);
      const w = this.sampleWave(x, b.Z_MAX, t, animTime);

      const topY = Math.max(groundY, w.y);
      const botY = groundY;

      fwPos.setXYZ(ix, x, topY, zFront);
      fwPos.setXYZ(segX + 1 + ix, x, botY, zFront);

      const mud = w.mud;
      const tr = N.lerp(0.14, 0.18, mud);
      const tg = N.lerp(0.40, 0.20, mud);
      const tb = N.lerp(0.54, 0.18, mud);

      fwCol.setXYZ(ix, tr, tg, tb);
      fwCol.setXYZ(segX + 1 + ix, tr * 0.55, tg * 0.62, tb * 0.68);
    }
    fwPos.needsUpdate = true;
    fwCol.needsUpdate = true;
    this.frontWallGeom.computeVertexNormals();

    // 4. Update linker waterwand (x = -145)
    const lwPos = this.leftWallGeom.attributes.position;
    const sSegZ = this.leftWallSegZ;
    for (let iz = 0; iz <= sSegZ; iz++) {
      const u = iz / sSegZ;
      const z = N.lerp(b.Z_MIN, b.Z_MAX, u);
      const groundY = this.terrain.getElevationAt(b.X_MIN, z, t);
      const w = this.sampleWave(b.X_MIN, z, t, animTime);
      lwPos.setXYZ(iz, b.X_MIN - 0.08, Math.max(groundY, w.y), z);
      lwPos.setXYZ(sSegZ + 1 + iz, b.X_MIN - 0.08, groundY, z);
    }
    lwPos.needsUpdate = true;

    // 5. Update opspattend schuim bij opstuwing en zeewering-overslag (t = 0.55 .. 0.85)
    const sprayVis = N.smoothstep(0.54, 0.62, t) * (1 - N.smoothstep(0.80, 0.88, t));
    this.sprayMat.opacity = sprayVis * 0.62;
    this.sprayPoints.visible = sprayVis > 0.02;

    if (this.sprayPoints.visible) {
      const sPos = this.sprayGeom.attributes.position;
      const seeds = this.spraySeeds;
      const wallX = 27.0;
      // Front-positie van schuimzone
      let frontX = t < 0.66 ? N.lerp(4, 25, (t - 0.54) / 0.12) : N.lerp(25, 68, (t - 0.66) / 0.18);
      if (this.seawallHigh) frontX = Math.min(frontX, wallX - 1.0);

      for (let i = 0; i < seeds.length / 3; i++) {
        const s0 = seeds[i * 3];
        const s1 = seeds[i * 3 + 1];
        const s2 = seeds[i * 3 + 2];
        const cycle = (animTime * (0.9 + s2 * 0.6) + s0) % 1.0;

        const px = frontX + (s0 - 0.5) * 10.0 + (this.seawallHigh ? -cycle * 4.0 : cycle * 5.0);
        const pz = N.lerp(-62, 62, s1);
        const w = this.sampleWave(px, pz, t, animTime);
        const arcY = Math.sin(cycle * Math.PI) * (this.seawallHigh ? 7.5 : 4.5);
        sPos.setXYZ(i, px, Math.max(w.y, 2.0) + arcY, pz);
      }
      sPos.needsUpdate = true;
    }

    // 6. Update DART-tsunamiboei & waarschuwingssignaal (S-net -> J-Alert)
    if (this.buoyGroup) {
      const bw = this.sampleWave(this.buoyX, this.buoyZ, t, animTime);
      const bedY = this.terrain.getElevationAt(this.buoyX, this.buoyZ, t);
      this.buoySensor.position.y = bedY + 0.65;
      this.buoyGroup.position.set(this.buoyX, bw.y, this.buoyZ);
      this.buoyGroup.rotation.z = Math.sin(animTime * 2.1) * 0.14;
      this.buoyGroup.rotation.x = Math.cos(animTime * 1.7) * 0.10;

      const cPos = this.buoyCable.geometry.attributes.position;
      cPos.setY(0, bedY + 1.4);
      cPos.setY(1, bw.y);
      cPos.needsUpdate = true;
      this.buoyCable.computeLineDistances();

      // Actief waarschuwingssignaal vanaf de zeebeving tot na opstuwing (en in Preventie-stand altijd subtiel zichtbaar)
      const alertActive = (t >= 0.18 && t <= 0.66) || this.seawallHigh;
      const strongPulse = t >= 0.18 && t <= 0.66;
      const blink = Math.sin(animTime * (strongPulse ? 9.0 : 3.0)) > 0;
      this.buoyBeaconMat.color.setHex(strongPulse ? (blink ? 0xff4b2b : 0xffc857) : 0xd9a632);

      for (let i = 0; i < this.buoyRings.length; i++) {
        const r = this.buoyRings[i];
        r.mesh.visible = alertActive;
        if (alertActive) {
          const cycle = (animTime * (strongPulse ? 0.75 : 0.38) + r.phase) % 1.0;
          const rad = 2.0 + cycle * (strongPulse ? 22.0 : 12.0);
          r.mesh.position.set(this.buoyX, bw.y + 3.8 + cycle * 4.5, this.buoyZ);
          r.mesh.scale.set(rad, 1, rad);
          r.mat.opacity = (1 - cycle) * (strongPulse ? 0.72 : 0.36);
        }
      }
    }
  };

  global.TsunamiOcean = TsunamiOcean;
})(window);
