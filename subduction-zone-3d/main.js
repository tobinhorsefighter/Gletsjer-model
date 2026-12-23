import * as THREE from "three";
import { OrbitControls } from "three/addons/OrbitControls.js";
import { PHASES, FEATURES, LABELS_DATA } from "./data.js";

// ============================================================================
// 1. GLOBAL STATE & DOM REFERENCES
// ============================================================================
const canvas = document.getElementById("scene-canvas");
const labelsLayer = document.getElementById("labels-layer");
const loadingOverlay = document.getElementById("loading-overlay");

const sectionNavEl = document.getElementById("section-nav");
const infoPanel = document.getElementById("info-panel");
const btnCollapsePanel = document.getElementById("btn-collapse-panel");
const btnReopenPanel = document.getElementById("btn-reopen-panel");

const phaseBadgeEl = document.getElementById("phase-badge");
const phaseTitleEl = document.getElementById("phase-title");
const phaseSummaryEl = document.getElementById("phase-summary");
const phaseDetailEl = document.getElementById("phase-detail");
const phaseEpochEl = document.getElementById("phase-epoch");
const phasePointsEl = document.getElementById("phase-points");
const phaseTermsEl = document.getElementById("phase-terms");

const metricDepthEl = document.getElementById("metric-depth");
const metricTrenchEl = document.getElementById("metric-trench");
const metricMeltEl = document.getElementById("metric-melt");
const metricVolcanoEl = document.getElementById("metric-volcano");

const hotspotPopup = document.getElementById("hotspot-popup");
const popupTag = document.getElementById("popup-tag");
const popupTitle = document.getElementById("popup-title");
const popupText = document.getElementById("popup-text");
const popupDetails = document.getElementById("popup-details");
const popupMetrics = document.getElementById("popup-metrics");
const btnPopupClose = document.getElementById("popup-close");
const hoverToast = document.getElementById("hover-toast");
const hoverName = document.getElementById("hover-name");

const glossaryModal = document.getElementById("glossary-modal");
const glossaryCountEl = document.getElementById("glossary-count");
const glossaryCloseBtn = document.getElementById("glossary-close");
const glossarySearchEl = document.getElementById("glossary-search");
const glossaryLevelFiltersEl = document.getElementById("glossary-level-filters");
const glossaryFiltersEl = document.getElementById("glossary-filters");
const glossaryListEl = document.getElementById("glossary-list");
const btnGlossary = document.getElementById("btn-glossary");

const timelineSlider = document.getElementById("timeline-slider");
const bottomTimelineSlider = document.getElementById("bottom-timeline-slider");
const btnPrev = document.getElementById("btn-prev");
const btnNext = document.getElementById("btn-next");
const btnPlay = document.getElementById("btn-play");
const iconPlay = document.getElementById("icon-play");
const iconPause = document.getElementById("icon-pause");
const playLabel = document.getElementById("play-label");
const btnBarPlay = document.getElementById("btn-bar-play");
const btnRestart = document.getElementById("btn-restart");
const btnBarRestart = document.getElementById("btn-bar-restart");
const speedButtons = [...document.querySelectorAll(".speed-btn")];
const btnToggleLabels = document.getElementById("btn-toggle-labels");
const btnResetCam = document.getElementById("btn-reset-cam");
const btnZoomIn = document.getElementById("btn-zoom-in");
const btnZoomOut = document.getElementById("btn-zoom-out");
const camPresetBtns = [...document.querySelectorAll(".cam-btn[data-preset]")];

// Start on the mature active volcanic subduction system (Phase 10) so the full
// cutaway block diagram is immediately visible; pressing Play runs Phases 1..10.
const simState = {
  progress: 9.5,
  targetProgress: null,
  currentPhaseIdx: 9,
  isPlaying: false,
  basePlaySpeed: 0.42,
  speedMult: 1.0,
  labelsVisible: true,
  panelCollapsed: false,
  selectedFeatureId: null,
  hoveredFeatureId: null,
  glossaryFilterPhase: "all",
  glossaryFilterLevel: "all",
  glossarySearch: "",
  lastBuiltProgress: -1,
  time: 0
};

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// ============================================================================
// 2. VINTAGE ATLAS PALETTE & BLOCK DIMENSIONS
// ============================================================================
const X_MIN = -62;
const X_MAX = 62;
const BLOCK_W = X_MAX - X_MIN; // 124
const CUT_DEPTH = 68;
const HALF_Z = CUT_DEPTH / 2; // 34
const Y_BOT = -30;
const WATER_Y = 3.8;

// Two main volcanoes along the volcanic arc:
// VOLC1 is sliced right on the front cutaway plane; VOLC2 rises intact further inland
const VOLC1_X = 22;
const VOLC1_Z = HALF_Z;
const VOLC2_X = 32;
const VOLC2_Z = -14;

const PALETTE = {
  paperBg: 0xf6f4ee,
  ink: 0x221d19,
  inkSoft: 0x3b342e,
  oceanWaterBody: 0x2a5469,
  oceanWaterTop: 0x2e5c72,
  oceanWaterShallow: 0x4b7788,
  oceanicUpper: 0x586067,
  oceanicLower: 0x41484e,
  sediment: 0xc9b896,
  forestDeep: 0x355740,
  forestMid: 0x44684d,
  shelfSub: 0x496876,
  ridgeBuff: 0xcbbba0,
  ridgeOchre: 0xb7a584,
  volcAsh: 0x8f8173,
  volcDark: 0x6f645b,
  strataSoil: 0x4c5d41,
  strataSandstone: 0xdfc28c,
  strataOchre: 0xd1a057,
  strataBuff: 0xcab892,
  strataSage1: 0x959d78,
  strataSage2: 0x808867,
  strataMantleWarm: 0xc67c42,
  strataAstheno: 0xa64c2e,
  magmaOuter: 0xc54a27,
  magmaInner: 0xe3873c,
  waterParticle: 0x3f84a3,
  arrowOcean: 0x245269,
  arrowCont: 0x4d463e,
  arrowWater: 0x2f7491,
  arrowMagma: 0xc24826
};

// ============================================================================
// 3. THREE.JS RENDERER, ISOMETRIC-FEEL CAMERA & SOFT AMBIENT LIGHTING
// ============================================================================
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance"
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
scene.background = new THREE.Color(PALETTE.paperBg);

// Low-FOV telephoto perspective gives crisp isometric block-diagram proportions
const camera = new THREE.PerspectiveCamera(26, window.innerWidth / window.innerHeight, 1, 950);

const CAMERA_PRESETS = {
  overview: { pos: new THREE.Vector3(116, 126, 208), target: new THREE.Vector3(-20, -10, 2) },
  trench: { pos: new THREE.Vector3(-34, 54, 134), target: new THREE.Vector3(-16, -2, 12) },
  mantle: { pos: new THREE.Vector3(12, -4, 186), target: new THREE.Vector3(0, -8, 14) },
  volcano: { pos: new THREE.Vector3(82, 66, 86), target: new THREE.Vector3(22, 5, 6) }
};

camera.position.copy(CAMERA_PRESETS.overview.pos);

const controls = new OrbitControls(camera, canvas);
controls.target.copy(CAMERA_PRESETS.overview.target);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 68;
controls.maxDistance = 320;
controls.maxPolarAngle = Math.PI * 0.54;
controls.minPolarAngle = 0.16;
controls.screenSpacePanning = true;
controls.update();

let camLerpActive = false;
const camGoalPos = new THREE.Vector3();
const camGoalTarget = new THREE.Vector3();

function focusCamera(key) {
  const p = CAMERA_PRESETS[key] || CAMERA_PRESETS.overview;
  camGoalPos.copy(p.pos);
  camGoalTarget.copy(p.target);
  camLerpActive = true;
  camPresetBtns.forEach((b) => b.classList.toggle("active", b.dataset.preset === key));
}

function zoomCameraBy(factor) {
  camLerpActive = false;
  const offset = camera.position.clone().sub(controls.target);
  const nextLen = THREE.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance);
  offset.setLength(nextLen);
  camera.position.copy(controls.target).add(offset);
  controls.update();
}

camPresetBtns.forEach((b) => b.addEventListener("click", () => focusCamera(b.dataset.preset)));
btnResetCam.addEventListener("click", () => focusCamera("overview"));
btnZoomIn.addEventListener("click", () => zoomCameraBy(0.84));
btnZoomOut.addEventListener("click", () => zoomCameraBy(1.18));
controls.addEventListener("start", () => {
  camLerpActive = false;
});

// Soft vintage-textbook ambient & directional lighting (matte, low-contrast)
const hemiLight = new THREE.HemisphereLight(0xfffdf8, 0xd4c8b2, 1.12);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff8ea, 0.72);
keyLight.position.set(-48, 108, 72);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 20;
keyLight.shadow.camera.far = 280;
keyLight.shadow.camera.left = -92;
keyLight.shadow.camera.right = 92;
keyLight.shadow.camera.top = 75;
keyLight.shadow.camera.bottom = -70;
keyLight.shadow.bias = -0.0005;
keyLight.shadow.radius = 4;
scene.add(keyLight);

// Subtle cooler fill so right cutaway strata face reads slightly darker than sunlit front face
const sideFill = new THREE.DirectionalLight(0xeae3d3, 0.3);
sideFill.position.set(85, 36, -65);
scene.add(sideFill);

// ============================================================================
// 4. ILLUSTRATIVE CANVAS TEXTURES (CONTACT SHADOW, DROPLETS, SMOKE PUFFS)
// ============================================================================
function makeCanvasTex(width, height, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d");
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Soft floating paper contact shadow directly beneath the isometric cutaway block
const contactShadowTex = makeCanvasTex(512, 256, (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  for (let i = 0; i < 24; i++) {
    const padX = 22 + i * 2.6;
    const padY = 18 + i * 1.9;
    ctx.fillStyle = "rgba(56, 47, 36, 0.011)";
    ctx.beginPath();
    ctx.roundRect(padX, padY, w - padX * 2, h - padY * 2, 28);
    ctx.fill();
  }
});
contactShadowTex.wrapS = THREE.ClampToEdgeWrapping;
contactShadowTex.wrapT = THREE.ClampToEdgeWrapping;

// Ink-rimmed vintage textbook H2O droplet sprite
const waterDotTex = makeCanvasTex(96, 96, (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, w * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = "#5aa0be";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#221d19";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w * 0.42, h * 0.4, w * 0.1, 0, Math.PI * 2);
  ctx.fillStyle = "#e6f3f8";
  ctx.fill();
});
waterDotTex.wrapS = THREE.ClampToEdgeWrapping;
waterDotTex.wrapT = THREE.ClampToEdgeWrapping;

// Warm burnt-ochre crater ember sprite
const lavaDotTex = makeCanvasTex(96, 96, (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.44);
  g.addColorStop(0, "rgba(246, 187, 99, 0.98)");
  g.addColorStop(0.55, "rgba(204, 78, 40, 0.92)");
  g.addColorStop(1, "rgba(176, 62, 32, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
});
lavaDotTex.wrapS = THREE.ClampToEdgeWrapping;
lavaDotTex.wrapT = THREE.ClampToEdgeWrapping;

// Illustrative textbook ash-smoke puff (clustered warm grey circles with subtle stipple)
const smokePuffTex = makeCanvasTex(128, 128, (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  const blobs = [
    [64, 66, 30],
    [46, 60, 22],
    [82, 58, 22],
    [62, 46, 24],
    [54, 76, 20],
    [76, 74, 19]
  ];
  // Soft base wash
  const g = ctx.createRadialGradient(64, 62, 6, 64, 62, 54);
  g.addColorStop(0, "rgba(116, 111, 104, 0.78)");
  g.addColorStop(0.6, "rgba(136, 131, 124, 0.45)");
  g.addColorStop(1, "rgba(136, 131, 124, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  blobs.forEach(([bx, by, br]) => {
    const bg = ctx.createRadialGradient(bx - br * 0.25, by - br * 0.25, 2, bx, by, br);
    bg.addColorStop(0, "rgba(156, 151, 144, 0.65)");
    bg.addColorStop(0.75, "rgba(108, 103, 97, 0.5)");
    bg.addColorStop(1, "rgba(94, 89, 83, 0)");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  });

  // Subtle lithographic stipple dots
  ctx.fillStyle = "rgba(44, 39, 35, 0.28)";
  for (let i = 0; i < 70; i++) {
    const a = i * 2.39996;
    const r = Math.sqrt(i / 70) * 38;
    const sx = 64 + Math.cos(a) * r;
    const sy = 62 + Math.sin(a) * r;
    ctx.fillRect(sx, sy, 1.8, 1.8);
  }
});
smokePuffTex.wrapS = THREE.ClampToEdgeWrapping;
smokePuffTex.wrapT = THREE.ClampToEdgeWrapping;

// ============================================================================
// 5. DYNAMIC GEOLOGY PARAMETERIZATION (PHASES 1–10)
// ============================================================================
function getPhaseParams(p) {
  const approach = smoothstep(0.0, 1.0, p);
  const bend = smoothstep(1.0, 2.0, p);
  const shallowSub = smoothstep(2.0, 3.0, p);
  const deepSub = smoothstep(3.0, 4.0, p);
  const waterRelease = smoothstep(4.0, 5.0, p);
  const partialMelt = smoothstep(5.0, 6.0, p);
  const magmaForm = smoothstep(6.0, 7.0, p);
  const magmaRise = smoothstep(7.0, 8.0, p);
  const volcanoGrow = smoothstep(8.0, 9.0, p);
  const activeErupt = smoothstep(9.0, 9.6, p);

  return {
    approach,
    bend,
    shallowSub,
    deepSub,
    waterRelease,
    partialMelt,
    magmaForm,
    magmaRise,
    volcanoGrow,
    activeErupt,
    plateShiftRight: (1 - approach) * 6.5,
    slabLength: shallowSub * 18 + deepSub * 33
  };
}

