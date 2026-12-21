/* ==========================================================================
   js/terrain.js — Morphend 3D-diorama van de volledige Hawaï-eilandenketen:
   Kauaʻi (5,1 mln jr) -> Oʻahu (3,0 mln jr) -> Maui (1,3 mln jr) ->
   Big Island [Mauna Loa & Kīlauea, actief boven vaste hotspot] ->
   Kamaʻehuakanaloa / Lōʻihi (onderzees in ZO).
   Met panoramische geologische lengtedoorsnede langs z = 0, dunne basaltlagen,
   oceanische korst, aardmantel, Pacifische Oceaan en tropische kustvegetatie.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.ShieldNoise;

  const HALF_X = 94;
  const HALF_Z = 56;
  const BASE_Y = -30;
  const SEA_Y = 0.0;
  const SEAFLOOR_Y = -11.2;
  const CRUST_BOTTOM_Y = -18.2;

  const SEG_X = 112;
  const SEG_Z = 42;
  const CUT_COLS = 136;
  const CUT_ROWS = 36;
  const OUTER_SEGS = 44;

  // Vaste X-positie van de stilstaande mantelpluim (hotspot) onder Big Island
  const HOTSPOT_X = 22.0;
  const CALDERA_R = 5.6;

  // Basisposities van de eilanden langs de NW (-X) -> ZO (+X) keten
  const ISLAND_BASES = {
    kauai:  { x: -72.0, z: -2.0 },
    oahu:   { x: -44.0, z: -1.2 },
    maui:   { x: -15.0, z: -1.0 },
    big:    { x: HOTSPOT_X, z: 0.0 },
    loihi:  { x: 68.0,  z: 0.0 }
  };

  // Oostelijke riftzone van Kīlauea (op de intacte achter-/noordhelft z <= 0!)
  const FISSURE_START = { x: 33.5, z: -2.2 };
  const FISSURE_END   = { x: 45.5, z: -7.2 };
  // Kustpunt waar de zwarte lavadelta van Big Island de Pacifische Oceaan in groeit
  const DELTA_CENTER  = { x: 54.0, z: -12.5 };

  function ShieldTerrain(scene, textures) {
    this.scene = scene;
    this.textures = textures;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.cutawayEnabled = true;
    this.lastProgress = -1;
    this._tmpColor = new THREE.Color();

    // 1. Twee exact aansluitende oppervlakte-helften (BACK: z <= 0 altijd, FRONT: z >= 0 toggle)
    this._buildHalfSurfaces();

    // 2. Buitenwanden van het rechthoekige museum-diorama
    this._buildOuterSkirts();

    // 3. Panoramische interne lengtedoorsnede langs z = 0 (x: -94..+94)
    this._buildCutawayWall();

    // 4. Solide donkere grondplaat onder het blok
    this._buildBasePlate();

    // 5. Pacifische Oceaan (oppervlak + transparante waterdoorsnede-wanden)
    this._buildOcean();

    // 6. Tropische Hawaïaanse vegetatie op oudere eilanden & windzijde Big Island
    this._buildVegetation();

    this.setCutaway(true);
    this.update(3.0);
  }

  /**
   * Centrale morfologische status voor progress p in [0..5] (6 fasen).
   */
  ShieldTerrain.prototype.getMorphState = function (progress) {
    const p = N.clamp(progress, 0, 5);

    // Subtiele plaatbeweging naar NW (-X) voor oudere eilanden door de tijd heen
    const plateDrift = N.lerp(4.0, -2.5, p / 5.0);

    // Fase 1 -> 2: Big Island groeit uit van jong onderzees eiland tot kolossaal basaltschild
    const shieldGrowth = N.lerp(0.36, 1.0, N.smoothstep(0.0, 1.05, p));
    const lateShieldBuild = N.smoothstep(3.8, 5.0, p);

    // Kamaʻehuakanaloa (Lōʻihi) groeit gestaag op de zeebodem ten ZO van Big Island
    const loihiGrowth = N.lerp(0.55, 1.0, N.smoothstep(0.0, 5.0, p));

    // Fase 3: Inflatie & East Rift Zone magmagang (dike)
    const inflation =
      N.smoothstep(1.35, 2.05, p) * (1.0 - N.smoothstep(3.45, 4.45, p));
    const riftIntrusion = N.smoothstep(1.45, 2.35, p);

    // Fase 4: Effusieve uitbarsting — lavafonteinen & spleeteruptie (Kīlauea)
    const fountainIntensity =
      N.smoothstep(2.42, 2.95, p) * (1.0 - N.smoothstep(3.65, 4.45, p));
    const fissureGlow =
      N.smoothstep(2.45, 2.95, p) * (1.0 - N.smoothstep(4.25, 4.92, p));

    // Fase 4 -> 5: Basalt-lavarivieren, lavatunnel & lavadelta-kustaanwas
    const flowAdvance = N.smoothstep(2.62, 4.10, p);
    const lavaHeat =
      N.smoothstep(2.55, 3.05, p) * (1.0 - 0.88 * N.smoothstep(4.25, 5.0, p));
    const tubeActive =
      N.smoothstep(3.20, 3.92, p) * (1.0 - 0.84 * N.smoothstep(4.35, 5.0, p));
    const deltaGrowth = N.smoothstep(3.35, 4.25, p);
    const lazeSteam =
      N.smoothstep(3.45, 3.95, p) * (1.0 - N.smoothstep(4.32, 4.95, p));

    // Fase 6: Afkoeling & nieuwe basaltlaag op Big Island
    const cooling = N.smoothstep(4.20, 5.0, p);
    const submarineSteam = 1.0 - N.smoothstep(0.18, 0.85, p);

    let chamberFill = N.lerp(0.62, 0.78, N.smoothstep(0.0, 1.0, p));
    chamberFill += 0.22 * inflation;
    chamberFill -= 0.22 * N.smoothstep(3.2, 4.7, p);
    chamberFill = N.clamp(chamberFill, 0.46, 1.0);

    const lakeLevel = N.clamp(
      0.38 + shieldGrowth * 0.22 + inflation * 0.32 + fountainIntensity * 0.14 - cooling * 0.34,
      0.16,
      1.0
    );

    // Actuele eiland-X-posities (oudere eilanden schuiven mee naar NW)
    const kauaiX = ISLAND_BASES.kauai.x + plateDrift;
    const oahuX  = ISLAND_BASES.oahu.x + plateDrift;
    const mauiX  = ISLAND_BASES.maui.x + plateDrift * 0.85;
    const bigX   = ISLAND_BASES.big.x;
    const loihiX = ISLAND_BASES.loihi.x;

    return {
      p: p,
      plateDrift: plateDrift,
      kauaiX: kauaiX,
      oahuX: oahuX,
      mauiX: mauiX,
      bigX: bigX,
      loihiX: loihiX,
      shieldGrowth: shieldGrowth,
      lateShieldBuild: lateShieldBuild,
      loihiGrowth: loihiGrowth,
      inflation: inflation,
      riftIntrusion: riftIntrusion,
      fountainIntensity: fountainIntensity,
      fissureGlow: fissureGlow,
      flowAdvance: flowAdvance,
      lavaHeat: lavaHeat,
      tubeActive: tubeActive,
      deltaGrowth: deltaGrowth,
      lazeSteam: lazeSteam,
      cooling: cooling,
      submarineSteam: submarineSteam,
      chamberFill: chamberFill,
      lakeLevel: lakeLevel
    };
  };

  /**
   * Oceaanbodem met lichte thermische daling richting NW (oudere, koelere korst zakt iets dieper weg).
   */
  ShieldTerrain.prototype.getSeafloorHeight = function (x, z) {
    const undul = N.fbm2D(x * 0.024 + 2.1, z * 0.024 - 1.7, 3) * 0.85;
    // Oudere Pacifische korst in het NW (-X) ligt iets dieper dan de thermisch opgebolde hotspot-zwelling (Hawaiian Swell) bij +22
    const swell = Math.exp(-Math.pow((x - HOTSPOT_X) / 48.0, 2)) * 1.15;
    const nwSubsidence = -N.smoothstep(0, -85, x) * 1.45;
    return SEAFLOOR_Y + undul + swell + nwSubsidence;
  };

  ShieldTerrain.prototype.getFissureDistance = function (x, z) {
    const vx = FISSURE_END.x - FISSURE_START.x;
    const vz = FISSURE_END.z - FISSURE_START.z;
    const lenSq = vx * vx + vz * vz;
    const t = N.clamp(((x - FISSURE_START.x) * vx + (z - FISSURE_START.z) * vz) / lenSq, 0, 1);
    const px = FISSURE_START.x + vx * t;
    const pz = FISSURE_START.z + vz * t;
    return { dist: Math.hypot(x - px, z - pz), t: t };
  };

  /**
   * Helper: berekent hoogtebijdrage van een geërodeerde oudere Hawaï-schildvulkaan.
   */
  ShieldTerrain.prototype._evalOldIsland = function (x, z, cx, cz, radius, relief, erosionAmt, seed) {
    const dx = x - cx;
    const dz = z - cz;
    const r = Math.hypot(dx * 0.94, dz * 1.06);
    if (r >= radius) return 0.0;

    const u = r / radius;
    const ang = Math.atan2(dz, dx);
    // Breed onderzees schild, boven water dieper ingesneden door tropische rivierdalen (erosie!)
    const dome = Math.pow(1.0 - Math.pow(u, 1.65), 1.42);
    const valleys =
      (Math.sin(ang * 7.0 + seed) * 0.55 + Math.cos(ang * 12.0 - seed * 1.3) * 0.32) *
      erosionAmt *
      N.smoothstep(0.06, 0.35, u) *
      (1.0 - N.smoothstep(0.62, 0.95, u));
    const ridges = N.ridged2D(x * 0.075 + seed, z * 0.075 - seed, 3) * 1.25 * erosionAmt * (1.0 - u);

    return Math.max(0, relief * dome + valleys * 1.6 + ridges);
  };

  /**
   * Berekent exacte 3D-hoogte y op (x, z) voor alle 5 vulkanen van de Hawaï-keten.
   */
  ShieldTerrain.prototype.getElevationAtState = function (x, z, ms) {
    const seafloor = this.getSeafloorHeight(x, z);

    // 1. Kauaʻi (~5,1 mln jr — kleinst, laagst, sterk geërodeerd in het NW)
    const hKauai = this._evalOldIsland(x, z, ms.kauaiX, ISLAND_BASES.kauai.z, 19.5, 16.4, 0.95, 1.4);

    // 2. Oʻahu (~3,0 mln jr — iets groter, tweeruggige erosievorm)
    const hOahuMain = this._evalOldIsland(x, z, ms.oahuX - 2.2, ISLAND_BASES.oahu.z - 1.2, 22.0, 18.2, 0.78, 3.7);
    const hOahuEast = this._evalOldIsland(x, z, ms.oahuX + 4.5, ISLAND_BASES.oahu.z + 1.8, 16.0, 14.5, 0.72, 5.1);
    const hOahu = Math.max(hOahuMain, hOahuEast);

    // 3. Maui / Haleakalā (~1,3 mln jr — duidelijk breed slapend schild)
    const hMaui = this._evalOldIsland(x, z, ms.mauiX, ISLAND_BASES.maui.z, 26.5, 21.6, 0.42, 7.2);

    // 4. Big Island — Mauna Loa & Kīlauea (< 0,4 mln jr — enorm actief schild boven de hotspot!)
    let hBig = 0.0;
    const dxB = x - ms.bigX;
    const dzB = z - ISLAND_BASES.big.z;
    const rB = Math.hypot(dxB, dzB);

    const riftAngle = -0.34;
    const ca = Math.cos(riftAngle);
    const sa = Math.sin(riftAngle);
    const rx = dxB * ca - dzB * sa;
    const rz = dxB * sa + dzB * ca;
    const ellipR = Math.hypot(rx * 0.84, rz * 1.06);
    const angB = Math.atan2(dzB, dxB);

    const bigRadius = N.lerp(24.0, 39.5, ms.shieldGrowth) + ms.lateShieldBuild * 1.4;
    const bigRelief = N.lerp(14.5, 26.8, ms.shieldGrowth) + ms.inflation * 1.05 + ms.lateShieldBuild * 0.75;

    if (ellipR < bigRadius) {
      const u = ellipR / bigRadius;
      const dome = Math.pow(1.0 - Math.pow(u, 1.74), 1.44);
      const lobes =
        (Math.sin(angB * 8.0 + N.noise2D(x * 0.04, z * 0.04) * 1.8) * 0.36 +
          Math.cos(angB * 13.0 - 0.7) * 0.18) *
        N.smoothstep(0.14, 0.48, u) *
        (1.0 - N.smoothstep(0.76, 1.0, u));
      const micro = N.fbm2D(x * 0.06 + 3.2, z * 0.06 - 1.9, 3) * 0.58 * (1.0 - u);

      hBig = bigRelief * dome + (lobes + micro) * ms.shieldGrowth;
    }

    // East Rift Zone rug op de zuidoost/noordoost-flank van Big Island (Kīlauea-schouder)
    const riftMask =
      N.smoothstep(6.0, 15.0, rx) *
      (1.0 - N.smoothstep(28.0, 40.0, rx)) *
      Math.exp(-Math.pow(rz / 8.5, 2));
    hBig += riftMask * (3.1 * ms.shieldGrowth + 0.5 * ms.inflation);

    // Brede, platte topcaldera van Big Island (Mokuʻāweoweo / Halemaʻumaʻu)
    const calR = N.lerp(3.2, CALDERA_R, ms.shieldGrowth);
    const calDepth = N.lerp(1.2, 2.4, ms.shieldGrowth) + ms.cooling * 0.75 - ms.inflation * 0.4;
    const calCut = (1.0 - N.smoothstep(calR * 0.58, calR * 1.12, rB)) * calDepth;
    const calRim = Math.exp(-Math.pow((rB - calR * 1.08) / 1.8, 2)) * 0.5 * ms.shieldGrowth;
    hBig = Math.max(0, hBig + calRim - calCut);

    // Lage spatter-wallen langs de spleeteruptie (Fase 4-6)
    if (ms.riftIntrusion > 0.1) {
      const fd = this.getFissureDistance(x, z);
      if (fd.dist < 4.5) {
        const rampart = Math.exp(-Math.pow((fd.dist - 1.15) / 1.0, 2)) * 0.65;
        const crackCut = (1.0 - N.smoothstep(0.0, 0.95, fd.dist)) * 0.55;
        hBig += (rampart - crackCut) * N.smoothstep(2.3, 3.3, ms.p);
      }
    }

    // 5. Kamaʻehuakanaloa (Lōʻihi — jonge onderzeese schildvulkaan in het ZO, onder water!)
    let hLoihi = 0.0;
    const rL = Math.hypot(x - ms.loihiX, z - ISLAND_BASES.loihi.z);
    const loihiR = N.lerp(13.5, 18.0, ms.loihiGrowth);
    if (rL < loihiR) {
      const uL = rL / loihiR;
      const domeL = Math.pow(1.0 - Math.pow(uL, 1.65), 1.45);
      const loihiRelief = N.lerp(6.4, 8.6, ms.loihiGrowth); // blijft onder SEA_Y = 0!
      const smallPit = (1.0 - N.smoothstep(0.8, 2.2, rL)) * 0.7;
      hLoihi = Math.max(0, loihiRelief * domeL - smallPit);
    }

    // Zachte samenvoeging van de vulkanische sokkels op de oceaanbodem (Hawaiian Ridge)
    const combinedH = Math.max(hKauai, hOahu, hMaui, hBig, hLoihi);
    // Subtiele onderzeese vulkanische rug tussen de eilanden
    const ridgeBand =
      N.smoothstep(-82, -62, x) *
      (1.0 - N.smoothstep(58, 80, x)) *
      Math.exp(-Math.pow(z / 20.0, 2)) *
      2.2;

    let y = seafloor + Math.max(combinedH, ridgeBand);

    // 6. Groeiende zwarte lavadelta aan de oostkust van Big Island (Fase 5-6)
    if (ms.deltaGrowth > 0.005) {
      const dx = x - DELTA_CENTER.x;
      const dz = z - DELTA_CENTER.z;
      const dDist = Math.hypot(dx * 0.85, dz * 1.15);
      const lobeNoise = N.noise2D(x * 0.16 + 4.1, z * 0.16 - 2.3) * 1.8;
      const deltaR = 9.0 + lobeNoise;
      if (dDist < deltaR) {
        const dm = 1.0 - N.smoothstep(deltaR * 0.35, deltaR, dDist);
        const targetDeltaY = 1.45 + (1.0 - dDist / deltaR) * 1.15 + N.noise2D(x * 0.25, z * 0.25) * 0.22;
        y = Math.max(y, N.lerp(y, targetDeltaY, dm * ms.deltaGrowth));
      }
    }

    return y;
  };

  ShieldTerrain.prototype.getElevationAt = function (x, z, progress) {
    return this.getElevationAtState(x, z, this.getMorphState(progress));
  };

  /**
   * Oppervlaktekleur van de hele Hawaï-eilandenketen:
   * - Oudere eilanden (Kauaʻi, Oʻahu, Maui): weelderig tropisch groen, koraalrif-rand, verweerde kliffen
   * - Big Island: donker vers basalt, gloeiende topcaldera & East Rift Zone, zwarte lavadelta, groen op NW-flank
   * - Lōʻihi: vers donker onderzees kussenbasalt met warme gloed in de onderzeese krater
   */
  ShieldTerrain.prototype._computeSurfaceColor = function (x, z, y, ms, outColor) {
    const n1 = N.fbm2D(x * 0.07 + 2.4, z * 0.07 - 3.1, 3) * 0.5 + 0.5;
    const n2 = N.ridged2D(x * 0.13 - 3.8, z * 0.13 + 2.2, 2);
    const rBig = Math.hypot(x - ms.bigX, z);
    const rLoihi = Math.hypot(x - ms.loihiX, z);

    // 1. Onderzeese hellingen, koraalrif-randen & oceaanbodem
    if (y < SEA_Y - 0.12) {
      const depthT = N.smoothstep(SEA_Y - 0.12, SEAFLOOR_Y, y);
      let cr = N.lerp(0.25, 0.17, depthT) + (n1 - 0.5) * 0.05;
      let cg = N.lerp(0.28, 0.22, depthT) + (n1 - 0.5) * 0.05;
      let cb = N.lerp(0.30, 0.27, depthT) + (n1 - 0.5) * 0.05;

      // Ondiepe zand-/koraalrifzone rondom de oudere eilanden (Kauaʻi, Oʻahu, Maui)
      if (x < 2.0 && y > -2.8) {
        const reefT = (1.0 - N.smoothstep(-0.2, -2.8, y)) * N.smoothstep(4.0, -25.0, x);
        cr = N.lerp(cr, 0.56, reefT * 0.55);
        cg = N.lerp(cg, 0.58, reefT * 0.55);
        cb = N.lerp(cb, 0.48, reefT * 0.55);
      }

      // Lichte warme gloed in de topkrater van de onderzeese vulkaan Kamaʻehuakanaloa (Lōʻihi)
      if (rLoihi < 3.4) {
        const lHeat = (1.0 - rLoihi / 3.4) * (0.45 + ms.loihiGrowth * 0.4);
        cr = N.lerp(cr, 0.85, lHeat * 0.65);
        cg = N.lerp(cg, 0.34, lHeat * 0.65);
        cb = N.lerp(cb, 0.12, lHeat * 0.65);
      }

      outColor.setRGB(N.clamp(cr, 0, 1), N.clamp(cg, 0, 1), N.clamp(cb, 0, 1)).convertSRGBToLinear();
      return;
    }

    // 2. Oudere eilanden (x < 0: Kauaʻi, Oʻahu, Maui) — sterk begroeid met tropisch Hawaïaans groen & verweerde kliffen
    if (x < 1.5) {
      const ageFactor = N.smoothstep(2.0, -30.0, x); // 0 bij oostrand Maui -> 1 bij Oʻahu/Kauaʻi
      let cr = N.lerp(0.24, 0.19, ageFactor) + (n1 - 0.5) * 0.08;
      let cg = N.lerp(0.34, 0.42, ageFactor) + (n1 - 0.5) * 0.09;
      let cb = N.lerp(0.23, 0.21, ageFactor) + (n1 - 0.5) * 0.05;

      // Hoge vulkanische top van Maui (Haleakalā) toont kaal roestbruin-grijs basalt boven boomgrens
      if (y > 6.8) {
        const summitRock = N.smoothstep(6.8, 10.2, y + (n2 - 0.5) * 1.6);
        cr = N.lerp(cr, 0.34, summitRock * 0.82);
        cg = N.lerp(cg, 0.29, summitRock * 0.82);
        cb = N.lerp(cb, 0.26, summitRock * 0.82);
      }

      // Lichte zandstranden / kliffen vlak boven zeespiegel op Kauaʻi & Oʻahu
      if (y < 0.75) {
        const shoreT = (1.0 - y / 0.75) * (0.4 + ageFactor * 0.5);
        cr = N.lerp(cr, 0.70, shoreT * 0.55);
        cg = N.lerp(cg, 0.65, shoreT * 0.55);
        cb = N.lerp(cb, 0.52, shoreT * 0.55);
      }

      outColor.setRGB(N.clamp(cr, 0, 1), N.clamp(cg, 0, 1), N.clamp(cb, 0, 1)).convertSRGBToLinear();
      return;
    }

    // 3. Big Island (Mauna Loa & Kīlauea): vers donker Hawaïaans basalt + tropische NW-flank
    let cr = N.lerp(0.20, 0.33, n2);
    let cg = N.lerp(0.19, 0.30, n2);
    let cb = N.lerp(0.20, 0.29, n2);

    const rustPatch = N.smoothstep(0.58, 0.88, n1) * N.smoothstep(2.0, 11.0, y);
    cr = N.lerp(cr, 0.38, rustPatch * 0.36);
    cg = N.lerp(cg, 0.26, rustPatch * 0.36);
    cb = N.lerp(cb, 0.21, rustPatch * 0.36);

    // Radiale donkere basaltstromen
    const angB = Math.atan2(z, x - ms.bigX);
    const flowWave = Math.sin(angB * 9.0 + N.noise2D(x * 0.05, z * 0.05) * 2.4);
    if (flowWave > 0.25 && rBig > 5.5) {
      const ft = N.smoothstep(0.25, 0.85, flowWave) * 0.45;
      cr = N.lerp(cr, 0.13, ft);
      cg = N.lerp(cg, 0.13, ft);
      cb = N.lerp(cb, 0.14, ft);
    }

    // Tropisch groen op de oudere, vochtige west-/noordflank van Big Island
    const matureBig = N.smoothstep(0.45, 0.98, ms.shieldGrowth);
    const windwardBias = N.smoothstep(34.0, 6.0, x) * 0.82 + 0.12;
    const altVegMask =
      N.smoothstep(0.5, 2.2, y) *
      (1.0 - N.smoothstep(6.2, 10.6, y + (n1 - 0.5) * 2.5)) *
      matureBig *
      windwardBias;

    if (altVegMask > 0.02) {
      const vegR = N.lerp(0.18, 0.30, n1);
      const vegG = N.lerp(0.32, 0.44, n1);
      const vegB = N.lerp(0.19, 0.23, n1);
      cr = N.lerp(cr, vegR, altVegMask * 0.86);
      cg = N.lerp(cg, vegG, altVegMask * 0.86);
      cb = N.lerp(cb, vegB, altVegMask * 0.86);
    }

    // Gitzwarte lavadelta aan de oostkust van Big Island (Fase 5-6)
    const dDist = Math.hypot((x - DELTA_CENTER.x) * 0.85, (z - DELTA_CENTER.z) * 1.15);
    if (ms.deltaGrowth > 0.05 && dDist < 11.5) {
      const dMask = (1.0 - N.smoothstep(4.5, 11.2, dDist)) * ms.deltaGrowth;
      cr = N.lerp(cr, 0.10, dMask * 0.94);
      cg = N.lerp(cg, 0.10, dMask * 0.94);
      cb = N.lerp(cb, 0.11, dMask * 0.94);

      const hotEdge = ms.lazeSteam * (1.0 - N.smoothstep(1.8, 8.2, dDist)) * N.smoothstep(0.42, 0.78, n2);
      if (hotEdge > 0.04) {
        cr = N.lerp(cr, 0.96, hotEdge * 0.85);
        cg = N.lerp(cg, 0.36, hotEdge * 0.85);
        cb = N.lerp(cb, 0.08, hotEdge * 0.85);
      }
    }

    // Vers zwart basalt & gloed langs de East Rift spleet
    const fd = this.getFissureDistance(x, z);
    if (fd.dist < 7.5 && ms.p > 2.3) {
      const freshBasalt = (1.0 - N.smoothstep(1.2, 7.5, fd.dist)) * N.smoothstep(2.3, 3.2, ms.p);
      cr = N.lerp(cr, 0.11, freshBasalt * 0.85);
      cg = N.lerp(cg, 0.11, freshBasalt * 0.85);
      cb = N.lerp(cb, 0.12, freshBasalt * 0.85);

      if (ms.fissureGlow > 0.04 && fd.dist < 2.0) {
        const glow = (1.0 - fd.dist / 2.0) * ms.fissureGlow;
        cr = N.lerp(cr, 0.98, glow * 0.9);
        cg = N.lerp(cg, 0.45, glow * 0.9);
        cb = N.lerp(cb, 0.10, glow * 0.9);
      }
    }

    // Warme gloed in de topcaldera van Big Island
    const calR = N.lerp(3.2, CALDERA_R, ms.shieldGrowth);
    if (rBig < calR * 1.08) {
      const calGlow =
        (1.0 - N.smoothstep(calR * 0.25, calR * 1.05, rBig)) *
        (0.28 + ms.inflation * 0.35 + ms.fountainIntensity * 0.55 - ms.cooling * 0.22);
      if (calGlow > 0.03) {
        cr = N.lerp(cr, 0.92, N.clamp(calGlow, 0, 0.85));
        cg = N.lerp(cg, 0.36, N.clamp(calGlow, 0, 0.85));
        cb = N.lerp(cb, 0.10, N.clamp(calGlow, 0, 0.85));
      }
    }

    outColor.setRGB(N.clamp(cr, 0, 1), N.clamp(cg, 0, 1), N.clamp(cb, 0, 1)).convertSRGBToLinear();
  };

  /**
   * Geologische lengtedoorsnede (z = 0):
   * - Onder y = -18,2: Bovenmantel met hete aureool rond de vaste hotspot bij x = +22
   * - -18,2 .. seafloor: Pacifische oceanische korst (gabbro, basalt, dun zeesediment)
   * - Boven seafloor: Dunne, flauw hellende basaltlagen van alle 5 Hawaï-schildvulkanen!
   */
  ShieldTerrain.prototype._computeCutawayColor = function (x, z, y, ms, outColor) {
    const noise = N.fbm2D(x * 0.065 + 1.4, y * 0.12 - 2.1, 3);
    const seafloor = this.getSeafloorHeight(x, z);
    const dxHot = Math.abs(x - HOTSPOT_X);

    // 1. Aardmantel / asthenosfeer
    if (y < CRUST_BOTTOM_Y + noise * 0.8) {
      let cr = 0.44 + noise * 0.04;
      let cg = 0.27 + noise * 0.03;
      let cb = 0.22 + noise * 0.02;

      // Hete aureool rond de vaste mantelpluim bij x = +22
      if (dxHot < 15.0) {
        const plumeHeat = 1.0 - N.smoothstep(4.2, 15.0, dxHot);
        cr = N.lerp(cr, 0.86, plumeHeat * 0.72);
        cg = N.lerp(cg, 0.34, plumeHeat * 0.72);
        cb = N.lerp(cb, 0.14, plumeHeat * 0.72);
      }

      outColor.setRGB(N.clamp(cr, 0, 1), N.clamp(cg, 0, 1), N.clamp(cb, 0, 1)).convertSRGBToLinear();
      return;
    }

    // 2. Pacifische oceanische korst (gabbro + basalt + sedimentlaagje)
    if (y < seafloor + 0.15) {
      let cr, cg, cb;
      if (y > seafloor - 1.15) {
        cr = 0.56; cg = 0.52; cb = 0.44;
      } else if (y > seafloor - 4.2) {
        cr = 0.33; cg = 0.35; cb = 0.37;
      } else {
        cr = 0.41; cg = 0.40; cb = 0.40;
      }

      const band = Math.sin(y * 1.4 + noise * 1.4) * 0.028;
      cr += band; cg += band; cb += band;

      // Hete doorbraakzone bij de vaste hotspot (x = +22)
      if (dxHot < 10.5) {
        const heat = 1.0 - N.smoothstep(2.8, 10.5, dxHot);
        cr = N.lerp(cr, 0.78, heat * 0.65);
        cg = N.lerp(cg, 0.30, heat * 0.65);
        cb = N.lerp(cb, 0.14, heat * 0.65);
      }

      outColor.setRGB(N.clamp(cr, 0, 1), N.clamp(cg, 0, 1), N.clamp(cb, 0, 1)).convertSRGBToLinear();
      return;
    }

    // 3. Dunne, flauw hellende basaltlagen van elk schildvulkaanlichaam in de keten
    const distNearestCenter = Math.min(
      Math.abs(x - ms.kauaiX),
      Math.abs(x - ms.oahuX),
      Math.abs(x - ms.mauiX),
      Math.abs(x - ms.bigX),
      Math.abs(x - ms.loihiX)
    );
    const stratCoord = y + distNearestCenter * 0.22 + noise * 0.6;
    const thinWave = Math.sin(stratCoord * 2.05);
    const macroFlow = Math.sin(stratCoord * 0.65 + 1.2) * 0.5 + 0.5;

    let cr, cg, cb;
    if (thinWave > 0.70) {
      cr = 0.47; cg = 0.34; cb = 0.27;
    } else if (thinWave > -0.15) {
      cr = N.lerp(0.22, 0.30, macroFlow);
      cg = N.lerp(0.22, 0.29, macroFlow);
      cb = N.lerp(0.23, 0.31, macroFlow);
    } else {
      cr = N.lerp(0.35, 0.44, macroFlow);
      cg = N.lerp(0.35, 0.42, macroFlow);
      cb = N.lerp(0.36, 0.43, macroFlow);
    }

    // Onderzees kussenbasalt iets koeler blauwgrijs
    if (y < SEA_Y) {
      const subT = N.smoothstep(SEA_Y, SEAFLOOR_Y, y) * 0.26;
      cr = N.lerp(cr, 0.27, subT);
      cg = N.lerp(cg, 0.31, subT);
      cb = N.lerp(cb, 0.34, subT);
    }

    // Warmte-aureool rond de magmakamer van Big Island (x = +22, y ≈ -3.6)
    const chDist = Math.hypot((x - ms.bigX) / 12.5, (y + 3.6) / 5.5);
    if (chDist < 1.35) {
      const heatT = (1.0 - N.smoothstep(0.72, 1.35, chDist)) * (0.45 + ms.chamberFill * 0.45);
      cr = N.lerp(cr, 0.74, heatT * 0.55);
      cg = N.lerp(cg, 0.29, heatT * 0.55);
      cb = N.lerp(cb, 0.14, heatT * 0.55);
    }

    // Verhitte wand langs de centrale kraterpijp van Big Island
    if (dxHot < 3.4 && y > -4.0) {
      const cHeat = (1.0 - dxHot / 3.4) * 0.55;
      cr = N.lerp(cr, 0.86, cHeat);
      cg = N.lerp(cg, 0.36, cHeat);
      cb = N.lerp(cb, 0.14, cHeat);
    }

    outColor.setRGB(N.clamp(cr, 0, 1), N.clamp(cg, 0, 1), N.clamp(cb, 0, 1)).convertSRGBToLinear();
  };

  /**
   * 1. Twee oppervlakte-helften (BACK: z <= 0 altijd zichtbaar, FRONT: z >= 0 schakelbaar).
   */
  ShieldTerrain.prototype._buildHalfSurfaces = function () {
    const surfaceMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.90,
      metalness: 0.03,
      bumpMap: this.textures.rockBump,
      bumpScale: 0.40
    });

    const defs = [
      { id: 'BACK',  z0: -HALF_Z, z1: 0 },
      { id: 'FRONT', z0: 0, z1: HALF_Z }
    ];

    this.halves = {};

    for (let h = 0; h < defs.length; h++) {
      const d = defs[h];
      const geo = new THREE.PlaneGeometry(HALF_X * 2, HALF_Z, SEG_X, SEG_Z);
      geo.rotateX(-Math.PI / 2);

      const cz = (d.z0 + d.z1) * 0.5;
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);

      for (let i = 0; i < pos.count; i++) {
        pos.setZ(i, pos.getZ(i) + cz);
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const mesh = new THREE.Mesh(geo, surfaceMat);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      this.group.add(mesh);

      this.halves[d.id] = { mesh: mesh, geo: geo, def: d };
    }
  };

  /**
   * 2. Buitenwanden van het rechthoekige diorama-blok (gesplitst bij z = 0).
   */
  ShieldTerrain.prototype._buildOuterSkirts = function () {
    const skirtMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.93,
      metalness: 0.02,
      bumpMap: this.textures.strataBump,
      bumpScale: 0.30,
      side: THREE.DoubleSide
    });

    const createSkirtStrip = (isXFixed, fixedVal, start, end, cols) => {
      const rows = 12;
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
          positions[idx * 3 + 1] = N.lerp(BASE_Y, SEAFLOOR_Y, vr);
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

    // Permanente achter-/zijwanden (z <= 0)
    this.outerSkirtsBack = [
      createSkirtStrip(false, -HALF_Z, -HALF_X, HALF_X, 64), // Noordwand (z = -56)
      createSkirtStrip(true, -HALF_X, -HALF_Z, 0, 24),       // West-noord (x = -94, z <= 0)
      createSkirtStrip(true, HALF_X, -HALF_Z, 0, 24)         // Oost-noord (x = +94, z <= 0)
    ];

    // Voorste buitenwanden (alleen zichtbaar als Doorsnede UIT staat)
    this.outerSkirtsFront = [
      createSkirtStrip(false, HALF_Z, -HALF_X, HALF_X, 64),  // Zuidwand (z = +56)
      createSkirtStrip(true, -HALF_X, 0, HALF_Z, 24),        // West-zuid (x = -94, z >= 0)
      createSkirtStrip(true, HALF_X, 0, HALF_Z, 24)          // Oost-zuid (x = +94, z >= 0)
    ];
  };

  /**
   * 3. Panoramische interne doorsnedewand langs z = 0 (x: -94..+94).
   */
  ShieldTerrain.prototype._buildCutawayWall = function () {
    const cutMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.89,
      metalness: 0.03,
      bumpMap: this.textures.strataBump,
      bumpScale: 0.34,
      side: THREE.DoubleSide
    });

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
        positions[idx * 3] = N.lerp(-HALF_X, HALF_X, uc);
        positions[idx * 3 + 1] = N.lerp(BASE_Y, 10, vr);
        positions[idx * 3 + 2] = 0;
        uvs[idx * 2] = uc * 2.4;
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

    const mesh = new THREE.Mesh(geo, cutMat);
    mesh.receiveShadow = true;
    this.group.add(mesh);

    this.cutWallZ0 = { mesh: mesh, geo: geo, cols: cols, rows: rows };
  };

  /**
   * 4. Solide onderplaat onder het diorama-blok.
   */
  ShieldTerrain.prototype._buildBasePlate = function () {
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x342f2d,
      roughness: 0.96,
      metalness: 0.02
    });
    const makeHalfBase = (cz) => {
      const geo = new THREE.PlaneGeometry(HALF_X * 2, HALF_Z);
      geo.rotateX(Math.PI / 2);
      const mesh = new THREE.Mesh(geo, baseMat);
      mesh.position.set(0, BASE_Y, cz);
      this.group.add(mesh);
      return mesh;
    };
    this.backBasePlate = makeHalfBase(-HALF_Z * 0.5);
    this.frontBasePlate = makeHalfBase(HALF_Z * 0.5);
  };

  /**
   * 5. Pacifische Oceaan: wateroppervlak op y = 0 + semi-transparante waterwanden
   * aan de buitenranden én langs de panoramische doorsnede z = 0!
   */
  ShieldTerrain.prototype._buildOcean = function () {
    this.oceanGroup = new THREE.Group();
    this.group.add(this.oceanGroup);

    this.oceanSurfaceMat = new THREE.MeshStandardMaterial({
      color: 0x1a5678,
      emissive: 0x071d2c,
      emissiveIntensity: 0.24,
      roughness: 0.22,
      metalness: 0.14,
      transparent: true,
      opacity: 0.84,
      bumpMap: this.textures.waterBump,
      bumpScale: 0.18,
      side: THREE.DoubleSide
    });

    const makeWaterHalf = (cz) => {
      const geo = new THREE.PlaneGeometry(HALF_X * 2, HALF_Z, 1, 1);
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, this.oceanSurfaceMat);
      mesh.position.set(0, SEA_Y, cz);
      mesh.receiveShadow = true;
      this.oceanGroup.add(mesh);
      return mesh;
    };

    this.oceanBack = makeWaterHalf(-HALF_Z * 0.5);
    this.oceanFront = makeWaterHalf(HALF_Z * 0.5);

    const waterWallMat = new THREE.MeshStandardMaterial({
      color: 0x1a587a,
      emissive: 0x092438,
      emissiveIntensity: 0.28,
      roughness: 0.24,
      metalness: 0.08,
      transparent: true,
      opacity: 0.54,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    const createWaterWallStrip = (isXFixed, fixedVal, start, end, cols) => {
      const vCount = (cols + 1) * 2;
      const positions = new Float32Array(vCount * 3);
      const indices = [];

      for (let c = 0; c <= cols; c++) {
        const uc = c / cols;
        const coord = N.lerp(start, end, uc);
        const x = isXFixed ? fixedVal : coord;
        const z = isXFixed ? coord : fixedVal;
        positions[c * 3] = x;
        positions[c * 3 + 1] = SEAFLOOR_Y;
        positions[c * 3 + 2] = z;

        const topIdx = cols + 1 + c;
        positions[topIdx * 3] = x;
        positions[topIdx * 3 + 1] = SEA_Y;
        positions[topIdx * 3 + 2] = z;
      }

      for (let c = 0; c < cols; c++) {
        const a = c;
        const b = c + 1;
        const cIdx = cols + 1 + c;
        const d = cIdx + 1;
        indices.push(a, b, d, a, d, cIdx);
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();

      const mesh = new THREE.Mesh(geo, waterWallMat);
      this.oceanGroup.add(mesh);

      return {
        mesh: mesh,
        geo: geo,
        isXFixed: isXFixed,
        fixedVal: fixedVal,
        start: start,
        end: end,
        cols: cols
      };
    };

    this.oceanOuterBack = [
      createWaterWallStrip(false, -HALF_Z, -HALF_X, HALF_X, 56),
      createWaterWallStrip(true, -HALF_X, -HALF_Z, 0, 22),
      createWaterWallStrip(true, HALF_X, -HALF_Z, 0, 22)
    ];

    this.oceanOuterFront = [
      createWaterWallStrip(false, HALF_Z, -HALF_X, HALF_X, 56),
      createWaterWallStrip(true, -HALF_X, 0, HALF_Z, 22),
      createWaterWallStrip(true, HALF_X, 0, HALF_Z, 22)
    ];

    // Panoramische waterdoorsnede langs z = 0.08 (maakt Lōʻihi & alle onderzeese sokkels prachtig zichtbaar!)
    this.oceanCutWall = createWaterWallStrip(false, 0.08, -HALF_X, HALF_X, 110);
  };

  /**
   * 6. Tropische Hawaïaanse vegetatie op Kauaʻi, Oʻahu, Maui en de groene flank van Big Island.
   */
  ShieldTerrain.prototype._buildVegetation = function () {
    const trunkGeo = new THREE.CylinderGeometry(0.12, 0.21, 1.15, 5);
    trunkGeo.translate(0, 0.58, 0);
    const crownGeo = new THREE.DodecahedronGeometry(1.0, 0);
    crownGeo.scale(1.18, 0.78, 1.18);
    crownGeo.translate(0, 1.48, 0);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4738, roughness: 0.94 });
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x2c573a, roughness: 0.87 });

    const candidates = [];
    // Genereer bomen relatief t.o.v. elk eilandcentrum zodat ze mee bewegen met de Pacifische plaat!
    const islandSeeds = [
      { key: 'kauai', count: 55, rMin: 1.5, rMax: 10.5 },
      { key: 'oahu',  count: 75, rMin: 1.5, rMax: 13.5 },
      { key: 'maui',  count: 95, rMin: 4.0, rMax: 16.5 },
      { key: 'big',   count: 135, rMin: 11.0, rMax: 28.0 }
    ];

    let idxSeed = 1;
    for (let s = 0; s < islandSeeds.length; s++) {
      const cfg = islandSeeds[s];
      for (let i = 0; i < cfg.count; i++) {
        idxSeed++;
        const a = N.hash2(idxSeed * 1.37, 4.9) * Math.PI * 2;
        const r = N.lerp(cfg.rMin, cfg.rMax, N.hash2(idxSeed * 2.41, 8.3));
        const ox = Math.cos(a) * r;
        const oz = Math.sin(a) * r;
        // Op Big Island geen bomen op de actieve oostelijke riftzone & lavadelta
        if (cfg.key === 'big' && ox > 4.0 && oz > -22.0 && oz < 10.0) continue;
        // Vermijd de snijrand z = 0 zelf
        if (Math.abs(oz) < 1.6) continue;

        candidates.push({
          island: cfg.key,
          ox: ox,
          oz: oz,
          scale: 0.62 + N.hash2(idxSeed * 3.7, 1.9) * 0.56,
          rotY: N.hash2(idxSeed * 5.1, 2.3) * Math.PI * 2
        });
      }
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
  };

  /**
   * Schakelt de panoramische lengtedoorsnede (z = 0) aan of uit.
   */
  ShieldTerrain.prototype.setCutaway = function (enabled) {
    this.cutawayEnabled = !!enabled;

    this.halves.FRONT.mesh.visible = !this.cutawayEnabled;
    this.frontBasePlate.visible = !this.cutawayEnabled;
    this.oceanFront.visible = !this.cutawayEnabled;

    for (let i = 0; i < this.outerSkirtsFront.length; i++) {
      this.outerSkirtsFront[i].mesh.visible = !this.cutawayEnabled;
    }
    for (let i = 0; i < this.oceanOuterFront.length; i++) {
      this.oceanOuterFront[i].mesh.visible = !this.cutawayEnabled;
    }

    this.cutWallZ0.mesh.visible = this.cutawayEnabled;
    this.oceanCutWall.mesh.visible = this.cutawayEnabled;

    if (this.lastProgress >= 0) {
      this._updateTrees(this.getMorphState(this.lastProgress));
    }
  };

  /**
   * Werkt alle 3D-geometrie, doorsnedelagen en oceaanwanden bij voor progress in [0..5].
   */
  ShieldTerrain.prototype.update = function (progress) {
    const p = N.clamp(progress, 0, 5);
    if (Math.abs(p - this.lastProgress) < 0.0008) return;
    this.lastProgress = p;

    const ms = this.getMorphState(p);
    const col = this._tmpColor;

    // 1. Update beide oppervlakte-helften (BACK & FRONT)
    const halfKeys = ['BACK', 'FRONT'];
    for (let h = 0; h < halfKeys.length; h++) {
      const hObj = this.halves[halfKeys[h]];
      const pos = hObj.geo.attributes.position;
      const colorAttr = hObj.geo.attributes.color;

      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const y = this.getElevationAtState(x, z, ms);
        pos.setY(i, y);

        this._computeSurfaceColor(x, z, y, ms, col);
        colorAttr.setXYZ(i, col.r, col.g, col.b);
      }

      pos.needsUpdate = true;
      colorAttr.needsUpdate = true;
      hObj.geo.computeVertexNormals();
    }

    // 2. Update buitenwanden van het diorama-blok
    const allSkirts = this.outerSkirtsBack.concat(this.outerSkirtsFront);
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
          colorAttr.setXYZ(idx, col.r * 0.86, col.g * 0.86, col.b * 0.86);
        }
      }

      pos.needsUpdate = true;
      colorAttr.needsUpdate = true;
      sk.geo.computeVertexNormals();
    }

    // 3. Update panoramische interne doorsnedewand langs z = 0
    const cw = this.cutWallZ0;
    const cPos = cw.geo.attributes.position;
    const cCol = cw.geo.attributes.color;
    for (let c = 0; c <= cw.cols; c++) {
      const uc = c / cw.cols;
      const x = N.lerp(-HALF_X, HALF_X, uc);
      const topY = this.getElevationAtState(x, 0, ms);

      for (let r = 0; r <= cw.rows; r++) {
        const vr = r / cw.rows;
        const y = N.lerp(BASE_Y, topY, vr);
        const idx = r * (cw.cols + 1) + c;
        cPos.setY(idx, y);

        this._computeCutawayColor(x, 0, y, ms, col);
        cCol.setXYZ(idx, col.r, col.g, col.b);
      }
    }
    cPos.needsUpdate = true;
    cCol.needsUpdate = true;
    cw.geo.computeVertexNormals();

    // 4. Update waterdoorsnede-wanden (sluiten naadloos aan op alle 5 eilanden & Lōʻihi!)
    const allWaterWalls = this.oceanOuterBack.concat(this.oceanOuterFront, [this.oceanCutWall]);
    for (let w = 0; w < allWaterWalls.length; w++) {
      const ww = allWaterWalls[w];
      const pos = ww.geo.attributes.position;
      for (let c = 0; c <= ww.cols; c++) {
        const uc = c / ww.cols;
        const coord = N.lerp(ww.start, ww.end, uc);
        const x = ww.isXFixed ? ww.fixedVal : coord;
        const z = ww.isXFixed ? coord : ww.fixedVal;
        const groundY = this.getElevationAtState(x, z, ms);
        const bottomY = Math.min(groundY, SEA_Y);
        pos.setY(c, bottomY);
        pos.setY(ww.cols + 1 + c, groundY >= SEA_Y ? bottomY : SEA_Y);
      }
      pos.needsUpdate = true;
      ww.geo.computeVertexNormals();
    }

    // 5. Update tropische vegetatie op de bewegende eilanden
    this._updateTrees(ms);
  };

  ShieldTerrain.prototype._updateTrees = function (ms) {
    const dummy = this._dummy;
    const bigVeg = N.smoothstep(0.45, 1.0, ms.shieldGrowth);

    for (let i = 0; i < this.treeData.length; i++) {
      const t = this.treeData[i];
      let cx = ms.bigX;
      let cz = 0;
      let vegScale = bigVeg;
      if (t.island === 'kauai') { cx = ms.kauaiX; cz = ISLAND_BASES.kauai.z; vegScale = 1.0; }
      else if (t.island === 'oahu') { cx = ms.oahuX; cz = ISLAND_BASES.oahu.z; vegScale = 1.0; }
      else if (t.island === 'maui') { cx = ms.mauiX; cz = ISLAND_BASES.maui.z; vegScale = 1.0; }

      const wx = cx + t.ox;
      const wz = cz + t.oz;
      const groundY = this.getElevationAtState(wx, wz, ms);
      const hiddenByCut = this.cutawayEnabled && wz > -0.6;
      const maxH = t.island === 'big' ? 8.2 : 7.6;
      const inBelt = groundY > SEA_Y + 0.75 && groundY < maxH && Math.abs(wx) < HALF_X - 3;

      if (hiddenByCut || !inBelt || vegScale < 0.05) {
        dummy.position.set(0, -100, 0);
        dummy.scale.set(0.0001, 0.0001, 0.0001);
      } else {
        const s = t.scale * vegScale;
        dummy.position.set(wx, groundY - 0.12, wz);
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

  ShieldTerrain.prototype.animate = function (dt) {
    if (this.textures && this.textures.waterBump) {
      this.textures.waterBump.offset.x += (dt || 0.016) * 0.014;
      this.textures.waterBump.offset.y += (dt || 0.016) * 0.009;
    }
  };

  global.SHIELD_CONSTS = {
    HALF_X: HALF_X,
    HALF_Z: HALF_Z,
    BASE_Y: BASE_Y,
    SEA_Y: SEA_Y,
    SEAFLOOR_Y: SEAFLOOR_Y,
    CRUST_BOTTOM_Y: CRUST_BOTTOM_Y,
    HOTSPOT_X: HOTSPOT_X,
    CALDERA_R: CALDERA_R,
    ISLAND_BASES: ISLAND_BASES,
    FISSURE_START: FISSURE_START,
    FISSURE_END: FISSURE_END,
    DELTA_CENTER: DELTA_CENTER
  };

  global.ShieldTerrain = ShieldTerrain;
})(window);
