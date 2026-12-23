/* ==========================================================================
   js/app.js — Hoofdapplicatie Vulkanen 3D (Stratovulkaan -> Calderavulkaan)
   Volledig in GeoAtlas / GletsjerSim 3D stijl:
   genummerde fasetabs, linker museum-uitlegpaneel, live SVG-profiel,
   3D-hotspots met toggle-popup, doorsnede-schakelaar, begrippenlijst & tijdlijn.
   ========================================================================== */

(function () {
  'use strict';

  var started = false;

  function bootApp() {
    if (started || !window.THREE) return;
    started = true;

    try {
      startSimulation();
    } catch (err) {
      console.error('Fout bij laden van Vulkanen 3D:', err);
      var card = document.querySelector('#loading-overlay .loader-card');
      if (card) {
        card.innerHTML =
          '<h2>3D-leermodel kon niet starten</h2>' +
          '<p>Controleer of WebGL is ingeschakeld of ververs de pagina (Ctrl+F5).</p>';
      }
    }
  }

  window.initVulkanenApp = bootApp;

  function startSimulation() {
    const N = window.VolcanoNoise;
    const DATA = window.VOLCANO_DATA;

    // =========================================================================
    // 1. Applicatiestatus (start op Fase 2: volgroeide stratovulkaan in doorsnede)
    // =========================================================================
    const state = {
      progress: 1.0,            // 0.0 (Fase 1) .. 6.0 (Fase 7)
      targetProgress: null,
      currentPhaseIdx: 1,
      isPlaying: false,
      playSpeed: 1.0,
      cutawayEnabled: true,
      hotspotsVisible: true,
      panelCollapsed: false,
      activePreset: 'overzicht',
      selectedHotspotId: null,
      stratoLayerMode: 'auto', // 'auto' | 'lava' | 'ash'
      stratoCycleTime: 0,
      glossaryFilterPhase: 'all',
      glossaryFilterLevel: 'all',
      glossarySearch: ''
    };

    const dom = {
      canvas: document.getElementById('scene-canvas'),
      hotspotsLayer: document.getElementById('hotspots-layer'),
      loadingOverlay: document.getElementById('loading-overlay'),

      sectionNav: document.getElementById('section-nav'),
      btnGlossary: document.getElementById('btn-glossary'),
      btnPlayEvolution: document.getElementById('btn-play-evolution'),
      iconPlay: document.getElementById('icon-play'),
      iconPause: document.getElementById('icon-pause'),
      playLabel: document.getElementById('play-label'),
      btnToggleCutaway: document.getElementById('btn-toggle-cutaway'),
      btnOpenSummary: document.getElementById('btn-open-summary'),
      btnToggleHotspots: document.getElementById('btn-toggle-hotspots'),

      infoPanel: document.getElementById('info-panel'),
      btnCollapsePanel: document.getElementById('btn-collapse-panel'),
      btnReopenPanel: document.getElementById('btn-reopen-panel'),

      phaseBadge: document.getElementById('phase-badge'),
      phaseTitle: document.getElementById('phase-title'),
      phaseSummary: document.getElementById('phase-summary'),
      phaseDetail: document.getElementById('phase-detail'),
      phaseEpoch: document.getElementById('phase-epoch'),
      phasePoints: document.getElementById('phase-points'),
      phaseTerms: document.getElementById('phase-terms'),

      stratoLayersBox: document.getElementById('strato-layers-box'),
      stratoLayerStatus: document.getElementById('strato-layer-status'),
      stratoModeButtons: document.querySelectorAll('.strato-mode-btn'),
      stratoCardLava: document.getElementById('strato-card-lava'),
      stratoCardAsh: document.getElementById('strato-card-ash'),

      metricHeight: document.getElementById('metric-height'),
      metricDiameter: document.getElementById('metric-diameter'),
      metricChamber: document.getElementById('metric-chamber'),
      metricStatus: document.getElementById('metric-status'),

      profileGhostCone: document.getElementById('profile-ghost-cone'),
      profileVolcanoFill: document.getElementById('profile-volcano-fill'),
      profileVolcanoStroke: document.getElementById('profile-volcano-stroke'),
      profileLakeRect: document.getElementById('profile-lake-rect'),
      profileConduit: document.getElementById('profile-conduit'),
      profileChamber: document.getElementById('profile-chamber'),
      profileTypeTag: document.getElementById('profile-type-tag'),
      profileHeightTag: document.getElementById('profile-height-tag'),

      timelineSlider: document.getElementById('timeline-slider'),
      tickButtons: document.querySelectorAll('.tick-btn'),
      speedButtons: document.querySelectorAll('.speed-btn'),
      btnPanelPlay: document.getElementById('btn-panel-play'),
      btnPrevPhase: document.getElementById('btn-prev-phase'),
      btnNextPhase: document.getElementById('btn-next-phase'),
      learningGoalsList: document.getElementById('learning-goals-list'),

      hotspotPopup: document.getElementById('hotspot-popup'),
      popupTag: document.getElementById('popup-tag'),
      popupTitle: document.getElementById('popup-title'),
      popupText: document.getElementById('popup-text'),
      popupPhotoWrap: document.getElementById('popup-photo-wrap'),
      popupPhotoBtn: document.getElementById('popup-photo-btn'),
      popupPhotoImg: document.getElementById('popup-photo-img'),
      popupPhotoCaption: document.getElementById('popup-photo-caption'),
      popupDetails: document.getElementById('popup-details'),
      popupMetrics: document.getElementById('popup-metrics'),
      popupClose: document.getElementById('popup-close'),
      popupGlossaryBtn: document.getElementById('popup-glossary-btn'),

      photoLightbox: document.getElementById('photo-lightbox'),
      lightboxTitle: document.getElementById('lightbox-title'),
      lightboxImg: document.getElementById('lightbox-img'),
      lightboxCaption: document.getElementById('lightbox-caption'),
      lightboxClose: document.getElementById('lightbox-close'),

      glossaryModal: document.getElementById('glossary-modal'),
      glossaryClose: document.getElementById('glossary-close'),
      glossaryCount: document.getElementById('glossary-count'),
      glossarySearch: document.getElementById('glossary-search'),
      glossaryLevelFilters: document.getElementById('glossary-level-filters'),
      glossaryFilters: document.getElementById('glossary-filters'),
      glossaryList: document.getElementById('glossary-list'),

      summaryModal: document.getElementById('summary-modal'),
      summaryClose: document.getElementById('summary-close'),
      summaryChain: document.getElementById('summary-chain'),
      summaryText: document.getElementById('summary-text'),
      btnSummaryEvolution: document.getElementById('btn-summary-evolution'),
      btnSummaryContinue: document.getElementById('btn-summary-continue'),

      camButtons: document.querySelectorAll('.cam-btn[data-preset]'),
      btnFlyMode: document.getElementById('btn-fly-mode'),
      btnZoomIn: document.getElementById('btn-zoom-in'),
      btnZoomOut: document.getElementById('btn-zoom-out'),
      controlsHintText: document.getElementById('controls-hint-text')
    };

    // =========================================================================
    // 2. Three.js Renderer, Scène, Atmosfeer & Natuurlijke Belichting
    // =========================================================================
    const renderer = new THREE.WebGLRenderer({
      canvas: dom.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;

    const skyDayColor = new THREE.Color(0xd7e6f2);
    const skyEruptionColor = new THREE.Color(0xc2d5e6);
    const currentSkyColor = skyDayColor.clone();

    const scene = new THREE.Scene();
    scene.background = currentSkyColor;
    scene.fog = new THREE.FogExp2(0xd7e3ec, 0.0014);

    const camera = new THREE.PerspectiveCamera(
      42,
      window.innerWidth / window.innerHeight,
      0.8,
      780
    );

    const hemiLight = new THREE.HemisphereLight(0xd9e8f5, 0x6b5f51, 0.72);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff3de, 1.48);
    sunLight.position.set(110, 128, 92);
    sunLight.castShadow = true;
    const shadowRes = (window.devicePixelRatio || 1) > 1.5 ? 1024 : 2048;
    sunLight.shadow.mapSize.width = shadowRes;
    sunLight.shadow.mapSize.height = shadowRes;
    sunLight.shadow.camera.near = 25;
    sunLight.shadow.camera.far = 360;
    sunLight.shadow.camera.left = -105;
    sunLight.shadow.camera.right = 105;
    sunLight.shadow.camera.top = 105;
    sunLight.shadow.camera.bottom = -105;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0xbfd2e2, 0.36);
    fillLight.position.set(-100, 62, -95);
    scene.add(fillLight);

    // =========================================================================
    // 3. Initialisatie 3D-Vulkaanmodules
    // =========================================================================
    const textures = {
      rockBump: window.VolcanoTextures.createRockBumpTexture(),
      strataBump: window.VolcanoTextures.createStrataBumpTexture(),
      magma: window.VolcanoTextures.createMagmaTextures(),
      lavaFlow: window.VolcanoTextures.createLavaFlowTextures(),
      craterDome: window.VolcanoTextures.createCraterDomeTextures(),
      waterBump: window.VolcanoTextures.createWaterBumpTexture(),
      softParticle: window.VolcanoTextures.createSoftParticleTexture(),
      plumePuff: window.VolcanoTextures.createPlumePuffTexture(),
      ashCloud: window.VolcanoTextures.createAshCloudTexture()
    };

    const terrain = new window.VolcanoTerrain(scene, textures);
    const magma = new window.VolcanoMagma(scene, terrain, textures);
    const eruption = new window.VolcanoEruption(scene, terrain, textures);
    const camCtrl = new window.VolcanoCamera(camera, dom.canvas, terrain);
    const hotspotMgr = new window.VolcanoHotspots(
      dom.hotspotsLayer,
      camera,
      terrain,
      function (id) {
        toggleHotspot(id, false);
      }
    );

    camCtrl.onUserInteract = function () {
      setActiveCamButton(null);
    };

    camCtrl.onFlyModeChange = function (isFly) {
      dom.btnFlyMode.classList.toggle('active', isFly);
      dom.controlsHintText.textContent = isFly
        ? 'Vliegmodus aan • Sleep om rond te kijken • WASD om te vliegen • Q/E voor omhoog/omlaag'
        : 'Sleep om te draaien • Scroll om in/uit te zoomen • Rechtermuisknop om te verschuiven • C = doorsnede';
    };

    if (window.GeoDraw3D) {
      window.GeoDraw3D.create({
        scene: scene,
        camera: camera,
        canvas: dom.canvas,
        renderer: renderer,
        toggleBtn: document.getElementById('btn-draw-3d'),
        fallbackDistance: 140
      });
    }

    // =========================================================================
    // 4. Opbouw Top-Fasetabs, Leerdoelen & Samenvatting
    // =========================================================================
    const navPills = [];

    function buildTopNavTabs() {
      dom.sectionNav.innerHTML = '';
      for (let i = 0; i < DATA.PHASES.length; i++) {
        const ph = DATA.PHASES[i];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sec-pill';
        btn.dataset.phaseIndex = String(i);
        btn.innerHTML =
          '<span class="sec-num">' + (i + 1) + '</span>' +
          '<span>' + ph.shortLabel + '</span>';

        btn.addEventListener('click', function () {
          goToPhase(i);
        });

        dom.sectionNav.appendChild(btn);
        navPills.push(btn);
      }
    }
    buildTopNavTabs();

    function buildStaticUI() {
      dom.learningGoalsList.innerHTML = '';
      for (let i = 0; i < DATA.LEARNING_GOALS.length; i++) {
        const li = document.createElement('li');
        li.textContent = DATA.LEARNING_GOALS[i];
        dom.learningGoalsList.appendChild(li);
      }

      dom.summaryChain.innerHTML = '';
      const chain = DATA.SUMMARY.chain;
      for (let i = 0; i < chain.length; i++) {
        const step = chain[i];
        const node = document.createElement('div');
        node.className = 'chain-node' + (i === chain.length - 1 ? ' is-final' : '');
        node.innerHTML =
          '<span class="chain-node-title">' + step.label + '</span>' +
          '<span class="chain-node-sub">' + step.sub + '</span>';
        dom.summaryChain.appendChild(node);

        if (i < chain.length - 1) {
          const arrow = document.createElement('div');
          arrow.className = 'chain-arrow';
          arrow.setAttribute('aria-hidden', 'true');
          arrow.innerHTML = '&darr;';
          dom.summaryChain.appendChild(arrow);
        }
      }
      dom.summaryText.textContent = DATA.SUMMARY.text;
    }
    buildStaticUI();

    // =========================================================================
    // 5. Fase-synchronisatie, Live Meetwaarden & Live SVG-dwarsdoorsnede
    // =========================================================================
    function formatDutchNumber(num) {
      return Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    }

    function updateMetricsAndProfile(progress) {
      const ms = terrain.getMorphState(progress);

      // Hoogte (m)
      let heightM;
      if (ms.collapse < 0.05) {
        heightM = N.lerp(1650, 3380, ms.coneGrowth) + ms.inflation * 75 - ms.craterBlast * 260;
      } else {
        const rimH = 1920;
        const preH = 3120;
        const baseH = N.lerp(preH, rimH, ms.collapse);
        heightM = Math.max(baseH, 1340 + ms.resurgentGrowth * 640);
      }
      dom.metricHeight.textContent = formatDutchNumber(heightM) + ' m';

      // Krater- of calderadiameter
      if (ms.collapse < 0.25) {
        const diamM = N.lerp(240, 420, ms.coneGrowth) + ms.craterBlast * 540;
        dom.metricDiameter.textContent = 'Ø ' + formatDutchNumber(diamM) + ' m';
      } else {
        const calKm = N.lerp(1.4, 9.6, ms.collapse);
        dom.metricDiameter.textContent = 'Ø ' + calKm.toFixed(1).replace('.', ',') + ' km';
      }

      // Magmakamer-percentage & status (havo 1 taalgebruik)
      const pct = Math.round(ms.chamberFill * 100);
      let chLabel = 'vol';
      if (ms.inflation > 0.45) chLabel = '· Hoge druk!';
      else if (ms.eruptionIntensity > 0.35) chLabel = '· Loopt leeg';
      else if (ms.collapse > 0.65 && ms.resurgentGrowth < 0.25) chLabel = '· Bijna leeg';
      else if (ms.resurgentGrowth >= 0.25) chLabel = '· Vult bij';
      dom.metricChamber.textContent = pct + '% ' + chLabel;

      // Status-label (kort & begrijpelijk voor klas 1)
      let statusTxt = 'Groeit op';
      if (progress < 0.5) statusTxt = 'Jonge berg';
      else if (progress < 1.55) statusTxt = 'Groeit op';
      else if (progress < 2.55) statusTxt = 'Pijp zit dicht';
      else if (progress < 3.45) statusTxt = 'Uitbarsting!';
      else if (progress < 4.55) statusTxt = 'Top stort in';
      else if (progress < 5.45) statusTxt = 'Meer ontstaat';
      else statusTxt = 'Nieuwe kegel';
      dom.metricStatus.textContent = statusTxt;

      // --- Live SVG-dwarsdoorsnede bijwerken ---
      const pts = [];
      const steps = 40;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const worldX = N.lerp(-64, 64, u);
        const worldY = terrain.getElevationAtState(worldX, 0, ms);
        const sx = u * 300;
        const sy = N.clamp(54 - worldY * 1.0, 6, 56);
        pts.push(sx.toFixed(1) + ' ' + sy.toFixed(1));
      }
      const strokeD = 'M ' + pts.join(' L ');
      const fillD = strokeD + ' L 300 76 L 0 76 Z';
      dom.profileVolcanoStroke.setAttribute('d', strokeD);
      dom.profileVolcanoFill.setAttribute('d', fillD);

      // Spook-silhouet van de verdwenen stratovulkaan tonen zodra instorting start
      dom.profileGhostCone.setAttribute('opacity', (ms.collapse * 0.85).toFixed(2));

      // Calderameer in mini-profiel
      if (ms.lakeFill > 0.05) {
        const lakeY = 54 - ms.waterY * 1.0;
        dom.profileLakeRect.setAttribute('y', lakeY.toFixed(1));
        dom.profileLakeRect.setAttribute('height', Math.max(2, 49 - lakeY).toFixed(1));
        dom.profileLakeRect.setAttribute('opacity', (ms.lakeFill * 0.78).toFixed(2));
      } else {
        dom.profileLakeRect.setAttribute('opacity', '0');
      }

      // Magmakamer & pijp in mini-profiel
      const chRx = N.lerp(18, 34, ms.chamberFill);
      const chRy = N.lerp(3.5, 9.2, ms.chamberFill);
      const chCy = N.lerp(70.5, 65.0, ms.chamberFill);
      dom.profileChamber.setAttribute('rx', chRx.toFixed(1));
      dom.profileChamber.setAttribute('ry', chRy.toFixed(1));
      dom.profileChamber.setAttribute('cy', chCy.toFixed(1));

      const centerY = terrain.getElevationAtState(0, 0, ms);
      const pipeTop = N.clamp(54 - centerY * 1.0 + 2, 10, 52);
      const pipeVis =
        ms.collapse < 0.7
          ? 0.9
          : ms.resurgentGrowth > 0.15
            ? 0.85 * ms.resurgentGrowth
            : 0.12;
      dom.profileConduit.setAttribute('y', pipeTop.toFixed(1));
      dom.profileConduit.setAttribute('height', Math.max(4, chCy - pipeTop).toFixed(1));
      dom.profileConduit.setAttribute('opacity', pipeVis.toFixed(2));

      dom.profileTypeTag.textContent = ms.collapse > 0.5 ? 'CALDERAVULKAAN' : 'STRATOVULKAAN';
      dom.profileHeightTag.textContent = formatDutchNumber(heightM) + ' m';
    }

    function updatePhaseUI(phaseIdx) {
      const idx = N.clamp(Math.round(phaseIdx), 0, DATA.PHASES.length - 1);
      state.currentPhaseIdx = idx;
      const ph = DATA.PHASES[idx];

      dom.phaseBadge.textContent = 'Fase ' + (idx + 1) + ' / ' + DATA.PHASES.length;
      dom.phaseTitle.textContent = ph.title;
      dom.phaseSummary.textContent = ph.summary;
      dom.phaseDetail.textContent = ph.detail;
      dom.phaseEpoch.textContent = ph.epoch;

      dom.phasePoints.innerHTML = '';
      for (let i = 0; i < ph.points.length; i++) {
        const li = document.createElement('li');
        li.textContent = ph.points[i];
        dom.phasePoints.appendChild(li);
      }

      dom.phaseTerms.innerHTML = '';
      for (let i = 0; i < ph.terms.length; i++) {
        const termId = ph.terms[i];
        const def = DATA.HOTSPOTS.find((h) => h.id === termId);
        if (!def) continue;
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'term-chip' + (state.selectedHotspotId === def.id ? ' is-selected' : '');
        chip.textContent = def.title;
        chip.addEventListener('click', function () {
          toggleHotspot(def.id, true);
        });
        dom.phaseTerms.appendChild(chip);
      }

      for (let i = 0; i < navPills.length; i++) {
        navPills[i].classList.toggle('active', i === idx);
      }
      dom.tickButtons.forEach((btn) => {
        btn.classList.toggle('active', Number(btn.dataset.phase) === idx);
      });

      dom.btnPrevPhase.disabled = idx === 0;
      dom.btnNextPhase.disabled = idx === DATA.PHASES.length - 1;

      if (dom.stratoLayersBox) {
        dom.stratoLayersBox.classList.toggle('hidden', idx !== 1);
      }
    }

    function goToPhase(idx, skipCamera) {
      const clamped = N.clamp(idx, 0, DATA.PHASES.length - 1);
      stopPlaying();
      state.targetProgress = clamped;
      updatePhaseUI(clamped);

      if (!skipCamera) {
        const ph = DATA.PHASES[clamped];
        if (ph && ph.cameraPreset) {
          camCtrl.goToPreset(ph.cameraPreset);
          setActiveCamButton(ph.cameraPreset);
        }
      }
    }

    // =========================================================================
    // 6. Afspelen, Doorsnede, Labels & Paneel
    // =========================================================================
    function setPlaying(play) {
      state.isPlaying = !!play;
      if (state.isPlaying) {
        state.targetProgress = null;
        if (state.progress >= 5.95) {
          state.progress = 0.0;
        }
      }
      dom.btnPlayEvolution.classList.toggle('playing', state.isPlaying);
      dom.iconPlay.classList.toggle('hidden', state.isPlaying);
      dom.iconPause.classList.toggle('hidden', !state.isPlaying);
      dom.playLabel.textContent = state.isPlaying ? 'Pauze' : 'Afspelen';
      dom.btnPanelPlay.textContent = state.isPlaying ? 'Pauzeren' : 'Speel alles af';
    }

    function stopPlaying() {
      if (state.isPlaying) setPlaying(false);
    }

    function playFullCycle() {
      state.progress = 0.0;
      state.targetProgress = null;
      dom.timelineSlider.value = '0';
      updatePhaseUI(0);
      camCtrl.goToPreset('overzicht');
      setActiveCamButton('overzicht');
      setPlaying(true);
    }

    function setCutaway(enabled) {
      state.cutawayEnabled = !!enabled;
      terrain.setCutaway(state.cutawayEnabled);
      magma.setCutaway(state.cutawayEnabled);
      eruption.setCutaway(state.cutawayEnabled);
      hotspotMgr.setCutaway(state.cutawayEnabled);
      dom.btnToggleCutaway.classList.toggle('active', state.cutawayEnabled);
      dom.btnToggleCutaway.setAttribute('aria-pressed', String(state.cutawayEnabled));
    }

    function setHotspotsVisible(visible) {
      state.hotspotsVisible = !!visible;
      hotspotMgr.setEnabled(state.hotspotsVisible);
      dom.btnToggleHotspots.classList.toggle('active', state.hotspotsVisible);
      dom.btnToggleHotspots.setAttribute('aria-pressed', String(state.hotspotsVisible));
    }

    function setPanelCollapsed(collapsed) {
      state.panelCollapsed = !!collapsed;
      dom.infoPanel.classList.toggle('collapsed', state.panelCollapsed);
      dom.btnReopenPanel.classList.toggle('hidden', !state.panelCollapsed);
      hotspotMgr.setPanelOpen(!state.panelCollapsed);
    }

    function setActiveCamButton(presetKey) {
      state.activePreset = presetKey;
      dom.camButtons.forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.preset === presetKey);
      });
    }

    // =========================================================================
    // 7. Hotspot Popup & Begrippenlijst Modal
    // =========================================================================
    function closeHotspotPopup() {
      state.selectedHotspotId = null;
      hotspotMgr.setSelected(null);
      dom.hotspotPopup.classList.add('hidden');
      updatePhaseUI(state.currentPhaseIdx);
    }

    function toggleHotspot(id, moveCamera) {
      if (state.selectedHotspotId === id) {
        closeHotspotPopup();
        return;
      }

      const def = DATA.HOTSPOTS.find((h) => h.id === id);
      if (!def) return;

      state.selectedHotspotId = def.id;
      hotspotMgr.setSelected(def.id);

      dom.popupTag.textContent = def.tag;
      dom.popupTitle.textContent = def.title;
      dom.popupText.textContent = def.summary;
      dom.popupDetails.textContent = def.details || '';

      if (def.photo) {
        dom.popupPhotoImg.src = def.photo;
        dom.popupPhotoImg.alt = def.photoAlt || def.title;
        dom.popupPhotoCaption.textContent = def.photoCaption || '';
        dom.popupPhotoWrap.classList.remove('hidden');
      } else {
        dom.popupPhotoWrap.classList.add('hidden');
      }

      dom.popupMetrics.innerHTML = '';
      if (def.metrics && def.metrics.length) {
        for (let i = 0; i < def.metrics.length; i++) {
          const m = def.metrics[i];
          const pill = document.createElement('div');
          pill.className = 'popup-metric-pill';
          pill.innerHTML = '<span>' + m.label + '</span><strong>' + m.value + '</strong>';
          dom.popupMetrics.appendChild(pill);
        }
      }

      dom.hotspotPopup.classList.remove('hidden');
      updatePhaseUI(state.currentPhaseIdx);

      if (moveCamera && def.cameraPreset) {
        if ((def.id === 'magmakamer' || def.id === 'kraterpijp' || def.id === 'ringbreuken') && !state.cutawayEnabled) {
          setCutaway(true);
        }
        camCtrl.goToPreset(def.cameraPreset);
        setActiveCamButton(def.cameraPreset);
      }
    }

    function buildGlossaryFilters() {
      dom.glossaryFilters.innerHTML = '';
      const allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = 'glossary-filter-btn is-active';
      allBtn.dataset.phase = 'all';
      allBtn.textContent = 'Alle fasen';
      dom.glossaryFilters.appendChild(allBtn);

      for (let i = 0; i < DATA.PHASES.length; i++) {
        const ph = DATA.PHASES[i];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'glossary-filter-btn';
        btn.dataset.phase = String(i);
        btn.textContent = 'F' + (i + 1) + ' · ' + ph.shortLabel;
        dom.glossaryFilters.appendChild(btn);
      }

      dom.glossaryFilters.addEventListener('click', function (e) {
        const btn = e.target.closest('.glossary-filter-btn');
        if (!btn) return;
        state.glossaryFilterPhase = btn.dataset.phase;
        dom.glossaryFilters.querySelectorAll('.glossary-filter-btn').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
        renderGlossaryList();
      });
    }
    buildGlossaryFilters();

    function renderGlossaryList() {
      const q = state.glossarySearch.trim().toLowerCase();
      const items = DATA.HOTSPOTS.filter((h) => {
        if (state.glossaryFilterLevel !== 'all' && h.level !== state.glossaryFilterLevel) return false;
        if (state.glossaryFilterPhase !== 'all' && String(h.phaseIndex) !== state.glossaryFilterPhase) return false;
        if (q) {
          const hay = (h.title + ' ' + h.tag + ' ' + h.summary + ' ' + h.details).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      dom.glossaryCount.textContent =
        'Begrippenlijst · ' + items.length + ' van ' + DATA.HOTSPOTS.length + ' begrippen';

      dom.glossaryList.innerHTML = '';
      if (!items.length) {
        dom.glossaryList.innerHTML =
          '<div class="glossary-empty">Geen begrippen gevonden voor deze filtercombinatie.</div>';
        return;
      }

      for (let i = 0; i < items.length; i++) {
        const h = items[i];
        const ph = DATA.PHASES[h.phaseIndex];
        const card = document.createElement('article');
        card.className = 'glossary-item';
        const levelLabel = h.level === 'onderbouw' ? 'Onderbouw' : 'Bovenbouw';

        const thumbHtml = h.photo
          ? '<button type="button" class="glossary-thumb-btn" data-photo-id="' + h.id + '" title="Klik om de praktijkfoto te vergroten">' +
              '<img src="' + h.photo + '" alt="' + (h.photoAlt || h.title) + '" />' +
            '</button>'
          : '';

        card.innerHTML =
          '<div class="glossary-item-head">' +
            '<h3 class="glossary-term">' + h.title + '</h3>' +
            '<div class="glossary-item-tags">' +
              '<span class="glossary-level-tag level-' + h.level + '">' + levelLabel + '</span>' +
              '<span class="glossary-sec-tag">Fase ' + (h.phaseIndex + 1) + '</span>' +
            '</div>' +
          '</div>' +
          '<p class="glossary-def">' + h.summary + '</p>' +
          thumbHtml +
          '<p class="glossary-extra">' + h.details + '</p>' +
          '<div class="glossary-item-foot">' +
            '<span class="legend-title">' + (ph ? ph.shortLabel.toUpperCase() : '') + '</span>' +
            '<button type="button" class="glossary-jump-btn" data-jump-id="' + h.id + '">Toon in 3D &rarr;</button>' +
          '</div>';

        dom.glossaryList.appendChild(card);
      }

      dom.glossaryList.querySelectorAll('[data-photo-id]').forEach((btn) => {
        btn.addEventListener('click', function () {
          const def = DATA.HOTSPOTS.find((item) => item.id === btn.dataset.photoId);
          if (def && def.photo) openPhotoLightbox(def);
        });
      });

      dom.glossaryList.querySelectorAll('[data-jump-id]').forEach((btn) => {
        btn.addEventListener('click', function () {
          const targetId = btn.dataset.jumpId;
          const def = DATA.HOTSPOTS.find((item) => item.id === targetId);
          closeGlossaryModal();
          if (def) {
            goToPhase(def.phaseIndex, true);
            toggleHotspot(def.id, true);
          }
        });
      });
    }

    function openPhotoLightbox(def) {
      if (!def || !def.photo) return;
      dom.lightboxTitle.textContent = def.title;
      dom.lightboxImg.src = def.photo;
      dom.lightboxImg.alt = def.photoAlt || def.title;
      dom.lightboxCaption.textContent = def.photoCaption || '';
      dom.photoLightbox.classList.remove('hidden');
    }

    function closePhotoLightbox() {
      dom.photoLightbox.classList.add('hidden');
    }

    function openGlossaryModal(prefillSearch) {
      if (typeof prefillSearch === 'string') {
        state.glossarySearch = prefillSearch;
        dom.glossarySearch.value = prefillSearch;
      }
      renderGlossaryList();
      dom.glossaryModal.classList.remove('hidden');
    }

    function closeGlossaryModal() {
      dom.glossaryModal.classList.add('hidden');
    }

    function openSummaryModal() {
      dom.summaryModal.classList.remove('hidden');
    }

    function closeSummaryModal() {
      dom.summaryModal.classList.add('hidden');
    }

    // =========================================================================
    // 8. Event Listeners & Sneltoetsen
    // =========================================================================
    dom.btnPlayEvolution.addEventListener('click', function () {
      setPlaying(!state.isPlaying);
    });

    dom.btnPanelPlay.addEventListener('click', function () {
      if (state.isPlaying) {
        setPlaying(false);
      } else {
        playFullCycle();
      }
    });

    dom.btnToggleCutaway.addEventListener('click', function () {
      setCutaway(!state.cutawayEnabled);
    });

    dom.btnToggleHotspots.addEventListener('click', function () {
      setHotspotsVisible(!state.hotspotsVisible);
    });

    dom.btnCollapsePanel.addEventListener('click', function () {
      setPanelCollapsed(true);
    });

    dom.btnReopenPanel.addEventListener('click', function () {
      setPanelCollapsed(false);
    });

    dom.btnPrevPhase.addEventListener('click', function () {
      if (state.currentPhaseIdx > 0) goToPhase(state.currentPhaseIdx - 1);
    });

    dom.btnNextPhase.addEventListener('click', function () {
      if (state.currentPhaseIdx < DATA.PHASES.length - 1) goToPhase(state.currentPhaseIdx + 1);
    });

    dom.timelineSlider.addEventListener('input', function () {
      stopPlaying();
      state.targetProgress = null;
      state.progress = parseFloat(dom.timelineSlider.value);
      const nearest = N.clamp(Math.round(state.progress), 0, DATA.PHASES.length - 1);
      if (nearest !== state.currentPhaseIdx) {
        updatePhaseUI(nearest);
      }
    });

    dom.tickButtons.forEach((btn) => {
      btn.addEventListener('click', function () {
        goToPhase(Number(btn.dataset.phase));
      });
    });

    dom.speedButtons.forEach((btn) => {
      btn.addEventListener('click', function () {
        state.playSpeed = parseFloat(btn.dataset.speed) || 1.0;
        dom.speedButtons.forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    dom.stratoModeButtons.forEach((btn) => {
      btn.addEventListener('click', function () {
        state.stratoLayerMode = btn.dataset.layerMode || 'auto';
        dom.stratoModeButtons.forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    dom.popupClose.addEventListener('click', closeHotspotPopup);
    dom.popupPhotoBtn.addEventListener('click', function () {
      const def = DATA.HOTSPOTS.find((h) => h.id === state.selectedHotspotId);
      if (def && def.photo) openPhotoLightbox(def);
    });
    dom.lightboxClose.addEventListener('click', closePhotoLightbox);
    dom.photoLightbox.addEventListener('click', function (e) {
      if (e.target === dom.photoLightbox) closePhotoLightbox();
    });
    dom.popupGlossaryBtn.addEventListener('click', function () {
      const def = DATA.HOTSPOTS.find((h) => h.id === state.selectedHotspotId);
      openGlossaryModal(def ? def.title : '');
    });

    dom.btnGlossary.addEventListener('click', function () {
      openGlossaryModal('');
    });
    dom.glossaryClose.addEventListener('click', closeGlossaryModal);
    dom.glossaryModal.addEventListener('click', function (e) {
      if (e.target === dom.glossaryModal) closeGlossaryModal();
    });

    dom.glossarySearch.addEventListener('input', function () {
      state.glossarySearch = dom.glossarySearch.value;
      renderGlossaryList();
    });

    dom.glossaryLevelFilters.addEventListener('click', function (e) {
      const btn = e.target.closest('.glossary-level-btn');
      if (!btn) return;
      state.glossaryFilterLevel = btn.dataset.level;
      dom.glossaryLevelFilters.querySelectorAll('.glossary-level-btn').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      renderGlossaryList();
    });

    dom.btnOpenSummary.addEventListener('click', openSummaryModal);
    dom.summaryClose.addEventListener('click', closeSummaryModal);
    dom.btnSummaryContinue.addEventListener('click', closeSummaryModal);
    dom.btnSummaryEvolution.addEventListener('click', function () {
      closeSummaryModal();
      playFullCycle();
    });
    dom.summaryModal.addEventListener('click', function (e) {
      if (e.target === dom.summaryModal) closeSummaryModal();
    });

    dom.camButtons.forEach((btn) => {
      btn.addEventListener('click', function () {
        const key = btn.dataset.preset;
        if ((key === 'doorsnede' || key === 'magmakamer') && !state.cutawayEnabled) {
          setCutaway(true);
        }
        camCtrl.goToPreset(key);
        setActiveCamButton(key);
      });
    });

    dom.btnFlyMode.addEventListener('click', function () {
      camCtrl.toggleFlyMode();
    });
    dom.btnZoomIn.addEventListener('click', function () {
      camCtrl.zoomBy(0.84);
    });
    dom.btnZoomOut.addEventListener('click', function () {
      camCtrl.zoomBy(1.18);
    });

    window.addEventListener('keydown', function (e) {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

      if (e.key === 'Escape') {
        closePhotoLightbox();
        closeGlossaryModal();
        closeSummaryModal();
        closeHotspotPopup();
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying(!state.isPlaying);
      } else if (e.key === 'c' || e.key === 'C') {
        setCutaway(!state.cutawayEnabled);
      } else if (e.key === 'h' || e.key === 'H' || e.key === 'l' || e.key === 'L') {
        setHotspotsVisible(!state.hotspotsVisible);
      } else if (e.key === 'i' || e.key === 'I') {
        setPanelCollapsed(!state.panelCollapsed);
      } else if (e.key === 'f' || e.key === 'F') {
        camCtrl.toggleFlyMode();
      } else if (e.key === 'r' || e.key === 'R') {
        camCtrl.goToPreset('overzicht');
        setActiveCamButton('overzicht');
      } else if (e.key === 'ArrowRight') {
        if (state.currentPhaseIdx < DATA.PHASES.length - 1) goToPhase(state.currentPhaseIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        if (state.currentPhaseIdx > 0) goToPhase(state.currentPhaseIdx - 1);
      } else if (e.key >= '1' && e.key <= '6') {
        const presetKeys = ['overzicht', 'doorsnede', 'magmakamer', 'krater', 'flank', 'caldera'];
        const key = presetKeys[Number(e.key) - 1];
        if (key) {
          if ((key === 'doorsnede' || key === 'magmakamer') && !state.cutawayEnabled) setCutaway(true);
          camCtrl.goToPreset(key);
          setActiveCamButton(key);
        }
      }
    });

    window.addEventListener('resize', function () {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });

    // =========================================================================
    // 9. Eerste Render & Hoofd-animatielus
    // =========================================================================
    updatePhaseUI(1);
    updateMetricsAndProfile(state.progress);
    terrain.update(state.progress);
    magma.update(state.progress, 0.016);
    eruption.update(state.progress, 0.016);

    // Laadscherm zacht uitfaden
    requestAnimationFrame(function () {
      dom.loadingOverlay.classList.add('fade-out');
      setTimeout(function () {
        dom.loadingOverlay.classList.add('hidden');
      }, 480);
    });

    let lastTime = performance.now();

    function animate(now) {
      requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      let progressChanged = false;

      if (state.isPlaying) {
        state.progress += dt * 0.34 * state.playSpeed;
        if (state.progress >= 6.0) {
          state.progress = 6.0;
          setPlaying(false);
        }
        progressChanged = true;
      } else if (state.targetProgress !== null) {
        const diff = state.targetProgress - state.progress;
        if (Math.abs(diff) < 0.004) {
          state.progress = state.targetProgress;
          state.targetProgress = null;
        } else {
          state.progress += diff * (1.0 - Math.exp(-5.5 * dt));
        }
        progressChanged = true;
      }

      if (progressChanged) {
        dom.timelineSlider.value = state.progress.toFixed(3);
        const nearest = N.clamp(Math.round(state.progress), 0, DATA.PHASES.length - 1);
        if (nearest !== state.currentPhaseIdx) {
          updatePhaseUI(nearest);
        }
      }

      // Lucht blijft helder blauwgrijs daglicht zodat de donkere aswolk krachtig afsteekt!
      const ms = terrain.getMorphState(state.progress);
      const ashSky = ms.eruptionIntensity * 0.45;
      currentSkyColor.copy(skyDayColor).lerp(skyEruptionColor, N.clamp(ashSky, 0, 0.5));
      scene.fog.color.copy(currentSkyColor);
      sunLight.intensity = N.lerp(1.48, 1.32, ms.eruptionIntensity * 0.5);

      // Fase 2 (Strato) laagvorming-demonstratie: afwisselend gloeiende lavastromen & vallende asregen
      let lavaAct = 1.0;
      let ashAct = 0.0;
      if (state.currentPhaseIdx === 1) {
        if (state.stratoLayerMode === 'lava') {
          lavaAct = 1.0;
          ashAct = 0.0;
        } else if (state.stratoLayerMode === 'ash') {
          lavaAct = 0.15;
          ashAct = 1.0;
        } else {
          // Automatische 11-secondencyclus: 5,5s hete lavalaag -> 5,5s vallende aslaag
          state.stratoCycleTime = (state.stratoCycleTime + dt) % 11.0;
          const isAshHalf = state.stratoCycleTime >= 5.5;
          const phaseBlend = isAshHalf
            ? N.smoothstep(5.5, 6.4, state.stratoCycleTime) * (1.0 - N.smoothstep(10.2, 11.0, state.stratoCycleTime))
            : 0.0;
          ashAct = phaseBlend;
          lavaAct = 1.0 - phaseBlend * 0.82;
        }

        const showingAsh = ashAct > 0.45;
        if (dom.stratoLayerStatus) {
          dom.stratoLayerStatus.textContent = showingAsh
            ? 'As dwarrelt neer (aslaag)'
            : 'Lava stroomt uit (gesteentelaag)';
        }
        if (dom.stratoCardLava && dom.stratoCardAsh) {
          dom.stratoCardLava.classList.toggle('is-active', !showingAsh);
          dom.stratoCardAsh.classList.toggle('is-active', showingAsh);
        }
      }
      magma.setStratoLavaActivity(lavaAct);
      eruption.setStratoAshActivity(ashAct);

      terrain.update(state.progress);
      terrain.animate(dt);
      magma.update(state.progress, dt);
      eruption.update(state.progress, dt);
      updateMetricsAndProfile(state.progress);

      camCtrl.update(dt);
      renderer.render(scene, camera);
      hotspotMgr.update(state.progress, window.innerWidth, window.innerHeight);
    }

    requestAnimationFrame(animate);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      if (!window.__waitForThree) bootApp();
    });
  } else {
    if (!window.__waitForThree) bootApp();
  }
})();
