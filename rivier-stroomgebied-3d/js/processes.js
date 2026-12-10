/* ==========================================================================
   js/processes.js — Educatieve 3D-visualisaties voor het Rijn-stroomgebied:
   1. Waterscheiding (goudkleurige 3D-kam rondom het hele stroomgebied)
   2. Zone-scheidingen (Bovenloop | Middenloop | Benedenloop) + randstroken
   3. Geanimeerde sediment- en waterstroomdeeltjes (snel & grof -> traag & fijn)
   4. Zijrivier-stromingspijlen & meander-erosiepijlen
   5. Live "Volg de Rijn" positiebaken gekoppeld aan de rivierschuif (0..1233 km)
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.RiverNoise;

  function createArrow3D(length, colorHex, opacity) {
    const grp = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.42,
      metalness: 0.06,
      transparent: true,
      opacity: opacity,
      depthWrite: false
    });

    const shaftLen = length * 0.65;
    const headLen = length * 0.38;

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, shaftLen, 8),
      mat
    );
    shaft.rotation.z = -Math.PI / 2;
    shaft.position.x = -headLen * 0.45;
    grp.add(shaft);

    const head = new THREE.Mesh(
      new THREE.ConeGeometry(0.85, headLen, 10),
      mat
    );
    head.rotation.z = -Math.PI / 2;
    head.position.x = shaftLen * 0.5;
    grp.add(head);

    grp.userData.mat = mat;
    return grp;
  }

  function RhineProcesses(scene, terrain, textures) {
    this.scene = scene;
    this.terrain = terrain;
    this.textures = textures;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.zonesGroup = new THREE.Group();
    this.group.add(this.zonesGroup);

    this.time = 0;
    this.zonesVisible = true;
    this.activeZone = 'all'; // 'all' | 'bovenloop' | 'middenloop' | 'benedenloop'
    this.activeHotspotId = null;

    this._buildWatershedLine();
    this._buildZoneDividers();
    this._buildSedimentParticles();
    this._buildFlowArrows();
    this._buildJourneyBeacon();
  }

  RhineProcesses.prototype.setZonesVisible = function (flag) {
    this.zonesVisible = !!flag;
    this.zonesGroup.visible = this.zonesVisible;
  };

  RhineProcesses.prototype.setActiveZone = function (zoneKey) {
    this.activeZone = zoneKey || 'all';
    if (!this.zoneStrips) return;
    for (let key in this.zoneStrips) {
      if (!Object.prototype.hasOwnProperty.call(this.zoneStrips, key)) continue;
      const mat = this.zoneStrips[key].material;
      const isFocused = this.activeZone === 'all' || this.activeZone === key;
      mat.opacity = isFocused ? 0.92 : 0.28;
    }
  };

  RhineProcesses.prototype.setActiveHotspot = function (id) {
    this.activeHotspotId = id || null;
  };

  // =========================================================================
  // 1. Waterscheiding (goudkleurige lijn langs de volledige bekkenrand)
  // =========================================================================
  RhineProcesses.prototype._buildWatershedLine = function () {
    const pts = [];
    const b = this.terrain.bounds;

    // Noordelijke kam van kust (x=96) terug naar de Alpen (x=-132)
    for (let i = 0; i <= 48; i++) {
      const x = N.lerp(94, -131, i / 48);
      const z = this.terrain.getWatershedZ(x, -1);
      const y = this.terrain.getElevationAt(x, z) + 0.85;
      pts.push(new THREE.Vector3(x, y, z));
    }

    // Alpiene hoofdkam van noord naar zuid langs x = -132
    const zNorthEnd = this.terrain.getWatershedZ(-131, -1);
    const zSouthEnd = this.terrain.getWatershedZ(-131, +1);
    for (let i = 1; i < 24; i++) {
      const z = N.lerp(zNorthEnd, zSouthEnd, i / 24);
      const x = -131.5 - Math.sin((i / 24) * Math.PI) * 3.5;
      const y = this.terrain.getElevationAt(x, z) + 0.95;
      pts.push(new THREE.Vector3(x, y, z));
    }

    // Zuidelijke kam van de Alpen (x=-132) terug naar de kust (x=94)
    for (let i = 0; i <= 48; i++) {
      const x = N.lerp(-131, 94, i / 48);
      const z = this.terrain.getWatershedZ(x, +1);
      const y = this.terrain.getElevationAt(x, z) + 0.85;
      pts.push(new THREE.Vector3(x, y, z));
    }

    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeom = new THREE.TubeGeometry(curve, 220, 0.58, 6, false);
    this.watershedMat = new THREE.MeshStandardMaterial({
      color: 0xd9b872,
      emissive: 0x8f6b2b,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      transparent: true,
      opacity: 0.88
    });
    this.watershedMesh = new THREE.Mesh(tubeGeom, this.watershedMat);
    this.zonesGroup.add(this.watershedMesh);
  };

  // =========================================================================
  // 2. Duidelijke zonegrenzen: Bovenloop | Middenloop | Benedenloop
  // =========================================================================
  RhineProcesses.prototype._buildZoneDividers = function () {
    const b = this.terrain.bounds;
    const self = this;

    // Twee subtiele terrein-volgende scheidingslijnen bij x = -42 en x = +48
    function buildDividerLine(xPos) {
      const pts = [];
      const zStart = self.terrain.getWatershedZ(xPos, -1);
      const zEnd = self.terrain.getWatershedZ(xPos, +1);
      for (let i = 0; i <= 40; i++) {
        const z = N.lerp(zStart, zEnd, i / 40);
        const y = self.terrain.getElevationAt(xPos, z) + 0.65;
        pts.push(new THREE.Vector3(xPos, y, z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeom = new THREE.TubeGeometry(curve, 64, 0.36, 5, false);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfaf9f5,
        transparent: true,
        opacity: 0.72
      });
      const mesh = new THREE.Mesh(tubeGeom, mat);
      self.zonesGroup.add(mesh);
    }

    buildDividerLine(b.X_BOVEN_END);
    buildDividerLine(b.X_MIDDEN_END);

    // Drie kleurgecodeerde onderbalk-stroken langs de voorzijde van de maquette (+Z)
    // zodat Bovenloop / Middenloop / Benedenloop altijd direct visueel gescheiden zijn!
    this.zoneStrips = {};
    const strips = [
      { key: 'bovenloop',   x0: b.X_MIN,        x1: b.X_BOVEN_END,  color: 0x2e6485 }, // Alpiene staalblauw
      { key: 'middenloop',  x0: b.X_BOVEN_END,  x1: b.X_MIDDEN_END, color: 0x214037 }, // Diep museumgroen
      { key: 'benedenloop', x0: b.X_MIDDEN_END, x1: b.X_MAX,        color: 0xb08f56 }  // Warm deltageel/zand
    ];

    for (let i = 0; i < strips.length; i++) {
      const st = strips[i];
      const w = st.x1 - st.x0 - 0.8;
      const geom = new THREE.BoxGeometry(w, 1.85, 0.9);
      const mat = new THREE.MeshBasicMaterial({
        color: st.color,
        transparent: true,
        opacity: 0.90
      });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.set((st.x0 + st.x1) * 0.5, b.BASE_Y + 0.92, b.Z_MAX + 0.55);
      this.zonesGroup.add(mesh);
      this.zoneStrips[st.key] = mesh;
    }
  };

  // =========================================================================
  // 3. Stromende water- en sedimentdeeltjes langs de hele Rijn (sortering!)
  // =========================================================================
  RhineProcesses.prototype._buildSedimentParticles = function () {
    const count = 340;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const meta = [];
    const rng = N.createRNG(55123);

    for (let i = 0; i < count; i++) {
      // 70% hoofdrivier, 18% zijrivieren, 12% delta-armen
      const r = rng();
      let mode = 'main';
      let branchIdx = 0;
      if (r > 0.70 && r <= 0.88) {
        mode = 'trib';
        branchIdx = Math.floor(rng() * this.terrain.tributaries.length);
      } else if (r > 0.88) {
        mode = 'delta';
        branchIdx = Math.floor(rng() * this.terrain.deltaBranches.length);
      }

      meta.push({
        mode: mode,
        branchIdx: branchIdx,
        u: rng(),
        lateral: (rng() - 0.5) * 1.45,
        speedScale: 0.8 + rng() * 0.45
      });
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(col, 3));

    const mat = new THREE.PointsMaterial({
      size: 2.3,
      map: this.textures.softParticle,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      sizeAttenuation: true
    });

    this.sedParticles = new THREE.Points(geom, mat);
    this.sedParticles.frustumCulled = false;
    this.sedMeta = meta;
    this.group.add(this.sedParticles);
  };

  // =========================================================================
  // 4. Stromingspijlen (zijrivieren -> hoofdrivier + stootoever-erosie)
  // =========================================================================
  RhineProcesses.prototype._buildFlowArrows = function () {
    this.tribArrows = [];
    const tribs = this.terrain.tributaries;
    for (let t = 0; t < tribs.length; t++) {
      for (let k = 0; k < 2; k++) {
        const arrow = createArrow3D(6.5, 0x3b8fb3, 0.82);
        this.zonesGroup.add(arrow);
        this.tribArrows.push({
          mesh: arrow,
          trib: tribs[t],
          phase: k * 0.5 + t * 0.17
        });
      }
    }

    // Meander-erosiepijl bij de grote stootoever (x = 10, z = +21.5)
    this.meanderErosionArrow = createArrow3D(7.5, 0xc96444, 0.85);
    const mx = 10;
    const mz = this.terrain.getMainRiverZ(mx);
    const my = this.terrain.getRiverWaterY(mx) + 1.8;
    this.meanderErosionArrow.position.set(mx, my, mz + 3.2);
    this.meanderErosionArrow.rotation.y = -Math.PI * 0.5; // Wijst naar de buitenbocht (+Z)
    this.zonesGroup.add(this.meanderErosionArrow);
  };

  // =========================================================================
  // 5. Interactief "Volg de Rijn" positiebaken langs het riviertraject
  // =========================================================================
  RhineProcesses.prototype._buildJourneyBeacon = function () {
    const grp = new THREE.Group();

    const ringGeom = new THREE.RingGeometry(2.0, 3.1, 24);
    ringGeom.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf6f4ee,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(ringGeom, ringMat);
    ring.position.y = 0.55;
    grp.add(ring);

    const pinGeom = new THREE.SphereGeometry(1.45, 16, 12);
    const pinMat = new THREE.MeshStandardMaterial({
      color: 0xc9b28a,
      emissive: 0x214037,
      emissiveIntensity: 0.45,
      roughness: 0.25
    });
    const pin = new THREE.Mesh(pinGeom, pinMat);
    pin.position.y = 3.2;
    grp.add(pin);

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 2.8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf6f4ee })
    );
    stem.position.y = 1.6;
    grp.add(stem);

    this.beaconRing = ring;
    this.beaconPin = pin;
    this.beaconGroup = grp;
    this.group.add(grp);
  };

  RhineProcesses.prototype.update = function (dt, riverProgress, showBeacon) {
    this.time += dt;
    const b = this.terrain.bounds;

    // 1. Update sediment- en waterstroomdeeltjes (snel in bovenloop, traag in delta!)
    const pos = this.sedParticles.geometry.attributes.position.array;
    const col = this.sedParticles.geometry.attributes.color.array;
    const meta = this.sedMeta;

    for (let i = 0; i < meta.length; i++) {
      const m = meta[i];

      if (m.mode === 'main') {
        // Snelheid neemt af van hoog (Alpen) naar laag (Noordzee)!
        const zoneSpeed = m.u < 0.36 ? 0.085 : (m.u < 0.74 ? 0.052 : 0.028);
        m.u = (m.u + dt * zoneSpeed * m.speedScale) % 1.0;

        const x = N.lerp(b.X_SOURCE + 1, 124, m.u);
        const halfW = this.terrain.getMainRiverHalfWidth(Math.min(x, 112));
        const spread = x > 106 ? (x - 106) * 0.75 : 0;
        const z = this.terrain.getMainRiverZ(Math.min(x, 112)) + m.lateral * (halfW * 0.65 + spread);
        const y = this.terrain.getRiverWaterY(x) + 0.42;

        pos[i * 3] = x;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = z;

        // Kleur toont sortering: wit schuim / grijs grind -> warm zand -> fijn slib
        if (x < b.X_BOVEN_END) {
          col[i * 3] = 0.88; col[i * 3 + 1] = 0.94; col[i * 3 + 2] = 0.98;
        } else if (x < b.X_MIDDEN_END) {
          col[i * 3] = 0.86; col[i * 3 + 1] = 0.78; col[i * 3 + 2] = 0.58;
        } else {
          col[i * 3] = 0.78; col[i * 3 + 1] = 0.66; col[i * 3 + 2] = 0.46;
        }
      } else if (m.mode === 'trib') {
        const trib = this.terrain.tributaries[m.branchIdx];
        m.u = (((m.u + dt * 0.14 * m.speedScale) % 1.0) + 1.0) % 1.0;
        const idxF = m.u * (trib.pts.length - 1);
        const i0 = N.clamp(Math.floor(idxF), 0, trib.pts.length - 1);
        const i1 = Math.min(trib.pts.length - 1, i0 + 1);
        const f = idxF - i0;
        const x = N.lerp(trib.pts[i0].x, trib.pts[i1].x, f);
        const z = N.lerp(trib.pts[i0].z, trib.pts[i1].z, f) + m.lateral * 0.7;
        const y = N.lerp(trib.startY, trib.endY, Math.pow(m.u, 0.85)) + 0.4;

        pos[i * 3] = x;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = z;
        col[i * 3] = 0.75; col[i * 3 + 1] = 0.90; col[i * 3 + 2] = 0.96;
      } else {
        const br = this.terrain.deltaBranches[m.branchIdx];
        m.u = (((m.u + dt * 0.08 * m.speedScale) % 1.0) + 1.0) % 1.0;
        const idxF = m.u * (br.pts.length - 1);
        const i0 = N.clamp(Math.floor(idxF), 0, br.pts.length - 1);
        const i1 = Math.min(br.pts.length - 1, i0 + 1);
        const f = idxF - i0;
        const x = N.lerp(br.pts[i0].x, br.pts[i1].x, f);
        const z = N.lerp(br.pts[i0].z, br.pts[i1].z, f) + m.lateral * 1.1;
        const y = this.terrain.getRiverWaterY(x) + 0.36;

        pos[i * 3] = x;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = z;
        col[i * 3] = 0.80; col[i * 3 + 1] = 0.69; col[i * 3 + 2] = 0.48;
      }
    }

    this.sedParticles.geometry.attributes.position.needsUpdate = true;
    this.sedParticles.geometry.attributes.color.needsUpdate = true;

    // 2. Update zijrivier-stromingspijlen
    if (this.zonesVisible) {
      for (let i = 0; i < this.tribArrows.length; i++) {
        const a = this.tribArrows[i];
        const u = (((a.phase + this.time * 0.14) % 1.0) + 1.0) % 1.0;
        const pts = a.trib.pts;
        const idxF = u * (pts.length - 1);
        const i0 = N.clamp(Math.floor(idxF), 0, pts.length - 1);
        const i1 = Math.min(pts.length - 1, i0 + 1);
        const f = idxF - i0;

        const x = N.lerp(pts[i0].x, pts[i1].x, f);
        const z = N.lerp(pts[i0].z, pts[i1].z, f);
        const y = N.lerp(a.trib.startY, a.trib.endY, Math.pow(u, 0.85)) + 1.8;

        const dx = pts[i1].x - pts[i0].x;
        const dz = pts[i1].z - pts[i0].z;
        const angle = Math.atan2(-dz, dx);
        const fade = Math.sin(u * Math.PI);

        a.mesh.position.set(x, y, z);
        a.mesh.rotation.y = angle;
        a.mesh.userData.mat.opacity = 0.85 * fade;
      }

      // Subtiele puls op de meander-erosiepijl
      const pulse = Math.sin(this.time * 3.2) * 0.8;
      const mz = this.terrain.getMainRiverZ(10);
      this.meanderErosionArrow.position.z = mz + 3.4 + pulse;
      const highlightMeander = this.activeZone === 'middenloop' || this.activeHotspotId === 'meander';
      this.meanderErosionArrow.userData.mat.opacity = highlightMeander ? 0.95 : 0.48;

      // Subtiele gloed op de waterscheiding bij selectie
      this.watershedMat.emissiveIntensity = this.activeHotspotId === 'waterscheiding'
        ? 0.65 + Math.sin(this.time * 4.0) * 0.2
        : 0.30;
    }

    // 3. Update "Volg de Rijn" positiebaken
    this.beaconGroup.visible = !!showBeacon;
    if (this.beaconGroup.visible) {
      const x = N.lerp(b.X_SOURCE, 112, N.clamp(riverProgress, 0, 1));
      const z = this.terrain.getMainRiverZ(x);
      const y = this.terrain.getRiverWaterY(x);
      this.beaconGroup.position.set(x, y, z);
      const s = 1.0 + Math.sin(this.time * 4.0) * 0.14;
      this.beaconRing.scale.set(s, s, 1);
      this.beaconPin.position.y = 3.2 + Math.sin(this.time * 3.0) * 0.35;
    }
  };

  global.RhineProcesses = RhineProcesses;
})(window);
