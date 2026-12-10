/* ==========================================================================
   js/terrain.js — 3D-reliëfmaquette van het stroomgebied van de Rijn:
   Zwitserse Alpen (Bovenloop, V-dal, puinwaaier) -> Duits heuvelland
   (Middenloop, zijrivieren, meanders, hoefijzermeer) -> Nederlands laagland
   (Benedenloop, splitsingen, oeverwallen, dijken, Rijn-Maasdelta -> Noordzee).
   Inclusief geologische dwarsdoorsnede-randen en dynamische seizoenssneeuwgrens.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.RiverNoise;

  // Wereldafmetingen van de geologische maquette
  const X_MIN = -140;
  const X_MAX = 140;
  const Z_MIN = -96;
  const Z_MAX = 96;
  const BASE_Y = -16;
  const SEA_Y = 0.0;

  // Zonegrenzen langs X (Alpen links -> Noordzee rechts)
  const X_SOURCE = -126;
  const X_BOVEN_END = -42;   // Einde bovenloop / overgang Alpen -> Voorland
  const X_MIDDEN_END = 48;   // Einde middenloop / overgang Duitsland -> Nederland (Lobith)
  const X_COAST = 104;       // Gemiddelde kustlijn Noordzee

  // Hoge resolutie voor scherp V-dal, meanders, hoefijzermeer en delta-eilanden
  const NX = 224;
  const NZ = 152;

  function RhineTerrain(scene, textures) {
    this.scene = scene;
    this.textures = textures;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.bounds = {
      X_MIN: X_MIN,
      X_MAX: X_MAX,
      Z_MIN: Z_MIN,
      Z_MAX: Z_MAX,
      BASE_Y: BASE_Y,
      SEA_Y: SEA_Y,
      X_SOURCE: X_SOURCE,
      X_BOVEN_END: X_BOVEN_END,
      X_MIDDEN_END: X_MIDDEN_END,
      X_COAST: X_COAST
    };

    // Vooraf berekende riviergeometrie-polylijnen (zijrivieren, hoefijzermeer, delta-armen)
    this._buildNetworkCurves();

    // Bouw hoofdterrein + geologische doorsnedewanden + grondplaat
    this._buildTerrainMesh();
    this._buildGeologicalSkirt();

    // Sla basis-kleurgegevens op voor snelle seizoens-updates (sneeuwgrens in Alpen)
    this.currentSnowLine = 36;
    this.updateSeason(5.0); // Start in late lente / vroege zomer (juni)
  }

  // =========================================================================
  // 1. Gesloten wiskundige definitie van hoofdrivier, zijrivieren & delta
  // =========================================================================

  /**
   * Middenlijn Z van de hoofdrivier (Rijn -> Waal) voor een gegeven X.
   */
  RhineTerrain.prototype.getMainRiverZ = function (x) {
    // Bovenloop (-126 .. -42): smalle bergkloof met scherpe bergbochten
    const alpineBend =
      Math.sin((x + 126) * 0.068) * 6.5 * (1.0 - N.smoothstep(-56, -34, x)) -
      3.5 * (1.0 - N.smoothstep(-95, -55, x));

    // Middenloop (-42 .. +48): uitgesproken, natuurlijke meanders!
    const midEnv = N.smoothstep(-48, -18, x) * (1.0 - N.smoothstep(38, 60, x));
    const meander1 = -11.5 * Math.exp(-Math.pow((x + 16) / 14.5, 2)); // Bocht richting -Z
    const meander2 = +21.5 * Math.exp(-Math.pow((x - 10) / 13.5, 2)); // Grote meander richting +Z (stootoever!)
    const meander3 = -13.0 * Math.exp(-Math.pow((x - 32) / 12.0, 2)); // Bocht richting -Z langs hoefijzermeer

    // Benedenloop (+48 .. +118): brede, rustig slingerende Waal richting zee
    const lowEnv = N.smoothstep(42, 68, x);
    const lowCurve = (3.5 + Math.sin((x - 48) * 0.055) * 4.5) * lowEnv;

    return alpineBend + (meander1 + meander2 + meander3) * midEnv + lowCurve;
  };

  /**
   * Afgeleide dZ/dX van de hoofdrivier (voor stromingsrichting en buiten-/binnenbocht).
   */
  RhineTerrain.prototype.getMainRiverSlopeZ = function (x) {
    const eps = 0.6;
    return (this.getMainRiverZ(x + eps) - this.getMainRiverZ(x - eps)) / (2 * eps);
  };

  /**
   * Kromming d2Z/dX2 van de hoofdrivier (positief/negatief duidt buiten- vs binnenbocht aan).
   */
  RhineTerrain.prototype.getMainRiverCurvature = function (x) {
    const eps = 1.6;
    const z0 = this.getMainRiverZ(x - eps);
    const z1 = this.getMainRiverZ(x);
    const z2 = this.getMainRiverZ(x + eps);
    return (z2 - 2 * z1 + z0) / (eps * eps);
  };

  /**
   * Hol lengteprofiel: wateroppervlak Y van de hoofdrivier op positie X.
   */
  RhineTerrain.prototype.getRiverWaterY = function (x) {
    if (x >= 110) return SEA_Y;
    const u = N.clamp((x - X_SOURCE) / (110 - X_SOURCE), 0, 1);
    // Klassiek concaaf rivierlengteprofiel (steil in de Alpen, vrijwel vlak in NL)
    const concave = 41.5 * Math.pow(1.0 - u, 3.1) + 0.55 * (1.0 - u);
    // Kleine trede/stroomversnelling bij uitmonding uit gebergte
    const alpineDrop = 1.6 * Math.exp(-Math.pow((x + 76) / 16, 2));
    return Math.max(SEA_Y, concave + alpineDrop);
  };

  /**
   * Halve breedte van de hoofdrivier op positie X (smal in Alpen, breed in NL).
   */
  RhineTerrain.prototype.getMainRiverHalfWidth = function (x) {
    if (x < X_BOVEN_END) {
      const t = N.smoothstep(X_SOURCE, X_BOVEN_END, x);
      return N.lerp(1.45, 2.75, t);
    }
    if (x < X_MIDDEN_END) {
      const t = N.smoothstep(X_BOVEN_END, X_MIDDEN_END, x);
      return N.lerp(2.75, 4.4, t);
    }
    const t = N.smoothstep(X_MIDDEN_END, 112, x);
    return N.lerp(4.4, 6.2, t);
  };

  /**
   * Positie van de noordelijke (-Z) en zuidelijke (+Z) waterscheidingskam op positie X.
   */
  RhineTerrain.prototype.getWatershedZ = function (x, side) {
    // side = -1 (noord/links) of +1 (zuid/rechts)
    const baseDist = 66.0 + Math.sin(x * 0.022 + side * 0.9) * 5.2 + Math.cos(x * 0.041 - side) * 2.4;
    // Iets breder in het Duitse middelgebergte, iets smaller bij de kust
    const basinShape = 1.0 + 0.08 * Math.exp(-Math.pow((x + 12) / 52, 2)) - 0.06 * N.smoothstep(55, 112, x);
    return side * baseDist * basinShape;
  };

  /**
   * Bouwt polylijnen voor zijrivieren (Achterrijn, Moezel, Main),
   * het hoefijzermeer en de delta-vertakkingen in Nederland.
   */
  RhineTerrain.prototype._buildNetworkCurves = function () {
    const self = this;

    function sampleCubic(p0, p1, p2, p3, steps) {
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const mt = 1 - t;
        const x = mt * mt * mt * p0.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x;
        const z = mt * mt * mt * p0.z + 3 * mt * mt * t * p1.z + 3 * mt * t * t * p2.z + t * t * t * p3.z;
        pts.push({ x: x, z: z });
      }
      return pts;
    }

    // 1. Achterrijn / Alpiene zijbeek (vanuit zuidwestelijke Alpentoppen -> bovenloop)
    const joinAchterX = -92;
    const achterPts = sampleCubic(
      { x: -124, z: 34 },
      { x: -115, z: 24 },
      { x: -102, z: 16 },
      { x: joinAchterX, z: self.getMainRiverZ(joinAchterX) },
      18
    );

    // 2. Aare / Noord-Alpiene zijbeek (vanuit noordelijke Alpentoppen -> overgang bovenloop)
    const joinAareX = -56;
    const aarePts = sampleCubic(
      { x: -104, z: -48 },
      { x: -86, z: -36 },
      { x: -68, z: -22 },
      { x: joinAareX, z: self.getMainRiverZ(joinAareX) },
      20
    );

    // 3. Moezel (grote linker zijrivier in de middenloop)
    const joinMoezelX = -6;
    const moezelPts = sampleCubic(
      { x: -46, z: -64 },
      { x: -30, z: -46 },
      { x: -16, z: -32 },
      { x: joinMoezelX, z: self.getMainRiverZ(joinMoezelX) },
      24
    );

    // 4. Main (grote rechter zijrivier in de middenloop)
    const joinMainX = -22;
    const mainTribPts = sampleCubic(
      { x: -46, z: 62 },
      { x: -34, z: 46 },
      { x: -25, z: 24 },
      { x: joinMainX, z: self.getMainRiverZ(joinMainX) },
      24
    );

    this.tributaries = [
      {
        id: 'achterrijn',
        name: 'Achterrijn',
        pts: achterPts,
        startY: 46.0,
        endY: self.getRiverWaterY(joinAchterX),
        startW: 0.9,
        endW: 1.65,
        valleyW: 9.0
      },
      {
        id: 'aare',
        name: 'Aare',
        pts: aarePts,
        startY: 38.0,
        endY: self.getRiverWaterY(joinAareX),
        startW: 1.0,
        endW: 2.1,
        valleyW: 11.5
      },
      {
        id: 'moezel',
        name: 'Moezel',
        pts: moezelPts,
        startY: 16.5,
        endY: self.getRiverWaterY(joinMoezelX),
        startW: 1.35,
        endW: 2.75,
        valleyW: 14.0
      },
      {
        id: 'main',
        name: 'Main',
        pts: mainTribPts,
        startY: 17.5,
        endY: self.getRiverWaterY(joinMainX),
        startW: 1.35,
        endW: 2.8,
        valleyW: 14.5
      }
    ];

    // 5. Hoefijzermeer (afgesneden oude meander naast de middenloop rond x = 26, z = -27)
    const oxPts = [];
    const oxSteps = 22;
    for (let i = 0; i <= oxSteps; i++) {
      const a = N.lerp(-Math.PI * 0.86, Math.PI * 0.86, i / oxSteps);
      oxPts.push({
        x: 26.0 + Math.sin(a) * 10.5,
        z: -24.5 - Math.cos(a) * 10.2
      });
    }
    this.oxbow = {
      pts: oxPts,
      waterY: self.getRiverWaterY(26.0) - 0.12,
      halfWidth: 2.35
    };

    // 6. Delta-armen (Benedenloop in Nederland: splitsingen naar de Noordzee)
    const split1X = 56;
    const split1Z = self.getMainRiverZ(split1X);
    // Noordelijke hoofdtak: Nederrijn / Lek
    const lekPts = sampleCubic(
      { x: split1X, z: split1Z },
      { x: 72, z: -9 },
      { x: 90, z: -18 },
      { x: 115, z: -16 },
      24
    );
    // Noord-noordelijke tak: IJssel / noordelijke delta-arm
    const ijsselPts = sampleCubic(
      { x: 72, z: -10.5 },
      { x: 84, z: -24 },
      { x: 96, z: -34 },
      { x: 112, z: -39 },
      18
    );
    // Zuidelijke delta-arm (Maas-Waal vertakking)
    const zuidArmX = 76;
    const zuidArmPts = sampleCubic(
      { x: zuidArmX, z: self.getMainRiverZ(zuidArmX) },
      { x: 89, z: 16 },
      { x: 100, z: 24 },
      { x: 115, z: 28 },
      20
    );
    // Midden-delta zijtakje tussen Waal en Lek
    const midDeltaPts = sampleCubic(
      { x: 86, z: self.getMainRiverZ(86) },
      { x: 95, z: 2 },
      { x: 103, z: -4 },
      { x: 114, z: -5 },
      14
    );
    // Extra kleine waaier-geul bij de Waalmonding
    const southDelta2Pts = sampleCubic(
      { x: 91, z: self.getMainRiverZ(91) },
      { x: 98, z: 12 },
      { x: 105, z: 15 },
      { x: 114, z: 16 },
      12
    );

    this.deltaBranches = [
      { id: 'lek', name: 'Nederrijn / Lek', pts: lekPts, startW: 3.1, endW: 4.5 },
      { id: 'ijssel', name: 'IJssel-arm', pts: ijsselPts, startW: 2.1, endW: 3.2 },
      { id: 'zuid', name: 'Zuidelijke delta-arm', pts: zuidArmPts, startW: 2.8, endW: 4.4 },
      { id: 'mid-delta', name: 'Midden-delta geul', pts: midDeltaPts, startW: 2.1, endW: 3.0 },
      { id: 'zuid-2', name: 'Waal-mondingsgeul', pts: southDelta2Pts, startW: 1.9, endW: 2.8 }
    ];
  };

  /**
   * Geeft de kustlijn X op positie Z (voor mooie natuurlijke delta-lobben en kustboog).
   */
  RhineTerrain.prototype.getCoastlineX = function (z) {
    // Delta steekt als een zachte waaier uit rond z = [-26 .. +28]
    const deltaProtrusion = 10.5 * Math.exp(-Math.pow((z - 1) / 34.0, 2));
    const wave = Math.sin(z * 0.065) * 2.2 + Math.cos(z * 0.11 + 0.8) * 1.4;
    return X_COAST + deltaProtrusion + wave;
  };

  /**
   * Berekent exacte terreinhoogte en landschapskenmerken op elk (x, z) punt.
   */
  RhineTerrain.prototype.sampleSurface = function (x, z) {
    const mainZ = this.getMainRiverZ(x);
    const riverY = this.getRiverWaterY(x);
    const halfW = this.getMainRiverHalfWidth(x);
    const distMain = Math.abs(z - mainZ);

    // 1. Macro-hoogteprofiel van Alpen (-X) -> Heuvelland (0) -> Nederlands laagland (+X)
    const alpineT = 1.0 - N.smootherstep(-132, -36, x);     // 1 in de Alpen, 0 in Duitsland
    const hillT = N.smoothstep(-58, -18, x) * (1.0 - N.smootherstep(32, 64, x)); // 1 in middenloop
    const lowlandT = N.smootherstep(38, 66, x);             // 1 in Nederland

    // Waterscheidingskam aan noord- (-Z) en zuidzijde (+Z)
    const ridgeL = this.getWatershedZ(x, -1);
    const ridgeR = this.getWatershedZ(x, +1);

    // Afstand tot dichtstbijzijnde waterscheidingsflank (voor komvormig stroomgebied)
    const normZ = z < 0 ? z / ridgeL : z / ridgeR; // 0 in midden, 1 op waterscheiding, >1 erbuiten

    // Basishelling richting de waterscheiding: hoog op de kam, dalend zowel naar binnen als naar buiten!
    let basinSlope = 0;
    if (normZ <= 1.0) {
      // Binnen het stroomgebied: vloeiende opbouw richting waterscheiding
      const up = Math.pow(N.clamp(normZ, 0, 1), 1.55);
      basinSlope = up * (alpineT * 24.0 + hillT * 19.5 + lowlandT * 1.6);
    } else {
      // Buiten de waterscheiding: daalt weer af naar aangrenzende stroomgebieden!
      const over = N.clamp((normZ - 1.0) / 0.42, 0, 1);
      const ridgeH = alpineT * 24.0 + hillT * 19.5 + lowlandT * 1.6;
      basinSlope = ridgeH * (1.0 - 0.52 * N.smoothstep(0, 1, over));
    }

    // Extra hoge Alpiene achterwand (Gotthardmassief) rond x = -132..-110
    const backWall = (1.0 - N.smoothstep(-138, -104, x)) * 18.0;

    // 2. Procedurele gebergte- en heuveltextuur
    const alpineRidge = N.ridge2D(x * 0.028 + 3.2, z * 0.028 - 1.7, 4);
    const alpineDetail = N.ridge2D(x * 0.072 - 5.1, z * 0.072 + 2.4, 3);
    const hillRoll = N.fbm2D(x * 0.024 + 1.4, z * 0.024 + 6.2, 4);
    const micro = N.fbm2D(x * 0.09, z * 0.09, 2);

    // Bergtoppen in de Alpen (pieken tot ca. Y = 68-74)
    const mountainNoise =
      (alpineRidge * 26.0 + alpineDetail * 6.5) * alpineT * (0.45 + 0.55 * N.smoothstep(6, 36, distMain));
    // Glooiende beboste heuvels in het Duitse middelgebergte
    const hillNoise =
      (hillRoll * 6.2 + micro * 1.1) * hillT * N.smoothstep(5, 22, distMain);
    // Zeer vlak Nederlands polder- en rivierlandschap
    const lowlandNoise = (hillRoll * 0.35 + micro * 0.12) * lowlandT;

    // Basis landhoogte voor rivier-insnijding
    let y = riverY + 1.8 * (1.0 - lowlandT) + 1.15 * lowlandT + basinSlope + backWall + mountainNoise + hillNoise + lowlandNoise;

    // Puinwaaier (Alluvial fan) aan de voet van de Alpen rond x = -48, z = mainZ(-48)
    const fanDx = (x + 48) / 14.0;
    const fanDz = (z - this.getMainRiverZ(-48)) / 17.0;
    const fanWeight = Math.exp(-(fanDx * fanDx + fanDz * fanDz));
    y += fanWeight * 2.2 * N.smoothstep(halfW + 1.2, halfW + 7.0, distMain);

    // 3. Dal- en rivierbedding insnijden voor de hoofdrivier
    // V-dal in bovenloop -> brede riviervlakte in middenloop -> vlakke uiterwaarden + oeverwallen in benedenloop
    const valleyHalfW = N.lerp(13.5, 29.0, N.smoothstep(-85, 20, x));
    let valleyFactor = 1.0 - N.smoothstep(halfW * 0.85, valleyHalfW, distMain);

    // In de bovenloop: scherp V-profiel; in midden/benedenloop: vlakke dalbodem (uiterwaard)
    const vShape = Math.pow(N.clamp((distMain - halfW) / Math.max(1, valleyHalfW - halfW), 0, 1), 1.0);
    const flatFloorY = riverY + (alpineT * vShape * 16.5) + (1.0 - alpineT) * (0.95 + 1.45 * N.smoothstep(halfW + 1.5, valleyHalfW, distMain));

    if (distMain < valleyHalfW && x < 112) {
      y = N.lerp(y, Math.min(y, flatFloorY), valleyFactor * (0.86 + 0.14 * lowlandT));
    }

    // Oeverwallen & winterdijken in de benedenloop (x = 46..98)
    let isLevee = 0;
    let isPointBar = 0;
    let isCutBank = 0;

    if (x > 44 && x < 100) {
      const leveeEnv = N.smoothstep(44, 56, x) * (1.0 - N.smoothstep(90, 102, x));
      // Subtiele oeverwal + winterdijk op ~9.5 units vanaf middenlijn (uiterwaard ertussen!)
      const dikeBump = Math.exp(-Math.pow((distMain - (halfW + 5.2)) / 2.2, 2)) * 1.15 * leveeEnv;
      const oeverwalBump = Math.exp(-Math.pow((distMain - (halfW + 1.8)) / 2.4, 2)) * 0.45 * leveeEnv;
      // Komgrond iets lager achter de dijk
      const komDip = N.smoothstep(halfW + 8.5, halfW + 16.0, distMain) * (1.0 - N.smoothstep(26, 44, distMain)) * 0.55 * leveeEnv;
      y += dikeBump + oeverwalBump - komDip;
      isLevee = dikeBump / 1.15;
    }

    // Stootoever (steile buitenbocht) vs Glij-oever (zandige binnenbocht) in de middenloop
    if (x > -34 && x < 46) {
      const curv = this.getMainRiverCurvature(x);
      const bendStrength = N.clamp(Math.abs(curv) * 14.0, 0, 1);
      // Buitenbocht ligt aan de kant tegenover het teken van de kromming
      const sideSign = z >= mainZ ? 1 : -1;
      const isOuter = (curv * sideSign) < 0;
      if (bendStrength > 0.12 && distMain > halfW * 0.65 && distMain < halfW + 6.5) {
        if (isOuter) {
          // Steilere oeverwand aan de buitenbocht
          isCutBank = bendStrength * (1.0 - N.smoothstep(halfW + 0.6, halfW + 4.8, distMain));
          y += isCutBank * 1.35;
        } else {
          // Flauwe zandbank (glij-oever) aan de binnenbocht
          isPointBar = bendStrength * (1.0 - N.smoothstep(halfW * 0.7, halfW + 4.4, distMain));
          y = N.lerp(y, riverY + 0.28, isPointBar * 0.78);
        }
      }
    }

    // Hoofdgeul zelf uitgraven onder waterniveau
    let inChannel = 0;
    if (x >= X_SOURCE - 3 && x <= 116) {
      const sourceFade = N.smoothstep(X_SOURCE - 4, X_SOURCE + 4, x);
      const bankW = halfW + 1.8;
      if (distMain < bankW) {
        const chT = 1.0 - N.smoothstep(halfW * 0.55, bankW, distMain);
        const bedDepth = N.lerp(1.4, 2.35, N.smoothstep(-100, 80, x));
        const bedY = riverY - bedDepth;
        y = N.lerp(y, bedY, chT * sourceFade);
        inChannel = Math.max(inChannel, chT * sourceFade);
      }
    }

    // 4. Zijrivieren (Achterrijn, Aare, Moezel, Main) uitgraven in het terrein
    for (let i = 0; i < this.tributaries.length; i++) {
      const trib = this.tributaries[i];
      const res = N.distToPolyline2D(x, z, trib.pts);
      if (res.dist < trib.valleyW) {
        const tribWaterY = N.lerp(trib.startY, trib.endY, Math.pow(res.u, 0.85));
        const tribW = N.lerp(trib.startW, trib.endW, res.u);
        const startFade = N.smoothstep(0.0, 0.08, res.u);

        // Zacht zijdal
        const vT = (1.0 - N.smoothstep(tribW, trib.valleyW, res.dist)) * startFade;
        const valleyFloor = tribWaterY + 1.2 + (res.dist / trib.valleyW) * 5.0;
        y = N.lerp(y, Math.min(y, valleyFloor), vT * 0.72);

        // Watergeul van de zijrivier
        if (res.dist < tribW + 1.5) {
          const cT = (1.0 - N.smoothstep(tribW * 0.5, tribW + 1.5, res.dist)) * startFade;
          y = N.lerp(y, tribWaterY - 1.35, cT);
          inChannel = Math.max(inChannel, cT);
        }
      }
    }

    // 5. Hoefijzermeer (afgesneden meander) uitgraven in de middenloop
    let inOxbow = 0;
    if (x > 10 && x < 42 && z < -8 && z > -42) {
      const oxRes = N.distToPolyline2D(x, z, this.oxbow.pts);
      if (oxRes.dist < this.oxbow.halfWidth + 2.8) {
        const oT = 1.0 - N.smoothstep(this.oxbow.halfWidth * 0.52, this.oxbow.halfWidth + 2.4, oxRes.dist);
        y = N.lerp(y, this.oxbow.waterY - 1.1, oT);
        inOxbow = oT;
      }
    }

    // 6. Delta-armen in de benedenloop (Nederrijn/Lek, IJssel, zuidelijke armen)
    for (let i = 0; i < this.deltaBranches.length; i++) {
      const br = this.deltaBranches[i];
      if (x < 50) continue;
      const res = N.distToPolyline2D(x, z, br.pts);
      const bw = N.lerp(br.startW, br.endW, res.u);
      if (res.dist < bw + 3.2) {
        const brWaterY = this.getRiverWaterY(res.cx);
        const bT = 1.0 - N.smoothstep(bw * 0.52, bw + 2.4, res.dist);
        y = N.lerp(y, brWaterY - 1.85, bT);
        inChannel = Math.max(inChannel, bT);
      }
    }

    // 7. Overgang naar de Noordzee (kustlijn & ondiepe zeebodem met zandbanken)
    const coastX = this.getCoastlineX(z);
    const seaDist = x - coastX;
    let isCoastSand = 0;
    if (seaDist > -8.0) {
      const coastBlend = N.smoothstep(-6.0, 4.5, seaDist);
      const seaFloorY = -0.35 - Math.max(0, seaDist) * 0.24 - Math.max(0, seaDist) * Math.max(0, seaDist) * 0.0018;
      // Ondiepe zandbanken voor de delta
      const deltaBar = Math.exp(-Math.pow((seaDist - 7.0) / 8.5, 2)) * Math.exp(-Math.pow(z / 38, 2)) * 1.15;
      const targetSeaY = Math.max(-8.2, seaFloorY + deltaBar);
      y = N.lerp(y, targetSeaY, coastBlend);

      // Kustzand / delta-stranden
      if (seaDist > -5.5 && seaDist < 5.0 && y > -0.6 && y < 2.4) {
        isCoastSand = 1.0 - Math.abs(seaDist) / 5.5;
      }
    }

    return {
      y: y,
      riverY: riverY,
      distMain: distMain,
      alpineT: alpineT,
      hillT: hillT,
      lowlandT: lowlandT,
      inChannel: inChannel,
      inOxbow: inOxbow,
      isPointBar: isPointBar,
      isCutBank: isCutBank,
      isLevee: isLevee,
      isCoastSand: isCoastSand,
      fanWeight: fanWeight,
      normZ: normZ,
      coastX: coastX
    };
  };

  /**
   * Snelle terreinhoogte-opvraging voor hotspots, vegetatie, deeltjes en camera.
   */
  RhineTerrain.prototype.getElevationAt = function (x, z) {
    return this.sampleSurface(x, z).y;
  };

  // =========================================================================
  // 2. Bouw van de 3D-terreinmesh & vertex-kleuring
  // =========================================================================

  RhineTerrain.prototype._buildTerrainMesh = function () {
    const geom = new THREE.PlaneGeometry(X_MAX - X_MIN, Z_MAX - Z_MIN, NX, NZ);
    geom.rotateX(-Math.PI / 2);

    const pos = geom.attributes.position;
    const count = pos.count;
    const colors = new Float32Array(count * 3);
    const meta = new Array(count);

    for (let i = 0; i < count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const s = this.sampleSurface(x, z);
      pos.setY(i, s.y);
      meta[i] = s;
    }

    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.computeVertexNormals();

    this._terrainMeta = meta;
    this._terrainGeom = geom;

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.90,
      metalness: 0.02,
      bumpMap: this.textures.terrainBump,
      bumpScale: 0.28,
      flatShading: false
    });

    this.mesh = new THREE.Mesh(geom, mat);
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = true;
    this.group.add(this.mesh);
  };

  /**
   * Kleurt het terrein op basis van hoogte, hellingshoek, rivierzone én actuele seizoenssneeuwgrens!
   */
  RhineTerrain.prototype.updateSeason = function (monthFloat) {
    const months = global.RHINE_DATA.MONTHS;
    const m = ((monthFloat % 12) + 12) % 12;
    const i0 = Math.floor(m);
    const i1 = (i0 + 1) % 12;
    const frac = m - i0;
    const snowLine = N.lerp(months[i0].snowLine, months[i1].snowLine, frac);

    if (Math.abs(snowLine - this.currentSnowLine) < 0.08 && this._coloredOnce) {
      return;
    }
    this.currentSnowLine = snowLine;
    this._coloredOnce = true;

    const pos = this._terrainGeom.attributes.position;
    const norm = this._terrainGeom.attributes.normal;
    const col = this._terrainGeom.attributes.color;
    const meta = this._terrainMeta;
    const count = pos.count;

    // Kleurenpalet (rijk, diep en natuurlijk museum-reliëf)
    const cSnow = new THREE.Color(0xf4f7fa);
    const cAlpineRock = new THREE.Color(0x52565b);
    const cAlpineDark = new THREE.Color(0x3a3e43);
    const cAlpineGrass = new THREE.Color(0x46663a);
    const cHillForest = new THREE.Color(0x2e5332);
    const cHillMeadow = new THREE.Color(0x496f3c);
    const cLowlandGrass = new THREE.Color(0x436a3b);
    const cKomgrond = new THREE.Color(0x325434);
    const cSand = new THREE.Color(0xd2b884);
    const cGravel = new THREE.Color(0x8e897d);
    const cRiverBed = new THREE.Color(0x4d5f60);
    const cSeaBed = new THREE.Color(0x1f4b63);
    const cTmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ny = norm.getY(i); // 1 = vlak, <0.7 = steile rotswand
      const s = meta[i];

      const nVar = N.noise2D(x * 0.06, z * 0.06) * 0.5 + 0.5;

      // Basis-landschapskleur per zone (Bovenloop / Middenloop / Benedenloop)
      if (s.alpineT > 0.05) {
        cTmp.copy(cAlpineGrass).lerp(cHillForest, 1.0 - s.alpineT);
        // Rots op hogere of steile delen van de Alpen
        const rockFactor = N.clamp(
          N.smoothstep(21, 34, y) * 0.85 + N.smoothstep(0.84, 0.58, ny) * 0.95,
          0,
          1
        );
        cTmp.lerp(nVar > 0.5 ? cAlpineRock : cAlpineDark, rockFactor * s.alpineT);

        // Dynamische sneeuwgrens in de Alpen (verandert met de seizoensschuif!)
        const localSnowLine = snowLine + (nVar - 0.5) * 6.0 + (1.0 - ny) * 9.5;
        const snowFactor = N.smoothstep(localSnowLine - 2.5, localSnowLine + 5.5, y) * N.smoothstep(0.45, 0.72, ny);
        if (snowFactor > 0.01) {
          cTmp.lerp(cSnow, snowFactor * N.smoothstep(-30, -68, x));
        }
      } else {
        // Middenloop & Benedenloop groen
        const meadowBlend = N.smoothstep(0.35, 0.75, nVar);
        cTmp.copy(cHillForest).lerp(cHillMeadow, meadowBlend);
        if (s.lowlandT > 0.01) {
          const lowCol = cLowlandGrass.clone().lerp(cKomgrond, N.smoothstep(0.25, 0.75, Math.sin(x * 0.14) * Math.cos(z * 0.12) * 0.5 + 0.5) * 0.45);
          cTmp.lerp(lowCol, s.lowlandT);
        }
      }

      // Steile rotswand in nauwe kloven (bijv. Loreley / V-dal)
      if (ny < 0.74 && x < 28) {
        cTmp.lerp(cAlpineRock, N.smoothstep(0.74, 0.52, ny) * 0.65);
      }

      // Puinwaaier (grof grind aan de bergvoet)
      if (s.fanWeight > 0.25 && s.distMain < 14) {
        cTmp.lerp(cGravel, N.smoothstep(0.25, 0.75, s.fanWeight) * 0.68);
      }

      // Glij-oever (zandbank in de binnenbocht van meanders)
      if (s.isPointBar > 0.08) {
        cTmp.lerp(cSand, N.clamp(s.isPointBar * 1.15, 0, 0.92));
      }

      // Steile stootoever (blootgelegde bruin-grijze aarde)
      if (s.isCutBank > 0.15) {
        cTmp.lerp(cGravel, N.clamp(s.isCutBank * 0.7, 0, 0.65));
      }

      // Dijken / oeverwallen in de benedenloop (iets lichter warm grasgroen)
      if (s.isLevee > 0.18) {
        cTmp.lerp(cHillMeadow, s.isLevee * 0.5);
      }

      // Delta-eilanden & kuststranden (warm zand & slib)
      if (s.isCoastSand > 0.05) {
        cTmp.lerp(cSand, N.clamp(s.isCoastSand * 0.95, 0, 0.92));
      }

      // Rivierbedding & hoefijzermeer bodem
      const channelMix = Math.max(s.inChannel, s.inOxbow);
      if (channelMix > 0.05) {
        const bedCol = x < -35 ? cGravel : (x > 75 ? cSand : cRiverBed);
        cTmp.lerp(bedCol, N.clamp(channelMix * 0.85, 0, 0.9));
      }

      // Ondiepe Noordzeebodem
      if (y < SEA_Y - 0.15 && x > s.coastX - 4) {
        const seaT = N.smoothstep(SEA_Y - 0.15, -5.5, y);
        cTmp.lerp(cSeaBed, seaT * 0.92);
      }

      col.setXYZ(i, cTmp.r, cTmp.g, cTmp.b);
    }

    col.needsUpdate = true;
  };

  // =========================================================================
  // 3. Geologische dwarsdoorsnede-wanden (zoals een museum-maquette!)
  // =========================================================================

  RhineTerrain.prototype._buildGeologicalSkirt = function () {
    const skirtGroup = new THREE.Group();
    const layers = 6; // Verticale onderverdeling voor duidelijke gesteentelagen

    // Kleur van geologische lagen (van oud hard moedergesteente naar jong riviersediment)
    const cBedrock = new THREE.Color(0x4f565d);
    const cLimestone = new THREE.Color(0x7c7e79);
    const cSandstone = new THREE.Color(0xa68d65);
    const cAlluvium = new THREE.Color(0xc2ae82);
    const cClay = new THREE.Color(0x6d6959);
    const cTopSoil = new THREE.Color(0x4c5842);

    function sampleStrataColor(x, y, topY) {
      const depth = topY - y;
      const warp = Math.sin(x * 0.045) * 1.4 + N.noise2D(x * 0.03, y * 0.05) * 1.2;
      const d = depth + warp;
      // In de benedenloop (Nederland) is het sedimentpakket veel dikker!
      const sedBoost = N.smoothstep(10, 95, x) * 5.0;

      if (depth < 1.1) return cTopSoil;
      if (d < 4.5 + sedBoost * 0.6) return x > 35 ? cAlluvium : cSandstone;
      if (d < 9.5 + sedBoost) return x > 45 ? cClay : cLimestone;
      if (d < 16.0) return cSandstone;
      return cBedrock;
    }

    function createSideWall(samplePoints, flipWinding) {
      const segs = samplePoints.length - 1;
      const positions = [];
      const colors = [];
      const indices = [];

      for (let i = 0; i <= segs; i++) {
        const pt = samplePoints[i];
        const topY = pt.y;
        for (let j = 0; j <= layers; j++) {
          const frac = j / layers;
          const vy = N.lerp(topY, BASE_Y, frac);
          positions.push(pt.x, vy, pt.z);
          const c = sampleStrataColor(pt.x, vy, topY);
          // Subtiele verticale diepteschaduw
          const shade = N.lerp(1.0, 0.72, frac);
          colors.push(c.r * shade, c.g * shade, c.b * shade);
        }
      }

      const stride = layers + 1;
      for (let i = 0; i < segs; i++) {
        for (let j = 0; j < layers; j++) {
          const a = i * stride + j;
          const b = (i + 1) * stride + j;
          const c = (i + 1) * stride + (j + 1);
          const d = i * stride + (j + 1);
          if (flipWinding) {
            indices.push(a, c, b, a, d, c);
          } else {
            indices.push(a, b, c, a, c, d);
          }
        }
      }

      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geom.setIndex(indices);
      geom.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.02,
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.receiveShadow = true;
      skirtGroup.add(mesh);
    }

    // Verzamel randpunten exact van het terrein
    const frontPts = [];
    const backPts = [];
    for (let ix = 0; ix <= NX; ix++) {
      const x = N.lerp(X_MIN, X_MAX, ix / NX);
      frontPts.push({ x: x, z: Z_MAX, y: this.getElevationAt(x, Z_MAX) });
      backPts.push({ x: x, z: Z_MIN, y: this.getElevationAt(x, Z_MIN) });
    }

    const leftPts = [];
    const rightPts = [];
    for (let iz = 0; iz <= NZ; iz++) {
      const z = N.lerp(Z_MIN, Z_MAX, iz / NZ);
      leftPts.push({ x: X_MIN, z: z, y: this.getElevationAt(X_MIN, z) });
      rightPts.push({ x: X_MAX, z: z, y: this.getElevationAt(X_MAX, z) });
    }

    createSideWall(frontPts, false);
    createSideWall(backPts, true);
    createSideWall(leftPts, false);
    createSideWall(rightPts, true);

    // Solide onderplaat van het diorama
    const bottomGeom = new THREE.PlaneGeometry(X_MAX - X_MIN, Z_MAX - Z_MIN);
    bottomGeom.rotateX(Math.PI / 2);
    const bottomMesh = new THREE.Mesh(
      bottomGeom,
      new THREE.MeshStandardMaterial({ color: 0x2f363c, roughness: 0.95 })
    );
    bottomMesh.position.y = BASE_Y;
    skirtGroup.add(bottomMesh);

    this.group.add(skirtGroup);
  };

  /**
   * Geeft realistische meetwaarden langs de Rijn op basis van genormaliseerde positie u (0 = Alpen .. 1 = Noordzee).
   */
  RhineTerrain.prototype.getMetricsAtProgress = function (u, monthFloat) {
    const t = N.clamp(u, 0, 1);
    const x = N.lerp(X_SOURCE, 112, t);
    const km = Math.round(t * 1233);

    // Hoogte in echte meters (2.345 m in Alpen -> 0 m bij Noordzee)
    const elevM = Math.round(2345 * Math.pow(1.0 - t, 3.15));

    // Verhang in m/km
    let slopeMPerKm;
    let zoneName;
    let speedMs;
    let processLabel;
    let sedimentLabel;

    if (x < X_BOVEN_END) {
      zoneName = 'Bovenloop (Alpen)';
      const zt = N.clamp((x - X_SOURCE) / (X_BOVEN_END - X_SOURCE), 0, 1);
      slopeMPerKm = N.lerp(18.5, 2.2, Math.pow(zt, 0.7));
      speedMs = N.lerp(3.4, 2.1, zt);
      processLabel = 'Diepte-erosie';
      sedimentLabel = 'Keien & grof grind';
    } else if (x < X_MIDDEN_END) {
      zoneName = 'Middenloop (Duitsland)';
      const zt = N.clamp((x - X_BOVEN_END) / (X_MIDDEN_END - X_BOVEN_END), 0, 1);
      slopeMPerKm = N.lerp(0.85, 0.18, zt);
      speedMs = N.lerp(1.9, 1.25, zt);
      processLabel = 'Erosie & sedimentatie';
      sedimentLabel = 'Grind & rivierzand';
    } else {
      zoneName = 'Benedenloop (Nederland)';
      const zt = N.clamp((x - X_MIDDEN_END) / (112 - X_MIDDEN_END), 0, 1);
      slopeMPerKm = N.lerp(0.11, 0.02, zt);
      speedMs = N.lerp(1.1, 0.45, zt);
      processLabel = 'Sedimentatie (delta)';
      sedimentLabel = 'Fijn zand, klei & slib';
    }

    // Debiet afhankelijk van seizoen én afstand (groeit door zijrivieren!)
    const months = global.RHINE_DATA.MONTHS;
    const mf = ((monthFloat % 12) + 12) % 12;
    const i0 = Math.floor(mf);
    const i1 = (i0 + 1) % 12;
    const baseDischarge = N.lerp(months[i0].discharge, months[i1].discharge, mf - i0);
    const discharge = Math.round(baseDischarge * N.lerp(0.08, 1.0, Math.pow(t, 0.75)));

    return {
      x: x,
      z: this.getMainRiverZ(x),
      y: this.getRiverWaterY(x),
      km: km,
      elevM: elevM,
      slopeStr: slopeMPerKm >= 1.0 ? slopeMPerKm.toFixed(1).replace('.', ',') + ' m/km' : Math.round(slopeMPerKm * 100) + ' cm/km',
      speedStr: speedMs.toFixed(1).replace('.', ',') + ' m/s',
      zoneName: zoneName,
      processLabel: processLabel,
      sedimentLabel: sedimentLabel,
      discharge: discharge
    };
  };

  global.RhineTerrain = RhineTerrain;
})(window);
