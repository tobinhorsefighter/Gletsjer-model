import * as THREE from "three";
import { OrbitControls } from "three/addons/OrbitControls.js";
import { PHASES, FEATURES, LABELS_DATA } from "./data.js";

// ============================================================================
// 1. GLOBAL STATE & DOM REFERENCES
// ============================================================================
const canvas = document.getElementById("scene-canvas");
const labelsLayer = document.getElementById("labels-layer");

const phaseBadgeEl = document.getElementById("phase-badge");
const phaseTagEl = document.getElementById("phase-tag");
const phaseTitleEl = document.getElementById("phase-title");
const phaseTextEl = document.getElementById("phase-text");
const phaseDetailEl = document.getElementById("phase-detail");

const featurePanel = document.getElementById("feature-panel");
const featureTag = document.getElementById("feature-tag");
const featureTitle = document.getElementById("feature-title");
const featureExplain = document.getElementById("feature-explain");
const featureMetrics = document.getElementById("feature-metrics");
const btnCloseFeature = document.getElementById("btn-close-feature");
const hoverToast = document.getElementById("hover-toast");
const hoverName = document.getElementById("hover-name");

const timelineSlider = document.getElementById("timeline-slider");
const phaseTicksEl = document.getElementById("phase-ticks");
const btnPrev = document.getElementById("btn-prev");
const btnPlay = document.getElementById("btn-play");
const btnPause = document.getElementById("btn-pause");
const btnNext = document.getElementById("btn-next");
const btnLabels = document.getElementById("btn-labels");
const btnResetCam = document.getElementById("btn-reset-cam");
const camPresetBtns = [...document.querySelectorAll(".cam-btn")];
const chainNodes = [...document.querySelectorAll(".chain-node")];

const simState = {
  progress: 0.35, // 0.0 to 10.0 across the 10 geological phases
  isPlaying: true,
  playSpeed: 0.36, // phases per second (~28s for complete 10-phase evolution)
  labelsVisible: true,
  selectedFeatureId: null,
  hoveredFeatureId: null,
  lastBuiltProgress: -1,
  time: 0
};

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// ============================================================================
// 2. THREE.JS SCENE, HELICOPTER ORBIT CAMERA & SCIENTIFIC LIGHTING
// ============================================================================
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe6edf5);
scene.fog = new THREE.Fog(0xe6edf5, 160, 320);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 450);

// 45-degree oblique Helicopter View showing ocean, continent, mantle & magma simultaneously
const CAMERA_PRESETS = {
  overview: { pos: new THREE.Vector3(-8, 68, 96), target: new THREE.Vector3(2, -5, 4) },
  trench: { pos: new THREE.Vector3(-28, 28, 60), target: new THREE.Vector3(-12, -4, 18) },
  mantle: { pos: new THREE.Vector3(10, 12, 58), target: new THREE.Vector3(20, -14, 20) },
  volcano: { pos: new THREE.Vector3(16, 36, 58), target: new THREE.Vector3(34, 8, 15) }
};

camera.position.copy(CAMERA_PRESETS.overview.pos);

const controls = new OrbitControls(camera, canvas);
controls.target.copy(CAMERA_PRESETS.overview.target);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 26;
controls.maxDistance = 175;
controls.maxPolarAngle = Math.PI * 0.56;
controls.minPolarAngle = 0.14;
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

camPresetBtns.forEach((b) => b.addEventListener("click", () => focusCamera(b.dataset.preset)));
btnResetCam.addEventListener("click", () => focusCamera("overview"));
controls.addEventListener("start", () => {
  camLerpActive = false;
});

// Clean neutral scientific lighting (even illumination without theatrical shadows)
scene.add(new THREE.AmbientLight(0xffffff, 0.85));
scene.add(new THREE.HemisphereLight(0xf8fbff, 0x94a3b8, 0.55));

const keyLight = new THREE.DirectionalLight(0xffffff, 1.05);
keyLight.position.set(45, 78, 64);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 10;
keyLight.shadow.camera.far = 230;
keyLight.shadow.camera.left = -90;
keyLight.shadow.camera.right = 90;
keyLight.shadow.camera.top = 62;
keyLight.shadow.camera.bottom = -55;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const frontFill = new THREE.DirectionalLight(0xf1f5f9, 0.45);
frontFill.position.set(-30, 15, 80);
scene.add(frontFill);

// ============================================================================
// 3. CLEAN SCIENTIFIC CANVAS TEXTURES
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

const oceanicFlowTex = makeCanvasTex(256, 128, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#355c84");
  g.addColorStop(0.55, "#284869");
  g.addColorStop(1, "#1e3650");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(186, 230, 253, 0.35)";
  ctx.lineWidth = 4;
  for (let x = -32; x < w + 32; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 6);
    ctx.lineTo(x + 18, h * 0.5);
    ctx.lineTo(x, h - 6);
    ctx.stroke();
  }
}, 4, 1);

const asthenoTex = makeCanvasTex(512, 256, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#c85a32");
  g.addColorStop(0.55, "#d8692f");
  g.addColorStop(1, "#b44624");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(255, 214, 153, 0.25)";
  ctx.lineWidth = 5;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.ellipse((i % 6) * 95 + 30, Math.floor(i / 6) * 85 + 40, 38, 16, 0.15, 0, Math.PI * 2);
    ctx.stroke();
  }
}, 0.04, 0.04);

const magmaFlowTex = makeCanvasTex(256, 64, (ctx, w, h) => {
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 48) {
    const g = ctx.createLinearGradient(x, 0, x + 48, 0);
    g.addColorStop(0, "rgba(234, 88, 12, 0.25)");
    g.addColorStop(0.5, "rgba(253, 224, 71, 0.92)");
    g.addColorStop(1, "rgba(234, 88, 12, 0.25)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 48, h);
  }
}, 2, 1);

function createDotTex(inner, mid, outer) {
  return makeCanvasTex(96, 96, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, inner);
    g.addColorStop(0.45, mid);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

const waterDotTex = createDotTex("rgba(224,242,254,1)", "rgba(14,165,233,0.9)", "rgba(14,165,233,0)");
const lavaDotTex = createDotTex("rgba(254,240,138,1)", "rgba(249,115,22,0.9)", "rgba(220,38,38,0)");
const smokeDotTex = createDotTex("rgba(226,232,240,0.85)", "rgba(148,163,184,0.45)", "rgba(148,163,184,0)");

// ============================================================================
// 4. DYNAMIC GEOLOGY PARAMETERIZATION (CONTINUOUS ACROSS PHASES 1–10)
// ============================================================================
const CUT_DEPTH = 48; // z from -24 to +24
const HALF_Z = CUT_DEPTH / 2;
const VOLC_X = 34;
const VOLC_Z = 14;

function getPhaseParams(p) {
  const approach = smoothstep(0.0, 1.0, p); // Phase 1: plates close gap
  const bend = smoothstep(1.0, 2.0, p); // Phase 2: plate bends into initial trench
  const shallowSub = smoothstep(2.0, 3.0, p); // Phase 3: slab dives beneath continent
  const deepSub = smoothstep(3.0, 4.0, p); // Phase 4: slab sinks deep into mantle
  const waterRelease = smoothstep(4.0, 5.0, p); // Phase 5: water escapes upward
  const partialMelt = smoothstep(5.0, 6.0, p); // Phase 6: mantle wedge melts
  const magmaForm = smoothstep(6.0, 7.0, p); // Phase 7: magma chamber inflates
  const magmaRise = smoothstep(7.0, 8.0, p); // Phase 8: magma pathways grow to surface
  const volcanoGrow = smoothstep(8.0, 9.0, p); // Phase 9: terrain deforms into volcano
  const activeErupt = smoothstep(9.0, 9.6, p); // Phase 10: mature active volcanic system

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
    plateShiftRight: (1 - approach) * 8.0, // continent moves left from +8 to 0
    slabLength: shallowSub * 22 + deepSub * 38 // total subducted length beyond x=-12
  };
}