// Compute curved oceanic plate centerline (top & bottom surfaces) from X_MIN to current tip.
// Cleanly clamps tip against Y_BOT = -30 so the diving slab rests flush on the bottom cutaway border!
function computeSlabProfile(p, numSamples = 56) {
  const prm = getPhaseParams(p);
  const flatEnd = -20 + prm.approach * 10; // -20 -> -10
  const maxDiveLen = prm.slabLength; // 0 -> 51
  const upperThick = 2.0;
  const totalThick = 7.2;

  const ptsTop = [];
  const ptsMid = [];
  const ptsBot = [];

  const flatLen = flatEnd - X_MIN;
  const totalLen = flatLen + maxDiveLen;

  for (let i = 0; i <= numSamples; i++) {
    const s = (i / numSamples) * totalLen;
    let x, y;
    if (s <= flatLen) {
      x = X_MIN + s;
      if (x > flatEnd - 18) {
        const u = (x - (flatEnd - 18)) / 18;
        const bendCurve = u * u * (3 - 2 * u);
        y = -0.6 - bendCurve * (prm.bend * 4.4 + prm.shallowSub * 1.8);
      } else {
        y = -0.6;
      }
    } else {
      const d = s - flatLen;
      const startY = -0.6 - (prm.bend * 4.4 + prm.shallowSub * 1.8);
      const angle = 0.56 + 0.09 * prm.deepSub;
      x = flatEnd + Math.cos(angle) * d;
      y = startY - Math.sin(angle) * d - 0.0022 * d * d;
    }
    // Keep top edge within block bottom
    if (y < Y_BOT + 0.2) {
      const over = Y_BOT + 0.2 - y;
      y = Y_BOT + 0.2;
      x -= over * 0.5;
    }
    ptsTop.push(new THREE.Vector2(x, y));
  }

  for (let i = 0; i <= numSamples; i++) {
    const prev = ptsTop[Math.max(0, i - 1)];
    const next = ptsTop[Math.min(numSamples, i + 1)];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    const nx = ty / len;
    const ny = -tx / len;

    const midX = ptsTop[i].x + nx * upperThick;
    const midY = Math.max(Y_BOT + 0.05, ptsTop[i].y + ny * upperThick);
    const botX = ptsTop[i].x + nx * totalThick;
    const botY = Math.max(Y_BOT, ptsTop[i].y + ny * totalThick);

    ptsMid.push(new THREE.Vector2(midX, midY));
    ptsBot.push(new THREE.Vector2(botX, botY));
  }

  return { ptsTop, ptsMid, ptsBot };
}

// Smooth organic continental terrain heightfield Y(x, z, p) with volcanic arc
function getContinentalBaseY(x, z, p) {
  const prm = getPhaseParams(p);
  const shift = prm.plateShiftRight;
  const lx = x - shift;

  // Coastal organic shoreline meander along Z
  const coastWave = Math.sin(z * 0.14 + 0.6) * 2.2 + Math.cos(z * 0.29 - 0.5) * 1.1;
  const rx = lx + coastWave * smoothstep(-10, 4, lx) * (1 - smoothstep(26, 48, lx));

  let y;
  if (rx < -4) {
    // Submarine trench wall / continental slope rising from trench floor
    const t = THREE.MathUtils.clamp((rx + 10) / 6, 0, 1);
    const s = t * t * (3 - 2 * t);
    y = -4.2 + s * (5.0 + prm.bend * 0.5);
  } else if (rx <= 6) {
    // Coastal shelf to low forested plain
    const t = (rx + 4) / 10;
    const s = t * t * (3 - 2 * t);
    y = 0.8 + s * (4.1 + prm.bend * 0.45);
  } else {
    // Broad inland mountain belt & back-arc plain (peaks around x = 24..34)
    const ridgeCenter = 28 - z * 0.16; // gentle diagonal arc like reference illustration
    const distRidge = (lx - ridgeCenter) / 17.5;
    const ridgeEnv = Math.exp(-distRidge * distRidge);
    const uplift = 2.6 + prm.shallowSub * 2.0 + prm.deepSub * 2.6 + prm.partialMelt * 0.8;

    // Multi-frequency topographic spurs & valleys so contour lines curve naturally
    const spurs =
      Math.sin(lx * 0.22 + z * 0.19) * 1.25 +
      Math.cos(lx * 0.38 - z * 0.27 + 0.8) * 0.72 +
      Math.sin(lx * 0.62 + z * 0.51) * 0.32;

    const backSlope = smoothstep(42, 62, lx) * -1.1;
    y = 4.9 + ridgeEnv * uplift + spurs * (0.28 + 0.72 * ridgeEnv) * (0.45 + 0.55 * prm.deepSub) + backSlope;

    // Subtle mid-arc peak between VOLC1 and VOLC2
    const dm = Math.hypot((lx - 26.5) / 8.5, (z - 8.5) / 9.5);
    if (dm < 2.2) {
      y += Math.exp(-dm * dm * 1.15) * (2.6 + prm.deepSub * 2.2 + prm.volcanoGrow * 2.0);
    }

    // Keep inland lowlands safely above sea level so no accidental inland blue puddle appears
    if (lx > 10) {
      y = Math.max(y, WATER_Y + 0.65);
    }
  }

  return y;
}

function getContinentalY(x, z, p) {
  const prm = getPhaseParams(p);
  let y = getContinentalBaseY(x, z, p);

  // PHASE 9: Terrain deforms organically to grow TWO volcanoes along the volcanic arc!
  if (prm.volcanoGrow > 0.001) {
    // 1) Front Cutaway Stratovolcano (sliced cleanly at z = +HALF_Z)
    {
      const dx = x - VOLC1_X;
      const dz = z - VOLC1_Z;
      const r = Math.hypot(dx, dz);
      if (r < 22) {
        const ang = Math.atan2(dz, dx);
        const cone = 10.6 * prm.volcanoGrow * Math.exp(-(r * r) / (2 * 6.4 * 6.4));
        const gullies =
          -0.48 * prm.volcanoGrow * Math.sin(ang * 9 + 0.5) * Math.exp(-Math.pow((r - 6.8) / 3.4, 2));
        const craterW = smoothstep(8.35, 9.25, p);
        const crater = 2.4 * craterW * Math.exp(-(r * r) / (2 * 1.35 * 1.35));
        y += cone + gullies - crater;
      }
    }

    // 2) Main Back Stratovolcano (taller intact cone with radial gullies & crater)
    {
      const dx = x - VOLC2_X;
      const dz = z - VOLC2_Z;
      const r = Math.hypot(dx, dz);
      if (r < 25) {
        const ang = Math.atan2(dz, dx);
        const cone = 14.8 * prm.volcanoGrow * Math.exp(-(r * r) / (2 * 7.6 * 7.6));
        const gullies =
          -0.68 * prm.volcanoGrow * Math.sin(ang * 11 + 1.1) * Math.exp(-Math.pow((r - 8.2) / 4.0, 2));
        const craterW = smoothstep(8.35, 9.25, p);
        const crater = 3.2 * craterW * Math.exp(-(r * r) / (2 * 1.55 * 1.55));
        y += cone + gullies - crater;
      }
    }
  }

  return y;
}

// ============================================================================
// 6. CUSTOM LIGNE CLAIRE GLSL SHADERS (CONTOUR TERRAIN + CUTAWAY STRATA)
// ============================================================================
const terrainShaderUniforms = {
  uInkColor: { value: new THREE.Color(PALETTE.ink) },
  uWaterY: { value: WATER_Y }
};

function createContourTerrainMaterial() {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.0,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uInkColor = terrainShaderUniforms.uInkColor;
    shader.uniforms.uWaterY = terrainShaderUniforms.uWaterY;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
         varying vec3 vWorldPos;
         varying vec3 vWorldNorm;`
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
         vec4 myWPos = modelMatrix * vec4(transformed, 1.0);
         vWorldPos = myWPos.xyz;
         vWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform vec3 uInkColor;
         uniform float uWaterY;
         varying vec3 vWorldPos;
         varying vec3 vWorldNorm;

         float hash21(vec2 p) {
           p = fract(p * vec2(123.34, 456.21));
           p += dot(p, p + 45.32);
           return fract(p.x * p.y);
         }`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         float elev = vWorldPos.y;
         float slopeMask = smoothstep(0.008, 0.055, length(vec2(dFdx(elev), dFdy(elev))));
         float aboveWater = smoothstep(uWaterY - 0.15, uWaterY + 0.35, elev);

         // Minor topographic contour lines every 0.95 units
         float minorStep = 0.95;
         float minorDist = abs(fract(elev / minorStep - 0.5) - 0.5) / max(fwidth(elev / minorStep), 0.0001);
         float minorLine = (1.0 - smoothstep(0.55, 1.35, minorDist)) * slopeMask;

         // Major index contours every 3.80 units (every 4th line)
         float majorStep = 3.80;
         float majorDist = abs(fract(elev / majorStep - 0.5) - 0.5) / max(fwidth(elev / majorStep), 0.0001);
         float majorLine = (1.0 - smoothstep(0.8, 1.65, majorDist)) * slopeMask;

         // Shoreline ink contour right at water level
         float shoreDist = abs(elev - uWaterY) / max(fwidth(elev), 0.0001);
         float shoreLine = (1.0 - smoothstep(0.85, 1.75, shoreDist)) * slopeMask;

         float contourInk = max(minorLine * 0.36, majorLine * 0.62) * (0.28 + 0.72 * aboveWater);
         contourInk = max(contourInk, shoreLine * 0.55);

         // Subtle vintage paper lithograph grain
         float grain = (hash21(floor(vWorldPos.xz * 4.5)) - 0.5) * 0.035;
         diffuseColor.rgb = clamp(diffuseColor.rgb + vec3(grain), 0.0, 1.0);
         diffuseColor.rgb = mix(diffuseColor.rgb, uInkColor, clamp(contourInk, 0.0, 0.78));`
      );
  };

  return mat;
}

const strataUniforms = {
  uInkColor: { value: new THREE.Color(PALETTE.ink) },
  uSoil: { value: new THREE.Color(PALETTE.strataSoil) },
  uSandstone: { value: new THREE.Color(PALETTE.strataSandstone) },
  uOchre: { value: new THREE.Color(PALETTE.strataOchre) },
  uBuff: { value: new THREE.Color(PALETTE.strataBuff) },
  uSage1: { value: new THREE.Color(PALETTE.strataSage1) },
  uSage2: { value: new THREE.Color(PALETTE.strataSage2) },
  uWarmWedge: { value: new THREE.Color(PALETTE.strataMantleWarm) },
  uAstheno: { value: new THREE.Color(PALETTE.strataAstheno) },
  uVolcAsh1: { value: new THREE.Color(0x9d8f80) },
  uVolcAsh2: { value: new THREE.Color(0xc9b99e) },
  uVolcDark: { value: new THREE.Color(0x786c61) },
  uDeepSub: { value: 1.0 },
  uPartialMelt: { value: 1.0 },
  uVolcGrow: { value: 1.0 },
  uContLeftX: { value: -10.0 },
  uVolc1X: { value: VOLC1_X },
  uHalfZ: { value: HALF_Z }
};

function createCutawayStrataMaterial() {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.94,
    metalness: 0.0,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0
  });

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, strataUniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
         varying vec3 vWorldPos;
         varying vec3 vWorldNorm;`
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
         vec4 myWPos = modelMatrix * vec4(transformed, 1.0);
         vWorldPos = myWPos.xyz;
         vWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform vec3 uInkColor;
         uniform vec3 uSoil;
         uniform vec3 uSandstone;
         uniform vec3 uOchre;
         uniform vec3 uBuff;
         uniform vec3 uSage1;
         uniform vec3 uSage2;
         uniform vec3 uWarmWedge;
         uniform vec3 uAstheno;
         uniform vec3 uVolcAsh1;
         uniform vec3 uVolcAsh2;
         uniform vec3 uVolcDark;
         uniform float uDeepSub;
         uniform float uPartialMelt;
         uniform float uVolcGrow;
         uniform float uContLeftX;
         uniform float uVolc1X;
         uniform float uHalfZ;
         varying vec3 vWorldPos;
         varying vec3 vWorldNorm;

         float sHash(vec2 p) {
           p = fract(p * vec2(127.1, 311.7));
           p += dot(p, p + 34.5);
           return fract(p.x * p.y);
         }

         float inkLine(float val, float target, float pxWidth) {
           float fw = max(fwidth(val), 0.0005);
           float d = abs(val - target) / fw;
           return 1.0 - smoothstep(pxWidth * 0.55, pxWidth * 1.15, d);
         }`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         float x = vWorldPos.x;
         float y = vWorldPos.y;
         float z = vWorldPos.z;

         // Gentle stratigraphic fold/dip across the continental block (continuous around corner!)
         float fold =
           sin(x * 0.045 + 0.6) * 0.95 +
           cos(z * 0.055 - 0.3) * 0.65 -
           smoothstep(-10.0, 26.0, x) * 1.2 +
           smoothstep(34.0, 62.0, x) * 1.6;
         float sy = y - fold;

         // Base geological strata column (top-to-bottom vintage textbook cross-section)
         vec3 col = uAstheno;
         float line = 0.0;

         // Oceanic side beneath the slab only shows Bovenmantel + Asthenosfeer
         float isCont = smoothstep(uContLeftX - 1.5, uContLeftX + 1.5, x);

         // Strata boundaries
         float bAstheno = -17.8;
         float bSageLow = -14.0;
         float bBuffThin = -12.6;
         float bSageMid = -9.6;
         float bOchreLow = -4.2;
         float bSandstone = 1.6;

         if (sy >= bSandstone) {
           col = mix(uSage1, uSandstone, isCont);
           // Procedural lithographic sandstone stipple dots
           vec2 cell = floor(vec2(x + z, y) * 3.1);
           vec2 fcell = fract(vec2(x + z, y) * 3.1) - 0.5;
           float rnd = sHash(cell);
           float dotMask = step(0.62, rnd) * (1.0 - smoothstep(0.14, 0.24, length(fcell)));
           col = mix(col, uInkColor, dotMask * 0.34 * isCont);
         } else if (sy >= bOchreLow) {
           col = mix(uSage1, uOchre, isCont);
           // Subtle fine sedimentary bedding lines inside ochre crust
           float subBed = inkLine(sy, -1.2, 0.75) * 0.28 * isCont;
           line = max(line, subBed);
         } else if (sy >= bSageMid) {
           col = mix(uSage1, uSage1, 1.0);
           float subBed = inkLine(sy, -6.9, 0.7) * 0.25;
           line = max(line, subBed);
         } else if (sy >= bBuffThin) {
           col = mix(uSage2, uBuff, isCont);
         } else if (sy >= bSageLow) {
           col = uSage2;
         } else if (sy >= bAstheno) {
           col = mix(uSage2, uBuff, 0.38);
         } else {
           col = uAstheno;
         }

         // Crisp dark ink stratum boundary lines
         line = max(line, inkLine(sy, bSandstone, 1.25) * isCont);
         line = max(line, inkLine(sy, bOchreLow, 1.25) * isCont);
         line = max(line, inkLine(sy, bSageMid, 1.15));
         line = max(line, inkLine(sy, bBuffThin, 1.0) * isCont);
         line = max(line, inkLine(sy, bSageLow, 1.05));
         line = max(line, inkLine(sy, bAstheno, 1.35));

         // Warm subtle thermal gradient inside the Mantle Wedge above the subducting slab
         if (uDeepSub > 0.02 && x > 4.0 && x < 42.0 && y < -6.5 && y > -19.5 && z > uHalfZ - 1.5) {
           float wd = length(vec2((x - 21.0) / 14.5, (y + 13.5) / 6.2));
           if (wd < 1.0) {
             float heat = (1.0 - wd * wd) * (0.35 * uDeepSub + 0.45 * uPartialMelt);
             col = mix(col, uWarmWedge, clamp(heat, 0.0, 0.72));
           }
         }

         // Arched volcanic tephra/lava strata inside the sliced Front Cutaway Volcano!
         if (uVolcGrow > 0.05 && z > uHalfZ - 1.2) {
           float dxv = x - uVolc1X;
           // Curved unconformity base rises gently toward the outer cone flanks so layers taper seamlessly
           float baseArchY = 6.9 + 0.35 * fold + 0.016 * dxv * dxv;
           if (abs(dxv) < 17.5 && y > baseArchY) {
             float coneCoord = (y - baseArchY) + abs(dxv) * 0.52;
             float band = floor(coneCoord / 1.45);
             float m = mod(band, 3.0);
             vec3 vCol = (m < 0.5) ? uVolcAsh1 : ((m < 1.5) ? uVolcAsh2 : uVolcDark);
             float vBlend = smoothstep(baseArchY, baseArchY + 0.45, y) * smoothstep(0.05, 0.35, uVolcGrow);
             col = mix(col, vCol, vBlend);
             float vLine = 1.0 - smoothstep(0.55, 1.25, abs(fract(coneCoord / 1.45 - 0.5) - 0.5) / max(fwidth(coneCoord / 1.45), 0.0005));
             line = max(line, vLine * 0.75 * vBlend);
             line = max(line, inkLine(y, baseArchY + 0.12, 1.25) * vBlend);
           }
         }

         // Fine lithograph paper micro-texture
         float pGrain = (sHash(floor(vec2(x + z * 0.7, y) * 3.8)) - 0.5) * 0.03;
         col = clamp(col + vec3(pGrain), 0.0, 1.0);

         // Slightly deepen the right-side cutaway face so isometric corner pops
         float rightShade = smoothstep(0.5, 0.9, vWorldNorm.x);
         col *= mix(1.0, 0.89, rightShade);

         diffuseColor.rgb = mix(col, uInkColor, clamp(line * 0.88, 0.0, 0.9));`
      );
  };

  return mat;
}

