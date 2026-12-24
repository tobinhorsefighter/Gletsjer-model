/* ==========================================================================
   js/magma.js — Verfijnd inwendig magmasysteem, kraterkom-lava & lavaprop:
   - Strak in de geologische doorsnedewanden ingebedde magmakamer, kraterpijp
     en zijgang (dike) met donkere afkoelingsrand
   - Realistische 3D-lava-ophoping in de kraterkom die in Fase 3 aangroeit tot
     een ruwe, donkere rotsachtige lavaprop (lavakoepel) met gloeiende barsten
     en een eigen doorsnedevlak (heet magma onderin -> harde donkere korst bovenop)
   - Realistische 3D-lavastromen met opstaande donkere zijranden
   - Ringbreuk-markeringen en subtiele magmadeeltjes
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.VolcanoNoise;

  function VolcanoMagma(scene, terrain, textures) {
    this.scene = scene;
    this.terrain = terrain;
    this.textures = textures;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.cutawayGroup = new THREE.Group();
    this.group.add(this.cutawayGroup);

    this.cutawayEnabled = true;
    this.time = 0;
    this.stratoLavaPulse = 1.0; // 0 = afkoelende korst (tijdens asfase), 1 = heet stromende lavalaag

    // 1. Gelaagd, rijk magmamateriaal voor het doorsnedevlak
    this.magmaMap = textures.magma.map.clone();
    this.magmaMap.wrapS = THREE.RepeatWrapping;
    this.magmaMap.wrapT = THREE.RepeatWrapping;
    this.magmaMap.needsUpdate = true;

    this.magmaBump = textures.magma.bump.clone();
    this.magmaBump.wrapS = THREE.RepeatWrapping;
    this.magmaBump.wrapT = THREE.RepeatWrapping;
    this.magmaBump.needsUpdate = true;

    this.magmaCutMat = new THREE.MeshStandardMaterial({
      map: this.magmaMap,
      bumpMap: this.magmaBump,
      bumpScale: 0.35,
      vertexColors: true,
      emissive: new THREE.Color(0xc93b12),
      emissiveMap: this.magmaMap,
      emissiveIntensity: 0.85,
      roughness: 0.48,
      metalness: 0.04,
      side: THREE.DoubleSide
    });

    // Materiaal voor de afkoelende zijgang (dike) op de z=0 wand
    this.dikeMat = new THREE.MeshStandardMaterial({
      map: this.magmaMap,
      bumpMap: this.magmaBump,
      bumpScale: 0.3,
      vertexColors: true,
      emissive: new THREE.Color(0xb83512),
      emissiveMap: this.magmaMap,
      emissiveIntensity: 0.72,
      roughness: 0.62,
      metalness: 0.04,
      side: THREE.DoubleSide
    });

    // 2. Realistisch lavastroom-materiaal: donkere gestolde korst + gloeiende scheuren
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
      bumpMap: this.flowBump,
      bumpScale: 0.55,
      emissive: new THREE.Color(0xff5e18),
      emissiveMap: this.flowEmissive,
      emissiveIntensity: 1.55,
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.05
    });

    // 3. Materiaal voor de krater-lavaophoping & ruwe donkere lavaprop (isotrope rotsplaten)
    this.domeAlbedo = textures.craterDome.map.clone();
    this.domeAlbedo.wrapS = THREE.RepeatWrapping;
    this.domeAlbedo.wrapT = THREE.RepeatWrapping;
    this.domeAlbedo.needsUpdate = true;

    this.domeEmissive = textures.craterDome.emissiveMap.clone();
    this.domeEmissive.wrapS = THREE.RepeatWrapping;
    this.domeEmissive.wrapT = THREE.RepeatWrapping;
    this.domeEmissive.needsUpdate = true;

    this.domeBump = textures.craterDome.bumpMap.clone();
    this.domeBump.wrapS = THREE.RepeatWrapping;
    this.domeBump.wrapT = THREE.RepeatWrapping;
    this.domeBump.needsUpdate = true;

    this.craterDomeMat = new THREE.MeshStandardMaterial({
      map: this.domeAlbedo,
      bumpMap: this.domeBump,
      bumpScale: 0.95,
      emissive: new THREE.Color(0xff5214),
      emissiveMap: this.domeEmissive,
      emissiveIntensity: 1.25,
      vertexColors: true,
      roughness: 0.93,
      metalness: 0.03
    });

    // Doorsnede-materiaal voor de zijkant van de lavaprop (van heet magma onderin naar donkere korst bovenop)
    this.domeCutMat = new THREE.MeshStandardMaterial({
      map: this.magmaMap,
      bumpMap: this.domeBump,
      bumpScale: 0.45,
      emissive: new THREE.Color(0xc43710),
      emissiveMap: this.magmaMap,
      emissiveIntensity: 0.72,
      vertexColors: true,
      roughness: 0.75,
      metalness: 0.04,
      side: THREE.DoubleSide
    });

    this._buildEmbeddedMagmaSystem();
    this._buildEmbeddedSideDike();
    this._buildCraterLavaAccumulation();
    this._buildRingFaultIndicators();
    this._buildSurfaceLavaFlows();
    this._buildMagmaParticles();

    this.chamberLight = new THREE.PointLight(0xe85a1c, 0.95, 52, 1.7);
    this.chamberLight.position.set(10, -14, 10);
    this.cutawayGroup.add(this.chamberLight);

    this.craterLight = new THREE.PointLight(0xff5a18, 0.0, 72, 1.5);
    this.craterLight.position.set(0, 42, 0);
    this.group.add(this.craterLight);

    this.update(1.0, 0.016);
  }

  /**
   * 1. Strak in beide doorsnedewanden ingebedde magmakamer + hoofdkraterpijp.
   */
  VolcanoMagma.prototype._buildEmbeddedMagmaSystem = function () {
    const createProfileSheet = (axis) => {
      const cols = 16;
      const rows = 56;
      const vCount = (cols + 1) * (rows + 1);
      const positions = new Float32Array(vCount * 3);
      const colors = new Float32Array(vCount * 3);
      const uvs = new Float32Array(vCount * 2);
      const indices = [];

      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const idx = r * (cols + 1) + c;
          uvs[idx * 2] = c / cols;
          uvs[idx * 2 + 1] = (r / rows) * 3.2;
        }
      }

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const a = r * (cols + 1) + c;
          const b = a + 1;
          const cIdx = (r + 1) * (cols + 1) + c;
          const d = cIdx + 1;
          if (axis === 'z0') {
            indices.push(a, b, d, a, d, cIdx);
          } else {
            indices.push(a, d, b, a, cIdx, d);
          }
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);

      const mesh = new THREE.Mesh(geo, this.magmaCutMat);
      this.cutawayGroup.add(mesh);

      return { mesh: mesh, geo: geo, axis: axis, cols: cols, rows: rows };
    };

    this.magmaWallZ0 = createProfileSheet('z0');
    this.magmaWallX0 = createProfileSheet('x0');

    const emptyMat = new THREE.MeshStandardMaterial({
      color: 0x2c221f,
      emissive: 0x3b1208,
      emissiveIntensity: 0.28,
      roughness: 0.94,
      metalness: 0.03,
      side: THREE.DoubleSide
    });

    const createEmptyCap = (axis) => {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(14.5, 0);
      shape.quadraticCurveTo(13.0, 5.2, 0, 5.8);
      shape.closePath();
      const geo = new THREE.ShapeGeometry(shape, 18);
      if (axis === 'x0') geo.rotateY(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, emptyMat);
      mesh.visible = false;
      this.cutawayGroup.add(mesh);
      return mesh;
    };

    this.emptyCapZ0 = createEmptyCap('z0');
    this.emptyCapX0 = createEmptyCap('x0');
  };

  VolcanoMagma.prototype._getMagmaProfileRadius = function (y, ms, pipeTopY, axisSeed) {
    const fill = ms.chamberFill;
    const chCenterY = N.lerp(-22.2, -16.8, fill);
    const chRx = N.lerp(11.2, 17.6, fill) * (1.0 + ms.inflation * 0.08);
    const chRy = N.lerp(3.6, 8.2, fill) * (1.0 + ms.inflation * 0.10);

    let r = 0.0;
    if (y < chCenterY) {
      const feederR = 2.6 + N.noise2D(y * 0.16, axisSeed) * 0.35;
      r = Math.max(r, feederR);
    }

    const dy = (y - chCenterY) / Math.max(chRy, 0.5);
    if (Math.abs(dy) < 1.0) {
      const dome = Math.sqrt(Math.max(0, 1.0 - dy * dy));
      const asym = dy < 0 ? 1.05 : 0.94;
      const organic = 1.0 + N.noise2D(y * 0.18 + 2.1, axisSeed * 3.7) * 0.10;
      r = Math.max(r, chRx * dome * asym * organic);
    }

    const oldPipeVis = 1.0 - N.smoothstep(3.45, 4.12, ms.p);
    const newPipeVis = ms.resurgentGrowth;
    const pipeStrength = Math.max(oldPipeVis, newPipeVis);

    if (pipeStrength > 0.02 && y > chCenterY - 1.0 && y <= pipeTopY) {
      const hFrac = N.clamp((y - chCenterY) / Math.max(pipeTopY - chCenterY, 1.0), 0, 1);
      const basePipeR = oldPipeVis >= newPipeVis
        ? N.lerp(3.1, 1.45, Math.pow(hFrac, 0.65)) + N.smoothstep(0.84, 1.0, hFrac) * 0.95
        : N.lerp(2.2, 1.05, Math.pow(hFrac, 0.7)) + N.smoothstep(0.86, 1.0, hFrac) * 0.45;
      const wobble = 1.0 + N.noise2D(y * 0.22 + 5.4, axisSeed * 2.1) * 0.14;
      const swell = 1.0 + ms.inflation * 0.18 + ms.eruptionIntensity * 0.24;
      r = Math.max(r, basePipeR * wobble * swell * pipeStrength);
    }

    return r;
  };

  /**
   * 2. Vlak in de z = 0 doorsnedewand ingebedde zijgang (dike) naar de zijkrater.
   */
  VolcanoMagma.prototype._buildEmbeddedSideDike = function () {
    const segs = 34;
    const cross = 4;
    const vCount = (segs + 1) * (cross + 1);
    const positions = new Float32Array(vCount * 3);
    const colors = new Float32Array(vCount * 3);
    const uvs = new Float32Array(vCount * 2);
    const indices = [];

    for (let s = 0; s <= segs; s++) {
      for (let k = 0; k <= cross; k++) {
        const idx = s * (cross + 1) + k;
        uvs[idx * 2] = k / cross;
        uvs[idx * 2 + 1] = (s / segs) * 2.6;
      }
    }

    for (let s = 0; s < segs; s++) {
      for (let k = 0; k < cross; k++) {
        const a = s * (cross + 1) + k;
        const b = a + 1;
        const c = a + (cross + 1);
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    this.dikeMesh = new THREE.Mesh(geo, this.dikeMat);
    this.dikeSegs = segs;
    this.dikeCross = cross;
    this.cutawayGroup.add(this.dikeMesh);
  };

  /**
   * 3. Realistische 3D-lava-ophoping in de kraterkom & ruwe donkere lavaprop (Fase 1-3 + Fase 7):
   *    - Vult de kraterkom wand-tot-wand (geen zwevende bol, geen platte schijf!)
   *    - Planair top-down UV-mapping (geen uitgerekte cirkelstrepen!)
   *    - In Doorsnede-modus keurig opgesneden langs x=0 en z=0 met eigen snijvlakken
   *    - Extra ruwe, hoekige vulkanische rotsblokken/schotsen die uit de lavaprop steken in Fase 3
   */
  VolcanoMagma.prototype._buildCraterLavaAccumulation = function () {
    this.craterFillGroup = new THREE.Group();
    this.group.add(this.craterFillGroup);

    const buildPolarDomeSector = (startAngle, endAngle, angSegs) => {
      const radSegs = 12;
      const vCount = (radSegs + 1) * (angSegs + 1);
      const positions = new Float32Array(vCount * 3);
      const colors = new Float32Array(vCount * 3);
      const uvs = new Float32Array(vCount * 2);
      const indices = [];

      for (let ri = 0; ri < radSegs; ri++) {
        for (let ai = 0; ai < angSegs; ai++) {
          const a = ri * (angSegs + 1) + ai;
          const b = a + 1;
          const c = (ri + 1) * (angSegs + 1) + ai;
          const d = c + 1;
          // Winding (+Z x +X = +Y omhoog) zodat zonlicht en schaduwen op de bovenkant vallen!
          indices.push(a, b, d, a, d, c);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);

      const mesh = new THREE.Mesh(geo, this.craterDomeMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.craterFillGroup.add(mesh);

      return {
        mesh: mesh,
        geo: geo,
        radSegs: radSegs,
        angSegs: angSegs,
        startAngle: startAngle,
        endAngle: endAngle
      };
    };

    // Hoofd-3/4 sector: hoeken PI/2 .. 2*PI (NW, SW en NE — alles behalve x>0, z>0!)
    // Let op in XZ-vlak: x = r*cos(a), z = r*sin(a):
    //   a in [0, PI/2]     -> x>=0, z>=0 (SE — doorsnede-kwadrant!)
    //   a in [PI/2, 2*PI]  -> SW, NW, NE (altijd zichtbaar!)
    this.craterDomeMain = buildPolarDomeSector(Math.PI * 0.5, Math.PI * 2.0, 30);
    this.craterDomeSE = buildPolarDomeSector(0.0, Math.PI * 0.5, 10);

    // Twee verticale doorsnede-wandjes voor het binnenste van de lavaprop/lava-ophoping
    const buildDomeCutWall = (axis) => {
      const cols = 12;
      const rows = 6;
      const vCount = (cols + 1) * (rows + 1);
      const positions = new Float32Array(vCount * 3);
      const colors = new Float32Array(vCount * 3);
      const uvs = new Float32Array(vCount * 2);
      const indices = [];

      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const idx = r * (cols + 1) + c;
          uvs[idx * 2] = c / cols;
          uvs[idx * 2 + 1] = r / rows;
        }
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const a = r * (cols + 1) + c;
          const b = a + 1;
          const cIdx = (r + 1) * (cols + 1) + c;
          const d = cIdx + 1;
          if (axis === 'z0') {
            indices.push(a, b, d, a, d, cIdx);
          } else {
            indices.push(a, d, b, a, cIdx, d);
          }
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);

      const mesh = new THREE.Mesh(geo, this.domeCutMat);
      mesh.frustumCulled = false;
      this.cutawayGroup.add(mesh);
      return { mesh: mesh, geo: geo, axis: axis, cols: cols, rows: rows };
    };

    this.domeCutZ0 = buildDomeCutWall('z0');
    this.domeCutX0 = buildDomeCutWall('x0');

    // Hoekige donkere rotsschotsen van exact hetzelfde donkere basaltgesteente als de lavaprop
    const rockMat = new THREE.MeshStandardMaterial({
      map: this.domeAlbedo,
      color: 0x5c5755,
      bumpMap: this.domeBump,
      bumpScale: 0.85,
      emissive: new THREE.Color(0xd94212),
      emissiveMap: this.domeEmissive,
      emissiveIntensity: 0.55,
      roughness: 0.95,
      metalness: 0.03
    });

    this.domeRocks = [];
    this.domeRocksGroup = new THREE.Group();
    this.craterFillGroup.add(this.domeRocksGroup);

    // 11 hoekige vulkanische rotsblokken (verzonken in de bovenkant van de lavaprop)
    const rockAngles = [1.85, 2.35, 2.95, 3.55, 4.15, 4.75, 5.35, 5.85, 0.35, 0.78, 1.22];
    for (let i = 0; i < rockAngles.length; i++) {
      const geo = new THREE.DodecahedronGeometry(1.0, 0);
      const pos = geo.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const vx = pos.getX(v);
        const vy = pos.getY(v);
        const vz = pos.getZ(v);
        const jitter = 0.78 + N.hash2(v * 3.1 + i * 7.3, i * 2.7 + 1.4) * 0.48;
        pos.setXYZ(v, vx * jitter, vy * (0.65 + jitter * 0.35), vz * jitter);
      }
      geo.computeVertexNormals();

      const mesh = new THREE.Mesh(geo, rockMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.domeRocksGroup.add(mesh);

      const ang = rockAngles[i];
      const isSE = ang >= 0.0 && ang <= Math.PI * 0.5;
      this.domeRocks.push({
        mesh: mesh,
        angle: ang,
        rFrac: 0.22 + N.hash2(i * 4.3, 1.9) * 0.48,
        scaleX: 0.75 + N.hash2(i * 2.1, 8.2) * 0.75,
        scaleY: 0.55 + N.hash2(i * 6.7, 3.4) * 0.85,
        scaleZ: 0.75 + N.hash2(i * 5.3, 4.1) * 0.75,
        rotY: N.hash2(i * 1.9, 6.5) * Math.PI * 2,
        isSE: isSE
      });
    }
  };

  /**
   * Berekent de hoogte van de lava-ophoping / lavaprop op punt (x, z) in de kraterkom.
   */
  VolcanoMagma.prototype._computeCraterFillHeight = function (x, z, rNorm, rimY, floorY, ms) {
    // Fase 1-2: dikke lava vult de kraterkom tot vlak onder de overloopgeulen zodat ze er vloeiend overheen loopt!
    // Fase 3 (lavaPlug -> 1): ruwe donkere lavaprop zwelt vol de kom op en bolt ruig op tot net boven de rand
    const isResurgent = ms.resurgentGrowth > 0.35;
    const fillBase = isResurgent
      ? N.lerp(floorY + 0.4, rimY - 0.75, ms.resurgentGrowth)
      : N.lerp(floorY + 1.4, rimY - 1.05, ms.coneGrowth) + ms.lavaPlug * 0.95;

    const domeHeight = isResurgent
      ? 0.8 * ms.resurgentGrowth
      : 1.15 * (1.0 - ms.eruptionIntensity * 0.6) + ms.lavaPlug * 2.45;

    const profile = Math.pow(Math.max(0, 1.0 - rNorm * rNorm), 0.78);

    // Ruwe vulkanische rots- en schotsstructuur
    const ridge1 = N.ridged2D(x * 0.48 + 2.3, z * 0.48 - 1.8, 3);
    const ridge2 = N.fbm2D(x * 0.85 - 4.1, z * 0.85 + 3.2, 3);
    const cragginess = (0.45 + ms.lavaPlug * 1.35) * (1.0 - rNorm * 0.55);
    const relief = (ridge1 - 0.45) * 1.55 * cragginess + ridge2 * 0.6 * cragginess;

    // Buitenrand zakt netjes weg in de kraterwand (rNorm -> 1) zodat er nooit een kier is
    const wallTuck = N.smoothstep(0.76, 1.0, rNorm) * 2.1;

    return fillBase + domeHeight * profile + relief - wallTuck;
  };

  VolcanoMagma.prototype._updateCraterLavaAccumulation = function (ms, summitFloorY) {
    const isResurgent = ms.resurgentGrowth > 0.32;
    const showMain = ms.collapse < 0.45 && ms.eruptionIntensity < 0.88;
    const visible = showMain || isResurgent;

    this.craterFillGroup.visible = visible;
    this.domeCutZ0.mesh.visible = visible && this.cutawayEnabled;
    this.domeCutX0.mesh.visible = visible && this.cutawayEnabled;

    if (!visible) return;

    const craterR = isResurgent
      ? 2.35 * ms.resurgentGrowth
      : (N.lerp(3.5, 5.4, ms.coneGrowth) + ms.craterBlast * 3.2) * (1.0 + ms.lavaPlug * 0.04);

    // Meet de echte kraterrand-hoogte direct uit het terrein zodat de lava altijd perfect aansluit!
    const rimY = this.terrain.getElevationAtState(-craterR * 1.02, 0, ms);
    const floorY = summitFloorY;

    // Gloei-intensiteit: tijdens Fase 3 korst koeler/donkerder met alleen rode barsten; tijdens Fase 2/4 iets warmer
    this.craterDomeMat.emissiveIntensity =
      0.55 + (1.0 - ms.lavaPlug) * 0.35 + ms.eruptionIntensity * 0.95 + Math.sin(this.time * 2.8) * 0.08;

    const updateSector = (sec) => {
      const pos = sec.geo.attributes.position;
      const col = sec.geo.attributes.color;
      const uvs = sec.geo.attributes.uv;
      const tmpCol = new THREE.Color();

      for (let ri = 0; ri <= sec.radSegs; ri++) {
        const rNorm = ri / sec.radSegs;
        const r = rNorm * craterR * 1.05;

        for (let ai = 0; ai <= sec.angSegs; ai++) {
          const uAng = ai / sec.angSegs;
          const ang = N.lerp(sec.startAngle, sec.endAngle, uAng);
          const x = Math.cos(ang) * r;
          const z = Math.sin(ang) * r;
          const y = this._computeCraterFillHeight(x, z, rNorm, rimY, floorY, ms);
          const idx = ri * (sec.angSegs + 1) + ai;

          pos.setXYZ(idx, x, y, z);
          // Planair UV-projectie -> natuurlijke donkere basalt-rotsplaten met smalle gloeiende barsten!
          uvs.setXY(idx, x * 0.16 + 0.5, z * 0.16 + 0.5);

          // Koelere donkere steenkorst langs de rand & op de top van de lavaprop, iets warmer bij actieve opening
          const edgeCool = N.smoothstep(0.45, 1.0, rNorm);
          const plugDarken = ms.lavaPlug * 0.25;
          const bright = N.clamp(1.0 - edgeCool * 0.38 - plugDarken, 0.45, 1.0);
          tmpCol.setRGB(bright, bright * 0.96, bright * 0.94).convertSRGBToLinear();
          col.setXYZ(idx, tmpCol.r, tmpCol.g, tmpCol.b);
        }
      }

      pos.needsUpdate = true;
      col.needsUpdate = true;
      uvs.needsUpdate = true;
      sec.geo.computeVertexNormals();
    };

    updateSector(this.craterDomeMain);
    this.craterDomeSE.mesh.visible = !this.cutawayEnabled;
    updateSector(this.craterDomeSE);

    // Update de twee verticale doorsnede-snijvlakken van de lava-ophoping / lavaprop
    const updateCutWall = (wall) => {
      const pos = wall.geo.attributes.position;
      const col = wall.geo.attributes.color;
      const tmpCol = new THREE.Color();

      for (let c = 0; c <= wall.cols; c++) {
        const rNorm = c / wall.cols;
        const dist = rNorm * craterR * 1.02;
        const x = wall.axis === 'z0' ? dist : 0.0;
        const z = wall.axis === 'x0' ? dist : 0.0;
        const topY = this._computeCraterFillHeight(x, z, rNorm, rimY, floorY, ms);
        const botY = Math.min(topY - 0.15, this.terrain.getElevationAtState(x, z, ms) - 0.15);

        for (let r = 0; r <= wall.rows; r++) {
          const vr = r / wall.rows; // 0 = hete bodem, 1 = gestolde donkere bovenkorst
          const y = N.lerp(botY, topY, vr);
          const idx = r * (wall.cols + 1) + c;

          if (wall.axis === 'z0') {
            pos.setXYZ(idx, dist, y, 0.10);
          } else {
            pos.setXYZ(idx, 0.10, y, dist);
          }

          // Verticale temperatuurgradiënt in de doorsnede van de lavaprop:
          // Onderin bij de kraterpijp gloeiend oranje-rood -> bovenin dikke donkere gestolde lavakorst!
          const crustFactor = N.smoothstep(0.28 - ms.lavaPlug * 0.15, 0.82, vr);
          const edgeCool = N.smoothstep(0.55, 1.0, rNorm);
          const cool = N.clamp(Math.max(crustFactor, edgeCool * 0.85), 0, 1);

          const cr = N.lerp(1.0, 0.20, cool);
          const cg = N.lerp(0.84, 0.18, cool);
          const cb = N.lerp(0.72, 0.18, cool);
          tmpCol.setRGB(cr, cg, cb).convertSRGBToLinear();
          col.setXYZ(idx, tmpCol.r, tmpCol.g, tmpCol.b);
        }
      }

      pos.needsUpdate = true;
      col.needsUpdate = true;
      wall.geo.computeVertexNormals();
    };

    if (this.cutawayEnabled) {
      updateCutWall(this.domeCutZ0);
      updateCutWall(this.domeCutX0);
    }

    // Hoekige donkere lavablokken/rotsschotsen die op de lavaprop verschijnen (Fase 2.3 -> 3.0)
    const rockVis = !isResurgent && ms.lavaPlug > 0.08;
    this.domeRocksGroup.visible = rockVis;
    if (rockVis) {
      const grow = N.smoothstep(0.08, 0.85, ms.lavaPlug);
      for (let i = 0; i < this.domeRocks.length; i++) {
        const rk = this.domeRocks[i];
        if (this.cutawayEnabled && rk.isSE) {
          rk.mesh.visible = false;
          continue;
        }
        rk.mesh.visible = true;
        const r = rk.rFrac * craterR * 0.88;
        const x = Math.cos(rk.angle) * r;
        const z = Math.sin(rk.angle) * r;
        const surfY = this._computeCraterFillHeight(x, z, rk.rFrac * 0.88, rimY, floorY, ms);

        rk.mesh.position.set(x, surfY - 0.18, z);
        rk.mesh.rotation.set(0.2, rk.rotY, 0.15);
        rk.mesh.scale.set(
          rk.scaleX * grow,
          rk.scaleY * grow,
          rk.scaleZ * grow
        );
      }
    }
  };

  /**
   * 4. Ringbreuken & neerwaartse instortingspijlen langs beide doorsnedewanden (Fase 5).
   */
  VolcanoMagma.prototype._buildRingFaultIndicators = function () {
    this.faultGroup = new THREE.Group();
    this.cutawayGroup.add(this.faultGroup);

    const faultMat = new THREE.MeshBasicMaterial({
      color: 0xa6321a,
      transparent: true,
      opacity: 0.85
    });

    const arrowMat = new THREE.MeshBasicMaterial({
      color: 0xfaf6ec,
      transparent: true,
      opacity: 0.92
    });

    const makeFaultTrack = (isXAxis) => {
      const trackGroup = new THREE.Group();
      const baseR = global.VOLCANO_CONSTS.CALDERA_BASE_R - 1.2;

      const segCount = 9;
      for (let i = 0; i < segCount; i++) {
        const t = i / (segCount - 1);
        const y = N.lerp(18.5, -13.5, t);
        const r = N.lerp(baseR, baseR - 4.2, t);
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.38, 2.2, 0.38), faultMat);
        if (isXAxis) {
          box.position.set(r, y, 0.32);
          box.rotation.z = -0.14;
        } else {
          box.position.set(0.32, y, r);
          box.rotation.x = 0.14;
        }
        trackGroup.add(box);
      }

      const arrowGroup = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 5.0, 8), arrowMat);
      shaft.position.y = 2.5;
      const head = new THREE.Mesh(new THREE.ConeGeometry(1.08, 2.3, 8), arrowMat);
      head.rotation.x = Math.PI;
      head.position.y = -0.7;
      arrowGroup.add(shaft, head);

      const arrowR = baseR - 5.2;
      if (isXAxis) {
        arrowGroup.position.set(arrowR, 9.0, 0.85);
      } else {
        arrowGroup.position.set(0.85, 9.0, arrowR);
      }
      trackGroup.add(arrowGroup);

      return { group: trackGroup, arrow: arrowGroup };
    };

    this.faultX = makeFaultTrack(true);
    this.faultZ = makeFaultTrack(false);
    this.faultGroup.add(this.faultX.group, this.faultZ.group);
    this.faultMat = faultMat;
    this.faultArrowMat = arrowMat;
    this.faultGroup.visible = false;
  };

  /**
   * 5. Echte, dikke 3D-lavastromen rondom de hele vulkaan (7 dwarsprofiel-punten:
   *    ingebedde voet -> steile zijwand -> donkere gestolde wal -> gloeiend 3D-middenkanaal).
   *    Winding (+Y omhoog) zodat ze vanuit elke camerahoek vol in 3D zichtbaar zijn!
   */
  VolcanoMagma.prototype._buildSurfaceLavaFlows = function () {
    this.lavaFlowsGroup = new THREE.Group();
    this.group.add(this.lavaFlowsGroup);

    // 6 duidelijke 3D-lavastromen rondom de hele vulkaan (SE-stroom zichtbaar als Doorsnede uit staat)
    this.flowSpecs = [
      { angle: 1.88,  maxR: 35.0, width: 2.65, freq: 7.2, isSE: false }, // Voor-links (SW)
      { angle: 2.60,  maxR: 30.0, width: 2.30, freq: 8.6, isSE: false }, // Links-midden (WSW)
      { angle: -2.28, maxR: 29.0, width: 2.40, freq: 8.1, isSE: false }, // Achter-links (NW)
      { angle: -0.34, maxR: 32.0, width: 2.55, freq: 7.5, isSE: false }, // Voor-rechts (ENE)
      { angle: -1.12, maxR: 26.0, width: 2.15, freq: 9.0, isSE: false }, // Rechts-achter (NNE)
      { angle: 0.78,  maxR: 33.0, width: 2.60, freq: 7.4, isSE: true  }  // Voor-rechts-midden (SE, bij 360°)
    ];

    const crossPts = 7;
    this.flowMeshes = [];

    for (let i = 0; i < this.flowSpecs.length; i++) {
      const segs = 44;
      const vCount = (segs + 1) * crossPts;
      const positions = new Float32Array(vCount * 3);
      const colors = new Float32Array(vCount * 3);
      const uvs = new Float32Array(vCount * 2);
      const indices = [];

      const uCoords = [0.0, 0.12, 0.26, 0.5, 0.74, 0.88, 1.0];
      for (let s = 0; s <= segs; s++) {
        const vCoord = (s / segs) * 3.4;
        for (let k = 0; k < crossPts; k++) {
          const idx = s * crossPts + k;
          uvs[idx * 2] = uCoords[k];
          uvs[idx * 2 + 1] = vCoord;
        }
      }

      for (let s = 0; s < segs; s++) {
        for (let k = 0; k < crossPts - 1; k++) {
          const a = s * crossPts + k;
          const b = a + 1;
          const c = a + crossPts;
          const d = c + 1;
          // Winding naar +Y (omhoog): (b - a) x (c - a) = +Y!
          indices.push(a, b, c, b, d, c);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);

      const mesh = new THREE.Mesh(geo, this.lavaFlowMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.lavaFlowsGroup.add(mesh);
      this.flowMeshes.push({ mesh: mesh, geo: geo, segs: segs, crossPts: crossPts, spec: this.flowSpecs[i] });
    }
  };

  /**
   * 6. Subtiele opstijgende magmagloed-deeltjes vlak voor de doorsnede.
   */
  VolcanoMagma.prototype._buildMagmaParticles = function () {
    const count = 34;
    const positions = new Float32Array(count * 3);
    const meta = [];

    for (let i = 0; i < count; i++) {
      meta.push({
        phase: Math.random(),
        speed: 0.13 + Math.random() * 0.16,
        radial: Math.random() * 0.75,
        onXWall: i % 2 === 0
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0xffc66e,
      map: this.textures.softParticle,
      size: 1.65,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.magmaParticles = new THREE.Points(geo, mat);
    this.magmaParticleMeta = meta;
    this.cutawayGroup.add(this.magmaParticles);
  };

  VolcanoMagma.prototype.setCutaway = function (enabled) {
    this.cutawayEnabled = !!enabled;
    this.cutawayGroup.visible = this.cutawayEnabled;
  };

  /**
   * Stelt voor Fase 2 (Strato laagvorming) in hoe actief de oppervlaktelava vloeit (0..1).
   */
  VolcanoMagma.prototype.setStratoLavaActivity = function (val) {
    this.stratoLavaPulse = N.clamp(val, 0, 1);
  };

  VolcanoMagma.prototype._updateMagmaSheet = function (sheet, ms, pipeTopY, axisSeed) {
    const pos = sheet.geo.attributes.position;
    const col = sheet.geo.attributes.color;
    const baseY = global.VOLCANO_CONSTS.BASE_Y + 0.2;
    const topLimit = Math.max(baseY + 8.0, pipeTopY);
    const tmpCol = new THREE.Color();

    for (let r = 0; r <= sheet.rows; r++) {
      const vr = r / sheet.rows;
      const y = N.lerp(baseY, topLimit, vr);
      const maxR = this._getMagmaProfileRadius(y, ms, pipeTopY, axisSeed);

      for (let c = 0; c <= sheet.cols; c++) {
        const uc = c / sheet.cols;
        // Strakke, naadloze 90°-hoek bij (0.10, y, 0.10) zonder uitstekende oranje punt!
        const dist = N.lerp(0.10, Math.max(0.10, maxR), uc);
        const relief = 0.10;
        const idx = r * (sheet.cols + 1) + c;

        if (sheet.axis === 'z0') {
          pos.setXYZ(idx, dist, y, relief);
        } else {
          pos.setXYZ(idx, relief, y, dist);
        }

        const edgeCool = N.smoothstep(0.68, 1.0, uc);
        const cr = N.lerp(1.0, 0.34, edgeCool);
        const cg = N.lerp(0.95, 0.18, edgeCool);
        const cb = N.lerp(0.88, 0.14, edgeCool);
        tmpCol.setRGB(cr, cg, cb).convertSRGBToLinear();
        col.setXYZ(idx, tmpCol.r, tmpCol.g, tmpCol.b);
      }
    }

    pos.needsUpdate = true;
    col.needsUpdate = true;
    sheet.geo.computeVertexNormals();
  };

  VolcanoMagma.prototype._updateSideDike = function (ms) {
    const visible = ms.parasiticGrowth > 0.12;
    this.dikeMesh.visible = visible;
    if (!visible) return;

    const activeDike = ms.parasiticGrowth * (1.0 - N.smoothstep(3.15, 4.15, ms.p));
    this.dikeMat.emissiveIntensity = N.lerp(0.0, 0.82, activeDike);

    const pTopY = this.terrain.getElevationAtState(29.0, 0.0, ms);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.2, -5.2, 0.0),
      new THREE.Vector3(10.0, 0.4, 0.0),
      new THREE.Vector3(20.5, 6.2, 0.0),
      new THREE.Vector3(27.2, pTopY - 4.2, 0.0),
      new THREE.Vector3(29.0, pTopY - 0.15, 0.0)
    ]);

    const pos = this.dikeMesh.geometry.attributes.position;
    const col = this.dikeMesh.geometry.attributes.color;
    const tmpCol = new THREE.Color();

    for (let s = 0; s <= this.dikeSegs; s++) {
      const u = s / this.dikeSegs;
      const pt = curve.getPoint(u);
      const tan = curve.getTangent(u);
      const nx = -tan.y;
      const ny = tan.x;
      const halfW = N.lerp(1.25, 0.58, u) * (0.88 + N.noise2D(u * 8.0, 2.3) * 0.18);

      for (let k = 0; k <= this.dikeCross; k++) {
        const fk = (k / this.dikeCross) * 2.0 - 1.0;
        const idx = s * (this.dikeCross + 1) + k;
        const zRelief = 0.12 + (1.0 - fk * fk) * 0.18;
        pos.setXYZ(idx, pt.x + nx * fk * halfW, pt.y + ny * fk * halfW, zRelief);

        const edge = Math.abs(fk);
        const hotR = N.lerp(1.0, 0.32, N.smoothstep(0.55, 1.0, edge));
        const hotG = N.lerp(0.86, 0.16, N.smoothstep(0.55, 1.0, edge));
        const hotB = N.lerp(0.76, 0.14, N.smoothstep(0.55, 1.0, edge));

        const cr = N.lerp(0.20, hotR, activeDike);
        const cg = N.lerp(0.19, hotG, activeDike);
        const cb = N.lerp(0.20, hotB, activeDike);
        tmpCol.setRGB(cr, cg, cb).convertSRGBToLinear();
        col.setXYZ(idx, tmpCol.r, tmpCol.g, tmpCol.b);
      }
    }

    pos.needsUpdate = true;
    col.needsUpdate = true;
    this.dikeMesh.geometry.computeVertexNormals();
  };

  VolcanoMagma.prototype.update = function (progress, dt) {
    const step = dt || 0.016;
    this.time += step;
    const ms = this.terrain.getMorphState(progress);
    const summitFloorY = this.terrain.getElevationAtState(0, 0, ms);

    // Rustige convectiestroming van magma & oppervlaktelava
    const magmaRate = 0.055 + ms.inflation * 0.08 + ms.eruptionIntensity * 0.22 + ms.resurgentGrowth * 0.05;
    this.magmaMap.offset.y -= step * magmaRate;
    this.magmaBump.offset.y = this.magmaMap.offset.y;

    this.flowAlbedo.offset.y -= step * (0.042 + ms.eruptionIntensity * 0.14);
    this.flowEmissive.offset.y = this.flowAlbedo.offset.y;
    this.flowBump.offset.y = this.flowAlbedo.offset.y;

    // 1. Ingebedde magmakamer & kraterpijp (stopt netjes op de kraterbodem, steekt nooit uit boven de rand!)
    const heatFactor =
      0.72 +
      ms.inflation * 0.55 +
      ms.eruptionIntensity * 0.72 -
      ms.collapse * 0.36 * (1.0 - ms.resurgentGrowth * 0.78);
    this.magmaCutMat.emissiveIntensity = N.clamp(heatFactor, 0.32, 1.45);
    this.chamberLight.intensity = N.clamp(heatFactor * 0.9, 0.35, 1.8);

    const chCenterY = N.lerp(-22.2, -16.8, ms.chamberFill);
    this.chamberLight.position.y = chCenterY + 3.0;

    const pipeTopY = ms.resurgentGrowth > 0.32 ? summitFloorY - 0.15 : summitFloorY + 0.05;
    this._updateMagmaSheet(this.magmaWallZ0, ms, pipeTopY, 1.3);
    this._updateMagmaSheet(this.magmaWallX0, ms, pipeTopY, 4.7);

    // Leeggelopen dakholte boven de kamer in Fase 5-6
    const showEmpty = ms.collapse > 0.16 && ms.resurgentGrowth < 0.75;
    this.emptyCapZ0.visible = showEmpty;
    this.emptyCapX0.visible = showEmpty;
    if (showEmpty) {
      const capY = chCenterY + N.lerp(2.4, 4.5, ms.chamberFill) - 0.5;
      const capScaleY = N.smoothstep(0.16, 0.6, ms.collapse) * (1.0 - ms.resurgentGrowth * 0.7) * 1.15;
      this.emptyCapZ0.position.set(0, capY, 0.11);
      this.emptyCapZ0.scale.set(1.0, Math.max(0.2, capScaleY), 1.0);
      this.emptyCapX0.position.set(0.11, capY, 0);
      this.emptyCapX0.scale.set(1.0, Math.max(0.2, capScaleY), 1.0);
    }

    // 2. Ingebedde zijgang (dike)
    this._updateSideDike(ms);

    // 3. Realistische 3D-lava-ophoping in de kraterkom & donkere ruwe lavaprop
    this._updateCraterLavaAccumulation(ms, summitFloorY);

    // 4. Ringbreuken & instortingspijlen (Fase 5)
    const faultVis =
      N.smoothstep(3.3, 3.85, ms.p) * (1.0 - N.smoothstep(4.95, 5.65, ms.p));
    this.faultGroup.visible = faultVis > 0.03;
    if (this.faultGroup.visible) {
      this.faultMat.opacity = faultVis * 0.85;
      this.faultArrowMat.opacity = faultVis * 0.92;
      const bob = Math.sin(this.time * 3.2) * 1.25;
      const arrowY = N.lerp(13.5, 8.2, ms.collapse) + bob;
      this.faultX.arrow.position.y = arrowY;
      this.faultZ.arrow.position.y = arrowY;
    }

    // 5. Echte, dikke 3D-lavastromen die naadloos VANUIT de kraterkom door de overloopgeulen naar buiten stromen!
    const lavaFlowVis =
      N.smoothstep(0.32, 0.95, ms.p) * (1.0 - N.smoothstep(2.92, 3.55, ms.p));
    this.lavaFlowsGroup.visible = lavaFlowVis > 0.02;
    if (this.lavaFlowsGroup.visible) {
      const inStratoPhase = 1.0 - N.smoothstep(0.55, 1.0, Math.abs(ms.p - 1.0));
      const lavaBoost = N.lerp(1.0, 0.30 + this.stratoLavaPulse * 0.95, inStratoPhase);
      this.lavaFlowMat.emissiveIntensity = (1.35 + lavaFlowVis * 0.55 + ms.eruptionIntensity * 0.65) * lavaBoost;

      const craterR = N.lerp(3.5, 5.4, ms.coneGrowth);
      // Begin midden-in de lavakom (0.58 * craterR) zodat de lava vloeiend over de inkeping in de kraterrand stroomt!
      const startR = craterR * 0.58;
      const rimRefY = this.terrain.getElevationAtState(-craterR * 1.02, 0, ms);
      const crossOffsets = [-1.06, -0.88, -0.58, 0.0, 0.58, 0.88, 1.06];
      const crossHeights = [-0.45, 0.52, 1.08, 1.22, 1.08, 0.52, -0.45];
      const tmpCol = new THREE.Color();

      for (let i = 0; i < this.flowMeshes.length; i++) {
        const fm = this.flowMeshes[i];
        const sp = fm.spec;
        if (sp.isSE && this.cutawayEnabled) {
          fm.mesh.visible = false;
          continue;
        }
        fm.mesh.visible = true;

        const pos = fm.geo.attributes.position;
        const col = fm.geo.attributes.color;
        const stratoReachFactor = N.lerp(1.0, 0.78 + this.stratoLavaPulse * 0.28, inStratoPhase);
        const reach = N.lerp(craterR + 6.5, sp.maxR * stratoReachFactor, lavaFlowVis);
        const cosA = Math.cos(sp.angle);
        const sinA = Math.sin(sp.angle);
        const perpX = -sinA;
        const perpZ = cosA;

        for (let s = 0; s <= fm.segs; s++) {
          const u = s / fm.segs;
          const r = N.lerp(startR, reach, u);
          // Pas kronkeling pas toe buiten de overloopgeul (zodat de monding precies door de inkeping stroomt!)
          const outsideT = N.smoothstep(craterR * 1.05, craterR * 1.75, r);
          const wiggle = Math.sin(u * sp.freq + i * 1.9) * 1.65 * outsideT;
          const cx = cosA * r + perpX * wiggle;
          const cz = sinA * r + perpZ * wiggle;

          // Zachte trechter-monding in de kraterkom + afgeronde 3D-lavakop aan het uiteinde (u -> 1)
          const mouthTuck = N.smoothstep(0.0, 0.06, u);
          const noseDrop = 1.0 - N.smoothstep(0.90, 1.0, u);
          const tipWidth = 1.0 - N.smoothstep(0.84, 1.0, u) * 0.72;
          const mouthWidthFactor = N.lerp(0.66, 1.0, outsideT);
          const halfW = sp.width * mouthWidthFactor * (0.62 + 0.44 * Math.sin(u * Math.PI * 0.85)) * tipWidth;
          const lobeBump = 1.0 + Math.sin(u * 22.0 + i * 2.3) * 0.12 * outsideT;
          const coolDown = N.smoothstep(0.56, 1.0, u);

          for (let k = 0; k < fm.crossPts; k++) {
            const px = cx + perpX * crossOffsets[k] * halfW;
            const pz = cz + perpZ * crossOffsets[k] * halfW;
            const groundY = this.terrain.getElevationAtState(px, pz, ms);

            // Binnen de kraterkom (r < craterR * 1.20) volgt de lava het niveau van de lavakom & krult dik en vloeiend over de geul!
            let baseSurfY = groundY;
            if (r < craterR * 1.22) {
              const rNorm = N.clamp(r / (craterR * 1.05), 0, 1);
              const poolY = this._computeCraterFillHeight(px, pz, rNorm, rimRefY, summitFloorY, ms);
              const blendToGround = N.smoothstep(craterR * 0.72, craterR * 1.18, r);
              const rimBridge = Math.sin(N.clamp((r - craterR * 0.65) / (craterR * 0.55), 0, 1) * Math.PI) * 0.68;
              baseSurfY = Math.max(groundY + rimBridge * 0.55, N.lerp(poolY - 0.05, groundY, blendToGround) + rimBridge);
            }

            const rawH = crossHeights[k];
            const mouthScale = N.lerp(0.58, 1.0, outsideT) * mouthTuck;
            const hBoost =
              rawH > 0
                ? rawH * lobeBump * (0.35 + 0.65 * mouthScale) * (0.12 + 0.88 * noseDrop) - (1.0 - noseDrop) * 0.45 - (1.0 - mouthTuck) * 0.42
                : rawH;
            const idx = s * fm.crossPts + k;

            pos.setXYZ(idx, px, baseSurfY + hBoost, pz);

            const isOuterWall = k === 0 || k === 1 || k === 5 || k === 6;
            const isLevee = k === 2 || k === 4;
            const heat = isOuterWall
              ? 0.22
              : isLevee
                ? 0.48 * (1.0 - coolDown * 0.55)
                : (1.0 - coolDown * 0.42) * N.lerp(0.45, 1.0, lavaBoost);
            tmpCol.setRGB(
              N.lerp(0.22, 1.0, heat),
              N.lerp(0.20, 0.94, heat),
              N.lerp(0.20, 0.88, heat)
            ).convertSRGBToLinear();
            col.setXYZ(idx, tmpCol.r, tmpCol.g, tmpCol.b);
          }
        }
        pos.needsUpdate = true;
        col.needsUpdate = true;
        fm.geo.computeVertexNormals();
      }
    }

    // 6. Kratergloed-licht
    this.craterLight.position.set(0, summitFloorY + 6.0, 0);
    this.craterLight.intensity =
      ms.eruptionIntensity * 3.4 + ms.lavaPlug * 0.55 + ms.resurgentGrowth * 0.45;

    // 7. Subtiele magmadeeltjes vlak langs de ingebedde doorsnedewand
    const pPos = this.magmaParticles.geometry.attributes.position;
    const drainDir = ms.p > 3.25 && ms.p < 4.35 ? -0.6 : 1.0;
    const chRy = N.lerp(3.6, 8.2, ms.chamberFill);
    const oldPipeVis = 1.0 - N.smoothstep(3.45, 4.12, ms.p);
    const maxPipeY =
      oldPipeVis > 0.15 || ms.resurgentGrowth > 0.15
        ? pipeTopY - 0.8
        : chCenterY + chRy * 0.85;

    for (let i = 0; i < this.magmaParticleMeta.length; i++) {
      const m = this.magmaParticleMeta[i];
      m.phase = (m.phase + step * m.speed * (1.0 + ms.eruptionIntensity * 1.5) * drainDir + 1.0) % 1.0;

      const py = N.lerp(chCenterY - chRy * 0.5, maxPipeY, m.phase);
      const profR = this._getMagmaProfileRadius(py, ms, pipeTopY, m.onXWall ? 1.3 : 4.7);
      const dist = profR * 0.72 * m.radial;

      if (m.onXWall) {
        pPos.setXYZ(i, dist, py, 0.62);
      } else {
        pPos.setXYZ(i, 0.62, py, dist);
      }
    }
    pPos.needsUpdate = true;
  };

  global.VolcanoMagma = VolcanoMagma;
})(window);
