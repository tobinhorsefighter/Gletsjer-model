/* ==========================================================================
   js/magma.js — Inwendig magmasysteem van de Hawaï-eilandenketen:
   - Vaste mantelpluim (hotspot) onder Big Island (x = +22) + tak naar Lōʻihi (x = +68)
   - Afgesneden, gestolde oude kraterpijpen onder Kauaʻi, Oʻahu en Maui (in doorsnede)
   - Duidelijke 3D-plaatbewegingspijlen (Pacifische Plaat -> NW) op de oceanische korst
   - Ondiepe magmakamer, topcaldera-lavameer, East Rift Zone dike, lavatunnel & lavarivieren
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

    // 1. Vloeiende hete basaltmagma-materialen (UV-scroll + bump)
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
      bumpScale: 0.24,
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
      emissiveIntensity: 1.25,
      roughness: 0.45,
      metalness: 0.05
    });

    // 2. Realistische basalt-lavastroom (donkere pāhoehoe-korst + gloeiende stroomkern)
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

    this._buildStationaryHotspotAndLoihi();
    this._buildExtinctIslandConduits();
    this._buildPlateMotionArrows();
    this._buildBigIslandConduitAndLake();
    this._buildEastRiftDikeAndFissure();
    this._buildCutawayLavaTube();
    this._buildSurfaceLavaRivers();
    this._buildMagmaParticles();

    const hx = global.SHIELD_CONSTS.HOTSPOT_X;
    this.plumeLight = new THREE.PointLight(0xff6620, 1.4, 68, 1.6);
    this.plumeLight.position.set(hx, -14, 14);
    this.cutawayGroup.add(this.plumeLight);

    this.summitLight = new THREE.PointLight(0xff7224, 1.0, 52, 1.5);
    this.summitLight.position.set(hx, 21, -2);
    this.group.add(this.summitLight);

    this.fissureLight = new THREE.PointLight(0xff6a1e, 0.0, 48, 1.5);
    this.fissureLight.position.set(39, 13, -5);
    this.group.add(this.fissureLight);

    this.update(3.0, 0.016);
  }

  /**
   * 1. Stilstaande mantelpluim (hotspot) bij x = HOTSPOT_X (+22), ondiepe magmakamer
   * van Big Island én zijtak naar de onderzeese vulkaan Kamaʻehuakanaloa (Lōʻihi, x = +68).
   */
  ShieldMagma.prototype._buildStationaryHotspotAndLoihi = function () {
    const hx = global.SHIELD_CONSTS.HOTSPOT_X;
    const lx = global.SHIELD_CONSTS.ISLAND_BASES.loihi.x;

    // Vaste opstijgende mantelpluim (verankerd in de diepe mantel!)
    const plumeGeo = new THREE.CylinderGeometry(3.2, 7.4, 23.0, 24, 14, false);
    const pPos = plumeGeo.attributes.position;
    for (let i = 0; i < pPos.count; i++) {
      const vx = pPos.getX(i);
      const vy = pPos.getY(i);
      const vz = pPos.getZ(i);
      const ang = Math.atan2(vz, vx);
      const wave = 1.0 + Math.sin(vy * 0.35 + ang * 2.0) * 0.08 + N.noise2D(vx * 0.25, vy * 0.2) * 0.08;
      pPos.setXYZ(i, vx * wave, vy, vz * wave);
    }
    plumeGeo.computeVertexNormals();
    this.plumeMesh = new THREE.Mesh(plumeGeo, this.magmaMat);
    this.plumeMesh.position.set(hx, -18.5, -0.3);
    this.cutawayGroup.add(this.plumeMesh);

    // Brede, ondiepe magmakamer direct onder Big Island
    const chGeo = new THREE.SphereGeometry(1, 26, 18);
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
    this.chamberMesh.position.set(hx, -3.8, -0.4);
    this.chamberMesh.scale.set(11.5, 4.0, 9.5);
    this.cutawayGroup.add(this.chamberMesh);

    // Zijtak vanuit de diepe mantelpluim naar de jonge onderzeese vulkaan Kamaʻehuakanaloa (Lōʻihi)
    const loihiCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hx + 3.5, -21.5, 0.12),
      new THREE.Vector3(hx + 18.0, -19.5, 0.12),
      new THREE.Vector3(hx + 34.0, -15.5, 0.12),
      new THREE.Vector3(lx - 4.0, -10.0, 0.12),
      new THREE.Vector3(lx, -4.5, 0.12)
    ]);
    this.loihiBranchMesh = new THREE.Mesh(
      new THREE.TubeGeometry(loihiCurve, 34, 1.05, 10, false),
      this.magmaMat
    );
    this.cutawayGroup.add(this.loihiBranchMesh);

    // Kleine onderzeese magmakamer onder Lōʻihi
    const lChGeo = new THREE.SphereGeometry(1, 16, 12);
    this.loihiChamber = new THREE.Mesh(lChGeo, this.magmaMat);
    this.loihiChamber.position.set(lx, -8.5, -0.2);
    this.loihiChamber.scale.set(4.5, 2.2, 3.8);
    this.cutawayGroup.add(this.loihiChamber);
  };

  /**
   * 2. Uitgedoofde, afgekoelde kraterpijpen onder Kauaʻi, Oʻahu en Maui in de z = 0 doorsnede!
   * Ze eindigen aan de onderkant van de oceanische korst: zichtbaar afgesneden van de hotspot!
   */
  ShieldMagma.prototype._buildExtinctIslandConduits = function () {
    const makeOldConduit = (colorHex, emissiveHex, emissiveInt, topR, botR) => {
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: emissiveHex,
        emissiveIntensity: emissiveInt,
        roughness: 0.92,
        metalness: 0.04
      });
      const grp = new THREE.Group();

      // Afgekoelde verticale kraterpijp door korst & oud schild (stopt bij korstonderkant y = -18!)
      const pipeGeo = new THREE.CylinderGeometry(topR, botR, 1.0, 12);
      pipeGeo.translate(0, 0.5, 0);
      const pipe = new THREE.Mesh(pipeGeo, mat);
      grp.add(pipe);

      // Oude gestolde magmakamer-lens
      const oldCh = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), mat);
      oldCh.position.set(0, -6.5, 0);
      oldCh.scale.set(topR * 3.1, 2.0, 1.8);
      grp.add(oldCh);

      this.cutawayGroup.add(grp);
      return { group: grp, pipe: pipe, chamber: oldCh };
    };

    // Kauaʻi (5,1 mln jr): volledig afgekoeld donker basalt
    this.oldKauai = makeOldConduit(0x2d2e30, 0x000000, 0.0, 1.15, 1.5);
    // Oʻahu (3,0 mln jr): volledig afgekoeld donker basalt
    this.oldOahu = makeOldConduit(0x302e2e, 0x000000, 0.0, 1.35, 1.75);
    // Maui / Haleakalā (1,3 mln jr): slapend, nog een heel flauw warm restgloedje diep in de korst
    this.oldMaui = makeOldConduit(0x3a2a26, 0x5c1a0a, 0.28, 1.6, 2.1);
  };

  /**
   * 3. Drie strakke 3D-plaatbewegingspijlen (wijzen naar links = NW) direct op de
   * oceanische korstlaag langs de z = 0 doorsnede!
   */
  ShieldMagma.prototype._buildPlateMotionArrows = function () {
    this.plateArrowsGroup = new THREE.Group();
    this.cutawayGroup.add(this.plateArrowsGroup);

    const arrowMat = new THREE.MeshBasicMaterial({
      color: 0xf7ebd2,
      transparent: true,
      opacity: 0.90
    });

    this.plateArrows = [];
    const baseXs = [-58, -28, 0];
    for (let i = 0; i < baseXs.length; i++) {
      const grp = new THREE.Group();
      // Schacht horizontaal langs X
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.85, 0.45), arrowMat);
      shaft.position.set(1.5, 0, 0);
      // Pijlpunt wijst strak naar links (-X = Noordwest!)
      const head = new THREE.Mesh(new THREE.ConeGeometry(1.55, 3.6, 6), arrowMat);
      head.rotation.z = Math.PI * 0.5;
      head.position.set(-4.6, 0, 0);
      grp.add(shaft, head);

      grp.position.set(baseXs[i], -14.8, 0.35);
      this.plateArrowsGroup.add(grp);
      this.plateArrows.push({ group: grp, baseX: baseXs[i], phase: i * 0.33 });
    }
  };

  /**
   * 4. Centrale kraterpijp & open lavameer in de topcaldera van Big Island (x = +22).
   */
  ShieldMagma.prototype._buildBigIslandConduitAndLake = function () {
    const hx = global.SHIELD_CONSTS.HOTSPOT_X;
    const condGeo = new THREE.CylinderGeometry(1.6, 2.4, 1.0, 18, 8, false);
    condGeo.translate(0, 0.5, 0);
    this.conduitMesh = new THREE.Mesh(condGeo, this.magmaMat);
    this.conduitMesh.position.set(hx, -2.0, -0.15);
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

    // Halve schijf voor BACK (z <= 0 -> theta in [0, PI] na rotateX(-PI/2)) + halve schijf voor FRONT (z >= 0)
    const lakeR = global.SHIELD_CONSTS.CALDERA_R * 0.80;
    const backGeo = new THREE.CircleGeometry(lakeR, 28, 0, Math.PI);
    backGeo.rotateX(-Math.PI / 2);
    this.lavaLakeBack = new THREE.Mesh(backGeo, this.lakeMat);
    this.lavaLakeBack.position.x = hx;
    this.group.add(this.lavaLakeBack);

    const frontGeo = new THREE.CircleGeometry(lakeR, 28, Math.PI, Math.PI);
    frontGeo.rotateX(-Math.PI / 2);
    this.lavaLakeFront = new THREE.Mesh(frontGeo, this.lakeMat);
    this.lavaLakeFront.position.x = hx;
    this.group.add(this.lavaLakeFront);
  };

  /**
   * 5. East Rift Zone magmagang (dike) & gloeiende oppervlakte-spleet op Big Island.
   */
  ShieldMagma.prototype._buildEastRiftDikeAndFissure = function () {
    const hx = global.SHIELD_CONSTS.HOTSPOT_X;
    const fs = global.SHIELD_CONSTS.FISSURE_START;
    const fe = global.SHIELD_CONSTS.FISSURE_END;

    const dikeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hx + 5.5, -2.8, 0.16),
      new THREE.Vector3(hx + 11.0, -0.4, 0.16),
      new THREE.Vector3(fs.x + 1.0, 4.2, -0.2),
      new THREE.Vector3((fs.x + fe.x) * 0.5, 6.2, -3.5),
      new THREE.Vector3(fe.x - 1.5, 5.2, fe.z + 0.8)
    ]);
    this.riftDikeMesh = new THREE.Mesh(
      new THREE.TubeGeometry(dikeCurve, 34, 0.82, 10, false),
      this.dikeMat
    );
    this.cutawayGroup.add(this.riftDikeMesh);

    const riserCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(fs.x - 0.5, 2.8, 0.0),
      new THREE.Vector3(fs.x + 0.4, 6.2, -1.2),
      new THREE.Vector3(fs.x + 1.2, 9.5, fs.z)
    ]);
    this.riftRiser = new THREE.Mesh(
      new THREE.TubeGeometry(riserCurve, 14, 0.58, 8, false),
      this.dikeMat
    );
    this.cutawayGroup.add(this.riftRiser);

    // Gloeiende oppervlakte-spleet langs FISSURE_START -> FISSURE_END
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

  /**
   * 6. Ondergrondse lavatunnel ingebed net onder de z = 0 doorsnede van Big Island.
   */
  ShieldMagma.prototype._buildCutawayLavaTube = function () {
    const msRef = this.terrain.getMorphState(4.0);
    const xs = [34.5, 39.0, 44.0, 48.5, 52.5];
    const tubePts = xs.map((x, idx) => {
      const surfY = this.terrain.getElevationAtState(x, 0, msRef);
      const depthBelow = idx === xs.length - 1 ? 0.85 : 1.45;
      return new THREE.Vector3(x, Math.max(-0.5, surfY - depthBelow), 0.14);
    });
    const curve = new THREE.CatmullRomCurve3(tubePts);

    const shellMat = new THREE.MeshStandardMaterial({
      color: 0x262425,
      roughness: 0.92,
      metalness: 0.04
    });
    this.lavaTubeShell = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.78, 10, false), shellMat);
    this.lavaTubeShell.position.z = -0.20;
    this.cutawayGroup.add(this.lavaTubeShell);

    this.lavaTubeCoreMat = new THREE.MeshStandardMaterial({
      map: this.magmaTex,
      emissive: new THREE.Color(0xf26720),
      emissiveMap: this.magmaTex,
      emissiveIntensity: 1.4,
      roughness: 0.38
    });
    this.lavaTubeCore = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.48, 10, false), this.lavaTubeCoreMat);
    this.lavaTubeCore.position.z = 0.04;
    this.cutawayGroup.add(this.lavaTubeCore);
  };

  /**
   * 7. Drie realistische basalt-lavarivieren over de intacte noord-/oosthelft (z <= 0) van Big Island.
   */
  ShieldMagma.prototype._buildSurfaceLavaRivers = function () {
    this.lavaRiversGroup = new THREE.Group();
    this.group.add(this.lavaRiversGroup);

    const riverSpecs = [
      {
        // Hoofdstroom 1: East Rift spleet -> zwarte lavadelta in de Pacifische Oceaan!
        pts: [
          [36.5, -3.6],
          [42.0, -6.2],
          [47.5, -9.2],
          [52.5, -11.8],
          [57.2, -13.6]
        ],
        baseWidth: 2.0,
        endWidth: 3.5,
        segs: 30,
        fromFissure: true
      },
      {
        // Hoofdstroom 2: Zijtak naar de noordoostkust van Big Island
        pts: [
          [43.0, -6.4],
          [47.5, -11.8],
          [51.5, -17.5],
          [54.5, -22.2]
        ],
        baseWidth: 1.5,
        endWidth: 2.35,
        segs: 24,
        fromFissure: true
      },
      {
        // Topstroom 3: Overloop vanuit de topcaldera over de noordwestflank van Big Island
        pts: [
          [18.2, -3.6],
          [13.0, -9.5],
          [8.0, -15.5],
          [4.2, -21.0]
        ],
        baseWidth: 1.65,
        endWidth: 2.25,
        segs: 24,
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
        uvs[s * 4 + 1] = u * 4.2;
        uvs[s * 4 + 2] = 1;
        uvs[s * 4 + 3] = u * 4.2;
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

  /**
   * 8. Stijgende magmadeeltjes in mantelpluim, Lōʻihi-zijtak & East Rift dike.
   */
  ShieldMagma.prototype._buildMagmaParticles = function () {
    const count = 64;
    const positions = new Float32Array(count * 3);
    const meta = [];

    for (let i = 0; i < count; i++) {
      let mode = 'plume';
      if (i >= 40 && i < 54) mode = 'rift';
      else if (i >= 54) mode = 'loihi';
      meta.push({
        phase: Math.random(),
        speed: 0.16 + Math.random() * 0.22,
        radial: (Math.random() - 0.5) * 2.0,
        mode: mode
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
    this.lavaLakeFront.visible = !this.cutawayEnabled;
  };

  ShieldMagma.prototype.update = function (progress, dt) {
    const step = Math.min(dt || 0.016, 0.05);
    this.time += step;
    const ms = this.terrain.getMorphState(progress);
    const hx = global.SHIELD_CONSTS.HOTSPOT_X;
    const lx = global.SHIELD_CONSTS.ISLAND_BASES.loihi.x;

    // UV-animatie voor vloeiend heet basaltmagma
    const magmaRate = 0.14 + ms.inflation * 0.14 + ms.fountainIntensity * 0.28 + ms.lavaHeat * 0.14;
    this.magmaTex.offset.y -= step * magmaRate;
    this.magmaTex.offset.x = Math.sin(this.time * 0.5) * 0.09;
    this.magmaBump.offset.copy(this.magmaTex.offset);

    const riverRate = 0.24 + ms.fountainIntensity * 0.32 + ms.tubeActive * 0.18;
    if (ms.lavaHeat > 0.08) {
      this.flowAlbedo.offset.y -= step * riverRate * ms.lavaHeat;
      this.flowEmissive.offset.y = this.flowAlbedo.offset.y;
      this.flowBump.offset.y = this.flowAlbedo.offset.y;
    }

    // 1. Vaste mantelpluim, Big Island magmakamer & Lōʻihi-kamer
    const pulse = 1.0 + Math.sin(this.time * (2.2 + ms.inflation * 2.8)) * (0.018 + ms.inflation * 0.022);
    const rx = N.lerp(8.8, 12.8, ms.chamberFill) * (1.0 + ms.inflation * 0.10) * pulse;
    const ry = N.lerp(2.8, 4.6, ms.chamberFill) * (1.0 + ms.inflation * 0.14) * pulse;
    const chamberY = N.lerp(-6.0, -3.5, ms.shieldGrowth) + ms.inflation * 0.75;

    this.chamberMesh.position.set(hx, chamberY, -0.4);
    this.chamberMesh.scale.set(rx, ry, rx * 0.85);

    const loihiTopY = this.terrain.getElevationAtState(lx, 0, ms);
    this.loihiChamber.position.set(lx, loihiTopY - 4.8, -0.2);

    const heat = 0.95 + ms.inflation * 0.55 + ms.fountainIntensity * 0.72 - ms.cooling * 0.32;
    this.magmaMat.emissiveIntensity = N.clamp(heat, 0.78, 2.05);
    this.plumeLight.intensity = N.clamp(heat * 1.1, 0.8, 2.2);

    // 2. Update uitgedoofde, afgesneden kraterpijpen van Kauaʻi, Oʻahu en Maui (bewegen mee met de plaat!)
    const placeOld = (obj, cx) => {
      const topY = this.terrain.getElevationAtState(cx, 0, ms) - 0.8;
      const botY = global.SHIELD_CONSTS.CRUST_BOTTOM_Y + 0.5;
      obj.group.position.set(cx, 0, 0.12);
      obj.pipe.position.y = botY;
      obj.pipe.scale.set(1, Math.max(4.0, topY - botY), 1);
    };
    placeOld(this.oldKauai, ms.kauaiX);
    placeOld(this.oldOahu, ms.oahuX);
    placeOld(this.oldMaui, ms.mauiX);

    // 3. Zacht glijdende 3D-plaatbewegingspijlen (Pacifische Plaat -> NW / -X)
    for (let i = 0; i < this.plateArrows.length; i++) {
      const a = this.plateArrows[i];
      const slide = ((this.time * 0.24 + a.phase) % 1.0) * 6.5;
      a.group.position.x = a.baseX - slide + 3.2;
    }

    // 4. Big Island kraterpijp & lavameer in topcaldera
    const summitY = this.terrain.getElevationAtState(hx, 0, ms);
    const condStart = chamberY + ry * 0.45;
    const lakeY = summitY + N.lerp(0.15, 1.25, ms.lakeLevel);
    this.conduitMesh.position.set(hx, condStart, -0.15);
    const condR = 0.75 + ms.shieldGrowth * 0.28 + ms.fountainIntensity * 0.22;
    this.conduitMesh.scale.set(condR, Math.max(2.0, lakeY - condStart), condR);

    const lakeScale = N.lerp(0.55, 1.02, ms.shieldGrowth);
    this.lavaLakeBack.position.set(hx, lakeY, 0);
    this.lavaLakeBack.scale.set(lakeScale, 1, lakeScale);
    this.lavaLakeFront.position.set(hx, lakeY, 0);
    this.lavaLakeFront.scale.set(lakeScale, 1, lakeScale);
    this.lakeMat.emissiveIntensity = N.clamp(0.75 + ms.inflation * 0.55 + ms.fountainIntensity * 0.9 - ms.cooling * 0.52, 0.25, 2.1);

    this.summitLight.position.set(hx, lakeY + 4.5, -2);
    this.summitLight.intensity = N.clamp(0.55 + ms.inflation * 0.55 + ms.fountainIntensity * 1.4 - ms.cooling * 0.45, 0.15, 2.4);

    // 5. East Rift Zone dike & gloeiende oppervlakte-spleet
    const showRift = ms.riftIntrusion > 0.06;
    this.riftDikeMesh.visible = showRift;
    this.riftRiser.visible = ms.p > 2.1;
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
      const halfW = N.lerp(0.32, 0.95, ms.fissureGlow);

      for (let s = 0; s <= this.fissureSegs; s++) {
        const u = s / this.fissureSegs;
        const cx = N.lerp(fs.x, fe.x, u);
        const cz = N.lerp(fs.z, fe.z, u);
        const taper = Math.sin(u * Math.PI);
        const hw = halfW * (0.25 + taper * 0.75);
        const yL = this.terrain.getElevationAtState(cx - nx * hw, cz - nz * hw, ms) + 0.30;
        const yR = this.terrain.getElevationAtState(cx + nx * hw, cz + nz * hw, ms) + 0.30;
        fPos.setXYZ(s * 2, cx - nx * hw, yL, cz - nz * hw);
        fPos.setXYZ(s * 2 + 1, cx + nx * hw, yR, cz + nz * hw);
      }
      fPos.needsUpdate = true;
      this.fissureMesh.geometry.computeVertexNormals();
      this.fissureMat.emissiveIntensity = 0.5 + ms.fissureGlow * 1.45;
    }
    this.fissureLight.intensity = ms.fissureGlow * 2.0;

    // 6. Doorsnede-lavatunnel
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

    // 7. Oppervlakte-lavarivieren op Big Island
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

          const lx2 = pt.x - nx * halfW;
          const lz2 = pt.y - nz * halfW;
          const rx2 = pt.x + nx * halfW;
          const rz2 = pt.y + nz * halfW;

          const ly = Math.max(this.terrain.getElevationAtState(lx2, lz2, ms) + 0.24, global.SHIELD_CONSTS.SEA_Y + 0.14);
          const ry2 = Math.max(this.terrain.getElevationAtState(rx2, rz2, ms) + 0.24, global.SHIELD_CONSTS.SEA_Y + 0.14);

          pos.setXYZ(s * 2, lx2, ly, lz2);
          pos.setXYZ(s * 2 + 1, rx2, ry2, rz2);
        }
        pos.needsUpdate = true;
        rv.geo.computeVertexNormals();
      }
    }

    // 8. Magmadeeltjes in mantelpluim, East Rift dike & Lōʻihi-zijtak
    const pPos = this.magmaParticles.geometry.attributes.position;
    for (let i = 0; i < this.magmaParticleMeta.length; i++) {
      const m = this.magmaParticleMeta[i];
      m.phase = (m.phase + step * m.speed * (0.85 + ms.fountainIntensity * 0.7)) % 1.0;
      const t = m.phase;

      if (m.mode === 'rift' && showRift && ms.cooling < 0.8) {
        const x = N.lerp(hx + 6.0, 42.0, t);
        const y = N.lerp(-2.5, 6.0, t) + Math.sin(t * 6.0) * 0.4;
        const z = N.lerp(0.6, -2.5, t * t);
        pPos.setXYZ(i, x, y, z);
      } else if (m.mode === 'loihi') {
        const x = N.lerp(hx + 4.0, lx, t);
        const y = N.lerp(-21.0, loihiTopY - 1.2, Math.pow(t, 1.15));
        pPos.setXYZ(i, x, y, 0.55);
      } else {
        const y = N.lerp(-29.0, lakeY - 0.5, t);
        const spread = y < -10 ? N.lerp(4.6, 1.8, (y + 29) / 19) : y < 1 ? 5.2 : 1.4;
        pPos.setXYZ(i, hx + m.radial * spread, y, 0.55);
      }
    }
    pPos.needsUpdate = true;
  };

  global.ShieldMagma = ShieldMagma;
})(window);