// ============================================================================
// 7. SCENE GEOMETRY BUILDERS & CLICKABLE REGISTRY
// ============================================================================
const diorama = new THREE.Group();
scene.add(diorama);

const clickableObjects = [];
const highlightTargets = {};

function registerClickable(mesh, featureId, targetKey, baseColorHex = 0x000000, baseIntensity = 0) {
  if (!highlightTargets[targetKey]) {
    highlightTargets[targetKey] = { meshes: [], baseColor: new THREE.Color(baseColorHex), baseIntensity };
  }
  highlightTargets[targetKey].meshes.push(mesh);
  mesh.userData.featureId = featureId;
  clickableObjects.push(mesh);
}

// Soft floating contact shadow underneath the cutaway block
{
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(BLOCK_W + 26, CUT_DEPTH + 24),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.95,
      depthWrite: false
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(5, Y_BOT - 2.6, -4);
  scene.add(shadowPlane);
}

// Helper: deformable ribbon mesh (4 strips + 2 end caps)
function createDeformableRibbonMesh(numCols, material) {
  const geom = new THREE.BufferGeometry();
  const totalVerts = numCols * 6 * 4 + 12;
  const positions = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));

  let uIdx = 0;
  for (let strip = 0; strip < 4; strip++) {
    for (let i = 0; i < numCols; i++) {
      const u0 = i / numCols;
      const u1 = (i + 1) / numCols;
      uvs[uIdx++] = u0; uvs[uIdx++] = 1;
      uvs[uIdx++] = u0; uvs[uIdx++] = 0;
      uvs[uIdx++] = u1; uvs[uIdx++] = 1;
      uvs[uIdx++] = u1; uvs[uIdx++] = 1;
      uvs[uIdx++] = u0; uvs[uIdx++] = 0;
      uvs[uIdx++] = u1; uvs[uIdx++] = 0;
    }
  }

  const mesh = new THREE.Mesh(geom, material);
  mesh.frustumCulled = false;
  return { mesh, geom, numCols };
}

function updateRibbonMesh(ribbon, ptsTop, ptsBot, zFront, zBack) {
  const pos = ribbon.geom.attributes.position.array;
  const n = ribbon.numCols;
  let k = 0;

  const pushTri = (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    pos[k++] = ax; pos[k++] = ay; pos[k++] = az;
    pos[k++] = bx; pos[k++] = by; pos[k++] = bz;
    pos[k++] = cx; pos[k++] = cy; pos[k++] = cz;
  };
  const pushQuad = (a, b, c, d) => {
    pushTri(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    pushTri(c[0], c[1], c[2], b[0], b[1], b[2], d[0], d[1], d[2]);
  };

  for (let i = 0; i < n; i++) {
    pushQuad(
      [ptsTop[i].x, ptsTop[i].y, zFront],
      [ptsBot[i].x, ptsBot[i].y, zFront],
      [ptsTop[i + 1].x, ptsTop[i + 1].y, zFront],
      [ptsBot[i + 1].x, ptsBot[i + 1].y, zFront]
    );
  }
  for (let i = 0; i < n; i++) {
    pushQuad(
      [ptsTop[i + 1].x, ptsTop[i + 1].y, zBack],
      [ptsBot[i + 1].x, ptsBot[i + 1].y, zBack],
      [ptsTop[i].x, ptsTop[i].y, zBack],
      [ptsBot[i].x, ptsBot[i].y, zBack]
    );
  }
  for (let i = 0; i < n; i++) {
    pushQuad(
      [ptsTop[i].x, ptsTop[i].y, zBack],
      [ptsTop[i].x, ptsTop[i].y, zFront],
      [ptsTop[i + 1].x, ptsTop[i + 1].y, zBack],
      [ptsTop[i + 1].x, ptsTop[i + 1].y, zFront]
    );
  }
  for (let i = 0; i < n; i++) {
    pushQuad(
      [ptsBot[i].x, ptsBot[i].y, zFront],
      [ptsBot[i].x, ptsBot[i].y, zBack],
      [ptsBot[i + 1].x, ptsBot[i + 1].y, zFront],
      [ptsBot[i + 1].x, ptsBot[i + 1].y, zBack]
    );
  }
  pushQuad(
    [ptsTop[0].x, ptsTop[0].y, zBack],
    [ptsBot[0].x, ptsBot[0].y, zBack],
    [ptsTop[0].x, ptsTop[0].y, zFront],
    [ptsBot[0].x, ptsBot[0].y, zFront]
  );
  pushQuad(
    [ptsTop[n].x, ptsTop[n].y, zFront],
    [ptsBot[n].x, ptsBot[n].y, zFront],
    [ptsTop[n].x, ptsTop[n].y, zBack],
    [ptsBot[n].x, ptsBot[n].y, zBack]
  );

  ribbon.geom.attributes.position.needsUpdate = true;
  ribbon.geom.computeVertexNormals();
  ribbon.geom.computeBoundingSphere();
}

// Helper: deformable vertical curtain strip along an arbitrary polyline of (x, topY, z) down to botY
function createCurtainMesh(numSegs, material) {
  const geom = new THREE.BufferGeometry();
  const positions = new Float32Array(numSegs * 6 * 3);
  geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const mesh = new THREE.Mesh(geom, material);
  mesh.frustumCulled = false;
  return { mesh, geom, numSegs };
}

function updateCurtainMesh(curtain, topPts, botY, flipWinding = false) {
  const pos = curtain.geom.attributes.position.array;
  const n = curtain.numSegs;
  let k = 0;
  for (let i = 0; i < n; i++) {
    const a = topPts[i];
    const b = topPts[i + 1];
    if (!flipWinding) {
      // Tri 1: aTop, aBot, bTop
      pos[k++] = a.x; pos[k++] = a.y; pos[k++] = a.z;
      pos[k++] = a.x; pos[k++] = botY; pos[k++] = a.z;
      pos[k++] = b.x; pos[k++] = b.y; pos[k++] = b.z;
      // Tri 2: bTop, aBot, bBot
      pos[k++] = b.x; pos[k++] = b.y; pos[k++] = b.z;
      pos[k++] = a.x; pos[k++] = botY; pos[k++] = a.z;
      pos[k++] = b.x; pos[k++] = botY; pos[k++] = b.z;
    } else {
      pos[k++] = b.x; pos[k++] = b.y; pos[k++] = b.z;
      pos[k++] = b.x; pos[k++] = botY; pos[k++] = b.z;
      pos[k++] = a.x; pos[k++] = a.y; pos[k++] = a.z;
      pos[k++] = a.x; pos[k++] = a.y; pos[k++] = a.z;
      pos[k++] = b.x; pos[k++] = botY; pos[k++] = b.z;
      pos[k++] = a.x; pos[k++] = botY; pos[k++] = a.z;
    }
  }
  curtain.geom.attributes.position.needsUpdate = true;
  curtain.geom.computeVertexNormals();
  curtain.geom.computeBoundingSphere();
}

// Helper: crisp dark-ink polyline
const inkLineMat = new THREE.LineBasicMaterial({ color: PALETTE.ink });
const inkLineSoftMat = new THREE.LineBasicMaterial({
  color: PALETTE.ink,
  transparent: true,
  opacity: 0.72
});

function createInkPolyline(numPts, mat = inkLineMat) {
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(numPts * 3), 3));
  const line = new THREE.Line(geom, mat);
  line.frustumCulled = false;
  diorama.add(line);
  return line;
}

function setPolylinePoints(line, pts) {
  const arr = line.geometry.attributes.position.array;
  for (let i = 0; i < pts.length; i++) {
    arr[i * 3] = pts[i].x;
    arr[i * 3 + 1] = pts[i].y;
    arr[i * 3 + 2] = pts[i].z;
  }
  line.geometry.attributes.position.needsUpdate = true;
}

// --- A. UNIFIED GEOLOGICAL CUTAWAY BLOCK WALLS (FRONT, RIGHT, BACK, LEFT, BOTTOM) ---
const WALL_X_SEGS = 110;
const WALL_Z_SEGS = 64;
const strataMaterial = createCutawayStrataMaterial();

const frontWall = createCurtainMesh(WALL_X_SEGS, strataMaterial);
const backWall = createCurtainMesh(WALL_X_SEGS, strataMaterial);
const rightWall = createCurtainMesh(WALL_Z_SEGS, strataMaterial);
const leftWall = createCurtainMesh(WALL_Z_SEGS, strataMaterial);
[frontWall, backWall, rightWall, leftWall].forEach((w) => {
  w.mesh.receiveShadow = true;
  w.mesh.userData.isCutawayWall = true;
  diorama.add(w.mesh);
});
registerClickable(frontWall.mesh, "continental-plate", "continentalCrust", 0x000000, 0);
registerClickable(rightWall.mesh, "continental-plate", "continentalCrust", 0x000000, 0);
registerClickable(frontWall.mesh, "mantle-wedge", "mantleWedge", 0x000000, 0);