// Compute oceanic plate centerline points (top surface) from left edge x=-72 to current tip
function computeSlabProfile(p, numSamples = 52) {
  const prm = getPhaseParams(p);
  // Tip horizontal reach before bending: starts at -16, moves right to -4 during Phase 1
  const flatEnd = -16 + prm.approach * 12; // -16 -> -4
  const bendSpan = 10;
  const maxDiveLen = prm.slabLength; // 0 in Phase 1-2, grows to 60 in Phase 3-4

  const ptsTop = [];
  const ptsBot = [];
  const thickness = 4.6;

  // Parametric arc length along flat + curved subduction path
  const totalLen = (flatEnd + 72) + maxDiveLen;
  for (let i = 0; i <= numSamples; i++) {
    const s = (i / numSamples) * totalLen;
    let x, y;
    const flatLen = flatEnd + 72;

    if (s <= flatLen) {
      x = -72 + s;
      // In Phase 2, the leading 16 units bend downward to start the trench
      if (x > flatEnd - 16) {
        const u = (x - (flatEnd - 16)) / 16;
        const bendCurve = u * u * (3 - 2 * u);
        y = -1.0 - bendCurve * (prm.bend * 5.2 + prm.shallowSub * 1.8);
      } else {
        y = -1.0;
      }
    } else {
      // Subducting slab plunging beneath the continental plate at ~34 deg
      const d = s - flatLen;
      const baseAngle = 0.56 + 0.06 * prm.deepSub; // ~32-36 degrees
      const startY = -1.0 - (prm.bend * 5.2 + prm.shallowSub * 1.8);
      x = flatEnd + Math.cos(baseAngle) * d;
      y = startY - Math.sin(baseAngle) * d - 0.0022 * d * d;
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
    ptsBot.push(new THREE.Vector2(ptsTop[i].x + nx * thickness, ptsTop[i].y + ny * thickness));
  }
  return { ptsTop, ptsBot };
}

// Dynamic continental surface Y(x, z, p) including compression, mountain uplift & terrain-deforming volcano
function getContinentalY(x, z, p) {
  const prm = getPhaseParams(p);
  const shift = prm.plateShiftRight; // shifts continent right in Phase 1
  const lx = x - shift;

  let y;
  if (lx < -2) {
    y = 0.4;
  } else if (lx <= 5) {
    const t = (lx + 2) / 7;
    const s = t * t * (3 - 2 * t);
    y = 0.4 + s * (3.8 + prm.bend * 0.6);
  } else if (lx <= 22) {
    const t = (lx - 5) / 17;
    y = 4.2 + t * (1.2 + prm.shallowSub * 1.6) + Math.sin(lx * 0.28 + z * 0.14) * 0.45 * t;
  } else {
    // Mountain belt uplifts gradually during convergence & deep subduction
    const m = Math.sin(THREE.MathUtils.clamp((lx - 22) / 50, 0, 1) * Math.PI);
    const uplift = 1.6 + prm.shallowSub * 2.2 + prm.deepSub * 2.6 + prm.partialMelt * 0.8;
    const ridges = (Math.sin(lx * 0.24 + z * 0.16) * 1.5 + Math.cos(lx * 0.45 - z * 0.25) * 0.85) * m;
    y = 5.4 + m * uplift + ridges * (0.4 + 0.6 * prm.deepSub);
  }

  // Rolling Z relief & river valley
  if (lx > 5) {
    const blend = smoothstep(5, 16, lx);
    y += Math.sin(z * 0.2 + lx * 0.08) * 0.6 * blend;
  }

  // PHASE 9: Terrain itself deforms gradually to grow the volcanic cone and crater!
  if (prm.volcanoGrow > 0.001) {
    const dx = x - VOLC_X;
    const dz = z - VOLC_Z;
    const r = Math.hypot(dx, dz);
    if (r < 21) {
      const angle = Math.atan2(dz, dx);
      const cone = 14.8 * prm.volcanoGrow * Math.exp(-(r * r) / (2 * 6.8 * 6.8));
      const gullies =
        -0.65 * prm.volcanoGrow * Math.sin(angle * 8 + 0.4) * Math.exp(-Math.pow((r - 7.5) / 3.6, 2));
      const craterWeight = smoothstep(8.35, 9.25, p);
      const crater = 3.6 * craterWeight * Math.exp(-(r * r) / (2 * 1.48 * 1.48));
      y += cone + gullies - crater;
    }
  }
  return y;
}

function getContinentalMohoY(x, p) {
  const prm = getPhaseParams(p);
  const root = Math.exp(-Math.pow((x - 38) / 24, 2)) * (1.2 + prm.deepSub * 2.4);
  return -4.8 - root;
}

// ============================================================================
// 5. BUILD DYNAMIC 3D CUTAWAY MESHES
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

// Helper to create a pre-allocated deformable 3D ribbon prism (topPts & botPts along length N, extruded Z)
function createDeformableRibbonMesh(numCols, material) {
  // Vertices per column: 4 corners (frontTop, frontBot, backTop, backBot) -> plus duplicated faces for crisp normals
  // Simpler & super clean: 4 separate face strips (front, back, top, bottom) + 2 end caps
  const geom = new THREE.BufferGeometry();
  const frontCount = numCols * 6;
  const backCount = numCols * 6;
  const topCount = numCols * 6;
  const botCount = numCols * 6;
  const capCount = 12; // 2 end quads
  const totalVerts = frontCount + backCount + topCount + botCount + capCount;

  const positions = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));

  // Initialize UV coordinates once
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

  // Front face
  for (let i = 0; i < n; i++) {
    pushQuad(
      [ptsTop[i].x, ptsTop[i].y, zFront],
      [ptsBot[i].x, ptsBot[i].y, zFront],
      [ptsTop[i + 1].x, ptsTop[i + 1].y, zFront],
      [ptsBot[i + 1].x, ptsBot[i + 1].y, zFront]
    );
  }
  // Back face
  for (let i = 0; i < n; i++) {
    pushQuad(
      [ptsTop[i + 1].x, ptsTop[i + 1].y, zBack],
      [ptsBot[i + 1].x, ptsBot[i + 1].y, zBack],
      [ptsTop[i].x, ptsTop[i].y, zBack],
      [ptsBot[i].x, ptsBot[i].y, zBack]
    );
  }
  // Top face
  for (let i = 0; i < n; i++) {
    pushQuad(
      [ptsTop[i].x, ptsTop[i].y, zBack],
      [ptsTop[i].x, ptsTop[i].y, zFront],
      [ptsTop[i + 1].x, ptsTop[i + 1].y, zBack],
      [ptsTop[i + 1].x, ptsTop[i + 1].y, zFront]
    );
  }
  // Bottom face
  for (let i = 0; i < n; i++) {
    pushQuad(
      [ptsBot[i].x, ptsBot[i].y, zFront],
      [ptsBot[i].x, ptsBot[i].y, zBack],
      [ptsBot[i + 1].x, ptsBot[i + 1].y, zFront],
      [ptsBot[i + 1].x, ptsBot[i + 1].y, zBack]
    );
  }
  // Left & Right End Caps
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

