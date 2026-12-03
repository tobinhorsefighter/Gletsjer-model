/* ==========================================================================
   js/rockfall.js — 3D instortende rotsblokken, puinhelling (Fase 4),
   vergruizing & afvoer van puin (Fase 5) en stofwolken bij klifinstorting.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.CoastNoise;

  /**
   * Maakt een realistisch, hoekig, geologisch gevormd 3D-rotsblok
   * zonder simpele blokjes of gladde bollen.
   */
  function createAngularRockGeometry(seed) {
    const geom = new THREE.DodecahedronGeometry(0.95, 1);
    const pos = geom.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);

      const n1 = N.noise2D(vx * 1.8 + seed * 3.1, vz * 1.8 - seed * 1.7);
      const n2 = N.noise2D(vy * 2.3 + seed, vx * 1.9 + vz * 1.2);
      const factor = 0.78 + n1 * 0.24 + n2 * 0.16;

      // Licht afgeplatte sedimentaire breukvorm (klifblokken breken langs laagvlakken)
      pos.setXYZ(i, vx * factor * 1.15, vy * factor * 0.78, vz * factor * 1.05);
    }

    geom.computeVertexNormals();
    return geom;
  }

  function RockfallSystem(scene, terrain, ocean, textures) {
    this.scene = scene;
    this.terrain = terrain;
    this.ocean = ocean;
    this.textures = textures;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.lastProgress = 0;
    this.boulders = [];

    this._buildBoulders();
    this._buildDustParticles();
  }

  RockfallSystem.prototype._buildBoulders = function () {
    const rng = N.createRNG(77421);
    const zones = global.CoastTerrain.COLLAPSE_ZONES;

    // 3 hoekige rotsvarianten via InstancedMesh -> 90 blokken in slechts 3 draw calls
    this.variantCount = 3;
    const bouldersPerZone = 30;
    const totalBoulders = zones.length * bouldersPerZone;
    const perVariant = Math.ceil(totalBoulders / this.variantCount);

    this.meshes = [];
    const baseMat = new THREE.MeshStandardMaterial({
      map: this.textures.rockMap,
      color: 0xffffff,
      roughness: 0.87,
      metalness: 0.02
    });

    for (let v = 0; v < this.variantCount; v++) {
      const geom = createAngularRockGeometry(v + 1.5);
      const mesh = new THREE.InstancedMesh(geom, baseMat, perVariant);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.meshes.push({ mesh: mesh, count: 0 });
    }

    const color = new THREE.Color();

    for (let zi = 0; zi < zones.length; zi++) {
      const zone = zones[zi];

      for (let k = 0; k < bouldersPerZone; k++) {
        const variantIdx = (zi * bouldersPerZone + k) % this.variantCount;
        const instanceIdx = this.meshes[variantIdx].count++;

        // Positie langs de breedte van de instortingssectie
        const localFrac = (rng() - 0.5) * 1.65;
        const zStart = zone.zCenter + localFrac * (zone.halfWidth * 0.92);
        const initX = this.terrain.getInitialCoastX(zStart);
        const topY = this.terrain.getLandElevation(initX + 2.0, zStart);

        // Startpositie hoog in de overhangende klifwand
        const xStart = initX + 0.6 + rng() * (zone.retreatStep * 0.72);
        const yStart = N.lerp(4.0, topY - 0.8, rng());

        // Landingspositie in een realistische, opgestapelde puinhelling aan de klifvoet
        const pileSpread = rng();
        const xRest = initX + zone.retreatStep - 0.9 - pileSpread * 5.4;
        const zRest = zStart + (rng() - 0.5) * 2.8;
        // Blokken dichter bij de nieuwe klifwand stapelen iets hoger op (talus-kegel)
        const pileHeight = (1.0 - pileSpread) * 2.3 + rng() * 0.9;
        const yRest = 0.25 + pileHeight;

        // Grootte: mix van grote hoekige blokken en kleinere brokstukken
        const baseScale = 0.42 + Math.pow(rng(), 1.35) * 1.45;

        // Tijdstip binnen de instortingsfase waarop dit specifieke blok losbreekt
        const stagger = rng();
        const triggerP = N.lerp(zone.triggerStart, zone.triggerEnd, stagger * 0.88);

        // Waar het blok naartoe afgevoerd wordt in Fase 5 (zeewaarts + kuststroming)
        const driftX = -6.5 - rng() * 11.0;
        const driftZ = 4.5 + rng() * 12.0;

        // Natuurlijke kalksteen- / zandsteentint per blok
        const shade = 0.72 + rng() * 0.22;
        color.setRGB(shade * 0.95, shade * 0.91, shade * 0.81);
        this.meshes[variantIdx].mesh.setColorAt(instanceIdx, color);

        this.boulders.push({
          variantIdx: variantIdx,
          instanceIdx: instanceIdx,
          zoneId: zone.id,
          triggerP: triggerP,
          xStart: xStart,
          yStart: yStart,
          zStart: zStart,
          xRest: xRest,
          yRest: yRest,
          zRest: zRest,
          baseScale: baseScale,
          driftX: driftX,
          driftZ: driftZ,
          // Fysica-animatietoestand voor zichtbaar vallen
          fallAge: -1,         // < 0 betekent nog niet gevallen
          fallDuration: 0.95 + rng() * 0.55,
          spinX: (rng() - 0.5) * 5.2,
          spinY: (rng() - 0.5) * 4.4,
          spinZ: (rng() - 0.5) * 5.2,
          restRotX: rng() * Math.PI * 2,
          restRotY: rng() * Math.PI * 2,
          restRotZ: rng() * Math.PI * 2,
          splashed: false,
          dustEmitted: false,
          // Houdt bij of een heel klein reststeentje overblijft in Fase 6
          survivesAsCobble: rng() < 0.16
        });
      }
    }

    for (let v = 0; v < this.variantCount; v++) {
      if (this.meshes[v].mesh.instanceColor) {
        this.meshes[v].mesh.instanceColor.needsUpdate = true;
      }
    }
  };

  /**
   * Subtiel stofwolk-deeltjessysteem bij het afbreken en neerkomen van klifblokken in Fase 4.
   */
  RockfallSystem.prototype._buildDustParticles = function () {
    const count = 140;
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
      size: 3.1,
      map: this.textures.sprayMap,
      color: 0xd6ccb8,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      sizeAttenuation: true
    });

    this.dustGeom = geom;
    this.dustPoints = new THREE.Points(geom, mat);
    this.dustPoints.frustumCulled = false;
    this.dustCursor = 0;
    this.group.add(this.dustPoints);
  };

  RockfallSystem.prototype._emitDust = function (x, y, z) {
    const pos = this.dustGeom.attributes.position.array;
    for (let k = 0; k < 4; k++) {
      const i = this.dustCursor;
      this.dustCursor = (this.dustCursor + 1) % this.dustCount;

      pos[i * 3] = x + (Math.random() - 0.5) * 1.4;
      pos[i * 3 + 1] = y + (Math.random() - 0.5) * 1.0;
      pos[i * 3 + 2] = z + (Math.random() - 0.5) * 1.4;

      this.dustVel[i * 3] = -0.6 - Math.random() * 1.1;
      this.dustVel[i * 3 + 1] = 0.4 + Math.random() * 1.2;
      this.dustVel[i * 3 + 2] = (Math.random() - 0.5) * 0.9;

      this.dustLife[i] = 0;
      this.dustMaxLife[i] = 1.2 + Math.random() * 0.9;
    }
  };

  /**
   * Start de val-animatie opnieuw wanneer de gebruiker direct naar Fase 4 klikt,
   * zodat leerlingen de vallende rotsblokken altijd direct in actie zien.
   */
  RockfallSystem.prototype.replayCollapseAnimation = function () {
    for (let i = 0; i < this.boulders.length; i++) {
      const b = this.boulders[i];
      // Kleine spreiding in tijd zodat blokken in realistische golven naar beneden storten
      const delay = (b.triggerP - 3.12) * 1.8;
      b.fallAge = -Math.max(0, delay);
      b.splashed = false;
      b.dustEmitted = false;
    }
  };

  /**
   * Werkt alle vallende rotsblokken, puinhelling en puinafvoer bij.
   */
  RockfallSystem.prototype.update = function (dt, progress) {
    const safeDt = Math.min(dt, 0.05);
    const dummy = new THREE.Object3D();

    // Detecteer grote sprong rechtstreeks naar Fase 4 (bijv. klik op stap 4)
    const jumpedIntoCollapse =
      this.lastProgress < 3.1 && progress >= 3.35 && progress <= 4.15;
    if (jumpedIntoCollapse) {
      this.replayCollapseAnimation();
    }

    // Hoeveel puin er in Fase 5 al is vergruisd en afgevoerd (0 = volledige puinhoop, 1 = weg)
    const removalProgress = N.smoothstep(4.02, 5.18, progress);

    for (let i = 0; i < this.boulders.length; i++) {
      const b = this.boulders[i];

      // Voor Fase 4 (of vóór dit blok aan de beurt is): verborgen in de intacte klif
      if (progress < b.triggerP) {
        b.fallAge = -1;
        b.splashed = false;
        b.dustEmitted = false;

        dummy.position.set(0, -60, 0);
        dummy.scale.setScalar(0.0001);
        dummy.updateMatrix();
        this.meshes[b.variantIdx].mesh.setMatrixAt(b.instanceIdx, dummy.matrix);
        continue;
      }

      // Als we voorbij Fase 4.15 zijn gesprongen (bijv. direct naar Fase 5 of 6),
      // zet het blok direct op zijn gelande positie zonder te vallen.
      if (progress > 4.2 && b.fallAge < b.fallDuration) {
        b.fallAge = b.fallDuration;
        b.splashed = true;
        b.dustEmitted = true;
      } else {
        // Activeer de val als het blok net zijn trigger passeert
        if (b.fallAge === -1) {
          b.fallAge = 0;
        } else {
          b.fallAge += safeDt;
        }
      }

      // Wacht op eventuele korte stagger-delay (bij direct klikken op Fase 4)
      if (b.fallAge < 0) {
        dummy.position.set(0, -60, 0);
        dummy.scale.setScalar(0.0001);
        dummy.updateMatrix();
        this.meshes[b.variantIdx].mesh.setMatrixAt(b.instanceIdx, dummy.matrix);
        continue;
      }

      let x = b.xRest;
      let y = b.yRest;
      let z = b.zRest;
      let rx = b.restRotX;
      let ry = b.restRotY;
      let rz = b.restRotZ;
      let scale = b.baseScale;

      if (b.fallAge < b.fallDuration) {
        // --- ACTIEVE VAL-ANIMATIE MET ZWAARTEKRACHT EN STUITER ---
        const u = b.fallAge / b.fallDuration; // 0..1

        if (!b.dustEmitted && u > 0.05) {
          b.dustEmitted = true;
          this._emitDust(b.xStart, b.yStart, b.zStart);
        }

        // Horizontale beweging van overhang naar landingsplek
        x = N.lerp(b.xStart, b.xRest, Math.pow(u, 0.85));
        z = N.lerp(b.zStart, b.zRest, u);

        // Kwadratische zwaartekrachtval (0..0.76) gevolgd door realistische korte stuiter (0.76..1.0)
        if (u < 0.76) {
          const fu = u / 0.76;
          y = N.lerp(b.yStart, b.yRest, fu * fu);
        } else {
          if (!b.splashed) {
            b.splashed = true;
            this._emitDust(b.xRest, b.yRest + 0.4, b.zRest);
            if (b.yRest < 1.8 && this.ocean) {
              this.ocean.triggerSplash(b.xRest - 0.5, b.zRest, b.baseScale);
            }
          }
          const bu = (u - 0.76) / 0.24;
          const bounce = Math.sin(bu * Math.PI) * 0.95 * b.baseScale;
          y = b.yRest + bounce;
        }

        // Tuimelende rotatie tijdens het vallen
        const spinT = b.fallAge;
        rx = b.restRotX + (1.0 - u) * b.spinX * spinT;
        ry = b.restRotY + (1.0 - u) * b.spinY * spinT;
        rz = b.restRotZ + (1.0 - u) * b.spinZ * spinT;
      } else if (removalProgress > 0.001) {
        // --- FASE 5: VERGRUIZING EN AFVOER VAN PUIN DOOR GOLVEN & STROMING ---
        // Kleinere stenen spoelen eerder weg dan de grootste rotsblokken
        const sizeResistance = N.clamp((b.baseScale - 0.4) / 1.4, 0, 1);
        const localRemoval = N.smoothstep(
          sizeResistance * 0.35,
          0.65 + sizeResistance * 0.35,
          removalProgress
        );

        // Stenen rollen zeewaarts en met de kuststroming mee en zakken dieper in de branding
        x = b.xRest + b.driftX * Math.pow(localRemoval, 1.35);
        z = b.zRest + b.driftZ * Math.pow(localRemoval, 1.2);
        y = N.lerp(b.yRest, -0.45, Math.pow(localRemoval, 0.85));

        // Rollende beweging door golfslag
        rx += localRemoval * 3.5;
        rz += localRemoval * 2.8;

        if (b.survivesAsCobble) {
          // Enkele afgeronde restkeien blijven klein achter op het brandingsplatform
          scale = b.baseScale * N.lerp(1.0, 0.28, localRemoval);
        } else {
          scale = b.baseScale * (1.0 - localRemoval);
        }
      }

      if (scale < 0.04) {
        dummy.position.set(0, -60, 0);
        dummy.scale.setScalar(0.0001);
      } else {
        dummy.position.set(x, y, z);
        dummy.rotation.set(rx, ry, rz);
        // Tijdens fase 5 slijten blokken iets vlakker/ronder af
        const flatten = removalProgress > 0.01 ? (1.0 - removalProgress * 0.22) : 1.0;
        dummy.scale.set(scale, scale * flatten, scale);
      }

      dummy.updateMatrix();
      this.meshes[b.variantIdx].mesh.setMatrixAt(b.instanceIdx, dummy.matrix);
    }

    for (let v = 0; v < this.variantCount; v++) {
      this.meshes[v].mesh.instanceMatrix.needsUpdate = true;
    }

    // Update stofwolk-deeltjes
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
      this.dustVel[i * 3 + 1] *= 0.96;
    }
    if (dustActive) {
      this.dustGeom.attributes.position.needsUpdate = true;
    }

    this.lastProgress = progress;
  };

  global.RockfallSystem = RockfallSystem;
})(window);