// Solid bottom block cap
{
  const botCap = new THREE.Mesh(
    new THREE.PlaneGeometry(BLOCK_W, CUT_DEPTH),
    new THREE.MeshStandardMaterial({ color: 0x6b3220, roughness: 0.96 })
  );
  botCap.rotation.x = Math.PI / 2;
  botCap.position.set(0, Y_BOT, 0);
  diorama.add(botCap);
}

// --- B. OCEANIC PLATE & SUBDUCTING SLAB (TWO-BAND CHARCOAL-SLATE LITHOSPHERE) ---
const SLAB_SEGS = 56;
const oceanicUpperRibbon = createDeformableRibbonMesh(
  SLAB_SEGS,
  new THREE.MeshStandardMaterial({
    color: PALETTE.oceanicUpper,
    roughness: 0.92,
    metalness: 0.02,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0
  })
);
const oceanicLowerRibbon = createDeformableRibbonMesh(
  SLAB_SEGS,
  new THREE.MeshStandardMaterial({
    color: PALETTE.oceanicLower,
    roughness: 0.94,
    metalness: 0.02,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0
  })
);
oceanicUpperRibbon.mesh.castShadow = true;
oceanicUpperRibbon.mesh.receiveShadow = true;
oceanicLowerRibbon.mesh.receiveShadow = true;
diorama.add(oceanicUpperRibbon.mesh, oceanicLowerRibbon.mesh);

registerClickable(oceanicUpperRibbon.mesh, "oceanic-plate", "oceanicCrust", 0x000000, 0);
registerClickable(oceanicLowerRibbon.mesh, "subduction-zone", "subductionSlab", 0x000000, 0);
oceanicUpperRibbon.mesh.userData.isSlab = true;
oceanicLowerRibbon.mesh.userData.isSlab = true;

// Trench Sediment / Accretionary Wedge on top of oceanic crust near trench
const sedimentRibbon = createDeformableRibbonMesh(
  SLAB_SEGS,
  new THREE.MeshStandardMaterial({
    color: PALETTE.sediment,
    roughness: 0.96,
    metalness: 0.0,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0
  })
);
diorama.add(sedimentRibbon.mesh);
registerClickable(sedimentRibbon.mesh, "trench", "trench", 0x000000, 0);

// Crisp ink outlines along slab top, basalt-crust seam, slab bottom (front & back) + seafloor ridge lines
const slabInkTopFront = createInkPolyline(SLAB_SEGS + 1);
const slabInkMidFront = createInkPolyline(SLAB_SEGS + 1, inkLineSoftMat);
const slabInkBotFront = createInkPolyline(SLAB_SEGS + 1);
const slabInkTopBack = createInkPolyline(SLAB_SEGS + 1);
const slabInkBotBack = createInkPolyline(SLAB_SEGS + 1);

// Subtle submerged bathymetric trench contour strokes on the seafloor
const seafloorBathLines = [];
for (let i = 0; i < 4; i++) {
  seafloorBathLines.push(createInkPolyline(24, new THREE.LineBasicMaterial({
    color: 0x1a2832,
    transparent: true,
    opacity: 0.42
  })));
}

// --- C. MATTE CONTINENTAL TERRAIN WITH TOPOGRAPHIC CONTOUR SHADER ---
const CONT_COLS = 110;
const CONT_ROWS = 64;
const terrainGeom = new THREE.PlaneGeometry(76, CUT_DEPTH, CONT_COLS, CONT_ROWS);
terrainGeom.rotateX(-Math.PI / 2);
terrainGeom.setAttribute(
  "color",
  new THREE.BufferAttribute(new Float32Array(terrainGeom.attributes.position.count * 3), 3)
);

const terrainMat = createContourTerrainMaterial();
const terrainSurfaceMesh = new THREE.Mesh(terrainGeom, terrainMat);
terrainSurfaceMesh.castShadow = true;
terrainSurfaceMesh.receiveShadow = true;
terrainSurfaceMesh.userData.isTerrainWithVolcano = true;
diorama.add(terrainSurfaceMesh);
registerClickable(terrainSurfaceMesh, "volcano", "volcano", 0x000000, 0);

// Crater warm lava pools for BOTH volcanoes (Phase 9-10)
const craterPoolMat = new THREE.MeshBasicMaterial({ color: PALETTE.magmaOuter });
const craterPool1 = new THREE.Mesh(new THREE.CircleGeometry(1.15, 20), craterPoolMat);
craterPool1.rotation.x = -Math.PI / 2;
const craterPool2 = new THREE.Mesh(new THREE.CircleGeometry(1.45, 24), craterPoolMat);
craterPool2.rotation.x = -Math.PI / 2;
diorama.add(craterPool1, craterPool2);

// --- D. TRANSLUCENT OCEAN WATER VOLUME + CRISP INK WATER BOX EDGES ---
const oceanRibbon = createDeformableRibbonMesh(
  SLAB_SEGS,
  new THREE.MeshStandardMaterial({
    color: PALETTE.oceanWaterBody,
    roughness: 0.32,
    metalness: 0.04,
    transparent: true,
    opacity: 0.56,
    depthWrite: false
  })
);
diorama.add(oceanRibbon.mesh);

const oceanSurfGeom = new THREE.PlaneGeometry(72, CUT_DEPTH - 0.16, 64, 28);
oceanSurfGeom.rotateX(-Math.PI / 2);
const oceanSurfCols = new Float32Array(oceanSurfGeom.attributes.position.count * 3);
oceanSurfGeom.setAttribute("color", new THREE.BufferAttribute(oceanSurfCols, 3));

const oceanSurfMesh = new THREE.Mesh(
  oceanSurfGeom,
  new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.28,
    metalness: 0.05,
    transparent: true,
    opacity: 0.78,
    depthWrite: false
  })
);
oceanSurfMesh.receiveShadow = true;
diorama.add(oceanSurfMesh);

// Crisp Ligne Claire ink lines framing the translucent water volume
const waterInkTopRect = createInkPolyline(5);
const waterInkCorners = new THREE.LineSegments(
  new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(8 * 3), 3)),
  inkLineMat
);
waterInkCorners.frustumCulled = false;
diorama.add(waterInkCorners);

// --- E. OUTER BLOCK LIGNE CLAIRE INK OUTLINES ---
const inkFrontTopRim = createInkPolyline(WALL_X_SEGS + 1);
const inkBackTopRim = createInkPolyline(WALL_X_SEGS + 1);
const inkRightTopRim = createInkPolyline(WALL_Z_SEGS + 1);
const inkLeftTopRim = createInkPolyline(WALL_Z_SEGS + 1);
const inkBlockBoxLines = new THREE.LineSegments(
  new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(16 * 3), 3)),
  inkLineMat
);
inkBlockBoxLines.frustumCulled = false;
diorama.add(inkBlockBoxLines);

// --- F. LIGNE CLAIRE MAGMA SYSTEM ON THE CUTAWAY PLANE ---
// Helper: builds a 2.5D flat-extruded cutaway magma shape + crisp dark-ink outline right on z = +HALF_Z
function createCutawayMagmaPiece(shape, zOffset, fillColorHex, outline = true) {
  const grp = new THREE.Group();
  const geom = new THREE.ExtrudeGeometry(shape, { depth: 0.26, bevelEnabled: false, curveSegments: 28 });
  const mat = new THREE.MeshStandardMaterial({
    color: fillColorHex,
    roughness: 0.85,
    metalness: 0.0,
    emissive: new THREE.Color(fillColorHex),
    emissiveIntensity: 0.14
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.z = HALF_Z + zOffset;
  grp.add(mesh);

  if (outline) {
    const pts2d = shape.getPoints(48);
    const pts3d = pts2d.map((pt) => new THREE.Vector3(pt.x, pt.y, HALF_Z + zOffset + 0.28));
    pts3d.push(pts3d[0].clone());
    const outLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts3d), inkLineMat);
    grp.add(outLine);
  }
  return { group: grp, mesh, mat };
}

// 1) Partial Melting Zone (Phase 6) — nestled right above the diving slab in the asthenosphere
const meltZoneGroup = new THREE.Group();
diorama.add(meltZoneGroup);

const meltOuterShape = new THREE.Shape()
  .moveTo(-10.2, -1.8)
  .quadraticCurveTo(-2.2, 4.6, 9.6, 3.6)
  .quadraticCurveTo(11.6, -2.2, 4.8, -5.6)
  .quadraticCurveTo(-3.2, -5.2, -10.2, -1.8);
const meltOuter = createCutawayMagmaPiece(meltOuterShape, 0.06, PALETTE.magmaOuter, true);
meltZoneGroup.add(meltOuter.group);

const meltInnerShape = new THREE.Shape().absellipse(0.4, -0.7, 5.2, 2.2, 0, Math.PI * 2, false, 0);
const meltInner = createCutawayMagmaPiece(meltInnerShape, 0.14, PALETTE.magmaInner, false);
meltZoneGroup.add(meltInner.group);

meltZoneGroup.position.set(24.0, -21.2, 0);
registerClickable(meltOuter.mesh, "partial-melting-zone", "partialMeltingZone", PALETTE.magmaOuter, 0.14);
registerClickable(meltInner.mesh, "partial-melting-zone", "partialMeltingZone", PALETTE.magmaInner, 0.14);

// 2) Twin Bulbous Magma Chambers (Phase 7) — matching the iconic cutaway illustration!
const chamber1Group = new THREE.Group();
chamber1Group.position.set(VOLC1_X, -6.8, 0);
diorama.add(chamber1Group);

const chamber1Shape = new THREE.Shape()
  .moveTo(0, 4.1)
  .bezierCurveTo(3.4, 3.8, 5.2, 1.5, 4.9, -0.9)
  .bezierCurveTo(4.6, -3.2, 2.2, -4.3, 0, -4.2)
  .bezierCurveTo(-2.3, -4.2, -4.8, -3.0, -5.0, -0.6)
  .bezierCurveTo(-5.2, 1.8, -3.2, 3.8, 0, 4.1);
const chamber1 = createCutawayMagmaPiece(chamber1Shape, 0.2, PALETTE.magmaOuter, true);
const chamber1Core = createCutawayMagmaPiece(
  new THREE.Shape().absellipse(0, -0.2, 2.7, 2.0, 0, Math.PI * 2, false, 0),
  0.25,
  PALETTE.magmaInner,
  false
);
chamber1Group.add(chamber1.group, chamber1Core.group);
registerClickable(chamber1.mesh, "magma-chamber", "magmaChamber", PALETTE.magmaOuter, 0.14);

const chamber2Group = new THREE.Group();
chamber2Group.position.set(32.8, -9.2, 0);
diorama.add(chamber2Group);

const chamber2Shape = new THREE.Shape()
  .moveTo(0, 3.2)
  .bezierCurveTo(2.9, 2.9, 4.3, 1.1, 4.0, -0.9)
  .bezierCurveTo(3.7, -2.7, 1.7, -3.4, 0, -3.3)
  .bezierCurveTo(-2.0, -3.3, -4.0, -2.3, -4.1, -0.5)
  .bezierCurveTo(-4.2, 1.4, -2.6, 3.0, 0, 3.2);
const chamber2 = createCutawayMagmaPiece(chamber2Shape, 0.2, PALETTE.magmaOuter, true);
const chamber2Core = createCutawayMagmaPiece(
  new THREE.Shape().absellipse(0, -0.1, 2.1, 1.5, 0, Math.PI * 2, false, 0),
  0.25,
  PALETTE.magmaInner,
  false
);
chamber2Group.add(chamber2.group, chamber2Core.group);
registerClickable(chamber2.mesh, "magma-chamber", "magmaChamber", PALETTE.magmaOuter, 0.14);

// 3) Ink-Outlined Branching Feeder Dikes & Volcanic Necks on the Cutaway Face (Phase 8)
function createCutawayDike(pts2d, halfWidths, zOffset, phaseRange) {
  const curve = new THREE.SplineCurve(pts2d);
  const segs = 36;
  const leftPts = [];
  const rightPts = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    const nx = -tan.y;
    const ny = tan.x;
    const w = THREE.MathUtils.lerp(halfWidths[0], halfWidths[1], t);
    leftPts.push(new THREE.Vector2(pt.x + nx * w, pt.y + ny * w));
    rightPts.push(new THREE.Vector2(pt.x - nx * w, pt.y - ny * w));
  }

  // Fill triangle strip
  const fillGeom = new THREE.BufferGeometry();
  const fillPos = new Float32Array(segs * 6 * 3);
  let k = 0;
  const zFill = HALF_Z + zOffset;
  for (let i = 0; i < segs; i++) {
    const l0 = leftPts[i], r0 = rightPts[i], l1 = leftPts[i + 1], r1 = rightPts[i + 1];
    fillPos[k++] = l0.x; fillPos[k++] = l0.y; fillPos[k++] = zFill;
    fillPos[k++] = r0.x; fillPos[k++] = r0.y; fillPos[k++] = zFill;
    fillPos[k++] = l1.x; fillPos[k++] = l1.y; fillPos[k++] = zFill;
    fillPos[k++] = l1.x; fillPos[k++] = l1.y; fillPos[k++] = zFill;
    fillPos[k++] = r0.x; fillPos[k++] = r0.y; fillPos[k++] = zFill;
    fillPos[k++] = r1.x; fillPos[k++] = r1.y; fillPos[k++] = zFill;
  }
  fillGeom.setAttribute("position", new THREE.BufferAttribute(fillPos, 3));
  fillGeom.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: PALETTE.magmaOuter,
    roughness: 0.86,
    emissive: new THREE.Color(PALETTE.magmaOuter),
    emissiveIntensity: 0.14
  });
  const mesh = new THREE.Mesh(fillGeom, mat);
  diorama.add(mesh);
  registerClickable(mesh, "magma-chamber", "magmaChamber", PALETTE.magmaOuter, 0.14);

  const zLine = zFill + 0.05;
  const lineL = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(leftPts.map((p) => new THREE.Vector3(p.x, p.y, zLine))),
    inkLineMat
  );
  const lineR = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(rightPts.map((p) => new THREE.Vector3(p.x, p.y, zLine))),
    inkLineMat
  );
  diorama.add(lineL, lineR);

  return { mesh, lineL, lineR, segs, phaseRange };
}