// --- A. ASTHENOSPHERE (Deep convective mantle y = -34..-17.5) ---
{
  const shape = new THREE.Shape();
  shape.moveTo(-72, -34);
  shape.lineTo(72, -34);
  shape.lineTo(72, -17.5);
  shape.lineTo(-72, -17.5);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth: CUT_DEPTH - 0.2, bevelEnabled: false });
  geom.translate(0, 0, -(CUT_DEPTH - 0.2) / 2);
  const mat = new THREE.MeshStandardMaterial({
    map: asthenoTex,
    roughness: 0.78,
    metalness: 0.04,
    emissive: new THREE.Color(0x9a3412),
    emissiveIntensity: 0.25
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.receiveShadow = true;
  diorama.add(mesh);
}

// --- B. DYNAMIC UPPER MANTLE & TEMPERATURE-GRADIENT MANTLE WEDGE ---
const MANTLE_COLS = 48;
const MANTLE_ROWS = 12;
let mantleFrontMesh;
let mantleFrontGeom;
let mantleBackMesh;
{
  // Back opaque mantle wall + Semi-transparent vertex-colored front thermal gradient grid
  mantleFrontGeom = new THREE.PlaneGeometry(144, 16.5, MANTLE_COLS, MANTLE_ROWS);
  mantleFrontGeom.translate(0, -9.25, HALF_Z - 0.06);
  const count = mantleFrontGeom.attributes.position.count;
  mantleFrontGeom.setAttribute("color", new THREE.BufferAttribute(new Float32Array(count * 3), 3));

  const mantleMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    transparent: true,
    opacity: 0.78,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0
  });
  mantleFrontMesh = new THREE.Mesh(mantleFrontGeom, mantleMat);
  diorama.add(mantleFrontMesh);
  registerClickable(mantleFrontMesh, "mantle-wedge", "mantleWedge", 0x000000, 0);

  // Solid upper mantle block core behind front face
  const backShape = new THREE.Shape();
  backShape.moveTo(-72, -17.5);
  backShape.lineTo(72, -17.5);
  backShape.lineTo(72, -4.5);
  backShape.lineTo(-72, -4.5);
  backShape.closePath();
  const backGeom = new THREE.ExtrudeGeometry(backShape, { depth: CUT_DEPTH - 0.4, bevelEnabled: false });
  backGeom.translate(0, 0, -(CUT_DEPTH - 0.4) / 2);
  mantleBackMesh = new THREE.Mesh(
    backGeom,
    new THREE.MeshStandardMaterial({ color: 0x5c724a, roughness: 0.9 })
  );
  diorama.add(mantleBackMesh);
}

// --- C. DYNAMIC THICK OCEANIC PLATE & SUBDUCTING SLAB + SEDIMENT LAYER ---
const SLAB_SEGS = 52;
const slabRibbon = createDeformableRibbonMesh(
  SLAB_SEGS,
  new THREE.MeshStandardMaterial({
    map: oceanicFlowTex,
    roughness: 0.65,
    metalness: 0.12,
    emissive: new THREE.Color(0x0c2742),
    emissiveIntensity: 0.18
  })
);
slabRibbon.mesh.castShadow = true;
slabRibbon.mesh.receiveShadow = true;
diorama.add(slabRibbon.mesh);
registerClickable(slabRibbon.mesh, "oceanic-plate", "oceanicCrust", 0x0c2742, 0.18);
registerClickable(slabRibbon.mesh, "subduction-zone", "subductionSlab", 0x0c2742, 0.18);

const sedimentRibbon = createDeformableRibbonMesh(
  SLAB_SEGS,
  new THREE.MeshStandardMaterial({
    color: 0xcab993,
    roughness: 0.92,
    emissive: new THREE.Color(0x2e2414),
    emissiveIntensity: 0.08
  })
);
diorama.add(sedimentRibbon.mesh);
registerClickable(sedimentRibbon.mesh, "trench", "trench", 0x2e2414, 0.08);

// High-contrast plate outline edge lines on front cutaway face
const slabEdgeLineTop = new THREE.Line(
  new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array((SLAB_SEGS + 1) * 3), 3)),
  new THREE.LineBasicMaterial({ color: 0x7dd3fc })
);
const slabEdgeLineBot = new THREE.Line(
  new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array((SLAB_SEGS + 1) * 3), 3)),
  new THREE.LineBasicMaterial({ color: 0x93c5fd })
);
diorama.add(slabEdgeLineTop, slabEdgeLineBot);

// --- D. DYNAMIC CONTINENTAL PLATE & TERRAIN-INTEGRATED VOLCANO ---
const CONT_COLS = 92;
const CONT_ROWS = 48;
const terrainGeom = new THREE.PlaneGeometry(78, CUT_DEPTH, CONT_COLS, CONT_ROWS);
terrainGeom.rotateX(-Math.PI / 2);
terrainGeom.setAttribute("color", new THREE.BufferAttribute(new Float32Array(terrainGeom.attributes.position.count * 3), 3));

const terrainMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.88,
  metalness: 0.03,
  emissive: new THREE.Color(0x000000),
  emissiveIntensity: 0
});
const terrainSurfaceMesh = new THREE.Mesh(terrainGeom, terrainMat);
terrainSurfaceMesh.castShadow = true;
terrainSurfaceMesh.receiveShadow = true;
terrainSurfaceMesh.userData.isTerrainWithVolcano = true;
diorama.add(terrainSurfaceMesh);
registerClickable(terrainSurfaceMesh, "volcano", "volcano", 0x000000, 0);

// Dynamic Continental Crust Front Cutaway Wall (semi-transparent to reveal magma chamber & conduits)
const contRibbon = createDeformableRibbonMesh(
  CONT_COLS,
  new THREE.MeshStandardMaterial({
    color: 0xb7a48f,
    roughness: 0.86,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    emissive: new THREE.Color(0x1f1710),
    emissiveIntensity: 0.08
  })
);
diorama.add(contRibbon.mesh);
registerClickable(contRibbon.mesh, "continental-plate", "continentalCrust", 0x1f1710, 0.08);

