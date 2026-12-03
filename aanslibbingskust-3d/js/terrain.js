/* ==========================================================================
   js/terrain.js — Morpheerbaar 3D-kustterrein van La Dune du Pilat
   Parametrisch gekoppeld aan developmentProgress (0.0 = Fase 1 .. 6.0 = Fase 7).
   Toont realistisch zeewaartse kustaanwas, breed strand, flauwe loefzijde,
   scherpe duinkam met windribbels, steile afschuivingswand (ca. 33°) en
   achterliggende bosbodem.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.DuneNoise;

  // Grote wereldafmetingen voor realistische schaal en lange zichtafstand
  const X_MIN = -140;
  const X_MAX = 220;
  const Z_MIN = -220;
  const Z_MAX = 220;

  // Hoge resolutie langs X (dwarsprofiel strand/duin/afschuivingswand) en Z (kustlengte)
  const NX = 168;
  const NZ = 152;

  function DuneTerrain(scene, textures) {
    this.scene = scene;
    this.textures = textures;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.currentProgress = -1;
    this._buildTerrainMesh();
    this._buildDistantForestGround();
    this.update(6.0);
  }

  /**
   * Basisvorm langs de kust (lichte natuurlijke S-bocht zoals bij Arcachon / Pilat).
   */
  DuneTerrain.prototype.getCoastCurveX = function (z) {
    return (
      Math.sin(z * 0.0115) * 6.5 +
      Math.cos(z * 0.023 + 0.6) * 2.4 +
      (z * z) * 0.00018 // lichte wijking aan uiteinden richting zee
    );
  };

  /**
   * Hoogte van de oorspronkelijke, onbedekte kustvlakte / bosbodem voor duinmigratie.
   */
  DuneTerrain.prototype.getForestBaseY = function (x, z) {
    const gentleRoll =
      N.fbm2D(x * 0.016 + 7.1, z * 0.016 - 3.4, 3) * 1.45 +
      N.noise2D(x * 0.045, z * 0.045) * 0.35;
    const inlandRise = N.smoothstep(18, 175, x) * 2.6;
    return 2.15 + gentleRoll * 0.65 + inlandRise;
  };

  /**
   * Berekent alle kernparameters van het kustprofiel op positie z en ontwikkelingsfase p (0..6).
   */
  DuneTerrain.prototype.getProfileAt = function (z, progress) {
    const p = N.clamp(progress, 0, 6);
    const curve = this.getCoastCurveX(z);

    // 1. Kustlijn schuift zeewaarts op (negatiever X) tijdens Fase 1 -> 3 (aanslibbing)
    const shoreGrow = N.smootherstep(0.35, 2.55, p);
    const lateAdjust = N.smoothstep(2.55, 6.0, p) * 2.5;
    const shoreWave = Math.sin(z * 0.032 + 1.2) * 1.5;
    const shorelineX = curve - 13.5 - shoreGrow * 23.0 - lateAdjust + shoreWave;

    // 2. Zandbank voor de kust (groeit vanaf Fase 2, levert zand aan het systeem)
    const sandbarFactor = N.smoothstep(0.6, 2.2, p) * (0.85 + 0.15 * Math.sin(z * 0.018));
    const sandbarX = shorelineX - 38.0 + Math.sin(z * 0.015) * 8.0;

    // 3. Strandbreedte (van smal ~9 units in Fase 1 tot breed ~22 units in Fase 3-7)
    const beachWidth = N.lerp(9.0, 21.5, N.smootherstep(0.5, 2.4, p));
    const duneFootSeaX = shorelineX + beachWidth;

    // 4. Duinhoogte langs Z: hoogste rug in het midden, zacht uitlopend naar uiteinden
    // maar nog steeds indrukwekkend zichtbaar over vrijwel de gehele lengte van de kust
    const zNorm = z / 172.0;
    const longitudinalEnv =
      Math.max(0.0, 1.0 - Math.pow(Math.abs(zNorm), 2.55)) *
      (0.84 + 0.16 * Math.cos((z + 18) * 0.017)) *
      (0.92 + 0.08 * Math.sin(z * 0.048 + 0.7));

    // Hoogteontwikkeling over de 7 fasen:
    // F1 (0): 0.8 (vlakke kust), F2 (1): 1.2, F3 (2): 2.1, F4 (3): 6.8 (eerste duinen),
    // F5 (4): 14.2 (grote duin), F6 (5): 18.8 (migratie), F7 (6): 22.8 (~105 m La Dune du Pilat)
    let baseDuneHeight = 0.8;
    if (p <= 2.0) {
      baseDuneHeight = N.lerp(0.8, 2.1, N.smoothstep(0.0, 2.0, p));
    } else if (p <= 3.0) {
      baseDuneHeight = N.lerp(2.1, 6.8, N.smootherstep(2.0, 3.0, p));
    } else if (p <= 4.0) {
      baseDuneHeight = N.lerp(6.8, 14.5, N.smootherstep(3.0, 4.0, p));
    } else if (p <= 5.0) {
      baseDuneHeight = N.lerp(14.5, 19.2, N.smootherstep(4.0, 5.0, p));
    } else {
      baseDuneHeight = N.lerp(19.2, 23.0, N.smootherstep(5.0, 6.0, p));
    }

    const duneHeight = baseDuneHeight * (0.14 + 0.86 * longitudinalEnv);

    // 5. Duinmigratie landinwaarts (+X) van Fase 4 naar Fase 7
    const crestMeander =
      Math.sin(z * 0.021 - 0.5) * 4.2 +
      Math.sin(z * 0.052 + 1.4) * 1.6 +
      N.noise2D(z * 0.018, 4.2) * 2.8;

    let crestBaseX;
    if (p <= 3.0) {
      crestBaseX = N.lerp(2.0, 4.5, N.smoothstep(0.0, 3.0, p));
    } else if (p <= 4.0) {
      crestBaseX = N.lerp(4.5, 13.5, N.smootherstep(3.0, 4.0, p));
    } else if (p <= 5.0) {
      crestBaseX = N.lerp(13.5, 22.0, N.smootherstep(4.0, 5.0, p));
    } else {
      crestBaseX = N.lerp(22.0, 29.0, N.smootherstep(5.0, 6.0, p));
    }
    const crestX = curve + crestBaseX + crestMeander * N.smoothstep(2.2, 5.2, p);

    // 6. Asymmetrie: flauwe zeehelling (loefzijde) vs steile afschuivingswand (ca. 33° - 35°)
    const windwardWidth = Math.max(14.0, crestX - duneFootSeaX);
    // Steile lijzijde: tan(34°) ≈ 0.675 -> breedte = hoogte / 0.675, iets zachter in vroege fasen
    const steepness = N.lerp(0.32, 0.72, N.smoothstep(2.6, 5.2, p));
    const slipWidth = Math.max(9.0, duneHeight / steepness);
    const slipToeX = crestX + slipWidth;

    return {
      shorelineX: shorelineX,
      sandbarX: sandbarX,
      sandbarFactor: sandbarFactor,
      duneFootSeaX: duneFootSeaX,
      crestX: crestX,
      slipToeX: slipToeX,
      windwardWidth: windwardWidth,
      slipWidth: slipWidth,
      duneHeight: duneHeight,
      longitudinalEnv: longitudinalEnv
    };
  };

  /**
   * Geeft exacte terreinhoogte Y en oppervlaktype op (x, z) bij ontwikkelingsfase progress.
   */
  DuneTerrain.prototype.sampleSurface = function (x, z, progress) {
    const prof = this.getProfileAt(z, progress);
    const forestY = this.getForestBaseY(x, z);

    // A. Basis-kustprofiel (zeebodem -> strand -> achterland)
    const distFromShore = x - prof.shorelineX;
    let baseY;

    if (distFromShore < 0) {
      // Ondiepe zandbodem richting Atlantische Oceaan
      const seaDist = -distFromShore;
      baseY = -0.14 * seaDist - 0.0005 * seaDist * seaDist;
      baseY = Math.max(baseY, -10.5);

      // Ondiepe zandbank voor de kust (Banc d'Arguin-achtig)
      const barDist = (x - prof.sandbarX) / 14.5;
      const barBump = Math.exp(-barDist * barDist) * 2.4 * prof.sandbarFactor;
      baseY += barBump;
    } else {
      // Geleidelijk oplopend strand naar achterland
      const beachSlope = N.smoothstep(0, prof.duneFootSeaX - prof.shorelineX, distFromShore);
      baseY = N.lerp(0.0, 2.25, Math.pow(beachSlope, 0.85));
      if (x > prof.duneFootSeaX) {
        const inlandT = N.smoothstep(prof.duneFootSeaX, prof.duneFootSeaX + 18.0, x);
        baseY = N.lerp(baseY, forestY, inlandT);
      }
    }

    // B. De grote duinmassa (La Dune du Pilat)
    let duneAdd = 0;
    let isSlipFace = 0;
    let isWindward = 0;

    if (x >= prof.duneFootSeaX - 4.0 && x <= prof.slipToeX + 3.0 && prof.duneHeight > 0.2) {
      if (x <= prof.crestX) {
        // Flauwe loefzijde (zeehelling): natuurlijke S-vormige oploop met lichte windkuilen
        const t = N.clamp((x - (prof.duneFootSeaX - 3.0)) / (prof.windwardWidth + 3.0), 0, 1);
        // Zachte aanzet aan de voet, breed flauw middenstuk, strakker naar de kam
        const profileCurve = Math.pow(t, 1.38) * (1.0 - 0.14 * Math.sin(t * Math.PI));
        duneAdd = prof.duneHeight * N.clamp(profileCurve, 0, 1);

        // Organische windsculptuur / zandruggen langs de flauwe zeehelling
        const windSculpt =
          N.fbm2D(x * 0.042 + 2.1, z * 0.028 - 1.3, 3) *
          Math.sin(t * Math.PI) *
          (0.65 + prof.duneHeight * 0.06);
        // Subtiele voorduin-hobbel aan de duinvoet (waar helmgras groeit)
        const foreduneBump =
          Math.exp(-Math.pow((t - 0.16) / 0.10, 2)) *
          N.smoothstep(2.2, 4.0, progress) *
          (0.9 + 0.45 * N.noise2D(z * 0.07, 1.8));

        duneAdd = Math.max(0, duneAdd + windSculpt + foreduneBump);
        isWindward = N.smoothstep(0.06, 0.25, t);
      } else {
        // Steile afschuivingswand (lijzijde): vrijwel rechte storthoek (~33°-35°) met scherpe bovenkam
        const t = N.clamp((x - prof.crestX) / prof.slipWidth, 0, 1);
        // Zeer lichte afronding op exact de kam en kleine uitloop-voet onderaan de zandlawine
        const slipCurve =
          t < 0.08
            ? 1.0 - Math.pow(t / 0.08, 1.6) * 0.055
            : t > 0.86
              ? Math.pow((1.0 - t) / 0.14, 1.5) * 0.135
              : N.lerp(0.945, 0.135, (t - 0.08) / 0.78);

        duneAdd = prof.duneHeight * N.clamp(slipCurve, 0, 1);

        // Subtiele verticale afschuivingsgeultjes (zandtongen op de steile wand)
        const chute =
          N.noise2D(z * 0.14 + t * 0.35, t * 2.5) *
          Math.sin(t * Math.PI) *
          (0.18 + prof.duneHeight * 0.014);
        duneAdd = Math.max(0, duneAdd + chute);
        isSlipFace = N.smoothstep(0.04, 0.18, t) * (1.0 - N.smoothstep(0.88, 1.0, t));
      }
    }

    // C. Fijne organische windgolving (subtiel, zonder onnatuurlijke strepen;
    // fijne windribbels komen scherp uit de PBR bumpMap + roughnessMap)
    const sandPresence =
      N.smoothstep(-0.2, 1.2, distFromShore) *
      (1.0 - N.smoothstep(prof.slipToeX - 1.5, prof.slipToeX + 3.5, x));

    const microRipple =
      (Math.sin(x * 0.55 + N.noise2D(x * 0.06, z * 0.04) * 3.2) * 0.028 +
       N.noise2D(x * 0.14, z * 0.09) * 0.04) *
      sandPresence *
      (1.0 - isSlipFace * 0.8);

    // Combineer ondergrond en duinmassa (duinzand bedekt het achterland vloeiend)
    const finalY = Math.max(baseY, (x > prof.duneFootSeaX ? forestY : baseY)) + duneAdd + microRipple;

    // Bepaal of het oppervlak door zand is bedekt vs bosbodem
    const isSand = x <= prof.slipToeX + 1.2 && distFromShore > -20;
    const isForestFloor = x > prof.slipToeX - 1.0;

    return {
      y: finalY,
      baseY: baseY,
      forestY: forestY,
      duneAdd: duneAdd,
      distFromShore: distFromShore,
      isWindward: isWindward,
      isSlipFace: isSlipFace,
      isSand: isSand,
      isForestFloor: isForestFloor,
      prof: prof
    };
  };

  DuneTerrain.prototype.getElevationAt = function (x, z, progress) {
    return this.sampleSurface(x, z, progress !== undefined ? progress : this.currentProgress).y;
  };

  DuneTerrain.prototype.getShorelineX = function (z, progress) {
    return this.getProfileAt(z, progress !== undefined ? progress : this.currentProgress).shorelineX;
  };

  /**
   * Bouwt het hoofdterrein (PlaneGeometry met vertexColors + PBR windribbel-zandtextuur).
   */
  DuneTerrain.prototype._buildTerrainMesh = function () {
    const width = X_MAX - X_MIN;
    const length = Z_MAX - Z_MIN;
    const geom = new THREE.PlaneGeometry(width, length, NX, NZ);
    geom.rotateX(-Math.PI / 2);

    const pos = geom.attributes.position;
    const uv = geom.attributes.uv;
    const count = pos.count;

    const baseX = new Float32Array(count);
    const baseZ = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const xCenter = (X_MIN + X_MAX) * 0.5;
    const zCenter = (Z_MIN + Z_MAX) * 0.5;

    for (let i = 0; i < count; i++) {
      const wx = pos.getX(i) + xCenter;
      const wz = pos.getZ(i) + zCenter;
      pos.setXYZ(i, wx, 0, wz);
      baseX[i] = wx;
      baseZ[i] = wz;

      // U = langs de kust (Z), V = landinwaarts (X) -> windribbels liggen mooi langs de helling!
      uv.setXY(i, (wz - Z_MIN) / length, (wx - X_MIN) / width);
    }

    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.textures.sand.map,
      bumpMap: this.textures.sand.bumpMap,
      bumpScale: 0.32,
      roughnessMap: this.textures.sand.roughnessMap,
      roughness: 0.88,
      metalness: 0.01
    });

    this.geom = geom;
    this.baseX = baseX;
    this.baseZ = baseZ;
    this.mesh = new THREE.Mesh(geom, mat);
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = true;
    this.group.add(this.mesh);
  };

  /**
   * Verre bos- en kusthorizon voorbij het gedetailleerde terreinblok zodat de
   * wereld vloeiend wegsmelt in de atmosferische mist (grote zichtafstand).
   */
  DuneTerrain.prototype._buildDistantForestGround = function () {
    // Verre bos- en kusthorizon in diep zeedengroen (sRGB correct)
    const extMat = new THREE.MeshStandardMaterial({
      color: 0x1c2e20,
      roughness: 0.96,
      metalness: 0.0
    });

    // Verre oostelijke bosvlakte
    const eastGeom = new THREE.PlaneGeometry(320, 920);
    eastGeom.rotateX(-Math.PI / 2);
    const eastMesh = new THREE.Mesh(eastGeom, extMat);
    eastMesh.position.set(X_MAX + 158, 4.4, 0);
    eastMesh.receiveShadow = false;
    this.group.add(eastMesh);

    // Verre noordelijke en zuidelijke bos- en strandvoortzetting voor een naadloze horizon
    const capGeom = new THREE.PlaneGeometry(340, 320);
    capGeom.rotateX(-Math.PI / 2);
    const northCap = new THREE.Mesh(capGeom, extMat);
    northCap.position.set(192, 2.2, Z_MIN - 158);
    this.group.add(northCap);

    const southCap = new THREE.Mesh(capGeom, extMat);
    southCap.position.set(192, 2.2, Z_MAX + 158);
    this.group.add(southCap);

    // Zachte verre strandstrook die de duin/strandlijn vloeiend de mist in laat doorlopen
    const farSandMat = new THREE.MeshStandardMaterial({
      color: 0xcab286,
      roughness: 0.92,
      metalness: 0.0
    });
    const farSandGeom = new THREE.PlaneGeometry(66, 320);
    farSandGeom.rotateX(-Math.PI / 2);
    const northSand = new THREE.Mesh(farSandGeom, farSandMat);
    northSand.position.set(-10, 1.4, Z_MIN - 158);
    this.group.add(northSand);

    const southSand = new THREE.Mesh(farSandGeom, farSandMat);
    southSand.position.set(-10, 1.4, Z_MAX + 158);
    this.group.add(southSand);
  };

  /**
   * Werkt de volledige 3D-hoogtekaart en PBR-vertexkleuren vloeiend bij
   * op basis van de actuele ontwikkelingsfase (0.0 .. 6.0).
   */
  DuneTerrain.prototype.update = function (progress) {
    if (Math.abs(progress - this.currentProgress) < 0.0008) return;
    this.currentProgress = progress;

    const posAttr = this.geom.attributes.position;
    const colAttr = this.geom.attributes.color;
    const pos = posAttr.array;
    const col = colAttr.array;
    const count = posAttr.count;

    // Natuurlijke Atlantische kleuren in LINEAIRE RGB (voor correcte sRGB-outputEncoding)
    // Onderwaterzand
    const subR = 0.16, subG = 0.16, subB = 0.12;
    // Nat donkerder strandzand nabij de branding
    const wetR = 0.34, wetG = 0.25, wetB = 0.14;
    // Droog licht strandzand
    const beachR = 0.66, beachG = 0.54, beachB = 0.35;
    // Warm goudblond kwartszand van La Dune du Pilat
    const duneR = 0.72, duneG = 0.58, duneB = 0.36;
    // Iets koeler/dieper getint afschuivingszand op de steile 33°-wand
    const slipR = 0.57, slipG = 0.44, slipB = 0.26;
    // Diepe, donkere dennenbosbodem (naalden, mos, schaduw onder zeedennen)
    const forestR = 0.032, forestG = 0.058, forestB = 0.026;
    const forestDryR = 0.062, forestDryG = 0.088, forestDryB = 0.040;

    for (let i = 0; i < count; i++) {
      const x = this.baseX[i];
      const z = this.baseZ[i];
      const s = this.sampleSurface(x, z, progress);

      pos[i * 3 + 1] = s.y;

      // Kleurbepaling per kustzone
      const nVar = N.noise2D(x * 0.055, z * 0.055) * 0.5 + 0.5;
      let r, g, b;

      if (s.distFromShore < -1.5) {
        // Zeebodem
        const depthT = N.smoothstep(-16.0, -1.5, s.distFromShore);
        r = N.lerp(subR * 0.72, wetR * 0.88, depthT);
        g = N.lerp(subG * 0.76, wetG * 0.88, depthT);
        b = N.lerp(subB * 0.80, wetB * 0.88, depthT);
      } else if (x <= s.prof.slipToeX + 3.5) {
        // Overgang nat strand -> droog strand -> duin -> afschuivingswand -> bosrand
        const dryT = N.smoothstep(-0.8, 7.2, s.distFromShore);
        r = N.lerp(wetR, beachR, dryT);
        g = N.lerp(wetG, beachG, dryT);
        b = N.lerp(wetB, beachB, dryT);

        // Duin-tint (warmer goudblond naar de kam)
        const duneT = N.smoothstep(0.6, 8.5, s.duneAdd);
        r = N.lerp(r, duneR, duneT);
        g = N.lerp(g, duneG, duneT);
        b = N.lerp(b, duneB, duneT);

        // Steile afschuivingswand krijgt subtiel contrast zodat de kam messcherp leesbaar is
        if (s.isSlipFace > 0.01) {
          r = N.lerp(r, slipR, s.isSlipFace * 0.72);
          g = N.lerp(g, slipG, s.isSlipFace * 0.72);
          b = N.lerp(b, slipB, s.isSlipFace * 0.72);
        }

        // Groene zweem op lage begroeide duinvoet (helmgras-zone) in latere fasen
        const vegZone =
          N.smoothstep(2.4, 3.8, progress) *
          N.smoothstep(0.0, 4.0, x - s.prof.duneFootSeaX) *
          (1.0 - N.smoothstep(6.0, 16.0, x - s.prof.duneFootSeaX)) *
          (1.0 - N.smoothstep(5.5, 10.5, s.duneAdd));
        if (vegZone > 0.02) {
          const patch = vegZone * (0.30 + 0.25 * nVar);
          r = N.lerp(r, 0.16, patch);
          g = N.lerp(g, 0.22, patch);
          b = N.lerp(b, 0.10, patch);
        }

        // Scherpe maar natuurlijke overgang naar bosbodem aan de voet van de afschuivingswand
        const toForest = N.smoothstep(s.prof.slipToeX - 1.6, s.prof.slipToeX + 2.6, x);
        if (toForest > 0.001) {
          const fr = N.lerp(forestR, forestDryR, nVar);
          const fg = N.lerp(forestG, forestDryG, nVar);
          const fb = N.lerp(forestB, forestDryB, nVar);
          r = N.lerp(r, fr, toForest);
          g = N.lerp(g, fg, toForest);
          b = N.lerp(b, fb, toForest);
        }
      } else {
        // Achterliggend dennenbos (bosbodem met subtiele mos- en zandvlekken)
        const patch = N.fbm2D(x * 0.032, z * 0.032, 3) * 0.5 + 0.5;
        r = N.lerp(forestR, forestDryR, patch);
        g = N.lerp(forestG, forestDryG, patch);
        b = N.lerp(forestB, forestDryB, patch);

        // In vroege fasen (voordat duin groot is) iets zandiger kustheide vlak achter het strand
        if (x < 34) {
          const heathT = (1.0 - N.smoothstep(14, 34, x)) * (1.0 - N.smoothstep(2.5, 4.2, progress));
          r = N.lerp(r, 0.48, heathT * 0.55);
          g = N.lerp(g, 0.47, heathT * 0.55);
          b = N.lerp(b, 0.36, heathT * 0.55);
        }
      }

      // Subtiele macro-variatie in helderheid voor realisme
      const shade = 0.96 + nVar * 0.08;
      col[i * 3] = N.clamp(r * shade, 0.05, 0.98);
      col[i * 3 + 1] = N.clamp(g * shade, 0.05, 0.98);
      col[i * 3 + 2] = N.clamp(b * shade, 0.05, 0.98);
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    this.geom.computeVertexNormals();
  };

  global.DuneTerrain = DuneTerrain;
})(window);
