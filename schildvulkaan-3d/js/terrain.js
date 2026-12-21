/* ==========================================================================
   js/terrain.js — Morphend 3D-schildvulkaanlandschap (detailmodel 90°-doorsnede),
   exacte 4-kwadrant dwarsdoorsnede met mantel, oceanische korst en tientallen
   dunne flauw-hellende basaltlagen, Pacifische Oceaan met waterdoorsnede-wanden,
   groeiende zwarte lavadelta aan de kust en tropische kustvegetatie.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.ShieldNoise;

  const HALF_SIZE = 74;
  const BASE_Y = -30;
  const SEA_Y = 0.0;
  const SEAFLOOR_Y = -11.2;
  const CRUST_BOTTOM_Y = -18.2;
  const QUAD_SEGS = 52;
  const CUT_COLS = 66;
  const CUT_ROWS = 36;
  const OUTER_SEGS = 44;

  const CALDERA_R = 7.8;
  const FISSURE_START = { x: 22.0, z: -2.6 };
  const FISSURE_END = { x: 38.5, z: -8.2 };
  const DELTA_CENTER = { x: 54.0, z: -14.5 };

  function ShieldTerrain(scene, textures) {
    this.scene = scene;
    this.textures = textures;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.cutawayEnabled = true;
    this.lastProgress = -1;
    this._tmpColor = new THREE.Color();

    this._buildQuadrantSurfaces();
    this._buildOuterSkirts();
    this._buildCutawayWalls();
    this._buildBasePlate();
    this._buildOcean();
    this._buildVegetation();

    this.setCutaway(true);
    this.update(3.0);
  }

  ShieldTerrain.prototype.getMorphState = function (progress) {
    const p = N.clamp(progress, 0, 5);

    const shieldGrowth = N.lerp(0.36, 1.0, N.smoothstep(0.0, 1.05, p));
    const lateShieldBuild = N.smoothstep(3.8, 5.0, p);

    const inflation =
      N.smoothstep(1.35, 2.05, p) * (1.0 - N.smoothstep(3.45, 4.45, p));
    const riftIntrusion = N.smoothstep(1.45, 2.35, p);

    const fountainIntensity =
      N.smoothstep(2.42, 2.95, p) * (1.0 - N.smoothstep(3.65, 4.45, p));
    const fissureGlow =
      N.smoothstep(2.45, 2.95, p) * (1.0 - N.smoothstep(4.25, 4.92, p));

    const flowAdvance = N.smoothstep(2.62, 4.10, p);
    const lavaHeat =
      N.smoothstep(2.55, 3.05, p) * (1.0 - 0.88 * N.smoothstep(4.25, 5.0, p));
    const tubeActive =
      N.smoothstep(3.20, 3.92, p) * (1.0 - 0.84 * N.smoothstep(4.35, 5.0, p));
    const deltaGrowth = N.smoothstep(3.35, 4.25, p);
    const lazeSteam =
      N.smoothstep(3.45, 3.95, p) * (1.0 - N.smoothstep(4.32, 4.95, p));

    const cooling = N.smoothstep(4.20, 5.0, p);
    const submarineSteam = 1.0 - N.smoothstep(0.18, 0.85, p);

    let chamberFill = N.lerp(0.62, 0.78, N.smoothstep(0.0, 1.0, p));
    chamberFill += 0.22 * inflation;
    chamberFill -= 0.24 * N.smoothstep(3.2, 4.7, p);
    chamberFill = N.clamp(chamberFill, 0.45, 1.0);

    const lakeLevel = N.clamp(
      0.38 + shieldGrowth * 0.22 + inflation * 0.32 + fountainIntensity * 0.14 - cooling * 0.36,
      0.15,
      1.0
    );

    return {
      p: p,
      shieldGrowth: shieldGrowth,
      lateShieldBuild: lateShieldBuild,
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

  ShieldTerrain.prototype.getSeafloorHeight = function (x, z) {
    const r = Math.hypot(x, z);
    const undul = N.fbm2D(x * 0.025 + 2.1, z * 0.025 - 1.7, 3) * 1.15;
    const moat = -Math.exp(-Math.pow((r - 58.0) / 14.0, 2)) * 0.85;
    return SEAFLOOR_Y + undul + moat;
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

  ShieldTerrain.prototype.getElevationAtState = function (x, z, ms) {
    const seafloor = this.getSeafloorHeight(x, z);

    const riftAngle = -0.26;
    const ca = Math.cos(riftAngle);
    const sa = Math.sin(riftAngle);
    const rx = x * ca - z * sa;
    const rz = x * sa + z * ca;
    const ellipR = Math.hypot(rx * 0.88, rz * 1.06);
    const r = Math.hypot(x, z);
    const angle = Math.atan2(z, x);

    const maxRadius = N.lerp(42.0, 71.0, ms.shieldGrowth) + ms.lateShieldBuild * 2.2;
    const totalRelief = N.lerp(15.2, 27.2, ms.shieldGrowth) + ms.inflation * 1.15 + ms.lateShieldBuild * 0.9;

    let shieldH = 0.0;
    if (ellipR < maxRadius) {
      const u = ellipR / maxRadius;
      const dome = Math.pow(1.0 - Math.pow(u, 1.72), 1.48);
      const lobes =
        (Math.sin(angle * 7.0 + N.noise2D(x * 0.035, z * 0.035) * 1.9) * 0.42 +
          Math.cos(angle * 13.0 - 0.8) * 0.22) *
        N.smoothstep(0.14, 0.48, u) *
        (1.0 - N.smoothstep(0.76, 1.0, u));
      const micro = N.fbm2D(x * 0.055 + 3.2, z * 0.055 - 1.9, 3) * 0.72 * (1.0 - u);

      shieldH = totalRelief * dome + (lobes + micro) * ms.shieldGrowth;
    }

    const riftMask =
      N.smoothstep(8.0, 22.0, rx) *
      (1.0 - N.smoothstep(44.0, 62.0, rx)) *
      Math.exp(-Math.pow(rz / 11.5, 2));
    shieldH += riftMask * (2.6 * ms.shieldGrowth + 0.55 * ms.inflation);

    const calR = N.lerp(4.4, CALDERA_R, ms.shieldGrowth);
    const calDepth = N.lerp(1.4, 2.6, ms.shieldGrowth) + ms.cooling * 0.85 - ms.inflation * 0.45;
    const calCut = (1.0 - N.smoothstep(calR * 0.62, calR * 1.12, r)) * calDepth;
    const calRim =
      Math.exp(-Math.pow((r - calR * 1.08) / 2.2, 2)) * 0.55 * ms.shieldGrowth;

    let fissureBump = 0.0;
    if (ms.riftIntrusion > 0.1) {
      const fd = this.getFissureDistance(x, z);
      if (fd.dist < 5.5) {
        const rampart = Math.exp(-Math.pow((fd.dist - 1.35) / 1.2, 2)) * 0.75;
        const crackCut = (1.0 - N.smoothstep(0.0, 1.15, fd.dist)) * 0.65;
        fissureBump = (rampart - crackCut) * N.smoothstep(2.3, 3.3, ms.p);
      }
    }

    let y = seafloor + Math.max(0, shieldH + calRim - calCut) + fissureBump;

    if (ms.deltaGrowth > 0.005) {
      const dx = x - DELTA_CENTER.x;
      const dz = z - DELTA_CENTER.z;
      const dDist = Math.hypot(dx * 0.82, dz * 1.18);
      const lobeNoise = N.noise2D(x * 0.14 + 4.1, z * 0.14 - 2.3) * 2.2;
      const deltaR = 11.5 + lobeNoise;
      if (dDist < deltaR) {
        const dm = 1.0 - N.smoothstep(deltaR * 0.35, deltaR, dDist);
        const targetDeltaY = 1.55 + (1.0 - dDist / deltaR) * 1.35 + N.noise2D(x * 0.25, z * 0.25) * 0.25;
        y = Math.max(y, N.lerp(y, targetDeltaY, dm * ms.deltaGrowth));
      }
    }

    return y;
  };

  ShieldTerrain.prototype.getElevationAt = function (x, z, progress) {
    return this.getElevationAtState(x, z, this.getMorphState(progress));
  };

  ShieldTerrain.prototype._computeSurfaceColor = function (x, z, y, ms, outColor) {
    const r = Math.hypot(x, z);
    const angle = Math.atan2(z, x);
    const n1 = N.fbm2D(x * 0.065 + 2.4, z * 0.065 - 3.1, 3) * 0.5 + 0.5;
    const n2 = N.ridged2D(x * 0.12 - 3.8, z * 0.12 + 2.2, 2);

    if (y < SEA_Y - 0.15) {
      const depthT = N.smoothstep(SEA_Y - 0.15, SEAFLOOR_Y, y);
      let cr = N.lerp(0.26, 0.18, depthT) + (n1 - 0.5) * 0.05;
      let cg = N.lerp(0.28, 0.23, depthT) + (n1 - 0.5) * 0.05;
      let cb = N.lerp(0.30, 0.27, depthT) + (n1 - 0.5) * 0.05;

      const coastalShallow = (1.0 - N.smoothstep(-0.2, -2.6, y)) * N.smoothstep(0.3, 1.0, ms.shieldGrowth);
      if (coastalShallow > 0.02 && x < 35) {
        cr = N.lerp(cr, 0.44, coastalShallow * 0.35);
        cg = N.lerp(cg, 0.45, coastalShallow * 0.35);
        cb = N.lerp(cb, 0.40, coastalShallow * 0.35);
      }

      outColor.setRGB(N.clamp(cr, 0, 1), N.clamp(cg, 0, 1), N.clamp(cb, 0, 1)).convertSRGBToLinear();
      return;
    }

    let cr = N.lerp(0.21, 0.34, n2);
    let cg = N.lerp(0.20, 0.31, n2);
    let cb = N.lerp(0.20, 0.30, n2);

    const rustPatch = N.smoothstep(0.58, 0.88, n1) * N.smoothstep(2.0, 11.0, y);
    cr = N.lerp(cr, 0.38, rustPatch * 0.38);
    cg = N.lerp(cg, 0.26, rustPatch * 0.38);
    cb = N.lerp(cb, 0.21, rustPatch * 0.38);

    const flowWave = Math.sin(angle * 9.0 + N.noise2D(x * 0.045, z * 0.045) * 2.5);
    if (flowWave > 0.25 && r > 7.0) {
      const ft = N.smoothstep(0.25, 0.85, flowWave) * 0.45;
      cr = N.lerp(cr, 0.14, ft);
      cg = N.lerp(cg, 0.14, ft);
      cb = N.lerp(cb, 0.15, ft);
    }

    const matureIsland = N.smoothstep(0.45, 0.98, ms.shieldGrowth);
    const windwardBias = N.smoothstep(26.0, -14.0, x) * 0.72 + 0.28;
    const altVegMask =
      N.smoothstep(0.6, 2.4, y) *
      (1.0 - N.smoothstep(7.2, 12.2, y + (n1 - 0.5) * 3.0)) *
      matureIsland *
      windwardBias;

    if (altVegMask > 0.02) {
      const vegR = N.lerp(0.18, 0.30, n1);
      const vegG = N.lerp(0.32, 0.43, n1);
      const vegB = N.lerp(0.19, 0.23, n1);
      cr = N.lerp(cr, vegR, altVegMask * 0.88);
      cg = N.lerp(cg, vegG, altVegMask * 0.88);
      cb = N.lerp(cb, vegB, altVegMask * 0.88);
    }

    const dDist = Math.hypot((x - DELTA_CENTER.x) * 0.85, (z - DELTA_CENTER.z) * 1.15);
    if (ms.deltaGrowth > 0.05 && dDist < 14.0) {
      const dMask = (1.0 - N.smoothstep(5.5, 13.5, dDist)) * ms.deltaGrowth;
      cr = N.lerp(cr, 0.11, dMask * 0.92);
      cg = N.lerp(cg, 0.11, dMask * 0.92);
      cb = N.lerp(cb, 0.12, dMask * 0.92);

      const hotEdge =
        ms.lazeSteam *
        (1.0 - N.smoothstep(2.0, 9.5, dDist)) *
        N.smoothstep(0.42, 0.78, n2);
      if (hotEdge > 0.04) {
        cr = N.lerp(cr, 0.95, hotEdge * 0.82);
        cg = N.lerp(cg, 0.36, hotEdge * 0.82);
        cb = N.lerp(cb, 0.08, hotEdge * 0.82);
      }
    }

    const fd = this.getFissureDistance(x, z);
    if (fd.dist < 8.5 && ms.p > 2.3) {
      const freshBasalt = (1.0 - N.smoothstep(1.5, 8.5, fd.dist)) * N.smoothstep(2.3, 3.2, ms.p);
      cr = N.lerp(cr, 0.12, freshBasalt * 0.85);
      cg = N.lerp(cg, 0.12, freshBasalt * 0.85);
      cb = N.lerp(cb, 0.13, freshBasalt * 0.85);

      if (ms.fissureGlow > 0.04 && fd.dist < 2.2) {
        const glow = (1.0 - fd.dist / 2.2) * ms.fissureGlow;
        cr = N.lerp(cr, 0.98, glow * 0.9);
        cg = N.lerp(cg, 0.45, glow * 0.9);
        cb = N.lerp(cb, 0.10, glow * 0.9);
      }
    }

    const calR = N.lerp(4.4, CALDERA_R, ms.shieldGrowth);
    if (r < calR * 1.05) {
      const calGlow =
        (1.0 - N.smoothstep(calR * 0.25, calR * 1.02, r)) *
        (0.28 + ms.inflation * 0.35 + ms.fountainIntensity * 0.55 - ms.cooling * 0.22);
      if (calGlow > 0.03) {
        cr = N.lerp(cr, 0.92, N.clamp(calGlow, 0, 0.85));
        cg = N.lerp(cg, 0.36, N.clamp(calGlow, 0, 0.85));
        cb = N.lerp(cb, 0.10, N.clamp(calGlow, 0, 0.85));
      }
    }

    outColor.setRGB(N.clamp(cr, 0, 1), N.clamp(cg, 0, 1), N.clamp(cb, 0, 1)).convertSRGBToLinear();
  };

  ShieldTerrain.prototype._computeCutawayColor = function (x, z, y, ms, outColor) {
    const r = Math.hypot(x, z);
    const noise = N.fbm2D(r * 0.08 + 1.4, y * 0.12 - 2.1, 3);
    const seafloor = this.getSeafloorHeight(x, z);

    if (y < CRUST_BOTTOM_Y + noise * 0.85) {
      let cr = 0.44 + noise * 0.04;
      let cg = 0.27 + noise * 0.03;
      let cb = 0.22 + noise * 0.02;

      if (r < 16.0) {
        const plumeHeat = 1.0 - N.smoothstep(4.5, 16.0, r);
        cr = N.lerp(cr, 0.86, plumeHeat * 0.72);
        cg = N.lerp(cg, 0.34, plumeHeat * 0.72);
        cb = N.lerp(cb, 0.14, plumeHeat * 0.72);
      }

      outColor.setRGB(N.clamp(cr, 0, 1), N.clamp(cg, 0, 1), N.clamp(cb, 0, 1)).convertSRGBToLinear();
      return;
    }

    if (y < seafloor + 0.15) {
      let cr, cg, cb;
      if (y > seafloor - 1.15) {
        cr = 0.56; cg = 0.52; cb = 0.44;
      } else if (y > seafloor - 4.2) {
        cr = 0.34; cg = 0.35; cb = 0.36;
      } else {
        cr = 0.42; cg = 0.41; cb = 0.40;
      }

      const band = Math.sin(y * 1.4 + noise * 1.6) * 0.03;
      cr += band; cg += band; cb += band;

      if (r < 11.5) {
        const heat = 1.0 - N.smoothstep(3.0, 11.5, r);
        cr = N.lerp(cr, 0.76, heat * 0.65);
        cg = N.lerp(cg, 0.29, heat * 0.65);
        cb = N.lerp(cb, 0.14, heat * 0.65);
      }

      outColor.setRGB(N.clamp(cr, 0, 1), N.clamp(cg, 0, 1), N.clamp(cb, 0, 1)).convertSRGBToLinear();
      return;
    }

    const stratCoord = y + r * 0.18 + noise * 0.65;
    const thinWave = Math.sin(stratCoord * 1.95);
    const macroFlow = Math.sin(stratCoord * 0.62 + 1.2) * 0.5 + 0.5;

    let cr, cg, cb;
    if (thinWave > 0.68) {
      cr = 0.48; cg = 0.34; cb = 0.27;
    } else if (thinWave > -0.15) {
      cr = N.lerp(0.22, 0.30, macroFlow);
      cg = N.lerp(0.22, 0.29, macroFlow);
      cb = N.lerp(0.23, 0.31, macroFlow);
    } else {
      cr = N.lerp(0.35, 0.44, macroFlow);
      cg = N.lerp(0.35, 0.42, macroFlow);
      cb = N.lerp(0.36, 0.43, macroFlow);
    }

    if (y < SEA_Y) {
      const subT = N.smoothstep(SEA_Y, SEAFLOOR_Y, y) * 0.28;
      cr = N.lerp(cr, 0.27, subT);
      cg = N.lerp(cg, 0.31, subT);
      cb = N.lerp(cb, 0.34, subT);
    }

    const chDist = Math.hypot(r / 15.0, (y + 3.5) / 6.5);
    if (chDist < 1.35) {
      const heatT = (1.0 - N.smoothstep(0.75, 1.35, chDist)) * (0.45 + ms.chamberFill * 0.45);
      cr = N.lerp(cr, 0.72, heatT * 0.55);
      cg = N.lerp(cg, 0.28, heatT * 0.55);
      cb = N.lerp(cb, 0.14, heatT * 0.55);
    }

    if (r < 3.8 && y > -4.0) {
      const cHeat = (1.0 - r / 3.8) * 0.55;
      cr = N.lerp(cr, 0.86, cHeat);
      cg = N.lerp(cg, 0.36, cHeat);
      cb = N.lerp(cb, 0.14, cHeat);
    }

    if (z < 1.0 && x > 6.0 && x < 34.0 && ms.riftIntrusion > 0.1) {
      const dikeY = N.lerp(-2.2, 6.2, (x - 6.0) / 28.0);
      const dy = Math.abs(y - dikeY);
      if (dy < 2.2) {
        const dHeat = (1.0 - dy / 2.2) * ms.riftIntrusion * (1.0 - ms.cooling * 0.7);
        cr = N.lerp(cr, 0.80, dHeat * 0.5);
        cg = N.lerp(cg, 0.32, dHeat * 0.5);
        cb = N.lerp(cb, 0.14, dHeat * 0.5);
      }
    }

    outColor.setRGB(N.clamp(cr, 0, 1), N.clamp(cg, 0, 1), N.clamp(cb, 0, 1)).convertSRGBToLinear();
  };

  ShieldTerrain.prototype._buildQuadrantSurfaces = function () {
    const surfaceMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.90,
      metalness: 0.03,
      bumpMap: this.textures.rockBump,
      bumpScale: 0.42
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

  ShieldTerrain.prototype._buildOuterSkirts = function () {
    const skirtMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.93,
      metalness: 0.02,
      bumpMap: this.textures.strataBump,
      bumpScale: 0.30,
      side: THREE.DoubleSide
    });

    const createSkirtStrip = (isXFixed, fixedVal, start, end) => {
      const cols = OUTER_SEGS;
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

    this.outerSkirtsAlways = [
      createSkirtStrip(false, -HALF_SIZE, -HALF_SIZE, HALF_SIZE),
      createSkirtStrip(true, -HALF_SIZE, -HALF_SIZE, HALF_SIZE),
      createSkirtStrip(true, HALF_SIZE, -HALF_SIZE, 0),
      createSkirtStrip(false, HALF_SIZE, -HALF_SIZE, 0)
    ];

    this.outerSkirtsSE = [
      createSkirtStrip(true, HALF_SIZE, 0, HALF_SIZE),
      createSkirtStrip(false, HALF_SIZE, 0, HALF_SIZE)
    ];
  };

  ShieldTerrain.prototype._buildCutawayWalls = function () {
    const cutMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.89,
      metalness: 0.03,
      bumpMap: this.textures.strataBump,
      bumpScale: 0.36,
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

    this.cutWallZ0 = createWall('z0');
    this.cutWallX0 = createWall('x0');
    this.cutawayGroup.add(this.cutWallZ0.mesh);
    this.cutawayGroup.add(this.cutWallX0.mesh);
  };

  ShieldTerrain.prototype._buildBasePlate = function () {
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x342f2d,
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

    const makeWaterQuad = (cx, cz) => {
      const geo = new THREE.PlaneGeometry(HALF_SIZE, HALF_SIZE, 1, 1);
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, this.oceanSurfaceMat);
      mesh.position.set(cx, SEA_Y, cz);
      mesh.receiveShadow = true;
      this.oceanGroup.add(mesh);
      return mesh;
    };

    this.oceanQuads = {
      NW: makeWaterQuad(-HALF_SIZE * 0.5, -HALF_SIZE * 0.5),
      NE: makeWaterQuad(HALF_SIZE * 0.5, -HALF_SIZE * 0.5),
      SW: makeWaterQuad(-HALF_SIZE * 0.5, HALF_SIZE * 0.5),
      SE: makeWaterQuad(HALF_SIZE * 0.5, HALF_SIZE * 0.5)
    };

    const waterWallMat = new THREE.MeshStandardMaterial({
      color: 0x195373,
      emissive: 0x092438,
      emissiveIntensity: 0.28,
      roughness: 0.24,
      metalness: 0.08,
      transparent: true,
      opacity: 0.60,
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

    this.oceanOuterAlways = [
      createWaterWallStrip(false, -HALF_SIZE, -HALF_SIZE, HALF_SIZE, 36),
      createWaterWallStrip(true, -HALF_SIZE, -HALF_SIZE, HALF_SIZE, 36),
      createWaterWallStrip(true, HALF_SIZE, -HALF_SIZE, 0, 22),
      createWaterWallStrip(false, HALF_SIZE, -HALF_SIZE, 0, 22)
    ];

    this.oceanOuterSE = [
      createWaterWallStrip(true, HALF_SIZE, 0, HALF_SIZE, 22),
      createWaterWallStrip(false, HALF_SIZE, 0, HALF_SIZE, 22)
    ];

    this.oceanCutWalls = [
      createWaterWallStrip(false, 0.08, 0, HALF_SIZE, 44),
      createWaterWallStrip(true, 0.08, 0, HALF_SIZE, 44)
    ];
  };

  ShieldTerrain.prototype._buildVegetation = function () {
    const trunkGeo = new THREE.CylinderGeometry(0.14, 0.24, 1.35, 5);
    trunkGeo.translate(0, 0.68, 0);
    const crownGeo = new THREE.DodecahedronGeometry(1.15, 0);
    crownGeo.scale(1.18, 0.78, 1.18);
    crownGeo.translate(0, 1.72, 0);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4738, roughness: 0.94 });
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x2c563a, roughness: 0.87 });

    const candidates = [];
    for (let i = 0; i < 360; i++) {
      const a = N.hash2(i * 1.43, 5.1) * Math.PI * 2;
      const r = 24.0 + N.hash2(i * 2.27, 8.7) * 32.0;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.abs(x) > HALF_SIZE - 4.0 || Math.abs(z) > HALF_SIZE - 4.0) continue;
      if (x > 16.0 && z > -24.0 && z < 8.0) continue;
      if (x > -1.4 && z > -1.4 && (x < 2.2 || z < 2.2)) continue;

      candidates.push({
        x: x,
        z: z,
        isSE: x > 0 && z > 0,
        scale: 0.65 + N.hash2(i * 3.9, 2.1) * 0.62,
        rotY: N.hash2(i * 5.3, 1.7) * Math.PI * 2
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
  };

  ShieldTerrain.prototype.setCutaway = function (enabled) {
    this.cutawayEnabled = !!enabled;

    this.quadrants.SE.mesh.visible = !this.cutawayEnabled;
    this.seBasePlate.visible = !this.cutawayEnabled;
    this.oceanQuads.SE.visible = !this.cutawayEnabled;

    for (let i = 0; i < this.outerSkirtsSE.length; i++) {
      this.outerSkirtsSE[i].mesh.visible = !this.cutawayEnabled;
    }
    for (let i = 0; i < this.oceanOuterSE.length; i++) {
      this.oceanOuterSE[i].mesh.visible = !this.cutawayEnabled;
    }
    for (let i = 0; i < this.oceanCutWalls.length; i++) {
      this.oceanCutWalls[i].mesh.visible = this.cutawayEnabled;
    }

    this.cutawayGroup.visible = this.cutawayEnabled;

    if (this.lastProgress >= 0) {
      this._updateTrees(this.getMorphState(this.lastProgress));
    }
  };

  ShieldTerrain.prototype.update = function (progress) {
    const p = N.clamp(progress, 0, 5);
    if (Math.abs(p - this.lastProgress) < 0.0008) return;
    this.lastProgress = p;

    const ms = this.getMorphState(p);
    const col = this._tmpColor;

    const quadKeys = ['NW', 'NE', 'SW', 'SE'];
    for (let q = 0; q < quadKeys.length; q++) {
      const qObj = this.quadrants[quadKeys[q]];
      const pos = qObj.geo.attributes.position;
      const colorAttr = qObj.geo.attributes.color;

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
      qObj.geo.computeVertexNormals();
    }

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
          colorAttr.setXYZ(idx, col.r * 0.86, col.g * 0.86, col.b * 0.86);
        }
      }

      pos.needsUpdate = true;
      colorAttr.needsUpdate = true;
      sk.geo.computeVertexNormals();
    }

    const cutWalls = [this.cutWallZ0, this.cutWallX0];
    for (let w = 0; w < cutWalls.length; w++) {
      const cw = cutWalls[w];
      const pos = cw.geo.attributes.position;
      const colorAttr = cw.geo.attributes.color;

      for (let c = 0; c <= cw.cols; c++) {
        const uc = c / cw.cols;
        const dist = uc * HALF_SIZE;
        const x = cw.axis === 'z0' ? dist : 0;
        const z = cw.axis === 'x0' ? dist : 0;
        const topY = this.getElevationAtState(x, z, ms);

        for (let r = 0; r <= cw.rows; r++) {
          const vr = r / cw.rows;
          const y = N.lerp(BASE_Y, topY, vr);
          const idx = r * (cw.cols + 1) + c;
          pos.setY(idx, y);

          this._computeCutawayColor(x, z, y, ms, col);
          colorAttr.setXYZ(idx, col.r, col.g, col.b);
        }
      }

      pos.needsUpdate = true;
      colorAttr.needsUpdate = true;
      cw.geo.computeVertexNormals();
    }

    const allWaterWalls = this.oceanOuterAlways.concat(this.oceanOuterSE, this.oceanCutWalls);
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
        const topY = groundY < SEA_Y ? SEA_Y : SEA_Y;
        pos.setY(c, bottomY);
        pos.setY(ww.cols + 1 + c, groundY >= SEA_Y ? bottomY : topY);
      }
      pos.needsUpdate = true;
      ww.geo.computeVertexNormals();
    }

    this._updateTrees(ms);
  };

  ShieldTerrain.prototype._updateTrees = function (ms) {
    const dummy = this._dummy;
    const vegFactor = N.smoothstep(0.45, 1.0, ms.shieldGrowth);

    for (let i = 0; i < this.treeData.length; i++) {
      const t = this.treeData[i];
      const groundY = this.getElevationAtState(t.x, t.z, ms);
      const hiddenByCut = this.cutawayEnabled && t.isSE;
      const inAltitudeBelt = groundY > SEA_Y + 0.9 && groundY < 9.5;

      if (hiddenByCut || !inAltitudeBelt || vegFactor < 0.05) {
        dummy.position.set(0, -100, 0);
        dummy.scale.set(0.0001, 0.0001, 0.0001);
      } else {
        const s = t.scale * vegFactor;
        dummy.position.set(t.x, groundY - 0.12, t.z);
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
    HALF_SIZE: HALF_SIZE,
    BASE_Y: BASE_Y,
    SEA_Y: SEA_Y,
    SEAFLOOR_Y: SEAFLOOR_Y,
    CRUST_BOTTOM_Y: CRUST_BOTTOM_Y,
    CALDERA_R: CALDERA_R,
    FISSURE_START: FISSURE_START,
    FISSURE_END: FISSURE_END,
    DELTA_CENTER: DELTA_CENTER
  };

  global.ShieldTerrain = ShieldTerrain;
})(window);
