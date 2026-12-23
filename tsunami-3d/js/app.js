/* ==========================================================================
   js/app.js — Hoofdapplicatie Tsunami & Fukushima 3D
   GeoAtlas Editorial & Geological Museum Theme — Tōhoku & Fukushima (2011).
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
      console.error('Fout bij laden van Tsunami & Fukushima 3D:', err);
      var card = document.querySelector('#loading-overlay .loader-card');
      if (card) {
        card.innerHTML =
          '<h2>3D-leermodel kon niet starten</h2>' +
          '<p>Controleer of WebGL is ingeschakeld of ververs de pagina (Ctrl+F5).</p>';
      }
    }
  }

  window.initTsunamiApp = bootApp;

  function startSimulation() {
    const N = window.TsunamiNoise;
    const DATA = window.TSUNAMI_DATA;

    // =========================================================================
    // 1. Applicatiestatus & DOM-referenties
    // =========================================================================
    const state = {
      currentSectionIdx: 0,
      timelineProgress: 0.06,  // 0.0 (Spanning) .. 1.0 (Fukushima nasleep & terugstroom)
      seawallHigh: false,      // false = 5,7 m (2011), true = 15 m (na 2011)
      cutawayMode: false,      // true = Fukushima reactor & noodgenerator-doorsnede
      isPlaying: false,
      playSpeed: 1.0,
      hotspotsVisible: true,
      panelCollapsed: false,
      activePreset: 'overzicht',
      selectedHotspotId: null,
      glossaryLevel: 'all',
      glossarySection: 'all'
    };

    const dom = {
      canvas: document.getElementById('scene-canvas'),
      hotspotsLayer: document.getElementById('hotspots-layer'),
      zoneBannersLayer: document.getElementById('zone-banners-layer'),
      loadingOverlay: document.getElementById('loading-overlay'),

      sectionNav: document.getElementById('section-nav'),
      btnGlossary: document.getElementById('btn-glossary'),
      btnPlaySim: document.getElementById('btn-play-sim'),
      iconPlay: document.getElementById('icon-play'),
      iconPause: document.getElementById('icon-pause'),
      playLabel: document.getElementById('play-label'),
      btnToggleCutaway: document.getElementById('btn-toggle-cutaway'),
      btnOpenSummary: document.getElementById('btn-open-summary'),
      btnToggleHotspots: document.getElementById('btn-toggle-hotspots'),
      btnDraw3D: document.getElementById('btn-draw-3d'),

      infoPanel: document.getElementById('info-panel'),
      btnCollapsePanel: document.getElementById('btn-collapse-panel'),
      btnReopenPanel: document.getElementById('btn-reopen-panel'),

      phaseBadge: document.getElementById('phase-badge'),
      phaseTitle: document.getElementById('phase-title'),
      phaseSummary: document.getElementById('phase-summary'),
      phaseDetail: document.getElementById('phase-detail'),
      phasePoints: document.getElementById('phase-points'),
      phaseTerms: document.getElementById('phase-terms'),
      learningGoalsList: document.getElementById('learning-goals-list'),

      metricHeight: document.getElementById('metric-height'),
      metricSpeed: document.getElementById('metric-speed'),
      metricDepth: document.getElementById('metric-depth'),
      metricFukushima: document.getElementById('metric-fukushima'),
      metricDebris: document.getElementById('metric-debris'),

      timelineSlider: document.getElementById('timeline-slider'),
      timelineReadout: document.getElementById('timeline-readout'),
      svgWaveLine: document.getElementById('svg-wave-line'),
      svgWaveFill: document.getElementById('svg-wave-fill'),
      svgSeawall: document.getElementById('svg-seawall'),
      svgHypoDot: document.getElementById('svg-hypo-dot'),
      profileCursorLine: document.getElementById('profile-cursor-line'),
      tickButtons: document.querySelectorAll('#timeline-ticks .tick-btn'),
      speedButtons: document.querySelectorAll('.speed-btn'),
      btnPanelPlay: document.getElementById('btn-panel-play'),

      seawallModeBadge: document.getElementById('seawall-mode-badge'),
      btnWall2011: document.getElementById('btn-wall-2011'),
      btnWallNew: document.getElementById('btn-wall-new'),
      seawallNote: document.getElementById('seawall-note'),
      preventionLayersTitle: document.getElementById('prevention-layers-title'),
      preventionLayersList: document.getElementById('prevention-layers-list'),
      btnBarSeawall: document.getElementById('btn-bar-seawall'),

      btnPrevPhase: document.getElementById('btn-prev-phase'),
      btnNextPhase: document.getElementById('btn-next-phase'),

      hotspotPopup: document.getElementById('hotspot-popup'),
      popupTitle: document.getElementById('popup-title'),
      popupLocation: document.getElementById('popup-location'),
      popupText: document.getElementById('popup-text'),
      popupDetails: document.getElementById('popup-details'),
      popupTermBtn: document.getElementById('popup-term-btn'),
      popupClose: document.getElementById('popup-close'),

      glossaryModal: document.getElementById('glossary-modal'),
      glossaryClose: document.getElementById('glossary-close'),
      glossarySearch: document.getElementById('glossary-search'),
      glossaryLevelBtns: document.querySelectorAll('.glossary-level-btn'),
      glossaryFilters: document.getElementById('glossary-filters'),
      glossaryList: document.getElementById('glossary-list'),
      glossaryCount: document.getElementById('glossary-count'),

      summaryModal: document.getElementById('summary-modal'),
      summaryClose: document.getElementById('summary-close'),
      summarySteps: document.getElementById('summary-steps'),
      summaryText: document.getElementById('summary-text'),
      btnSummaryPlay: document.getElementById('btn-summary-play'),
      btnSummaryContinue: document.getElementById('btn-summary-continue'),

      camButtons: document.querySelectorAll('.cam-btn[data-preset]'),
      btnFlyMode: document.getElementById('btn-fly-mode'),
      btnZoomIn: document.getElementById('btn-zoom-in'),
      btnZoomOut: document.getElementById('btn-zoom-out')
    };

    // =========================================================================
    // 2. Three.js Renderer, Scene & GeoAtlas Museum Driepunts-belichting
    // =========================================================================
    const renderer = new THREE.WebGLRenderer({
      canvas: dom.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xebe7dc); // Warm gebroken wit atlastpapier
    scene.fog = new THREE.FogExp2(0xebe7dc, 0.00145);

    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 1.0, 1400);

    // Driepunts-daglicht / museummaquette-studiobelichting
    const hemiLight = new THREE.HemisphereLight(0xf6f3ea, 0x5c686e, 0.72);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff5e4, 1.18);
    sunLight.position.set(135, 195, 115);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 40;
    sunLight.shadow.camera.far = 520;
    sunLight.shadow.camera.left = -180;
    sunLight.shadow.camera.right = 180;
    sunLight.shadow.camera.top = 125;
    sunLight.shadow.camera.bottom = -125;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0xc2d8eb, 0.42);
    fillLight.position.set(-140, 85, -110);
    scene.add(fillLight);

    // =========================================================================
    // 3. 3D-Submodules opbouwen
    // =========================================================================
    const textures = {
      terrainBump: window.TsunamiTextures.createTerrainBumpTexture(),
      terrainDetail: window.TsunamiTextures.createTerrainDetailTexture(),
      rockCutaway: window.TsunamiTextures.createRockCutawayTexture(),
      waterBump: window.TsunamiTextures.createWaterBumpTexture(),
      reactorFacade: window.TsunamiTextures.createReactorFacadeTexture(),
      softParticle: window.TsunamiTextures.createSoftParticleTexture()
    };

    const terrain = new window.TsunamiTerrain(scene, textures);
    const ocean = new window.TsunamiOcean(scene, terrain, textures);
    const fukushima = new window.FukushimaComplex(scene, terrain, textures);
    const coast = new window.TsunamiCoast(scene, terrain);
    const debris = new window.TsunamiDebris(scene, terrain, ocean);
    const camCtrl = new window.TsunamiCamera(camera, dom.canvas);

    const hotspots = new window.TsunamiHotspots(
      dom.hotspotsLayer,
      dom.zoneBannersLayer,
      camera,
      terrain,
      function (id) { toggleHotspotPopup(id); },
      function (secIdx) { selectSection(secIdx, true); }
    );

    camCtrl.onFlyModeChange = function (isFly) {
      dom.btnFlyMode.classList.toggle('active', isFly);
    };

    // Gedeelde 3D-Tekentool (GeoDraw3D)
    if (window.GeoDraw3D && typeof window.GeoDraw3D.create === 'function') {
      window.GeoDraw3D.create({
        THREE: THREE,
        scene: scene,
        camera: camera,
        canvas: dom.canvas,
        renderer: renderer,
        toggleBtn: dom.btnDraw3D,
        fallbackDistance: 160
      });
    }

    // =========================================================================
    // 4. UI Opbouw: Fasetabs, Begrippenlijst, Samenvatting
    // =========================================================================
    function buildSectionNav() {
      dom.sectionNav.innerHTML = '';
      DATA.SECTIONS.forEach(function (sec, idx) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sec-pill' + (idx === 0 ? ' active' : '');
        btn.dataset.idx = String(idx);
        btn.innerHTML = '<span class="sec-num">0' + sec.number + '</span><span>' + sec.shortTitle + '</span>';
        btn.addEventListener('click', function () {
          selectSection(idx, true);
        });
        dom.sectionNav.appendChild(btn);
      });
    }

    function buildGlossaryFilters() {
      dom.glossaryFilters.innerHTML = '';
      const allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = 'glossary-filter-btn is-active';
      allBtn.dataset.section = 'all';
      allBtn.textContent = 'Alle fasen';
      allBtn.addEventListener('click', function () {
        state.glossarySection = 'all';
        renderGlossary();
      });
      dom.glossaryFilters.appendChild(allBtn);

      DATA.SECTIONS.forEach(function (sec) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'glossary-filter-btn';
        b.dataset.section = sec.id;
        b.textContent = sec.number + '. ' + sec.shortTitle;
        b.addEventListener('click', function () {
          state.glossarySection = sec.id;
          renderGlossary();
        });
        dom.glossaryFilters.appendChild(b);
      });
    }

    function renderGlossary(highlightTerm) {
      const q = (dom.glossarySearch.value || '').trim().toLowerCase();
      const lvl = state.glossaryLevel;
      const sec = state.glossarySection;

      dom.glossaryLevelBtns.forEach(function (b) {
        b.classList.toggle('is-active', b.dataset.level === lvl);
      });
      dom.glossaryFilters.querySelectorAll('.glossary-filter-btn').forEach(function (b) {
        b.classList.toggle('is-active', b.dataset.section === sec);
      });

      const filtered = DATA.GLOSSARY.filter(function (g) {
        if (lvl !== 'all' && g.level !== lvl) return false;
        if (sec !== 'all' && g.section !== sec) return false;
        if (q) {
          const hay = (g.term + ' ' + g.def + ' ' + (g.example || '')).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      dom.glossaryCount.textContent = 'Begrippenlijst · ' + filtered.length + ' van ' + DATA.GLOSSARY.length;
      dom.glossaryList.innerHTML = '';

      if (filtered.length === 0) {
        dom.glossaryList.innerHTML = '<p style="font-size:13px;color:var(--slate-muted);">Geen begrippen gevonden voor dit filter.</p>';
        return;
      }

      filtered.forEach(function (g) {
        const card = document.createElement('article');
        const isHL = highlightTerm && g.term.toLowerCase() === highlightTerm.toLowerCase();
        card.className = 'glossary-card' + (isHL ? ' is-highlighted' : '');
        card.innerHTML =
          '<div class="glossary-card-head">' +
            '<span class="glossary-term">' + g.term + '</span>' +
            '<span class="glossary-level-badge">' + g.level + '</span>' +
          '</div>' +
          '<p class="glossary-def">' + g.def + '</p>' +
          (g.example ? '<p class="glossary-ex">' + g.example + '</p>' : '');
        dom.glossaryList.appendChild(card);
        if (isHL) {
          setTimeout(function () { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60);
        }
      });
    }

    function openGlossaryWithTerm(termName) {
      state.glossaryLevel = 'all';
      state.glossarySection = 'all';
      dom.glossarySearch.value = '';
      dom.glossaryModal.classList.remove('hidden');
      renderGlossary(termName);
    }

    function buildSummaryModal() {
      dom.summarySteps.innerHTML = '';
      DATA.SUMMARY_STEPS.forEach(function (step) {
        const card = document.createElement('div');
        card.className = 'summary-step-card';
        card.style.borderTopColor = step.accent;
        card.innerHTML =
          '<span class="summary-step-tag">' + step.tag + '</span>' +
          '<h3 class="summary-step-title">' + step.title + '</h3>' +
          '<ul class="summary-step-list">' +
            step.items.map(function (it) { return '<li>' + it + '</li>'; }).join('') +
          '</ul>';
        dom.summarySteps.appendChild(card);
      });
      dom.summaryText.textContent = DATA.SUMMARY_TEXT;
    }

    // =========================================================================
    // 5. Fase-, Tijdlijn- & Live SVG-Profiel Synchronisatie
    // =========================================================================
    function getSectionIndexForProgress(t) {
      if (t < 0.16) return 0;
      if (t < 0.32) return 1;
      if (t < 0.50) return 2;
      if (t < 0.66) return 3;
      if (t < 0.84) return 4;
      return 5;
    }

    function renderSectionPanel(idx) {
      const sec = DATA.SECTIONS[idx];
      if (!sec) return;
      state.currentSectionIdx = idx;

      dom.sectionNav.querySelectorAll('.sec-pill').forEach(function (el, i) {
        el.classList.toggle('active', i === idx);
      });

      dom.phaseBadge.textContent = sec.badge;
      dom.phaseTitle.textContent = sec.title;
      dom.phaseSummary.textContent = sec.summary;
      dom.phaseDetail.textContent = sec.detail;

      dom.phasePoints.innerHTML = sec.points.map(function (pt) {
        return '<li>' + pt + '</li>';
      }).join('');

      dom.phaseTerms.innerHTML = '';
      sec.terms.forEach(function (term) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'term-chip';
        chip.textContent = term;
        chip.addEventListener('click', function () {
          openGlossaryWithTerm(term);
        });
        dom.phaseTerms.appendChild(chip);
      });

      dom.learningGoalsList.innerHTML = sec.goals.map(function (g) {
        return '<li>' + g + '</li>';
      }).join('');

      dom.btnPrevPhase.disabled = idx === 0;
      dom.btnNextPhase.disabled = idx === DATA.SECTIONS.length - 1;

      hotspots.setActiveZone(sec.zoneKey);
    }

    function selectSection(idx, moveCameraAndTime) {
      const clamped = N.clamp(idx, 0, DATA.SECTIONS.length - 1);
      const sec = DATA.SECTIONS[clamped];
      renderSectionPanel(clamped);

      if (moveCameraAndTime) {
        setPlaying(false);
        setTimelineProgress(sec.defaultProgress, false);
        setActivePreset(sec.preset);
      }
    }

    function setActivePreset(presetKey) {
      state.activePreset = presetKey;
      camCtrl.goToPreset(presetKey);
      dom.camButtons.forEach(function (b) {
        b.classList.toggle('active', b.dataset.preset === presetKey);
      });
    }

    function setSeawallHigh(isHigh) {
      state.seawallHigh = !!isHigh;
      ocean.setSeawallHigh(state.seawallHigh);
      fukushima.setSeawallHigh(state.seawallHigh);
      coast.setSeawallHigh(state.seawallHigh);
      debris.setSeawallHigh(state.seawallHigh);
      hotspots.setPreventionMode(state.seawallHigh);

      dom.btnWall2011.classList.toggle('active', !state.seawallHigh);
      dom.btnWall2011.setAttribute('aria-pressed', String(!state.seawallHigh));
      dom.btnWallNew.classList.toggle('active', state.seawallHigh);
      dom.btnWallNew.setAttribute('aria-pressed', String(state.seawallHigh));
      dom.btnBarSeawall.classList.toggle('active', state.seawallHigh);
      dom.btnBarSeawall.setAttribute('aria-pressed', String(state.seawallHigh));

      if (state.seawallHigh) {
        dom.seawallModeBadge.textContent = 'Na 2011 · Preventiepakket';
        dom.seawallNote.textContent =
          'Japan combineert harde en zachte lagen (meervoudige kustverdediging) zodat een 14–15 m tsunami wordt gekeerd en Fukushima gekoeld blijft.';
        if (dom.preventionLayersTitle) dom.preventionLayersTitle.textContent = 'ACTIEVE PREVENTIELAGEN (NA 2011)';
        if (dom.preventionLayersList) {
          dom.preventionLayersList.innerHTML =
            '<li><strong>Waarschuwing:</strong> DART-boei (S-net) &amp; J-Alert sirene in dorp.</li>' +
            '<li><strong>Harde keringen:</strong> 15 m zeewering + stalen haven-vloedkering.</li>' +
            '<li><strong>Groene &amp; 2e laag:</strong> kustbeschermingsbos (<em>bōchōrin</em>) + verhoogde tweede dijk.</li>' +
            '<li><strong>Evacuatie &amp; kernveiligheid:</strong> 2 evacuatietorens, heuvelwoningen &amp; noodstroom op +25 m.</li>';
        }
        dom.svgSeawall.setAttribute('y', '16');
        dom.svgSeawall.setAttribute('height', '13');
      } else {
        dom.seawallModeBadge.textContent = '2011 · 5,7 m muur';
        dom.seawallNote.textContent =
          'In 2011 sloeg de 14–15 m golf over de 5,7 m muur. Schakel op "Na 2011 (Preventie)" om de nieuwe Japanse verdedigingslagen te zien.';
        if (dom.preventionLayersTitle) dom.preventionLayersTitle.textContent = 'ZICHTBARE PREVENTIE (SITUATIE 2011)';
        if (dom.preventionLayersList) {
          dom.preventionLayersList.innerHTML =
            '<li><strong>Waarschuwing:</strong> DART-tsunamiboei op zee &amp; J-Alert sirene (<em>Bōsai Musen</em>).</li>' +
            '<li><strong>Evacuatie:</strong> open evacuatietoren op pijlers + groene route naar heuvel.</li>' +
            '<li><strong>Zwakke plek 2011:</strong> 5,7 m zeewering en laaggelegen noodgeneratoren.</li>';
        }
        dom.svgSeawall.setAttribute('y', '23');
        dom.svgSeawall.setAttribute('height', '6');
      }

      updateMetricsAndSVG(state.timelineProgress);
    }

    function setCutawayMode(enabled) {
      state.cutawayMode = !!enabled;
      fukushima.setCutawayMode(state.cutawayMode);
      dom.btnToggleCutaway.classList.toggle('active', state.cutawayMode);
      dom.btnToggleCutaway.setAttribute('aria-pressed', String(state.cutawayMode));
    }

    function setPlaying(flag) {
      state.isPlaying = !!flag;
      dom.iconPlay.classList.toggle('hidden', state.isPlaying);
      dom.iconPause.classList.toggle('hidden', !state.isPlaying);
      dom.playLabel.textContent = state.isPlaying ? 'Pauze' : 'Afspelen';
      dom.btnPanelPlay.textContent = state.isPlaying ? 'Pauzeer' : 'Speel proces af';
      dom.btnPlaySim.classList.toggle('active', state.isPlaying);
    }

    function setTimelineProgress(val, syncSection) {
      state.timelineProgress = N.clamp(val, 0, 1);
      dom.timelineSlider.value = state.timelineProgress.toFixed(3);

      const secIdx = getSectionIndexForProgress(state.timelineProgress);
      if (syncSection && secIdx !== state.currentSectionIdx) {
        renderSectionPanel(secIdx);
      }

      dom.tickButtons.forEach(function (btn, i) {
        btn.classList.toggle('active', i === secIdx);
      });

      updateMetricsAndSVG(state.timelineProgress);
    }

    /**
     * Werkt het 2x2 meetwaarden-grid én het live 2D SVG dwarsprofiel bij.
     */
    function updateMetricsAndSVG(t) {
      const m = DATA.getMetricsAt(t, state.seawallHigh);
      dom.timelineReadout.textContent = m.timeLabel;
      dom.metricHeight.textContent = m.waveHeightStr;
      dom.metricSpeed.textContent = m.speedStr;
      dom.metricDepth.textContent = m.lengthDepthStr;
      dom.metricFukushima.textContent = m.fukushimaStatus;
      dom.metricDebris.textContent = m.debrisNote;

      dom.metricFukushima.className = 'metric-value';
      if (m.fukushimaLevel === 'danger') dom.metricFukushima.classList.add('danger');
      else if (m.fukushimaLevel === 'warn') dom.metricFukushima.classList.add('warm');
      else dom.metricFukushima.classList.add('success');

      // Live SVG dwarsprofiel: monster 36 punten van x = -145 tot +85
      const samples = 36;
      let lineD = '';
      let fillD = '';
      const maxX = state.seawallHigh ? 27 : 86;

      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const wx = N.lerp(-145, maxX, u);
        const w = ocean.sampleWave(wx, 18, t, 0);
        const sx = N.lerp(0, state.seawallHigh ? 202 : 254, u);
        const sy = N.clamp(29 - w.y * 1.35, 8, 42);
        lineD += (i === 0 ? 'M ' : 'L ') + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' ';
      }

      const endX = state.seawallHigh ? 202 : 254;
      fillD = lineD + 'L ' + endX + ' 40 L 56 49 L 0 46 Z';
      dom.svgWaveLine.setAttribute('d', lineD);
      dom.svgWaveFill.setAttribute('d', fillD);

      const isMud = !state.seawallHigh && t > 0.68;
      dom.svgWaveLine.setAttribute('stroke', isMud ? '#3B372D' : '#1E5372');
      dom.svgWaveFill.setAttribute('fill', isMud ? 'rgba(59,55,45,0.34)' : 'rgba(30,83,114,0.28)');

      // Hypocentrum-gloed in SVG tijdens zeebeving
      const quakeGlow = N.gaussian(t, 0.22, 0.06);
      dom.svgHypoDot.setAttribute('r', (3.0 + quakeGlow * 3.4).toFixed(1));

      // Tijdlijn-cursor
      const curX = (t * 292 + 4).toFixed(1);
      dom.profileCursorLine.setAttribute('x1', curX);
      dom.profileCursorLine.setAttribute('x2', curX);
    }

    // =========================================================================
    // 6. Hotspot Popup (zonder camera abrupt weg te trekken)
    // =========================================================================
    function toggleHotspotPopup(id) {
      if (state.selectedHotspotId === id) {
        closeHotspotPopup();
        return;
      }
      const def = DATA.HOTSPOTS.find(function (h) { return h.id === id; });
      if (!def) return;

      state.selectedHotspotId = id;
      hotspots.setSelected(id);

      dom.popupTitle.textContent = def.title;
      dom.popupLocation.textContent = def.location;
      dom.popupText.textContent = def.text;
      dom.popupDetails.innerHTML = def.details.map(function (d) {
        return '<div class="popup-detail-item">' + d + '</div>';
      }).join('');
      dom.popupTermBtn.dataset.term = def.term || '';
      dom.popupTermBtn.classList.toggle('hidden', !def.term);
      dom.hotspotPopup.classList.remove('hidden');
    }

    function closeHotspotPopup() {
      state.selectedHotspotId = null;
      hotspots.setSelected(null);
      dom.hotspotPopup.classList.add('hidden');
    }

    // =========================================================================
    // 7. Event Listeners
    // =========================================================================
    dom.btnCollapsePanel.addEventListener('click', function () {
      state.panelCollapsed = true;
      dom.infoPanel.classList.add('collapsed');
      dom.btnReopenPanel.classList.remove('hidden');
    });

    dom.btnReopenPanel.addEventListener('click', function () {
      state.panelCollapsed = false;
      dom.infoPanel.classList.remove('collapsed');
      dom.btnReopenPanel.classList.add('hidden');
    });

    dom.btnPrevPhase.addEventListener('click', function () {
      selectSection(state.currentSectionIdx - 1, true);
    });
    dom.btnNextPhase.addEventListener('click', function () {
      selectSection(state.currentSectionIdx + 1, true);
    });

    dom.timelineSlider.addEventListener('input', function () {
      setPlaying(false);
      setTimelineProgress(parseFloat(dom.timelineSlider.value), true);
    });

    dom.tickButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setPlaying(false);
        const p = parseFloat(btn.dataset.progress);
        setTimelineProgress(p, true);
      });
    });

    dom.speedButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.playSpeed = parseFloat(btn.dataset.speed) || 1.0;
        dom.speedButtons.forEach(function (b) { b.classList.toggle('active', b === btn); });
      });
    });

    function togglePlay() {
      if (!state.isPlaying && state.timelineProgress >= 0.99) {
        setTimelineProgress(0.0, true);
      }
      setPlaying(!state.isPlaying);
    }
    dom.btnPlaySim.addEventListener('click', togglePlay);
    dom.btnPanelPlay.addEventListener('click', togglePlay);

    dom.btnWall2011.addEventListener('click', function () { setSeawallHigh(false); });
    dom.btnWallNew.addEventListener('click', function () {
      setSeawallHigh(true);
      setActivePreset('preventie');
    });
    dom.btnBarSeawall.addEventListener('click', function () {
      const next = !state.seawallHigh;
      setSeawallHigh(next);
      if (next) setActivePreset('preventie');
    });

    dom.btnToggleCutaway.addEventListener('click', function () {
      setCutawayMode(!state.cutawayMode);
      if (state.cutawayMode) setActivePreset('fukushima');
    });

    dom.btnToggleHotspots.addEventListener('click', function () {
      state.hotspotsVisible = !state.hotspotsVisible;
      hotspots.setEnabled(state.hotspotsVisible);
      hotspots.setZonesEnabled(state.hotspotsVisible);
      dom.btnToggleHotspots.classList.toggle('active', state.hotspotsVisible);
      dom.btnToggleHotspots.setAttribute('aria-pressed', String(state.hotspotsVisible));
    });

    dom.popupClose.addEventListener('click', closeHotspotPopup);
    dom.popupTermBtn.addEventListener('click', function () {
      const term = dom.popupTermBtn.dataset.term;
      if (term) openGlossaryWithTerm(term);
    });

    // Modals
    dom.btnGlossary.addEventListener('click', function () {
      dom.glossaryModal.classList.remove('hidden');
      renderGlossary();
    });
    dom.glossaryClose.addEventListener('click', function () {
      dom.glossaryModal.classList.add('hidden');
    });
    dom.glossaryModal.addEventListener('click', function (e) {
      if (e.target === dom.glossaryModal) dom.glossaryModal.classList.add('hidden');
    });
    dom.glossarySearch.addEventListener('input', function () { renderGlossary(); });
    dom.glossaryLevelBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.glossaryLevel = b.dataset.level;
        renderGlossary();
      });
    });

    dom.btnOpenSummary.addEventListener('click', function () {
      dom.summaryModal.classList.remove('hidden');
    });
    dom.summaryClose.addEventListener('click', function () {
      dom.summaryModal.classList.add('hidden');
    });
    dom.btnSummaryContinue.addEventListener('click', function () {
      dom.summaryModal.classList.add('hidden');
    });
    dom.btnSummaryPlay.addEventListener('click', function () {
      dom.summaryModal.classList.add('hidden');
      setActivePreset('overzicht');
      setTimelineProgress(0.0, true);
      setPlaying(true);
    });
    dom.summaryModal.addEventListener('click', function (e) {
      if (e.target === dom.summaryModal) dom.summaryModal.classList.add('hidden');
    });

    // Camerabalk
    dom.camButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setActivePreset(btn.dataset.preset);
      });
    });
    dom.btnFlyMode.addEventListener('click', function () {
      camCtrl.setFlyMode(!camCtrl.flyMode);
    });
    dom.btnZoomIn.addEventListener('click', function () { camCtrl.zoomBy(0.82); });
    dom.btnZoomOut.addEventListener('click', function () { camCtrl.zoomBy(1.22); });

    // Sneltoetsen
    window.addEventListener('keydown', function (e) {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'KeyI') {
        if (state.panelCollapsed) dom.btnReopenPanel.click();
        else dom.btnCollapsePanel.click();
      } else if (e.code === 'KeyH') {
        dom.btnToggleHotspots.click();
      } else if (e.code === 'KeyC') {
        dom.btnToggleCutaway.click();
      } else if (e.code === 'KeyK') {
        setSeawallHigh(!state.seawallHigh);
      } else if (e.code === 'KeyF') {
        camCtrl.setFlyMode(!camCtrl.flyMode);
      } else if (e.code === 'Escape') {
        closeHotspotPopup();
        dom.glossaryModal.classList.add('hidden');
        dom.summaryModal.classList.add('hidden');
      } else if (e.key >= '1' && e.key <= '7') {
        const keys = ['overzicht', 'subductie', 'openzee', 'kusthaven', 'fukushima', 'preventie', 'doorsnede'];
        setActivePreset(keys[parseInt(e.key, 10) - 1]);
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
    // 8. Initialisatie & Hoofd-animatielus
    // =========================================================================
    buildSectionNav();
    buildGlossaryFilters();
    buildSummaryModal();
    renderSectionPanel(0);
    setSeawallHigh(false);
    setTimelineProgress(0.06, false);

    // Verberg laadscherm na opbouw
    requestAnimationFrame(function () {
      dom.loadingOverlay.classList.add('fade-out');
      setTimeout(function () { dom.loadingOverlay.classList.add('hidden'); }, 350);
    });

    let lastTime = performance.now();
    let animTime = 0;

    function animate(now) {
      requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      animTime += dt;

      if (state.isPlaying) {
        const nextT = state.timelineProgress + dt * 0.036 * state.playSpeed;
        if (nextT >= 1.0) {
          setTimelineProgress(1.0, true);
          setPlaying(false);
        } else {
          setTimelineProgress(nextT, true);
        }
      }

      const t = state.timelineProgress;
      terrain.update(t, animTime);
      ocean.update(t, animTime);
      fukushima.update(t, animTime);
      coast.update(t, animTime);
      debris.update(t, animTime);
      camCtrl.update(dt);

      renderer.render(scene, camera);
      hotspots.update(window.innerWidth, window.innerHeight, state.panelCollapsed);
    }

    requestAnimationFrame(animate);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootApp);
  } else {
    bootApp();
  }
})();