// Lava Crater Pool (emerges smoothly inside summit crater during Phase 9-10)
const craterPoolMesh = new THREE.Mesh(
  new THREE.CircleGeometry(1.7, 24),
  new THREE.MeshBasicMaterial({ color: 0xf97316 })
);
craterPoolMesh.rotation.x = -Math.PI / 2;
diorama.add(craterPoolMesh);

// --- E. DYNAMIC OCEAN VOLUME & SURFACE ---
const oceanRibbon = createDeformableRibbonMesh(
  SLAB_SEGS,
  new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    roughness: 0.15,
    transparent: true,
    opacity: 0.48,
    depthWrite: false
  })
);
diorama.add(oceanRibbon.mesh);

const oceanSurfGeom = new THREE.PlaneGeometry(76, CUT_DEPTH - 0.3, 64, 24);
oceanSurfGeom.rotateX(-Math.PI / 2);
oceanSurfGeom.translate(-34, 4.2, 0);
const oceanBaseY = new Float32Array(oceanSurfGeom.attributes.position.count);
for (let i = 0; i < oceanBaseY.length; i++) oceanBaseY[i] = oceanSurfGeom.attributes.position.getY(i);

const oceanSurfMesh = new THREE.Mesh(
  oceanSurfGeom,
  new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.16,
    metalness: 0.2,
    transparent: true,
    opacity: 0.82
  })
);
oceanSurfMesh.receiveShadow = true;
diorama.add(oceanSurfMesh);

// --- F. UNDERGROUND MAGMA SYSTEM (PARTIAL MELTING ZONE, CHAMBER, CONDUITS) ---
// 1) Partial Melting Zone (Phase 6)
const meltZoneGroup = new THREE.Group();
diorama.add(meltZoneGroup);

const meltOuterMesh = new THREE.Mesh(
  new THREE.ExtrudeGeometry(
    new THREE.Shape()
      .moveTo(11, -17.0)
      .quadraticCurveTo(22, -9.8, 35, -9.6)
      .quadraticCurveTo(36, -15.8, 27, -21.4)
      .quadraticCurveTo(18, -20.2, 11, -17.0),
    { depth: CUT_DEPTH + 0.24, bevelEnabled: false }
  ),
  new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: new THREE.Color(0xea580c),
    emissiveIntensity: 0.95,
    transparent: true,
    opacity: 0.84
  })
);
meltOuterMesh.geometry.translate(0, 0, -(CUT_DEPTH + 0.24) / 2);
meltZoneGroup.add(meltOuterMesh);
registerClickable(meltOuterMesh, "partial-melting-zone", "partialMeltingZone", 0xea580c, 0.95);

const meltCoreMesh = new THREE.Mesh(
  new THREE.ExtrudeGeometry(
    new THREE.Shape().absellipse(24.5, -15.2, 6.2, 3.0, 0.28, Math.PI * 2 + 0.28, false, 0),
    { depth: CUT_DEPTH + 0.3, bevelEnabled: false }
  ),
  new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: new THREE.Color(0xf97316),
    emissiveIntensity: 1.35,
    transparent: true,
    opacity: 0.92
  })
);
meltCoreMesh.geometry.translate(0, 0, -(CUT_DEPTH + 0.3) / 2);
meltZoneGroup.add(meltCoreMesh);
registerClickable(meltCoreMesh, "partial-melting-zone", "partialMeltingZone", 0xf97316, 1.35);

// Pivot melt zone around its center (24.5, -15.2) so it scales organically as it develops!
meltOuterMesh.geometry.translate(-24.5, 15.2, 0);
meltCoreMesh.geometry.translate(-24.5, 15.2, 0);
meltZoneGroup.position.set(24.5, -15.2, 0);

// 2) Magma Chamber (Phase 7)
const chamberGroup = new THREE.Group();
chamberGroup.position.set(VOLC_X, -3.0, 0);
diorama.add(chamberGroup);

const chamberGeom = new THREE.ExtrudeGeometry(
  new THREE.Shape().absellipse(0, 0, 8.2, 4.1, 0, Math.PI * 2, false, 0),
  { depth: CUT_DEPTH + 0.32, bevelEnabled: false }
);
chamberGeom.translate(0, 0, -(CUT_DEPTH + 0.32) / 2);
const chamberMesh = new THREE.Mesh(
  chamberGeom,
  new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: new THREE.Color(0xea580c),
    emissiveIntensity: 1.25,
    roughness: 0.25
  })
);
chamberGroup.add(chamberMesh);
registerClickable(chamberMesh, "magma-chamber", "magmaChamber", 0xea580c, 1.25);

// 3) Animated Magma Pathways / Conduits (Phase 8: Melting Zone -> Chamber -> Volcanic Vent)
const conduitSpecs = [
  {
    pts: [
      new THREE.Vector3(24.5, -14.8, 24.22),
      new THREE.Vector3(28.5, -10.4, 24.22),
      new THREE.Vector3(31.5, -6.5, 24.22),
      new THREE.Vector3(VOLC_X, -3.0, 24.18)
    ],
    radius: 0.72,
    phaseRange: [6.8, 7.6]
  },
  {
    pts: [
      new THREE.Vector3(31.0, -13.4, 24.22),
      new THREE.Vector3(33.5, -9.0, 24.22),
      new THREE.Vector3(35.0, -5.8, 24.22),
      new THREE.Vector3(VOLC_X + 0.5, -3.0, 24.18)
    ],
    radius: 0.6,
    phaseRange: [6.9, 7.7]
  },
  {
    pts: [
      new THREE.Vector3(VOLC_X, -1.2, 24.18),
      new THREE.Vector3(VOLC_X, 5.2, 21.6),
      new THREE.Vector3(VOLC_X, 12.2, 17.4),
      new THREE.Vector3(VOLC_X, 21.2, VOLC_Z)
    ],
    radius: 1.1,
    phaseRange: [7.2, 8.6]
  }
];

const conduitTubes = conduitSpecs.map((spec) => {
  const curve = new THREE.CatmullRomCurve3(spec.pts);
  const geom = new THREE.TubeGeometry(curve, 44, spec.radius, 12, false);
  const totalIndices = geom.index ? geom.index.count : geom.attributes.position.count;
  const mat = new THREE.MeshStandardMaterial({
    map: magmaFlowTex,
    color: 0xf97316,
    emissive: new THREE.Color(0xdc2626),
    emissiveMap: magmaFlowTex,
    emissiveIntensity: 1.35,
    roughness: 0.2
  });
  const mesh = new THREE.Mesh(geom, mat);
  diorama.add(mesh);
  registerClickable(mesh, "magma-chamber", "magmaChamber", 0xdc2626, 1.35);
  return { mesh, geom, totalIndices, phaseRange: spec.phaseRange };
});

