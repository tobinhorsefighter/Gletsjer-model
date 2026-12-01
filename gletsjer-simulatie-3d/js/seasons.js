/* Seasonal Glacier Dynamics (Section 7): Winter Accumulation vs Summer Ablation, Dynamic Snowline & Discharge */
window.GlacierSim = window.GlacierSim || {};

(function (GS) {
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  const MONTH_NAMES = [
    'Januari',
    'Februari',
    'Maart',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Augustus',
    'September',
    'Oktober',
    'November',
    'December'
  ];

  // Reusable scratch colors to avoid per-frame allocations
  const _colWinterTop = new THREE.Color(0x284361);
  const _colSummerTop = new THREE.Color(0x14539a);
  const _colAutumnTop = new THREE.Color(0x2c4e74);
  const _colWinterHor = new THREE.Color(0xb6c9dc);
  const _colSummerHor = new THREE.Color(0xcde5fa);
  const _colAutumnHor = new THREE.Color(0xe6d4bc);
  const _colWinterSun = new THREE.Color(0xdcebff);
  const _colSummerSun = new THREE.Color(0xfff5dc);
  const _colAutumnSun = new THREE.Color(0xffd7a3);
  const _scratchTop = new THREE.Color();
  const _scratchHor = new THREE.Color();
  const _scratchSun = new THREE.Color();

  // Evaluate realistic Alpine seasonal state for monthFloat in [0, 12)
  // 0.5 = mid-Jan (coldest winter), 3.5 = mid-Apr (spring), 6.5 = mid-Jul (warmest summer), 9.5 = mid-Oct (autumn)
  function evaluateSeasonState(monthFloat) {
    const m = ((monthFloat % 12) + 12) % 12;
    const monthIdx = Math.floor(m) % 12;
    const monthName = MONTH_NAMES[monthIdx];

    // Smooth annual temperature cycle (0 = diepe winter, 1 = hoogzomer)
    const warmth = 0.5 - 0.5 * Math.cos(((m - 0.5) / 12) * Math.PI * 2);

    // Autumn warmth factor for golden foliage/light tint around Sep-Nov
    const autumnFactor = Math.exp(-Math.pow((m - 9.2) / 1.5, 2));

    let seasonId = 'winter';
    let seasonName = 'Winter';
    let phaseLabel = 'Sneeuwval voedt het firnbekken en bedekt het dal (ijsmassa neemt toe)';

    if (m >= 2 && m < 5) {
      seasonId = 'spring';
      seasonName = 'Lente';
      phaseLabel = 'Overgang: sneeuwgrens stijgt en de eerste dooi komt op gang';
    } else if (m >= 5 && m < 8) {
      seasonId = 'summer';
      seasonName = 'Zomer';
      phaseLabel = 'Sterk smelten, hoog debiet en sneller bodemglijden (ijsmassa neemt af)';
    } else if (m >= 8 && m < 11) {
      seasonId = 'autumn';
      seasonName = 'Herfst';
      phaseLabel = 'Afkoeling: smelten neemt af, eerste verse sneeuw op de toppen';
    }

    // Physical Alpine glacier metrics
    const tempC = lerp(-9.5, 7.5, warmth); // Temperatuur op ~2.500 m hoogte
    const snowlineY = lerp(8.5, 44.5, Math.pow(warmth, 1.05));
    const snowlineMeters = Math.round(lerp(1350, 3050, warmth) / 50) * 50;
    const snowCover = clamp(1.0 - Math.pow(warmth, 1.25), 0, 1);

    // Seasonal glacier tongue movement: visibly advances & thickens in winter, retreats & thins in summer!
    // Slight phase offset (~0.35 month) gives natural hysteresis: longest at end of winter, shortest in late summer
    const retreatPhase = 0.5 - 0.5 * Math.cos(((m - 0.85) / 12) * Math.PI * 2);
    const lengthT = lerp(0.985, 0.77, Math.pow(retreatPhase, 1.05));
    const snoutZ = lerp(-48.0, 34.5, lengthT);
    const lengthKm = lerp(6.8, 8.6, clamp((lengthT - 0.77) / (0.985 - 0.77), 0, 1));
    const formationT = lerp(0.74, 1.06, clamp(1.0 - retreatPhase, 0, 1));

    // Seasonal snowline Z along glacier: reaches snout in winter, retreats up to Firnbekken (-36) in summer
    const snowlineZ = lerp(snoutZ - 2.0, -36.0, Math.pow(warmth, 1.12));

    // Meltwater discharge lags slightly behind peak insolation (peaks late July / early Aug)
    const meltWarmth = 0.5 - 0.5 * Math.cos(((m - 0.9) / 12) * Math.PI * 2);
    const meltFlow = clamp(Math.pow(meltWarmth, 1.7), 0.06, 1.0);
    const dischargeM3s = Math.round(lerp(3, 48, meltFlow));

    // Basal sliding accelerates in summer when meltwater lubricates the glacier bed
    const iceSpeedMYr = Math.round(lerp(64, 108, meltFlow));
    const flowSpeedMult = lerp(0.65, 1.45, meltFlow);

    // Monthly mass balance indicator (+ neemt toe in winter, - neemt af in zomer)
    const balanceVal = lerp(3.4, -4.2, warmth);
    const balanceLabel =
      balanceVal > 0.6 ? 'Neemt toe' : balanceVal < -0.6 ? 'Neemt af' : 'Evenwicht';

    // Crevasse visibility: snow bridges partially mask crevasses in deep winter
    const crevasseAmt = lerp(0.28, 0.88, warmth);

    // Snowfall intensity: heavy in winter, light flurries in spring/autumn, none in summer
    const winterCold = smoothstep(0.55, 0.08, warmth);
    const snowfallOpacity = winterCold > 0.05 ? lerp(0.15, 0.92, winterCold) : 0.0;

    // Seasonal sky & sun angle (zero per-frame Color allocations)
    _scratchTop.copy(_colWinterTop).lerp(_colSummerTop, warmth).lerp(_colAutumnTop, autumnFactor * 0.45);
    _scratchHor.copy(_colWinterHor).lerp(_colSummerHor, warmth).lerp(_colAutumnHor, autumnFactor * 0.6);
    _scratchSun.copy(_colWinterSun).lerp(_colSummerSun, warmth).lerp(_colAutumnSun, autumnFactor * 0.55);

    const sunPos = [
      lerp(56, 86, warmth),
      lerp(62, 128, warmth) - autumnFactor * 18,
      lerp(96, 56, warmth)
    ];

    return {
      monthFloat: m,
      monthIdx,
      monthName,
      seasonId,
      seasonName,
      phaseLabel,
      warmth,
      tempC,
      snowlineY,
      snowlineMeters,
      snowlineZ,
      snowCover,
      lengthT,
      snoutZ,
      lengthKm,
      meltFlow,
      dischargeM3s,
      iceSpeedMYr,
      flowSpeedMult,
      balanceVal,
      balanceLabel,
      crevasseAmt,
      snowfallOpacity,
      formationT,
      skyTop: _scratchTop.getHex(),
      skyHor: _scratchHor.getHex(),
      fogCol: _scratchHor.getHex(),
      sunWarmth: _scratchSun.getHex(),
      sunPos
    };
  }

  // 3D Seasonal Snowline / Equilibrium Line Ribbon across the glacier surface
  function createSeasonSystem(scene, glacierSys) {
    const group = new THREE.Group();
    group.visible = false;
    scene.add(group);

    const PTS = 25;
    const geo = new THREE.BufferGeometry();
    const verts = new Float32Array(PTS * 2 * 3);
    const indices = [];
    for (let i = 0; i < PTS - 1; i++) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geo.setIndex(indices);

    const mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const snowlineRibbon = new THREE.Mesh(geo, mat);
    snowlineRibbon.frustumCulled = false;
    group.add(snowlineRibbon);

    // Side snowline boundary beacons on the glacier margins
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x0284c7,
      emissiveIntensity: 0.5,
      roughness: 0.3
    });
    const beacons = [-0.94, 0.94].map((u) => {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), beaconMat);
      group.add(m);
      return { mesh: m, u };
    });

    function updateSeasonVisuals(seasonState) {
      if (!group.visible || !seasonState) return;
      const T = GS.Terrain;
      const z = seasonState.snowlineZ;
      const cx = T.valleyCenterX(z);
      const centerSample = glacierSys.sampleProfile(cx, z);
      const hw = centerSample.halfWidth;

      // Show snowline ribbon clearly whenever snowline sits on the visible glacier body
      const showRibbon = z > -50 && z < seasonState.snoutZ - 2.5 && seasonState.warmth > 0.12;
      snowlineRibbon.visible = showRibbon;
      beacons.forEach((b) => { b.mesh.visible = showRibbon; });
      if (!showRibbon) return;

      const pos = geo.attributes.position;
      const halfW = 0.28;
      for (let i = 0; i < PTS; i++) {
        const u = lerp(-0.92, 0.92, i / (PTS - 1));
        const x = cx + u * hw;
        const s = glacierSys.sampleProfile(x, z);
        const y = s.topY + 0.42;
        pos.setXYZ(i * 2, x, y, z - halfW);
        pos.setXYZ(i * 2 + 1, x, y, z + halfW);
      }
      pos.needsUpdate = true;

      for (let i = 0; i < beacons.length; i++) {
        const b = beacons[i];
        const bx = cx + b.u * hw;
        const bs = glacierSys.sampleProfile(bx, z);
        b.mesh.position.set(bx, bs.topY + 1.35, z);
      }
    }

    return {
      group,
      setVisible(v) { group.visible = v; },
      updateSeasonVisuals
    };
  }

  GS.Seasons = {
    MONTH_NAMES,
    evaluateSeasonState,
    createSeasonSystem
  };
})(window.GlacierSim);
