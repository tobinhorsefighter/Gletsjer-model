/* Main Application Orchestrator: Scene, Lighting, Sky, Snowfall, Dual-Pass Split-Screen, UI & Animation Loop */
window.GlacierSim = window.GlacierSim || {};

(function (GS) {
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function initApp() {
    if (typeof THREE === 'undefined') {
      const loader = document.getElementById('loading-screen');
      if (loader) {
        loader.innerHTML =
          '<div class="loader-card"><h2>Three.js kon niet worden geladen</h2><p>Controleer de internetverbinding zodat Three.js van de CDN geladen kan worden, en herlaad de pagina.</p></div>';
      }
      return;
    }

    const canvas = document.getElementById('gl-canvas');
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.localClippingEnabled = true;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xbad5ec, 0.0023);

    const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.4, 900);

    // --- ALPINE SKY DOME SHADER ---
    const skyGeo = new THREE.SphereGeometry(420, 32, 24);
    const skyUniforms = {
      topColor: { value: new THREE.Color(0x164b8a) },
      horizonColor: { value: new THREE.Color(0xc5dff5) },
      bottomColor: { value: new THREE.Color(0x7c97b0) },
      sunDir: { value: new THREE.Vector3(0.55, 0.62, 0.45).normalize() }
    };
    const skyMat = new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 bottomColor;
        uniform vec3 sunDir;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = dir.y;
          vec3 col = h >= 0.0
            ? mix(horizonColor, topColor, pow(h, 0.58))
            : mix(horizonColor, bottomColor, pow(-h, 0.6));
          float sunAmt = max(dot(dir, sunDir), 0.0);
          col += vec3(1.0, 0.94, 0.80) * pow(sunAmt, 42.0) * 0.55;
          col += vec3(1.0, 0.98, 0.92) * smoothstep(0.996, 0.9994, sunAmt) * 0.9;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);

    // --- REALISTIC ALPINE DYNAMIC LIGHTING & SHADOWS ---
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3b4958, 0.72);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff7e6, 1.38);
    sunLight.position.set(82, 108, 72);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 20;
    sunLight.shadow.camera.far = 310;
    const d = 105;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.00055;
    scene.add(sunLight);

    // Cool glacial sky-fill bounce light from opposite Alpine valley flank
    const fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.34);
    fillLight.position.set(-75, 42, -55);
    scene.add(fillLight);

    // --- GENERATE PROCEDURAL TEXTURES & ALL 3D GEOLOGICAL SYSTEMS ---
    const textures = GS.Textures.init();
    const terrainSys = GS.Terrain.createTerrainSystem(scene, textures);
    const glacierSys = GS.Glacier.createGlacierSystem(scene, textures, terrainSys);
    const erosionSys = GS.Erosion.createErosionSystem(scene, textures, glacierSys);
    const moraineSys = GS.Moraines.createMoraineSystem(scene, textures, terrainSys);
    const meltwaterSys = GS.Meltwater.createMeltwaterSystem(scene, textures);
    const retreatSys = GS.Retreat.createRetreatSystem(scene, textures);

    // --- 3D SNOWFALL PARTICLE SYSTEM (Section 2 Heavy Snowfall + Alpine Flurries) ---
    const snowCount = 2200;
    const snowGeo = new THREE.BufferGeometry();
    const snowPositions = new Float32Array(snowCount * 3);
    const snowSpeeds = new Float32Array(snowCount);
    const N = GS.createNoise(55109);

    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (N.rand() - 0.5) * 145;
      snowPositions[i * 3 + 1] = 10 + N.rand() * 88;
      snowPositions[i * 3 + 2] = (N.rand() - 0.5) * 165;
      snowSpeeds[i] = 5.5 + N.rand() * 7.5;
    }
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    const snowMat = new THREE.PointsMaterial({
      map: textures.snowParticleMap,
      size: 1.45,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const snowPoints = new THREE.Points(snowGeo, snowMat);
    snowPoints.visible = false;
    scene.add(snowPoints);

    // --- SHARED APPLICATION STATE ---
    const appState = {
      currentSectionIndex: 0,
      isPlaying: true,
      crossSectionActive: false,

      // Section 2: Glacier Formation (0..1 -> 0..10.000 jaar)
      formationProgress: 0.22,
      formationAutoPlay: true,
      firnCutaway: true,

      // Section 3: Glacier Movement
      showFlowArrows: true,

      // Section 4: Glacial Erosion & Split-Screen
      erosionProgress: 1.0,
      splitScreenActive: true,
      splitRatio: 0.5, // 0.05..0.95
      erosionXrayIce: false,

      // Section 5: Moraines
      moraineXrayIce: false,

      // Section 6: Meltwater Cutaway
      meltwaterCutaway: true,

      // Section 7: Climate Retreat Timeline (1850..2100)
      retreatYear: 1850,
      retreatScenario: 'high', // 'moderate' | 'high'
      retreatAutoPlay: true,
      retreatClimate: GS.Retreat.evaluateClimateState(1850, 'high')
    };
    GS.AppState = appState;

    const sections = GS.Sections.buildSections();

    // Camera Controller
    const camCtrl = GS.Camera.createCameraController(camera, canvas, () => terrainSys.getCurrentErosion());

    // Hotspot Manager
    const hotspotMgr = GS.Hotspots.createHotspotManager(camera);

    // --- UI ELEMENTS ---
    const navEl = document.getElementById('section-nav');
    const secBadge = document.getElementById('section-badge');
    const secTitle = document.getElementById('section-title');
    const secDesc = document.getElementById('section-desc');
    const secMetrics = document.getElementById('section-metrics');
    const secControls = document.getElementById('section-controls');
    const secLegend = document.getElementById('section-legend');
    const btnPrev = document.getElementById('btn-prev-section');
    const btnNext = document.getElementById('btn-next-section');
    const btnPlayPause = document.getElementById('btn-play-pause');
    const iconPause = document.getElementById('icon-pause');
    const iconPlay = document.getElementById('icon-play');
    const lblPlayPause = document.getElementById('lbl-play-pause');
    const btnCrossSection = document.getElementById('btn-cross-section');
    const btnToggleHotspots = document.getElementById('btn-toggle-hotspots');
    const infoPanel = document.getElementById('info-panel');
    const btnCollapsePanel = document.getElementById('btn-collapse-panel');
    const btnReopenPanel = document.getElementById('btn-reopen-panel');

    const splitOverlay = document.getElementById('split-screen-overlay');
    const splitDivider = document.getElementById('split-divider');

    // Build Top Section Navigation Pills
    sections.forEach((sec, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sec-pill';
      btn.dataset.secIdx = String(idx);
      btn.innerHTML = `<span class="sec-num">${sec.num}</span><span>${sec.shortTitle}</span>`;
      btn.addEventListener('click', () => goToSection(idx));
      navEl.appendChild(btn);
    });

    // --- DYNAMIC SECTION METRICS & CONTROLS RENDERING ---
    function updateMetricsDOM() {
      const sec = sections[appState.currentSectionIndex];
      let cards = [];
      if (sec.id === 'pre-glacial') {
        cards = [
          { label: 'Dalvorm', value: 'Smal V-dal', cls: 'warm' },
          { label: 'Hoofdproces', value: 'Riviererosie', cls: 'accent' },
          { label: 'IJsdikte', value: '0 m', cls: '' },
          { label: 'Gem. temp.', value: '+4,5 °C', cls: 'success' }
        ];
      } else if (sec.id === 'formation') {
        const years = Math.round(appState.formationProgress * 10000);
        const stage =
          appState.formationProgress < 0.30
            ? 'Sneeuwophoping'
            : appState.formationProgress < 0.65
            ? 'Vorming van Firn'
            : 'Gletsjerijs (drukijs)';
        const density = lerp(0.12, 0.90, appState.formationProgress).toFixed(2);
        const thick = Math.round(lerp(6, 165, appState.formationProgress));
        cards = [
          { label: 'Tijdsduur', value: `${years.toLocaleString('nl-NL')} jaar`, cls: 'accent' },
          { label: 'Fase', value: stage, cls: 'accent' },
          { label: 'Dichtheid bodem', value: `${density} g/cm³`, cls: '' },
          { label: 'IJs/sneeuwdikte', value: `${thick} m`, cls: '' }
        ];
      } else if (sec.id === 'movement') {
        cards = [
          { label: 'Snelheid midden', value: '85 m / jaar', cls: 'accent' },
          { label: 'Snelheid rand', value: '28 m / jaar', cls: '' },
          { label: 'Spleetdiepte', value: 'tot 42 m', cls: 'warm' },
          { label: 'Drijvende kracht', value: 'Zwaartekracht', cls: '' }
        ];
      } else if (sec.id === 'erosion') {
        const pct = Math.round(appState.erosionProgress * 100);
        const depth = Math.round(appState.erosionProgress * 115);
        cards = [
          { label: 'Dal-transformatie', value: `${pct}% U-dal`, cls: 'accent' },
          { label: 'Verdieping dal', value: `-${depth} m`, cls: 'warm' },
          { label: 'Mechanismen', value: 'Abrasie & Plucking', cls: '' },
          { label: 'Vergelijking', value: appState.splitScreenActive ? 'VOOR / NA actief' : 'Volledig beeld', cls: 'success' }
        ];
      } else if (sec.id === 'moraines') {
        cards = [
          { label: 'Zijmorenen', value: '2 puinwallen', cls: 'warm' },
          { label: 'Grondmorene', value: 'Onder het ijs', cls: 'accent' },
          { label: 'Eindmorene', value: 'Boogwal (front)', cls: 'warm' },
          { label: 'Materiaal', value: 'Ongesorteerd puin', cls: '' }
        ];
      } else if (sec.id === 'meltwater') {
        cards = [
          { label: 'Subglaciaal', value: 'Gletsjertunnel', cls: 'accent' },
          { label: 'Uitstroom', value: 'Gletsjerpoort', cls: 'accent' },
          { label: 'Rivierpatroon', value: 'Vlechtend', cls: 'success' },
          { label: 'Debiet zomer', value: '42 m³/s', cls: '' }
        ];
      } else if (sec.id === 'retreat') {
        const c = appState.retreatClimate;
        const tempCls = c.tempC > 2.2 ? 'danger' : c.tempC > 1.0 ? 'warm' : 'accent';
        const volCls = c.volumePct < 30 ? 'danger' : c.volumePct < 65 ? 'warm' : 'accent';
        cards = [
          { label: 'Jaartal', value: `${c.year}`, cls: 'accent' },
          { label: 'Opwarming Alpen', value: `+${c.tempC.toFixed(1).replace('.', ',')} °C`, cls: tempCls },
          { label: 'Gletsjerlengte', value: `${c.lengthKm.toFixed(1).replace('.', ',')} km`, cls: volCls },
          { label: 'Resterend ijs', value: `${c.volumePct}%`, cls: volCls }
        ];
      }

      secMetrics.innerHTML = cards
        .map(
          (c) => `
        <div class="metric-card">
          <div class="metric-label">${c.label}</div>
          <div class="metric-value ${c.cls}">${c.value}</div>
        </div>`
        )
        .join('');
    }

    function renderSectionControls() {
      const sec = sections[appState.currentSectionIndex];
      secControls.innerHTML = '';

      if (sec.id === 'formation') {
        secControls.innerHTML = `
          <div class="control-box">
            <div class="control-row">
              <span class="control-label">Sneeuwval &amp; samendrukking</span>
              <span id="val-formation" class="control-val">${Math.round(appState.formationProgress * 10000).toLocaleString('nl-NL')} jr</span>
            </div>
            <input id="slider-formation" class="sim-slider" type="range" min="0.05" max="1" step="0.005" value="${appState.formationProgress}" />
            <div class="slider-ticks"><span>0 jr (Sneeuw)</span><span>5.000 jr (Firn)</span><span>10.000 jr (IJs)</span></div>
            <label class="checkbox-row">
              <span>Doorsnede firnbekken (lagen tonen)</span>
              <input id="chk-firn-cut" type="checkbox" ${appState.firnCutaway ? 'checked' : ''} />
            </label>
          </div>
        `;
        const sl = document.getElementById('slider-formation');
        const chk = document.getElementById('chk-firn-cut');
        sl.addEventListener('input', () => {
          appState.formationAutoPlay = false;
          appState.formationProgress = parseFloat(sl.value);
          const vl = document.getElementById('val-formation');
          if (vl) vl.textContent = `${Math.round(appState.formationProgress * 10000).toLocaleString('nl-NL')} jr`;
          syncSceneToState(true);
        });
        chk.addEventListener('change', () => {
          appState.firnCutaway = chk.checked;
          syncSceneToState(true);
        });
      } else if (sec.id === 'movement') {
        secControls.innerHTML = `
          <div class="control-box">
            <label class="checkbox-row">
              <span>Stroompijlen &amp; vervormingspalen tonen</span>
              <input id="chk-arrows" type="checkbox" ${appState.showFlowArrows ? 'checked' : ''} />
            </label>
          </div>
        `;
        const chk = document.getElementById('chk-arrows');
        chk.addEventListener('change', () => {
          appState.showFlowArrows = chk.checked;
          syncSceneToState(true);
        });
      } else if (sec.id === 'erosion') {
        secControls.innerHTML = `
          <div class="control-box">
            <div class="control-row">
              <span class="control-label">Vergelijkingsmodus (VOOR / NA)</span>
            </div>
            <div class="toggle-btn-group">
              <button id="btn-split-on" class="seg-btn ${appState.splitScreenActive ? 'active' : ''}">Split-screen V vs U</button>
              <button id="btn-split-off" class="seg-btn ${!appState.splitScreenActive ? 'active' : ''}">Volledig 3D beeld</button>
            </div>
            <div class="control-row" style="margin-top:4px;">
              <span class="control-label">Erosie-voortgang (U-dal)</span>
              <span id="val-erosion" class="control-val">${Math.round(appState.erosionProgress * 100)}%</span>
            </div>
            <input id="slider-erosion" class="sim-slider" type="range" min="0" max="1" step="0.01" value="${appState.erosionProgress}" />
            <div class="slider-ticks"><span>V-dal (0%)</span><span>Overgang</span><span>Breed U-dal (100%)</span></div>
            <label class="checkbox-row">
              <span>Halfdoorzichtig ijs (abrasie &amp; plucking)</span>
              <input id="chk-erosion-xray" type="checkbox" ${appState.erosionXrayIce ? 'checked' : ''} />
            </label>
          </div>
        `;
        document.getElementById('btn-split-on').addEventListener('click', () => {
          appState.splitScreenActive = true;
          appState.erosionProgress = 1.0;
          renderSectionControls();
          syncSceneToState(true);
        });
        document.getElementById('btn-split-off').addEventListener('click', () => {
          appState.splitScreenActive = false;
          renderSectionControls();
          syncSceneToState(true);
        });
        const sl = document.getElementById('slider-erosion');
        sl.addEventListener('input', () => {
          appState.erosionProgress = parseFloat(sl.value);
          document.getElementById('val-erosion').textContent = `${Math.round(appState.erosionProgress * 100)}%`;
          syncSceneToState(true);
        });
        const chk = document.getElementById('chk-erosion-xray');
        chk.addEventListener('change', () => {
          appState.erosionXrayIce = chk.checked;
          syncSceneToState(true);
        });
      } else if (sec.id === 'moraines') {
        secControls.innerHTML = `
          <div class="control-box">
            <label class="checkbox-row">
              <span>Halfdoorzichtig ijs (grondmorene zien)</span>
              <input id="chk-moraine-xray" type="checkbox" ${appState.moraineXrayIce ? 'checked' : ''} />
            </label>
          </div>
        `;
        const chk = document.getElementById('chk-moraine-xray');
        chk.addEventListener('change', () => {
          appState.moraineXrayIce = chk.checked;
          syncSceneToState(true);
        });
      } else if (sec.id === 'meltwater') {
        secControls.innerHTML = `
          <div class="control-box">
            <label class="checkbox-row">
              <span>Opengewerkte gletsjertong (cutaway)</span>
              <input id="chk-melt-cut" type="checkbox" ${appState.meltwaterCutaway ? 'checked' : ''} />
            </label>
            <button id="btn-dive-tunnel" class="seg-btn active" style="margin-top:2px;">
              Vlieg in de gletsjerpoort &rarr;
            </button>
          </div>
        `;
        const chk = document.getElementById('chk-melt-cut');
        chk.addEventListener('change', () => {
          appState.meltwaterCutaway = chk.checked;
          syncSceneToState(true);
        });
        document.getElementById('btn-dive-tunnel').addEventListener('click', () => {
          const z = 48;
          const cx = GS.Terrain.valleyCenterX(z);
          const y = GS.Terrain.getTerrainHeight(cx, z, 1.0) + 3.4;
          const tCx = GS.Terrain.valleyCenterX(22);
          const tY = GS.Terrain.getTerrainHeight(tCx, 22, 1.0) + 2.4;
          camCtrl.flyTo([cx + 1.0, y, z], [tCx, tY, 22], 1.15);
        });
      } else if (sec.id === 'retreat') {
        const c = appState.retreatClimate;
        secControls.innerHTML = `
          <div class="control-box">
            <div class="control-row">
              <span class="control-label">Klimaatverandering-tijdlijn</span>
              <span id="val-year" class="control-val">${c.year}</span>
            </div>
            <input id="slider-year" class="sim-slider" type="range" min="1850" max="2100" step="1" value="${appState.retreatYear}" />
            <div class="slider-ticks"><span>1850</span><span>1950</span><span>2025</span><span>2100</span></div>
            <div id="retreat-phase-lbl" style="font-size:11.5px;color:#cbd5e1;text-align:center;padding:2px 0;">${c.phaseLabel}</div>
            <div class="control-row" style="margin-top:3px;">
              <span class="control-label">Klimaatscenario</span>
            </div>
            <div class="toggle-btn-group">
              <button id="btn-scen-mod" class="seg-btn ${appState.retreatScenario === 'moderate' ? 'active' : ''}">Parijs (+1,5 °C)</button>
              <button id="btn-scen-high" class="seg-btn ${appState.retreatScenario === 'high' ? 'active-warm' : ''}">Hoge uitstoot (+3,5 °C)</button>
            </div>
          </div>
        `;
        const sl = document.getElementById('slider-year');
        sl.addEventListener('input', () => {
          appState.retreatAutoPlay = false;
          appState.retreatYear = parseFloat(sl.value);
          syncSceneToState(true);
          const vl = document.getElementById('val-year');
          const pl = document.getElementById('retreat-phase-lbl');
          if (vl) vl.textContent = String(Math.round(appState.retreatYear));
          if (pl) pl.textContent = appState.retreatClimate.phaseLabel;
        });
        document.getElementById('btn-scen-mod').addEventListener('click', () => {
          appState.retreatScenario = 'moderate';
          renderSectionControls();
          syncSceneToState(true);
        });
        document.getElementById('btn-scen-high').addEventListener('click', () => {
          appState.retreatScenario = 'high';
          renderSectionControls();
          syncSceneToState(true);
        });
      }
    }

    function updateLegendDOM(sec) {
      if (!sec.legend || !sec.legend.length) {
        secLegend.classList.add('hidden');
        return;
      }
      secLegend.classList.remove('hidden');
      secLegend.innerHTML =
        `<div class="legend-title">Legenda</div>` +
        sec.legend
          .map(
            (item) => `
          <div class="legend-item">
            <span class="legend-swatch" style="background:${item.color};"></span>
            <span>${item.label}</span>
          </div>`
          )
          .join('');
    }

    // --- SYNCHRONIZE ALL 3D SUBSYSTEMS TO CURRENT SECTION & PARAMETERS ---
    function syncSceneToState(forceRebuild) {
      const sec = sections[appState.currentSectionIndex];

      // Default atmospheric colors (crisp cold alpine sky)
      let skyTop = 0x164b8a;
      let skyHor = 0xc5dff5;
      let fogCol = 0xbad5ec;
      let sunWarmth = 0xfff7e6;
      let snowVisible = false;
      let snowOpacity = 0.0;

      // Cross-section clipping
      terrainSys.setCrossSection(appState.crossSectionActive);
      moraineSys.setCrossSection(appState.crossSectionActive);

      // Split screen only active in Section 4 when toggled on
      const splitOn = sec.id === 'erosion' && appState.splitScreenActive;
      splitOverlay.classList.toggle('hidden', !splitOn);
      splitOverlay.setAttribute('aria-hidden', String(!splitOn));
      if (!splitOn) {
        terrainSys.setSplitModePass(false);
      }

      if (sec.id === 'pre-glacial') {
        terrainSys.updateTerrain(0.0, 44.0, false, forceRebuild);
        terrainSys.setPreGlacialRiverVisible(true);
        glacierSys.configure({
          visible: false,
          crossSectionActive: appState.crossSectionActive,
          firnCutawayActive: false,
          meltwaterCutawayActive: false
        });
        erosionSys.setVisible(false);
        moraineSys.setVisible(false);
        meltwaterSys.setVisible(false);
        retreatSys.setVisible(false);
      } else if (sec.id === 'formation') {
        const f = appState.formationProgress;
        const lenT = lerp(0.06, 0.72, Math.pow(f, 1.35));
        const eroT = f * 0.25;
        terrainSys.updateTerrain(eroT, lerp(36, 26, f), true, forceRebuild);
        terrainSys.setPreGlacialRiverVisible(false);
        glacierSys.configure({
          visible: true,
          erosionT: eroT,
          formationT: f,
          lengthT: lenT,
          crevasseAmt: 0.15,
          tunnelOpen: false,
          crossSectionActive: appState.crossSectionActive,
          firnCutawayActive: appState.firnCutaway,
          meltwaterCutawayActive: false,
          semiTransparent: false,
          showArrows: false
        });
        erosionSys.setVisible(false);
        moraineSys.setVisible(false);
        meltwaterSys.setVisible(false);
        retreatSys.setVisible(false);
        snowVisible = true;
        snowOpacity = 0.88;
        skyTop = 0x29486d;
        skyHor = 0xb8cde0;
        fogCol = 0xb3c7db;
      } else if (sec.id === 'movement') {
        terrainSys.updateTerrain(0.65, 31.0, true, forceRebuild);
        terrainSys.setPreGlacialRiverVisible(false);
        glacierSys.configure({
          visible: true,
          erosionT: 0.65,
          formationT: 1.0,
          lengthT: 0.96,
          crevasseAmt: 1.0,
          tunnelOpen: false,
          crossSectionActive: appState.crossSectionActive,
          firnCutawayActive: false,
          meltwaterCutawayActive: false,
          semiTransparent: false,
          showArrows: appState.showFlowArrows
        });
        erosionSys.setVisible(false);
        moraineSys.setVisible(false);
        meltwaterSys.setVisible(false);
        retreatSys.setVisible(false);
        snowVisible = true;
        snowOpacity = 0.32;
      } else if (sec.id === 'erosion') {
        const eroT = appState.erosionProgress;
        terrainSys.updateTerrain(eroT, 34.0, true, forceRebuild);
        terrainSys.setPreGlacialRiverVisible(false);
        glacierSys.configure({
          visible: true,
          erosionT: eroT,
          formationT: 1.0,
          lengthT: 0.96,
          crevasseAmt: 0.65,
          tunnelOpen: false,
          crossSectionActive: appState.crossSectionActive,
          firnCutawayActive: false,
          meltwaterCutawayActive: false,
          semiTransparent: appState.erosionXrayIce || !appState.splitScreenActive,
          showArrows: false
        });
        erosionSys.setVisible(true);
        moraineSys.setVisible(false);
        meltwaterSys.setVisible(false);
        retreatSys.setVisible(false);
      } else if (sec.id === 'moraines') {
        terrainSys.updateTerrain(1.0, 35.0, true, forceRebuild);
        terrainSys.setPreGlacialRiverVisible(false);
        glacierSys.configure({
          visible: true,
          erosionT: 1.0,
          formationT: 1.0,
          lengthT: 0.98,
          crevasseAmt: 0.5,
          tunnelOpen: true,
          crossSectionActive: appState.crossSectionActive,
          firnCutawayActive: false,
          meltwaterCutawayActive: false,
          semiTransparent: appState.moraineXrayIce,
          showArrows: false
        });
        erosionSys.setVisible(false);
        moraineSys.setVisible(true);
        meltwaterSys.setVisible(true);
        meltwaterSys.setTunnelVisible(true, false);
        retreatSys.setVisible(false);
      } else if (sec.id === 'meltwater') {
        terrainSys.updateTerrain(1.0, 36.0, true, forceRebuild);
        terrainSys.setPreGlacialRiverVisible(false);
        glacierSys.configure({
          visible: true,
          erosionT: 1.0,
          formationT: 1.0,
          lengthT: 0.99,
          crevasseAmt: 0.45,
          tunnelOpen: true,
          crossSectionActive: appState.crossSectionActive,
          firnCutawayActive: false,
          meltwaterCutawayActive: appState.meltwaterCutaway,
          semiTransparent: false,
          showArrows: false
        });
        erosionSys.setVisible(false);
        moraineSys.setVisible(true);
        meltwaterSys.setVisible(true);
        meltwaterSys.setTunnelVisible(true, appState.meltwaterCutaway);
        retreatSys.setVisible(false);
      } else if (sec.id === 'retreat') {
        const c = GS.Retreat.evaluateClimateState(appState.retreatYear, appState.retreatScenario);
        appState.retreatClimate = c;
        terrainSys.updateTerrain(1.0, c.snowlineY, c.lengthT > 0.12, forceRebuild);
        terrainSys.setPreGlacialRiverVisible(false);
        glacierSys.configure({
          visible: c.lengthT > 0.02,
          erosionT: 1.0,
          formationT: clamp(0.28 + c.lengthT * 0.72, 0.12, 1.0),
          lengthT: c.lengthT,
          crevasseAmt: 0.5 * c.lengthT,
          tunnelOpen: c.lengthT > 0.88,
          crossSectionActive: appState.crossSectionActive,
          firnCutawayActive: false,
          meltwaterCutawayActive: false,
          semiTransparent: false,
          showArrows: false
        });
        erosionSys.setVisible(false);
        moraineSys.setVisible(true);
        meltwaterSys.setVisible(true);
        meltwaterSys.setTunnelVisible(c.lengthT > 0.88);
        retreatSys.setVisible(true);
        retreatSys.updateLake(c);

        // Subtle warming atmosphere shift as climate heats up
        const warmT = clamp(c.tempC / 3.8, 0, 1);
        const colTop = new THREE.Color(0x164b8a).lerp(new THREE.Color(0x285685), warmT);
        const colHor = new THREE.Color(0xc5dff5).lerp(new THREE.Color(0xe8d9c2), warmT * 0.7);
        const colSun = new THREE.Color(0xfff7e6).lerp(new THREE.Color(0xffe0b2), warmT * 0.75);
        skyTop = colTop.getHex();
        skyHor = colHor.getHex();
        fogCol = colHor.getHex();
        sunWarmth = colSun.getHex();
      }

      skyUniforms.topColor.value.setHex(skyTop);
      skyUniforms.horizonColor.value.setHex(skyHor);
      scene.fog.color.setHex(fogCol);
      sunLight.color.setHex(sunWarmth);
      snowPoints.visible = snowVisible;
      snowMat.opacity = snowOpacity;

      updateMetricsDOM();
    }

    // --- SECTION SWITCHING ---
    function goToSection(idx, skipCameraFly) {
      idx = clamp(idx, 0, sections.length - 1);
      appState.currentSectionIndex = idx;
      const sec = sections[idx];

      // Reset section-specific auto-play rhythms nicely when entering
      if (sec.id === 'formation') {
        appState.formationProgress = 0.14;
        appState.formationAutoPlay = true;
      } else if (sec.id === 'retreat') {
        appState.retreatYear = 1850;
        appState.retreatAutoPlay = true;
      }

      // Update Nav Pills
      document.querySelectorAll('.sec-pill').forEach((p, i) => {
        p.classList.toggle('active', i === idx);
      });

      secBadge.textContent = `Sectie ${sec.num} / ${sections.length}`;
      secTitle.textContent = sec.title;
      secDesc.textContent = sec.description;
      btnPrev.disabled = idx === 0;
      btnNext.disabled = idx === sections.length - 1;
      btnNext.textContent = idx === sections.length - 1 ? 'Voltooid ✓' : 'Volgende →';

      updateLegendDOM(sec);
      renderSectionControls();
      syncSceneToState(true);
      hotspotMgr.setHotspots(sec.hotspots);

      if (!skipCameraFly) {
        camCtrl.flyTo(sec.cameraPos, sec.cameraTarget, 1.15);
      }
    }

    // --- GLOBAL UI EVENT BINDINGS ---
    btnPrev.addEventListener('click', () => goToSection(appState.currentSectionIndex - 1));
    btnNext.addEventListener('click', () => goToSection(appState.currentSectionIndex + 1));

    btnPlayPause.addEventListener('click', () => {
      appState.isPlaying = !appState.isPlaying;
      iconPause.classList.toggle('hidden', !appState.isPlaying);
      iconPlay.classList.toggle('hidden', appState.isPlaying);
      lblPlayPause.textContent = appState.isPlaying ? 'Pauze' : 'Speel';
      btnPlayPause.classList.toggle('active', !appState.isPlaying);
    });

    btnCrossSection.addEventListener('click', () => {
      appState.crossSectionActive = !appState.crossSectionActive;
      btnCrossSection.classList.toggle('active', appState.crossSectionActive);
      syncSceneToState(true);
      if (appState.crossSectionActive) {
        camCtrl.flyTo([78, 28, 12], [0, 12, -8], 1.15);
      }
    });

    btnToggleHotspots.addEventListener('click', () => {
      const next = !hotspotMgr.isVisible();
      hotspotMgr.setVisible(next);
      btnToggleHotspots.classList.toggle('active', next);
    });

    btnCollapsePanel.addEventListener('click', () => {
      infoPanel.classList.add('collapsed');
      btnReopenPanel.classList.remove('hidden');
    });
    btnReopenPanel.addEventListener('click', () => {
      infoPanel.classList.remove('collapsed');
      btnReopenPanel.classList.add('hidden');
    });

    // Camera Mode Buttons
    document.querySelectorAll('.cam-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        camCtrl.setMode(btn.dataset.camMode);
      });
    });

    // Camera Standpoint Presets (Above, Beside, Underneath Glacier, Reset)
    document.querySelectorAll('.cam-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.preset;
        const sec = sections[appState.currentSectionIndex];
        if (preset === 'overview') {
          camCtrl.flyTo([0, 108, 92], [0, 14, -10], 1.15);
        } else if (preset === 'side') {
          camCtrl.flyTo([96, 34, 8], [0, 15, -4], 1.15);
        } else if (preset === 'underneath') {
          // Ensure tunnel is open so the user can see directly beneath the glacier ice vault!
          if (!glacierSys.state.visible) {
            goToSection(5, true);
          } else {
            glacierSys.configure({ tunnelOpen: true });
            meltwaterSys.setVisible(true);
            meltwaterSys.setTunnelVisible(true, false);
          }
          const z = 47;
          const cx = GS.Terrain.valleyCenterX(z);
          const y = GS.Terrain.getTerrainHeight(cx, z, terrainSys.getCurrentErosion()) + 3.4;
          const tCx = GS.Terrain.valleyCenterX(20);
          const tY = GS.Terrain.getTerrainHeight(tCx, 20, terrainSys.getCurrentErosion()) + 2.3;
          camCtrl.flyTo([cx + 0.8, y, z], [tCx, tY, 20], 1.2);
        } else if (preset === 'reset') {
          camCtrl.flyTo(sec.cameraPos, sec.cameraTarget, 1.05);
        }
      });
    });

    document.getElementById('btn-zoom-in').addEventListener('click', () => camCtrl.zoomBy(0.8));
    document.getElementById('btn-zoom-out').addEventListener('click', () => camCtrl.zoomBy(1.25));

    // --- INTERACTIVE SPLIT-SCREEN DIVIDER DRAG & KEYBOARD ---
    let draggingSplit = false;
    function setSplitRatio(r) {
      appState.splitRatio = clamp(r, 0.08, 0.92);
      const pct = (appState.splitRatio * 100).toFixed(2);
      splitDivider.style.left = `${pct}%`;
      splitDivider.setAttribute('aria-valuenow', String(Math.round(appState.splitRatio * 100)));
    }
    splitDivider.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      draggingSplit = true;
      splitDivider.setPointerCapture(e.pointerId);
    });
    window.addEventListener('pointermove', (e) => {
      if (!draggingSplit) return;
      setSplitRatio(e.clientX / window.innerWidth);
    });
    window.addEventListener('pointerup', () => {
      draggingSplit = false;
    });
    splitDivider.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') setSplitRatio(appState.splitRatio - 0.03);
      if (e.key === 'ArrowRight') setSplitRatio(appState.splitRatio + 0.03);
    });
    setSplitRatio(0.5);

    // Resize Handler
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // --- ANIMATE SNOWFALL ---
    function animateSnow(dt) {
      if (!snowPoints.visible || !appState.isPlaying) return;
      const pos = snowGeo.attributes.position;
      for (let i = 0; i < snowCount; i++) {
        let y = pos.getY(i) - snowSpeeds[i] * dt;
        let x = pos.getX(i) + Math.sin(y * 0.09 + i) * dt * 1.4;
        if (y < 6) {
          y = 95;
          x = (N.rand() - 0.5) * 145;
        }
        pos.setXY(i, x, y);
      }
      pos.needsUpdate = true;
    }

    // --- MAIN 60FPS RENDER LOOP ---
    const clock = new THREE.Clock();

    function animate() {
      requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      const sec = sections[appState.currentSectionIndex];

      // Auto-animate Section 2 (Thousands of years of snowfall -> Firn -> Ice)
      if (appState.isPlaying && sec.id === 'formation' && appState.formationAutoPlay) {
        appState.formationProgress += dt * 0.062;
        if (appState.formationProgress >= 1.0) {
          appState.formationProgress = 1.0;
          appState.formationAutoPlay = false;
        }
        const sl = document.getElementById('slider-formation');
        const vl = document.getElementById('val-formation');
        if (sl) sl.value = String(appState.formationProgress);
        if (vl) vl.textContent = `${Math.round(appState.formationProgress * 10000).toLocaleString('nl-NL')} jr`;
        syncSceneToState(false);
      }

      // Auto-animate Section 7 (Climate change timeline 1850 -> 2100)
      if (appState.isPlaying && sec.id === 'retreat' && appState.retreatAutoPlay) {
        appState.retreatYear += dt * 14.0;
        if (appState.retreatYear >= 2100) {
          appState.retreatYear = 2100;
          appState.retreatAutoPlay = false;
        }
        const sl = document.getElementById('slider-year');
        const vl = document.getElementById('val-year');
        const pl = document.getElementById('retreat-phase-lbl');
        if (sl) sl.value = String(Math.round(appState.retreatYear));
        if (vl) vl.textContent = String(Math.round(appState.retreatYear));
        syncSceneToState(false);
        if (pl) pl.textContent = appState.retreatClimate.phaseLabel;
      }

      // Update camera & all 3D subsystems
      camCtrl.update(dt);
      terrainSys.animate(dt);
      glacierSys.animate(dt, appState.isPlaying);
      erosionSys.animate(dt, appState.isPlaying, appState.erosionProgress);
      moraineSys.animate(dt, appState.isPlaying, sec.id === 'moraines');
      meltwaterSys.animate(dt, appState.isPlaying);
      retreatSys.animate(dt, appState.isPlaying);
      animateSnow(dt);

      // Render: Dual-Pass WebGL Scissor Split-Screen in Section 4 OR Standard Full Viewport
      const w = window.innerWidth;
      const h = window.innerHeight;
      const splitOn = sec.id === 'erosion' && appState.splitScreenActive;

      if (splitOn) {
        const splitPx = Math.floor(w * appState.splitRatio);
        renderer.setScissorTest(true);

        // LEFT PASS: VOOR (Pre-glacial V-dal with river, no glacier)
        renderer.setViewport(0, 0, w, h);
        renderer.setScissor(0, 0, splitPx, h);
        terrainSys.setSplitModePass(true);
        const prevGlacVis = glacierSys.group.visible;
        const prevEroVis = erosionSys.group.visible;
        glacierSys.group.visible = false;
        erosionSys.group.visible = false;
        renderer.render(scene, camera);

        // RIGHT PASS: NA (Eroded U-dal with glacier & active abrasion/plucking)
        renderer.setScissor(splitPx, 0, w - splitPx, h);
        terrainSys.setSplitModePass(false);
        glacierSys.group.visible = prevGlacVis;
        erosionSys.group.visible = prevEroVis;
        renderer.render(scene, camera);

        renderer.setScissorTest(false);
      } else {
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, w, h);
        renderer.render(scene, camera);
      }

      // Project 3D Dutch Hotspots
      hotspotMgr.update(w, h);
    }

    // Initialize Section 1 & Hide Loading Screen
    goToSection(0, true);
    camCtrl.flyTo(sections[0].cameraPos, sections[0].cameraTarget, 0.01);
    animate();

    setTimeout(() => {
      const loader = document.getElementById('loading-screen');
      if (loader) {
        loader.classList.add('fade-out');
        setTimeout(() => loader.remove(), 500);
      }
    }, 350);
  }

  window.addEventListener('DOMContentLoaded', initApp);
})(window.GlacierSim);
