/* ==========================================================================
   js/coastTerrain.js — Parametrisch 3D-kustlandschap met echte brandingsnis,
   overhangende klif, klifinstorting, brandingsplatform en terugwijkende kustlijn.

   TECHNISCHE OPZET:
   Een standaard 2D-heightmap (y = f(x, z)) kan geen echte overhang of holle
   brandingsnis vormen. Daarom wordt het hele kustlandschap opgebouwd als een
   doorlopend 3D-profielrooster (u, v):
     - v loopt langs de kustlijn (Z-as: -44 tot +44)
     - u loopt over een gevouwen dwarsprofiel:
       zeebodem -> brandingsplatform -> brandingsnis (insnijding in +X!)
       -> overhangende klifwand -> klifkruin -> heuvelachtig achterland.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.CoastNoise;

  // Wereldafmetingen (1 eenheid ≈ 3,2 meter in de werkelijkheid)
  const Z_MIN = -44;
  const Z_MAX = 44;
  const X_SEA_EDGE = -52;
  const X_LAND_EDGE = 46;
  const BOTTOM_Y = -9.5;

  const NZ = 92; // aantal segmenten langs de kust
  const NU = 56; // aantal segmenten over het dwarsprofiel

  // Drie realistische instortingssecties langs de kust tijdens Fase 4
  // Elke sectie heeft een eigen z-centrum, breedte, instortingstijdstip (binnen p=3..4) en diepte.
  const COLLAPSE_ZONES = [
    { id: 'center', zCenter: -1.5, halfWidth: 11.5, triggerStart: 3.12, triggerEnd: 3.42, retreatStep: 5.2 },
    { id: 'north',  zCenter: -21.0, halfWidth: 10.0, triggerStart: 3.36, triggerEnd: 3.66, retreatStep: 4.5 },
    { id: 'south',  zCenter: 18.5, halfWidth: 10.5, triggerStart: 3.52, triggerEnd: 3.82, retreatStep: 4.7 }
  ];

  function CoastTerrain(scene, textures) {
    this.scene = scene;
    this.textures = textures;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.lastProgress = -1;
    this.showRefLine = true;

    // 1. Hoofd-terreinmesh (zeebodem, platform, brandingsnis, klif, achterland)
    this._buildMainSurfaceMesh();

    // 2. Geologische doorsnede-zijwanden aan noord-, zuid- en achterkant
    this._buildSideWalls();

    // 3. Spanningsscheuren boven op de overhangende klif (zichtbaar in fase 3)
    this._buildTensionCracks();

    // 4. Natuurlijke kustvegetatie (helmgras & lage struikjes via InstancedMesh)
    this._buildVegetation();

    // 5. Subtiele ruimtelijke referentiepunten op het klifplateau (houten kustpaaltjes)
    this._buildCliffPosts();

    // 6. Restrotsen / keien op het brandingsplatform (zichtbaar na terugwijking)
    this._buildPlatformBoulders();

    // 7. Oorspronkelijke kustlijn-referentie in 3D + terugwijkingspijlen
    this._buildOriginalCoastReference();

    // Eerste opbouw in beginsituatie (0 jaar)
    this.update(0.0);
  }

  /**
   * Relatief rechte oorspronkelijke kustlijn (Fase 1) met hele lichte natuurlijke golving.
   */
  CoastTerrain.prototype.getInitialCoastX = function (z) {
    return (
      Math.sin(z * 0.065) * 0.85 +
      Math.cos(z * 0.14 + 0.5) * 0.42 +
      N.noise2D(z * 0.08, 1.7) * 0.55
    );
  };

  /**
   * Natuurlijke hoogte van het heuvelachtige achterland en de klifkruin op (x, z).
   */
  CoastTerrain.prototype.getLandElevation = function (x, z) {
    const broadHills = N.fbm2D(x * 0.032 + 2.4, z * 0.036 - 1.1, 4) * 5.6;
    const coastalRidge = Math.sin(z * 0.09 + 0.4) * 1.35 + Math.cos(z * 0.05) * 0.9;
    const inlandRise = N.smoothstep(2.0, 42.0, x) * 4.4;
    const fineDetail = N.noise2D(x * 0.14, z * 0.14) * 0.45;
    // Subtiel kustpad rond x = 21.5 (zachte ondiepe indrukking)
    const pathCenter = 21.5 + Math.sin(z * 0.08) * 2.2;
    const pathDist = Math.abs(x - pathCenter);
    const pathCut = (1.0 - N.smoothstep(0.6, 1.9, pathDist)) * 0.22;

    return 11.4 + broadHills + coastalRidge + inlandRise + fineDetail - pathCut;
  };

  /**
   * Berekent voor een gegeven kustpositie z en simulatievoortgang progress (0..6)
   * de volledige morfologische toestand van de klif:
   *   - initialX: waar de kust in fase 1 lag
   *   - footX: huidige positie van de klifvoet
   *   - topX: huidige positie van de klifbovenrand (kan in fase 3 over de nis hangen!)
   *   - notchDepth: horizontale diepte van de brandingsnis landinwaarts
   *   - notchHeight: verticale opening van de brandingsnis
   *   - retreat: totale landinwaartse terugwijking van de klifrand
   *   - collapseLocal: 0..1 of deze kustsectie in fase 4 is ingestort
   *   - freshFracture: 0..1 hoe vers/licht het nieuwe breukvlak is
   *   - cliffTopY: hoogte van de klifkruin op deze positie
   */
  CoastTerrain.prototype.getCliffStateAt = function (z, progress) {
    const p = N.clamp(progress, 0, 6);
    const initialX = this.getInitialCoastX(z);

    // Lichte natuurlijke variatie in gesteentehardheid langs de kust (differentiële erosie)
    const softness = 0.84 + 0.32 * (N.fbm2D(z * 0.075, 4.2, 3) * 0.5 + 0.5);

    // --- FASE 1 -> 2 -> 3: Groei van eerste erosiezone en diepe brandingsnis ---
    const phase2Erosion = N.smoothstep(1.0, 2.0, p);   // 0..1 in fase 2
    const phase3Notch = N.smoothstep(2.0, 3.0, p);     // 0..1 in fase 3

    // Eerste erosie (fase 2) + diepe brandingsnis (fase 3)
    const preCollapseNotch = (phase2Erosion * 1.45 + phase3Notch * 3.65) * softness;

    // --- FASE 4: Instorting van de drie overhangende kustsecties ---
    let collapseFactor = 0.0;
    let phase4Retreat = 0.0;

    for (let i = 0; i < COLLAPSE_ZONES.length; i++) {
      const zone = COLLAPSE_ZONES[i];
      const dz = Math.abs(z - zone.zCenter);
      // Zachte maar duidelijke rand van elke instortingssectie
      const spatialWeight = 1.0 - N.smoothstep(zone.halfWidth * 0.62, zone.halfWidth, dz);
      if (spatialWeight > 0.001) {
        const localCollapse = N.smoothstep(zone.triggerStart, zone.triggerEnd, p);
        const w = spatialWeight * localCollapse;
        if (w > collapseFactor) collapseFactor = w;
        phase4Retreat += zone.retreatStep * w;
      }
    }

    // Ook tussen de hoofdsecties schuift de klif in fase 4 laat iets mee terug (afbrokkeling randen)
    const secondarySlump = N.smoothstep(3.55, 4.0, p) * 2.1 * softness;
    const retreatAfterPhase4 = Math.max(phase4Retreat, secondarySlump);

    // --- FASE 5 -> 6: Meerdere cycli over duizenden jaren -> grote terugwijking ---
    // In fase 5 blijft de klif vrijwel gelijk terwijl het puin wordt afgevoerd,
    // met een kleine nawerking aan het eind van fase 5.
    const phase5Finish = N.smoothstep(4.65, 5.0, p) * 1.15 * softness;

    // In fase 6 wijkt de gehele kustlijn ver landinwaarts terug (herhaalde cycli)
    // met natuurlijke inhammen (zachtere lagen) en lichte vooruitstekende kapen (hardere lagen).
    const phase6Progress = N.smoothstep(5.0, 6.0, p);
    const embayment = (Math.sin(z * 0.11 + 0.6) * 0.5 + 0.5) * 2.4 +
                      N.fbm2D(z * 0.09, 9.1, 3) * 1.8;
    const phase6Retreat = phase6Progress * (9.2 * softness + embayment);

    const totalRetreat = retreatAfterPhase4 + phase5Finish + phase6Retreat;

    // Berekening van huidige brandingsnis-diepte:
    // - In fase 2 & 3 groeit de nis diep onder de overhang.
    // - In fase 4 verdwijnt de oude overhangende nis waar de klif instort.
    // - In fase 5 begint onderaan de nieuwe klif heel licht nieuwe golfslagerosie.
    // - In fase 6 vormt zich aan de nieuwe teruggeweken klif weer een nieuwe brandingsnis (cyclisch!).
    const remainingOldNotch = preCollapseNotch * (1.0 - collapseFactor);
    const phase5NewErosion = N.smoothstep(4.35, 5.0, p) * 0.75 * softness;
    const phase6NewNotch = N.smoothstep(5.15, 6.0, p) * 2.15 * softness;
    const notchDepth = remainingOldNotch * (1.0 - N.smoothstep(4.0, 4.5, p)) +
                       phase5NewErosion + phase6NewNotch;

    const notchHeight = 2.6 + N.clamp(notchDepth * 0.28, 0, 1.45);

    // Klifvoet en klifbovenrand:
    // Tijdens fase 2-3 blijft topX op initialX (overhang!), terwijl de nis landinwaarts snijdt.
    // Zodra de klif instort (fase 4) en verder terugwijkt (fase 6), schuift topX landinwaarts mee.
    const footX = initialX + totalRetreat;
    const topX = initialX + totalRetreat;

    // Vers lichtgekleurd breukvlak in fase 4 (verweert geleidelijk weer in fase 5-6)
    const freshFracture = collapseFactor * (1.0 - N.smoothstep(4.5, 5.7, p) * 0.72);

    const cliffTopY = this.getLandElevation(topX + 1.0, z);

    return {
      initialX: initialX,
      footX: footX,
      topX: topX,
      notchDepth: notchDepth,
      notchHeight: notchHeight,
      retreat: totalRetreat,
      collapseLocal: collapseFactor,
      freshFracture: freshFracture,
      cliffTopY: cliffTopY,
      softness: softness
    };
  };

  /**
   * Geeft de gemiddelde kustterugwijking in meters (voor de meetbalk in de UI).
   */
  CoastTerrain.prototype.getRetreatMeters = function (progress) {
    let sum = 0;
    const samples = 11;
    for (let i = 0; i < samples; i++) {
      const z = N.lerp(-28, 28, i / (samples - 1));
      sum += this.getCliffStateAt(z, progress).retreat;
    }
    // 1 wereld-eenheid ≈ 3,2 meter
    return (sum / samples) * 3.2;
  };

  /**
   * Geeft de maximale brandingsnis-diepte in meters (voor de meetbalk in de UI).
   */
  CoastTerrain.prototype.getNotchMeters = function (progress) {
    const s = this.getCliffStateAt(-1.5, progress);
    return s.notchDepth * 1.15;
  };

  /**
   * Berekent een enkel 3D-punt (x, y, z) plus kleurtype op het gevouwen dwarsprofiel
   * voor kolom iz (z) en profielindex iu (0..NU).
   */
  CoastTerrain.prototype._sampleProfilePoint = function (iu, z, state, progress, outPos, outColor) {
    const footX = state.footX;
    const topX = state.topX;
    const initialX = state.initialX;
    const notchDepth = state.notchDepth;
    const notchHeight = state.notchHeight;
    const cliffTopY = state.cliffTopY;

    let x = 0;
    let y = 0;
    let r = 0.55;
    let g = 0.52;
    let b = 0.46;

    // -----------------------------------------------------------------------
    // SEGMENT A (iu 0..16): Zeebodem -> Brandingsplatform -> Klifvoet
    // -----------------------------------------------------------------------
    if (iu <= 16) {
      const t = iu / 16; // 0 = ver in zee, 1 = precies bij klifvoet

      // Tot aan initialX - 3 is het de oudere hellende zeebodem.
      // Tussen initialX - 2 en footX ligt het nieuw geërodeerde, vrij vlakke brandingsplatform!
      if (t <= 0.45) {
        // Diepere zeebodem tot aan de buitenrand van het platform
        const s = t / 0.45;
        const outerEdgeX = initialX - 6.0;
        x = N.lerp(X_SEA_EDGE, outerEdgeX, s);
        y = N.lerp(-6.8, -1.65, Math.pow(s, 0.85));
        y += N.fbm2D(x * 0.08, z * 0.08, 3) * 0.4;
      } else {
        // Ondiep kustprofiel & brandingsplatform tot aan de huidige klifvoet
        const s = (t - 0.45) / 0.55;
        const outerEdgeX = initialX - 6.0;
        x = N.lerp(outerEdgeX, footX, s);

        // Vlak licht hellend abrasieplatform net rond/onder zeeniveau (-1.65 tot +0.18)
        const platformSlope = N.lerp(-1.65, 0.16, Math.pow(s, 0.72));
        // Subtiele geërodeerde rotsrichels (bedding planes) op het platform
        const ridge = Math.sin(x * 1.15 + N.noise2D(x * 0.2, z * 0.2) * 2.0) * 0.09 * N.smoothstep(0.15, 0.85, s);
        const pebbleNoise = N.noise2D(x * 0.35, z * 0.35) * 0.12;
        y = platformSlope + ridge + pebbleNoise;
      }

      // Kleuring zeebodem / nat zand / blootliggend brandingsplatform
      const dryStrand = N.smoothstep(-0.35, 0.18, y);
      const isPlatform = N.smoothstep(initialX - 2.5, initialX + 1.2, x);
      // Diep zandig-grijs onder water -> warm vochtig zand/rots op brandingsplatform
      r = N.lerp(0.32, 0.56, dryStrand) - isPlatform * 0.04;
      g = N.lerp(0.35, 0.53, dryStrand) - isPlatform * 0.04;
      b = N.lerp(0.34, 0.45, dryStrand) - isPlatform * 0.03;

      // Subtiele donkere natte rotsrichels op het brandingsplatform
      const wetPatch = N.fbm2D(x * 0.25, z * 0.25, 3) * 0.06;
      r += wetPatch;
      g += wetPatch * 0.95;
      b += wetPatch * 0.85;
    }

    // -----------------------------------------------------------------------
    // SEGMENT B (iu 17..28): De Brandingsnis (echte 3D-uitholling in +X!)
    // -----------------------------------------------------------------------
    else if (iu <= 28) {
      const t = (iu - 16) / 12; // 0 = klifvoet (y=0.16), 1 = bovenrand nis / overhang (y=notchHeight)
      y = N.lerp(0.16, notchHeight, t);

      // Asymmetrische holle uitholling: diepst op golfslaghoogte (t ≈ 0.42),
      // met een scherp afgerond overhangend dak (t -> 1).
      const cavityShape = Math.pow(Math.sin(t * Math.PI), 0.92) * (1.0 + 0.18 * Math.sin(t * Math.PI * 2.0));
      const rockRough = N.fbm2D(z * 0.26, y * 0.65, 3) * (0.28 + notchDepth * 0.08);
      const baseSlope = t * 0.38; // lichte natuurlijke helling als er nog geen nis is

      x = footX + baseSlope + cavityShape * notchDepth + rockRough;

      // Kleuring: vochtige donkere brandingszone & diepe schaduw in de uitholling
      const shadowAO = N.clamp((cavityShape * notchDepth) / 3.6, 0, 1);
      const wetZone = 1.0 - N.smoothstep(0.6, 2.7, y);
      const erosionDarken = N.smoothstep(1.0, 2.0, progress) * 0.16 * wetZone;

      // Basale klei-/leisteenlaag (donkerder vochtig gesteente met duidelijke schaduw in de nis)
      r = 0.50 - wetZone * 0.11 - shadowAO * 0.28 - erosionDarken;
      g = 0.47 - wetZone * 0.10 - shadowAO * 0.27 - erosionDarken;
      b = 0.42 - wetZone * 0.09 - shadowAO * 0.23 - erosionDarken * 0.8;
    }

    // -----------------------------------------------------------------------
    // SEGMENT C (iu 29..39): Steile gelaagde Klifwand (met overhang in fase 3)
    // -----------------------------------------------------------------------
    else if (iu <= 39) {
      const t = (iu - 28) / 11; // 0 = dak van de nis, 1 = klifkruin
      y = N.lerp(notchHeight, cliffTopY, t);

      // Licht achterover hellende maar steile rotswand, met ruige sedimentrichels
      const wallSlope = Math.pow(t, 1.35) * 1.45;
      const strataLedge = Math.sin(y * 1.85 + N.noise2D(z * 0.08, y * 0.2) * 1.4) * 0.22;
      const rockCrag = N.fbm2D(z * 0.18 + 3.1, y * 0.32, 3) * 0.55;

      // Kleine overhang-lip aan de onderkant van de klifwand bij diepe nis
      const overhangLip = (1.0 - N.smoothstep(0.0, 0.35, t)) * Math.min(notchDepth * 0.14, 0.55);

      x = topX + 0.38 + wallSlope + strataLedge + rockCrag - overhangLip;

      // Horizontale gesteentelagen zichtbaar in vertexkleur (versterkt de procedurele textuur)
      const layerWave = Math.sin(y * 1.65 + N.noise2D(z * 0.06, 0.5) * 1.1);
      const limestoneBand = N.smoothstep(-0.2, 0.8, layerWave);
      const ochreBand = N.smoothstep(0.3, 0.95, Math.sin(y * 0.95 + 1.8));
      const topsoilMix = N.smoothstep(0.84, 1.0, t);

      // Basis gelaagde kalk-/zandsteenkleur
      r = 0.58 + limestoneBand * 0.14 + ochreBand * 0.06;
      g = 0.55 + limestoneBand * 0.13 + ochreBand * 0.03;
      b = 0.48 + limestoneBand * 0.11 - ochreBand * 0.03;

      // Vers breukvlak na instorting (fase 4): zichtbaar lichter, onverweerd gesteente
      if (state.freshFracture > 0.01) {
        const ff = state.freshFracture * (1.0 - topsoilMix);
        r = N.lerp(r, 0.78, ff * 0.55);
        g = N.lerp(g, 0.74, ff * 0.55);
        b = N.lerp(b, 0.65, ff * 0.55);
      }

      // Overgang naar bruine bodem & kustgras aan de bovenste rand
      r = N.lerp(r, 0.38, topsoilMix);
      g = N.lerp(g, 0.45, topsoilMix);
      b = N.lerp(b, 0.30, topsoilMix);
    }

    // -----------------------------------------------------------------------
    // SEGMENT D (iu 40..NU): Klifkruin & Heuvelachtig Kustplateau (achterland)
    // -----------------------------------------------------------------------
    else {
      const t = (iu - 39) / (NU - 39); // 0 = klifkruin, 1 = landrand X_LAND_EDGE
      const rimX = topX + 1.85;
      // Iets dichtere puntverdeling nabij de klifrand voor scherpe kruinvorm
      const easedT = Math.pow(t, 1.25);
      x = N.lerp(rimX, X_LAND_EDGE, easedT);
      y = this.getLandElevation(x, z);

      // Zachte afronding vlak bij de klifkruin
      const rimBlend = N.smoothstep(0.0, 0.08, t);
      y = N.lerp(cliffTopY, y, rimBlend);

      // Natuurlijk gedempt kustgras, duinheide en subtiel zandpad
      const grassNoise = N.fbm2D(x * 0.09, z * 0.09, 4);
      const dryPatch = N.smoothstep(0.15, 0.6, grassNoise);
      const edgeDry = 1.0 - N.smoothstep(0.0, 0.12, t);

      // Gedempt salie-/olijfgroen met natuurlijke zandige/heide accenten
      r = 0.36 + dryPatch * 0.14 + edgeDry * 0.10;
      g = 0.45 + dryPatch * 0.08 + edgeDry * 0.04;
      b = 0.29 + dryPatch * 0.05 + edgeDry * 0.04;

      // Subtiel wandel-/kustpad rond x = 21.5 als ruimtelijk herkenningspunt
      const pathCenter = 21.5 + Math.sin(z * 0.08) * 2.2;
      const pathDist = Math.abs(x - pathCenter);
      const onPath = 1.0 - N.smoothstep(0.45, 1.35, pathDist);
      if (onPath > 0.01) {
        r = N.lerp(r, 0.64, onPath * 0.72);
        g = N.lerp(g, 0.59, onPath * 0.72);
        b = N.lerp(b, 0.47, onPath * 0.72);
      }
    }

    outPos[0] = x;
    outPos[1] = y;
    outPos[2] = z;

    outColor[0] = N.clamp(r, 0.12, 0.92);
    outColor[1] = N.clamp(g, 0.12, 0.92);
    outColor[2] = N.clamp(b, 0.12, 0.92);
  };

  /**
   * Bouwt de hoofd-BufferGeometry van het 3D-kustlandschap.
   */
  CoastTerrain.prototype._buildMainSurfaceMesh = function () {
    const cols = NZ + 1;
    const rows = NU + 1;
    const vertCount = cols * rows;

    const positions = new Float32Array(vertCount * 3);
    const colors = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);

    // UV-coördinaten: U langs de kust, V langs het dwarsprofiel
    for (let iz = 0; iz <= NZ; iz++) {
      const u = iz / NZ;
      for (let iu = 0; iu <= NU; iu++) {
        const v = iu / NU;
        const idx = (iz * rows + iu) * 2;
        uvs[idx] = u * 2.2;
        uvs[idx + 1] = v * 2.5;
      }
    }

    // Driehoeksindices met naar buiten/boven gerichte normalen (+Y op plateau, -X op klifwand)
    const indices = [];
    for (let iz = 0; iz < NZ; iz++) {
      for (let iu = 0; iu < NU; iu++) {
        const a = iz * rows + iu;
        const b = (iz + 1) * rows + iu;
        const c = (iz + 1) * rows + (iu + 1);
        const d = iz * rows + (iu + 1);
        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geom.setIndex(indices);

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.textures.cliffMap,
      bumpMap: this.textures.cliffBumpMap,
      bumpScale: 0.34,
      roughness: 0.88,
      metalness: 0.02
    });

    this.surfaceGeom = geom;
    this.surfaceMesh = new THREE.Mesh(geom, mat);
    this.surfaceMesh.castShadow = true;
    this.surfaceMesh.receiveShadow = true;
    this.group.add(this.surfaceMesh);
  };

  /**
   * Bouwt de geologische doorsnede-wanden aan de twee kopse kanten (Z_MIN en Z_MAX)
   * en de achterwand (X_LAND_EDGE), zodat het landschap een massief 3D-blok vormt
   * met zichtbare ondergrondse gesteentelagen.
   */
  CoastTerrain.prototype._buildSideWalls = function () {
    const profileCount = NU + 1;

    // Hulpfunctie voor een kopse doorsnede-wand (noord of zuid)
    const createCapWall = (flipWinding) => {
      const positions = new Float32Array(profileCount * 2 * 3);
      const colors = new Float32Array(profileCount * 2 * 3);
      const indices = [];

      for (let iu = 0; iu < NU; iu++) {
        const topA = iu * 2;
        const botA = iu * 2 + 1;
        const topB = (iu + 1) * 2;
        const botB = (iu + 1) * 2 + 1;
        if (flipWinding) {
          indices.push(topA, botA, topB);
          indices.push(topB, botA, botB);
        } else {
          indices.push(topA, topB, botA);
          indices.push(topB, botB, botA);
        }
      }

      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geom.setIndex(indices);

      const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.0,
        side: THREE.DoubleSide
      });

      const mesh = new THREE.Mesh(geom, mat);
      mesh.receiveShadow = true;
      this.group.add(mesh);
      return geom;
    };

    this.northCapGeom = createCapWall(false);
    this.southCapGeom = createCapWall(true);

    // Achterwand langs X_LAND_EDGE (normaal gericht naar +X)
    const backCols = NZ + 1;
    const backPos = new Float32Array(backCols * 2 * 3);
    const backCol = new Float32Array(backCols * 2 * 3);
    const backIdx = [];
    for (let iz = 0; iz < NZ; iz++) {
      const tA = iz * 2;
      const bA = iz * 2 + 1;
      const tB = (iz + 1) * 2;
      const bB = (iz + 1) * 2 + 1;
      backIdx.push(tA, tB, bA);
      backIdx.push(tB, bB, bA);
    }
    const backGeom = new THREE.BufferGeometry();
    backGeom.setAttribute('position', new THREE.BufferAttribute(backPos, 3));
    backGeom.setAttribute('color', new THREE.BufferAttribute(backCol, 3));
    backGeom.setIndex(backIdx);
    const backMesh = new THREE.Mesh(
      backGeom,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 })
    );
    this.backWallGeom = backGeom;
    this.group.add(backMesh);
  };

  /**
   * Spanningsscheuren boven op de overhangende klifrand (zichtbaar in Fase 3
   * en begin Fase 4 vlak voordat de rotsblokken losbreken).
   */
  CoastTerrain.prototype._buildTensionCracks = function () {
    this.crackGroup = new THREE.Group();
    this.crackEntries = [];

    const crackMat = new THREE.MeshBasicMaterial({
      color: 0x26211d,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    this.crackMat = crackMat;

    for (let i = 0; i < COLLAPSE_ZONES.length; i++) {
      const zone = COLLAPSE_ZONES[i];
      const segs = 18;
      const geom = new THREE.PlaneGeometry(0.42, zone.halfWidth * 1.38, 1, segs);
      geom.rotateX(-Math.PI / 2);

      // Laat de spanningsscheur exact de golving van het heuvelachtige klifplateau volgen
      const pos = geom.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const px = pos.getX(k);
        const pz = pos.getZ(k);
        const worldZ = zone.zCenter + pz;
        const edgeFade = 1.0 - Math.abs(pz) / (zone.halfWidth * 0.72);
        const zig = Math.sin(pz * 0.85 + i * 2.1) * 0.28;
        const worldX = this.getInitialCoastX(worldZ) + zone.retreatStep - 0.55 + px * Math.max(0.15, edgeFade) + zig;
        const worldY = this.getLandElevation(worldX, worldZ) + 0.14;
        pos.setXYZ(k, worldX, worldY, worldZ);
      }
      pos.needsUpdate = true;
      geom.computeVertexNormals();

      const mesh = new THREE.Mesh(geom, crackMat.clone());
      mesh.renderOrder = 2;
      this.crackGroup.add(mesh);
      this.crackEntries.push({ zone: zone, mesh: mesh });
    }

    this.group.add(this.crackGroup);
  };

  /**
   * Natuurlijke lage kustvegetatie (pollen helmgras & kuststruikjes) via InstancedMesh.
   * Elke pol verdwijnt automatisch zodra de klifrand onder haar wegslijt.
   */
  CoastTerrain.prototype._buildVegetation = function () {
    const rng = N.createRNG(90210);
    const count = 340;

    // Organisch, rustig gras-/struikpolletje (laag gedrongen kustgewas)
    const bushGeom = new THREE.DodecahedronGeometry(0.46, 0);
    const pos = bushGeom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const scaleY = vy > 0 ? 0.65 : 0.35;
      const jitter = 0.85 + N.noise2D(vx * 3.1, vz * 3.1) * 0.3;
      pos.setXYZ(i, vx * jitter * 1.25, vy * scaleY, vz * jitter * 1.25);
    }
    bushGeom.computeVertexNormals();

    const bushMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.0
    });

    this.vegMesh = new THREE.InstancedMesh(bushGeom, bushMat, count);
    this.vegMesh.castShadow = true;
    this.vegMesh.receiveShadow = true;

    this.vegData = [];
    const color = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const z = N.lerp(Z_MIN + 2.5, Z_MAX - 2.5, rng());
      // Verdeeld van dicht bij de oorspronkelijke klifrand tot ver op het plateau
      const x = N.lerp(2.2, X_LAND_EDGE - 2.5, Math.pow(rng(), 0.85));
      const y = this.getLandElevation(x, z);
      const scale = 0.55 + rng() * 1.15;
      const rotY = rng() * Math.PI * 2;

      // Mijd het kustpad en de plek van de kustwoning (z ≈ -1.2, x ≈ initX + 3.25)
      const pathCenter = 21.5 + Math.sin(z * 0.08) * 2.2;
      const onPath = Math.abs(x - pathCenter) < 1.5;
      const houseX = this.getInitialCoastX(-1.2) + 3.25;
      const nearHouse = Math.hypot(x - houseX, z - (-1.2)) < 3.1;

      this.vegData.push({
        x: x,
        y: y + 0.08,
        z: z,
        scale: (onPath || nearHouse) ? 0.0 : scale,
        rotY: rotY
      });

      // Gedempte natuurlijke kustkleuren (saliegroen, olijf, duinheide)
      const hue = 0.24 + (rng() - 0.5) * 0.07;
      const sat = 0.22 + rng() * 0.14;
      const light = 0.29 + rng() * 0.12;
      color.setHSL(hue, sat, light);
      this.vegMesh.setColorAt(i, color);
    }
    this.vegMesh.instanceColor.needsUpdate = true;
    this.group.add(this.vegMesh);
  };

  /**
   * Subtiele houten kustpaaltjes (afrastering langs de klifrand) als helder
   * schaal- en referentiepunt voor de kustterugwijking.
   */
  CoastTerrain.prototype._buildCliffPosts = function () {
    const postGeom = new THREE.CylinderGeometry(0.09, 0.11, 1.35, 6);
    const postMat = new THREE.MeshStandardMaterial({
      color: 0x6f5e4b,
      roughness: 0.92
    });

    this.postsData = [];
    // Rij paaltjes op veilige afstand van het oorspronkelijke klifrandje (x ≈ 7.2)
    // en enkele paaltjes langs het kustpad (x ≈ 19.5)
    for (let z = -26; z <= 26; z += 5.2) {
      const x1 = this.getInitialCoastX(z) + 6.8;
      this.postsData.push({ x: x1, z: z, y: this.getLandElevation(x1, z) + 0.58 });
    }
    for (let z = -22; z <= 22; z += 8.8) {
      const x2 = 19.2 + Math.sin(z * 0.08) * 2.2;
      this.postsData.push({ x: x2, z: z, y: this.getLandElevation(x2, z) + 0.58 });
    }

    this.postsMesh = new THREE.InstancedMesh(postGeom, postMat, this.postsData.length);
    this.postsMesh.castShadow = true;
    this.group.add(this.postsMesh);
  };

  /**
   * Enkele verweerde restrotsen / brandingskeien die op het blootgelegde
   * brandingsplatform achterblijven naarmate de klif verder terugwijkt (Fase 5-6).
   */
  CoastTerrain.prototype._buildPlatformBoulders = function () {
    const rng = N.createRNG(44881);
    const count = 48;

    const geom = new THREE.DodecahedronGeometry(0.6, 1);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n = 0.8 + N.noise2D(vx * 2.5 + 1.1, vz * 2.5 - 0.7) * 0.35;
      pos.setXYZ(i, vx * n * 1.2, vy * n * 0.65, vz * n * 1.1);
    }
    geom.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      map: this.textures.rockMap,
      color: 0x9b9284,
      roughness: 0.86
    });

    this.platformRocksMesh = new THREE.InstancedMesh(geom, mat, count);
    this.platformRocksMesh.castShadow = true;
    this.platformRocksMesh.receiveShadow = true;
    this.platformRocks = [];

    for (let i = 0; i < count; i++) {
      const z = N.lerp(Z_MIN + 5, Z_MAX - 5, rng());
      const initX = this.getInitialCoastX(z);
      // Verspreid over het gebied dat na terugwijking het brandingsplatform vormt
      const offsetFromInit = N.lerp(0.8, 12.5, rng());
      this.platformRocks.push({
        x: initX + offsetFromInit,
        z: z,
        scale: 0.45 + rng() * 1.15,
        rotY: rng() * Math.PI * 2,
        rotX: (rng() - 0.5) * 0.4
      });
    }

    this.group.add(this.platformRocksMesh);
  };

  /**
   * Rustige wetenschappelijke referentielijn van de oorspronkelijke kustlijn (Fase 1)
   * op zeeniveau, plus 3 subtiele terugwijkingspijlen vanaf Fase 4.
   * Hierdoor ziet de leerling direct hoeveel meter land verdwenen is.
   */
  CoastTerrain.prototype._buildOriginalCoastReference = function () {
    this.refGroup = new THREE.Group();

    // Stippelstrook van kleine drijvende kaartmarkeringen langs de oorspronkelijke kustlijn
    // (veel duidelijker zichtbaar op WebGL dan een 1px LineDashedMaterial)
    const dashMat = new THREE.MeshBasicMaterial({
      color: 0x1d4454,
      transparent: true,
      opacity: 0.86
    });
    const dashTopMat = new THREE.MeshBasicMaterial({
      color: 0xf7f2e6,
      transparent: true,
      opacity: 0.92
    });
    this.refDashMat = dashMat;
    this.refDashTopMat = dashTopMat;

    const dashCount = 34;
    const baseGeom = new THREE.BoxGeometry(0.46, 0.12, 1.55);
    const topGeom = new THREE.BoxGeometry(0.26, 0.16, 1.35);
    for (let i = 0; i < dashCount; i++) {
      const z = N.lerp(Z_MIN + 2.5, Z_MAX - 2.5, i / (dashCount - 1));
      const x = this.getInitialCoastX(z);
      const dz = 0.5;
      const dx = this.getInitialCoastX(z + dz) - this.getInitialCoastX(z - dz);
      const angle = Math.atan2(dx, dz * 2);

      const mBase = new THREE.Mesh(baseGeom, dashMat);
      mBase.position.set(x, 0.34, z);
      mBase.rotation.y = angle;
      this.refGroup.add(mBase);

      const mTop = new THREE.Mesh(topGeom, dashTopMat);
      mTop.position.set(x, 0.38, z);
      mTop.rotation.y = angle;
      this.refGroup.add(mTop);
    }

    // Subtiele terugwijkingspijlen (loodrecht van oude kustlijn naar nieuwe klifvoet)
    this.retreatArrows = [];
    const arrowZs = [-16, -1.5, 14];
    const shaftMat = new THREE.MeshBasicMaterial({
      color: 0x1d4454,
      transparent: true,
      opacity: 0.86
    });
    this.arrowMat = shaftMat;

    for (let i = 0; i < arrowZs.length; i++) {
      const group = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(1, 0.12, 0.30), shaftMat);
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 4), shaftMat);
      head.rotation.z = -Math.PI / 2;
      group.add(shaft);
      group.add(head);
      this.refGroup.add(group);
      this.retreatArrows.push({ z: arrowZs[i], group: group, shaft: shaft, head: head });
    }

    this.group.add(this.refGroup);
  };

  CoastTerrain.prototype.setReferenceVisible = function (visible) {
    this.showRefLine = visible;
    this._updateReferenceVisibility(this.lastProgress < 0 ? 0 : this.lastProgress);
  };

  CoastTerrain.prototype._updateReferenceVisibility = function (progress) {
    // Toon de oorspronkelijke kustlijn-referentie zodra er merkbare terugwijking ontstaat
    const retreatVis = N.smoothstep(3.15, 3.65, progress);
    this.refGroup.visible = this.showRefLine && retreatVis > 0.02;
    if (!this.refGroup.visible) return;

    this.refDashMat.opacity = 0.86 * retreatVis;
    this.refDashTopMat.opacity = 0.94 * retreatVis;
    this.arrowMat.opacity = 0.85 * retreatVis;

    for (let i = 0; i < this.retreatArrows.length; i++) {
      const a = this.retreatArrows[i];
      const state = this.getCliffStateAt(a.z, progress);
      const span = state.footX - state.initialX - 1.2;
      if (span < 1.8) {
        a.group.visible = false;
        continue;
      }
      a.group.visible = true;
      a.group.position.set(state.initialX + span * 0.5, 0.34, a.z);
      a.shaft.scale.x = Math.max(0.5, span - 1.0);
      a.shaft.position.x = -0.35;
      a.head.position.x = span * 0.5 - 0.35;
    }
  };

  /**
   * Werkt de volledige 3D-kustgeometrie bij voor de opgegeven simulatievoortgang (0..6).
   * Herberekening gebeurt alleen als progress daadwerkelijk veranderd is (Chromebook-vriendelijk!).
   */
  CoastTerrain.prototype.update = function (progress) {
    if (Math.abs(progress - this.lastProgress) < 0.0004) return;
    this.lastProgress = progress;

    const rows = NU + 1;
    const posAttr = this.surfaceGeom.attributes.position;
    const colAttr = this.surfaceGeom.attributes.color;
    const posArr = posAttr.array;
    const colArr = colAttr.array;

    const tmpPos = [0, 0, 0];
    const tmpCol = [0, 0, 0];

    const northPos = this.northCapGeom.attributes.position.array;
    const northCol = this.northCapGeom.attributes.color.array;
    const southPos = this.southCapGeom.attributes.position.array;
    const southCol = this.southCapGeom.attributes.color.array;
    const backPos = this.backWallGeom.attributes.position.array;
    const backCol = this.backWallGeom.attributes.color.array;

    for (let iz = 0; iz <= NZ; iz++) {
      const z = N.lerp(Z_MIN, Z_MAX, iz / NZ);
      const state = this.getCliffStateAt(z, progress);

      for (let iu = 0; iu <= NU; iu++) {
        this._sampleProfilePoint(iu, z, state, progress, tmpPos, tmpCol);
        const vIdx = (iz * rows + iu) * 3;
        posArr[vIdx] = tmpPos[0];
        posArr[vIdx + 1] = tmpPos[1];
        posArr[vIdx + 2] = tmpPos[2];

        colArr[vIdx] = tmpCol[0];
        colArr[vIdx + 1] = tmpCol[1];
        colArr[vIdx + 2] = tmpCol[2];

        // Noordelijke kopse doorsnede (iz === 0)
        if (iz === 0) {
          const cIdx = iu * 6;
          northPos[cIdx] = tmpPos[0];
          northPos[cIdx + 1] = tmpPos[1];
          northPos[cIdx + 2] = Z_MIN;
          northPos[cIdx + 3] = tmpPos[0];
          northPos[cIdx + 4] = BOTTOM_Y;
          northPos[cIdx + 5] = Z_MIN;

          northCol[cIdx] = 0.56; northCol[cIdx + 1] = 0.52; northCol[cIdx + 2] = 0.45;
          northCol[cIdx + 3] = 0.34; northCol[cIdx + 4] = 0.32; northCol[cIdx + 5] = 0.29;
        }

        // Zuidelijke kopse doorsnede (iz === NZ)
        if (iz === NZ) {
          const cIdx = iu * 6;
          southPos[cIdx] = tmpPos[0];
          southPos[cIdx + 1] = tmpPos[1];
          southPos[cIdx + 2] = Z_MAX;
          southPos[cIdx + 3] = tmpPos[0];
          southPos[cIdx + 4] = BOTTOM_Y;
          southPos[cIdx + 5] = Z_MAX;

          southCol[cIdx] = 0.56; southCol[cIdx + 1] = 0.52; southCol[cIdx + 2] = 0.45;
          southCol[cIdx + 3] = 0.34; southCol[cIdx + 4] = 0.32; southCol[cIdx + 5] = 0.29;
        }

        // Achterwand (iu === NU)
        if (iu === NU) {
          const bIdx = iz * 6;
          backPos[bIdx] = tmpPos[0];
          backPos[bIdx + 1] = tmpPos[1];
          backPos[bIdx + 2] = z;
          backPos[bIdx + 3] = tmpPos[0];
          backPos[bIdx + 4] = BOTTOM_Y;
          backPos[bIdx + 5] = z;

          backCol[bIdx] = 0.48; backCol[bIdx + 1] = 0.45; backCol[bIdx + 2] = 0.39;
          backCol[bIdx + 3] = 0.33; backCol[bIdx + 4] = 0.31; backCol[bIdx + 5] = 0.28;
        }
      }
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    this.surfaceGeom.computeVertexNormals();

    this.northCapGeom.attributes.position.needsUpdate = true;
    this.northCapGeom.attributes.color.needsUpdate = true;
    this.northCapGeom.computeVertexNormals();

    this.southCapGeom.attributes.position.needsUpdate = true;
    this.southCapGeom.attributes.color.needsUpdate = true;
    this.southCapGeom.computeVertexNormals();

    this.backWallGeom.attributes.position.needsUpdate = true;
    this.backWallGeom.attributes.color.needsUpdate = true;
    this.backWallGeom.computeVertexNormals();

    // Update spanningsscheuren op de klifrand in fase 3 (verdwijnen direct bij instorting)
    for (let i = 0; i < this.crackEntries.length; i++) {
      const entry = this.crackEntries[i];
      const zone = entry.zone;
      const appear = N.smoothstep(2.25, 2.92, progress);
      const disappear = 1.0 - N.smoothstep(zone.triggerStart, zone.triggerStart + 0.12, progress);
      const alpha = appear * disappear;
      entry.mesh.visible = alpha > 0.02;
      if (entry.mesh.visible) {
        entry.mesh.material.opacity = alpha * 0.82;
      }
    }

    // Update kustvegetatie en paaltjes (verdwijnen zodra de klif onder ze terugwijkt)
    const dummy = new THREE.Object3D();
    for (let i = 0; i < this.vegData.length; i++) {
      const v = this.vegData[i];
      const st = this.getCliffStateAt(v.z, progress);
      const alive = v.scale > 0 && v.x > st.topX + 2.15;
      if (alive) {
        dummy.position.set(v.x, v.y, v.z);
        dummy.rotation.set(0, v.rotY, 0);
        dummy.scale.setScalar(v.scale);
      } else {
        dummy.position.set(0, -50, 0);
        dummy.scale.setScalar(0.0001);
      }
      dummy.updateMatrix();
      this.vegMesh.setMatrixAt(i, dummy.matrix);
    }
    this.vegMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < this.postsData.length; i++) {
      const pt = this.postsData[i];
      const st = this.getCliffStateAt(pt.z, progress);
      const alive = pt.x > st.topX + 2.05;
      if (alive) {
        dummy.position.set(pt.x, pt.y, pt.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
      } else {
        dummy.position.set(0, -50, 0);
        dummy.scale.setScalar(0.0001);
      }
      dummy.updateMatrix();
      this.postsMesh.setMatrixAt(i, dummy.matrix);
    }
    this.postsMesh.instanceMatrix.needsUpdate = true;

    // Update restrotsen op het blootliggende brandingsplatform
    for (let i = 0; i < this.platformRocks.length; i++) {
      const rk = this.platformRocks[i];
      const st = this.getCliffStateAt(rk.z, progress);
      // Alleen zichtbaar als de klif al voorbij deze steen is teruggeweken
      const exposed = N.smoothstep(rk.x + 1.0, rk.x + 3.2, st.footX);
      if (exposed > 0.05) {
        const yPlatform = N.lerp(-0.45, 0.05, N.clamp((rk.x - st.initialX) / 14.0, 0, 1));
        dummy.position.set(rk.x, yPlatform, rk.z);
        dummy.rotation.set(rk.rotX, rk.rotY, 0);
        dummy.scale.setScalar(rk.scale * exposed);
      } else {
        dummy.position.set(0, -50, 0);
        dummy.scale.setScalar(0.0001);
      }
      dummy.updateMatrix();
      this.platformRocksMesh.setMatrixAt(i, dummy.matrix);
    }
    this.platformRocksMesh.instanceMatrix.needsUpdate = true;

    this._updateReferenceVisibility(progress);
  };

  CoastTerrain.COLLAPSE_ZONES = COLLAPSE_ZONES;
  CoastTerrain.Z_MIN = Z_MIN;
  CoastTerrain.Z_MAX = Z_MAX;

  global.CoastTerrain = CoastTerrain;
})(window);
