/* Procedural Alpine Mountain Terrain Engine: V-dal <-> U-dal Morph, Firnbekken Cirque, Strata Plinth & Cross-Section */
window.GlacierSim = window.GlacierSim || {};

(function (GS) {
  const WORLD_W = 148;
  const WORLD_L = 176;
  const SEG_X = 112;
  const SEG_Z = 132;
  const BASE_Y = -16;

  // Fast bilinear height grid cache populated by the active TerrainSystem
  let activeHeightGrid = null;
  let activeHeightErosion = -999;

  function sampleCachedHeight(x, z, erosionT) {
    if (activeHeightGrid && Math.abs((erosionT === undefined ? 0 : erosionT) - activeHeightErosion) < 0.01) {
      const gx = ((x + WORLD_W * 0.5) / WORLD_W) * SEG_X;
      const gz = ((z + WORLD_L * 0.5) / WORLD_L) * SEG_Z;
      if (gx >= 0 && gx < SEG_X && gz >= 0 && gz < SEG_Z) {
        const ix = gx | 0;
        const iz = gz | 0;
        const fx = gx - ix;
        const fz = gz - iz;
        const stride = SEG_X + 1;
        const i00 = iz * stride + ix;
        const h00 = activeHeightGrid[i00];
        const h10 = activeHeightGrid[i00 + 1];
        const h01 = activeHeightGrid[i00 + stride];
        const h11 = activeHeightGrid[i00 + stride + 1];
        const h0 = h00 + (h10 - h00) * fx;
        const h1 = h01 + (h11 - h01) * fx;
        return h0 + (h1 - h0) * fz;
      }
    }
    return getTerrainHeight(x, z, erosionT);
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // Gentle organic Alpine valley centerline (stays close to X=0 for clean longitudinal cross-sections)
  function valleyCenterX(z) {
    return Math.sin(z * 0.026) * 3.8;
  }

  // --- HANGING VALLEY (HANGDAL) GEOMETRY DEFINITION (Right mountain flank, +X) ---
  // Runs diagonally from the hanging lip high on the right U-dal wall up into a sculpted side cirque
  const HANG_LIP_X = 18.2;
  const HANG_LIP_Z = 5.2;
  const HANG_HEAD_X = 55.5;
  const HANG_HEAD_Z = -26.5;
  const HANG_DX = HANG_HEAD_X - HANG_LIP_X;
  const HANG_DZ = HANG_HEAD_Z - HANG_LIP_Z;
  const HANG_LEN = Math.hypot(HANG_DX, HANG_DZ);
  const HANG_TX = HANG_DX / HANG_LEN;
  const HANG_TZ = HANG_DZ / HANG_LEN;
  const HANG_NX = -HANG_TZ;
  const HANG_NZ = HANG_TX;

  function getHangdalCoord(x, z) {
    const rx = x - HANG_LIP_X;
    const rz = z - HANG_LIP_Z;
    const along = (rx * HANG_TX + rz * HANG_TZ) / HANG_LEN;
    const bend = Math.sin(clamp(along, 0, 1) * Math.PI) * 1.8;
    const perp = rx * HANG_NX + rz * HANG_NZ - bend;
    return { along, perp };
  }

  function getHangdalPoint(along, perp) {
    const bend = Math.sin(clamp(along, 0, 1) * Math.PI) * 1.8;
    const p = (perp || 0) + bend;
    return {
      x: HANG_LIP_X + along * HANG_DX + p * HANG_NX,
      z: HANG_LIP_Z + along * HANG_DZ + p * HANG_NZ
    };
  }

  function getHangdalFloorY(along, erosionT) {
    const baseMainLipY = valleyFloorY(HANG_LIP_Z, 1.0);
    // Perched ~8.8 units (~90 m) above the deep main U-dal floor, carving a crisp deep side U-trough into the ridge
    const lipY = lerp(baseMainLipY + 5.8, baseMainLipY + 8.8, erosionT);
    const a = clamp(along, 0, 1.15);
    return lipY + 11.2 * Math.pow(a, 1.12);
  }

  // Longitudinal valley floor profile from high Firnbekken (z=-65) down to outwash plain (z=+85)
  function valleyFloorY(z, erosionT) {
    erosionT = erosionT === undefined ? 0 : erosionT;
    // Normalized down-valley coordinate: 0 at back cirque (-70), 1 at valley mouth (+85)
    const t = clamp((z + 70) / 155, 0, 1);

    // Base Alpine longitudinal profile: high basin -> cirque headwall -> bedrock step (crevasse zone) -> broad lower trough
    let y = 34.0 * Math.pow(1 - t, 1.55) + 1.2;

    // Cirque bowl depression in the Firnbekken (-62 to -34)
    const cirqueDip = Math.exp(-Math.pow((z + 50) / 14, 2)) * 2.6;
    y -= cirqueDip;

    // Prominent bedrock riegel / convexity around z = -6 (triggers dramatic crevasses in Section 3!)
    const riegel = Math.exp(-Math.pow((z + 6) / 11, 2)) * 3.1;
    y += riegel;

    // Glacial overdeepening (erosie verdiept het dal!)
    // Deepens strongly along the main glacier tongue (-45 to +38), creating an overdeepened basin
    const glacierReach = smoothstep(-66, -38, z) * (1.0 - smoothstep(32, 60, z));
    const overdeepening = 4.6 * glacierReach * erosionT;
    y -= overdeepening;

    // Subtle longitudinal river incision in V-dal
    y -= (1.0 - erosionT) * 0.65 * smoothstep(-40, 20, z);

    return y;
  }

  // Authoritative 3D terrain elevation function shared across all simulation modules
  function getTerrainHeight(x, z, erosionT) {
    erosionT = erosionT === undefined ? 0 : erosionT;
    const N = GS.Noise;
    const cx = valleyCenterX(z);
    const dx = Math.abs(x - cx);
    const floorY = valleyFloorY(z, erosionT);

    // Valley width widens gradually toward the mouth, and opens wide into the Firnbekken bowl at the back
    const cirqueFactor = 1.0 - smoothstep(-62, -26, z);
    const mouthFactor = smoothstep(28, 80, z);

    // --- V-SHAPED RIVER VALLEY PROFILE (erosionT = 0) ---
    // Realistic Alpine V-dal (~25-30 deg slopes): narrow river bottom, straight converging flanks
    const vHalfWidth = 2.0 + cirqueFactor * 8.0 + mouthFactor * 3.8;
    const vNorm = Math.max(0, dx - vHalfWidth * 0.45);
    const vWall = Math.sqrt(vNorm * vNorm + 2.6) - Math.sqrt(2.6);
    const vProfile = vWall * (0.50 - cirqueFactor * 0.09 - mouthFactor * 0.11);

    // --- U-SHAPED GLACIAL TROUGH PROFILE (erosionT = 1) ---
    // Broad flat glacially scoured floor (~14-18 units wide), steep parabolic trough walls easing into an Alpine shoulder!
    const uHalfFloor = 13.5 + cirqueFactor * 6.5 + mouthFactor * 4.5;
    const uNorm = dx / uHalfFloor;
    let uProfile;
    if (uNorm < 1.0) {
      // Gently curved glacial trough floor
      uProfile = Math.pow(uNorm, 2.8) * 3.4;
    } else {
      // Steep glacially truncated trough walls that ease naturally into a realistic trough shoulder (trogschouder)
      const excess = uNorm - 1.0;
      uProfile = 3.4 + (14.2 * excess) / (1.0 + excess * 0.58) + Math.pow(excess, 1.15) * 3.2;
    }
    // Blend U-profile smoothly into outer mountain flanks with a soft cap (no artificial flat plateau kink)
    const outerBlend = smoothstep(26, 48, dx);
    const rawWall = lerp(lerp(vProfile, uProfile, erosionT), Math.max(vProfile, uProfile * 0.94), outerBlend * 0.42);
    const valleyWall = (rawWall * 22.5) / (rawWall + 22.5) + Math.min(rawWall, 14.0) * 0.28;

    // --- REALISTIC ALPINE PEAKS, ARÊTES, SPURS & CIRQUE HEADWALL ---
    // Natural amphitheater headwall behind the Firnbekken (z < -56) — proportioned cleanly to valley depth
    const backWallT = 1.0 - smoothstep(-84, -52, z);
    const backWall = Math.pow(backWallT, 1.55) * 16.5;

    // Sculpted Alpine ridges & rocky spurs flanking left and right sides
    const ridgeMask = smoothstep(11, 34, dx) + backWallT * 0.55;
    const ridgeNoise = N.ridged(x * 0.025 + 3.1, z * 0.025 - 1.7, 5);
    const spurNoise = N.ridged(x * 0.044 - 5.2, z * 0.036 + 2.8, 3);
    const macroNoise = N.fbm(x * 0.018 - 2.4, z * 0.018 + 5.2, 4);
    const microNoise = N.fbm(x * 0.075, z * 0.075, 3);

    // Higher Alpine massif toward the rear cirque, sloping naturally down toward the lower foreground valley
    const massifHeight = lerp(1.16, 0.58, clamp((z + 80) / 165, 0, 1));
    // Gentle outer-edge rolloff so ridges peak naturally mid-flank instead of hitting the map border as cut cliffs
    const flankCrown = 1.0 - smoothstep(54, 74, dx) * 0.24;
    const alpinePeaks =
      (ridgeNoise * 12.2 + spurNoise * 3.4 + macroNoise * 4.8) *
      clamp(ridgeMask, 0, 1.12) *
      massifHeight *
      flankCrown;

    // Small valley floor roughness (smoother when glacially scoured)
    const floorRoughness = microNoise * lerp(1.05, 0.42, erosionT * (1 - smoothstep(12, 24, dx)));

    // Subtle river channel cut in pre-glacial V-dal
    const riverCut = (1.0 - erosionT) * Math.exp(-Math.pow(dx / 2.2, 2)) * 1.15;

    let totalY = floorY + valleyWall + backWall + alpinePeaks + floorRoughness - riverCut;

    // --- HANGING VALLEY (HANGDAL) CARVE ON RIGHT MOUNTAIN FLANK (+X) ---
    if (x > cx + 12.0 && z > -42.0 && z < 24.0) {
      const hc = getHangdalCoord(x, z);
      if (hc.along > -0.08 && hc.along < 1.12) {
        const absPerp = Math.abs(hc.perp);
        const hangHalfW = lerp(5.4, 7.6, smoothstep(0.0, 0.8, hc.along));
        if (absPerp < hangHalfW * 2.35) {
          const hangFloor = getHangdalFloorY(hc.along, erosionT);
          const uH = absPerp / hangHalfW;
          // Tributary V-notch before glaciation -> broad U-shaped hanging trough after glaciation
          const vSide = Math.pow(uH, 1.15) * 6.8;
          const uSide = uH < 1.0
            ? Math.pow(uH, 2.5) * 2.1
            : 2.1 + Math.pow(uH - 1.0, 1.35) * 9.8;
          const hangTargetY = hangFloor + lerp(vSide, uSide, erosionT) + floorRoughness * 0.45;

          // Keep the steep main U-dal trough wall intact right up to the hanging lip!
          const lipWallMask = smoothstep(14.8, 19.6, x - cx);
          const lipAlongMask = smoothstep(-0.04, 0.14, hc.along);
          const headMask = 1.0 - smoothstep(0.84, 1.05, hc.along);
          const crossMask = 1.0 - smoothstep(hangHalfW * 0.9, hangHalfW * 2.25, absPerp);
          const carveMask = lipWallMask * lipAlongMask * headMask * crossMask * lerp(0.52, 1.0, erosionT);

          if (carveMask > 0.001 && hangTargetY < totalY) {
            totalY = lerp(totalY, hangTargetY, carveMask);
          }
        }
      }
    }

    return totalY;
  }

  // Approximate surface normal slope (0 = flat, 1 = vertical cliff)
  function getTerrainSlope(x, z, erosionT) {
    const eps = 1.1;
    const hL = getTerrainHeight(x - eps, z, erosionT);
    const hR = getTerrainHeight(x + eps, z, erosionT);
    const hD = getTerrainHeight(x, z - eps, erosionT);
    const hU = getTerrainHeight(x, z + eps, erosionT);
    const gx = (hR - hL) / (2 * eps);
    const gz = (hU - hD) / (2 * eps);
    const len = Math.sqrt(gx * gx + 1 + gz * gz);
    return 1.0 - 1.0 / len;
  }

  // Compute realistic Alpine vertex color based on elevation, slope, erosion state & snowline
  function computeVertexColor(x, y, z, slope, erosionT, snowlineY, glacierPresent, outColor, precomputedNoise) {
    const cx = valleyCenterX(z);
    const dx = Math.abs(x - cx);
    const n = precomputedNoise !== undefined ? precomputedNoise : GS.Noise.fbm(x * 0.06, z * 0.06, 3) * 0.5 + 0.5;

    // Authentic Aletschgletsjer (Aar Massif) geological color palette:
    // Silvery Central Aar Granite, warm weathered orthogneiss, dark biotite-gneiss/amphibolite crags & polished roches moutonnées
    const colSnow = { r: 0.94, g: 0.97, b: 1.00 };
    const colRockLight = { r: 0.62, g: 0.63, b: 0.65 }; // Licht zilvergrijs Aaregraniet
    const colRockWarm = { r: 0.51, g: 0.49, b: 0.46 };  // Warm verweerd graniet / orthogneis
    const colRockDark = { r: 0.25, g: 0.28, b: 0.32 };  // Donkere biotiet-gneis & amfibolietwanden
    const colScree = { r: 0.52, g: 0.51, b: 0.49 };     // Granietpuin / talus
    const colGrass = { r: 0.24, g: 0.39, b: 0.22 };
    const colAlpineMeadow = { r: 0.39, g: 0.45, b: 0.26 };
    const colGlacialBed = { r: 0.49, g: 0.51, b: 0.54 }; // Gladgepolijst Aaregraniet (roches moutonnées)

    // Steeply-dipping organic Aar Massif granite/gneiss variation (no artificial horizontal stripes)
    const gneissMix = smoothstep(0.25, 0.78, n);
    let baseRockR = lerp(colRockLight.r, colRockWarm.r, gneissMix * 0.62);
    let baseRockG = lerp(colRockLight.g, colRockWarm.g, gneissMix * 0.62);
    let baseRockB = lerp(colRockLight.b, colRockWarm.b, gneissMix * 0.62);

    const cliffMix = smoothstep(0.18, 0.56, slope) * 0.68 + (1.0 - n) * 0.24;
    let r = lerp(baseRockR, colRockDark.r, clamp(cliffMix, 0, 0.88));
    let g = lerp(baseRockG, colRockDark.g, clamp(cliffMix, 0, 0.88));
    let b = lerp(baseRockB, colRockDark.b, clamp(cliffMix, 0, 0.88));

    // Alpine vegetation in lower & mid valley slopes (realistic treeline on gentler slopes)
    const vegElevation = 1.0 - smoothstep(13, 27, y + (n - 0.5) * 4.5);
    const vegSlope = 1.0 - smoothstep(0.18, 0.44, slope);
    // Glacial scouring strips vegetation inside the U-trough (and inside the carved hanging valley!)
    let hangScour = 0;
    if (erosionT > 0.15 && x > cx + 14.0 && z > -38.0 && z < 20.0) {
      const hc = getHangdalCoord(x, z);
      if (hc.along > 0.0 && hc.along < 0.96) {
        const hw = lerp(5.4, 7.6, smoothstep(0.0, 0.8, hc.along));
        const absP = Math.abs(hc.perp);
        if (absP < hw * 1.15) {
          hangScour = erosionT * (1.0 - smoothstep(hw * 0.65, hw * 1.15, absP)) * smoothstep(0.0, 0.12, hc.along) * (1.0 - smoothstep(0.84, 0.96, hc.along));
        }
      }
    }
    const scouredZone = Math.max(
      erosionT * (1.0 - smoothstep(12, 22, dx)) * (1.0 - smoothstep(38, 68, z)),
      hangScour * 0.92
    );
    const vegAmount = clamp(vegElevation * vegSlope * (1.0 - scouredZone * 0.92), 0, 1);

    const meadowMix = smoothstep(8, 21, y);
    const gr = lerp(colGrass.r, colAlpineMeadow.r, meadowMix);
    const gg = lerp(colGrass.g, colAlpineMeadow.g, meadowMix);
    const gb = lerp(colGrass.b, colAlpineMeadow.b, meadowMix);
    r = lerp(r, gr, vegAmount * 0.86);
    g = lerp(g, gg, vegAmount * 0.86);
    b = lerp(b, gb, vegAmount * 0.86);

    // Exposed scoured glacial trough floor & scree
    if (scouredZone > 0.05) {
      const striation = Math.sin(dx * 2.4 + n * 3.0) * 0.035;
      const bedMix = scouredZone * (1.0 - smoothstep(0.32, 0.55, slope));
      r = lerp(r, colGlacialBed.r + striation, bedMix * 0.78);
      g = lerp(g, colGlacialBed.g + striation, bedMix * 0.78);
      b = lerp(b, colGlacialBed.b + striation, bedMix * 0.78);
    }

    // Talus / scree aprons along trough shoulders and ridge bases
    const screeZone = smoothstep(0.14, 0.30, slope) * (1.0 - smoothstep(0.34, 0.52, slope)) * (1.0 - smoothstep(24, 36, y));
    r = lerp(r, colScree.r, screeZone * 0.42);
    g = lerp(g, colScree.g, screeZone * 0.42);
    b = lerp(b, colScree.b, screeZone * 0.42);

    // High Alpine snow cover above dynamic snowline (calibrated to realistic lower mountain profile)
    const scaledSnowline = snowlineY * 0.76 + 2.5;
    const effectiveSnowline = scaledSnowline + (n - 0.5) * 5.2 + slope * 14.0;
    let snowMask = smoothstep(effectiveSnowline - 4.0, effectiveSnowline + 4.8, y);
    // Keep high peaks snow-dusted in gullies & ridges even on steeper faces
    if (y > scaledSnowline + 12) {
      snowMask = Math.max(snowMask, (1.0 - smoothstep(0.42, 0.68, slope)) * 0.82);
    }
    // Slight cirque snow dusting when glacier is present
    if (glacierPresent && z < -28) {
      snowMask = Math.max(snowMask, (1.0 - smoothstep(0.36, 0.60, slope)) * 0.75 * smoothstep(20, 30, y));
    }

    r = lerp(r, colSnow.r, snowMask);
    g = lerp(g, colSnow.g, snowMask);
    b = lerp(b, colSnow.b, snowMask);

    outColor.setRGB(r, g, b);
  }

  function createTerrainSystem(scene, textures) {
    const group = new THREE.Group();
    scene.add(group);

    // Shared clipping plane for Geological Cross-Section Mode (slices along X > 0 with organic valley curve wall)
    const crossClipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0.2);

    // Build main dynamic terrain geometry
    const geo = new THREE.PlaneGeometry(WORLD_W, WORLD_L, SEG_X, SEG_Z);
    geo.rotateX(-Math.PI / 2);

    const posAttr = geo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const terrainMat = new THREE.MeshStandardMaterial({
      map: textures.rockMap,
      bumpMap: textures.rockBump,
      bumpScale: 0.38,
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.03,
      side: THREE.DoubleSide
    });

    const terrainMesh = new THREE.Mesh(geo, terrainMat);
    terrainMesh.receiveShadow = true;
    terrainMesh.castShadow = true;
    group.add(terrainMesh);

    // --- DEDICATED VOOR (V-DAL) TWIN MESH FOR SECTION 4 REAL-TIME 3D SPLIT-SCREEN ---
    const vDalGeo = new THREE.PlaneGeometry(WORLD_W, WORLD_L, SEG_X, SEG_Z);
    vDalGeo.rotateX(-Math.PI / 2);
    const vDalColors = new Float32Array(vDalGeo.attributes.position.count * 3);
    vDalGeo.setAttribute('color', new THREE.BufferAttribute(vDalColors, 3));
    const vDalMat = terrainMat.clone();
    const vDalMesh = new THREE.Mesh(vDalGeo, vDalMat);
    vDalMesh.receiveShadow = true;
    vDalMesh.castShadow = true;
    vDalMesh.visible = false;
    group.add(vDalMesh);

    // --- GEOLOGICAL BLOCK SKIRT (4 outer museum-model walls showing Aar Massif crystalline granite & gneiss) ---
    const skirtMat = new THREE.MeshStandardMaterial({
      map: textures.strataMap,
      bumpMap: textures.strataBump || null,
      bumpScale: 0.26,
      roughness: 0.91,
      metalness: 0.04,
      side: THREE.DoubleSide
    });
    const skirtMeshes = [];
    const skirtGeos = [];
    const vDalSkirtGroup = new THREE.Group();
    vDalSkirtGroup.visible = false;
    group.add(vDalSkirtGroup);

    function createSkirtWall(segCount) {
      const g = new THREE.BufferGeometry();
      const verts = new Float32Array((segCount + 1) * 2 * 3);
      const uvs = new Float32Array((segCount + 1) * 2 * 2);
      const indices = [];
      for (let i = 0; i < segCount; i++) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
      g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      g.setIndex(indices);
      return g;
    }

    // 4 walls: 0=Front(+Z), 1=Back(-Z), 2=Left(-X), 3=Right(+X)
    const wallSegs = [SEG_X, SEG_X, SEG_Z, SEG_Z];
    const vDalSkirtGeos = [];
    for (let w = 0; w < 4; w++) {
      const sg = createSkirtWall(wallSegs[w]);
      skirtGeos.push(sg);
      const sm = new THREE.Mesh(sg, skirtMat);
      sm.receiveShadow = true;
      group.add(sm);
      skirtMeshes.push(sm);

      const vsg = createSkirtWall(wallSegs[w]);
      vDalSkirtGeos.push(vsg);
      const vsm = new THREE.Mesh(vsg, skirtMat);
      vDalSkirtGroup.add(vsm);
    }

    // Base plinth slab
    const plinthGeo = new THREE.PlaneGeometry(WORLD_W, WORLD_L);
    plinthGeo.rotateX(Math.PI / 2);
    const plinthMesh = new THREE.Mesh(
      plinthGeo,
      new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.95 })
    );
    plinthMesh.position.y = BASE_Y;
    group.add(plinthMesh);

    // --- LONGITUDINAL GEOLOGICAL CROSS-SECTION WALL (visible in Cross-Section Mode) ---
    const crossWallGeo = createSkirtWall(SEG_Z);
    const crossWallMat = new THREE.MeshStandardMaterial({
      map: textures.strataMap,
      bumpMap: textures.strataBump || null,
      bumpScale: 0.28,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.DoubleSide
    });
    const crossWallMesh = new THREE.Mesh(crossWallGeo, crossWallMat);
    crossWallMesh.visible = false;
    group.add(crossWallMesh);

    // --- PRE-GLACIAL MOUNTAIN RIVER (Section 1 & Section 4 VOOR split) ---
    function createPreGlacialRiver() {
      const rSegs = 140;
      const rGeo = new THREE.BufferGeometry();
      const verts = new Float32Array((rSegs + 1) * 2 * 3);
      const uvs = new Float32Array((rSegs + 1) * 2 * 2);
      const indices = [];

      for (let i = 0; i <= rSegs; i++) {
        const t = i / rSegs;
        const z = lerp(-44, WORLD_L / 2 - 0.5, t);
        const cx = valleyCenterX(z);
        const halfW = lerp(1.45, 3.6, Math.pow(t, 0.75));
        // Sample center & banks so the sparkling river sits cleanly above the discrete terrain triangles
        const yC = getTerrainHeight(cx, z, 0);
        const yL = getTerrainHeight(cx - halfW * 0.65, z, 0);
        const yR = getTerrainHeight(cx + halfW * 0.65, z, 0);
        const y = Math.max(yC + 1.05, Math.min(yL, yR) + 0.32);

        const vi = i * 6;
        verts[vi] = cx - halfW;
        verts[vi + 1] = y;
        verts[vi + 2] = z;

        verts[vi + 3] = cx + halfW;
        verts[vi + 4] = y;
        verts[vi + 5] = z;

        const ui = i * 4;
        uvs[ui] = 0;
        uvs[ui + 1] = t * 16;
        uvs[ui + 2] = 1;
        uvs[ui + 3] = t * 16;

        if (i < rSegs) {
          const a = i * 2;
          indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }

      rGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      rGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      rGeo.setIndex(indices);
      rGeo.computeVertexNormals();

      const waterTex = textures.waterMap.clone();
      waterTex.needsUpdate = true;
      waterTex.wrapS = THREE.RepeatWrapping;
      waterTex.wrapT = THREE.RepeatWrapping;

      const rMat = new THREE.MeshStandardMaterial({
        map: waterTex,
        color: 0x38bdf8,
        emissive: 0x0c4a6e,
        emissiveIntensity: 0.48,
        roughness: 0.14,
        metalness: 0.25,
        transparent: true,
        opacity: 0.94,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        side: THREE.DoubleSide
      });

      const mesh = new THREE.Mesh(rGeo, rMat);
      mesh.receiveShadow = true;
      return { mesh, waterTex };
    }

    const preRiver = createPreGlacialRiver();
    group.add(preRiver.mesh);

    // Twin river for Section 4 split-screen VOOR side
    const vDalRiver = createPreGlacialRiver();
    vDalRiver.mesh.visible = false;
    group.add(vDalRiver.mesh);

    // --- HANGING VALLEY (HANGDAL) TRIBUTARY GLACIER & CLIFF WATERFALL ---
    const hangGroup = new THREE.Group();
    group.add(hangGroup);

    const HANG_U = 14;
    const HANG_V = 24;
    const hangIceGeo = new THREE.BufferGeometry();
    const hangIceVerts = new Float32Array((HANG_U + 1) * (HANG_V + 1) * 3);
    const hangIceUvs = new Float32Array((HANG_U + 1) * (HANG_V + 1) * 2);
    const hangIceIndices = [];
    for (let iv = 0; iv <= HANG_V; iv++) {
      for (let iu = 0; iu <= HANG_U; iu++) {
        const idx = iv * (HANG_U + 1) + iu;
        hangIceUvs[idx * 2] = iu / HANG_U;
        hangIceUvs[idx * 2 + 1] = iv / HANG_V;
      }
    }
    for (let iv = 0; iv < HANG_V; iv++) {
      for (let iu = 0; iu < HANG_U; iu++) {
        const a = iv * (HANG_U + 1) + iu;
        const b = a + 1;
        const c = a + (HANG_U + 1);
        const d = c + 1;
        hangIceIndices.push(a, c, b, b, c, d);
      }
    }
    hangIceGeo.setAttribute('position', new THREE.BufferAttribute(hangIceVerts, 3));
    hangIceGeo.setAttribute('uv', new THREE.BufferAttribute(hangIceUvs, 2));
    hangIceGeo.setIndex(hangIceIndices);

    const hangIceMat = new THREE.MeshStandardMaterial({
      map: textures.iceMap,
      bumpMap: textures.iceBump,
      bumpScale: 0.16,
      color: 0xdff2ff,
      roughness: 0.28,
      metalness: 0.04,
      side: THREE.DoubleSide
    });
    const hangGlacierMesh = new THREE.Mesh(hangIceGeo, hangIceMat);
    hangGlacierMesh.castShadow = true;
    hangGlacierMesh.receiveShadow = true;
    hangGlacierMesh.visible = false;
    hangGroup.add(hangGlacierMesh);

    // Hanging valley meltwater stream + waterfall plunging down the U-dal cliff step!
    const WF_SEGS = 42;
    const wfGeo = new THREE.BufferGeometry();
    const wfVerts = new Float32Array((WF_SEGS + 1) * 2 * 3);
    const wfUvs = new Float32Array((WF_SEGS + 1) * 2 * 2);
    const wfIndices = [];
    for (let i = 0; i < WF_SEGS; i++) {
      const a = i * 2;
      wfIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    wfGeo.setAttribute('position', new THREE.BufferAttribute(wfVerts, 3));
    wfGeo.setAttribute('uv', new THREE.BufferAttribute(wfUvs, 2));
    wfGeo.setIndex(wfIndices);

    const wfWaterTex = textures.waterMap.clone();
    wfWaterTex.needsUpdate = true;
    wfWaterTex.wrapS = THREE.RepeatWrapping;
    wfWaterTex.wrapT = THREE.RepeatWrapping;

    const wfMat = new THREE.MeshStandardMaterial({
      map: wfWaterTex,
      color: 0xbef2ff,
      emissive: 0x1e6091,
      emissiveIntensity: 0.42,
      roughness: 0.14,
      metalness: 0.15,
      transparent: true,
      opacity: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      side: THREE.DoubleSide
    });
    const hangWaterfallMesh = new THREE.Mesh(wfGeo, wfMat);
    hangWaterfallMesh.visible = false;
    hangGroup.add(hangWaterfallMesh);

    // Whitewater mist pool at the base of the hanging-valley waterfall
    const splashGeo = new THREE.CircleGeometry(2.2, 18);
    splashGeo.rotateX(-Math.PI / 2);
    const splashMat = new THREE.MeshBasicMaterial({
      color: 0xe6f7ff,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });
    const hangSplashMesh = new THREE.Mesh(splashGeo, splashMat);
    hangSplashMesh.visible = false;
    hangGroup.add(hangSplashMesh);

    let hangVisualState = { glacierT: 0, waterfallAmt: 0, erosionT: -1 };

    function rebuildHangdalFeatures(erosionT, glacierT, waterfallAmt) {
      const showIce = glacierT > 0.14 && erosionT > 0.25;
      hangGlacierMesh.visible = showIce;
      if (showIce) {
        const pos = hangIceGeo.attributes.position;
        // Full tributary glacier reaches close to the lip (along ~0.16); retreats cleanly inside the upper cirque
        const frontAlong = lerp(0.56, 0.16, clamp(glacierT, 0, 1));
        const headAlong = 0.80;
        for (let iv = 0; iv <= HANG_V; iv++) {
          const vt = iv / HANG_V;
          const along = lerp(headAlong, frontAlong, vt);
          const halfW = lerp(3.9, 5.2, smoothstep(0.0, 0.8, along)) * lerp(0.45, 1.0, Math.sin(clamp(vt, 0.02, 0.98) * Math.PI));
          const longSlope = Math.pow(clamp(1.0 - vt, 0, 1), 0.45) * smoothstep(0.0, 0.22, vt);
          for (let iu = 0; iu <= HANG_U; iu++) {
            const uNorm = (iu / HANG_U) * 2.0 - 1.0;
            const perp = uNorm * halfW;
            const pt = getHangdalPoint(along, perp);
            const terrY = sampleCachedHeight(pt.x, pt.z, erosionT);
            const crossArch = Math.pow(Math.max(0, 1.0 - uNorm * uNorm), 0.72);
            const thick = 2.6 * clamp(glacierT, 0.2, 1.0) * crossArch * longSlope;
            const y = Math.abs(uNorm) > 0.92 || iv === 0 || iv === HANG_V ? terrY - 0.4 : terrY + thick;
            const idx = iv * (HANG_U + 1) + iu;
            pos.setXYZ(idx, pt.x, y, pt.z);
          }
        }
        pos.needsUpdate = true;
        hangIceGeo.computeVertexNormals();
      }

      const showWf = waterfallAmt > 0.05 && erosionT > 0.35;
      hangWaterfallMesh.visible = showWf;
      hangSplashMesh.visible = showWf;
      if (showWf) {
        wfMat.opacity = clamp(0.42 + waterfallAmt * 0.52, 0.35, 0.94);
        splashMat.opacity = clamp(0.22 + waterfallAmt * 0.42, 0.14, 0.65);
        const startAlong = showIce ? lerp(0.54, 0.15, clamp(glacierT, 0, 1)) : 0.66;
        const endAlong = -0.11; // Plunges down the steep U-dal trough wall into the main valley edge
        const pos = wfGeo.attributes.position;
        const uv = wfGeo.attributes.uv;
        let lastPt = null;
        let lastY = 0;
        for (let i = 0; i <= WF_SEGS; i++) {
          const t = i / WF_SEGS;
          const along = lerp(startAlong, endAlong, t);
          const meander = along > 0.05 ? Math.sin(along * 12.0) * 0.65 : 0;
          const pt = getHangdalPoint(along, meander);
          const terrY = sampleCachedHeight(pt.x, pt.z, erosionT);
          // Sleek alpine mountain stream fanning naturally into a whitewater waterfall down the cliff
          const isCliff = along < 0.06;
          const halfW = isCliff
            ? lerp(0.55, 1.12, clamp((0.06 - along) / 0.17, 0, 1)) * lerp(0.7, 1.05, waterfallAmt)
            : lerp(0.42, 0.62, t) * lerp(0.7, 1.05, waterfallAmt);
          const yLift = isCliff ? 0.55 : 0.34;
          const y = terrY + yLift;
          pos.setXYZ(i * 2, pt.x - HANG_NX * halfW, y, pt.z - HANG_NZ * halfW);
          pos.setXYZ(i * 2 + 1, pt.x + HANG_NX * halfW, y, pt.z + HANG_NZ * halfW);
          uv.setXY(i * 2, 0, t * 9.5);
          uv.setXY(i * 2 + 1, 1, t * 9.5);
          lastPt = pt;
          lastY = terrY;
        }
        pos.needsUpdate = true;
        uv.needsUpdate = true;
        wfGeo.computeVertexNormals();
        if (lastPt) {
          hangSplashMesh.position.set(lastPt.x, lastY + 0.42, lastPt.z);
          const spScale = lerp(0.6, 1.05, waterfallAmt);
          hangSplashMesh.scale.set(spScale, 1, spScale);
        }
      }
      hangVisualState.glacierT = glacierT;
      hangVisualState.waterfallAmt = waterfallAmt;
      hangVisualState.erosionT = erosionT;
    }

    // Precompute static per-vertex color noise once (never changes across erosion or snowline)
    const vertCount = posAttr.count;
    const cachedNoise = new Float32Array(vertCount);
    const cachedY = new Float32Array(vertCount);
    const cachedSlope = new Float32Array(vertCount);
    const strideX = SEG_X + 1;
    const stepX = WORLD_W / SEG_X;
    const stepZ = WORLD_L / SEG_Z;

    for (let i = 0; i < vertCount; i++) {
      cachedNoise[i] = GS.Noise.fbm(posAttr.getX(i) * 0.06, posAttr.getZ(i) * 0.06, 3) * 0.5 + 0.5;
    }

    // Helper to update a terrain geometry & its 4 skirt walls
    const tmpColor = new THREE.Color();
    function rebuildGeometry(targetGeo, targetSkirtGeos, erosionT, snowlineY, glacierPresent, updateCrossWall, cacheMainGrid) {
      const pos = targetGeo.attributes.position;
      const col = targetGeo.attributes.color;
      const count = pos.count;
      const heights = cacheMainGrid ? cachedY : new Float32Array(count);

      // Pass 1: compute heights once per vertex (eliminates 4x redundant getTerrainHeight calls in slope!)
      for (let i = 0; i < count; i++) {
        const y = getTerrainHeight(pos.getX(i), pos.getZ(i), erosionT);
        heights[i] = y;
        pos.setY(i, y);
      }

      // Pass 2: fast grid finite-difference slope + vertex colors using cachedNoise
      for (let iz = 0; iz <= SEG_Z; iz++) {
        const izPrev = iz > 0 ? iz - 1 : 0;
        const izNext = iz < SEG_Z ? iz + 1 : SEG_Z;
        const dzSpan = (izNext - izPrev) * stepZ;
        for (let ix = 0; ix <= SEG_X; ix++) {
          const ixPrev = ix > 0 ? ix - 1 : 0;
          const ixNext = ix < SEG_X ? ix + 1 : SEG_X;
          const dxSpan = (ixNext - ixPrev) * stepX;

          const idx = iz * strideX + ix;
          const gx = (heights[iz * strideX + ixNext] - heights[iz * strideX + ixPrev]) / dxSpan;
          const gz = (heights[izNext * strideX + ix] - heights[izPrev * strideX + ix]) / dzSpan;
          const slope = 1.0 - 1.0 / Math.sqrt(gx * gx + 1.0 + gz * gz);
          if (cacheMainGrid) cachedSlope[idx] = slope;

          computeVertexColor(
            pos.getX(idx),
            heights[idx],
            pos.getZ(idx),
            slope,
            erosionT,
            snowlineY,
            glacierPresent,
            tmpColor,
            cachedNoise[idx]
          );
          col.setXYZ(idx, tmpColor.r, tmpColor.g, tmpColor.b);
        }
      }

      if (cacheMainGrid) {
        activeHeightGrid = cachedY;
        activeHeightErosion = erosionT;
      }

      pos.needsUpdate = true;
      col.needsUpdate = true;
      targetGeo.computeVertexNormals();

      // Update 4 outer geological skirt walls using already-computed edge heights!
      const halfW = WORLD_W / 2;
      const halfL = WORLD_L / 2;

      // Wall 0: Front (+Z, iz = SEG_Z)
      updateWall(targetSkirtGeos[0], SEG_X, (i) => {
        const idx = SEG_Z * strideX + i;
        return { x: pos.getX(idx), z: halfL, y: heights[idx], u: (i / SEG_X) * 1.4 };
      });
      // Wall 1: Back (-Z, iz = 0)
      updateWall(targetSkirtGeos[1], SEG_X, (i) => {
        const ix = SEG_X - i;
        return { x: pos.getX(ix), z: -halfL, y: heights[ix], u: (i / SEG_X) * 1.4 };
      });
      // Wall 2: Left (-X, ix = 0)
      updateWall(targetSkirtGeos[2], SEG_Z, (i) => {
        const idx = i * strideX;
        return { x: -halfW, z: pos.getZ(idx), y: heights[idx], u: (i / SEG_Z) * 1.7 };
      });
      // Wall 3: Right (+X, ix = SEG_X)
      updateWall(targetSkirtGeos[3], SEG_Z, (i) => {
        const iz = SEG_Z - i;
        const idx = iz * strideX + SEG_X;
        return { x: halfW, z: pos.getZ(idx), y: heights[idx], u: (i / SEG_Z) * 1.7 };
      });

      if (updateCrossWall) {
        // Longitudinal geological cross-section cut-face along X = 0.2 (aligned with clipping plane)
        updateWall(crossWallGeo, SEG_Z, (i) => {
          const t = i / SEG_Z;
          const z = lerp(-halfL, halfL, t);
          return { x: 0.2, z, y: sampleCachedHeight(0.2, z, erosionT), u: t * 1.8 };
        });
      }
    }

    // Ultra-fast color-only snowline pass when erosionT hasn't changed (Seasons & Retreat timelines!)
    function updateColorsOnly(erosionT, snowlineY, glacierPresent) {
      const pos = geo.attributes.position;
      const col = geo.attributes.color;
      for (let i = 0; i < vertCount; i++) {
        computeVertexColor(
          pos.getX(i),
          cachedY[i],
          pos.getZ(i),
          cachedSlope[i],
          erosionT,
          snowlineY,
          glacierPresent,
          tmpColor,
          cachedNoise[i]
        );
        col.setXYZ(i, tmpColor.r, tmpColor.g, tmpColor.b);
      }
      col.needsUpdate = true;
    }

    function updateWall(wallGeo, segs, sampleFn) {
      const p = wallGeo.attributes.position;
      const uv = wallGeo.attributes.uv;
      for (let i = 0; i <= segs; i++) {
        const s = sampleFn(i);
        const topIdx = i * 2;
        const botIdx = topIdx + 1;
        p.setXYZ(topIdx, s.x, s.y, s.z);
        p.setXYZ(botIdx, s.x, BASE_Y, s.z);

        // Three.js CanvasTexture has flipY=true: v=1.0 is canvas top (shallow weathered rock), v=0.0 is canvas bottom (deep basement)
        const vTop = clamp((s.y - BASE_Y) / 72, 0.08, 1.0);
        uv.setXY(topIdx, s.u, vTop);
        uv.setXY(botIdx, s.u, 0.0);
      }
      p.needsUpdate = true;
      uv.needsUpdate = true;
      wallGeo.computeVertexNormals();
    }

    // Pre-build static V-dal twin once for instant zero-cost split-screen rendering!
    rebuildGeometry(vDalGeo, vDalSkirtGeos, 0.0, 42.0, false, false, false);

    // Current state cache to avoid unnecessary per-frame vertex rebuilds
    let currentErosion = -1;
    let currentSnowline = -1;
    let currentGlacierPresent = null;
    let crossSectionActive = false;

    function updateTerrain(erosionT, snowlineY, glacierPresent, force) {
      const erosionChanged = Math.abs(erosionT - currentErosion) >= 0.008;
      const snowChanged = Math.abs(snowlineY - currentSnowline) >= 0.25;
      const glacChanged = glacierPresent !== currentGlacierPresent;

      if (!force && !erosionChanged && !snowChanged && !glacChanged) {
        return;
      }

      const needFullGeom = erosionChanged || currentErosion < 0;
      currentErosion = erosionT;
      currentSnowline = snowlineY;
      currentGlacierPresent = glacierPresent;

      if (needFullGeom) {
        rebuildGeometry(geo, skirtGeos, erosionT, snowlineY, glacierPresent, true, true);
        if (hangVisualState.erosionT >= 0) {
          rebuildHangdalFeatures(erosionT, hangVisualState.glacierT, hangVisualState.waterfallAmt);
        }
      } else {
        updateColorsOnly(erosionT, snowlineY, glacierPresent);
      }
    }

    function setHangdalVisuals(glacierT, waterfallAmt) {
      const gT = clamp(glacierT || 0, 0, 1);
      const wA = clamp(waterfallAmt || 0, 0, 1);
      if (
        Math.abs(gT - hangVisualState.glacierT) > 0.015 ||
        Math.abs(wA - hangVisualState.waterfallAmt) > 0.02 ||
        Math.abs(currentErosion - hangVisualState.erosionT) > 0.01
      ) {
        rebuildHangdalFeatures(Math.max(0, currentErosion), gT, wA);
      }
    }

    function setCrossSection(enabled) {
      crossSectionActive = enabled;
      const planes = enabled ? [crossClipPlane] : [];
      terrainMat.clippingPlanes = planes;
      skirtMat.clippingPlanes = planes;
      hangIceMat.clippingPlanes = planes;
      wfMat.clippingPlanes = planes;
      crossWallMesh.visible = enabled;
    }

    function setPreGlacialRiverVisible(visible) {
      preRiver.mesh.visible = visible;
    }

    function setSplitModePass(isBeforePass) {
      // Called by renderer during Section 4 dual-pass scissor split-screen
      terrainMesh.visible = !isBeforePass;
      for (let i = 0; i < skirtMeshes.length; i++) skirtMeshes[i].visible = !isBeforePass;
      hangGroup.visible = !isBeforePass;
      crossWallMesh.visible = !isBeforePass && crossSectionActive;
      vDalMesh.visible = isBeforePass;
      vDalSkirtGroup.visible = isBeforePass;
      vDalRiver.mesh.visible = isBeforePass;
    }

    function animate(dt) {
      if (preRiver.mesh.visible) {
        preRiver.waterTex.offset.y -= dt * 1.15;
      }
      if (vDalRiver.mesh.visible) {
        vDalRiver.waterTex.offset.y -= dt * 1.15;
      }
      if (hangWaterfallMesh.visible) {
        wfWaterTex.offset.y -= dt * 2.1;
      }
    }

    // Initial build
    updateTerrain(0, 42, false, true);

    return {
      group,
      crossClipPlane,
      updateTerrain,
      setHangdalVisuals,
      setCrossSection,
      setPreGlacialRiverVisible,
      setSplitModePass,
      animate,
      getCurrentErosion: () => currentErosion
    };
  }

  GS.Terrain = {
    WORLD_W,
    WORLD_L,
    valleyCenterX,
    valleyFloorY,
    getHangdalCoord,
    getHangdalPoint,
    getHangdalFloorY,
    getTerrainHeight,
    sampleCachedHeight,
    getTerrainSlope,
    createTerrainSystem
  };
})(window.GlacierSim);