// Museum Base Plinth
{
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(148, 3.0, 52),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.8 })
  );
  plinth.position.set(0, -35.5, 0);
  plinth.receiveShadow = true;
  scene.add(plinth);
}

// ============================================================================
// 6. PROFESSIONAL GEOLOGICAL ARROWS & PARTICLES
// ============================================================================
const animatedArrows = [];

function createArrowMesh(colorHex, scale = 1.0) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: new THREE.Color(colorHex),
    emissiveIntensity: 0.45,
    roughness: 0.3
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.7, 12), mat);
  shaft.rotation.z = -Math.PI / 2;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.75, 14), mat);
  head.rotation.z = -Math.PI / 2;
  head.position.x = 1.95;
  g.add(shaft, head);
  g.scale.setScalar(scale);
  return g;
}

// 1) Plate motion arrows (Oceanic moving right + Continental moving left in Phase 1-2)
const oceanPlateArrowGroup = [];
for (let i = 0; i < 3; i++) {
  const m = createArrowMesh(0x0284c7, 1.05);
  scene.add(m);
  oceanPlateArrowGroup.push({ mesh: m, offset: i / 3 });
}

const contPlateArrowGroup = [];
for (let i = 0; i < 2; i++) {
  const m = createArrowMesh(0x475569, 1.0);
  m.rotation.y = Math.PI; // points left (-X)
  scene.add(m);
  contPlateArrowGroup.push({ mesh: m, offset: i / 2 });
}

// 2) Curved Subduction Direction Arrows (dynamically follow current slab curve!)
const subductionArrows = [];
for (let i = 0; i < 5; i++) {
  const m = createArrowMesh(0x0ea5e9, 1.05);
  scene.add(m);
  subductionArrows.push({ mesh: m, offset: i / 5 });
}

// 3) Water Transport Arrows (upward from slab into mantle wedge)
const waterArrows = [];
[
  [new THREE.Vector3(10, -18.5, 24.7), new THREE.Vector3(14, -15.2, 24.7), new THREE.Vector3(18, -12.0, 24.7)],
  [new THREE.Vector3(20, -22.8, 24.7), new THREE.Vector3(22.5, -18.8, 24.7), new THREE.Vector3(25, -15.0, 24.7)]
].forEach((pts) => {
  const curve = new THREE.CatmullRomCurve3(pts);
  for (let i = 0; i < 2; i++) {
    const m = createArrowMesh(0x06b6d4, 0.85);
    scene.add(m);
    waterArrows.push({ mesh: m, curve, offset: i / 2 });
  }
});

// 4) Magma Ascent Arrows (Melting Zone -> Chamber -> Volcano)
const magmaArrows = [];
{
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(25, -14.2, 24.72),
    new THREE.Vector3(31, -8.2, 24.72),
    new THREE.Vector3(VOLC_X, -2.5, 24.72),
    new THREE.Vector3(VOLC_X, 7.5, 21.6),
    new THREE.Vector3(VOLC_X, 18.2, VOLC_Z + 1.4)
  ]);
  for (let i = 0; i < 4; i++) {
    const m = createArrowMesh(0xea580c, 0.95);
    scene.add(m);
    magmaArrows.push({ mesh: m, curve, offset: i / 4 });
  }
}

// Water H2O particles (Phase 5+)
const waterParticles = [];
let waterPointsMesh;
{
  const count = 80;
  const geom = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    waterParticles.push({
      x: 6 + Math.random() * 24,
      y: -18,
      z: 24.35 + Math.random() * 0.4,
      speed: 2.1 + Math.random() * 1.8,
      life: Math.random()
    });
  }
  geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  waterPointsMesh = new THREE.Points(
    geom,
    new THREE.PointsMaterial({
      map: waterDotTex,
      size: 1.5,
      transparent: true,
      opacity: 0.92,
      depthWrite: false
    })
  );
  scene.add(waterPointsMesh);
}

// Magma Pockets / Rising Beads (Phase 7+)
const magmaBeads = [];
{
  const g = new THREE.SphereGeometry(0.75, 12, 12);
  for (let i = 0; i < 18; i++) {
    const m = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: new THREE.Color(0xea580c), emissiveIntensity: 1.6 })
    );
    scene.add(m);
    magmaBeads.push({ mesh: m, t: i / 18, speed: 0.18 + (i % 4) * 0.05 });
  }
}

// Lava & Ash Particles (Phase 10)
const lavaParticles = [];
let lavaPoints;
{
  const count = 90;
  const geom = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    lavaParticles.push({ x: VOLC_X, y: 20, z: VOLC_Z, vx: 0, vy: 0, vz: 0, age: Math.random() * 2, maxAge: 1.4 + Math.random() });
  }
  geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  lavaPoints = new THREE.Points(
    geom,
    new THREE.PointsMaterial({ map: lavaDotTex, size: 1.6, transparent: true, opacity: 0.92, depthWrite: false })
  );
  scene.add(lavaPoints);
}

const smokeSprites = [];
for (let i = 0; i < 32; i++) {
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: smokeDotTex, color: 0x94a3b8, transparent: true, opacity: 0, depthWrite: false })
  );
  scene.add(sp);
  smokeSprites.push({
    sprite: sp,
    age: (i / 32) * 4.8,
    maxAge: 4.5 + Math.random() * 1.2,
    vx: (Math.random() - 0.45) * 1.4,
    vy: 4.2 + Math.random() * 2.0,
    vz: (Math.random() - 0.5) * 1.2
  });
}

// ============================================================================
// 7. UPDATE DYNAMIC GEOLOGY ACROSS PROGRESS (0..10)
// ============================================================================
let currentSlabCurve = null;

