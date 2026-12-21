/* ==========================================================================
   js/magma.js — Inwendig magmasysteem & oppervlakte-lavastromen voor het
   detailmodel Schildvulkaan 3D (90°-doorsnede).
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.ShieldNoise;

  function ShieldMagma(scene, terrain, textures) {
    this.scene = scene;
    this.terrain = terrain;
    this.textures = textures;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.cutawayGroup = new THREE.Group();
    this.group.add(this.cutawayGroup);

    this.cutawayEnabled = true;
    this.time = 0;

    this.magmaTex = textures.magma.map.clone();
    this.magmaTex.wrapS = THREE.RepeatWrapping;
    this.magmaTex.wrapT = THREE.RepeatWrapping;
    this.magmaTex.needsUpdate = true;

    this.magmaBump = textures.magma.bump.clone();
    this.magmaBump.wrapS = THREE.RepeatWrapping;
    this.magmaBump.wrapT = THREE.RepeatWrapping;
    this.magmaBump.needsUpdate = true;

    this.magmaMat = new THREE.MeshStandardMaterial({
      map: this.magmaTex,
      bumpMap: this.magmaBump,
      bumpScale: 0.25,
      emissive: new THREE.Color(0xf0621e),
      emissiveMap: this.magmaTex,
      emissiveIntensity: 1.45,
      roughness: 0.36,
      metalness: 0.05
    });

    this.dikeMat = new THREE.MeshStandardMaterial({
      map: this.magmaTex,
      bumpMap: this.magmaBump,
      bumpScale: 0.2,
      emissive: new THREE.Color(0xe65218),
      emissiveMap: this.magmaTex,
      emissiveIntensity: 1.2,
      roughness: 0.45,
      metalness: 0.05
    });

    this.flowAlbedo = textures.lavaFlow.map.clone();
    this.flowAlbedo.wrapS = THREE.ClampToEdgeWrapping;
    this.flowAlbedo.wrapT = THREE.RepeatWrapping;
    this.flowAlbedo.needsUpdate = true;

    this.flowEmissive = textures.lavaFlow.emissiveMap.clone();
    this.flowEmissive.wrapS = THREE.ClampToEdgeWrapping;
    this.flowEmissive.wrapT = THREE.RepeatWrapping;
    this.flowEmissive.needsUpdate = true;

    this.flowBump = textures.lavaFlow.bumpMap.clone();
    this.flowBump.wrapS = THREE.ClampToEdgeWrapping;
    this.flowBump.wrapT = THREE.RepeatWrapping;
    this.flowBump.needsUpdate = true;

    this.lavaFlowMat = new THREE.MeshStandardMaterial({
      map: this.flowAlbedo,
      emissive: new THREE.Color(0xff6b22),
      emissiveMap: this.flowEmissive,
      emissiveIntensity: 1.45,
      bumpMap: this.flowBump,
      bumpScale: 0.34,
      roughness: 0.62,
      metalness: 0.04,
      side: THREE.DoubleSide
    });

    this._buildMantlePlumeAndChamber();
    this._buildSummitConduitAndLake();
    this._buildRiftDikeAndFissure();
    this._buildCutawayLavaTube();
    this._buildSurfaceLavaRivers();
    this._buildMagmaParticles();

    this.plumeLight = new THREE.PointLight(0xff6620, 1.35, 62, 1.6);
    this.plumeLight.position.set(8, -14, 8);
    this.cutawayGroup.add(this.plumeLight);

    this.summitLight = new THREE.PointLight(0xff7224, 1.0, 58, 1.5);
    this.summitLight.position.set(0, 22, 0);
    this.group.add(this.summitLight);

    this.fissureLight = new THREE.PointLight(0xff6a1e, 0.0, 54, 1.5);
    this.fissureLight.position.set(30, 14, -5);
    this.group.add(this.fissureLight);

    this.update(3.0, 0.016);
  }

  ShieldMagma.prototype._buildMantlePlumeAndChamber = function () {
    const plumeGeo = new THREE.CylinderGeometry(3.5, 7.6, 22.0, 24, 14, false);
    const pPos = plumeGeo.attributes.position;
    for (let i = 0; i < pPos.count; i++) {
      const vx = pPos.getX(i);
      const vy = pPos.getY(i);
      const vz = pPos.getZ(i);
      const ang = Math.atan2(vz, vx);
      const wave = 1.0 + Math.sin(vy * 0.35 + ang * 2.0) * 0.08 + N.noise2D(vx * 0.25, vy * 0.2) * 0.09;
      pPos.setXYZ(i, vx * wave, vy, vz * wave);
    }
    plumeGeo.computeVertexNormals();
    this.plumeMesh = new THREE.Mesh(plumeGeo, this.magmaMat);
    this.plumeMesh.position.set(0, -18.8, 0);
    this.cutawayGroup.add(this.plumeMesh);

    const chGeo = new THREE.SphereGeometry(1, 28, 18);
    const cPos = chGeo.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      const vx = cPos.getX(i);
      const vy = cPos.getY(i);
      const vz = cPos.getZ(i);
      const warp = 1.0 + N.noise2D(vx * 2.2 + vy * 1.4, vz * 2.2 - vy) * 0.11;
      cPos.setXYZ(i, vx * warp, vy * warp, vz * warp);
    }
    chGeo.computeVertexNormals();
    this.chamberMesh = new THREE.Mesh(chGeo, this.magmaMat);
    this.chamberMesh.position.set(0, -4.0, 0);
    this.chamberMesh.scale.set(13.2, 4.4, 13.2);
    this.cutawayGroup.add(this.chamberMesh);
  };

  ShieldMagma.prototype._buildSummitConduitAndLake = function () {
    const condGeo = new THREE.CylinderGeometry(1.85, 2.75, 1.0, 18, 8, false);
    condGeo.translate(0, 0.5, 0);
    this.conduitMesh = new THREE.Mesh(condGeo, this.magmaMat);
    this.conduitMesh.position.set(0, -2.0, 0);
    this.cutawayGroup.add(this.conduitMesh);

    this.lakeMat = new THREE.MeshStandardMaterial({
      map: this.magmaTex,
      bumpMap: this.magmaBump,
      bumpScale: 0.18,
      emissive: new THREE.Color(0xf5691c),
      emissiveMap: this.magmaTex,
      emissiveIntensity: 1.55,
      roughness: 0.34,
      metalness: 0.05,
      side: THREE.DoubleSide
    });

    const lakeR = global.SHIELD_CONSTS.CALDERA_R * 0.80;
    const mainGeo = new THREE.CircleGeometry(lakeR, 36, 0, Math.PI * 1.5);
    mainGeo.rotateX(-Math.PI / 2);
    this.lavaLakeMain = new THREE.Mesh(mainGeo, this.lakeMat);
    this.group.add(this.lavaLakeMain);

    const seGeo = new THREE.CircleGeometry(lakeR, 14, Math.PI * 1.5, Math.PI * 0.5);
    seGeo.rotateX(-Math.PI / 2);
    this.lavaLakeSE = new THREE.Mesh(seGeo, this.lakeMat);
    this.group.add(this.lavaLakeSE);
  };

  ShieldMagma.prototype._buildRiftDikeAndFissure = function () {
    const dikeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(6.5, -3.2, 0.22),
      new THREE.Vector3(14.5, -1.2, 0.22),
      new THREE.Vector3(22.5, 2.4, 0.10),
      new THREE.Vector3(28.0, 5.8, -1.8),
      new THREE.Vector3(33.5, 6.2, -5.2)
    ]);
    const dikeGeo = new THREE.TubeGeometry(dikeCurve, 36, 0.92, 10, false);
    this.riftDikeMesh = new THREE.Mesh(dikeGeo, this.dikeMat);
    this.cutawayGroup.add(this.riftDikeMesh);

    const riser1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(21.5, 1.8, 0.10),
      new THREE.Vector3(22.2, 5.5, -1.2),
      new THREE.Vector3(23.5, 9.2, -2.9)
    ]);
    this.riftRiser1 = new THREE.Mesh(new THREE.TubeGeometry(riser1, 16, 0.65, 8, false), this.dikeMat);
    this.cutawayGroup.add(this.riftRiser1);

    const segs = 20;
    const fGeo = new THREE.BufferGeometry();
    const positions = new Float32Array((segs + 1) * 2 * 3);
    const uvs = new Float32Array((segs + 1) * 2 * 2);
    const indices = [];

    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      uvs[s * 4] = 0;
      uvs[s * 4 + 1] = u * 3.0;
      uvs[s * 4 + 2] = 1;
      uvs[s * 4 + 3] = u * 3.0;
    }
    for (let s = 0; s < segs; s++) {
      const a = s * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }

    fGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    fGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    fGeo.setIndex(indices);

    this.fissureMat = new THREE.MeshStandardMaterial({
      map: this.magmaTex,
      emissive: new THREE.Color(0xff7824),
      emissiveMap: this.magmaTex,
      emissiveIntensity: 1.7,
      roughness: 0.35,
      side: THREE.DoubleSide
    });

    this.fissureMesh = new THREE.Mesh(fGeo, this.fissureMat);
    this.fissureSegs = segs;
    this.group.add(this.fissureMesh);
  };

  ShieldMagma.prototype._buildCutawayLavaTube = function () {
    const msRef = this.terrain.getMorphState(4.0);
    const xs = [25.0, 32.0, 39.5, 46.5, 52.0];
    const tubePts = xs.map((x, idx) => {
      const surfY = this.terrain.getElevationAtState(x, 0, msRef);
      const depthBelow = idx === xs.length - 1 ? 0.95 : 1.55;
      return new THREE.Vector3(x, Math.max(-0.4, surfY - depthBelow), 0.16);
    });
    const curve = new THREE.CatmullRomCurve3(tubePts);

    const shellMat = new THREE.MeshStandardMaterial({
      color: 0x262425,
      roughness: 0.92,
      metalness: 0.04
    });
    this.lavaTubeShell = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.86, 10, false), shellMat);
    this.lavaTubeShell.position.z = -0.22;
    this.cutawayGroup.add(this.lavaTubeShell);

    this.lavaTubeCoreMat = new THREE.MeshStandardMaterial({
      map: this.magmaTex,
      emissive: new THREE.Color(0xf26720),
      emissiveMap: this.magmaTex,
      emissiveIntensity: 1.4,
      roughness: 0.38
    });
    this.lavaTubeCore = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.54, 10, false), this.lavaTubeCoreMat);
    this.lavaTubeCore.position.z = 0.04;
    this.cutawayGroup.add(this.lavaTubeCore);
  };

  ShieldMagma.prototype._buildSurfaceLavaRivers = function () {
    this.lavaRiversGroup = new THREE.Group();
    this.group.add(this.lavaRiversGroup);

    const riverSpecs = [
      {
        pts: [
          [26.5, -4.2],
          [34.0, -7.2],
          [42.5, -10.2],
          [49.5, -12.6],
          [55.5, -14.8],
          [60.2, -16.2]
        ],
        baseWidth: 2.35,
        endWidth: 4.1,
        segs: 34,
        fromFissure: true
      },
      {
        pts: [
          [35.5, -7.4],
          [42.0, -13.5],
          [47.5, -19.8],
          [52.5, -24.5]
        ],
        baseWidth: 1.75,
        endWidth: 2.8,
        segs: 26,
        fromFissure: true
      },
      {
        pts: [
          [-5.8, -4.8],
          [-15.5, -12.5],
          [-26.0, -21.0],
          [-36.5, -27.5]
        ],
        baseWidth: 1.9,
        endWidth: 2.7,
        segs: 26,
        fromFissure: false
      },
      {
        pts: [
          [-5.2, 5.4],
          [-14.5, 13.8],
          [-24.5, 22.8],
          [-34.0, 29.2]
        ],
        baseWidth: 1.75,
        endWidth: 2.45,
        segs: 26,
        fromFissure: false
      }
    ];

    this.rivers = [];
    for (let i = 0; i < riverSpecs.length; i++) {
      const spec = riverSpecs[i];
      const curve2D = new THREE.SplineCurve(
        spec.pts.map(function (p) {
          return new THREE.Vector2(p[0], p[1]);
        })
      );
      const segs = spec.segs;
      const geo = new THREE.BufferGeometry();
      const positions = new Float32Array((segs + 1) * 2 * 3);
      const uvs = new Float32Array((segs + 1) * 2 * 2);
      const indices = [];

      for (let s = 0; s <= segs; s++) {
        const u = s / segs;
        uvs[s * 4] = 0;
        uvs[s * 4 + 1] = u * 4.5;
        uvs[s * 4 + 2] = 1;
        uvs[s * 4 + 3] = u * 4.5;
      }
      for (let s = 0; s < segs; s++) {
        const a = s * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, c, b, b, c, d);
      }

      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);

      const mesh = new THREE.Mesh(geo, this.lavaFlowMat);
      mesh.receiveShadow = true;
      this.lavaRiversGroup.add(mesh);

      this.rivers.push({
        mesh: mesh,
        geo: geo,
        curve2D: curve2D,
        spec: spec,
        segs: segs
      });
    }
  };

  ShieldMagma.prototype._buildMagmaParticles = function () {
    const count = 56;
    const positions = new Float32Array(count * 3);
    const meta = [];

    for (let i = 0; i < count; i++) {
      meta.push({
        phase: Math.random(),
        speed: 0.16 + Math.random() * 0.22,
        radial: Math.random() * 0.85,
        angle: Math.random() * Math.PI * 0.5,
        isRift: i >= 38
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0xffd584,
      map: this.textures.softParticle,
      size: 2.2,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.magmaParticles = new THREE.Points(geo, mat);
    this.magmaParticleMeta = meta;
    this.cutawayGroup.add(this.magmaParticles);
  };

  ShieldMagma.prototype.setCutaway = function (enabled) {
    this.cutawayEnabled = !!enabled;
    this.cutawayGroup.visible = this.cutawayEnabled;
    this.lavaLakeSE.visible = !this.cutawayEnabled;
  };

  ShieldMagma.prototype.update = function (progress, dt) {
    const step = Math.min(dt || 0.016, 0.05);
    this.time += step;
    const ms = this.terrain.getMorphState(progress);

    const magmaRate = 0.14 + ms.inflation * 0.14 + ms.fountainIntensity * 0.28 + ms.lavaHeat * 0.14;
    this.magmaTex.offset.y -= step * magmaRate;
    this.magmaTex.offset.x = Math.sin(this.time * 0.5) * 0.10;
    this.magmaBump.offset.copy(this.magmaTex.offset);

    const riverRate = 0.24 + ms.fountainIntensity * 0.32 + ms.tubeActive * 0.18;
    if (ms.lavaHeat > 0.08) {
      this.flowAlbedo.offset.y -= step * riverRate * ms.lavaHeat;
      this.flowEmissive.offset.y = this.flowAlbedo.offset.y;
      this.flowBump.offset.y = this.flowAlbedo.offset.y;
    }

    const pulse = 1.0 + Math.sin(this.time * (2.2 + ms.inflation * 2.8)) * (0.018 + ms.inflation * 0.022);
    const rx = N.lerp(9.8, 14.8, ms.chamberFill) * (1.0 + ms.inflation * 0.10) * pulse;
    const ry = N.lerp(3.0, 5.2, ms.chamberFill) * (1.0 + ms.inflation * 0.14) * pulse;
    const chamberY = N.lerp(-6.2, -3.4, ms.shieldGrowth) + ms.inflation * 0.85;

    this.chamberMesh.position.y = chamberY;
    this.chamberMesh.scale.set(rx, ry, rx);

    const heat = 0.95 + ms.inflation * 0.55 + ms.fountainIntensity * 0.72 - ms.cooling * 0.35;
    this.magmaMat.emissiveIntensity = N.clamp(heat, 0.75, 2.05);
    this.plumeLight.intensity = N.clamp(heat * 1.05, 0.8, 2.2);

    const summitY = this.terrain.getElevationAtState(0, 0, ms);
    const condStart = chamberY + ry * 0.45;
    const lakeY = summitY + N.lerp(0.15, 1.35, ms.lakeLevel);
    this.conduitMesh.position.y = condStart;
    const condR = 0.75 + ms.shieldGrowth * 0.28 + ms.fountainIntensity * 0.22;
    this.conduitMesh.scale.set(condR, Math.max(2.0, lakeY - condStart), condR);

    const lakeScale = N.lerp(0.55, 1.02, ms.shieldGrowth);
    this.lavaLakeMain.position.y = lakeY;
    this.lavaLakeMain.scale.set(lakeScale, 1, lakeScale);
    this.lavaLakeSE.position.y = lakeY;
    this.lavaLakeSE.scale.set(lakeScale, 1, lakeScale);
    this.lakeMat.emissiveIntensity = N.clamp(0.75 + ms.inflation * 0.55 + ms.fountainIntensity * 0.9 - ms.cooling * 0.52, 0.25, 2.1);

    this.summitLight.position.y = lakeY + 5.0;
    this.summitLight.intensity = N.clamp(0.55 + ms.inflation * 0.55 + ms.fountainIntensity * 1.4 - ms.cooling * 0.45, 0.15, 2.4);

    const showRift = ms.riftIntrusion > 0.06;
    this.riftDikeMesh.visible = showRift;
    this.riftRiser1.visible = ms.p > 2.1;
    if (showRift) {
      const dikeHeat = ms.riftIntrusion * (1.0 - ms.cooling * 0.85);
      this.dikeMat.emissiveIntensity = N.lerp(0.05, 1.55, dikeHeat);
      this.dikeMat.color.setRGB(
        N.lerp(0.18, 1.0, dikeHeat),
        N.lerp(0.18, 0.92, dikeHeat),
        N.lerp(0.19, 0.84, dikeHeat)
      ).convertSRGBToLinear();
    }

    const showFissure = ms.fissureGlow > 0.03;
    this.fissureMesh.visible = showFissure;
    if (showFissure) {
      const fPos = this.fissureMesh.geometry.attributes.position;
      const fs = global.SHIELD_CONSTS.FISSURE_START;
      const fe = global.SHIELD_CONSTS.FISSURE_END;
      const dx = fe.x - fs.x;
      const dz = fe.z - fs.z;
      const len = Math.hypot(dx, dz) || 1;
      const nx = -dz / len;
      const nz = dx / len;
      const halfW = N.lerp(0.35, 1.05, ms.fissureGlow);

      for (let s = 0; s <= this.fissureSegs; s++) {
        const u = s / this.fissureSegs;
        const cx = N.lerp(fs.x, fe.x, u);
        const cz = N.lerp(fs.z, fe.z, u);
        const taper = Math.sin(u * Math.PI);
        const hw = halfW * (0.25 + taper * 0.75);
        const yL = this.terrain.getElevationAtState(cx - nx * hw, cz - nz * hw, ms) + 0.32;
        const yR = this.terrain.getElevationAtState(cx + nx * hw, cz + nz * hw, ms) + 0.32;
        fPos.setXYZ(s * 2, cx - nx * hw, yL, cz - nz * hw);
        fPos.setXYZ(s * 2 + 1, cx + nx * hw, yR, cz + nz * hw);
      }
      fPos.needsUpdate = true;
      this.fissureMesh.geometry.computeVertexNormals();
      this.fissureMat.emissiveIntensity = 0.5 + ms.fissureGlow * 1.45;
    }

    this.fissureLight.intensity = ms.fissureGlow * 2.1;

    const showTube = ms.p > 3.15;
    this.lavaTubeShell.visible = showTube;
    this.lavaTubeCore.visible = showTube;
    if (showTube) {
      const coreGlow = ms.tubeActive;
      this.lavaTubeCoreMat.emissiveIntensity = N.lerp(0.06, 1.55, coreGlow);
      this.lavaTubeCoreMat.color.setRGB(
        N.lerp(0.16, 1.0, coreGlow),
        N.lerp(0.16, 0.90, coreGlow),
        N.lerp(0.17, 0.80, coreGlow)
      ).convertSRGBToLinear();
    }

    const showRivers = ms.flowAdvance > 0.03;
    this.lavaRiversGroup.visible = showRivers;
    if (showRivers) {
      this.lavaFlowMat.emissiveIntensity = N.lerp(0.03, 1.65, ms.lavaHeat);
      this.lavaFlowMat.roughness = N.lerp(0.84, 0.54, ms.lavaHeat);

      for (let i = 0; i < this.rivers.length; i++) {
        const rv = this.rivers[i];
        const advance = rv.spec.fromFissure
          ? N.clamp(ms.flowAdvance * 1.05, 0.08, 1.0)
          : N.clamp(ms.flowAdvance * 0.92, 0.08, 1.0);
        const pos = rv.geo.attributes.position;

        for (let s = 0; s <= rv.segs; s++) {
          const u = (s / rv.segs) * advance;
          const pt = rv.curve2D.getPoint(u);
          const tan = rv.curve2D.getTangent(u);
          const nx = -tan.y;
          const nz = tan.x;
          const halfW = N.lerp(rv.spec.baseWidth, rv.spec.endWidth, u) * 0.5 * (0.45 + 0.55 * Math.min(1, s / 3));

          const lx = pt.x - nx * halfW;
          const lz = pt.y - nz * halfW;
          const rxp = pt.x + nx * halfW;
          const rzp = pt.y + nz * halfW;

          const ly = Math.max(this.terrain.getElevationAtState(lx, lz, ms) + 0.24, global.SHIELD_CONSTS.SEA_Y + 0.14);
          const ry2 = Math.max(this.terrain.getElevationAtState(rxp, rzp, ms) + 0.24, global.SHIELD_CONSTS.SEA_Y + 0.14);

          pos.setXYZ(s * 2, lx, ly, lz);
          pos.setXYZ(s * 2 + 1, rxp, ry2, rzp);
        }
        pos.needsUpdate = true;
        rv.geo.computeVertexNormals();
      }
    }

    const pPos = this.magmaParticles.geometry.attributes.position;
    for (let i = 0; i < this.magmaParticleMeta.length; i++) {
      const m = this.magmaParticleMeta[i];
      m.phase = (m.phase + step * m.speed * (0.8 + ms.fountainIntensity * 0.9)) % 1.0;
      const t = m.phase;

      if (m.isRift && showRift && ms.cooling < 0.8) {
        const x = N.lerp(7.0, 32.0, t);
        const y = N.lerp(-3.0, 6.2, t) + Math.sin(t * 6.0) * 0.5;
        const z = N.lerp(0.6, -2.5, t * t);
        pPos.setXYZ(i, x, y, z);
      } else {
        const y = N.lerp(-29.0, lakeY - 0.5, t);
        const spread = y < -10 ? N.lerp(5.5, 2.2, (y + 29) / 19) : y < 1 ? 6.5 : 1.7;
        const rad = m.radial * spread;
        const x = Math.cos(m.angle) * rad + 0.4;
        const z = Math.sin(m.angle) * rad + 0.4;
        pPos.setXYZ(i, x, y, z);
      }
    }
    pPos.needsUpdate = true;
  };

  global.ShieldMagma = ShieldMagma;
})(window);