const cutawayDikes = [
  // Root feeder 1: melting zone -> Main Chamber (tucked cleanly behind chamber lip)
  createCutawayDike(
    [new THREE.Vector2(20.0, -20.8), new THREE.Vector2(21.4, -15.8), new THREE.Vector2(21.8, -12.0), new THREE.Vector2(VOLC1_X, -9.8)],
    [1.1, 0.82],
    0.16,
    [6.7, 7.5]
  ),
  // Small branching root tendril off Root 1
  createCutawayDike(
    [new THREE.Vector2(21.5, -15.4), new THREE.Vector2(23.8, -13.6), new THREE.Vector2(25.2, -12.0)],
    [0.48, 0.12],
    0.15,
    [7.0, 7.6]
  ),
  // Root feeder 2: melting zone -> Secondary Chamber
  createCutawayDike(
    [new THREE.Vector2(27.8, -22.2), new THREE.Vector2(30.0, -17.5), new THREE.Vector2(31.8, -13.8), new THREE.Vector2(32.8, -11.6)],
    [0.92, 0.68],
    0.16,
    [6.85, 7.65]
  ),
  // Main Vertical Volcanic Neck: Main Chamber straight up through Front Cutaway Volcano into crater!
  createCutawayDike(
    [new THREE.Vector2(VOLC1_X, -3.1), new THREE.Vector2(VOLC1_X + 0.18, 3.0), new THREE.Vector2(VOLC1_X - 0.12, 9.8), new THREE.Vector2(VOLC1_X, 16.5)],
    [0.86, 0.48],
    0.18,
    [7.2, 8.6]
  ),
  // Side dikelet off the main volcanic neck inside the cone
  createCutawayDike(
    [new THREE.Vector2(VOLC1_X, 7.8), new THREE.Vector2(VOLC1_X - 1.9, 9.6), new THREE.Vector2(VOLC1_X - 3.0, 10.6)],
    [0.32, 0.08],
    0.17,
    [7.7, 8.5]
  ),
  // Secondary tapered magma intrusion rising from Chamber 2 into the upper crust (like reference!)
  createCutawayDike(
    [new THREE.Vector2(32.8, -6.2), new THREE.Vector2(33.2, -2.5), new THREE.Vector2(33.7, 1.8), new THREE.Vector2(34.0, 4.8)],
    [0.68, 0.14],
    0.18,
    [7.35, 8.4]
  )
];

// ============================================================================
// 8. VINTAGE TEXTBOOK PROCESS ARROWS, H2O DROPLETS & SMOKE PLUMES
// ============================================================================
function createInkArrow(colorHex, scale = 1.0) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.82,
    metalness: 0.0
  });
  const inkMat = new THREE.MeshBasicMaterial({ color: PALETTE.ink });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.5, 10), mat);
  shaft.rotation.z = -Math.PI / 2;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.18, 10), inkMat);
  collar.rotation.z = -Math.PI / 2;
  collar.position.x = 1.25;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.76, 1.65, 12), mat);
  head.rotation.z = -Math.PI / 2;
  head.position.x = 1.9;

  g.add(shaft, collar, head);
  g.scale.setScalar(scale);
  return g;
}

const oceanPlateArrowGroup = [];
for (let i = 0; i < 3; i++) {
  const m = createInkArrow(PALETTE.arrowOcean, 0.95);
  scene.add(m);
  oceanPlateArrowGroup.push({ mesh: m, offset: i / 3 });
}

const contPlateArrowGroup = [];
for (let i = 0; i < 2; i++) {
  const m = createInkArrow(PALETTE.arrowCont, 0.9);
  m.rotation.y = Math.PI;
  scene.add(m);
  contPlateArrowGroup.push({ mesh: m, offset: i / 2 });
}

const subductionArrows = [];
for (let i = 0; i < 4; i++) {
  const m = createInkArrow(PALETTE.arrowOcean, 0.92);
  scene.add(m);
  subductionArrows.push({ mesh: m, offset: i / 4 });
}

const waterArrows = [];
[
  [new THREE.Vector3(6, -18.5, HALF_Z + 0.7), new THREE.Vector3(9.5, -14.8, HALF_Z + 0.7), new THREE.Vector3(12.5, -11.5, HALF_Z + 0.7)],
  [new THREE.Vector3(14, -22.5, HALF_Z + 0.7), new THREE.Vector3(16.5, -18.5, HALF_Z + 0.7), new THREE.Vector3(18.5, -14.8, HALF_Z + 0.7)]
].forEach((pts) => {
  const curve = new THREE.CatmullRomCurve3(pts);
  for (let i = 0; i < 2; i++) {
    const m = createInkArrow(PALETTE.arrowWater, 0.72);
    scene.add(m);
    waterArrows.push({ mesh: m, curve, offset: i / 2 });
  }
});

const magmaArrows = [];
{
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(19.5, -20.0, HALF_Z + 0.72),
    new THREE.Vector3(21.8, -13.0, HALF_Z + 0.72),
    new THREE.Vector3(VOLC1_X, -5.5, HALF_Z + 0.72),
    new THREE.Vector3(VOLC1_X, 4.5, HALF_Z + 0.72),
    new THREE.Vector3(VOLC1_X, 13.5, HALF_Z + 0.72)
  ]);
  for (let i = 0; i < 3; i++) {
    const m = createInkArrow(PALETTE.arrowMagma, 0.78);
    scene.add(m);
    magmaArrows.push({ mesh: m, curve, offset: i / 3 });
  }
}

// Ink-rimmed H2O droplets rising from the subducting slab into the mantle wedge (Phase 5+)
const waterParticles = [];
let waterPointsMesh;
{
  const count = 48;
  const geom = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    waterParticles.push({
      x: 4 + Math.random() * 20,
      y: -20,
      z: HALF_Z + 0.55 + Math.random() * 0.2,
      speed: 1.8 + Math.random() * 1.4,
      life: Math.random()
    });
  }
  geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  waterPointsMesh = new THREE.Points(
    geom,
    new THREE.PointsMaterial({
      map: waterDotTex,
      size: 2.1,
      transparent: true,
      opacity: 0.92,
      depthWrite: false
    })
  );
  scene.add(waterPointsMesh);
}

// Rising warm molten magma pulses tucked neatly inside the cutaway dikes (Phase 7+)
const magmaBeads = [];
{
  const g = new THREE.SphereGeometry(0.28, 10, 10);
  const mMat = new THREE.MeshBasicMaterial({ color: 0xeba157 });
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(g, mMat);
    scene.add(m);
    magmaBeads.push({ mesh: m, t: i / 10, speed: 0.15 + (i % 3) * 0.04, branch: i % 2 });
  }
}

// Subtle warm volcanic embers right at craters (Phase 10)
const lavaParticles = [];
let lavaPoints;
{
  const count = 44;
  const geom = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    lavaParticles.push({
      volc: i % 2,
      x: VOLC2_X,
      y: 20,
      z: VOLC2_Z,
      vx: 0,
      vy: 0,
      vz: 0,
      age: Math.random() * 1.8,
      maxAge: 1.2 + Math.random() * 0.9
    });
  }
  geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  lavaPoints = new THREE.Points(
    geom,
    new THREE.PointsMaterial({ map: lavaDotTex, size: 1.4, transparent: true, opacity: 0.85, depthWrite: false })
  );
  scene.add(lavaPoints);
}

// Illustrative stippled smoke plumes drifting from BOTH volcano craters (Phase 9-10)
const smokeSprites = [];
for (let v = 0; v < 2; v++) {
  const puffs = v === 0 ? 16 : 22;
  for (let i = 0; i < puffs; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokePuffTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false
      })
    );
    scene.add(sp);
    smokeSprites.push({
      volc: v,
      sprite: sp,
      age: (i / puffs) * 4.2,
      maxAge: 3.8 + Math.random() * 1.1,
      vx: 1.6 + Math.random() * 0.9,
      vy: (v === 0 ? 2.8 : 3.4) + Math.random() * 1.1,
      vz: -0.6 + (Math.random() - 0.5) * 0.8
    });
  }
}

// ============================================================================
// 9. REBUILD DYNAMIC CUTAWAY GEOLOGY ACROSS PHASES 1–10
// ============================================================================
let currentSlabCurve = null;

