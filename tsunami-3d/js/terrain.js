/* ==========================================================================
   js/terrain.js — 3D Geologische Maquette & Subductie-dwarsdoorsnede
   Pacifische Plaat duikt langs de Japantrog onder Honshu (Japan), met live
   elastische spanningsopbouw, plotselinge verticale bodemsprong (M 9,1),
   hypocentrum, seismische P/S-golven en gelaagde geologische zijwanden.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.TsunamiNoise;

  const BOUNDS = {
    X_MIN: -145,
    X_MAX: 145,
    Z_MIN: -72,
    Z_MAX: 72,
    BASE_Y: -72
  };

  /**
   * Berekent de verticale plaatvervorming van de zeebodem & continentale rand
   * op positie x bij tijdlijn t (0..1):
   * - Fase 1 (t < 0.16): opbouwende spanning trekt de neus van de continentale plaat omlaag.
   * - Fase 2 (t = 0.16..0.24): plotseling losbreken → elastische opspringing omhoog!
   * - Daarna (t > 0.24): blijvende opheffing op de zeebodem + subtiele daling aan kust.
   */
  function getPlateUpliftFactor(t) {
    if (t < 0.16) {
      // Langzaam naar beneden getrokken (-0.35 -> -1.0)
      return -N.lerp(0.25, 1.0, N.smoothstep(0.0, 0.16, t));
    }
    if (t < 0.24) {
      // Krachtige elastische sprong omhoog (-1.0 -> +2.15)
      const u = N.smootherstep(0.16, 0.24, t);
      return N.lerp(-1.0, 2.15, u);
    }
    if (t < 0.34) {
      // Kort nawibbelen na de sprong (2.15 -> 1.85)
      const u = N.smoothstep(0.24, 0.34, t);
      return N.lerp(2.15, 1.85, u);
    }
    return 1.85;
  }

  function getSeabedDeltaAt(x, t) {
    const uplift = getPlateUpliftFactor(t);
    // Hoofdzakelijk op het voorland / accretiewig boven het megathrust-breukvlak (-84 .. -18)
    const dome = N.gaussian(x, -56, 20);
    // Zeer lichte kustdaling tijdens sprong (historisch daalde Tōhoku-kust ~0.6 m)
    const coastSubsidence = N.gaussian(x, 38, 22) * -0.18;
    const raw = (dome * 2.25 + coastSubsidence) * uplift;
    // Alleen aan de continentale zijde van de trog (x > -96)
    const mask = N.smoothstep(-98, -82, x);
    return raw * mask;
  }

  /**
   * Basis-hoogteprofiel (rusttoestand) van zeebodem tot Japanse kustheuvels.
   */
  function getBaseElevation(x, z) {
    // 1. Diepe Pacifische Oceaan & Japantrog
    let h = -27.5;

    // Japantrog rond x = -96 (diepe geul)
    const trench = N.gaussian(x, -96, 10.5);
    h -= trench * 7.8;

    // Accretiewig & continentale helling (-84 -> +16)
    const shelfRise = N.smoothstep(-86, 22, x);
    h += shelfRise * 25.0;

    // Subtiele onderzeese rug bij het breukvlak (x ≈ -60)
    h += N.gaussian(x, -62, 12) * 3.4;

    // 2. Kustlijn en havenkom (+12 .. +28)
    // Havenkom in het zuid-midden (z = +10 .. +54, x = +10 .. +30)
    const inHarborZ = N.smoothstep(4, 16, z) * (1 - N.smoothstep(52, 64, z));
    const inHarborX = N.smoothstep(4, 14, x) * (1 - N.smoothstep(24, 31, x));
    const harborBasin = inHarborZ * inHarborX;

    // Kustovergang land (x = +22 .. +32)
    const landRise = N.smoothstep(18, 29, x);
    h = N.lerp(h, 2.6, landRise);

    // Haven dieper uitgraven zodat terugtrekkende zee duidelijk de bodem drooglegt
    h -= harborBasin * 3.6;

    // Waterinlaatbekken voor Fukushima Daiichi (z = -50 .. -10, x = +16 .. +31)
    const inPlantBayZ = N.smoothstep(-56, -46, z) * (1 - N.smoothstep(-12, -2, z));
    const inPlantBayX = N.smoothstep(12, 19, x) * (1 - N.smoothstep(24, 30, x));
    h -= inPlantBayZ * inPlantBayX * 2.4;

    // 3. Vlakke kustvlakte (x = +29 .. +86)
    // Kustterras voor Fukushima Daiichi (z < -4, iets verhoogd terras +2.8)
    const plantTerrace = (1 - N.smoothstep(-8, 4, z)) * N.smoothstep(28, 34, x) * (1 - N.smoothstep(78, 90, x));
    h += plantTerrace * 0.9;

    // 4. Beboste Japanse kustheuvels achterland (x = +84 .. +145)
    const hillFactor = N.smoothstep(82, 138, x);
    const ridge = N.ridge2D(x * 0.022 + 1.3, z * 0.024 - 0.7, 4);
    const undul = N.fbm2D(x * 0.035, z * 0.035, 3);
    h += hillFactor * (18.0 + ridge * 24.0 + undul * 5.0);

    // Kustkaap langs de noordrand (z < -56) en zuidrand (z > 58) voor natuurlijke baai-vorm
    const northCape = (1 - N.smoothstep(-70, -54, z)) * N.smoothstep(44, 92, x);
    const southCape = N.smoothstep(54, 70, z) * N.smoothstep(48, 96, x);
    h += (northCape + southCape) * 8.5;

    // Micro-reliëf (onderdrukken op vlakke dorps- en centrale-terreinen)
    const flatUrban = N.smoothstep(26, 32, x) * (1 - N.smoothstep(78, 86, x));
    const microAmp = N.lerp(1.15, 0.14, flatUrban);
    h += N.fbm2D(x * 0.05 + 4.1, z * 0.05 - 2.3, 3) * microAmp;

    return h;
  }

  /**
   * Bovenkant van de subducerende Pacifische plaat in de dwarsdoorsnede.
   * Links horizontaal onder oceaanbodem, knikt bij x = -96 schuin omlaag.
   */
  function getSlabTopY(x) {
    if (x <= -96) {
      return -28.0 - N.gaussian(x, -96, 11) * 7.2;
    }
    const dx = x - (-96);
    // Soepele buiging omlaag naar de mantel (~23 graden subductiehoek)
    const curve = -35.2 - dx * 0.27 - Math.pow(dx * 0.015, 2) * 3.8;
    return curve;
  }

  function TsunamiTerrain(scene, textures) {
    this.scene = scene;
    this.textures = textures;
    this.bounds = BOUNDS;
    this.group = new THREE.Group();
    this.group.name = 'TsunamiTerrain';
    this.scene.add(this.group);

    this.currentT = 0.0;
    this.cutawayFocus = false;

    this._buildSurfaceMesh();
    this._buildGeologyCutawayWalls();
    this._buildSeismicEffects();
    this._buildPlinth();

    this.update(0.0, 0.0);
  }

  TsunamiTerrain.prototype.getElevationAt = function (x, z, t) {
    const timeVal = typeof t === 'number' ? t : this.currentT;
    return getBaseElevation(x, z) + getSeabedDeltaAt(x, timeVal);
  };

  TsunamiTerrain.prototype.getSeabedDeltaAt = function (x, t) {
    return getSeabedDeltaAt(x, typeof t === 'number' ? t : this.currentT);
  };

  TsunamiTerrain.prototype.getSlabTopY = function (x) {
    return getSlabTopY(x);
  };

  TsunamiTerrain.prototype._buildSurfaceMesh = function () {
    const segX = 156;
    const segZ = 76;
    const width = BOUNDS.X_MAX - BOUNDS.X_MIN;
    const depth = BOUNDS.Z_MAX - BOUNDS.Z_MIN;

    const geom = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geom.rotateX(-Math.PI / 2);

    const pos = geom.attributes.position;
    const count = pos.count;
    const baseY = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getBaseElevation(x, z);
      baseY[i] = y;
      pos.setY(i, y);

      const n = N.fbm2D(x * 0.06, z * 0.06, 3) * 0.5 + 0.5;

      if (x < 21) {
        // Oceaanbodem: diepe trog donker basaltisch leigrijs -> ondiep zand-slib
        const depthT = N.smoothstep(-35, -3, y);
        c.setRGB(
          N.lerp(0.19, 0.44, depthT) + (n - 0.5) * 0.04,
          N.lerp(0.24, 0.43, depthT) + (n - 0.5) * 0.04,
          N.lerp(0.27, 0.37, depthT) + (n - 0.5) * 0.03
        );
      } else if (y < 1.2) {
        // Kustzand, kade & droogvallende havenbodem
        c.setRGB(0.60 + (n - 0.5) * 0.05, 0.56 + (n - 0.5) * 0.05, 0.47 + (n - 0.5) * 0.04);
      } else if (x < 84) {
        // Kustvlakte: industrieel/beton terras bij Fukushima vs. groen-oker kustdorp & rijstvelden
        if (z < -4 && x > 28 && x < 78) {
          // Kerncentrale-terrein: licht verweerd asfalt/beton
          c.setRGB(0.56 + (n - 0.5) * 0.04, 0.56 + (n - 0.5) * 0.04, 0.53 + (n - 0.5) * 0.04);
        } else {
          // Kustvlakte met gras, velden en bebouwde strook
          const fieldMix = N.smoothstep(48, 80, x);
          c.setRGB(
            N.lerp(0.47, 0.33, fieldMix) + (n - 0.5) * 0.05,
            N.lerp(0.50, 0.43, fieldMix) + (n - 0.5) * 0.05,
            N.lerp(0.39, 0.28, fieldMix) + (n - 0.5) * 0.04
          );
        }
      } else {
        // Beboste Japanse kustheuvels (diep bosgroen & verweerd rotsgrijs op steile delen)
        const highT = N.smoothstep(10, 38, y);
        c.setRGB(
          N.lerp(0.23, 0.34, highT) + (n - 0.5) * 0.05,
          N.lerp(0.35, 0.39, highT) + (n - 0.5) * 0.05,
          N.lerp(0.22, 0.27, highT) + (n - 0.5) * 0.04
        );
      }

      colors[i * 3] = N.clamp(c.r, 0, 1);
      colors[i * 3 + 1] = N.clamp(c.g, 0, 1);
      colors[i * 3 + 2] = N.clamp(c.b, 0, 1);
    }

    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.textures.terrainDetail,
      bumpMap: this.textures.terrainBump,
      bumpScale: 0.75,
      roughness: 0.91,
      metalness: 0.02
    });

    this.surfaceGeom = geom;
    this.surfaceBaseY = baseY;
    this.surfaceMesh = new THREE.Mesh(geom, mat);
    this.surfaceMesh.receiveShadow = true;
    this.surfaceMesh.castShadow = true;
    this.group.add(this.surfaceMesh);
  };

  /**
   * Bouwt de 4 verticale geologische zijwanden.
   * De voorwand (z = +72) en achterwand (z = -72) zijn fijn opgedeeld in X en Y
   * met nauwkeurige kleurcodering voor:
   * - Asthenosfeer (warme mantel)
   * - Duikende Pacifische Plaat (donker basalt + bovenkorst)
   * - Continentale Plaat van Japan (graniet + sedimentaire lagen + accretiewig)
   * - Live opwaartse vervorming van het voorland bij de zeebeving!
   */
  TsunamiTerrain.prototype._buildGeologyCutawayWalls = function () {
    const wallMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.textures.rockCutaway,
      roughness: 0.90,
      metalness: 0.03
    });

    this.longWalls = [];

    const buildLongWall = (zPos, flip) => {
      const segX = 148;
      const segY = 36;
      const geom = new THREE.BufferGeometry();
      const vertCount = (segX + 1) * (segY + 1);
      const positions = new Float32Array(vertCount * 3);
      const uvs = new Float32Array(vertCount * 2);
      const colors = new Float32Array(vertCount * 3);
      const baseTopYs = new Float32Array(segX + 1);

      const indices = [];
      for (let iy = 0; iy < segY; iy++) {
        for (let ix = 0; ix < segX; ix++) {
          const a = iy * (segX + 1) + ix;
          const b = a + 1;
          const c = a + (segX + 1);
          const d = c + 1;
          if (!flip) {
            indices.push(a, c, b, b, c, d);
          } else {
            indices.push(a, b, c, b, d, c);
          }
        }
      }

      const col = new THREE.Color();
      for (let ix = 0; ix <= segX; ix++) {
        const u = ix / segX;
        const x = N.lerp(BOUNDS.X_MIN, BOUNDS.X_MAX, u);
        const topY = getBaseElevation(x, zPos);
        baseTopYs[ix] = topY;

        for (let iy = 0; iy <= segY; iy++) {
          const v = iy / segY; // 0 = top, 1 = bottom
          const y = N.lerp(topY, BOUNDS.BASE_Y, v);
          const idx = iy * (segX + 1) + ix;

          positions[idx * 3] = x;
          positions[idx * 3 + 1] = y;
          positions[idx * 3 + 2] = zPos;
          uvs[idx * 2] = u * 3.0;
          uvs[idx * 2 + 1] = v * 1.5;

          const slabTop = getSlabTopY(x);
          const slabThickness = 15.5;
          const slabBot = slabTop - slabThickness;
          const rockNoise = N.fbm2D(x * 0.045, y * 0.07, 3) * 0.04;

          if (y <= slabTop && y >= slabBot) {
            // Pacifische oceanische plaat: bovenste basaltkorst (4 units) + donkere lithosfeer-mantel
            if (slabTop - y < 4.0) {
              col.setRGB(0.24 + rockNoise, 0.28 + rockNoise, 0.32 + rockNoise);
            } else {
              col.setRGB(0.17 + rockNoise, 0.21 + rockNoise, 0.25 + rockNoise);
            }
          } else if (y < slabBot) {
            // Warme asthenosfeer / aardmantel onder de duikende plaat
            const depthShade = N.smoothstep(BOUNDS.BASE_Y, slabBot, y);
            col.setRGB(
              N.lerp(0.36, 0.47, depthShade) + rockNoise,
              N.lerp(0.21, 0.27, depthShade) + rockNoise * 0.6,
              N.lerp(0.17, 0.21, depthShade) + rockNoise * 0.5
            );
          } else {
            // Boven de duikende plaat: Continentale korst van Japan & accretiewig
            const depthFromTop = topY - y;
            if (x < -46) {
              // Accretiewig: opgestapeld oceaansediment (warm leem-oker-grijs)
              col.setRGB(0.45 + rockNoise, 0.42 + rockNoise, 0.36 + rockNoise);
            } else if (depthFromTop < 5.0) {
              // Jonge kust- en bergsedimentlaag
              col.setRGB(0.56 + rockNoise, 0.50 + rockNoise, 0.40 + rockNoise);
            } else if (depthFromTop < 16.0) {
              // Gelaagd gesteente / granietbovenkorst
              const band = Math.sin(y * 0.45 + N.noise2D(x * 0.03, 0) * 1.5) * 0.03;
              col.setRGB(0.49 + band + rockNoise, 0.45 + band + rockNoise, 0.40 + band + rockNoise);
            } else if (y > slabTop + 8.0) {
              // Diepere continentale korst
              col.setRGB(0.40 + rockNoise, 0.37 + rockNoise, 0.35 + rockNoise);
            } else {
              // Mantelwig direct boven de subductieplaat (warm bruin-rood)
              col.setRGB(0.46 + rockNoise, 0.28 + rockNoise * 0.7, 0.22 + rockNoise * 0.5);
            }
          }

          // Subtiele diepteschaduw naar de onderkant
          const ao = N.lerp(1.0, 0.78, v * v);
          colors[idx * 3] = N.clamp(col.r * ao, 0, 1);
          colors[idx * 3 + 1] = N.clamp(col.g * ao, 0, 1);
          colors[idx * 3 + 2] = N.clamp(col.b * ao, 0, 1);
        }
      }

      geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geom.setIndex(indices);
      geom.computeVertexNormals();

      const mesh = new THREE.Mesh(geom, wallMat);
      mesh.receiveShadow = true;
      this.group.add(mesh);

      this.longWalls.push({
        geom: geom,
        segX: segX,
        segY: segY,
        zPos: zPos,
        baseTopYs: baseTopYs
      });
    };

    buildLongWall(BOUNDS.Z_MAX, false); // Opengewerkte voorwand
    buildLongWall(BOUNDS.Z_MIN, true);  // Achterwand

    // Korte zijwanden (links x = -145 oceaan, rechts x = +145 Japanse heuvels)
    const buildShortWall = (xPos, flip) => {
      const segZ = 60;
      const segY = 20;
      const geom = new THREE.BufferGeometry();
      const vertCount = (segZ + 1) * (segY + 1);
      const positions = new Float32Array(vertCount * 3);
      const uvs = new Float32Array(vertCount * 2);
      const colors = new Float32Array(vertCount * 3);
      const indices = [];

      for (let iy = 0; iy < segY; iy++) {
        for (let iz = 0; iz < segZ; iz++) {
          const a = iy * (segZ + 1) + iz;
          const b = a + 1;
          const c = a + (segZ + 1);
          const d = c + 1;
          if (!flip) {
            indices.push(a, c, b, b, c, d);
          } else {
            indices.push(a, b, c, b, d, c);
          }
        }
      }

      const col = new THREE.Color();
      const slabTop = getSlabTopY(xPos);
      const slabBot = slabTop - 15.5;

      for (let iz = 0; iz <= segZ; iz++) {
        const u = iz / segZ;
        const z = N.lerp(BOUNDS.Z_MIN, BOUNDS.Z_MAX, u);
        const topY = getBaseElevation(xPos, z);
        for (let iy = 0; iy <= segY; iy++) {
          const v = iy / segY;
          const y = N.lerp(topY, BOUNDS.BASE_Y, v);
          const idx = iy * (segZ + 1) + iz;

          positions[idx * 3] = xPos;
          positions[idx * 3 + 1] = y;
          positions[idx * 3 + 2] = z;
          uvs[idx * 2] = u * 1.5;
          uvs[idx * 2 + 1] = v * 1.5;

          if (y <= slabTop && y >= slabBot) {
            col.setRGB(0.20, 0.24, 0.28);
          } else if (y < slabBot) {
            col.setRGB(0.41, 0.24, 0.19);
          } else {
            const depthFromTop = topY - y;
            if (depthFromTop < 6) col.setRGB(0.52, 0.47, 0.39);
            else col.setRGB(0.42, 0.39, 0.36);
          }
          const ao = N.lerp(1.0, 0.78, v * v);
          colors[idx * 3] = col.r * ao;
          colors[idx * 3 + 1] = col.g * ao;
          colors[idx * 3 + 2] = col.b * ao;
        }
      }

      geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geom.setIndex(indices);
      geom.computeVertexNormals();

      const mesh = new THREE.Mesh(geom, wallMat);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    };

    buildShortWall(BOUNDS.X_MIN, false);
    buildShortWall(BOUNDS.X_MAX, true);
  };

  /**
   * Bouwt de visuele subductie- & zeebeving-elementen langs de voorwand (z = +72.5):
   * - Bewegingspijlen in de Pacifische plaat
   * - Oplichtend megathrust-breukvlak
   * - Hypocentrum-kern + concentrische seismische golfringen (P/S-golven)
   * - Verticale verbindingslijn naar het Epicentrum op de zeebodem
   */
  TsunamiTerrain.prototype._buildSeismicEffects = function () {
    const zFront = BOUNDS.Z_MAX + 0.65;

    // 1. Subductie-richtingspijlen op de Pacifische plaat (zandkleurig/goud museumstijl)
    this.slabArrows = [];
    const arrowMat = new THREE.MeshStandardMaterial({
      color: 0xd9c297,
      emissive: 0x5c4824,
      emissiveIntensity: 0.28,
      roughness: 0.6
    });

    const arrowXs = [-128, -104, -76, -46, -16, 16];
    for (let i = 0; i < arrowXs.length; i++) {
      const g = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.35, 0.8), arrowMat);
      const head = new THREE.Mesh(new THREE.ConeGeometry(2.3, 4.2, 4), arrowMat);
      head.rotation.z = -Math.PI / 2;
      head.position.x = 5.6;
      g.add(shaft, head);

      const x0 = arrowXs[i];
      const y0 = getSlabTopY(x0) - 7.5;
      const yNext = getSlabTopY(x0 + 4) - 7.5;
      const angle = Math.atan2(yNext - y0, 4);
      g.position.set(x0, y0, zFront);
      g.rotation.z = angle;
      g.userData.baseX = x0;
      this.group.add(g);
      this.slabArrows.push(g);
    }

    // 2. Oplichtend megathrust-breukvlak (tussen x = -94 en x = -28 langs de bovenrand van de plaat)
    const faultPts = [];
    for (let x = -95; x <= -24; x += 4) {
      faultPts.push(new THREE.Vector3(x, getSlabTopY(x) + 0.4, zFront + 0.15));
    }
    const faultCurve = new THREE.CatmullRomCurve3(faultPts);
    const faultGeom = new THREE.TubeGeometry(faultCurve, 32, 1.05, 8, false);
    this.faultMat = new THREE.MeshBasicMaterial({
      color: 0xd95f38,
      transparent: true,
      opacity: 0.45
    });
    this.faultMesh = new THREE.Mesh(faultGeom, this.faultMat);
    this.group.add(this.faultMesh);

    // 3. Opwaartse opspring-pijl (verschijnt bij de zeebeving om de verticale bodemsprong te duiden)
    this.upliftArrowGroup = new THREE.Group();
    const upMat = new THREE.MeshStandardMaterial({
      color: 0xe35d3b,
      emissive: 0xb8351c,
      emissiveIntensity: 0.55,
      roughness: 0.45,
      transparent: true,
      opacity: 0.0
    });
    this.upliftArrowMat = upMat;
    const upShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 11.5, 10), upMat);
    const upHead = new THREE.Mesh(new THREE.ConeGeometry(2.8, 5.2, 12), upMat);
    upHead.position.y = 7.8;
    this.upliftArrowGroup.add(upShaft, upHead);
    this.upliftArrowGroup.position.set(-56, -24, zFront + 0.7);
    this.group.add(this.upliftArrowGroup);

    // 4. Hypocentrum (aardbevingshaard op het breukvlak bij x = -60)
    const hypoX = -60;
    const hypoY = getSlabTopY(hypoX) + 0.5;
    this.hypoPos = new THREE.Vector3(hypoX, hypoY, zFront + 0.4);

    this.hypoCoreMat = new THREE.MeshBasicMaterial({
      color: 0xff6e3d,
      transparent: true,
      opacity: 0.85
    });
    this.hypoCore = new THREE.Mesh(new THREE.SphereGeometry(2.6, 18, 18), this.hypoCoreMat);
    this.hypoCore.position.copy(this.hypoPos);
    this.group.add(this.hypoCore);

    // Concentrische seismische golven (P- en S-golfringen) op de voorwand
    this.seismicRings = [];
    for (let i = 0; i < 4; i++) {
      const ringGeom = new THREE.RingGeometry(0.86, 1.0, 48);
      const ringMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xf27d42 : 0xffe0a8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });
      const ring = new THREE.Mesh(ringGeom, ringMat);
      ring.position.copy(this.hypoPos);
      ring.position.z += 0.35 + i * 0.05;
      this.group.add(ring);
      this.seismicRings.push({ mesh: ring, mat: ringMat, phase: i * 0.25 });
    }

    // 5. Verticale stippel-as Hypocentrum -> Epicentrum op zeebodem
    const epiY = getBaseElevation(hypoX, zFront - 1);
    const linePts = [
      new THREE.Vector3(hypoX, hypoY, zFront + 0.3),
      new THREE.Vector3(hypoX, epiY, zFront + 0.3)
    ];
    const dashGeom = new THREE.BufferGeometry().setFromPoints(linePts);
    const dashMat = new THREE.LineDashedMaterial({
      color: 0xf4dec0,
      dashSize: 2.2,
      gapSize: 1.6,
      transparent: true,
      opacity: 0.65
    });
    this.hypoEpiLine = new THREE.Line(dashGeom, dashMat);
    this.hypoEpiLine.computeLineDistances();
    this.group.add(this.hypoEpiLine);

    // Epicentrum-ring op de zeebodem (z = 0, midden in het 3D-model, zichtbaar door het water)
    const epiRingGeom = new THREE.RingGeometry(3.2, 4.6, 36);
    epiRingGeom.rotateX(-Math.PI / 2);
    this.epiRingMat = new THREE.MeshBasicMaterial({
      color: 0xff7b47,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    this.epiRing = new THREE.Mesh(epiRingGeom, this.epiRingMat);
    this.epiRing.position.set(hypoX, getBaseElevation(hypoX, 0) + 1.2, 0);
    this.group.add(this.epiRing);
  };

  /**
   * Donkere museum-grondplaat / sokkel onder het blokdiagram.
   */
  TsunamiTerrain.prototype._buildPlinth = function () {
    const w = BOUNDS.X_MAX - BOUNDS.X_MIN + 6;
    const d = BOUNDS.Z_MAX - BOUNDS.Z_MIN + 6;
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(w, 4.2, d),
      new THREE.MeshStandardMaterial({
        color: 0x1a232b,
        roughness: 0.85,
        metalness: 0.08
      })
    );
    plinth.position.set(0, BOUNDS.BASE_Y - 2.1, 0);
    plinth.receiveShadow = true;
    this.group.add(plinth);

    // Subtiele zandkleurige museum-bies langs bovenrand sokkel
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.6, 0.55, d + 0.6),
      new THREE.MeshStandardMaterial({
        color: 0xb69c72,
        roughness: 0.65,
        metalness: 0.15
      })
    );
    trim.position.set(0, BOUNDS.BASE_Y + 0.15, 0);
    this.group.add(trim);
  };

  /**
   * Werkt de live plaatvervorming, schoktrilling, breukgloed en seismische golven bij.
   */
  TsunamiTerrain.prototype.update = function (t, animTime) {
    const changed = Math.abs(t - this.currentT) > 1e-4;
    this.currentT = t;

    // 1. Update terrein-hoogte en voor-/achterwand bij plaatvervorming
    if (changed) {
      const pos = this.surfaceGeom.attributes.position;
      const baseY = this.surfaceBaseY;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        pos.setY(i, baseY[i] + getSeabedDeltaAt(x, t));
      }
      pos.needsUpdate = true;
      this.surfaceGeom.computeVertexNormals();

      for (let w = 0; w < this.longWalls.length; w++) {
        const wall = this.longWalls[w];
        const wPos = wall.geom.attributes.position;
        const segX = wall.segX;
        const segY = wall.segY;
        for (let ix = 0; ix <= segX; ix++) {
          const u = ix / segX;
          const x = N.lerp(BOUNDS.X_MIN, BOUNDS.X_MAX, u);
          const delta = getSeabedDeltaAt(x, t);
          const topY = wall.baseTopYs[ix] + delta;
          const slabTop = getSlabTopY(x);
          for (let iy = 0; iy <= segY; iy++) {
            const v = iy / segY;
            const origY = N.lerp(wall.baseTopYs[ix], BOUNDS.BASE_Y, v);
            // Alleen het deel boven de duikende plaat beweegt elastisch mee!
            const aboveSlab = N.smoothstep(slabTop - 1.5, slabTop + 4.5, origY);
            const y = origY + delta * aboveSlab;
            const idx = iy * (segX + 1) + ix;
            wPos.setY(idx, y);
          }
        }
        wPos.needsUpdate = true;
      }
    }

    // 2. Subtiele beweging van subductie-pijlen langs de Pacifische plaat
    const arrowDrift = (animTime * 2.2) % 12;
    for (let i = 0; i < this.slabArrows.length; i++) {
      const a = this.slabArrows[i];
      const x = a.userData.baseX + arrowDrift;
      const y = getSlabTopY(x) - 7.5;
      const yNext = getSlabTopY(x + 4) - 7.5;
      a.position.set(x, y, BOUNDS.Z_MAX + 0.65);
      a.rotation.z = Math.atan2(yNext - y, 4);
    }

    // 3. Spanning- en zeebeving-gloed op breukvlak & hypocentrum
    const stressIntensity = t < 0.16 ? N.lerp(0.25, 0.95, t / 0.16) : 0.25;
    const quakeActivity = N.gaussian(t, 0.22, 0.065);
    const pulse = 0.5 + 0.5 * Math.sin(animTime * (quakeActivity > 0.2 ? 12.0 : 3.2));

    this.faultMat.opacity = N.clamp(0.28 + stressIntensity * 0.35 + quakeActivity * 0.45 * pulse, 0.2, 0.95);
    this.faultMat.color.setHex(quakeActivity > 0.25 ? 0xff5a2c : 0xd98738);

    const hypoScale = 0.85 + stressIntensity * 0.3 + quakeActivity * (0.8 + 0.4 * pulse);
    this.hypoCore.scale.setScalar(hypoScale);
    this.hypoCoreMat.opacity = N.clamp(0.45 + stressIntensity * 0.35 + quakeActivity * 0.5, 0.3, 1.0);

    // Opwaartse opspring-pijl tijdens zeebeving (t = 0.16..0.34)
    const upVis = N.smoothstep(0.15, 0.20, t) * (1 - N.smoothstep(0.31, 0.38, t));
    this.upliftArrowMat.opacity = upVis * 0.92;
    this.upliftArrowGroup.visible = upVis > 0.02;
    this.upliftArrowGroup.position.y = -26 + upVis * 7.5 + Math.sin(animTime * 8) * 0.5;

    // 4. Seismische P/S-golfringen tijdens zeebeving (t = 0.16..0.38)
    const ringVis = N.smoothstep(0.15, 0.19, t) * (1 - N.smoothstep(0.32, 0.42, t));
    for (let i = 0; i < this.seismicRings.length; i++) {
      const r = this.seismicRings[i];
      if (ringVis < 0.02) {
        r.mesh.visible = false;
      } else {
        r.mesh.visible = true;
        const cycle = (animTime * 0.85 + r.phase) % 1.0;
        const radius = 3.5 + cycle * 95.0;
        r.mesh.scale.set(radius, radius, 1);
        r.mat.opacity = ringVis * (1 - cycle) * 0.82;
      }
    }

    // Epicentrum-ring op de zeebodem
    const epiVis = N.smoothstep(0.15, 0.20, t) * (1 - N.smoothstep(0.35, 0.48, t));
    this.epiRing.visible = epiVis > 0.02;
    if (this.epiRing.visible) {
      const epScale = 1.0 + ((animTime * 1.1) % 1.0) * 6.0;
      this.epiRing.scale.set(epScale, 1, epScale);
      this.epiRing.position.y = this.getElevationAt(-60, 0, t) + 1.4;
      this.epiRingMat.opacity = epiVis * (1 - ((animTime * 1.1) % 1.0)) * 0.78;
    }
  };

  global.TsunamiTerrain = TsunamiTerrain;
})(window);