function rebuildDynamicGeology(p) {
  const prm = getPhaseParams(p);

  // 1. Slab & Sediment Ribbons
  const { ptsTop, ptsBot } = computeSlabProfile(p, SLAB_SEGS);
  updateRibbonMesh(slabRibbon, ptsTop, ptsBot, HALF_Z + 0.14, -(HALF_Z + 0.14));

  // Edge outline lines
  const topLineArr = slabEdgeLineTop.geometry.attributes.position.array;
  const botLineArr = slabEdgeLineBot.geometry.attributes.position.array;
  for (let i = 0; i <= SLAB_SEGS; i++) {
    topLineArr[i * 3] = ptsTop[i].x;
    topLineArr[i * 3 + 1] = ptsTop[i].y;
    topLineArr[i * 3 + 2] = HALF_Z + 0.18;
    botLineArr[i * 3] = ptsBot[i].x;
    botLineArr[i * 3 + 1] = ptsBot[i].y;
    botLineArr[i * 3 + 2] = HALF_Z + 0.18;
  }
  slabEdgeLineTop.geometry.attributes.position.needsUpdate = true;
  slabEdgeLineBot.geometry.attributes.position.needsUpdate = true;

  currentSlabCurve = new THREE.CatmullRomCurve3(
    ptsTop.map((pt, i) => new THREE.Vector3((pt.x + ptsBot[i].x) * 0.5, (pt.y + ptsBot[i].y) * 0.5, HALF_Z + 0.35))
  );

  // Sediment layer on top of oceanic crust (thickens near trench as accretionary wedge)
  const sedTop = ptsTop.map((pt, i) => {
    const isNearTrench = pt.x > -18 && pt.x < -2 ? smoothstep(-18, -8, pt.x) * (1 - smoothstep(-6, 4, pt.x)) : 0;
    const thickness = i > SLAB_SEGS * 0.72 ? 0.35 : 0.75 + isNearTrench * 1.5 * (prm.bend + prm.shallowSub);
    return new THREE.Vector2(pt.x, pt.y + thickness);
  });
  updateRibbonMesh(sedimentRibbon, sedTop, ptsTop, HALF_Z + 0.1, -(HALF_Z + 0.1));

  // 2. Ocean Water Volume spanning from x = -72 to the moving coastline (including Phase 1 ocean gap)
  const coastX = 2.0 + prm.plateShiftRight;
  const waterTop = [];
  const waterBot = [];
  for (let i = 0; i <= SLAB_SEGS; i++) {
    const wx = -72 + (i / SLAB_SEGS) * (coastX + 72);
    // Find seafloor depth at wx (follows slab top where plate exists, or -4.2 in the Phase 1 inter-plate gap)
    let floorY = -3.8;
    const lastFlatPt = ptsTop.find((pt) => pt.x >= wx);
    if (wx <= ptsTop[SLAB_SEGS].x && lastFlatPt) {
      floorY = Math.min(lastFlatPt.y + 0.65, 4.1);
    }
    waterTop.push(new THREE.Vector2(wx, 4.2));
    waterBot.push(new THREE.Vector2(wx, Math.min(floorY, 4.1)));
  }
  updateRibbonMesh(oceanRibbon, waterTop, waterBot, HALF_Z - 0.1, -(HALF_Z - 0.1));

  // 3. Dynamic Continental Terrain + Integrated Volcano Deformation
  const tPos = terrainGeom.attributes.position;
  const tCol = terrainGeom.attributes.color;
  const colSand = new THREE.Color(0xd6c7a1);
  const colPlain = new THREE.Color(0x6b9061);
  const colHill = new THREE.Color(0x8a7d6d);
  const colVolc = new THREE.Color(0x695a52);
  const colCrater = new THREE.Color(0xea580c);
  const tmpC = new THREE.Color();

  for (let i = 0; i < tPos.count; i++) {
    const rawX = i % (CONT_COLS + 1);
    const rawZ = Math.floor(i / (CONT_COLS + 1));
    const lx = -4 + (rawX / CONT_COLS) * 78 + prm.plateShiftRight;
    const lz = -HALF_Z + (rawZ / CONT_ROWS) * CUT_DEPTH;
    const y = getContinentalY(lx, lz, p);

    tPos.setXYZ(i, Math.min(lx, 74), y + 0.03, lz);

    const distVolc = Math.hypot(lx - VOLC_X, lz - VOLC_Z);
    if (prm.volcanoGrow > 0.6 && distVolc < 2.0) {
      tmpC.copy(colVolc).lerp(colCrater, smoothstep(8.4, 9.2, p));
    } else if (prm.volcanoGrow > 0.15 && distVolc < 11.5 && y > 9.0) {
      tmpC.copy(colHill).lerp(colVolc, prm.volcanoGrow * 0.85);
    } else if (lx < 4.5 + prm.plateShiftRight && y < 4.6) {
      tmpC.copy(colSand);
    } else if (y < 7.6) {
      tmpC.copy(colPlain);
    } else {
      tmpC.copy(colPlain).lerp(colHill, smoothstep(7.2, 11.5, y));
    }
    tCol.setXYZ(i, tmpC.r, tmpC.g, tmpC.b);
  }
  tPos.needsUpdate = true;
  tCol.needsUpdate = true;
  terrainGeom.computeVertexNormals();

  // Matching Continental Cutaway Wall
  const contTop = [];
  const contBot = [];
  for (let i = 0; i <= CONT_COLS; i++) {
    const cx = -4 + (i / CONT_COLS) * 78 + prm.plateShiftRight;
    const clampedX = Math.min(cx, 74);
    contTop.push(new THREE.Vector2(clampedX, getContinentalY(clampedX, HALF_Z, p)));
    contBot.push(new THREE.Vector2(clampedX, getContinentalMohoY(clampedX, p)));
  }
  updateRibbonMesh(contRibbon, contTop, contBot, HALF_Z, -HALF_Z);

  // Crater lava pool follows rising volcano summit height
  const summitY = getContinentalY(VOLC_X, VOLC_Z, p);
  craterPoolMesh.visible = prm.volcanoGrow > 0.55;
  craterPoolMesh.position.set(VOLC_X, summitY + 0.25, VOLC_Z);
  craterPoolMesh.scale.setScalar(smoothstep(8.4, 9.2, p));

  // 4. Dynamic Mantle Wedge & Temperature Gradient Colors
  const mPos = mantleFrontGeom.attributes.position;
  const mCol = mantleFrontGeom.attributes.color;
  const coolMantle = new THREE.Color(0x5b7349);
  const warmMantle = new THREE.Color(0xb8762c);
  const hotAstheno = new THREE.Color(0xd95326);
  const cTmp = new THREE.Color();

  for (let i = 0; i < mPos.count; i++) {
    const mx = mPos.getX(i);
    const my = mPos.getY(i);
    // Vertical thermal gradient (-1 -> -17.5)
    const depthNorm = THREE.MathUtils.clamp((-1.0 - my) / 16.5, 0, 1);
    cTmp.copy(coolMantle).lerp(hotAstheno, depthNorm * 0.85);

    // Mantle wedge heating above the deep slab (Phase 4+)
    if (prm.deepSub > 0.01 && mx > 4 && mx < 42 && my < -5 && my > -21) {
      const wedgeDist = Math.hypot((mx - 23) / 16, (my + 13.5) / 7.5);
      if (wedgeDist < 1.0) {
        const heat = (1 - wedgeDist) * (0.45 * prm.deepSub + 0.45 * prm.partialMelt);
        cTmp.lerp(warmMantle, THREE.MathUtils.clamp(heat, 0, 0.92));
      }
    }
    mCol.setXYZ(i, cTmp.r, cTmp.g, cTmp.b);
  }
  mCol.needsUpdate = true;

  // 5. Partial Melting Zone (Phase 6)
  meltZoneGroup.visible = prm.partialMelt > 0.02;
  meltZoneGroup.scale.setScalar(0.15 + prm.partialMelt * 0.85);

  // 6. Magma Chamber (Phase 7)
  chamberGroup.visible = prm.magmaForm > 0.02;
  chamberGroup.scale.setScalar(0.12 + prm.magmaForm * 0.88);

  // 7. Magma Migration Conduits growing upward (Phase 8)
  conduitTubes.forEach((ct) => {
    const grow = smoothstep(ct.phaseRange[0], ct.phaseRange[1], p);
    ct.mesh.visible = grow > 0.02;
    ct.geom.setDrawRange(0, Math.floor(ct.totalIndices * grow));
  });
}