function rebuildDynamicGeology(p) {
  const prm = getPhaseParams(p);
  const contLeftX = -10 + prm.plateShiftRight;

  // Update GLSL strata uniforms
  strataUniforms.uDeepSub.value = prm.deepSub;
  strataUniforms.uPartialMelt.value = prm.partialMelt;
  strataUniforms.uVolcGrow.value = prm.volcanoGrow;
  strataUniforms.uContLeftX.value = contLeftX;

  // 1. Oceanic Slab (Upper Basalt Crust + Lower Lithosphere) & Accretionary Sediment
  const { ptsTop, ptsMid, ptsBot } = computeSlabProfile(p, SLAB_SEGS);
  updateRibbonMesh(oceanicUpperRibbon, ptsTop, ptsMid, HALF_Z + 0.14, -(HALF_Z + 0.14));
  updateRibbonMesh(oceanicLowerRibbon, ptsMid, ptsBot, HALF_Z + 0.12, -(HALF_Z + 0.12));

  // Update crisp ink outlines on the oceanic slab
  setPolylinePoints(slabInkTopFront, ptsTop.map((pt) => new THREE.Vector3(pt.x, pt.y, HALF_Z + 0.2)));
  setPolylinePoints(slabInkMidFront, ptsMid.map((pt) => new THREE.Vector3(pt.x, pt.y, HALF_Z + 0.19)));
  setPolylinePoints(slabInkBotFront, ptsBot.map((pt) => new THREE.Vector3(pt.x, pt.y, HALF_Z + 0.19)));
  setPolylinePoints(slabInkTopBack, ptsTop.map((pt) => new THREE.Vector3(pt.x, pt.y, -(HALF_Z + 0.2))));
  setPolylinePoints(slabInkBotBack, ptsBot.map((pt) => new THREE.Vector3(pt.x, pt.y, -(HALF_Z + 0.19))));

  // Subtle submerged bathymetric contour ridges along the trench bend
  const flatEnd = -20 + prm.approach * 10;
  for (let b = 0; b < seafloorBathLines.length; b++) {
    const bx = flatEnd - 15 + b * 3.8;
    const samplePt = ptsTop.find((pt) => pt.x >= bx) || ptsTop[ptsTop.length - 1];
    const linePts = [];
    for (let j = 0; j < 24; j++) {
      const bz = -HALF_Z + 1.0 + (j / 23) * (CUT_DEPTH - 2.0);
      const wiggle = Math.sin(bz * 0.22 + b * 1.4) * 0.9;
      linePts.push(new THREE.Vector3(bx + wiggle, samplePt.y + 0.45, bz));
    }
    setPolylinePoints(seafloorBathLines[b], linePts);
  }

  currentSlabCurve = new THREE.CatmullRomCurve3(
    ptsTop.map((pt, i) => new THREE.Vector3((pt.x + ptsBot[i].x) * 0.5, (pt.y + ptsBot[i].y) * 0.5, HALF_Z + 0.58))
  );

  // Trench Sediment / Accretionary Wedge
  const sedTop = ptsTop.map((pt, i) => {
    const nearTrench = pt.x > -22 && pt.x < -3 ? smoothstep(-22, -13, pt.x) * (1 - smoothstep(-9, 0, pt.x)) : 0;
    const thick = i > SLAB_SEGS * 0.68 ? 0.18 : 0.45 + nearTrench * 1.65 * (prm.bend + prm.shallowSub * 0.7);
    return new THREE.Vector2(pt.x, pt.y + thick);
  });
  updateRibbonMesh(sedimentRibbon, sedTop, ptsTop, HALF_Z + 0.08, -(HALF_Z + 0.08));

  // Helper to sample seafloor top Y at any x <= contLeftX
  const sampleSeafloorY = (x) => {
    const found = ptsTop.find((pt) => pt.x >= x);
    if (x <= ptsTop[SLAB_SEGS].x && found) return found.y;
    return -3.8;
  };

  // 2. Dynamic Matte Continental Terrain + Cartographic Atlas Biome Coloring
  const tPos = terrainGeom.attributes.position;
  const tCol = terrainGeom.attributes.color;
  const colShelf = new THREE.Color(PALETTE.shelfSub);
  const colForest = new THREE.Color(PALETTE.forestDeep);
  const colForestMid = new THREE.Color(PALETTE.forestMid);
  const colBuff = new THREE.Color(PALETTE.ridgeBuff);
  const colOchre = new THREE.Color(PALETTE.ridgeOchre);
  const colVolc = new THREE.Color(PALETTE.volcAsh);
  const colVolcDark = new THREE.Color(PALETTE.volcDark);
  const colCrater = new THREE.Color(PALETTE.magmaOuter);
  const tmpC = new THREE.Color();

  const contSpan = X_MAX - contLeftX;
  for (let i = 0; i < tPos.count; i++) {
    const ix = i % (CONT_COLS + 1);
    const iz = Math.floor(i / (CONT_COLS + 1));
    const lx = contLeftX + (ix / CONT_COLS) * contSpan;
    const lz = -HALF_Z + (iz / CONT_ROWS) * CUT_DEPTH;
    const y = getContinentalY(lx, lz, p);

    tPos.setXYZ(i, lx, y + 0.02, lz);

    const dV1 = Math.hypot(lx - VOLC1_X, lz - VOLC1_Z);
    const dV2 = Math.hypot(lx - VOLC2_X, lz - VOLC2_Z);
    // Organic forest treeline threshold with cartographic edge irregularity
    const treeNoise = Math.sin(lx * 0.34 + lz * 0.28) * 0.45 + Math.cos(lx * 0.65 - lz * 0.44) * 0.22;
    const treeLineY = 6.7 + treeNoise;

    if (y < WATER_Y - 0.15) {
      tmpC.copy(colShelf).lerp(colForest, smoothstep(WATER_Y - 2.6, WATER_Y - 0.15, y) * 0.35);
    } else if (prm.volcanoGrow > 0.55 && (dV1 < 1.55 || dV2 < 1.85)) {
      tmpC.copy(colVolcDark).lerp(colCrater, smoothstep(8.5, 9.4, p) * 0.72);
    } else if (prm.volcanoGrow > 0.15 && ((dV1 < 10.5 && y > 8.5) || (dV2 < 12.5 && y > 9.0))) {
      const coneFade = smoothstep(8.2, 15.5, y) * prm.volcanoGrow;
      tmpC.copy(colBuff).lerp(colVolc, coneFade * 0.78).lerp(colVolcDark, smoothstep(13.5, 20.5, y) * 0.45);
    } else if (y < treeLineY) {
      // Deep muted vintage forest green coastal & inland lowland belts!
      const fMix = smoothstep(WATER_Y, treeLineY, y);
      tmpC.copy(colForest).lerp(colForestMid, fMix * 0.45);
    } else {
      // Warm cartographic parchment-buff highland ridges!
      const hMix = smoothstep(treeLineY, treeLineY + 0.55, y);
      const peakMix = smoothstep(8.5, 13.5, y);
      tmpC.copy(colForestMid).lerp(colBuff, hMix).lerp(colOchre, peakMix * 0.55);
    }
    tCol.setXYZ(i, tmpC.r, tmpC.g, tmpC.b);
  }
  tPos.needsUpdate = true;
  tCol.needsUpdate = true;
  terrainGeom.computeVertexNormals();

  // 3. Unified Seamless Geological Cutaway Block Walls (Front, Back, Right, Left)
  const frontTopPts = [];
  const backTopPts = [];
  for (let i = 0; i <= WALL_X_SEGS; i++) {
    const x = X_MIN + (i / WALL_X_SEGS) * BLOCK_W;
    const yf = x >= contLeftX ? getContinentalY(x, HALF_Z, p) : sampleSeafloorY(x);
    const yb = x >= contLeftX ? getContinentalY(x, -HALF_Z, p) : sampleSeafloorY(x);
    frontTopPts.push(new THREE.Vector3(x, yf, HALF_Z));
    backTopPts.push(new THREE.Vector3(x, yb, -HALF_Z));
  }
  updateCurtainMesh(frontWall, frontTopPts, Y_BOT, false);
  updateCurtainMesh(backWall, backTopPts, Y_BOT, true);

  const rightTopPts = [];
  const leftTopPts = [];
  for (let j = 0; j <= WALL_Z_SEGS; j++) {
    const z = -HALF_Z + (j / WALL_Z_SEGS) * CUT_DEPTH;
    rightTopPts.push(new THREE.Vector3(X_MAX, getContinentalY(X_MAX, z, p), z));
    leftTopPts.push(new THREE.Vector3(X_MIN, sampleSeafloorY(X_MIN), z));
  }
  updateCurtainMesh(rightWall, rightTopPts, Y_BOT, true);
  updateCurtainMesh(leftWall, leftTopPts, Y_BOT, false);

  // Update outer Ligne Claire ink outlines hugging the terrain & cutaway block corners
  setPolylinePoints(inkFrontTopRim, frontTopPts.map((v) => new THREE.Vector3(v.x, v.y + 0.06, HALF_Z + 0.06)));
  setPolylinePoints(inkBackTopRim, backTopPts.map((v) => new THREE.Vector3(v.x, v.y + 0.06, -HALF_Z - 0.06)));
  setPolylinePoints(inkRightTopRim, rightTopPts.map((v) => new THREE.Vector3(X_MAX + 0.06, v.y + 0.06, v.z)));
  setPolylinePoints(inkLeftTopRim, leftTopPts.map((v) => new THREE.Vector3(X_MIN - 0.06, v.y + 0.06, v.z)));

  const boxArr = inkBlockBoxLines.geometry.attributes.position.array;
  const yfL = frontTopPts[0].y;
  const yfR = frontTopPts[WALL_X_SEGS].y;
  const ybL = backTopPts[0].y;
  const ybR = backTopPts[WALL_X_SEGS].y;
  const eps = 0.08;
  const segsBox = [
    // 4 vertical block corner ink lines
    [X_MIN - eps, Y_BOT, HALF_Z + eps], [X_MIN - eps, yfL, HALF_Z + eps],
    [X_MAX + eps, Y_BOT, HALF_Z + eps], [X_MAX + eps, yfR, HALF_Z + eps],
    [X_MAX + eps, Y_BOT, -HALF_Z - eps], [X_MAX + eps, ybR, -HALF_Z - eps],
    [X_MIN - eps, Y_BOT, -HALF_Z - eps], [X_MIN - eps, ybL, -HALF_Z - eps],
    // 4 bottom block perimeter ink lines
    [X_MIN - eps, Y_BOT, HALF_Z + eps], [X_MAX + eps, Y_BOT, HALF_Z + eps],
    [X_MAX + eps, Y_BOT, HALF_Z + eps], [X_MAX + eps, Y_BOT, -HALF_Z - eps],
    [X_MAX + eps, Y_BOT, -HALF_Z - eps], [X_MIN - eps, Y_BOT, -HALF_Z - eps],
    [X_MIN - eps, Y_BOT, -HALF_Z - eps], [X_MIN - eps, Y_BOT, HALF_Z + eps]
  ];
  for (let i = 0; i < segsBox.length; i++) {
    boxArr[i * 3] = segsBox[i][0];
    boxArr[i * 3 + 1] = segsBox[i][1];
    boxArr[i * 3 + 2] = segsBox[i][2];
  }
  inkBlockBoxLines.geometry.attributes.position.needsUpdate = true;

  // 4. Translucent Ocean Water Volume + Crisp Water Box Ink Outlines
  const coastX = 4.5 + prm.plateShiftRight;
  const waterTop = [];
  const waterBot = [];
  for (let i = 0; i <= SLAB_SEGS; i++) {
    const wx = X_MIN + (i / SLAB_SEGS) * (coastX - X_MIN);
    let floorY = wx < contLeftX ? sampleSeafloorY(wx) + 0.35 : getContinentalY(wx, HALF_Z, p) - 0.1;
    floorY = Math.min(floorY, WATER_Y - 0.04);
    waterTop.push(new THREE.Vector2(wx, WATER_Y));
    waterBot.push(new THREE.Vector2(wx, floorY));
  }
  updateRibbonMesh(oceanRibbon, waterTop, waterBot, HALF_Z - 0.04, -(HALF_Z - 0.04));

  // Position & shade ocean top surface (deep Prussian teal -> lighter shallow coastal blue)
  const oPos = oceanSurfGeom.attributes.position;
  const oCol = oceanSurfGeom.attributes.color;
  const cDeep = new THREE.Color(PALETTE.oceanWaterTop);
  const cShallow = new THREE.Color(PALETTE.oceanWaterShallow);
  const waterW = coastX - X_MIN;
  for (let i = 0; i < oPos.count; i++) {
    const ix = i % 65;
    const iz = Math.floor(i / 65);
    const ox = X_MIN + (ix / 64) * waterW;
    const oz = -(HALF_Z - 0.06) + (iz / 28) * (CUT_DEPTH - 0.12);
    oPos.setXYZ(i, ox, WATER_Y, oz);

    const shallowT = smoothstep(coastX - 16, coastX - 1, ox);
    tmpC.copy(cDeep).lerp(cShallow, shallowT * 0.78);
    oCol.setXYZ(i, tmpC.r, tmpC.g, tmpC.b);
  }
  oPos.needsUpdate = true;
  oCol.needsUpdate = true;
  oceanSurfGeom.computeVertexNormals();

  // Crisp ink frame around the translucent water box
  setPolylinePoints(waterInkTopRect, [
    new THREE.Vector3(X_MIN, WATER_Y + 0.04, HALF_Z),
    new THREE.Vector3(coastX, WATER_Y + 0.04, HALF_Z),
    new THREE.Vector3(coastX, WATER_Y + 0.04, -HALF_Z),
    new THREE.Vector3(X_MIN, WATER_Y + 0.04, -HALF_Z),
    new THREE.Vector3(X_MIN, WATER_Y + 0.04, HALF_Z)
  ]);
  const wArr = waterInkCorners.geometry.attributes.position.array;
  const seaL = sampleSeafloorY(X_MIN);
  const wSegs = [
    [X_MIN, seaL, HALF_Z], [X_MIN, WATER_Y + 0.04, HALF_Z],
    [X_MIN, seaL, -HALF_Z], [X_MIN, WATER_Y + 0.04, -HALF_Z],
    [X_MIN, WATER_Y + 0.04, HALF_Z], [X_MIN, WATER_Y + 0.04, -HALF_Z],
    [coastX, Math.min(getContinentalY(coastX, HALF_Z, p), WATER_Y), HALF_Z], [coastX, WATER_Y + 0.04, HALF_Z]
  ];
  for (let i = 0; i < wSegs.length; i++) {
    wArr[i * 3] = wSegs[i][0];
    wArr[i * 3 + 1] = wSegs[i][1];
    wArr[i * 3 + 2] = wSegs[i][2];
  }
  waterInkCorners.geometry.attributes.position.needsUpdate = true;

  // 5. Crater Lava Pools for both volcanoes
  const s1Y = getContinentalY(VOLC1_X, VOLC1_Z - 0.6, p);
  const s2Y = getContinentalY(VOLC2_X, VOLC2_Z, p);
  const showCrater = prm.volcanoGrow > 0.55;
  const cScale = smoothstep(8.4, 9.25, p);
  craterPool1.visible = showCrater;
  craterPool1.position.set(VOLC1_X, s1Y + 0.22, VOLC1_Z - 0.4);
  craterPool1.scale.setScalar(cScale);
  craterPool2.visible = showCrater;
  craterPool2.position.set(VOLC2_X, s2Y + 0.28, VOLC2_Z);
  craterPool2.scale.setScalar(cScale);

  // 6. Partial Melting Zone (Phase 6)
  meltZoneGroup.visible = prm.partialMelt > 0.02;
  meltZoneGroup.scale.setScalar(0.14 + prm.partialMelt * 0.86);

  // 7. Twin Bulbous Magma Chambers (Phase 7)
  chamber1Group.visible = prm.magmaForm > 0.02;
  chamber1Group.scale.setScalar(0.12 + prm.magmaForm * 0.88);
  const c2Grow = smoothstep(6.2, 7.2, p);
  chamber2Group.visible = c2Grow > 0.02;
  chamber2Group.scale.setScalar(0.12 + c2Grow * 0.88);

  // 8. Branching Magma Dikes & Volcanic Necks (Phase 8)
  cutawayDikes.forEach((dike) => {
    const grow = smoothstep(dike.phaseRange[0], dike.phaseRange[1], p);
    const vis = grow > 0.02;
    dike.mesh.visible = vis;
    dike.lineL.visible = vis;
    dike.lineR.visible = vis;
    if (vis) {
      const segsVisible = Math.max(1, Math.floor(dike.segs * grow));
      dike.mesh.geometry.setDrawRange(0, segsVisible * 6);
      dike.lineL.geometry.setDrawRange(0, segsVisible + 1);
      dike.lineR.geometry.setDrawRange(0, segsVisible + 1);
    }
  });
}

// ============================================================================
// 10. CLICK-TO-EXPLAIN RAYCASTING & LABELS
// ============================================================================
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let pointerDown = { x: 0, y: 0 };
let isCanvasPointerDown = false;

function resolveHitFeatureId(hit) {
  if (!hit) return null;
  const pt = hit.point;
  if (hit.object.userData.isTerrainWithVolcano) {
    const prm = getPhaseParams(simState.progress);
    const nearV1 = Math.hypot(pt.x - VOLC1_X, pt.z - VOLC1_Z) < 11 && pt.y > 7.5;
    const nearV2 = Math.hypot(pt.x - VOLC2_X, pt.z - VOLC2_Z) < 14 && pt.y > 8.0;
    if (prm.volcanoGrow > 0.3 && (nearV1 || nearV2)) {
      return "volcano";
    }
    return "continental-plate";
  }
  if (hit.object.userData.isSlab) {
    return pt.x > -10 ? "subduction-zone" : "oceanic-plate";
  }
  if (hit.object.userData.isCutawayWall) {
    if (pt.y < -5.5 && pt.y > -18.5 && pt.x > 2 && pt.x < 42) {
      return "mantle-wedge";
    }
    if (pt.y >= -5.5) return "continental-plate";
    return null;
  }
  return hit.object.userData.featureId || null;
}

canvas.addEventListener("pointerdown", (e) => {
  isCanvasPointerDown = true;
  pointerDown = { x: e.clientX, y: e.clientY };
  canvas.classList.add("grabbing");
});

