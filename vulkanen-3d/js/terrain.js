/* ==========================================================================
   js/terrain.js — Morphend 3D-vulkaanlandschap (Stratovulkaan -> Caldera),
   exacte 4-kwadrant dwarsdoorsnede met afwisselende lava- en aslagen,
   ringbreuken, buitenwanden, vegetatie en het diepblauwe calderameer.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.VolcanoNoise;

  const HALF_SIZE = 72;
  const BASE_Y = -30;
  const QUAD_SEGS = 52;       // 52x52 per kwadrant -> 104x104 totaal, exacte rand op x=0 en z=0
  const CUT_COLS = 64;
  const CUT_ROWS = 36;
  const OUTER_SEGS = 44;

  const CALDERA_BASE_R = 20.5;
  const PARASITIC_X = 29.0;
  const PARASITIC_Z = 0.0;    // Exact op de z=0 doorsnedewand zodat zijgang & nevenkrater openliggen!
  const LAKE_MAX_Y = 14.8;
  // Exacte hoeken van de 6 lavastromen zodat de kraterrand op die plekken subtiele overloopgeulen krijgt
  const LAVA_SPILL_ANGLES = [1.88, 2.60, -2.28, -0.34, -1.12, 0.78];

  function angleDiff(a, b) {
    let d = (a - b) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return Math.abs(d);
  }

  function VolcanoTerrain(scene, textures) {
    this.scene = scene;
    this.textures = textures;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.cutawayEnabled = true;
    this.lastProgress = -1;

    this._tmpColor = new THREE.Color();

    // 1. Vier exact aansluitende kwadrant-terreinmeshes (NW, NE, SW, SE)
    this._buildQuadrantSurfaces();

    // 2. Buitenwanden van het geologische blok (gesplitst bij 0 zodat SE-wanden mee open/dicht gaan)
    this._buildOuterSkirts();

    // 3. Twee interne geologische dwarsdoorsnedewanden (x = 0, z >= 0 en z = 0, x >= 0)
    this._buildCutawayWalls();

    // 4. Onderkant van het blok zodat het model van onderen volledig dicht is
    this._buildBasePlate();

    // 5. Calderameer (hoog-resolutie dieptekleur + verticale waterdoorsnede)
    this._buildCalderaLake();

    // 5b. Eigen hoog-resolutie 3D nieuwe vulkaankegel in de caldera (Fase 7)
    this._buildResurgentCone();

    // 6. Naaldbomen / vulkanisch bos op de lagere flanken (InstancedMesh)
    this._buildVegetation();

    this.setCutaway(true);
    this.update(1.0);
  }

  /**
   * Centrale morfologische status voor progress p in [0..6]:
   * Synchroniseert terrein, dwarsdoorsnede, magmakamer, eruptie en meetwaarden.
   */
  VolcanoTerrain.prototype.getMorphState = function (progress) {
    const p = N.clamp(progress, 0, 6);

    // Fase 1 -> 2: Opbouw van jonge kegel naar volgroeide stratovulkaan
    const coneGrowth = N.lerp(0.46, 1.0, N.smoothstep(0.0, 1.0, p));
    const parasiticGrowth = N.smoothstep(0.35, 1.15, p);

    // Fase 3: Drukopbouw, verstopte pijp & lichte opbolling
    const inflation =
      N.smoothstep(1.35, 2.05, p) * (1.0 - N.smoothstep(2.62, 3.05, p));
    const lavaPlug =
      N.smoothstep(1.45, 2.0, p) * (1.0 - N.smoothstep(2.65, 2.98, p));

    // Fase 4: Explosieve Plinische eruptie
    const eruptionIntensity =
      N.smoothstep(2.55, 3.0, p) * (1.0 - N.smoothstep(3.45, 4.15, p));
    const craterBlast = N.smoothstep(2.68, 3.18, p);

    // Fase 5: Leeglopen magmakamer & dakinstorting tot caldera
    const collapse = N.smoothstep(3.22, 4.12, p);

    // Asdeken op de hellingen tijdens/vlak na de uitbarsting
    const ashBlanket =
      0.14 +
      0.86 * N.smoothstep(2.6, 3.35, p) * (1.0 - 0.58 * N.smoothstep(4.5, 5.8, p));

    // Fase 6: Calderameer vult het diepe bekken
    const lakeFill = N.smoothstep(4.3, 5.15, p);

    // Vegetatie-herstel op de vruchtbare buitenflanken in fasen 6-7
    const regrowth = N.smoothstep(4.55, 5.85, p);

    // Fase 7: Heropleving — nieuwe vulkaankegel midden in de caldera
    const resurgentGrowth = N.smoothstep(5.15, 6.0, p);

    // Magmakamervulling (0..1) voor synchronisatie met magma.js en UI
    let chamberFill = N.lerp(0.68, 0.88, N.smoothstep(0.0, 1.0, p));
    chamberFill += 0.12 * inflation;
    chamberFill -= 0.72 * N.smoothstep(2.8, 4.05, p);
    chamberFill += 0.34 * N.smoothstep(5.05, 6.0, p);
    chamberFill = N.clamp(chamberFill, 0.16, 1.0);

    // Visuele waterstand in de caldera
    const waterY = N.lerp(6.8, LAKE_MAX_Y, lakeFill);

    return {
      p: p,
      coneGrowth: coneGrowth,
      parasiticGrowth: parasiticGrowth,
      inflation: inflation,
      lavaPlug: lavaPlug,
      eruptionIntensity: eruptionIntensity,
      craterBlast: craterBlast,
      collapse: collapse,
      ashBlanket: ashBlanket,
      lakeFill: lakeFill,
      waterY: waterY,
      regrowth: regrowth,
      resurgentGrowth: resurgentGrowth,
      chamberFill: chamberFill
    };
  };

  /**
   * Natuurlijk geschulpte straal van de calderarand als functie van hoek theta.
   */
  VolcanoTerrain.prototype.getCalderaRadiusAtAngle = function (angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const scallop =
      Math.sin(angle * 3.0 + 0.6) * 1.15 +
      Math.cos(angle * 5.0 - 0.9) * 0.75 +
      N.noise2D(c * 1.9 + 2.4, s * 1.9 - 1.3) * 1.35;
    return CALDERA_BASE_R + scallop;
  };

  /**
   * Basislandschap (glooiend vulkanisch voorland rond y ≈ 0).
   */
  VolcanoTerrain.prototype.getBaseTerrainHeight = function (x, z) {
    const r = Math.hypot(x, z);
    const hills = N.fbm2D(x * 0.022 + 3.1, z * 0.022 - 2.4, 4) * 3.4;
    const fine = N.noise2D(x * 0.075, z * 0.075) * 0.65;
    // Zachte daling naar de uiterste hoeken van het blok voor een rustige horizon
    const edgeFade = 1.0 - N.smoothstep(52, 74, r) * 0.45;
    return (hills + fine) * edgeFade + 0.6;
  };

  /**
   * Berekent exacte 3D-hoogte y op (x, z) voor gegeven morfologische toestand ms.
   */
  VolcanoTerrain.prototype.getElevationAtState = function (x, z, ms) {
    const r = Math.hypot(x, z);
    const angle = Math.atan2(z, x);
    const baseY = this.getBaseTerrainHeight(x, z);

    // --- 1. Stratovulkaan-kegel (concaaf-steil profiel zoals Mount Fuji / Merapi) ---
    const maxConeR = N.lerp(36.0, 56.0, ms.coneGrowth);
    const peakHeight = N.lerp(20.5, 42.5, ms.coneGrowth) + ms.inflation * 2.4;

    let coneY = 0.0;
    if (r < maxConeR) {
      const u = r / maxConeR;
      // Steile concaaf-hellende vulkaankegel met natuurlijke ruggen en erosiegeulen (barrancos)
      const baseProfile = Math.pow(1.0 - u, 1.62);
      const radialGully =
        Math.sin(angle * 11.0 + N.noise2D(x * 0.04, z * 0.04) * 2.2) * 0.55 +
        Math.cos(angle * 17.0 - 1.1) * 0.28;
      const gullyMask = N.smoothstep(0.08, 0.34, u) * (1.0 - N.smoothstep(0.68, 0.98, u));
      const rockDetail = N.ridged2D(x * 0.055 + 1.4, z * 0.055 - 2.1, 3) * 1.45 * gullyMask;

      coneY = peakHeight * baseProfile + (radialGully * 1.25 * gullyMask + rockDetail) * ms.coneGrowth;
    }

    // Topkrater-insnijding: een echte, diepe rotsachtige kraterkom met subtiele overloopgeulen (spillways)
    const craterR = N.lerp(3.5, 5.4, ms.coneGrowth) + ms.craterBlast * 3.8;
    // Bereken of (x, z) op een van de 6 lava-overloopgeulen langs de kraterrand ligt
    let spillNotch = 0.0;
    const spillActive = N.smoothstep(0.35, 0.95, ms.p) * (1.0 - ms.craterBlast * 0.8);
    if (spillActive > 0.01 && r > craterR * 0.5 && r < craterR * 1.9) {
      const radialEnv = Math.exp(-Math.pow((r - craterR * 1.03) / (craterR * 0.36), 2));
      for (let k = 0; k < LAVA_SPILL_ANGLES.length; k++) {
        const da = angleDiff(angle, LAVA_SPILL_ANGLES[k]);
        if (da < 0.24) {
          const angEnv = 1.0 - N.smoothstep(0.05, 0.24, da);
          if (angEnv * radialEnv > spillNotch) spillNotch = angEnv * radialEnv;
        }
      }
      spillNotch *= spillActive;
    }

    const craterRimLip =
      Math.exp(-Math.pow((r - craterR * 1.04) / 1.55, 2)) * 1.25 * ms.coneGrowth * (1.0 - ms.craterBlast * 0.55) * (1.0 - spillNotch * 0.92);
    const craterDepth = 5.8 + ms.craterBlast * 4.4;
    const craterCut = (1.0 - N.smoothstep(craterR * 0.36, craterR * 1.05, r)) * craterDepth + spillNotch * 1.55;

    // --- 2. Parasitaire kegel (nevenkrater) op de oostflank (x = 29, z = 0) ---
    let parasiticY = 0.0;
    if (ms.parasiticGrowth > 0.001) {
      const dxp = x - PARASITIC_X;
      const dzp = z - PARASITIC_Z;
      const rp = Math.hypot(dxp, dzp);
      if (rp < 13.5) {
        const up = rp / 13.5;
        const pCone = 9.2 * Math.pow(1.0 - up, 1.55);
        const pCrater = (1.0 - N.smoothstep(0.8, 2.3, rp)) * 2.1;
        parasiticY = Math.max(0, pCone - pCrater) * ms.parasiticGrowth;
      }
    }

    let y = baseY + Math.max(0, coneY + craterRimLip - craterCut) + parasiticY;

    // --- 3. Caldera-instorting (Fase 5 -> 7) ---
    if (ms.collapse > 0.001) {
      const calR = this.getCalderaRadiusAtAngle(angle);

      // Buitenste rand krijgt lichte tektonische opheffing / scherp afgebroken kam
      const rimRidge =
        Math.exp(-Math.pow((r - (calR + 1.4)) / 3.2, 2)) * 2.1 * ms.collapse;

      // Steile binnenwand (piston-collapse langs ringbreuk)
      const insideMask = 1.0 - N.smoothstep(calR - 3.6, calR + 0.9, r);

      // Verzonken, ruwe calderabodem met ingestorte rotsblokken en puinhelling aan de rand
      const floorNoise =
        N.fbm2D(x * 0.09 + 6.2, z * 0.09 - 4.7, 3) * 2.1 +
        N.ridged2D(x * 0.12 - 1.5, z * 0.12 + 3.2, 2) * 1.1;
      const talusApron =
        N.smoothstep(calR - 8.5, calR - 2.6, r) * 3.6 * (1.0 - N.smoothstep(calR - 2.4, calR + 0.5, r));
      const calderaFloorY = 7.6 + floorNoise + talusApron;

      // Interpolatie tussen oorspronkelijke kegel en ingestorte calderabodem
      const collapsedY = N.lerp(y + rimRidge, calderaFloorY, insideMask);
      y = N.lerp(y, collapsedY, ms.collapse);
    }

    // --- 4. Nieuwe centrale vulkaankegel (hoogte voor interacties/hotspots; de 3D-mesh zelf is een eigen hoog-resolutie model) ---
    if (ms.resurgentGrowth > 0.001 && r < 12.6) {
      y = Math.max(y, this.getResurgentConeHeightAt(x, z, ms));
    }

    return y;
  };

  /**
   * Exacte hoogte van de nieuwe vulkaankegel (Fase 7) op (x, z),
   * gebruikt door zowel de fijne 3D-kegelmesh als door hotspots, magma en waterdiepte.
   */
  VolcanoTerrain.prototype.getResurgentConeHeightAt = function (x, z, ms) {
    if (ms.resurgentGrowth <= 0.001) return -50;
    const r = Math.hypot(x, z);
    const maxR = 12.2;
    if (r >= maxR) return 7.4;

    const ang = Math.atan2(z, x);
    const u = r / maxR;
    // Strakke, elegante concave sintel-/stratokegel (zoals Wizard Island / Nakadake)
    const baseFloor = 7.4;
    const peakBoost = 17.6 * ms.resurgentGrowth;
    const cone = peakBoost * Math.pow(1.0 - u, 1.42);

    // Fijne radiale erosiegeultjes op de middenflank
    const gullyMask = N.smoothstep(0.14, 0.36, u) * (1.0 - N.smoothstep(0.74, 0.96, u));
    const gullies =
      (Math.sin(ang * 13.0 + N.noise2D(x * 0.14, z * 0.14) * 1.4) * 0.34 +
        N.ridged2D(x * 0.16 + 1.8, z * 0.16 - 2.4, 2) * 0.42) *
      gullyMask *
      ms.resurgentGrowth;

    // Nette opstaande kraterrand & scherp gevormde ronde kraterkom bovenop
    const cR = 2.45;
    const rimLip = Math.exp(-Math.pow((r - cR * 1.05) / 0.72, 2)) * 0.55 * ms.resurgentGrowth;
    const craterCut = (1.0 - N.smoothstep(cR * 0.35, cR * 1.02, r)) * 2.55 * ms.resurgentGrowth;

    return baseFloor + Math.max(0, cone + rimLip + gullies - craterCut);
  };

  /**
   * Hoogte van het hoofdterrein ZONDER de nieuwe vulkaankegel (voor de calderabodem onder de kegel).
   */
  VolcanoTerrain.prototype._getCalderaFloorOnlyAt = function (x, z, ms) {
    const r = Math.hypot(x, z);
    const angle = Math.atan2(z, x);
    const calR = this.getCalderaRadiusAtAngle(angle);
    const floorNoise =
      N.fbm2D(x * 0.09 + 6.2, z * 0.09 - 4.7, 3) * 1.9 +
      N.ridged2D(x * 0.12 - 1.5, z * 0.12 + 3.2, 2) * 0.95;
    const talusApron =
      N.smoothstep(calR - 8.5, calR - 2.6, r) * 3.6 * (1.0 - N.smoothstep(calR - 2.4, calR + 0.5, r));
    return 7.6 + floorNoise + talusApron;
  };

  VolcanoTerrain.prototype.getElevationAt = function (x, z, progress) {
    return this.getElevationAtState(x, z, this.getMorphState(progress));
  };

  /**
   * Oppervlaktekleur van het 3D-vulkaanlandschap (bos, vulkanische bodem,
   * donker andesiet, asdeken, sneeuw/as-top, ruwe calderawanden en nieuwe kegel).
   */
  VolcanoTerrain.prototype._computeSurfaceColor = function (x, z, y, ms, outColor) {
    const r = Math.hypot(x, z);
    const angle = Math.atan2(z, x);
    const calR = this.getCalderaRadiusAtAngle(angle);
    const n1 = N.fbm2D(x * 0.07 + 2.1, z * 0.07 - 3.3, 3) * 0.5 + 0.5;
    const n2 = N.ridged2D(x * 0.11 - 4.0, z * 0.11 + 1.8, 2);

    // 1. Vruchtbaar vulkanisch laagland / boskleur (diep museumgroen -> warm mosgroen)
    let cr = N.lerp(0.24, 0.34, n1);
    let cg = N.lerp(0.36, 0.45, n1);
    let cb = N.lerp(0.24, 0.27, n1);

    // 2. Vulkanische rots & donker andesiet vanaf middelhoogte
    const rockMask = N.smoothstep(6.5, 19.0, y + (n1 - 0.5) * 4.5);
    const darkRockR = N.lerp(0.30, 0.44, n2);
    const darkRockG = N.lerp(0.28, 0.41, n2);
    const darkRockB = N.lerp(0.27, 0.38, n2);
    cr = N.lerp(cr, darkRockR, rockMask);
    cg = N.lerp(cg, darkRockG, rockMask);
    cb = N.lerp(cb, darkRockB, rockMask);

    // 3. Radiale lavastromen / lichtere tefra-ruggen op de volgroeide stratovulkaan
    const flowNoise = Math.sin(angle * 11.0 + N.noise2D(x * 0.04, z * 0.04) * 2.2);
    if (flowNoise > 0.25 && r < 46 && y > 8) {
      const flowT = N.smoothstep(0.25, 0.85, flowNoise) * 0.36;
      cr = N.lerp(cr, 0.22, flowT);
      cg = N.lerp(cg, 0.21, flowT);
      cb = N.lerp(cb, 0.22, flowT);
    }

    // 4. Lichte vulkanische as / hooggebergte-sneeuw op hoge stratovulkaantop (weggebrand rond lava-overloopgeulen!)
    let spillScorch = 0.0;
    if (r > 2.5 && r < 14.0 && ms.collapse < 0.3) {
      const rEnv = 1.0 - N.smoothstep(7.0, 14.0, r);
      for (let k = 0; k < LAVA_SPILL_ANGLES.length; k++) {
        const da = angleDiff(angle, LAVA_SPILL_ANGLES[k]);
        if (da < 0.28) {
          const s = (1.0 - N.smoothstep(0.06, 0.28, da)) * rEnv;
          if (s > spillScorch) spillScorch = s;
        }
      }
    }
    const highSummitMask =
      N.smoothstep(29.0, 39.0, y + (n1 - 0.5) * 3.0) *
      (1.0 - ms.eruptionIntensity * 0.85) *
      (1.0 - spillScorch * 0.92);
    if (highSummitMask > 0.01) {
      cr = N.lerp(cr, 0.84, highSummitMask * 0.72);
      cg = N.lerp(cg, 0.83, highSummitMask * 0.72);
      cb = N.lerp(cb, 0.81, highSummitMask * 0.72);
    }
    if (spillScorch > 0.05 && ms.collapse < 0.3) {
      cr = N.lerp(cr, 0.22, spillScorch * 0.72);
      cg = N.lerp(cg, 0.19, spillScorch * 0.72);
      cb = N.lerp(cb, 0.18, spillScorch * 0.72);
    }

    // 5. Zware asdeken tijdens & na de Plinische uitbarsting (Fase 4-5)
    const ashProximity = 1.0 - N.smoothstep(18, 66, r);
    const ashAmount = ms.ashBlanket * ashProximity * (1.0 - ms.regrowth * 0.62 * (1.0 - rockMask));
    if (ashAmount > 0.02) {
      const ashR = N.lerp(0.46, 0.56, n1);
      const ashG = N.lerp(0.44, 0.53, n1);
      const ashB = N.lerp(0.42, 0.50, n1);
      cr = N.lerp(cr, ashR, N.clamp(ashAmount * 0.78, 0, 0.82));
      cg = N.lerp(cg, ashG, N.clamp(ashAmount * 0.78, 0, 0.82));
      cb = N.lerp(cb, ashB, N.clamp(ashAmount * 0.78, 0, 0.82));
    }

    // 6. Steile blootgelegde calderawanden tonen afwisselende lava/as-banden!
    if (ms.collapse > 0.05 && r < calR + 1.8 && r > calR - 6.0) {
      const wallMask =
        ms.collapse *
        (1.0 - N.smoothstep(calR - 0.8, calR + 1.6, r)) *
        N.smoothstep(calR - 6.0, calR - 2.8, r);
      const band = Math.sin(y * 1.45 + n1 * 1.8) * 0.5 + 0.5;
      const strataR = N.lerp(0.32, 0.68, band);
      const strataG = N.lerp(0.28, 0.61, band);
      const strataB = N.lerp(0.25, 0.52, band);
      cr = N.lerp(cr, strataR, wallMask * 0.88);
      cg = N.lerp(cg, strataG, wallMask * 0.88);
      cb = N.lerp(cb, strataB, wallMask * 0.88);
    }

    // 7. Diepe calderabodem onder water donkerder blauwgrijs
    if (ms.lakeFill > 0.05 && r < calR - 2.0 && y < ms.waterY + 0.6) {
      const wetT = ms.lakeFill * N.smoothstep(ms.waterY + 0.6, ms.waterY - 2.2, y);
      cr = N.lerp(cr, 0.16, wetT * 0.7);
      cg = N.lerp(cg, 0.23, wetT * 0.7);
      cb = N.lerp(cb, 0.27, wetT * 0.7);
    }

    // 8. Verse donkere andesiet/scoria-kegel bij heropleving (Fase 7)
    if (ms.resurgentGrowth > 0.05 && r < 12.0 && y > ms.waterY - 0.5) {
      const resMask = ms.resurgentGrowth * (1.0 - N.smoothstep(6.5, 11.8, r));
      const scoriaR = N.lerp(0.24, 0.35, n2);
      const scoriaG = N.lerp(0.22, 0.31, n2);
      const scoriaB = N.lerp(0.21, 0.29, n2);
      cr = N.lerp(cr, scoriaR, resMask * 0.85);
      cg = N.lerp(cg, scoriaG, resMask * 0.85);
      cb = N.lerp(cb, scoriaB, resMask * 0.85);
    }

    // 9. Subtiele donkere verschroeide binnenwand in de topkrater (geen felle oranje vlek over de rand!)
    const hotCraterR = ms.resurgentGrowth > 0.4 ? 2.8 : 4.8 + ms.craterBlast * 3.2;
    const innerCraterMask = 1.0 - N.smoothstep(0.6, hotCraterR, r);
    if (innerCraterMask > 0.02) {
      // Binnenwand van de kraterkom is donkere vulkanische rots met alleen bij eruptie warme gloed
      const charT = innerCraterMask * 0.72;
      cr = N.lerp(cr, 0.21, charT);
      cg = N.lerp(cg, 0.19, charT);
      cb = N.lerp(cb, 0.19, charT);

      const eruptGlow = innerCraterMask * ms.eruptionIntensity * 0.65;
      if (eruptGlow > 0.02) {
        cr = N.lerp(cr, 0.88, eruptGlow);
        cg = N.lerp(cg, 0.30, eruptGlow);
        cb = N.lerp(cb, 0.10, eruptGlow);
      }
    }

    outColor.setRGB(cr, cg, cb).convertSRGBToLinear();
  };

  /**
   * Kleur voor een punt (r, y) op de interne geologische dwarsdoorsnede:
   * - Onder y = 0: gelaagde aardkorst + contactmetamorfe zone rond magmakamer
   * - Boven y = 0: schuin hellende, afwisselende lava- en aslagen (strata!)
   * - Bij Fase 5-7: zichtbare verschuiving langs steile ringbreuken!
   */
  VolcanoTerrain.prototype._computeCutawayColor = function (x, z, y, ms, outColor) {
    const r = Math.hypot(x, z);
    const angle = Math.atan2(z, x);
    const calR = this.getCalderaRadiusAtAngle(angle);
    const noise = N.fbm2D(r * 0.09 + 1.7, y * 0.11 - 2.3, 3);

    // 1. Ondergrondse aardkorst (y < 0.6)
    if (y < 0.6 + noise * 0.8) {
      let cr, cg, cb;
      if (y < -20.5 + noise * 1.6) {
        // Diepe graniet/onderkorst
        cr = 0.37; cg = 0.35; cb = 0.34;
      } else if (y < -11.5 + noise * 1.5) {
        // Middelste zandsteen/korstlaag
        cr = 0.54; cg = 0.48; cb = 0.39;
      } else if (y < -4.5 + noise * 1.2) {
        // Bovenste sedimentlaag
        cr = 0.63; cg = 0.56; cb = 0.45;
      } else {
        // Oude toplaag onder de vulkaan
        cr = 0.46; cg = 0.43; cb = 0.36;
      }

      // Subtiele interne gelaagdheid in de korst
      const fineBand = Math.sin(y * 1.15 + noise * 2.2) * 0.04;
      cr += fineBand;
      cg += fineBand * 0.9;
      cb += fineBand * 0.8;

      // Verhitte aureool rondom de magmakamer
      const chamberDist = Math.hypot(r / 17.5, (y + 17.5) / 8.5);
      if (chamberDist < 1.35) {
        const heatT = (1.0 - N.smoothstep(0.85, 1.35, chamberDist)) * (0.45 + ms.chamberFill * 0.45);
        cr = N.lerp(cr, 0.56, heatT * 0.55);
        cg = N.lerp(cg, 0.24, heatT * 0.55);
        cb = N.lerp(cb, 0.16, heatT * 0.55);
      }

      // Ringbreuk-lijnen in de bovenkorst tijdens/na caldera-instorting
      if (ms.collapse > 0.08 && y > -15) {
        const faultDist = Math.abs(r - (calR - 1.2 - (-y) * 0.14));
        if (faultDist < 1.35) {
          const ft = (1.0 - faultDist / 1.35) * ms.collapse;
          cr = N.lerp(cr, 0.50, ft * 0.8);
          cg = N.lerp(cg, 0.18, ft * 0.8);
          cb = N.lerp(cb, 0.12, ft * 0.8);
        }
      }

      outColor.setRGB(N.clamp(cr, 0, 1), N.clamp(cg, 0, 1), N.clamp(cb, 0, 1)).convertSRGBToLinear();
      return;
    }

    // 2. Bovengronds vulkaanlichaam: afwisselende LAVA- en ASLAGEN (strata)
    // Binnen de caldera zijn de lagen langs de ringbreuk naar beneden gezakt!
    const insideCaldera = 1.0 - N.smoothstep(calR - 2.4, calR + 0.4, r);
    const collapseDropShift = ms.collapse * insideCaldera * 16.5;

    // Nieuwe centrale kegel boven op de calderabodem in Fase 7
    if (ms.resurgentGrowth > 0.15 && r < 11.5 && y > 9.5) {
      const resStrata = Math.sin((y + r * 0.62) * 1.15 + noise * 0.7);
      const isLava = resStrata > 0.0;
      const cr = isLava ? 0.24 : 0.48;
      const cg = isLava ? 0.23 : 0.43;
      const cb = isLava ? 0.24 : 0.38;
      outColor.setRGB(cr, cg, cb).convertSRGBToLinear();
      return;
    }

    // Parasitaire kegel op x = 29, z = 0 krijgt eigen boogvormige laagjes
    let stratCoord = (y + collapseDropShift) + r * 0.54 + noise * 1.35;
    if (z < 1.0 && Math.abs(x - PARASITIC_X) < 11.5 && y > 3.5 && ms.parasiticGrowth > 0.15) {
      const rp = Math.abs(x - PARASITIC_X);
      const pBlend = 1.0 - N.smoothstep(6.0, 11.5, rp);
      const pStrat = y + rp * 0.58 + noise * 0.9;
      stratCoord = N.lerp(stratCoord, pStrat, pBlend * 0.8);
    }

    const wave = Math.sin(stratCoord * 0.78);
    let cr, cg, cb;
    if (wave > 0.10) {
      // Donkere, harde andesiet-lavalaag
      const v = N.smoothstep(0.10, 0.55, wave);
      cr = N.lerp(0.32, 0.22, v);
      cg = N.lerp(0.30, 0.21, v);
      cb = N.lerp(0.29, 0.22, v);
    } else if (wave > -0.38) {
      // Lichte vulkanische as / tufsteenlaag (duidelijk contrast in doorsnede!)
      const v = (wave + 0.38) / 0.48;
      cr = N.lerp(0.76, 0.68, v);
      cg = N.lerp(0.68, 0.61, v);
      cb = N.lerp(0.56, 0.50, v);
    } else {
      // Warm bruingrijze puimsteen / geoxideerde scorialaag
      cr = 0.54;
      cg = 0.43;
      cb = 0.34;
    }

    // Steile ringbreuk dwars door het vulkaanlichaam in Fase 5-6
    if (ms.collapse > 0.08) {
      const faultR = calR - 1.2;
      const faultDist = Math.abs(r - faultR);
      if (faultDist < 1.45) {
        const ft = (1.0 - faultDist / 1.45) * ms.collapse;
        cr = N.lerp(cr, 0.52, ft * 0.85);
        cg = N.lerp(cg, 0.18, ft * 0.85);
        cb = N.lerp(cb, 0.12, ft * 0.85);
      }
    }

    // Lichte verhitting direct langs de hoofdkraterpijp (r < 3.6)
    if (r < 4.2 && ms.collapse < 0.75) {
      const conduitHeat = (1.0 - r / 4.2) * (1.0 - ms.collapse) * 0.45;
      cr = N.lerp(cr, 0.78, conduitHeat);
      cg = N.lerp(cg, 0.30, conduitHeat);
      cb = N.lerp(cb, 0.14, conduitHeat);
    }

    outColor.setRGB(N.clamp(cr, 0, 1), N.clamp(cg, 0, 1), N.clamp(cb, 0, 1)).convertSRGBToLinear();
  };

  /**
   * 1. Bouwt de 4 kwadrant-terreinmeshes zodat SE exact aan/uit kan voor de doorsnede.
   */
  VolcanoTerrain.prototype._buildQuadrantSurfaces = function () {
    const surfaceMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.91,
      metalness: 0.03,
      bumpMap: this.textures.rockBump,
      bumpScale: 0.55
    });

    const defs = [
      { id: 'NW', x0: -HALF_SIZE, x1: 0, z0: -HALF_SIZE, z1: 0 },
      { id: 'NE', x0: 0, x1: HALF_SIZE, z0: -HALF_SIZE, z1: 0 },
      { id: 'SW', x0: -HALF_SIZE, x1: 0, z0: 0, z1: HALF_SIZE },
      { id: 'SE', x0: 0, x1: HALF_SIZE, z0: 0, z1: HALF_SIZE }
    ];

    this.quadrants = {};

    for (let q = 0; q < defs.length; q++) {
      const d = defs[q];
      const geo = new THREE.PlaneGeometry(HALF_SIZE, HALF_SIZE, QUAD_SEGS, QUAD_SEGS);
      geo.rotateX(-Math.PI / 2);

      // Verplaats naar kwadrantcentrum
      const cx = (d.x0 + d.x1) * 0.5;
      const cz = (d.z0 + d.z1) * 0.5;
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);

      for (let i = 0; i < pos.count; i++) {
        pos.setX(i, pos.getX(i) + cx);
        pos.setZ(i, pos.getZ(i) + cz);
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const mesh = new THREE.Mesh(geo, surfaceMat);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      this.group.add(mesh);

      this.quadrants[d.id] = { mesh: mesh, geo: geo, def: d };
    }
  };

  /**
   * 2. Bouwt de buitenranden van het geologische diorama-blok (gesplitst bij 0).
   */
  VolcanoTerrain.prototype._buildOuterSkirts = function () {
    const skirtMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.93,
      metalness: 0.02,
      bumpMap: this.textures.strataBump,
      bumpScale: 0.35,
      side: THREE.DoubleSide
    });

    const createSkirtStrip = (isXFixed, fixedVal, start, end) => {
      const cols = OUTER_SEGS;
      const rows = 10;
      const vCount = (cols + 1) * (rows + 1);
      const positions = new Float32Array(vCount * 3);
      const colors = new Float32Array(vCount * 3);
      const uvs = new Float32Array(vCount * 2);
      const indices = [];

      for (let r = 0; r <= rows; r++) {
        const vr = r / rows;
        for (let c = 0; c <= cols; c++) {
          const uc = c / cols;
          const idx = r * (cols + 1) + c;
          const coord = N.lerp(start, end, uc);
          const x = isXFixed ? fixedVal : coord;
          const z = isXFixed ? coord : fixedVal;
          positions[idx * 3] = x;
          positions[idx * 3 + 1] = N.lerp(BASE_Y, 0, vr);
          positions[idx * 3 + 2] = z;
          uvs[idx * 2] = uc;
          uvs[idx * 2 + 1] = vr;
        }
      }

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const a = r * (cols + 1) + c;
          const b = a + 1;
          const cIdx = (r + 1) * (cols + 1) + c;
          const d = cIdx + 1;
          indices.push(a, b, d, a, d, cIdx);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);

      const mesh = new THREE.Mesh(geo, skirtMat);
      mesh.receiveShadow = true;
      this.group.add(mesh);

      return {
        mesh: mesh,
        geo: geo,
        isXFixed: isXFixed,
        fixedVal: fixedVal,
        start: start,
        end: end,
        cols: cols,
        rows: rows
      };
    };

    // Permanente buitenwanden (NW, NE, SW randen)
    this.outerSkirtsAlways = [
      createSkirtStrip(false, -HALF_SIZE, -HALF_SIZE, HALF_SIZE), // Noord (z = -72)
      createSkirtStrip(true, -HALF_SIZE, -HALF_SIZE, HALF_SIZE),  // West  (x = -72)
      createSkirtStrip(true, HALF_SIZE, -HALF_SIZE, 0),           // Oost-noord (x = 72, z <= 0)
      createSkirtStrip(false, HALF_SIZE, -HALF_SIZE, 0)           // Zuid-west  (z = 72, x <= 0)
    ];

    // SE-buitenwanden (alleen zichtbaar wanneer Doorsnede UIT staat)
    this.outerSkirtsSE = [
      createSkirtStrip(true, HALF_SIZE, 0, HALF_SIZE),            // Oost-zuid (x = 72, z >= 0)
      createSkirtStrip(false, HALF_SIZE, 0, HALF_SIZE)            // Zuid-oost (z = 72, x >= 0)
    ];
  };

  /**
   * 3. Bouwt de twee interne doorsnedewanden op x = 0 (z: 0..72) en z = 0 (x: 0..72).
   */
  VolcanoTerrain.prototype._buildCutawayWalls = function () {
    const cutMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.04,
      bumpMap: this.textures.strataBump,
      bumpScale: 0.45,
      side: THREE.DoubleSide
    });

    const createWall = (axis) => {
      const cols = CUT_COLS;
      const rows = CUT_ROWS;
      const vCount = (cols + 1) * (rows + 1);
      const positions = new Float32Array(vCount * 3);
      const colors = new Float32Array(vCount * 3);
      const uvs = new Float32Array(vCount * 2);
      const indices = [];

      for (let r = 0; r <= rows; r++) {
        const vr = r / rows;
        for (let c = 0; c <= cols; c++) {
          const uc = c / cols;
          const idx = r * (cols + 1) + c;
          const dist = uc * HALF_SIZE;
          positions[idx * 3] = axis === 'z0' ? dist : 0;
          positions[idx * 3 + 1] = N.lerp(BASE_Y, 10, vr);
          positions[idx * 3 + 2] = axis === 'x0' ? dist : 0;
          uvs[idx * 2] = uc;
          uvs[idx * 2 + 1] = vr;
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

      const mesh = new THREE.Mesh(geo, cutMat);
      mesh.receiveShadow = true;
      this.group.add(mesh);

      return { mesh: mesh, geo: geo, axis: axis, cols: cols, rows: rows };
    };

    this.cutawayGroup = new THREE.Group();
    this.group.add(this.cutawayGroup);

    this.cutWallZ0 = createWall('z0'); // langs +X (z = 0, kijkt naar +Z)
    this.cutWallX0 = createWall('x0'); // langs +Z (x = 0, kijkt naar +X)
    this.cutawayGroup.add(this.cutWallZ0.mesh);
    this.cutawayGroup.add(this.cutWallX0.mesh);
  };

  /**
   * 4. Onderplaat van het diorama-blok.
   */
  VolcanoTerrain.prototype._buildBasePlate = function () {
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x3b3835,
      roughness: 0.96,
      metalness: 0.02
    });
    const makeQuarterBase = (cx, cz) => {
      const geo = new THREE.PlaneGeometry(HALF_SIZE, HALF_SIZE);
      geo.rotateX(Math.PI / 2);
      const mesh = new THREE.Mesh(geo, baseMat);
      mesh.position.set(cx, BASE_Y, cz);
      this.group.add(mesh);
      return mesh;
    };
    makeQuarterBase(-HALF_SIZE * 0.5, -HALF_SIZE * 0.5);
    makeQuarterBase(HALF_SIZE * 0.5, -HALF_SIZE * 0.5);
    makeQuarterBase(-HALF_SIZE * 0.5, HALF_SIZE * 0.5);
    this.seBasePlate = makeQuarterBase(HALF_SIZE * 0.5, HALF_SIZE * 0.5);
  };

  /**
   * 5. Diep, naadloos Calderameer (Fase 6-7) met echte optische waterdieptekleur
   *    (ondiep turkoois langs de oever/kegel -> diep Crater Lake kobaltblauw in het midden)
   *    en gelaagde halfdoorzichtige waterdoorsnede-wanden.
   */
  VolcanoTerrain.prototype._buildCalderaLake = function () {
    this.lakeGroup = new THREE.Group();
    this.group.add(this.lakeGroup);

    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x1e6082,
      emissive: 0x092434,
      emissiveIntensity: 0.30,
      vertexColors: true,
      roughness: 0.36,
      metalness: 0.08,
      transparent: true,
      opacity: 0.89,
      bumpMap: this.textures.waterBump,
      bumpScale: 0.06,
      side: THREE.DoubleSide
    });

    const lakeR = CALDERA_BASE_R + 1.1;

    const buildPolarWater = (startAng, endAng, angSegs) => {
      const radSegs = 20;
      const vCount = (radSegs + 1) * (angSegs + 1);
      const positions = new Float32Array(vCount * 3);
      const colors = new Float32Array(vCount * 3);
      const uvs = new Float32Array(vCount * 2);
      const indices = [];

      for (let ri = 0; ri <= radSegs; ri++) {
        const r = (ri / radSegs) * lakeR;
        for (let ai = 0; ai <= angSegs; ai++) {
          const ang = N.lerp(startAng, endAng, ai / angSegs);
          const x = Math.cos(ang) * r;
          const z = Math.sin(ang) * r;
          const idx = ri * (angSegs + 1) + ai;
          positions[idx * 3] = x;
          positions[idx * 3 + 1] = 0;
          positions[idx * 3 + 2] = z;
          // Planaire UV's over het hele meer -> geen polaire uitrekking!
          uvs[idx * 2] = (x + lakeR) / (lakeR * 2);
          uvs[idx * 2 + 1] = (z + lakeR) / (lakeR * 2);
        }
      }

      for (let ri = 0; ri < radSegs; ri++) {
        for (let ai = 0; ai < angSegs; ai++) {
          const a = ri * (angSegs + 1) + ai;
          const b = a + 1;
          const c = (ri + 1) * (angSegs + 1) + ai;
          const d = c + 1;
          // +Z x +X = +Y (omhoog gericht)
          indices.push(a, b, d, a, d, c);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();

      const mesh = new THREE.Mesh(geo, waterMat);
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.lakeGroup.add(mesh);
      return { mesh: mesh, geo: geo, radSegs: radSegs, angSegs: angSegs };
    };

    // In XZ-vlak (x=r*cos, z=r*sin): [PI/2 .. 2*PI] = SW, NW, NE; [0 .. PI/2] = SE
    this.lakeMain = buildPolarWater(Math.PI * 0.5, Math.PI * 2.0, 54);
    this.lakeSE = buildPolarWater(0.0, Math.PI * 0.5, 18);
    this.lakeMainMesh = this.lakeMain.mesh;
    this.lakeSEMesh = this.lakeSE.mesh;

    // Verticale waterdoorsnede-wandjes met diepte-kleurverloop (helder boven -> diep donkerblauw onderin)
    const waterCutMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.22,
      metalness: 0.12,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide
    });

    const createWaterCut = (axis) => {
      const cols = 36;
      const rows = 4;
      const vCount = (cols + 1) * (rows + 1);
      const positions = new Float32Array(vCount * 3);
      const colors = new Float32Array(vCount * 3);
      const indices = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const a = r * (cols + 1) + c;
          const b = a + 1;
          const cIdx = (r + 1) * (cols + 1) + c;
          const d = cIdx + 1;
          indices.push(a, b, d, a, d, cIdx);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.setIndex(indices);

      const mesh = new THREE.Mesh(geo, waterCutMat);
      mesh.frustumCulled = false;
      mesh.userData = { axis: axis, cols: cols, rows: rows, maxR: lakeR };
      this.lakeGroup.add(mesh);
      return mesh;
    };

    this.lakeCutZ0 = createWaterCut('z0');
    this.lakeCutX0 = createWaterCut('x0');
    this.lakeGroup.visible = false;
  };

  /**
   * 5b. Eigen hoog-resolutie 3D-mesh voor de Nieuwe Vulkaankegel in het calderameer (Fase 7):
   *     Veel fijner en realistischer dan het grove hoofdrooster, met donkere natte oever,
   *     fijne erosiegeultjes, nette kraterkom en eigen gelaagde doorsnedewanden.
   */
  VolcanoTerrain.prototype._buildResurgentCone = function () {
    this.resurgentGroup = new THREE.Group();
    this.group.add(this.resurgentGroup);

    const surfMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.90,
      metalness: 0.03,
      bumpMap: this.textures.rockBump,
      bumpScale: 0.55
    });

    const cutMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.89,
      metalness: 0.03,
      bumpMap: this.textures.strataBump,
      bumpScale: 0.42,
      side: THREE.DoubleSide
    });

    const buildConeSector = (startAng, endAng, angSegs) => {
      const radSegs = 28;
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
          indices.push(a, b, d, a, d, c);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);

      const mesh = new THREE.Mesh(geo, surfMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.resurgentGroup.add(mesh);

      return { mesh: mesh, geo: geo, radSegs: radSegs, angSegs: angSegs, startAng: startAng, endAng: endAng };
    };

    this.resConeMain = buildConeSector(Math.PI * 0.5, Math.PI * 2.0, 48);
    this.resConeSE = buildConeSector(0.0, Math.PI * 0.5, 16);

    const buildConeCut = (axis) => {
      const cols = 24;
      const rows = 14;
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

      const mesh = new THREE.Mesh(geo, cutMat);
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.resurgentGroup.add(mesh);
      return { mesh: mesh, geo: geo, axis: axis, cols: cols, rows: rows };
    };

    this.resCutZ0 = buildConeCut('z0');
    this.resCutX0 = buildConeCut('x0');
    this.resurgentGroup.visible = false;
  };

  /**
   * 6. Instanced naaldbomen / bergbos op de lagere vulkaanflanken.
   */
  VolcanoTerrain.prototype._buildVegetation = function () {
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.3, 5);
    trunkGeo.translate(0, 0.65, 0);
    const crownGeo = new THREE.ConeGeometry(1.15, 3.1, 6);
    crownGeo.translate(0, 2.4, 0);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x564334, roughness: 0.95 });
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x2d4e3d, roughness: 0.88 });

    const candidates = [];
    for (let i = 0; i < 420; i++) {
      const a = N.hash2(i * 1.31, 4.7) * Math.PI * 2;
      const r = 34.0 + N.hash2(i * 2.17, 9.3) * 35.0;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.abs(x) > HALF_SIZE - 3.5 || Math.abs(z) > HALF_SIZE - 3.5) continue;
      // Vermijd de parasitaire kegel
      if (Math.hypot(x - PARASITIC_X, z - PARASITIC_Z) < 12.0) continue;
      // Vermijd de doorsnedelijn zelf zodat bomen niet zweven aan de rand
      if (x > -1.2 && z > -1.2 && (x < 1.8 || z < 1.8)) continue;

      candidates.push({
        x: x,
        z: z,
        isSE: x > 0 && z > 0,
        scale: 0.72 + N.hash2(i * 3.7, 1.9) * 0.68,
        rotY: N.hash2(i * 5.1, 2.3) * Math.PI * 2,
        r: r
      });
    }

    this.treeData = candidates;
    const count = candidates.length;

    this.trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    this.crownInst = new THREE.InstancedMesh(crownGeo, crownMat, count);
    this.crownInst.castShadow = true;
    this.crownInst.receiveShadow = true;

    this.group.add(this.trunkInst);
    this.group.add(this.crownInst);
    this._dummy = new THREE.Object3D();
    this._crownMat = crownMat;
  };

  /**
   * Schakelt de 90-graden geologische dwarsdoorsnede aan of uit.
   */
  VolcanoTerrain.prototype.setCutaway = function (enabled) {
    this.cutawayEnabled = !!enabled;

    this.quadrants.SE.mesh.visible = !this.cutawayEnabled;
    this.seBasePlate.visible = !this.cutawayEnabled;

    for (let i = 0; i < this.outerSkirtsSE.length; i++) {
      this.outerSkirtsSE[i].mesh.visible = !this.cutawayEnabled;
    }

    this.cutawayGroup.visible = this.cutawayEnabled;
    this.lakeSEMesh.visible = !this.cutawayEnabled;
    this.lakeCutZ0.visible = this.cutawayEnabled;
    this.lakeCutX0.visible = this.cutawayEnabled;
    this.resConeSE.mesh.visible = !this.cutawayEnabled;
    this.resCutZ0.mesh.visible = this.cutawayEnabled;
    this.resCutX0.mesh.visible = this.cutawayEnabled;

    if (this.lastProgress >= 0) {
      this._updateTrees(this.getMorphState(this.lastProgress));
    }
  };

  /**
   * Werkt alle 3D-geometrie en doorsnedelagen bij voor progress in [0..6].
   */
  VolcanoTerrain.prototype.update = function (progress) {
    const p = N.clamp(progress, 0, 6);
    if (Math.abs(p - this.lastProgress) < 0.0008) return;
    this.lastProgress = p;

    const ms = this.getMorphState(p);
    const col = this._tmpColor;

    // 1. Update de 4 oppervlakte-kwadranten (zonder de losse hoog-resolutie nieuwe kegel zodat die strak blijft!)
    const quadKeys = ['NW', 'NE', 'SW', 'SE'];
    const msBase = ms.resurgentGrowth > 0.001
      ? Object.assign({}, ms, { resurgentGrowth: 0.0 })
      : ms;

    for (let q = 0; q < quadKeys.length; q++) {
      const qObj = this.quadrants[quadKeys[q]];
      const pos = qObj.geo.attributes.position;
      const colorAttr = qObj.geo.attributes.color;

      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const y = this.getElevationAtState(x, z, msBase);
        pos.setY(i, y);

        this._computeSurfaceColor(x, z, y, msBase, col);
        colorAttr.setXYZ(i, col.r, col.g, col.b);
      }

      pos.needsUpdate = true;
      colorAttr.needsUpdate = true;
      qObj.geo.computeVertexNormals();
    }

    // 2. Update buitenwanden van het blok
    const allSkirts = this.outerSkirtsAlways.concat(this.outerSkirtsSE);
    for (let s = 0; s < allSkirts.length; s++) {
      const sk = allSkirts[s];
      const pos = sk.geo.attributes.position;
      const colorAttr = sk.geo.attributes.color;

      for (let c = 0; c <= sk.cols; c++) {
        const uc = c / sk.cols;
        const coord = N.lerp(sk.start, sk.end, uc);
        const x = sk.isXFixed ? sk.fixedVal : coord;
        const z = sk.isXFixed ? coord : sk.fixedVal;
        const topY = this.getElevationAtState(x, z, ms);

        for (let r = 0; r <= sk.rows; r++) {
          const vr = r / sk.rows;
          const y = N.lerp(BASE_Y, topY, vr);
          const idx = r * (sk.cols + 1) + c;
          pos.setY(idx, y);

          this._computeCutawayColor(x, z, y, ms, col);
          // Buitenwand iets rustiger / donkerder voor museumblok-contrast
          colorAttr.setXYZ(idx, col.r * 0.86, col.g * 0.86, col.b * 0.86);
        }
      }

      pos.needsUpdate = true;
      colorAttr.needsUpdate = true;
      sk.geo.computeVertexNormals();
    }

    // 3. Update de twee interne doorsnedewanden (zonder grove resurgent-bobbel; die heeft eigen fijne wand)
    this._updateCutWall(this.cutWallZ0, msBase);
    this._updateCutWall(this.cutWallX0, msBase);

    // 4. Update het hoog-resolutie calderameer met dieptekleuren
    this._updateCalderaLake(ms);

    // 4b. Update de eigen hoog-resolutie nieuwe vulkaankegel (Fase 7)
    this._updateResurgentCone(ms);

    // 5. Update vegetatie op de flanken
    this._updateTrees(ms);
  };

  VolcanoTerrain.prototype._updateCutWall = function (wall, ms) {
    const pos = wall.geo.attributes.position;
    const colorAttr = wall.geo.attributes.color;
    const col = this._tmpColor;

    for (let c = 0; c <= wall.cols; c++) {
      const uc = c / wall.cols;
      const dist = uc * HALF_SIZE;
      const x = wall.axis === 'z0' ? dist : 0.0;
      const z = wall.axis === 'x0' ? dist : 0.0;
      const topY = this.getElevationAtState(x, z, ms);

      for (let r = 0; r <= wall.rows; r++) {
        const vr = r / wall.rows;
        const y = N.lerp(BASE_Y, topY, vr);
        const idx = r * (wall.cols + 1) + c;
        pos.setY(idx, y);

        this._computeCutawayColor(x, z, y, ms, col);
        // Subtiel licht-schaduwverschil tussen de twee loodrechte snijvlakken voor 3D-leesbaarheid
        const shade = wall.axis === 'x0' ? 0.93 : 1.0;
        colorAttr.setXYZ(idx, col.r * shade, col.g * shade, col.b * shade);
      }
    }

    pos.needsUpdate = true;
    colorAttr.needsUpdate = true;
    wall.geo.computeVertexNormals();
  };

  VolcanoTerrain.prototype._updateCalderaLake = function (ms) {
    if (ms.lakeFill < 0.02) {
      this.lakeGroup.visible = false;
      return;
    }

    this.lakeGroup.visible = true;
    this.lakeMainMesh.position.y = ms.waterY;
    this.lakeSEMesh.position.y = ms.waterY;
    this.lakeMainMesh.material.opacity = N.lerp(0.25, 0.92, N.smoothstep(0.02, 0.35, ms.lakeFill));

    const col = this._tmpColor;

    // Oude, rustige helderblauwe meer-kleur met heel subtiel lichter ondiep oeverrandje
    const colorWaterSector = (sec) => {
      const pos = sec.geo.attributes.position;
      const colorAttr = sec.geo.attributes.color;

      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const bedY = this.getElevationAtState(x, z, ms);
        const depth = Math.max(0, ms.waterY - bedY);

        // Zachte tintvariatie (1.0 = exact de originele #1E6082 waterkleur, ondiep iets helderder)
        const deepT = N.smoothstep(0.0, 4.5, depth);
        const cr = N.lerp(1.18, 0.92, deepT);
        const cg = N.lerp(1.18, 0.94, deepT);
        const cb = N.lerp(1.12, 0.98, deepT);

        colorAttr.setXYZ(i, cr, cg, cb);
      }
      colorAttr.needsUpdate = true;
    };

    colorWaterSector(this.lakeMain);
    colorWaterSector(this.lakeSE);

    // Update verticale water-doorsnedewandjes in dezelfde rustige meer-kleur
    const updateCut = (mesh) => {
      const ud = mesh.userData;
      const pos = mesh.geometry.attributes.position;
      const colorAttr = mesh.geometry.attributes.color;

      for (let c = 0; c <= ud.cols; c++) {
        const dist = (c / ud.cols) * ud.maxR;
        const x = ud.axis === 'z0' ? dist : 0.03;
        const z = ud.axis === 'x0' ? dist : 0.03;
        const floorY = this.getElevationAtState(x, z, ms);
        const isWet = floorY < ms.waterY - 0.02;
        const topY = isWet ? ms.waterY : ms.waterY - 0.15;
        const botY = isWet ? floorY : ms.waterY - 0.15;

        for (let r = 0; r <= ud.rows; r++) {
          const vr = r / ud.rows;
          const y = N.lerp(topY, botY, vr);
          const idx = r * (ud.cols + 1) + c;
          pos.setXYZ(idx, x, y, z);

          const cr = N.lerp(0.14, 0.08, vr);
          const cg = N.lerp(0.42, 0.25, vr);
          const cb = N.lerp(0.56, 0.38, vr);
          col.setRGB(cr, cg, cb).convertSRGBToLinear();
          colorAttr.setXYZ(idx, col.r, col.g, col.b);
        }
      }
      pos.needsUpdate = true;
      colorAttr.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingSphere();
    };

    updateCut(this.lakeCutZ0);
    updateCut(this.lakeCutX0);
  };

  /**
   * Werkt de hoog-resolutie Nieuwe Vulkaankegel (Fase 7) en zijn doorsnedewanden bij.
   */
  VolcanoTerrain.prototype._updateResurgentCone = function (ms) {
    if (ms.resurgentGrowth < 0.02) {
      this.resurgentGroup.visible = false;
      return;
    }

    this.resurgentGroup.visible = true;
    const col = this._tmpColor;
    const maxR = 12.2;

    const updateConeSector = (sec) => {
      const pos = sec.geo.attributes.position;
      const colorAttr = sec.geo.attributes.color;
      const uvs = sec.geo.attributes.uv;

      for (let ri = 0; ri <= sec.radSegs; ri++) {
        const r = (ri / sec.radSegs) * maxR;
        for (let ai = 0; ai <= sec.angSegs; ai++) {
          const ang = N.lerp(sec.startAng, sec.endAng, ai / sec.angSegs);
          const x = Math.cos(ang) * r;
          const z = Math.sin(ang) * r;
          const y = this.getResurgentConeHeightAt(x, z, ms);
          const idx = ri * (sec.angSegs + 1) + ai;

          pos.setXYZ(idx, x, y, z);
          uvs.setXY(idx, (x + maxR) / (maxR * 2), (z + maxR) / (maxR * 2));

          // Rijke vulkanische kegelkleuren:
          // Natte donkere lavakust bij waterlijn -> donkergrijze basalt/scoria-helling met fijne asstrepen -> donkere krater
          const n = N.ridged2D(x * 0.24 + 3.1, z * 0.24 - 1.7, 3);
          const gullyStreak = Math.sin(ang * 13.0 + N.noise2D(x * 0.14, z * 0.14) * 1.4) * 0.5 + 0.5;
          const wetShore = N.smoothstep(ms.waterY + 1.3, ms.waterY - 0.5, y);
          const upperAsh = N.smoothstep(ms.waterY + 4.5, ms.waterY + 9.0, y);

          let cr = N.lerp(0.24, 0.36, n * 0.65 + gullyStreak * 0.35);
          let cg = N.lerp(0.22, 0.33, n * 0.65 + gullyStreak * 0.35);
          let cb = N.lerp(0.22, 0.31, n * 0.65 + gullyStreak * 0.35);

          // Subtiele lichte vulkanische as/puimsteen-accenten hoog op de kegel
          cr = N.lerp(cr, 0.44, upperAsh * 0.35 * gullyStreak);
          cg = N.lerp(cg, 0.40, upperAsh * 0.35 * gullyStreak);
          cb = N.lerp(cb, 0.36, upperAsh * 0.35 * gullyStreak);

          // Natte donkere vulkanische kustlijn rondom het eiland
          cr = N.lerp(cr, 0.14, wetShore * 0.68);
          cg = N.lerp(cg, 0.15, wetShore * 0.68);
          cb = N.lerp(cb, 0.16, wetShore * 0.68);

          // Kraterbinnenwand iets donkerder vulkanisch gesteente
          if (r < 2.6) {
            const cMask = 1.0 - N.smoothstep(0.8, 2.6, r);
            cr = N.lerp(cr, 0.19, cMask * 0.65);
            cg = N.lerp(cg, 0.17, cMask * 0.65);
            cb = N.lerp(cb, 0.17, cMask * 0.65);
          }

          col.setRGB(cr, cg, cb).convertSRGBToLinear();
          colorAttr.setXYZ(idx, col.r, col.g, col.b);
        }
      }

      pos.needsUpdate = true;
      colorAttr.needsUpdate = true;
      uvs.needsUpdate = true;
      sec.geo.computeVertexNormals();
      sec.geo.computeBoundingSphere();
    };

    updateConeSector(this.resConeMain);
    updateConeSector(this.resConeSE);

    // Eigen gelaagde doorsnedewandjes voor de nieuwe vulkaankegel
    const updateConeCut = (wall) => {
      const pos = wall.geo.attributes.position;
      const colorAttr = wall.geo.attributes.color;

      for (let c = 0; c <= wall.cols; c++) {
        const dist = (c / wall.cols) * maxR;
        const x = wall.axis === 'z0' ? dist : 0.0;
        const z = wall.axis === 'x0' ? dist : 0.0;
        const topY = this.getResurgentConeHeightAt(x, z, ms);
        const botY = Math.min(topY, this._getCalderaFloorOnlyAt(x, z, ms) - 0.6);

        for (let r = 0; r <= wall.rows; r++) {
          const vr = r / wall.rows;
          const y = N.lerp(botY, topY, vr);
          const idx = r * (wall.cols + 1) + c;
          pos.setXYZ(idx, x, y, z);

          const wave = Math.sin((y + dist * 0.62) * 1.15);
          const isLava = wave > 0.05;
          const shade = wall.axis === 'x0' ? 0.93 : 1.0;
          const cr = (isLava ? 0.23 : 0.56) * shade;
          const cg = (isLava ? 0.22 : 0.50) * shade;
          const cb = (isLava ? 0.23 : 0.43) * shade;

          col.setRGB(cr, cg, cb).convertSRGBToLinear();
          colorAttr.setXYZ(idx, col.r, col.g, col.b);
        }
      }
      pos.needsUpdate = true;
      colorAttr.needsUpdate = true;
      wall.geo.computeVertexNormals();
      wall.geo.computeBoundingSphere();
    };

    updateConeCut(this.resCutZ0);
    updateConeCut(this.resCutX0);
  };

  VolcanoTerrain.prototype._updateTrees = function (ms) {
    const dummy = this._dummy;
    const ashDarken = ms.ashBlanket * (1.0 - ms.regrowth * 0.72);
    this._crownMat.color.setRGB(
      N.lerp(0.15, 0.30, ashDarken * 0.65),
      N.lerp(0.29, 0.30, ashDarken * 0.65),
      N.lerp(0.20, 0.27, ashDarken * 0.65)
    ).convertSRGBToLinear();

    for (let i = 0; i < this.treeData.length; i++) {
      const t = this.treeData[i];
      if (this.cutawayEnabled && t.isSE) {
        dummy.position.set(0, -100, 0);
        dummy.scale.set(0.001, 0.001, 0.001);
      } else {
        const y = this.getElevationAtState(t.x, t.z, ms);
        // Bomen dichter bij de vulkaan krimpen tijdelijk door as/hitte tijdens fase 4-5
        const blastHit =
          ms.eruptionIntensity > 0.05 || (ms.p > 2.8 && ms.p < 5.3)
            ? (1.0 - N.smoothstep(34, 52, t.r)) * (1.0 - ms.regrowth) * 0.55
            : 0.0;
        const s = t.scale * Math.max(0.25, 1.0 - blastHit);
        dummy.position.set(t.x, y - 0.15, t.z);
        dummy.rotation.set(0, t.rotY, 0);
        dummy.scale.set(s, s, s);
      }
      dummy.updateMatrix();
      this.trunkInst.setMatrixAt(i, dummy.matrix);
      this.crownInst.setMatrixAt(i, dummy.matrix);
    }

    this.trunkInst.instanceMatrix.needsUpdate = true;
    this.crownInst.instanceMatrix.needsUpdate = true;
  };

  /**
   * Zachte waterrimpeling in de animatielus.
   */
  VolcanoTerrain.prototype.animate = function (dt) {
    if (this.lakeGroup.visible && this.textures.waterBump) {
      this.textures.waterBump.offset.x += dt * 0.018;
      this.textures.waterBump.offset.y += dt * 0.012;
    }
  };

  global.VolcanoTerrain = VolcanoTerrain;
  global.VOLCANO_CONSTS = {
    HALF_SIZE: HALF_SIZE,
    BASE_Y: BASE_Y,
    CALDERA_BASE_R: CALDERA_BASE_R,
    PARASITIC_X: PARASITIC_X,
    PARASITIC_Z: PARASITIC_Z,
    LAKE_MAX_Y: LAKE_MAX_Y
  };
})(window);
