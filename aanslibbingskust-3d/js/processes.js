/* ==========================================================================
   js/processes.js — Ruimtelijke 3D-procesanimaties voor alle 6 hotspots:
     1. Sedimentaanvoer (bewegende 3D-stromingspijlen & zanddeeltjes in zee)
     2. Afzetting (bezinkende zanddeeltjes & opbouwende zandbanden op strand)
     3. Aanslibbing (3D-kustlijnverschuiving & zeewaartse groeipijlen)
     4. Duinvorming (3D-windstromen & saltatie van opwaaiend zand tegen de duin)
     5. Duinmigratie (transparante 3D-tijdslagen over de duinkam richting bos)
     6. Bedekking van het bos (afschuivend zand & bedolven boomstammen)
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.DuneNoise;

  /**
   * Hulpfunctie: maakt een strakke, rustige 3D-pijl (schacht + punt) langs +X.
   */
  function createArrow3D(length, colorHex, opacity) {
    const grp = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.45,
      metalness: 0.05,
      transparent: true,
      opacity: opacity,
      depthWrite: false
    });

    const shaftLen = length * 0.68;
    const headLen = length * 0.34;

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, shaftLen, 8),
      mat
    );
    shaft.rotation.z = -Math.PI / 2;
    shaft.position.x = -headLen * 0.5;
    grp.add(shaft);

    const head = new THREE.Mesh(
      new THREE.ConeGeometry(0.68, headLen, 10),
      mat
    );
    head.rotation.z = -Math.PI / 2;
    head.position.x = shaftLen * 0.5;
    grp.add(head);

    grp.userData.mat = mat;
    return grp;
  }

  function CoastalProcesses(scene, terrain, textures) {
    this.scene = scene;
    this.terrain = terrain;
    this.textures = textures;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.time = 0;
    this.activeHotspotId = null;
    this.enabled = true;

    // Vloeiend geïnterpoleerde zichtbaarheid per hotspot-proces (0..1)
    this.weights = {
      sedimentaanvoer: 0.22,
      afzetting: 0.15,
      aanslibbing: 0.12,
      duinvorming: 0.18,
      duinmigratie: 0.12,
      bosbedekking: 0.12
    };

    this._buildSedimentSupply();
    this._buildDeposition();
    this._buildAccretion();
    this._buildDuneFormation();
    this._buildDuneMigration();
    this._buildForestBurial();
  }

  CoastalProcesses.prototype.setActiveHotspot = function (id) {
    this.activeHotspotId = id || null;
  };

  CoastalProcesses.prototype.setEnabled = function (flag) {
    this.enabled = !!flag;
    this.group.visible = this.enabled;
  };

  // =========================================================================
  // HOTSPOT 1 — SEDIMENTAANVOER (voor de kust in zee)
  // =========================================================================
  CoastalProcesses.prototype._buildSedimentSupply = function () {
    const grp = new THREE.Group();
    this.group.add(grp);
    this.sedSupplyGrp = grp;

    // 10 bewegende 3D-stromingspijlen in kuststroming (lopen langs en schuin naar de kust)
    this.supplyArrows = [];
    for (let i = 0; i < 10; i++) {
      const arrow = createArrow3D(6.2, 0x2e6485, 0.82);
      grp.add(arrow);
      this.supplyArrows.push({
        mesh: arrow,
        lane: (i % 2) === 0 ? 0 : 1,
        phase: (i / 10)
      });
    }

    // 320 zwevende 3D-zanddeeltjes in de zeestroming
    const count = 320;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const meta = [];
    const rng = N.createRNG(10101);

    for (let i = 0; i < count; i++) {
      meta.push({
        phase: rng(),
        speed: 0.08 + rng() * 0.08,
        laneOffset: (rng() - 0.5) * 26.0,
        zSpread: (rng() - 0.5) * 28.0,
        depth: -0.15 + rng() * 0.75
      });
      const shade = 0.82 + rng() * 0.28;
      col[i * 3] = 0.86 * shade;
      col[i * 3 + 1] = 0.75 * shade;
      col[i * 3 + 2] = 0.54 * shade;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(col, 3));

    const mat = new THREE.PointsMaterial({
      size: 2.0,
      map: this.textures.softParticle,
      vertexColors: true,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      sizeAttenuation: true
    });

    this.supplyParticles = new THREE.Points(geom, mat);
    this.supplyParticles.frustumCulled = false;
    this.supplyParticleMeta = meta;
    this.supplyParticleMat = mat;
    grp.add(this.supplyParticles);
  };

  CoastalProcesses.prototype._updateSedimentSupply = function (t, progress, weight) {
    this.sedSupplyGrp.visible = weight > 0.02;
    if (!this.sedSupplyGrp.visible) return;

    // Pijlen stromen vanuit het zuidwesten/zuiden langs de kust en buigen richting het strand
    for (let i = 0; i < this.supplyArrows.length; i++) {
      const a = this.supplyArrows[i];
      const u = (a.phase + t * 0.11) % 1.0;
      const z = N.lerp(76, -52, u);
      const shoreX = this.terrain.getShorelineX(z, progress);
      const laneDist = a.lane === 0 ? 34.0 : 19.0;
      // Buigt zacht richting de kust naarmate de stroming noordwaarts beweegt
      const bendIn = Math.sin(u * Math.PI) * 9.0;
      const x = shoreX - laneDist + bendIn;

      // Bereken kijkrichting (tangent)
      const uNext = Math.min(1.0, u + 0.02);
      const zNext = N.lerp(76, -52, uNext);
      const shoreNext = this.terrain.getShorelineX(zNext, progress);
      const xNext = shoreNext - laneDist + Math.sin(uNext * Math.PI) * 9.0;

      const angle = Math.atan2(-(zNext - z), xNext - x);
      const fade = Math.sin(u * Math.PI);

      a.mesh.position.set(x, 1.05 + Math.sin(t * 2.2 + i) * 0.18, z);
      a.mesh.rotation.y = angle;
      a.mesh.userData.mat.opacity = 0.85 * weight * fade;
    }

    // Zanddeeltjes in het kustwater
    const pos = this.supplyParticles.geometry.attributes.position.array;
    const meta = this.supplyParticleMeta;
    for (let i = 0; i < meta.length; i++) {
      const m = meta[i];
      const u = (m.phase + t * m.speed) % 1.0;
      const z = N.lerp(82, -58, u) + m.zSpread * 0.35;
      const shoreX = this.terrain.getShorelineX(z, progress);
      const bend = Math.sin(u * Math.PI) * 12.0;
      const x = shoreX - 28.0 + m.laneOffset + bend;

      pos[i * 3] = x;
      pos[i * 3 + 1] = 0.55 + m.depth + Math.sin(t * 2.5 + i) * 0.15;
      pos[i * 3 + 2] = z;
    }
    this.supplyParticles.geometry.attributes.position.needsUpdate = true;
    this.supplyParticleMat.opacity = 0.82 * weight;
  };

  // =========================================================================
  // HOTSPOT 2 — AFZETTING (strandzone)
  // =========================================================================
  CoastalProcesses.prototype._buildDeposition = function () {
    const grp = new THREE.Group();
    this.group.add(grp);
    this.depositionGrp = grp;

    // 260 sedimentdeeltjes die met golven aanspoelen en op het strand bezinken
    const count = 260;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const meta = [];
    const rng = N.createRNG(20202);

    for (let i = 0; i < count; i++) {
      meta.push({
        z: N.lerp(-22, 68, rng()),
        phase: rng(),
        speed: 0.20 + rng() * 0.16,
        reach: 3.5 + rng() * 9.5
      });
      const sh = 0.88 + rng() * 0.22;
      col[i * 3] = 0.90 * sh;
      col[i * 3 + 1] = 0.79 * sh;
      col[i * 3 + 2] = 0.58 * sh;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(col, 3));

    const mat = new THREE.PointsMaterial({
      size: 1.75,
      map: this.textures.softParticle,
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      sizeAttenuation: true
    });

    this.depParticles = new THREE.Points(geom, mat);
    this.depParticles.frustumCulled = false;
    this.depMeta = meta;
    this.depMat = mat;
    grp.add(this.depParticles);

    // 3 subtiele afzettingsbanden op het natte strand die rustig uitgroeien
    this.depBands = [];
    const bandSegs = 40;
    for (let b = 0; b < 3; b++) {
      const bGeom = new THREE.PlaneGeometry(1, 1, 1, bandSegs);
      const bMat = new THREE.MeshBasicMaterial({
        color: 0xd8c39b,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(bGeom, bMat);
      grp.add(mesh);
      this.depBands.push({ mesh: mesh, mat: bMat, geom: bGeom, idx: b });
    }
  };

  CoastalProcesses.prototype._updateDeposition = function (t, progress, weight) {
    this.depositionGrp.visible = weight > 0.02;
    if (!this.depositionGrp.visible) return;

    const pos = this.depParticles.geometry.attributes.position.array;
    const meta = this.depMeta;

    for (let i = 0; i < meta.length; i++) {
      const m = meta[i];
      const u = (m.phase + t * m.speed) % 1.0;
      const shoreX = this.terrain.getShorelineX(m.z, progress);
      // 0..0.65: golf brengt zand naar binnen; 0.65..1.0: energie neemt af, zand zakt neer op het strand
      const x = shoreX - 11.0 + Math.pow(Math.min(u / 0.72, 1.0), 0.75) * (11.0 + m.reach);
      const groundY = this.terrain.getElevationAt(x, m.z, progress);
      const settle = 1.0 - N.smoothstep(0.42, 0.86, u);
      const y = Math.max(groundY + 0.18, groundY + settle * 1.45);

      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = m.z;
    }
    this.depParticles.geometry.attributes.position.needsUpdate = true;
    this.depMat.opacity = 0.86 * weight;

    // Update subtiele afzettingslagen langs de waterlijn
    for (let b = 0; b < this.depBands.length; b++) {
      const band = this.depBands[b];
      const cycle = (t * 0.28 + b / 3) % 1.0;
      const pAttr = band.geom.attributes.position;
      const segs = 40;
      const xOff = -2.0 + cycle * 9.5;
      const width = 1.6 + cycle * 1.5;

      for (let s = 0; s <= segs; s++) {
        const z = N.lerp(-18, 66, s / segs);
        const sx = this.terrain.getShorelineX(z, progress) + xOff;
        const y0 = this.terrain.getElevationAt(sx - width * 0.5, z, progress) + 0.16;
        const y1 = this.terrain.getElevationAt(sx + width * 0.5, z, progress) + 0.16;
        pAttr.setXYZ(s * 2, sx - width * 0.5, y0, z);
        pAttr.setXYZ(s * 2 + 1, sx + width * 0.5, y1, z);
      }
      pAttr.needsUpdate = true;
      band.mat.opacity = Math.sin(cycle * Math.PI) * 0.42 * weight;
    }
  };

  // =========================================================================
  // HOTSPOT 3 — AANSLIBBING (boven de kustlijn: kustlijn schuift zeewaarts)
  // =========================================================================
  CoastalProcesses.prototype._buildAccretion = function () {
    const grp = new THREE.Group();
    this.group.add(grp);
    this.accretionGrp = grp;

    // 3 historische kustlijn-linten (van oude kustlijn landinwaarts tot huidige waterlijn)
    // + 1 geanimeerd zeewaarts schuivend kustlijn-lint
    this.shoreLines = [];
    const colors = [0x5b7c92, 0x3b6682, 0x1e5372, 0xd8c39b];
    const segs = 56;
    for (let k = 0; k < 4; k++) {
      const geom = new THREE.PlaneGeometry(1, 1, 1, segs);
      const mat = new THREE.MeshBasicMaterial({
        color: colors[k],
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(geom, mat);
      grp.add(mesh);
      this.shoreLines.push({ mesh: mesh, geom: geom, mat: mat, idx: k });
    }

    // 6 zeewaarts wijzende 3D-groeipijlen (-X richting zee)
    this.accretionArrows = [];
    for (let i = 0; i < 6; i++) {
      const arrow = createArrow3D(5.8, 0x1e5372, 0.85);
      grp.add(arrow);
      this.accretionArrows.push({
        mesh: arrow,
        z: N.lerp(-52, 38, i / 5),
        phase: (i * 0.17) % 1.0
      });
    }
  };

  CoastalProcesses.prototype._updateAccretion = function (t, progress, weight) {
    this.accretionGrp.visible = weight > 0.02;
    if (!this.accretionGrp.visible) return;

    const segs = 56;
    const sweep = (t * 0.24) % 1.0;

    for (let k = 0; k < this.shoreLines.length; k++) {
      const sl = this.shoreLines[k];
      const pAttr = sl.geom.attributes.position;
      // k = 0: oorspronkelijke kustlijn (progress 0); k = 1: tussenfase (1.2);
      // k = 2: huidige kustlijn; k = 3: bewegende kustlijn-puls van oud naar nieuw!
      const frac = k < 3 ? (k / 2) : sweep;
      const ribbonW = k === 3 ? 2.4 : 1.05;

      for (let s = 0; s <= segs; s++) {
        const z = N.lerp(-74, 54, s / segs);
        const oldX = this.terrain.getShorelineX(z, 0.0);
        const curX = this.terrain.getShorelineX(z, Math.max(progress, 2.2));
        const x = N.lerp(oldX, curX, frac);
        const y0 = this.terrain.getElevationAt(x - ribbonW * 0.5, z, progress) + 0.32;
        const y1 = this.terrain.getElevationAt(x + ribbonW * 0.5, z, progress) + 0.32;

        pAttr.setXYZ(s * 2, x - ribbonW * 0.5, y0, z);
        pAttr.setXYZ(s * 2 + 1, x + ribbonW * 0.5, y1, z);
      }
      pAttr.needsUpdate = true;

      if (k === 3) {
        sl.mat.opacity = Math.sin(sweep * Math.PI) * 0.72 * weight;
      } else {
        sl.mat.opacity = (0.36 + k * 0.14) * weight;
      }
    }

    // Pijlen schuiven zichtbaar richting zee (-X)
    for (let i = 0; i < this.accretionArrows.length; i++) {
      const a = this.accretionArrows[i];
      const u = (a.phase + t * 0.24) % 1.0;
      const oldX = this.terrain.getShorelineX(a.z, 0.0);
      const curX = this.terrain.getShorelineX(a.z, Math.max(progress, 2.4));
      const x = N.lerp(oldX + 1.5, curX - 2.0, u);
      const y = this.terrain.getElevationAt(x, a.z, progress) + 2.0;

      a.mesh.position.set(x, y, a.z);
      a.mesh.rotation.y = Math.PI; // Wijst richting -X (zeewaarts!)
      a.mesh.userData.mat.opacity = Math.sin(u * Math.PI) * 0.88 * weight;
    }
  };

  // =========================================================================
  // HOTSPOT 4 — DUINVORMING (wind transporteert zand omhoog tegen de duin)
  // =========================================================================
  CoastalProcesses.prototype._buildDuneFormation = function () {
    const grp = new THREE.Group();
    this.group.add(grp);
    this.formationGrp = grp;

    // 7 zachte 3D-windstroom-pijlen die langs de flauwe zeehelling omhoog stijgen
    this.windArrows = [];
    for (let i = 0; i < 12; i++) {
      const arrow = createArrow3D(4.6, 0x3f6d8a, 0.78);
      grp.add(arrow);
      this.windArrows.push({
        mesh: arrow,
        zBase: N.lerp(-34, 46, (i % 6) / 5),
        phase: (i / 12)
      });
    }

    // 340 saltatie-zandkorrels die sprongsgewijs de zeehelling opwaaien
    const count = 340;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const meta = [];
    const rng = N.createRNG(40404);

    for (let i = 0; i < count; i++) {
      meta.push({
        zOrigin: N.lerp(-42, 54, rng()),
        phase: rng(),
        speed: 0.22 + rng() * 0.18,
        hopFreq: 6.0 + rng() * 5.0,
        hopAmp: 0.35 + rng() * 0.95
      });
      const sh = 0.88 + rng() * 0.22;
      col[i * 3] = 0.94 * sh;
      col[i * 3 + 1] = 0.85 * sh;
      col[i * 3 + 2] = 0.64 * sh;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(col, 3));

    const mat = new THREE.PointsMaterial({
      size: 1.45,
      map: this.textures.softParticle,
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      sizeAttenuation: true
    });

    this.saltParticles = new THREE.Points(geom, mat);
    this.saltParticles.frustumCulled = false;
    this.saltMeta = meta;
    this.saltMat = mat;
    grp.add(this.saltParticles);
  };

  CoastalProcesses.prototype._updateDuneFormation = function (t, progress, weight) {
    this.formationGrp.visible = weight > 0.02;
    if (!this.formationGrp.visible) return;

    // Windpijlen stijgen vanuit droog strand omhoog tegen de flauwe zeehelling
    for (let i = 0; i < this.windArrows.length; i++) {
      const a = this.windArrows[i];
      const u = (a.phase + t * 0.22) % 1.0;
      const z = a.zBase - u * 10.0; // lichte zuidwestenwind-hoek
      const prof = this.terrain.getProfileAt(z, progress);
      const xStart = prof.shorelineX + 8.0;
      const xEnd = prof.crestX + 2.0;

      const x = N.lerp(xStart, xEnd, u);
      const y = this.terrain.getElevationAt(x, z, progress) + 1.85;

      const u2 = Math.min(1.0, u + 0.03);
      const z2 = a.zBase - u2 * 10.0;
      const x2 = N.lerp(xStart, xEnd, u2);
      const y2 = this.terrain.getElevationAt(x2, z2, progress) + 1.85;

      a.mesh.position.set(x, y, z);
      const dx = x2 - x;
      const dy = y2 - y;
      const dz = z2 - z;
      const horiz = Math.hypot(dx, dz) || 1;
      a.mesh.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(dy, horiz));
      a.mesh.userData.mat.opacity = Math.sin(u * Math.PI) * 0.80 * weight;
    }

    // Saltatie-deeltjes: kleine sprongetjes omhoog langs de zeehelling
    const pos = this.saltParticles.geometry.attributes.position.array;
    const meta = this.saltMeta;
    for (let i = 0; i < meta.length; i++) {
      const m = meta[i];
      const u = (m.phase + t * m.speed) % 1.0;
      const z = m.zOrigin - u * 11.0;
      const prof = this.terrain.getProfileAt(z, progress);
      const x = N.lerp(prof.shorelineX + 7.5, prof.crestX + 1.5, u);
      const groundY = this.terrain.getElevationAt(x, z, progress);
      const hop = Math.abs(Math.sin(u * Math.PI * m.hopFreq)) * m.hopAmp;

      pos[i * 3] = x;
      pos[i * 3 + 1] = groundY + 0.25 + hop;
      pos[i * 3 + 2] = z;
    }
    this.saltParticles.geometry.attributes.position.needsUpdate = true;
    this.saltMat.opacity = 0.88 * weight;
  };

  // =========================================================================
  // HOTSPOT 5 — DUINMIGRATIE (transparante 3D-tijdslagen richting bos)
  // =========================================================================
  CoastalProcesses.prototype._buildDuneMigration = function () {
    const grp = new THREE.Group();
    this.group.add(grp);
    this.migrationGrp = grp;

    // 4 transparante 3D-tijdslagen (vroegere en toekomstige duinposities die oostwaarts schuiven)
    // Elke laag is een echt 3D-oppervlakprofiel langs de duinrug (Z = -68 .. +38)
    this.timeLayers = [];
    const layerOffsets = [-16.0, -8.0, 7.5, 16.0];
    const layerHeights = [0.76, 0.90, 1.04, 1.08];
    const layerColors = [0x4c738c, 0x35617d, 0xc7a875, 0xb08e59];

    const nx = 26;
    const nz = 34;

    for (let l = 0; l < 4; l++) {
      const geom = new THREE.PlaneGeometry(1, 1, nx, nz);
      const mat = new THREE.MeshStandardMaterial({
        color: layerColors[l],
        roughness: 0.6,
        metalness: 0.05,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(geom, mat);
      grp.add(mesh);

      // Fijne kamlijn langs de top van elke transparante tijdslaag voor kristalheldere leesbaarheid
      const lineGeom = new THREE.BufferGeometry();
      const linePos = new Float32Array((nz + 1) * 3);
      lineGeom.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
      const lineMat = new THREE.LineBasicMaterial({
        color: l < 2 ? 0xd9e8f2 : 0xf4e4c4,
        transparent: true,
        opacity: 0.0
      });
      const ridgeLine = new THREE.Line(lineGeom, lineMat);
      grp.add(ridgeLine);

      this.timeLayers.push({
        mesh: mesh,
        geom: geom,
        mat: mat,
        ridgeLine: ridgeLine,
        lineMat: lineMat,
        offsetX: layerOffsets[l],
        heightScale: layerHeights[l],
        nx: nx,
        nz: nz,
        lastProgress: -1
      });
    }

    // 5 rustige 3D-verplaatsingspijlen bovenop de duinkam richting het bos (+X)
    this.migrationArrows = [];
    for (let i = 0; i < 5; i++) {
      const arrow = createArrow3D(6.4, 0x1e5372, 0.85);
      grp.add(arrow);
      this.migrationArrows.push({
        mesh: arrow,
        z: N.lerp(-52, 24, i / 4),
        phase: (i * 0.2) % 1.0
      });
    }
  };

  CoastalProcesses.prototype._rebuildTimeLayerGeometry = function (layer, progress) {
    layer.lastProgress = progress;
    const pAttr = layer.geom.attributes.position;
    const linePos = layer.ridgeLine.geometry.attributes.position.array;
    const nx = layer.nx;
    const nz = layer.nz;

    for (let iz = 0; iz <= nz; iz++) {
      const z = N.lerp(-68, 36, iz / nz);
      const prof = this.terrain.getProfileAt(z, Math.max(progress, 4.5));
      const crestX = prof.crestX + layer.offsetX;
      const xMin = crestX - 24.0;
      const xMax = crestX + Math.max(16.0, prof.slipWidth * 0.92);

      // Kamlijn-punt
      const crestSurf = this.terrain.sampleSurface(prof.crestX, z, Math.max(progress, 4.5));
      const crestY = crestSurf.forestY + crestSurf.duneAdd * layer.heightScale + 0.55;
      linePos[iz * 3] = crestX;
      linePos[iz * 3 + 1] = crestY;
      linePos[iz * 3 + 2] = z;

      for (let ix = 0; ix <= nx; ix++) {
        const u = ix / nx;
        const wx = N.lerp(xMin, xMax, u);
        // Sample de huidige duinvorm verschoven met -offsetX zodat de laag een echte
        // vroegere/toekomstige kopie van het duinprofiel vormt!
        const srcX = wx - layer.offsetX;
        const s = this.terrain.sampleSurface(srcX, z, Math.max(progress, 4.5));
        const wy = s.forestY + s.duneAdd * layer.heightScale + 0.35;

        const idx = iz * (nx + 1) + ix;
        pAttr.setXYZ(idx, wx, wy, z);
      }
    }

    pAttr.needsUpdate = true;
    layer.geom.computeVertexNormals();
    layer.ridgeLine.geometry.attributes.position.needsUpdate = true;
  };

  CoastalProcesses.prototype._updateDuneMigration = function (t, progress, weight) {
    this.migrationGrp.visible = weight > 0.02;
    if (!this.migrationGrp.visible) return;

    // Sequentiële golf van west (vroeger) naar oost (toekomst) door de 4 tijdslagen
    const waveCursor = (t * 0.36) % 4.0;

    for (let l = 0; l < this.timeLayers.length; l++) {
      const layer = this.timeLayers[l];
      if (Math.abs(layer.lastProgress - progress) > 0.02) {
        this._rebuildTimeLayerGeometry(layer, progress);
      }

      const dist = Math.min(Math.abs(waveCursor - l), 4.0 - Math.abs(waveCursor - l));
      const pulse = 0.45 + 0.55 * N.smoothstep(1.3, 0.0, dist);
      layer.mat.opacity = 0.24 * weight * pulse;
      layer.lineMat.opacity = 0.85 * weight * pulse;
    }

    for (let i = 0; i < this.migrationArrows.length; i++) {
      const a = this.migrationArrows[i];
      const u = (a.phase + t * 0.22) % 1.0;
      const prof = this.terrain.getProfileAt(a.z, progress);
      const x = N.lerp(prof.crestX - 11.0, prof.crestX + 14.0, u);
      const y = this.terrain.getElevationAt(prof.crestX, a.z, progress) + 3.2;

      a.mesh.position.set(x, y, a.z);
      a.mesh.rotation.y = 0; // Wijst richting +X (landinwaarts naar het bos!)
      a.mesh.userData.mat.opacity = Math.sin(u * Math.PI) * 0.90 * weight;
    }
  };

  // =========================================================================
  // HOTSPOT 6 — BEDEKKING VAN HET BOS (afschuivend zand & bedolven stammen)
  // =========================================================================
  CoastalProcesses.prototype._buildForestBurial = function () {
    const grp = new THREE.Group();
    this.group.add(grp);
    this.burialGrp = grp;

    // 260 zandkorrels die in rustige lawinestromen langs de steile afschuivingswand
    // naar beneden glijden tussen de voorste dennenbomen
    const count = 260;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const meta = [];
    const rng = N.createRNG(60606);

    for (let i = 0; i < count; i++) {
      meta.push({
        z: N.lerp(-64, 18, rng()),
        phase: rng(),
        speed: 0.17 + rng() * 0.14
      });
      const sh = 0.86 + rng() * 0.22;
      col[i * 3] = 0.90 * sh;
      col[i * 3 + 1] = 0.80 * sh;
      col[i * 3 + 2] = 0.60 * sh;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(col, 3));

    const mat = new THREE.PointsMaterial({
      size: 1.55,
      map: this.textures.softParticle,
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      sizeAttenuation: true
    });

    this.avalancheParticles = new THREE.Points(geom, mat);
    this.avalancheParticles.frustumCulled = false;
    this.avalancheMeta = meta;
    this.avalancheMat = mat;
    grp.add(this.avalancheParticles);

    // Zichtbaar oprukkende transparante zandtong aan de bosrand (Z = -48..+6)
    // die ritmisch omhoog kruipt langs de boomstammen wanneer Hotspot 6 is geselecteerd
    const segsX = 14;
    const segsZ = 24;
    const wedgeGeom = new THREE.PlaneGeometry(1, 1, segsX, segsZ);
    const wedgeMat = new THREE.MeshStandardMaterial({
      color: 0xd9c297,
      roughness: 0.82,
      metalness: 0.02,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.burialWedge = new THREE.Mesh(wedgeGeom, wedgeMat);
    this.burialWedgeMat = wedgeMat;
    this.burialWedgeSegs = { nx: segsX, nz: segsZ };
    grp.add(this.burialWedge);
  };

  CoastalProcesses.prototype._updateForestBurial = function (t, progress, weight) {
    this.burialGrp.visible = weight > 0.02;
    if (!this.burialGrp.visible) return;

    // Afschuivende zandstroom langs de 33°-wand naar de bosrand
    const pos = this.avalancheParticles.geometry.attributes.position.array;
    const meta = this.avalancheMeta;
    for (let i = 0; i < meta.length; i++) {
      const m = meta[i];
      const u = (m.phase + t * m.speed) % 1.0;
      const prof = this.terrain.getProfileAt(m.z, progress);
      const x = N.lerp(prof.crestX + 1.0, prof.slipToeX + 2.5, u);
      const groundY = this.terrain.getElevationAt(x, m.z, progress);

      pos[i * 3] = x;
      pos[i * 3 + 1] = groundY + 0.30;
      pos[i * 3 + 2] = m.z;
    }
    this.avalancheParticles.geometry.attributes.position.needsUpdate = true;
    this.avalancheMat.opacity = 0.85 * weight;

    // Ritmisch oprukkende zandtong die boomstammen aan de bosrand zichtbaar verder bedekt
    const advance = (Math.sin(t * 0.85 - Math.PI * 0.5) * 0.5 + 0.5); // 0 .. 1 vloeiend op en neer
    const pAttr = this.burialWedge.geometry.attributes.position;
    const nx = this.burialWedgeSegs.nx;
    const nz = this.burialWedgeSegs.nz;
    const extraShift = advance * 6.5;

    for (let iz = 0; iz <= nz; iz++) {
      const z = N.lerp(-50, 4, iz / nz);
      const prof = this.terrain.getProfileAt(z, progress);
      const xStart = prof.crestX + prof.slipWidth * 0.42;
      const xEnd = prof.slipToeX + extraShift;

      for (let ix = 0; ix <= nx; ix++) {
        const u = ix / nx;
        const wx = N.lerp(xStart, xEnd, u);
        // Verschuif het slipface-profiel met extraShift zodat het zand zichtbaar tegen de stammen klimt
        const srcY = this.terrain.getElevationAt(wx - extraShift * u, z, progress);
        const curY = this.terrain.getElevationAt(wx, z, progress);
        const wy = Math.max(curY + 0.14, srcY + 0.18);

        pAttr.setXYZ(iz * (nx + 1) + ix, wx, wy, z);
      }
    }
    pAttr.needsUpdate = true;
    this.burialWedge.geometry.computeVertexNormals();
    this.burialWedgeMat.opacity = (0.28 + advance * 0.42) * weight;
  };

  /**
   * Hoofd-update per frame: mengt vloeiend naar de geselecteerde hotspot of
   * actuele ontwikkelingsfase tijdens 'Ontwikkeling bekijken'.
   */
  CoastalProcesses.prototype.update = function (dt, progress, isPlayingTimeline) {
    if (!this.enabled) return;

    const safeDt = Math.min(dt, 0.05);
    this.time += safeDt;

    // Doelgewichten per proces
    const targets = {
      sedimentaanvoer: 0.16,
      afzetting: 0.10,
      aanslibbing: 0.0,
      duinvorming: 0.12,
      duinmigratie: 0.0,
      bosbedekking: 0.0
    };

    if (this.activeHotspotId && targets.hasOwnProperty(this.activeHotspotId)) {
      // Sterke, heldere 3D-focus op de aangeklikte hotspot
      Object.keys(targets).forEach(function (k) { targets[k] = 0.04; });
      targets[this.activeHotspotId] = 1.0;
    } else if (isPlayingTimeline) {
      // Koppel 3D-procesanimaties subtiel aan de lopende ontwikkelingsfase
      targets.sedimentaanvoer = N.smoothstep(0.3, 1.1, progress) * (1.0 - N.smoothstep(2.4, 3.6, progress)) * 0.85 + 0.15;
      targets.afzetting = N.smoothstep(1.2, 2.0, progress) * (1.0 - N.smoothstep(2.8, 3.8, progress)) * 0.85;
      targets.aanslibbing = N.smoothstep(1.5, 2.2, progress) * (1.0 - N.smoothstep(2.8, 3.6, progress)) * 0.72;
      targets.duinvorming = N.smoothstep(2.3, 3.2, progress) * (1.0 - N.smoothstep(4.6, 5.5, progress)) * 0.85;
      targets.duinmigratie = N.smoothstep(4.4, 5.1, progress) * (1.0 - N.smoothstep(5.6, 6.0, progress)) * 0.72;
      targets.bosbedekking = N.smoothstep(4.8, 5.5, progress) * 0.78;
    }

    const k = 1.0 - Math.exp(-5.0 * safeDt);
    const keys = Object.keys(this.weights);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      this.weights[key] += (targets[key] - this.weights[key]) * k;
    }

    const t = this.time;
    this._updateSedimentSupply(t, progress, this.weights.sedimentaanvoer);
    this._updateDeposition(t, progress, this.weights.afzetting);
    this._updateAccretion(t, progress, this.weights.aanslibbing);
    this._updateDuneFormation(t, progress, this.weights.duinvorming);
    this._updateDuneMigration(t, progress, this.weights.duinmigratie);
    this._updateForestBurial(t, progress, this.weights.bosbedekking);
  };

  global.CoastalProcesses = CoastalProcesses;
})(window);