window.addEventListener("pointerup", (e) => {
  canvas.classList.remove("grabbing");
  if (!isCanvasPointerDown) return;
  isCanvasPointerDown = false;
  if (e.target === canvas && Math.hypot(e.clientX - pointerDown.x, e.clientY - pointerDown.y) < 6) {
    pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(clickableObjects, false);
    const fId = hits.length > 0 ? resolveHitFeatureId(hits[0]) : null;
    if (fId) selectFeature(fId);
  }
});

canvas.addEventListener("pointermove", (e) => {
  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(clickableObjects, false);
  const fId = hits.length > 0 ? resolveHitFeatureId(hits[0]) : null;
  simState.hoveredFeatureId = fId;
  canvas.classList.toggle("hover-feature", Boolean(fId));
  if (fId) {
    const f = FEATURES.find((x) => x.id === fId);
    if (f) {
      hoverName.textContent = f.name;
      hoverToast.classList.remove("hidden");
    }
  } else {
    hoverToast.classList.add("hidden");
  }
});

function selectFeature(featureId) {
  const f = FEATURES.find((x) => x.id === featureId);
  if (!f) return;
  simState.selectedFeatureId = featureId;
  popupTag.textContent = f.tag;
  popupTitle.textContent = f.name;
  popupText.textContent = f.what;
  popupDetails.innerHTML = `
    <div class="popup-detail-row"><strong>Waarom het gebeurt</strong>${f.why}</div>
    <div class="popup-detail-row"><strong>Wat er daarna gebeurt</strong>${f.next}</div>
  `;
  popupMetrics.innerHTML = f.metrics
    .map((m) => `<div class="popup-metric-box"><small>${m.label}</small><strong>${m.value}</strong></div>`)
    .join("");
  hotspotPopup.classList.remove("hidden");
  syncTermChipSelection();
}

function closeFeaturePopup() {
  simState.selectedFeatureId = null;
  hotspotPopup.classList.add("hidden");
  syncTermChipSelection();
}

btnPopupClose.addEventListener("click", closeFeaturePopup);

function syncTermChipSelection() {
  phaseTermsEl.querySelectorAll(".term-chip").forEach((chip) => {
    chip.classList.toggle("is-selected", chip.dataset.featureId === simState.selectedFeatureId);
  });
}

// Clickable 3D Hotspot Markers (GletsjerSim 3D / Afbraakkust 3D stijl)
const labelElements = LABELS_DATA.map((lbl) => {
  const el = document.createElement("button");
  el.type = "button";
  el.className = lbl.featureId ? "hotspot-marker" : "hotspot-marker is-static";
  el.innerHTML = `<span class="hotspot-pulse" aria-hidden="true"></span><span>${lbl.text}</span>`;
  if (lbl.featureId) {
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      selectFeature(lbl.featureId);
    });
  }
  labelsLayer.appendChild(el);
  return { data: lbl, el, worldPos: new THREE.Vector3(...lbl.position) };
});

// ============================================================================
// 11. GEOATLAS UI: PHASE NAV, METRICS, COLLAPSE PANEL & GLOSSARY MODAL
// ============================================================================
function buildSectionNav() {
  sectionNavEl.innerHTML = "";
  PHASES.forEach((ph, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sec-pill";
    btn.dataset.phaseIdx = String(idx);
    btn.innerHTML = `<span class="sec-num">${idx + 1}</span><span>${ph.shortLabel}</span>`;
    btn.title = `Fase ${idx + 1}: ${ph.title}`;
    btn.addEventListener("click", () => goToPhase(idx, true));
    sectionNavEl.appendChild(btn);
  });
}

function goToPhase(idx, smooth = true) {
  const clamped = Math.max(0, Math.min(PHASES.length - 1, idx));
  const targetP = clamped === 9 ? 9.5 : clamped + 0.5;
  setPlayState(false);
  if (smooth) {
    simState.targetProgress = targetP;
  } else {
    simState.targetProgress = null;
    simState.progress = targetP;
    syncAllSliders();
    syncPhaseUI(true);
  }
}

function syncAllSliders() {
  const val = simState.progress.toFixed(2);
  timelineSlider.value = val;
  bottomTimelineSlider.value = val;
}

function updateLiveMetrics(p) {
  const prm = getPhaseParams(p);
  const depthKm = Math.round(prm.bend * 18 + prm.shallowSub * 68 + prm.deepSub * 102);
  const trenchKm = (4.0 + prm.bend * 3.8 + prm.shallowSub * 2.1 + prm.deepSub * 0.6).toFixed(1).replace(".", ",");
  const volcMeters = Math.round(prm.volcanoGrow * 4850);

  metricDepthEl.textContent = `${depthKm} km`;
  metricTrenchEl.textContent = `${trenchKm} km`;
  if (prm.waterRelease < 0.15) {
    metricMeltEl.textContent = "Droog · 1.400 °C";
  } else if (prm.partialMelt < 0.25) {
    metricMeltEl.textContent = "H₂O · ~1.120 °C";
  } else {
    metricMeltEl.textContent = "H₂O · 1.050 °C";
  }
  metricVolcanoEl.textContent = volcMeters > 0 ? `${volcMeters.toLocaleString("nl-NL")} m` : "0 m";
}

function syncPhaseUI(forceRender = false) {
  const idx = Math.min(9, Math.max(0, Math.floor(simState.progress)));
  updateLiveMetrics(simState.progress);

  if (!forceRender && idx === simState.currentPhaseIdx) return;
  simState.currentPhaseIdx = idx;

  const ph = PHASES[idx];
  phaseBadgeEl.textContent = `Fase ${idx + 1} / ${PHASES.length}`;
  phaseTitleEl.textContent = ph.title;
  phaseSummaryEl.textContent = ph.text;
  phaseDetailEl.textContent = ph.detail;
  phaseEpochEl.textContent = ph.epoch;

  // Phase process bullets
  phasePointsEl.innerHTML = ph.points.map((pt) => `<li>${pt}</li>`).join("");

  // Clickable term chips
  phaseTermsEl.innerHTML = "";
  (ph.terms || []).forEach((fId) => {
    const feat = FEATURES.find((x) => x.id === fId);
    if (!feat) return;
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "term-chip";
    chip.dataset.featureId = fId;
    chip.textContent = feat.name;
    chip.classList.toggle("is-selected", simState.selectedFeatureId === fId);
    chip.addEventListener("click", () => selectFeature(fId));
    phaseTermsEl.appendChild(chip);
  });

  // Update top numbered phase tabs
  sectionNavEl.querySelectorAll(".sec-pill").forEach((pill, i) => {
    pill.classList.toggle("active", i === idx);
  });

  btnPrev.disabled = idx === 0;
  btnNext.disabled = idx === PHASES.length - 1;
}

function onSliderInput(valStr) {
  simState.targetProgress = null;
  setPlayState(false);
  simState.progress = parseFloat(valStr);
  syncAllSliders();
  syncPhaseUI();
}

timelineSlider.addEventListener("input", () => onSliderInput(timelineSlider.value));
bottomTimelineSlider.addEventListener("input", () => onSliderInput(bottomTimelineSlider.value));

function setPlayState(playing) {
  if (playing) {
    simState.targetProgress = null;
    if (simState.progress >= 9.35) {
      simState.progress = 0.0;
      syncAllSliders();
      syncPhaseUI(true);
    }
  }
  simState.isPlaying = playing;
  btnPlay.classList.toggle("playing", playing);
  iconPlay.classList.toggle("hidden", playing);
  iconPause.classList.toggle("hidden", !playing);
  playLabel.textContent = playing ? "Pauze" : "Afspelen";
  btnBarPlay.innerHTML = playing ? "&#10074;&#10074;" : "&#9654;";
}

function restartSimulation() {
  simState.targetProgress = null;
  simState.progress = 0.0;
  syncAllSliders();
  syncPhaseUI(true);
  setPlayState(true);
}

btnPlay.addEventListener("click", () => setPlayState(!simState.isPlaying));
btnBarPlay.addEventListener("click", () => setPlayState(!simState.isPlaying));
btnRestart.addEventListener("click", restartSimulation);
btnBarRestart.addEventListener("click", restartSimulation);

btnNext.addEventListener("click", () => goToPhase(simState.currentPhaseIdx + 1, true));
btnPrev.addEventListener("click", () => goToPhase(simState.currentPhaseIdx - 1, true));

speedButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    simState.speedMult = parseFloat(btn.dataset.speed) || 1.0;
    speedButtons.forEach((b) => b.classList.toggle("active", b === btn));
  });
});

function setPanelCollapsed(collapsed) {
  simState.panelCollapsed = collapsed;
  infoPanel.classList.toggle("collapsed", collapsed);
  btnReopenPanel.classList.toggle("hidden", !collapsed);
}
btnCollapsePanel.addEventListener("click", () => setPanelCollapsed(true));
btnReopenPanel.addEventListener("click", () => setPanelCollapsed(false));

function toggleLabels() {
  simState.labelsVisible = !simState.labelsVisible;
  labelsLayer.classList.toggle("hidden", !simState.labelsVisible);
  btnToggleLabels.classList.toggle("active", simState.labelsVisible);
  btnToggleLabels.setAttribute("aria-pressed", String(simState.labelsVisible));
}
btnToggleLabels.addEventListener("click", toggleLabels);

// --- Glossary Modal (Begrippenoverzicht, identiek aan Afbraakkust 3D & GletsjerSim 3D) ---
function buildGlossaryFilters() {
  glossaryFiltersEl.innerHTML = "";
  const allBtn = document.createElement("button");
  allBtn.type = "button";
  allBtn.className = "glossary-filter-btn is-active";
  allBtn.dataset.filter = "all";
  allBtn.textContent = "Alle begrippen";
  allBtn.addEventListener("click", () => setGlossaryFilter("all"));
  glossaryFiltersEl.appendChild(allBtn);

  const usedPhases = [...new Set(FEATURES.map((f) => f.phaseIndex))].sort((a, b) => a - b);
  usedPhases.forEach((pIdx) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "glossary-filter-btn";
    b.dataset.filter = String(pIdx);
    b.textContent = `Fase ${pIdx + 1} · ${PHASES[pIdx].shortLabel}`;
    b.addEventListener("click", () => setGlossaryFilter(String(pIdx)));
    glossaryFiltersEl.appendChild(b);
  });
}

function setGlossaryFilter(val) {
  simState.glossaryFilterPhase = val;
  glossaryFiltersEl.querySelectorAll(".glossary-filter-btn").forEach((b) => {
    b.classList.toggle("is-active", b.dataset.filter === val);
  });
  renderGlossaryList();
}

function renderGlossaryList() {
  const q = simState.glossarySearch.trim().toLowerCase();
  const filtered = FEATURES.filter((f) => {
    const level = f.level || "onderbouw";
    const levelMatch = simState.glossaryFilterLevel === "all" || level === simState.glossaryFilterLevel;
    if (!levelMatch) return false;
    const phaseMatch = simState.glossaryFilterPhase === "all" || String(f.phaseIndex) === simState.glossaryFilterPhase;
    if (!phaseMatch) return false;
    if (!q) return true;
    return `${f.name} ${f.tag} ${f.what} ${f.why} ${f.next} ${level}`.toLowerCase().includes(q);
  });

  glossaryCountEl.textContent = `Begrippenlijst · ${filtered.length} van ${FEATURES.length} begrippen`;

  if (filtered.length === 0) {
    glossaryListEl.innerHTML = `<div class="glossary-empty">Geen begrippen gevonden voor deze combinatie van filters.</div>`;
    return;
  }

  glossaryListEl.innerHTML = filtered
    .map((f) => {
      const level = f.level || "onderbouw";
      const levelLabel = level === "bovenbouw" ? "Bovenbouw" : "Onderbouw";
      return `
      <article class="glossary-item">
        <div class="glossary-item-head">
          <h3 class="glossary-term">${f.name}</h3>
          <div class="glossary-item-tags">
            <span class="glossary-level-tag level-${level}">${levelLabel}</span>
            <span class="glossary-sec-tag">Fase ${f.phaseIndex + 1}</span>
          </div>
        </div>
        <p class="glossary-def">${f.what}</p>
        <p class="glossary-extra">${f.why}</p>
        <div class="glossary-item-foot">
          <span class="legend-title">${f.tag}</span>
          <button type="button" class="glossary-jump-btn" data-jump-feature="${f.id}">Bekijk in 3D &rarr;</button>
        </div>
      </article>`;
    })
    .join("");

  glossaryListEl.querySelectorAll("[data-jump-feature]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const f = FEATURES.find((x) => x.id === btn.dataset.jumpFeature);
      if (!f) return;
      closeGlossaryModal();
      const targetPhase = Math.max(f.phaseIndex, simState.currentPhaseIdx >= f.phaseIndex ? simState.currentPhaseIdx : f.phaseIndex);
      goToPhase(targetPhase, true);
      if (f.cameraPreset) focusCamera(f.cameraPreset);
      selectFeature(f.id);
    });
  });
}

function openGlossaryModal() {
  glossaryModal.classList.remove("hidden");
  renderGlossaryList();
  setTimeout(() => glossarySearchEl.focus(), 40);
}

function closeGlossaryModal() {
  glossaryModal.classList.add("hidden");
}

btnGlossary.addEventListener("click", openGlossaryModal);
glossaryCloseBtn.addEventListener("click", closeGlossaryModal);
glossaryModal.addEventListener("click", (e) => {
  if (e.target === glossaryModal) closeGlossaryModal();
});
glossarySearchEl.addEventListener("input", () => {
  simState.glossarySearch = glossarySearchEl.value;
  renderGlossaryList();
});

