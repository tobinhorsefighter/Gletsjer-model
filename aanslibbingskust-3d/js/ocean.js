/* ==========================================================================
   js/ocean.js — Atlantische Oceaan met rollende oceaangolven, dynamische
   branding, ondiep-water kleurovergang, zandbank-turkoois en fijn opspattend
   zeeschuim.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.DuneNoise;

  // Gedetailleerde kustzee (beweegt mee met het strand over alle 7 fasen)
  const X_MIN = -145;
  const X_MAX = 4;
  const Z_MIN = -220;
  const Z_MAX = 220;

  const NX = 84;
  const NZ = 92;

  function AtlanticOcean(scene, terrain, textures) {
    this.scene = scene;
    this.terrain = terrain;
    this.textures = textures;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.time = 0;
    this.lastProgress = -1;
    this.shoreByRow = new Float32Array(NZ + 1);
    this.barByRow = new Float32Array(NZ + 1);
    this.barWidthByRow = new Float32Array(NZ + 1);
    this.barStrengthByRow = new Float32Array(NZ + 1);

    this._buildNearOceanMesh();
    this._buildFarOceanMesh();
    this._buildSurfMistParticles();
  }

  /**
   * Geanimeerd PBR-wateroppervlak langs de kust met realistische golven,
   * schuimbanden en ondiepe Atlantische kleurgradiënt.
   */
  AtlanticOcean.prototype._buildNearOceanMesh = function () {
    const geom = new THREE.PlaneGeometry(X_MAX - X_MIN, Z_MAX - Z_MIN, NX, NZ);
    geom.rotateX(-Math.PI / 2);

    const pos = geom.attributes.position;
    const count = pos.count;
    const baseX = new Float32Array(count);
    const baseZ = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const xOff = (X_MIN + X_MAX) * 0.5;
    const zOff = (Z_MIN + Z_MAX) * 0.5;

    for (let i = 0; i < count; i++) {
      const wx = pos.getX(i) + xOff;
      const wz = pos.getZ(i) + zOff;
      pos.setXYZ(i, wx, 0, wz);
      baseX[i] = wx;
      baseZ[i] = wz;
      colors[i * 3] = 0.12;
      colors[i * 3 + 1] = 0.30;
      colors[i * 3 + 2] = 0.40;
    }

    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const waterBump = this.textures.waterBump;
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      bumpMap: waterBump,
      bumpScale: 0.16,
      roughness: 0.22,
      metalness: 0.09,
      transparent: true,
      opacity: 0.93
    });

    this.waterGeom = geom;
    this.waterMat = mat;
    this.baseX = baseX;
    this.baseZ = baseZ;
    this.waterMesh = new THREE.Mesh(geom, mat);
    this.waterMesh.receiveShadow = true;
    this.group.add(this.waterMesh);
  };

  /**
   * Uitgestrekte Atlantische horizon aan de west-, noord- en zuidzijde
   * zodat de oceaan naadloos oplost in de atmosferische mist.
   */
  AtlanticOcean.prototype._buildFarOceanMesh = function () {
    const farMat = new THREE.MeshStandardMaterial({
      color: 0x1a4860,
      bumpMap: this.textures.waterBump,
      bumpScale: 0.10,
      roughness: 0.28,
      metalness: 0.08
    });

    // Diepe oceaan richting het westen
    const westGeom = new THREE.PlaneGeometry(460, 1040);
    westGeom.rotateX(-Math.PI / 2);
    const westMesh = new THREE.Mesh(westGeom, farMat);
    westMesh.position.set(X_MIN - 228, -0.02, 0);
    this.group.add(westMesh);

    // Noordelijke en zuidelijke oceaanvoortzetting
    const flankGeom = new THREE.PlaneGeometry(210, 340);
    flankGeom.rotateX(-Math.PI / 2);

    const northSea = new THREE.Mesh(flankGeom, farMat);
    northSea.position.set(-138, -0.02, Z_MIN - 168);
    this.group.add(northSea);

    const southSea = new THREE.Mesh(flankGeom, farMat);
    southSea.position.set(-138, -0.02, Z_MAX + 168);
    this.group.add(southSea);
  };

  /**
   * Fijne, rustige zeespray-nevel langs de brekende branding.
   */
  AtlanticOcean.prototype._buildSurfMistParticles = function () {
    const count = 260;
    this.mistCount = count;
    const positions = new Float32Array(count * 3);
    this.mistMeta = [];
    const rng = N.createRNG(77312);

    for (let i = 0; i < count; i++) {
      const z = N.lerp(-165, 165, rng());
      this.mistMeta.push({
        z: z,
        phase: rng(),
        speed: 0.22 + rng() * 0.20,
        offsetX: (rng() - 0.5) * 6.5,
        height: 0.45 + rng() * 1.1
      });
      positions[i * 3] = -35;
      positions[i * 3 + 1] = 0.5;
      positions[i * 3 + 2] = z;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      size: 2.3,
      map: this.textures.softParticle,
      color: 0xeef5f9,
      transparent: true,
      opacity: 0.30,
      depthWrite: false,
      sizeAttenuation: true
    });

    this.mistGeom = geom;
    this.mistPoints = new THREE.Points(geom, mat);
    this.mistPoints.frustumCulled = false;
    this.group.add(this.mistPoints);
  };

  AtlanticOcean.prototype._refreshShoreCache = function (progress) {
    if (Math.abs(progress - this.lastProgress) < 0.001) return;
    this.lastProgress = progress;

    for (let iz = 0; iz <= NZ; iz++) {
      const z = N.lerp(Z_MIN, Z_MAX, iz / NZ);
      const prof = this.terrain.getProfileAt(z, progress);
      this.shoreByRow[iz] = prof.shorelineX;
      this.barByRow[iz] = prof.sandbarX;
      this.barWidthByRow[iz] = prof.sandbarWidth;
      this.barStrengthByRow[iz] = prof.sandbarFactor;
    }
  };

  AtlanticOcean.prototype.update = function (dt, progress) {
    const safeDt = Math.min(dt, 0.05);
    this.time += safeDt;
    this._refreshShoreCache(progress);

    // Subtiele animatie van micro-rimpeltextuur richting de kust (ZW-wind)
    this.textures.waterBump.offset.x -= safeDt * 0.032;
    this.textures.waterBump.offset.y -= safeDt * 0.018;

    const posAttr = this.waterGeom.attributes.position;
    const colAttr = this.waterGeom.attributes.color;
    const pos = posAttr.array;
    const col = colAttr.array;

    const cols = NX + 1;
    const t = this.time;

    // Atlantisch kleurenpalet in LINEAIRE RGB (diep oceaanblauw -> ondiep zeegroen -> wit brandingsschuim)
    const deepR = 0.015, deepG = 0.068, deepB = 0.135;
    const midR = 0.028, midG = 0.135, midB = 0.205;
    const shallowR = 0.085, shallowG = 0.255, shallowB = 0.285;
    const sedimentR = 0.22, sedimentG = 0.26, sedimentB = 0.20;
    const foamR = 0.86, foamG = 0.90, foamB = 0.94;

    // Extra sedimentpluim in water tijdens Fase 2-3 (hoge aanvoer)
    const sedVisibility =
      N.smoothstep(0.4, 1.3, progress) * (1.0 - N.smoothstep(2.4, 3.8, progress)) * 0.55 +
      0.16;

    for (let iz = 0; iz <= NZ; iz++) {
      const shoreX = this.shoreByRow[iz];
      const barX = this.barByRow[iz];
      const barW = this.barWidthByRow[iz];
      const barStr = this.barStrengthByRow[iz];

      for (let ix = 0; ix <= NX; ix++) {
        const idx = iz * cols + ix;
        const bx = this.baseX[idx];
        const bz = this.baseZ[idx];

        // Afstand tot kustlijn (>0 op zee, <0 op/onder strand)
        const distSea = shoreX - bx;
        const barDist = Math.abs(bx - barX);

        // Golfdemping in de luwtegeul achter de zandbank (natuurlijke golfbreker!)
        const inLeeChannel =
          barStr > 0.15 && bx > barX + barW * 0.4 && bx < shoreX - 2.0
            ? barStr * N.smoothstep(barX + barW * 0.3, barX + barW * 1.1, bx) * 0.42
            : 0.0;

        // Rollende Atlantische deining vanuit het WZW richting de kust (+X, licht -Z)
        const swellPhase1 = bx * 0.16 - t * 1.35 + bz * 0.025 + Math.sin(bz * 0.04) * 0.7;
        const swellPhase2 = bx * 0.31 - t * 2.05 - bz * 0.032;
        const swellPhase3 = bx * 0.08 - t * 0.78 + bz * 0.015;

        const w1 = Math.sin(swellPhase1);
        const w2 = Math.sin(swellPhase2) * 0.38;
        const w3 = Math.sin(swellPhase3) * 0.45;

        // Golven worden hoger en steiler bij ondiep water (shoaling) en lopen zacht uit op het strand (swash)
        const shoal = N.smoothstep(55.0, 6.0, distSea) * N.smoothstep(-3.0, 2.5, distSea);
        const swashDecay = N.smoothstep(-4.8, 3.5, distSea);
        // Rustiger golven over het droge midden van de zandbank zodat het zand strak boven water uitsteekt
        const barDamp = 1.0 - N.smoothstep(barW * 1.1, barW * 0.35, barDist) * barStr * 0.65;
        const waveH = (w1 * 0.36 + w2 * 0.16 + w3 * 0.18) * (0.65 + shoal * 0.65) * swashDecay * (1.0 - inLeeChannel) * barDamp;

        // Oplopende golf (swash) op het natte strand
        const swashWave = Math.sin(t * 1.18 + bz * 0.035) * 0.5 + 0.5;
        const waterY = distSea < -2.5 ? -0.35 : (0.14 + waveH + swashWave * 0.14 * N.smoothstep(8.0, 0.0, distSea));

        pos[idx * 3 + 1] = waterY;

        // Waterkleur: diep Atlantisch -> ondiep kustwater -> helder ondiep zeegroen rond de zandbank
        const midT = N.smoothstep(95.0, 26.0, distSea);
        const shallowT = N.smoothstep(28.0, 1.5, distSea);

        let r = N.lerp(deepR, midR, midT);
        let g = N.lerp(deepG, midG, midT);
        let b = N.lerp(deepB, midB, midT);

        r = N.lerp(r, shallowR, shallowT);
        g = N.lerp(g, shallowG, shallowT);
        b = N.lerp(b, shallowB, shallowT);

        // Ondiep licht-turkoois kustwater rondom de zandbank (Banc d'Arguin)
        const barShoal = N.smoothstep(barW + 20.0, barW * 0.45, barDist) * barStr;
        if (barShoal > 0.01) {
          r = N.lerp(r, shallowR + 0.09, barShoal * 0.78);
          g = N.lerp(g, shallowG + 0.09, barShoal * 0.78);
          b = N.lerp(b, shallowB + 0.05, barShoal * 0.78);
        }

        // Subtiele troebele sedimentband vlak voor de kust
        const sedBand = N.smoothstep(34.0, 6.0, distSea) * N.smoothstep(-1.0, 5.0, distSea) * sedVisibility;
        r = N.lerp(r, sedimentR, sedBand * 0.55);
        g = N.lerp(g, sedimentG, sedBand * 0.55);
        b = N.lerp(b, sedimentB, sedBand * 0.55);

        // Dynamische branding: meerdere witte schuimbanden die richting het strand rollen
        const surfWave1 = Math.sin(distSea * 0.44 + t * 1.55 + Math.sin(bz * 0.055) * 1.1);
        const surfBand1 =
          N.smoothstep(0.55, 0.94, surfWave1) *
          N.smoothstep(24.0, 4.0, distSea) *
          N.smoothstep(-2.0, 1.5, distSea);

        // Vaste schuimrand direct op de waterlijn (swash line)
        const shoreEdge =
          N.smoothstep(5.5, 0.4, Math.abs(distSea - (swashWave * 2.4 - 0.6))) * 0.88;

        // Witte branding en schuimring rondom de droogvallende zandbank (sterkst aan de zeezijde!)
        const seaSideBoost = bx < barX ? 1.0 : 0.62;
        const barRimDist = Math.abs(barDist - barW * (0.72 + barStr * 0.16));
        const barRimFoam =
          N.smoothstep(5.2, 0.4, barRimDist) *
          N.smoothstep(0.20, 0.55, barStr) *
          (0.68 + 0.25 * swashWave) *
          seaSideBoost;
        const barBreaker =
          N.smoothstep(barW + 10.0, barW * 0.4, barDist) *
          barStr *
          N.smoothstep(0.56, 0.94, w1) *
          0.62 *
          seaSideBoost;

        const foam = N.clamp(Math.max(shoreEdge, surfBand1 * 0.85, barRimFoam, barBreaker), 0, 0.94);

        col[idx * 3] = N.lerp(r, foamR, foam);
        col[idx * 3 + 1] = N.lerp(g, foamG, foam);
        col[idx * 3 + 2] = N.lerp(b, foamB, foam);
      }
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    this.waterGeom.computeVertexNormals();

    // Update subtiele zeespray-nevel langs de branding
    const mPos = this.mistGeom.attributes.position.array;
    for (let i = 0; i < this.mistCount; i++) {
      const m = this.mistMeta[i];
      const life = (m.phase + t * m.speed) % 1.0;
      const iz = N.clamp(Math.round(((m.z - Z_MIN) / (Z_MAX - Z_MIN)) * NZ), 0, NZ);
      const sx = this.shoreByRow[iz];
      mPos[i * 3] = sx - 4.0 + m.offsetX + life * 8.5;
      mPos[i * 3 + 1] = 0.25 + Math.sin(life * Math.PI) * m.height;
      mPos[i * 3 + 2] = m.z - life * 3.0;
    }
    this.mistGeom.attributes.position.needsUpdate = true;
  };

  global.AtlanticOcean = AtlanticOcean;
})(window);