// ============================================================================
// 8. CLICK-TO-EXPLAIN RAYCASTING & LABELS
// ============================================================================
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let pointerDown = { x: 0, y: 0 };

function resolveHitFeatureId(hit) {
  if (!hit) return null;
  if (hit.object.userData.isTerrainWithVolcano) {
    const prm = getPhaseParams(simState.progress);
    const pt = hit.point;
    if (prm.volcanoGrow > 0.3 && Math.hypot(pt.x - VOLC_X, pt.z - VOLC_Z) < 13 && pt.y > 8) {
      return "volcano";
    }
    return "continental-plate";
  }
  if (hit.object === slabRibbon.mesh) {
    return hit.point.x > -8 ? "subduction-zone" : "oceanic-plate";
  }
  return hit.object.userData.featureId || null;
}

canvas.addEventListener("pointerdown", (e) => {
  pointerDown = { x: e.clientX, y: e.clientY };
  canvas.classList.add("grabbing");
});

window.addEventListener("pointerup", (e) => {
  canvas.classList.remove("grabbing");
  if (Math.hypot(e.clientX - pointerDown.x, e.clientY - pointerDown.y) < 6) {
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
  featureTag.textContent = f.tag;
  featureTitle.textContent = f.name;
  featureExplain.innerHTML = `
    <div class="explain-card"><strong>Wat het is</strong><p>${f.what}</p></div>
    <div class="explain-card why"><strong>Waarom het gebeurt</strong><p>${f.why}</p></div>
    <div class="explain-card next"><strong>Wat er daarna gebeurt</strong><p>${f.next}</p></div>
  `;
  featureMetrics.innerHTML = f.metrics
    .map((m) => `<div class="metric-box"><small>${m.label}</small><strong>${m.value}</strong></div>`)
    .join("");
  featurePanel.classList.remove("hidden");
}

btnCloseFeature.addEventListener("click", () => {
  simState.selectedFeatureId = null;
  featurePanel.classList.add("hidden");
});

// Clickable 3D Labels
const labelElements = LABELS_DATA.map((lbl) => {
  const el = document.createElement("div");
  el.className = "geo-label";
  el.textContent = lbl.text;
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
// 9. TIMELINE SLIDER & 10-PHASE UI CONTROLS
// ============================================================================
function buildPhaseTicks() {
  phaseTicksEl.innerHTML = "";
  PHASES.forEach((ph, idx) => {
    const b = document.createElement("button");
    b.className = "tick-btn";
    b.textContent = ph.shortLabel;
    b.addEventListener("click", () => {
      simState.progress = idx + 0.5;
      timelineSlider.value = String(simState.progress);
      syncPhaseUI();
    });
    phaseTicksEl.appendChild(b);
  });
}

function syncPhaseUI() {
  const idx = Math.min(9, Math.max(0, Math.floor(simState.progress)));
  const ph = PHASES[idx];
  phaseBadgeEl.textContent = `FASE ${idx + 1} VAN 10`;
  phaseTagEl.textContent = ph.tag;
  phaseTitleEl.textContent = ph.title;
  phaseTextEl.textContent = ph.text;
  phaseDetailEl.textContent = ph.detail;

  [...phaseTicksEl.children].forEach((el, i) => el.classList.toggle("active", i === idx));

  // Highlight causal chain bar
  chainNodes.forEach((node) => {
    const nodePhase = Number(node.dataset.phase);
    node.classList.toggle("current", idx >= nodePhase && idx <= nodePhase + 1);
    node.classList.toggle("done", idx > nodePhase + 1);
  });
}

chainNodes.forEach((node) => {
  node.addEventListener("click", () => {
    simState.progress = Number(node.dataset.phase) + 0.5;
    timelineSlider.value = String(simState.progress);
    syncPhaseUI();
  });
});

timelineSlider.addEventListener("input", () => {
  simState.progress = parseFloat(timelineSlider.value);
  syncPhaseUI();
});

function setPlayState(playing) {
  simState.isPlaying = playing;
  btnPlay.classList.toggle("primary", playing);
  btnPause.classList.toggle("primary", !playing);
}

btnPlay.addEventListener("click", () => setPlayState(true));
btnPause.addEventListener("click", () => setPlayState(false));
btnNext.addEventListener("click", () => {
  const nextIdx = Math.min(9, Math.floor(simState.progress) + 1);
  simState.progress = nextIdx + 0.5;
  timelineSlider.value = String(simState.progress);
  syncPhaseUI();
});
btnPrev.addEventListener("click", () => {
  const prevIdx = Math.max(0, Math.floor(simState.progress) - 1);
  simState.progress = prevIdx + 0.5;
  timelineSlider.value = String(simState.progress);
  syncPhaseUI();
});

function toggleLabels() {
  simState.labelsVisible = !simState.labelsVisible;
  labelsLayer.classList.toggle("hidden", !simState.labelsVisible);
  btnLabels.classList.toggle("active", simState.labelsVisible);
  btnLabels.textContent = `Labels: ${simState.labelsVisible ? "AAN" : "UIT"}`;
}
btnLabels.addEventListener("click", toggleLabels);

window.addEventListener("keydown", (e) => {
  if (e.code === "KeyL") toggleLabels();
  if (e.code === "KeyR") focusCamera("overview");
  if (e.code === "Space") {
    setPlayState(!simState.isPlaying);
    e.preventDefault();
  }
});

// ============================================================================
// 10. ANIMATION & RENDER LOOP
// ============================================================================
const projVec = new THREE.Vector3();
const UNIT_X = new THREE.Vector3(1, 0, 0);

function updateRuntimeAnimations(dt) {
  const t = simState.time;
  const p = simState.progress;
  const prm = getPhaseParams(p);

  if (simState.isPlaying) {
    simState.progress += dt * simState.playSpeed;
    if (simState.progress > 10.0) simState.progress = 0.0;
    timelineSlider.value = simState.progress.toFixed(2);
    syncPhaseUI();
  }

  if (Math.abs(simState.progress - simState.lastBuiltProgress) > 0.002) {
    rebuildDynamicGeology(simState.progress);
    simState.lastBuiltProgress = simState.progress;
  }

  // Animated oceanic flow stripes & magma stream flow
  oceanicFlowTex.offset.x -= dt * (0.28 + 0.32 * prm.approach);
  magmaFlowTex.offset.x -= dt * 0.7;

  // 1) Plate motion arrows (Phase 1-2)
  const showConvergeArrows = p < 2.2;
  oceanPlateArrowGroup.forEach((a) => {
    a.mesh.visible = showConvergeArrows;
    if (!showConvergeArrows) return;
    a.offset = (a.offset + dt * 0.28) % 1;
    a.mesh.position.set(-56 + a.offset * 34, 0.8, HALF_Z + 0.4);
  });
  contPlateArrowGroup.forEach((a) => {
    a.mesh.visible = p < 1.8;
    if (!a.mesh.visible) return;
    a.offset = (a.offset + dt * 0.28) % 1;
    a.mesh.position.set(42 - a.offset * 24 + prm.plateShiftRight, 6.2, HALF_Z + 0.4);
  });

  // 2) Curved Subduction Arrows along live slab curve (Phase 2+)
  const showSubArrows = p >= 1.2 && currentSlabCurve;
  subductionArrows.forEach((a) => {
    a.mesh.visible = showSubArrows;
    if (!showSubArrows) return;
    a.offset = (a.offset + dt * 0.14) % 1;
    const pos = currentSlabCurve.getPointAt(a.offset);
    const tan = currentSlabCurve.getTangentAt(a.offset).normalize();
    a.mesh.position.copy(pos);
    a.mesh.quaternion.setFromUnitVectors(UNIT_X, tan);
  });

  // 3) Water Release Arrows & H2O particles (Phase 5+)
  const showWater = prm.waterRelease > 0.1;
  waterArrows.forEach((a) => {
    a.mesh.visible = showWater;
    if (!showWater) return;
    a.offset = (a.offset + dt * 0.34) % 1;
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
      wp.life += dt * 0.45;
      if (wp.life >= 1) {
        wp.life = 0;
        wp.x = 6 + Math.random() * 24;
        wp.y = -8.5 - (wp.x + 12) * 0.56;
      }
      wp.y += wp.speed * dt;
      wp.x += Math.sin(t * 2.5 + i) * 0.4 * dt;
      wPos.setXYZ(i, wp.x, wp.y, wp.z);
    }
    wPos.needsUpdate = true;
  }

  // 4) Pulsing Partial Melting Zone (Phase 6+)
  if (prm.partialMelt > 0.02) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.4);
    meltOuterMesh.material.emissiveIntensity = 0.8 + pulse * 0.45;
    meltCoreMesh.material.emissiveIntensity = 1.15 + pulse * 0.6;
  }

  // 5) Magma Ascent Arrows & Beads (Phase 7-8+)
  const showMagmaFlow = prm.magmaRise > 0.08;
  magmaArrows.forEach((a) => {
    a.mesh.visible = showMagmaFlow;
    if (!showMagmaFlow) return;
    a.offset = (a.offset + dt * 0.24) % 1;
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
    b.mesh.position.set(
      THREE.MathUtils.lerp(25.5, VOLC_X, Math.min(frac * 1.8, 1)),
      THREE.MathUtils.lerp(-14.5, 20.5, frac),
      frac < 0.35 ? 24.3 : THREE.MathUtils.lerp(24.3, VOLC_Z, (frac - 0.35) / 0.65)
    );
  });

  // 6) Active Volcano Lava & Ash Plume (Phase 9-10)
  const summitY = getContinentalY(VOLC_X, VOLC_Z, p);
  lavaPoints.visible = prm.activeErupt > 0.1;
  if (lavaPoints.visible) {
    const lPos = lavaPoints.geometry.attributes.position;
    for (let i = 0; i < lavaParticles.length; i++) {
      const lp = lavaParticles[i];
      lp.age += dt;
      if (lp.age >= lp.maxAge) {
        lp.age = 0;
        lp.x = VOLC_X + (Math.random() - 0.5) * 1.4;
        lp.y = summitY + 0.3;
        lp.z = VOLC_Z + (Math.random() - 0.5) * 1.4;
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.4 + Math.random() * 4.2;
        lp.vx = Math.cos(ang) * spd;
        lp.vz = Math.sin(ang) * spd;
        lp.vy = 9.0 + Math.random() * 8.0 * prm.activeErupt;
      }
      lp.vy -= 14.0 * dt;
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
    s.sprite.position.set(
      VOLC_X + s.vx * s.age * 1.5 + f * 3.5,
      summitY + 0.5 + s.vy * s.age,
      VOLC_Z + s.vz * s.age * 1.3
    );
    s.sprite.scale.setScalar(2.4 + f * 11.0);
    s.sprite.material.opacity = Math.sin(f * Math.PI) * (0.25 + 0.35 * prm.activeErupt);
  });

  // Gentle ocean waves
  const oPos = oceanSurfGeom.attributes.position;
  for (let i = 0; i < oPos.count; i++) {
    const ox = oPos.getX(i);
    const oz = oPos.getZ(i);
    oPos.setY(i, oceanBaseY[i] + Math.sin(ox * 0.2 - t * 2.0 + oz * 0.08) * 0.2);
  }
  oPos.needsUpdate = true;
  oceanSurfGeom.computeVertexNormals();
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
        mesh.material.emissive.setHex(0x38bdf8);
        mesh.material.emissiveIntensity = Math.max(entry.baseIntensity + 0.35, 0.5);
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

  for (const item of labelElements) {
    if (simState.progress < item.data.minProgress) {
      item.el.style.opacity = "0";
      item.el.style.pointerEvents = "none";
      continue;
    }

    // Dynamic Volcano label height as volcano grows out of terrain
    if (item.data.id === "lbl-volcano") {
      item.worldPos.set(VOLC_X, getContinentalY(VOLC_X, VOLC_Z, simState.progress) + 3.2, VOLC_Z);
    } else if (item.data.id === "lbl-continental") {
      item.worldPos.set(48 + prm.plateShiftRight, 8.2, HALF_Z + 0.2);
    }

    projVec.copy(item.worldPos).project(camera);
    if (projVec.z > 1 || projVec.z < -1) {
      item.el.style.opacity = "0";
      continue;
    }
    const sx = (projVec.x * 0.5 + 0.5) * w;
    const sy = (-projVec.y * 0.5 + 0.5) * h;
    if (sx < -60 || sx > w + 60 || sy < -30 || sy > h + 30) {
      item.el.style.opacity = "0";
      continue;
    }
    item.el.style.opacity = "1";
    item.el.style.pointerEvents = item.data.featureId ? "auto" : "none";
    item.el.style.left = `${sx}px`;
    item.el.style.top = `${sy}px`;
    item.el.classList.toggle("highlighted", item.data.featureId === activeId);
  }
}

// ============================================================================
// 11. RESIZE & MAIN LOOP
// ============================================================================
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

buildPhaseTicks();
syncPhaseUI();
setPlayState(true);
rebuildDynamicGeology(simState.progress);

let prevTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - prevTime) / 1000, 0.05);
  prevTime = now;
  simState.time += dt;

  if (camLerpActive) {
    camera.position.lerp(camGoalPos, 1 - Math.exp(-5.0 * dt));
    controls.target.lerp(camGoalTarget, 1 - Math.exp(-5.0 * dt));
    if (camera.position.distanceTo(camGoalPos) < 0.25) camLerpActive = false;
  }

  controls.update();
  updateRuntimeAnimations(dt);
  updateHighlightsAndLabels();
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);