if (glossaryLevelFiltersEl) {
  glossaryLevelFiltersEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".glossary-level-btn");
    if (!btn) return;
    simState.glossaryFilterLevel = btn.dataset.level;
    glossaryLevelFiltersEl.querySelectorAll(".glossary-level-btn").forEach((b) => {
      b.classList.toggle("is-active", b === btn);
    });
    renderGlossaryList();
  });
}

window.addEventListener("keydown", (e) => {
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) {
    if (e.code === "Escape") closeGlossaryModal();
    return;
  }
  if (e.code === "Escape") {
    closeGlossaryModal();
    closeFeaturePopup();
  } else if (e.code === "KeyL") {
    toggleLabels();
  } else if (e.code === "KeyI") {
    setPanelCollapsed(!simState.panelCollapsed);
  } else if (e.code === "KeyR") {
    focusCamera("overview");
  } else if (e.code === "Digit1") {
    focusCamera("overview");
  } else if (e.code === "Digit2") {
    focusCamera("trench");
  } else if (e.code === "Digit3") {
    focusCamera("mantle");
  } else if (e.code === "Digit4") {
    focusCamera("volcano");
  } else if (e.code === "Space") {
    setPlayState(!simState.isPlaying);
    e.preventDefault();
  }
});

// ============================================================================
// 12. ANIMATION & RENDER LOOP
// ============================================================================
const projVec = new THREE.Vector3();
const UNIT_X = new THREE.Vector3(1, 0, 0);

function updateRuntimeAnimations(dt) {
  const t = simState.time;

  if (simState.targetProgress !== null) {
    const diff = simState.targetProgress - simState.progress;
    if (Math.abs(diff) < 0.015) {
      simState.progress = simState.targetProgress;
      simState.targetProgress = null;
    } else {
      simState.progress += diff * (1 - Math.exp(-6.5 * dt));
    }
    syncAllSliders();
    syncPhaseUI();
  } else if (simState.isPlaying) {
    simState.progress += dt * simState.basePlaySpeed * simState.speedMult;
    if (simState.progress > 10.0) simState.progress = 0.0;
    syncAllSliders();
    syncPhaseUI();
  }

  const p = simState.progress;
  const prm = getPhaseParams(p);

  if (Math.abs(simState.progress - simState.lastBuiltProgress) > 0.002) {
    rebuildDynamicGeology(simState.progress);
    simState.lastBuiltProgress = simState.progress;
  }

  // 1) Convergence Arrows (Phase 1-2)
  const showConverge = p < 2.1;
  oceanPlateArrowGroup.forEach((a) => {
    a.mesh.visible = showConverge;
    if (!showConverge) return;
    a.offset = (a.offset + dt * 0.25) % 1;
    a.mesh.position.set(-54 + a.offset * 30, 0.2, HALF_Z + 0.75);
  });
  contPlateArrowGroup.forEach((a) => {
    a.mesh.visible = p < 1.8;
    if (!a.mesh.visible) return;
    a.offset = (a.offset + dt * 0.25) % 1;
    a.mesh.position.set(38 - a.offset * 22 + prm.plateShiftRight, 5.2, HALF_Z + 0.75);
  });

  // 2) Subduction Arrows along the live diving slab (Phase 2+)
  const showSubArrows = p >= 1.2 && currentSlabCurve;
  subductionArrows.forEach((a) => {
    a.mesh.visible = showSubArrows;
    if (!showSubArrows) return;
    a.offset = (a.offset + dt * 0.11) % 1;
    const pos = currentSlabCurve.getPointAt(a.offset);
    const tan = currentSlabCurve.getTangentAt(a.offset).normalize();
    a.mesh.position.copy(pos);
    a.mesh.quaternion.setFromUnitVectors(UNIT_X, tan);
  });

  // 3) Water Release Arrows & H2O Droplets (Phase 5+)
  const showWater = prm.waterRelease > 0.1;
  waterArrows.forEach((a) => {
    a.mesh.visible = showWater;
    if (!showWater) return;
    a.offset = (a.offset + dt * 0.28) % 1;
    const pos = a.curve.getPointAt(a.offset);
    const tan = a.curve.getTangentAt(a.offset).normalize();
    a.mesh.position.copy(pos);
    a.mesh.quaternion.setFromUnitVectors(UNIT_X, tan);
  });

  waterPointsMesh.visible = showWater;
  if (showWater) {
    const wPos = waterPointsMesh.geometry.attributes.position;
    for (let i = 0; i < waterParticles.length; i++) {
      const wp = waterParticles[i];
      wp.life += dt * 0.42;
      if (wp.life >= 1) {
        wp.life = 0;
        wp.x = 3 + Math.random() * 19;
        wp.y = -9.5 - (wp.x + 8) * 0.62;
      }
      wp.y += wp.speed * dt;
      wp.x += Math.sin(t * 2.2 + i) * 0.35 * dt;
      wPos.setXYZ(i, wp.x, wp.y, wp.z);
    }
    wPos.needsUpdate = true;
  }

  // 4) Gentle warm vintage pulse on Partial Melting Zone & Magma Chambers
  if (prm.partialMelt > 0.02) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.6);
    meltOuter.mat.emissiveIntensity = 0.12 + pulse * 0.12;
    meltInner.mat.emissiveIntensity = 0.22 + pulse * 0.18;
  }

  // 5) Magma Ascent Arrows & Rising Globules (Phase 7-8+)
  const showMagmaFlow = prm.magmaRise > 0.08;
  magmaArrows.forEach((a) => {
    a.mesh.visible = showMagmaFlow;
    if (!showMagmaFlow) return;
    a.offset = (a.offset + dt * 0.19) % 1;
    const pos = a.curve.getPointAt(a.offset);
    const tan = a.curve.getTangentAt(a.offset).normalize();
    a.mesh.position.copy(pos);
    a.mesh.quaternion.setFromUnitVectors(UNIT_X, tan);
  });

  magmaBeads.forEach((b) => {
    b.mesh.visible = prm.magmaForm > 0.2;
    if (!b.mesh.visible) return;
    b.t = (b.t + dt * b.speed) % 1;
    const maxClimb = 0.35 + prm.magmaRise * 0.65;
    const frac = b.t * maxClimb;
    if (b.branch === 0) {
      b.mesh.position.set(
        THREE.MathUtils.lerp(20.6, VOLC1_X, Math.min(frac * 2.5, 1)),
        THREE.MathUtils.lerp(-20.0, 15.6, frac),
        HALF_Z + 0.24
      );
    } else {
      b.mesh.position.set(
        THREE.MathUtils.lerp(28.5, 33.7, frac),
        THREE.MathUtils.lerp(-21.5, 3.6, frac),
        HALF_Z + 0.24
      );
    }
  });

  // 6) Active Volcano Embers & Illustrative Stippled Smoke Plumes (Phase 9-10)
  const s1Y = getContinentalY(VOLC1_X, VOLC1_Z - 0.6, p);
  const s2Y = getContinentalY(VOLC2_X, VOLC2_Z, p);

  lavaPoints.visible = prm.activeErupt > 0.1;
  if (lavaPoints.visible) {
    const lPos = lavaPoints.geometry.attributes.position;
    for (let i = 0; i < lavaParticles.length; i++) {
      const lp = lavaParticles[i];
      lp.age += dt;
      if (lp.age >= lp.maxAge) {
        lp.age = 0;
        const isV1 = lp.volc === 0;
        lp.x = (isV1 ? VOLC1_X : VOLC2_X) + (Math.random() - 0.5) * 1.1;
        lp.y = (isV1 ? s1Y : s2Y) + 0.3;
        lp.z = (isV1 ? VOLC1_Z - 0.5 : VOLC2_Z) + (Math.random() - 0.5) * 1.1;
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.8 + Math.random() * 2.2;
        lp.vx = Math.cos(ang) * spd;
        lp.vz = Math.sin(ang) * spd;
        lp.vy = 4.5 + Math.random() * 4.5 * prm.activeErupt;
      }
      lp.vy -= 9.5 * dt;
      lp.x += lp.vx * dt;
      lp.y += lp.vy * dt;
      lp.z += lp.vz * dt;
      lPos.setXYZ(i, lp.x, lp.y, lp.z);
    }
    lPos.needsUpdate = true;
  }

  smokeSprites.forEach((s) => {
    if (prm.volcanoGrow < 0.6) {
      s.sprite.material.opacity = 0;
      return;
    }
    s.age += dt;
    if (s.age >= s.maxAge) s.age = 0;
    const f = s.age / s.maxAge;
    const isV1 = s.volc === 0;
    const baseX = isV1 ? VOLC1_X : VOLC2_X;
    const baseY = isV1 ? s1Y + 0.5 : s2Y + 0.6;
    const baseZ = isV1 ? VOLC1_Z - 0.4 : VOLC2_Z;

    s.sprite.position.set(
      baseX + s.vx * s.age * (0.9 + f * 0.7),
      baseY + s.vy * s.age * (1.0 - f * 0.25),
      baseZ + s.vz * s.age
    );
    const scaleBase = isV1 ? 2.2 : 2.8;
    const scaleGrow = isV1 ? 6.8 : 9.4;
    s.sprite.scale.setScalar(scaleBase + f * scaleGrow);
    s.sprite.material.opacity = Math.sin(f * Math.PI) * (0.45 + 0.35 * prm.activeErupt);
  });

  // Gentle soft water surface ripple
  const oPos = oceanSurfGeom.attributes.position;
  for (let i = 0; i < oPos.count; i++) {
    const ox = oPos.getX(i);
    const oz = oPos.getZ(i);
    oPos.setY(i, WATER_Y + Math.sin(ox * 0.16 - t * 1.4 + oz * 0.09) * 0.09);
  }
  oPos.needsUpdate = true;
}

function updateHighlightsAndLabels() {
  const activeId = simState.selectedFeatureId || simState.hoveredFeatureId;
  const activeFeat = FEATURES.find((f) => f.id === activeId);
  const activeKey = activeFeat ? activeFeat.targetKey : null;

  for (const [key, entry] of Object.entries(highlightTargets)) {
    const isHit = key === activeKey;
    entry.meshes.forEach((mesh) => {
      if (!mesh.material || !mesh.material.emissive) return;
      if (isHit) {
        mesh.material.emissive.setHex(0x8a6d3b);
        mesh.material.emissiveIntensity = Math.max(entry.baseIntensity + 0.22, 0.26);
      } else {
        mesh.material.emissive.copy(entry.baseColor);
        mesh.material.emissiveIntensity = entry.baseIntensity;
      }
    });
  }

  if (!simState.labelsVisible) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const prm = getPhaseParams(simState.progress);
  const curPhase = simState.currentPhaseIdx;

  for (const item of labelElements) {
    if (simState.progress < item.data.minProgress) {
      item.el.classList.add("is-hidden-label");
      continue;
    }

    if (item.data.id === "lbl-volcano") {
      item.worldPos.set(VOLC2_X, getContinentalY(VOLC2_X, VOLC2_Z, simState.progress) + 3.8, VOLC2_Z);
    } else if (item.data.id === "lbl-continental") {
      item.worldPos.set(44 + prm.plateShiftRight, getContinentalY(44 + prm.plateShiftRight, HALF_Z, simState.progress) + 1.2, HALF_Z + 0.4);
    }

    projVec.copy(item.worldPos).project(camera);
    if (projVec.z > 1 || projVec.z < -1) {
      item.el.classList.add("is-hidden-label");
      continue;
    }
    const sx = (projVec.x * 0.5 + 0.5) * w;
    const sy = (-projVec.y * 0.5 + 0.5) * h;
    if (sx < -60 || sx > w + 60 || sy < -30 || sy > h + 30) {
      item.el.classList.add("is-hidden-label");
      continue;
    }

    item.el.classList.remove("is-hidden-label");
    item.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
    const isSel = Boolean(item.data.featureId && item.data.featureId === simState.selectedFeatureId);
    const isEmph = Array.isArray(item.data.emphasizePhases) && item.data.emphasizePhases.includes(curPhase);
    item.el.classList.toggle("selected", isSel);
    item.el.classList.toggle("is-emphasized", !isSel && isEmph);
  }
}

// ============================================================================
// 13. RESIZE, BOOTSTRAP & MAIN RENDER LOOP
// ============================================================================
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

buildSectionNav();
buildGlossaryFilters();
syncAllSliders();
syncPhaseUI(true);
setPlayState(false);
rebuildDynamicGeology(simState.progress);

if (window.GeoDraw3D) {
  window.GeoDraw3D.create({
    THREE,
    scene,
    camera,
    canvas,
    renderer,
    toggleBtn: document.getElementById("btn-draw-3d"),
    fallbackDistance: 210,
    getBaseRadius: (dist) => Math.max(0.32, dist * 0.0035)
  });
}

// Fade out warm editorial loading screen after initial render
requestAnimationFrame(() => {
  if (loadingOverlay) {
    loadingOverlay.classList.add("is-done");
    setTimeout(() => loadingOverlay.classList.add("hidden"), 450);
  }
});

let prevTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - prevTime) / 1000, 0.05);
  prevTime = now;
  simState.time += dt;

  if (camLerpActive) {
    camera.position.lerp(camGoalPos, 1 - Math.exp(-5.0 * dt));
    controls.target.lerp(camGoalTarget, 1 - Math.exp(-5.0 * dt));
    if (camera.position.distanceTo(camGoalPos) < 0.3) camLerpActive = false;
  }

  controls.update();
  updateRuntimeAnimations(dt);
  updateHighlightsAndLabels();
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);
