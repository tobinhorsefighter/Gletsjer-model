/* ==========================================================================
   js/app.js — Hoofdapplicatie Schildvulkaan 3D (Hawaï · Effusieve uitbarsting)
   GeoAtlas Editorial & Geological Museum Theme:
   genummerde fasetabs, linker museum-uitlegpaneel, live SVG-dwarsprofiel met
   stratovulkaan-vergelijking, 3D-hotspots met toggle-popup, doorsnede-schakelaar,
   begrippenlijst, samenvattingstabel & interactieve tijdlijn.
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
      console.error('Fout bij laden van Schildvulkaan 3D:', err);
      var card = document.querySelector('#loading-overlay .loader-card');
      if (card) {
        card.innerHTML =
          '<h2>3D-leermodel kon niet starten</h2>' +
          '<p>Controleer of WebGL is ingeschakeld of ververs de pagina (Ctrl+F5).</p>';
      }
    }
  }

  window.initSchildvulkaanApp = bootApp;

  function startSimulation() {
    const N = window.ShieldNoise;
    const DATA = window.SHIELD_DATA;
    const MAX_PHASE = DATA.PHASES.length - 1; // 5 (6 fasen: 0..5)

    // =========================================================================
    // 1. Applicatiestatus (start direct op Fase 4: Lavafonteinen & spleeteruptie)
    // =========================================================================
    const state = {
      progress: 3.0,
      targetProgress: null,
      currentPhaseIdx: 3,
      isPlaying: false,
      playSpeed: 1.0,
      cutawayEnabled: true,
      hotspotsVisible: true,
      panelCollapsed: false,
      activePreset: 'overzicht',
      selectedHotspotId: null,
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

      metricPlate: document.getElementById('metric-plate'),
      metricHeight: document.getElementById('metric-height'),
      metricMagma: document.getElementById('metric-magma'),
      metricStatus: document.getElementById('metric-status'),

      profileVolcanoFill: document.getElementById('profile-volcano-fill'),
      profileVolcanoStroke: document.getElementById('profile-volcano-stroke'),
      profileOld1: document.getElementById('profile-old-1'),
      profileOld2: document.getElementById('profile-old-2'),
      profileOld3: document.getElementById('profile-old-3'),
      profileChamber: document.getElementById('profile-chamber'),
      profileConduit: document.getElementById('profile-conduit'),
      profileRift: document.getElementById('profile-rift'),
      profileFountainTop: document.getElementById('profile-fountain-top'),
      profileFountainRift: document.getElementById('profile-fountain-rift'),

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
      popupDetails: document.getElementById('popup-details'),
      popupMetrics: document.getElementById('popup-metrics'),
      popupClose: document.getElementById('popup-close'),
      popupGlossaryBtn: document.getElementById('popup-glossary-btn'),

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
      summaryCompareBody: document.getElementById('summary-compare-body'),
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
    // 2. Three.js Renderer, Scène, Atmosfeer & Driepunts-daglichtbelichting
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
    renderer.toneMappingExposure = 1.04;

    const skyOceanDay = new THREE.Color(0xd5e3ee);
    const skyWarmErupt = new THREE.Color(0xcfd8df);
    const currentSkyColor = skyOceanDay.clone();

    const scene = new THREE.Scene();
    scene.background = currentSkyColor;
    scene.fog = new THREE.FogExp2(0xd5e3ee, 0.00125);

    const camera = new THREE.PerspectiveCamera(
      42,
      window.innerWidth / window.innerHeight,
      0.8,
      820
    );

    const hemiLight = new THREE.HemisphereLight(0xdceaf6, 0x5c574d, 0.76);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4e0, 1.46);
    sunLight.position.set(112, 132, 95);
    sunLight.castShadow = true;
    const shadowRes = (window.devicePixelRatio || 1) > 1.5 ? 1024 : 2048;
    sunLight.shadow.mapSize.width = shadowRes;
    sunLight.shadow.mapSize.height = shadowRes;
    sunLight.shadow.camera.near = 25;
    sunLight.shadow.camera.far = 420;
    sunLight.shadow.camera.left = -135;
    sunLight.shadow.camera.right = 135;
    sunLight.shadow.camera.top = 115;
    sunLight.shadow.camera.bottom = -115;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0xbfd4e6, 0.40);
    fillLight.position.set(-105, 64, -95);
    scene.add(fillLight);

    // =========================================================================
    // 3. Initialisatie 3D-Schildvulkaanmodules
    // =========================================================================
    const textures = {
      rockBump: window.ShieldTextures.createRockBumpTexture(),
      strataBump: window.ShieldTextures.createStrataBumpTexture(),
      magma: window.ShieldTextures.createMagmaTextures(),
      lavaFlow: window.ShieldTextures.createLavaFlowTextures(),
      waterBump: window.ShieldTextures.createWaterBumpTexture(),
      softParticle: window.ShieldTextures.createSoftParticleTexture(),
      plumePuff: window.ShieldTextures.createPlumePuffTexture()
    };

    const terrain = new window.ShieldTerrain(scene, textures);
    const magma = new window.ShieldMagma(scene, terrain, textures);
    const eruption = new window.ShieldEruption(scene, terrain, textures);
    const camCtrl = new window.ShieldCamera(camera, dom.canvas, terrain);
    const hotspotMgr = new window.ShieldHotspots(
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
        ? 'Vliegmodus actief • Sleep om rond te kijken • WASD om te vliegen • Q/E voor hoogte'
        : 'Sleep om te draaien • Scroll om te zoomen • Rechtermuisknop om te pannen • C voor doorsnede';
    };

    if (window.GeoDraw3D) {
      window.GeoDraw3D.create({
        scene: scene,
        camera: camera,
        canvas: dom.canvas,
        renderer: renderer,
        toggleBtn: document.getElementById('btn-draw-3d'),
        fallbackDistance: 175
      });
    }

    // =========================================================================
    // 4. Opbouw Top-Fasetabs, Leerdoelen, Procesketen & Vergelijkingstabel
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

      dom.summaryCompareBody.innerHTML = '';
      const rows = DATA.SUMMARY.compare;
      for (let i = 0; i < rows.length; i++) {
        const tr = document.createElement('tr');
        tr.innerHTML =
          '<td>' + rows[i].label + '</td>' +
          '<td>' + rows[i].shield + '</td>' +
          '<td>' + rows[i].strato + '</td>';
        dom.summaryCompareBody.appendChild(tr);
      }

      dom.summaryText.textContent = DATA.SUMMARY.text;
    }
    buildStaticUI();

    // =========================================================================
    // 5. Fase-synchronisatie, Live Meetwaarden & Live SVG-dwarsprofiel
    // =========================================================================
    function formatDutchNumber(num) {
      return Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    }

    function updateMetricsAndProfile(progress) {
      const ms = terrain.getMorphState(progress);
      const halfX = window.SHIELD_CONSTS.HALF_X;
      const hx = window.SHIELD_CONSTS.HOTSPOT_X;

      // Plaatsnelheid Pacifische Plaat richting NW
      dom.metricPlate.textContent = '~8,5 cm/jr ←';

      // Hoogte Big Island (Mauna Loa boven zeeniveau)
      const heightM = N.lerp(580, 4170, ms.shieldGrowth) + ms.inflation * 12 + ms.lateShieldBuild * 45;
      dom.metricHeight.textContent = formatDutchNumber(heightM) + ' m';

      // Magma & flauwe helling
      const slopeDeg = N.lerp(4.4, 5.8, ms.shieldGrowth) + ms.inflation * 0.3;
      dom.metricMagma.textContent = 'Basalt · ~' + slopeDeg.toFixed(1).replace('.', ',') + '°';

      // Status
      let statusTxt = 'Hotspot actief';
      if (progress < 0.55) statusTxt = 'Onderzeese groei';
      else if (progress < 1.55) statusTxt = 'Schildopbouw';
      else if (progress < 2.50) statusTxt = 'Inflatie & dike';
      else if (progress < 3.55) statusTxt = 'Fonteinen & spleet';
      else if (progress < 4.45) statusTxt = 'Lavadelta & Lōʻihi';
      else statusTxt = 'Keten schuift NW';
      dom.metricStatus.textContent = statusTxt;

      // --- Live SVG-lengtedoorsnede van de hele Hawaï-keten (x: -94..+94 -> 0..300) ---
      const worldToSvgX = (wx) => ((wx + halfX) / (halfX * 2)) * 300;
      const pts = [];
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const worldX = N.lerp(-halfX, halfX, u);
        const worldY = terrain.getElevationAtState(worldX, 0, ms);
        const sx = u * 300;
        const sy = N.clamp(44 - worldY * 1.15, 13, 62);
        pts.push(sx.toFixed(1) + ' ' + sy.toFixed(1));
      }
      const strokeD = 'M ' + pts.join(' L ');
      const fillD = strokeD + ' L 300 68 L 0 68 Z';
      dom.profileVolcanoStroke.setAttribute('d', strokeD);
      dom.profileVolcanoFill.setAttribute('d', fillD);

      // Uitgedoofde kraterpijpen in SVG schuiven mee met Kauaʻi, Oʻahu & Maui
      const kSvgX = worldToSvgX(ms.kauaiX).toFixed(1);
      const oSvgX = worldToSvgX(ms.oahuX).toFixed(1);
      const mSvgX = worldToSvgX(ms.mauiX).toFixed(1);
      dom.profileOld1.setAttribute('x1', kSvgX);
      dom.profileOld1.setAttribute('x2', kSvgX);
      dom.profileOld2.setAttribute('x1', oSvgX);
      dom.profileOld2.setAttribute('x2', oSvgX);
      dom.profileOld3.setAttribute('x1', mSvgX);
      dom.profileOld3.setAttribute('x2', mSvgX);

      // Magmakamer & centrale pijp van Big Island boven de vaste hotspot
      const chRx = N.lerp(13, 21, ms.chamberFill);
      const chRy = N.lerp(3.8, 5.8, ms.chamberFill);
      const chCy = N.lerp(54.0, 51.0, ms.shieldGrowth) - ms.inflation * 1.0;
      dom.profileChamber.setAttribute('rx', chRx.toFixed(1));
      dom.profileChamber.setAttribute('ry', chRy.toFixed(1));
      dom.profileChamber.setAttribute('cy', chCy.toFixed(1));

      const bigY = terrain.getElevationAtState(hx, 0, ms);
      const topSvgY = N.clamp(44 - bigY * 1.15, 16, 48);
      dom.profileConduit.setAttribute('y', topSvgY.toFixed(1));
      dom.profileConduit.setAttribute('height', Math.max(4, chCy - topSvgY).toFixed(1));

      // East Rift dike & lavafonteinen
      dom.profileRift.setAttribute('opacity', (ms.riftIntrusion * (1.0 - ms.cooling * 0.65) * 0.92).toFixed(2));
      dom.profileFountainTop.setAttribute('opacity', (ms.fountainIntensity * 0.95).toFixed(2));
      dom.profileFountainRift.setAttribute('opacity', (ms.fountainIntensity * 0.95).toFixed(2));
    }

    function updatePhaseUI(phaseIdx) {
      const idx = N.clamp(Math.round(phaseIdx), 0, MAX_PHASE);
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
      dom.btnNextPhase.disabled = idx === MAX_PHASE;
    }

    function goToPhase(idx, skipCamera) {
      const clamped = N.clamp(idx, 0, MAX_PHASE);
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
        if (state.progress >= MAX_PHASE - 0.05) {
          state.progress = 0.0;
        }
      }
      dom.btnPlayEvolution.classList.toggle('playing', state.isPlaying);
      dom.iconPlay.classList.toggle('hidden', state.isPlaying);
      dom.iconPause.classList.toggle('hidden', !state.isPlaying);
      dom.playLabel.textContent = state.isPlaying ? 'Pauze' : 'Afspelen';
      dom.btnPanelPlay.textContent = state.isPlaying ? 'Pauzeren' : 'Volledige cyclus';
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
        const interior =
          def.id === 'mantelpluim' ||
          def.id === 'plaatbeweging' ||
          def.id === 'oceanische-korst' ||
          def.id === 'magmakamer' ||
          def.id === 'basaltlagen';
        if (interior && !state.cutawayEnabled) {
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

        card.innerHTML =
          '<div class="glossary-item-head">' +
            '<h3 class="glossary-term">' + h.title + '</h3>' +
            '<div class="glossary-item-tags">' +
              '<span class="glossary-level-tag level-' + h.level + '">' + levelLabel + '</span>' +
              '<span class="glossary-sec-tag">Fase ' + (h.phaseIndex + 1) + '</span>' +
            '</div>' +
          '</div>' +
          '<p class="glossary-def">' + h.summary + '</p>' +
          '<p class="glossary-extra">' + h.details + '</p>' +
          '<div class="glossary-item-foot">' +
            '<span class="legend-title">' + (ph ? ph.shortLabel.toUpperCase() : '') + '</span>' +
            '<button type="button" class="glossary-jump-btn" data-jump-id="' + h.id + '">Toon in 3D &rarr;</button>' +
          '</div>';

        dom.glossaryList.appendChild(card);
      }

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
      if (state.currentPhaseIdx < MAX_PHASE) goToPhase(state.currentPhaseIdx + 1);
    });

    dom.timelineSlider.addEventListener('input', function () {
      stopPlaying();
      state.targetProgress = null;
      state.progress = parseFloat(dom.timelineSlider.value);
      const nearest = N.clamp(Math.round(state.progress), 0, MAX_PHASE);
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

    dom.popupClose.addEventListener('click', closeHotspotPopup);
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
        if (key === 'doorsnede' && !state.cutawayEnabled) {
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
        if (state.currentPhaseIdx < MAX_PHASE) goToPhase(state.currentPhaseIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        if (state.currentPhaseIdx > 0) goToPhase(state.currentPhaseIdx - 1);
      } else if (e.key >= '1' && e.key <= '6') {
        const presetKeys = ['overzicht', 'doorsnede', 'bigisland', 'spleet', 'lavadelta', 'oud'];
        const key = presetKeys[Number(e.key) - 1];
        if (key) {
          if (key === 'doorsnede' && !state.cutawayEnabled) setCutaway(true);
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
    updatePhaseUI(state.currentPhaseIdx);
    updateMetricsAndProfile(state.progress);
    terrain.update(state.progress);
    magma.update(state.progress, 0.016);
    eruption.update(state.progress, 0.016);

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
        state.progress += dt * 0.30 * state.playSpeed;
        if (state.progress >= MAX_PHASE) {
          state.progress = MAX_PHASE;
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
        const nearest = N.clamp(Math.round(state.progress), 0, MAX_PHASE);
        if (nearest !== state.currentPhaseIdx) {
          updatePhaseUI(nearest);
        }
      }

      const ms = terrain.getMorphState(state.progress);
      const warmTint = ms.fountainIntensity * 0.55;
      currentSkyColor.copy(skyOceanDay).lerp(skyWarmErupt, warmTint);
      scene.fog.color.copy(currentSkyColor);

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
