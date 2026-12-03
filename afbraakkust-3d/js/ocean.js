/* ==========================================================================
   js/ocean.js — 3D-zee met rollende golven, brandingsschuim, opspattend water
   (spray-deeltjes) en sedimentafvoer in Fase 5.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.CoastNoise;

  const X_MIN = -52;
  const X_MAX = 23; // Reikt ver genoeg landinwaarts zodat zee mee opschuift tot Fase 6
  const Z_MIN = -44;
  const Z_MAX = 44;

  const NX = 76;
  const NZ = 64;

  function OceanSystem(scene, terrain, textures) {
    this.scene = scene;
    this.terrain = terrain;
    this.textures = textures;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.time = 0;
    this.lastCliffCacheProgress = -1;
    this.cliffFootByRow = new Float32Array(NZ + 1);
    this.cliffNotchByRow = new Float32Array(NZ + 1);

    this._buildWaterMesh();
    this._buildWaterSideSkirt();
    this._buildSprayParticles();
    this._buildSedimentParticles();
  }

  /**
   * Bouwt het geanimeerde 3D-wateroppervlak met vertexkleuren voor diepte,
   * schuimbanden en troebel sediment in Fase 5.
   */
  OceanSystem.prototype._buildWaterMesh = function () {
    const geom = new THREE.PlaneGeometry(X_MAX - X_MIN, Z_MAX - Z_MIN, NX, NZ);
    geom.rotateX(-Math.PI / 2);

    const pos = geom.attributes.position;
    const count = pos.count;
    const baseX = new Float32Array(count);
    const baseZ = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const xOffset = (X_MIN + X_MAX) * 0.5;
    const zOffset = (Z_MIN + Z_MAX) * 0.5;

    for (let i = 0; i < count; i++) {
      const wx = pos.getX(i) + xOffset;
      const wz = pos.getZ(i) + zOffset;
      pos.setXYZ(i, wx, 0, wz);
      baseX[i] = wx;
      baseZ[i] = wz;
      colors[i * 3] = 0.16;
      colors[i * 3 + 1] = 0.34;
      colors[i * 3 + 2] = 0.42;
    }

    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.24,
      metalness: 0.08,
      transparent: true,
      opacity: 0.91
    });

    this.waterGeom = geom;
    this.baseX = baseX;
    this.baseZ = baseZ;
    this.waterMesh = new THREE.Mesh(geom, mat);
    this.waterMesh.receiveShadow = true;
    this.group.add(this.waterMesh);
  };

  /**
   * Subtiele zijkanten van het waterblok aan de open-zeezijde en kopse kanten
   * zodat het watervolume netjes aansluit bij de geologische blokranden.
   */
  OceanSystem.prototype._buildWaterSideSkirt = function () {
    const skirtMat = new THREE.MeshStandardMaterial({
      color: 0x1d4354,
      roughness: 0.35,
      metalness: 0.05,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide
    });

    // Zee-voorwand (bij X_MIN)
    const frontGeom = new THREE.PlaneGeometry(Z_MAX - Z_MIN, 7.2);
    frontGeom.rotateY(-Math.PI / 2);
    const frontMesh = new THREE.Mesh(frontGeom, skirtMat);
    frontMesh.position.set(X_MIN, -3.6, 0);
    this.group.add(frontMesh);
  };

  /**
   * Deeltjessysteem voor opspattend water (spray) wanneer golven tegen de klifvoet
   * of in de brandingsnis slaan, én bij rotsplonzen tijdens Fase 4.
   */
  OceanSystem.prototype._buildSprayParticles = function () {
    const count = 420;
    this.sprayCount = count;

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    this.sprayVel = new Float32Array(count * 3);
    this.sprayLife = new Float32Array(count);
    this.sprayMaxLife = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = 0;
      positions[i * 3 + 1] = -30;
      positions[i * 3 + 2] = 0;
      colors[i * 3] = 0.95;
      colors[i * 3 + 1] = 0.98;
      colors[i * 3 + 2] = 1.0;
      this.sprayLife[i] = 99;
      this.sprayMaxLife[i] = 1;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 1.05,
      map: this.textures.sprayMap,
      vertexColors: true,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      sizeAttenuation: true
    });

    this.sprayGeom = geom;
    this.sprayPoints = new THREE.Points(geom, mat);
    this.sprayPoints.frustumCulled = false;
    this.sprayCursor = 0;
    this.group.add(this.sprayPoints);
  };

  /**
   * Deeltjessysteem voor afgevoerd sediment & fijne kiezels in Fase 5
   * (zichtbaar meegevoerd door terugstroom en kuststroming langs de kust).
   */
  OceanSystem.prototype._buildSedimentParticles = function () {
    const count = 220;
    this.sedCount = count;

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    this.sedMeta = [];
    const rng = N.createRNG(55123);

    for (let i = 0; i < count; i++) {
      const z = N.lerp(-34, 34, rng());
      const phase = rng();
      const speed = 0.16 + rng() * 0.18;
      const lateralDrift = 0.4 + rng() * 0.7;
      this.sedMeta.push({
        zOrigin: z,
        phase: phase,
        speed: speed,
        lateralDrift: lateralDrift,
        seaReach: 5.5 + rng() * 14.0
      });

      positions[i * 3] = 0;
      positions[i * 3 + 1] = -20;
      positions[i * 3 + 2] = z;

      // Zand- en kalksteen-sedimenttint
      const shade = 0.85 + rng() * 0.25;
      colors[i * 3] = 0.74 * shade;
      colors[i * 3 + 1] = 0.67 * shade;
      colors[i * 3 + 2] = 0.52 * shade;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 1.35,
      map: this.textures.sprayMap,
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      sizeAttenuation: true
    });

    this.sedGeom = geom;
    this.sedMat = mat;
    this.sedPoints = new THREE.Points(geom, mat);
    this.sedPoints.frustumCulled = false;
    this.group.add(this.sedPoints);
  };

  /**
   * Laat een korte waterplons (extra spraydeeltjes) omhoog spatten, bijv. wanneer
   * een rotsblok in Fase 4 in de branding valt.
   */
  OceanSystem.prototype.triggerSplash = function (x, z, intensity) {
    const count = Math.min(28, Math.round(10 + intensity * 14));
    const pos = this.sprayGeom.attributes.position.array;

    for (let k = 0; k < count; k++) {
      const i = this.sprayCursor;
      this.sprayCursor = (this.sprayCursor + 1) % this.sprayCount;

      const angle = Math.random() * Math.PI * 2;
      const spread = (0.6 + Math.random() * 1.4) * intensity;

      pos[i * 3] = x + (Math.random() - 0.5) * 1.4;
      pos[i * 3 + 1] = 0.35 + Math.random() * 0.4;
      pos[i * 3 + 2] = z + (Math.random() - 0.5) * 1.4;

      this.sprayVel[i * 3] = Math.cos(angle) * spread - 1.1;
      this.sprayVel[i * 3 + 1] = 3.2 + Math.random() * 4.8 * intensity;
      this.sprayVel[i * 3 + 2] = Math.sin(angle) * spread;

      this.sprayLife[i] = 0;
      this.sprayMaxLife[i] = 0.65 + Math.random() * 0.55;
    }
  };

  /**
   * Cached de huidige klifvoetpositie per Z-rij van het waterrooster.
   */
  OceanSystem.prototype._refreshCliffCache = function (progress) {
    if (Math.abs(progress - this.lastCliffCacheProgress) < 0.001) return;
    this.lastCliffCacheProgress = progress;

    for (let iz = 0; iz <= NZ; iz++) {
      const z = N.lerp(Z_MIN, Z_MAX, iz / NZ);
      const st = this.terrain.getCliffStateAt(z, progress);
      this.cliffFootByRow[iz] = st.footX;
      this.cliffNotchByRow[iz] = st.notchDepth;
    }
  };

  /**
   * Animeert golven, brandingsschuim, spraydeeltjes en sedimenttransport per frame.
   */
  OceanSystem.prototype.update = function (dt, progress) {
    const safeDt = Math.min(dt, 0.05);
    this.time += safeDt;

    this._refreshCliffCache(progress);

    // Golfenergie: iets kalmer in beginsituatie, krachtig tijdens erosie/brandingsnis/puinafvoer
    const waveEnergy = 0.78 + N.smoothstep(0.7, 1.5, progress) * 0.36;
    // Troebel sediment in het water tijdens Fase 5 (afvoer van puin)
    const sedimentPlume =
      N.smoothstep(3.85, 4.35, progress) * (1.0 - N.smoothstep(4.85, 5.45, progress));

    const posAttr = this.waterGeom.attributes.position;
    const colAttr = this.waterGeom.attributes.color;
    const pos = posAttr.array;
    const col = colAttr.array;

    const cols = NX + 1;
    const t = this.time;

    for (let iz = 0; iz <= NZ; iz++) {
      const cliffFoot = this.cliffFootByRow[iz];
      const notchDepth = this.cliffNotchByRow[iz];
      const waterReach = cliffFoot + notchDepth * 0.62;

      for (let ix = 0; ix <= NX; ix++) {
        const idx = iz * cols + ix;
        const bx = this.baseX[idx];
        const bz = this.baseZ[idx];

        // Afstand tot huidige klifvoet (>0 is op zee, <0 is onder de klif/land)
        const distToFoot = cliffFoot - bx;
        const shallowFactor = N.smoothstep(24.0, 2.5, distToFoot);

        // Meerdere rollende golven richting de kust (+X) met lichte schuine hoek
        const phase1 = bx * 0.36 - t * 2.15 + Math.sin(bz * 0.09) * 0.9;
        const phase2 = bx * 0.62 - t * 3.15 + bz * 0.14;
        const phase3 = bx * 0.19 - t * 1.35 - bz * 0.08;

        // Golven worden iets steiler en korter in de ondiepe brandingszone
        const w1 = Math.sin(phase1);
        const w2 = Math.sin(phase2) * 0.42;
        const w3 = Math.sin(phase3) * 0.55;

        const shoaling = 1.0 + shallowFactor * 0.35;
        const rawWave = (w1 * 0.52 + w2 * 0.28 + w3 * 0.30) * waveEnergy * shoaling;

        // Demp golven achter de brandingsnis / onder het land zodat water niet door land heen prikt
        const insideLand = N.smoothstep(waterReach + 0.5, waterReach - 1.2, bx);
        let y = rawWave * (0.28 + 0.72 * insideLand);

        // Als het water binnen het landmassief ligt, duw het iets omlaag
        if (bx > waterReach + 0.4) {
          y = -1.2;
        }

        // Lichte horizontale golfbeweging (Gerstner-effect)
        const xShift = Math.cos(phase1) * 0.24 * insideLand;

        pos[idx * 3] = bx + xShift;
        pos[idx * 3 + 1] = y;
        pos[idx * 3 + 2] = bz;

        // --- Natuurlijke zeekleur + brandingsschuim + sedimentpluim ---
        // Diep zeewater (rustig Noordzee blauwgroen) -> ondiep kustwater (lichter groenblauw)
        let r = N.lerp(0.14, 0.27, shallowFactor);
        let g = N.lerp(0.32, 0.47, shallowFactor);
        let b = N.lerp(0.41, 0.51, shallowFactor);

        // Troebele zandkleurige sedimentpluim in Fase 5 door vergruisd puin
        if (sedimentPlume > 0.01 && distToFoot > -1.0 && distToFoot < 22.0) {
          const plumeBand =
            N.smoothstep(22.0, 1.5, distToFoot) *
            (0.68 + 0.32 * Math.sin(bz * 0.18 - t * 0.9 + bx * 0.15));
          const mixAmt = sedimentPlume * plumeBand * 0.76;
          r = N.lerp(r, 0.62, mixAmt);
          g = N.lerp(g, 0.54, mixAmt);
          b = N.lerp(b, 0.38, mixAmt);
        }

        // Schuim op brekende golfkammen in de ondiepe zone en langs de klifvoet
        const crestFoam = N.smoothstep(0.44, 0.86, w1) * shallowFactor * 0.62;
        const surfLine =
          Math.exp(-Math.pow((distToFoot - 1.4 - Math.sin(t * 2.2 + bz * 0.12) * 1.1) / 2.2, 2)) *
          (0.62 + 0.38 * Math.max(0, w1));
        const notchSplashFoam =
          Math.exp(-Math.pow((distToFoot + 0.2) / 1.5, 2)) * 0.65;

        const foam = N.clamp(crestFoam + surfLine + notchSplashFoam, 0, 0.94);

        r = N.lerp(r, 0.93, foam);
        g = N.lerp(g, 0.96, foam);
        b = N.lerp(b, 0.97, foam);

        col[idx * 3] = r;
        col[idx * 3 + 1] = g;
        col[idx * 3 + 2] = b;
      }
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    this.waterGeom.computeVertexNormals();

    // --- Update opspattend water (spray-deeltjes) ---
    this._updateSpray(safeDt, progress, waveEnergy);

    // --- Update sedimentafvoer-deeltjes (Fase 5) ---
    this._updateSediment(safeDt, sedimentPlume);
  };

  OceanSystem.prototype._updateSpray = function (dt, progress, waveEnergy) {
    const pos = this.sprayGeom.attributes.position.array;

    // Aantal nieuwe spraydeeltjes per frame (hoger in fase 2 en 3 waar golven hard in de nis slaan)
    const phaseBoost =
      1.0 + N.smoothstep(0.9, 1.4, progress) * 0.85 - N.smoothstep(3.5, 4.0, progress) * 0.25;
    const spawnRate = Math.round(4.5 * waveEnergy * phaseBoost);

    for (let s = 0; s < spawnRate; s++) {
      // Kies willekeurige kustrij waar op dit moment een golfkam tegen de klif slaat
      const row = Math.floor(Math.random() * (NZ - 4)) + 2;
      const z = N.lerp(Z_MIN, Z_MAX, row / NZ);
      const footX = this.cliffFootByRow[row];
      const notchD = this.cliffNotchByRow[row];

      // Controleer of er nu een golfkam aankomt bij deze z-positie
      const crest = Math.sin(footX * 0.36 - this.time * 2.15 + Math.sin(z * 0.09) * 0.9);
      if (crest < 0.15) continue;

      const i = this.sprayCursor;
      this.sprayCursor = (this.sprayCursor + 1) % this.sprayCount;

      pos[i * 3] = footX - 0.35 + notchD * 0.22 + (Math.random() - 0.5) * 0.8;
      pos[i * 3 + 1] = 0.25 + Math.random() * 0.55;
      pos[i * 3 + 2] = z + (Math.random() - 0.5) * 1.1;

      // Spat schuin omhoog en iets zeewaarts terug van de klifwand
      this.sprayVel[i * 3] = -1.1 - Math.random() * 2.1;
      this.sprayVel[i * 3 + 1] = 2.4 + Math.random() * 3.6 * waveEnergy;
      this.sprayVel[i * 3 + 2] = (Math.random() - 0.5) * 1.4;

      this.sprayLife[i] = 0;
      this.sprayMaxLife[i] = 0.55 + Math.random() * 0.55;
    }

    // Integreer beweging met zwaartekracht
    for (let i = 0; i < this.sprayCount; i++) {
      if (this.sprayLife[i] >= this.sprayMaxLife[i]) {
        pos[i * 3 + 1] = -30;
        continue;
      }
      this.sprayLife[i] += dt;
      this.sprayVel[i * 3 + 1] -= 9.8 * dt;

      pos[i * 3] += this.sprayVel[i * 3] * dt;
      pos[i * 3 + 1] += this.sprayVel[i * 3 + 1] * dt;
      pos[i * 3 + 2] += this.sprayVel[i * 3 + 2] * dt;

      if (pos[i * 3 + 1] < -0.1) {
        this.sprayLife[i] = this.sprayMaxLife[i];
        pos[i * 3 + 1] = -30;
      }
    }

    this.sprayGeom.attributes.position.needsUpdate = true;
  };

  OceanSystem.prototype._updateSediment = function (dt, sedimentPlume) {
    this.sedMat.opacity = sedimentPlume * 0.68;
    if (sedimentPlume < 0.01) return;

    const pos = this.sedGeom.attributes.position.array;
    for (let i = 0; i < this.sedCount; i++) {
      const m = this.sedMeta[i];
      m.phase = (m.phase + dt * m.speed) % 1.0;

      // Start bij klifvoet en drijf mee met terugstroom (-X) en kuststroming (+Z)
      const z = m.zOrigin + m.phase * 11.0 * m.lateralDrift;
      const wrappedZ = z > Z_MAX - 2 ? z - (Z_MAX - Z_MIN - 4) : z;
      const row = N.clamp(Math.round(((wrappedZ - Z_MIN) / (Z_MAX - Z_MIN)) * NZ), 0, NZ);
      const footX = this.cliffFootByRow[row];

      const x = footX - 0.6 - m.phase * m.seaReach;
      const y = 0.08 + Math.sin(this.time * 2.5 + i) * 0.14;

      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = wrappedZ;
    }
    this.sedGeom.attributes.position.needsUpdate = true;
  };

  global.OceanSystem = OceanSystem;
})(window);
