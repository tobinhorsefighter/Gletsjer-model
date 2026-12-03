/* ==========================================================================
   js/app.js — Hoofdapplicatie Aanslibbingskust 3D (La Dune du Pilat)
   Verbindt Three.js scène, zuidwestelijke belichting, atmosferische mist,
   6 interactieve hotspots met 3D-animaties, 7-fasen tijdreeks, voortgang
   (0/6 hotspots bezocht) en samenvattende infographic.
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
      console.error('Fout bij laden van Aanslibbingskust 3D:', err);
      var card = document.querySelector('#loading-overlay .loader-card');
      if (card) {
        card.innerHTML =
          '<h2>3D-leermodel kon niet starten</h2>' +
          '<p>Controleer of WebGL is ingeschakeld of ververs de pagina (Ctrl+F5).</p>';
      }
    }
  }

  window.initAanslibbingskustApp = bootApp;

  function startSimulation() {
    const N = window.DuneNoise;
    const DATA = window.DUNE_DATA;

    // =========================================================================
    // 1. Applicatiestatus (start in Fase 7 — La Dune du Pilat overzicht)
    // =========================================================================
    const state = {
      progress: 6.0,                 // 0.0 (Fase 1) .. 6.0 (Fase 7)
      targetProgress: null,
      currentPhaseIdx: 6,
      isPlaying: false,
      playSpeed: 1.0,
      hotspotsVisible: true,
      panelCollapsed: false,
      activePreset: 'overzicht',
      selectedHotspotId: null,
      visitedHotspots: new Set(),
      summaryAutoShown: false,
      pendingSummaryTimer: null
    };

    const dom = {
      canvas: document.getElementById('scene-canvas'),
      hotspotsLayer: document.getElementById('hotspots-layer'),
      loadingOverlay: document.getElementById('loading-overlay'),

      progressText: document.getElementById('progress-text'),
      progressBar: document.getElementById('progress-bar'),
      progressFill: document.getElementById('progress-fill'),
      btnOpenSummary: document.getElementById('btn-open-summary'),

      btnPlayEvolution: document.getElementById('btn-play-evolution'),
      iconPlay: document.getElementById('icon-play'),
      iconPause: document.getElementById('icon-pause'),
      playLabel: document.getElementById('play-label'),
      btnPanelPlay: document.getElementById('btn-panel-play'),
      btnGlossary: document.getElementById('btn-glossary'),
      btnToggleHotspots: document.getElementById('btn-toggle-hotspots'),

      infoPanel: document.getElementById('info-panel'),
      btnCollapsePanel: document.getElementById('btn-collapse-panel'),
      btnReopenPanel: document.getElementById('btn-reopen-panel'),
      panelTabs: document.querySelectorAll('.panel-tab'),
      tabPanes: document.querySelectorAll('.tab-pane'),

      phaseBadge: document.getElementById('phase-badge'),
      phaseTitle: document.getElementById('phase-title'),
      phaseSummary: document.getElementById('phase-summary'),
      phaseDetail: document.getElementById('phase-detail'),
      phaseEpoch: document.getElementById('phase-epoch'),
      phasePoints: document.getElementById('phase-points'),
      phaseTerms: document.getElementById('phase-terms'),

      metricHeight: document.getElementById('metric-height'),
      metricBeach: document.getElementById('metric-beach'),
      metricGrowth: document.getElementById('metric-growth'),
      metricMigration: document.getElementById('metric-migration'),

      timelineSlider: document.getElementById('timeline-slider'),
      tickButtons: document.querySelectorAll('.tick-btn'),
      speedButtons: document.querySelectorAll('.speed-btn'),
      btnPrevPhase: document.getElementById('btn-prev-phase'),
      btnNextPhase: document.getElementById('btn-next-phase'),

      hotspotList: document.getElementById('hotspot-list'),
      learningGoalsList: document.getElementById('learning-goals-list'),

      hotspotPopup: document.getElementById('hotspot-popup'),
      popupBadge: document.getElementById('popup-badge'),
      popupTitle: document.getElementById('popup-title'),
      popupQuote: document.getElementById('popup-quote'),
      popupDetail: document.getElementById('popup-detail'),
      popupProcessNote: document.getElementById('popup-process-note'),
      popupClose: document.getElementById('popup-close'),
      popupPrev: document.getElementById('popup-prev'),
      popupNext: document.getElementById('popup-next'),

      glossaryModal: document.getElementById('glossary-modal'),
      glossaryClose: document.getElementById('glossary-close'),
      glossarySearch: document.getElementById('glossary-search'),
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
    // 2. Three.js Renderer, Scène, Atmosferische Mist & Zuidwestelijk Zonlicht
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
    renderer.toneMappingExposure = 1.03;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xd5e3ee);
    // Rustige atmosferische kustmist voor grote zichtafstand met helder kustcontrast
    scene.fog = new THREE.FogExp2(0xd5e3ee, 0.00145);

    const camera = new THREE.PerspectiveCamera(
      44,
      window.innerWidth / window.innerHeight,
      0.8,
      820
    );

    // Fysiek uitgebalanceerde kustbelichting
    const hemiLight = new THREE.HemisphereLight(0xcfe4f5, 0x6b604e, 0.62);
    scene.add(hemiLight);

    // Zonlicht vanuit zuidwestelijke richting (-X = west/zee, +Z = zuid)
    // Werpt lange, rustige schaduwen over de windribbels en de steile afschuivingswand richting het bos!
    const sunLight = new THREE.DirectionalLight(0xfff1da, 1.55);
    sunLight.position.set(-135, 76, 118);
    sunLight.castShadow = true;
    const shadowRes = (window.devicePixelRatio || 1) > 1.5 ? 1024 : 2048;
    sunLight.shadow.mapSize.width = shadowRes;
    sunLight.shadow.mapSize.height = shadowRes;
    sunLight.shadow.camera.near = 25;
    sunLight.shadow.camera.far = 420;
    sunLight.shadow.camera.left = -165;
    sunLight.shadow.camera.right = 165;
    sunLight.shadow.camera.top = 165;
    sunLight.shadow.camera.bottom = -165;
    sunLight.shadow.bias = -0.00055;
    scene.add(sunLight);

    // Zachte koele invulverlichting vanuit noordoostelijke hemel
    const fillLight = new THREE.DirectionalLight(0xb9d0e2, 0.32);
    fillLight.position.set(110, 58, -110);
    scene.add(fillLight);

    // =========================================================================
    // 3. Initialisatie 3D-Wereldmodules
    // =========================================================================
    const textures = {
      sand: window.DuneTextures.createSandTextures(),
      waterBump: window.DuneTextures.createWaterBumpTexture(),
      softParticle: window.DuneTextures.createSoftParticleTexture(),
      cloud: window.DuneTextures.createCloudTexture(),
      pineBark: window.DuneTextures.createPineBarkTexture()
    };

    const terrain = new window.DuneTerrain(scene, textures);
    const ocean = new window.AtlanticOcean(scene, terrain, textures);
    const vegetation = new window.CoastalVegetation(scene, terrain, textures);
    const atmosphere = new window.CoastalAtmosphere(scene, terrain, textures);
    const processes = new window.CoastalProcesses(scene, terrain, textures);
    const camCtrl = new window.CoastalCamera(camera, dom.canvas, terrain);
    const hotspotMgr = new window.HotspotManager(dom.hotspotsLayer, camera, terrain, function (id) {
      selectHotspot(id, true);
    });

    camCtrl.onUserInteract = function () {
      setActiveCamButton(null);
    };

    camCtrl.onFlyModeChange = function (isFly) {
      dom.btnFlyMode.classList.toggle('active', isFly);
      dom.controlsHintText.textContent = isFly
        ? 'Vliegmodus actief • Sleep om rond te kijken • WASD/Pijltjes om te vliegen • Q/E voor hoogte'
        : 'Sleep om te draaien • Scroll om te zoomen • Rechtermuisknop om te pannen • WASD om te vliegen';
    };

    // =========================================================================
    // 4. UI Opbouwen: Leerdoelen, Hotspot-lijst, Samenvatting, Begrippen
    // =========================================================================
    function buildStaticUI() {
      // Leerdoelen
      dom.learningGoalsList.innerHTML = '';
      for (let i = 0; i < DATA.LEARNING_GOALS.length; i++) {
        const li = document.createElement('li');
        li.textContent = DATA.LEARNING_GOALS[i];
        dom.learningGoalsList.appendChild(li);
      }

      // Hotspotlijst in linkerpaneel
      dom.hotspotList.innerHTML = '';
      for (let i = 0; i < DATA.HOTSPOTS.length; i++) {
        const hs = DATA.HOTSPOTS[i];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'hotspot-list-item';
        btn.dataset.hotspotId = hs.id;
        btn.innerHTML =
          '<span class="hotspot-list-num">' + hs.number + '</span>' +
          '<span class="hotspot-list-info">' +
            '<span class="hotspot-list-title">' + hs.title + '</span>' +
            '<span class="hotspot-list-loc">' + hs.locationLabel + '</span>' +
          '</span>';
        btn.addEventListener('click', function () {
          selectHotspot(hs.id, true);
        });
        dom.hotspotList.appendChild(btn);
      }

      // Samenvattende infographic keten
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
          arrow.textContent = '↓';
          dom.summaryChain.appendChild(arrow);
        }
      }
      dom.summaryText.textContent = DATA.SUMMARY.text;
    }
    buildStaticUI();

    // =========================================================================
    // 5. Fasen, Meetwaarden & Tijdanimatie ('Ontwikkeling bekijken')
    // =========================================================================
    function getPhaseIndexForProgress(p) {
      return N.clamp(Math.round(p), 0, DATA.PHASES.length - 1);
    }

    function renderPhasePanel(idx) {
      const ph = DATA.PHASES[idx];
      dom.phaseBadge.textContent = ph.badge;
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
        const term = ph.terms[i];
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'term-chip';
        chip.textContent = term;
        chip.addEventListener('click', function () {
          openGlossaryWithTerm(term);
        });
        dom.phaseTerms.appendChild(chip);
      }

      dom.tickButtons.forEach(function (btn) {
        btn.classList.toggle('active', Number(btn.dataset.phase) === idx);
      });

      dom.btnPrevPhase.disabled = idx === 0;
      dom.btnNextPhase.disabled = idx === DATA.PHASES.length - 1;
    }

    function updateMetrics(p) {
      const prof = terrain.getProfileAt(0, p);
      // 1 unit ≈ 4.5 meter voor herkenbare praktijkwaarden van La Dune du Pilat
      const heightM = Math.max(2, Math.round(prof.duneHeight * 4.6));
      const beachM = Math.round((prof.duneFootSeaX - prof.shorelineX) * 4.2);
      const shoreStart = terrain.getProfileAt(0, 0).shorelineX;
      const growthM = Math.max(0, Math.round((shoreStart - prof.shorelineX) * 4.2));
      const crestStart = terrain.getProfileAt(0, 0).crestX;
      const migM = Math.max(0, Math.round((prof.crestX - crestStart) * 4.2));

      dom.metricHeight.textContent = heightM + ' m';
      dom.metricBeach.textContent = beachM + ' m';
      dom.metricGrowth.textContent = '+' + growthM + ' m';
      dom.metricMigration.textContent = migM > 0 ? migM + ' m oost' : '0 m';
    }

    function setPlaying(playing) {
      state.isPlaying = !!playing;
      dom.iconPlay.classList.toggle('hidden', state.isPlaying);
      dom.iconPause.classList.toggle('hidden', !state.isPlaying);
      dom.playLabel.textContent = state.isPlaying ? 'Pauzeren' : 'Ontwikkeling bekijken';
      dom.btnPlayEvolution.classList.toggle('playing', state.isPlaying);
      dom.btnPanelPlay.textContent = state.isPlaying ? 'Pauzeren' : 'Ontwikkeling bekijken';
    }

    function startEvolutionPlayback() {
      // Sluit eventuele open modals en keer terug naar vogelvlucht-overzicht voor heldere tijdreeks
      closeSummaryModal();
      closeHotspotPopup();
      state.targetProgress = null;
      if (state.progress >= 5.92 || state.progress < 0.01) {
        state.progress = 0.0;
        dom.timelineSlider.value = '0';
      }
      applyCameraPreset('overzicht');
      setPlaying(true);
    }

    function goToPhase(idx) {
      const clamped = N.clamp(idx, 0, DATA.PHASES.length - 1);
      setPlaying(false);
      state.targetProgress = DATA.PHASES[clamped].targetProgress;
    }

    // =========================================================================
    // 6. Hotspots, Voortgang (0/6) & Automatisch Eindscherm
    // =========================================================================
    function updateProgressUI() {
      const count = state.visitedHotspots.size;
      const total = DATA.HOTSPOTS.length;
      dom.progressText.textContent = count + '/' + total + ' hotspots bezocht';
      dom.progressBar.setAttribute('aria-valuenow', String(count));
      dom.progressFill.style.width = ((count / total) * 100) + '%';

      if (count >= total) {
        dom.btnOpenSummary.classList.remove('hidden');
      }

      // Update lijst-items in tabblad Hotspots
      const items = dom.hotspotList.querySelectorAll('.hotspot-list-item');
      items.forEach(function (el) {
        const id = el.dataset.hotspotId;
        const visited = state.visitedHotspots.has(id);
        const active = state.selectedHotspotId === id;
        el.classList.toggle('visited', visited);
        el.classList.toggle('active', active);
        const numEl = el.querySelector('.hotspot-list-num');
        const def = DATA.HOTSPOTS.find(function (h) { return h.id === id; });
        if (numEl && def) {
          numEl.textContent = visited ? '✓' : String(def.number);
        }
      });
    }

    function selectHotspot(id, flyCamera) {
      const idx = DATA.HOTSPOTS.findIndex(function (h) { return h.id === id; });
      if (idx === -1) return;
      const hs = DATA.HOTSPOTS[idx];

      // Zorg dat het landschap op de huidige La Dune du Pilat-stand staat als gebruiker in vroege fase zat
      if (state.progress < 5.5 && !state.isPlaying) {
        state.targetProgress = 6.0;
      } else if (state.isPlaying) {
        setPlaying(false);
        state.targetProgress = 6.0;
      }

      const wasAllVisited = state.visitedHotspots.size >= DATA.HOTSPOTS.length;
      state.selectedHotspotId = hs.id;
      state.visitedHotspots.add(hs.id);

      hotspotMgr.setSelected(hs.id);
      hotspotMgr.markVisited(hs.id);
      processes.setActiveHotspot(hs.id);

      // Vul uitlegvenster rechtsboven
      dom.popupBadge.textContent = 'Hotspot ' + hs.number + ' / ' + DATA.HOTSPOTS.length + ' · ' + hs.locationLabel;
      dom.popupTitle.textContent = hs.title;
      dom.popupQuote.textContent = hs.explanation;
      dom.popupDetail.textContent = hs.detail;
      dom.popupProcessNote.textContent = hs.processNote;

      dom.popupPrev.disabled = idx === 0;
      dom.popupNext.textContent = idx === DATA.HOTSPOTS.length - 1 ? 'Samenvatting →' : 'Volgende →';

      dom.hotspotPopup.classList.remove('hidden');

      if (flyCamera) {
        setActiveCamButton(null);
        camCtrl.flyToConfig(hs.camera);
      }

      updateProgressUI();

      // Wanneer alle 6 hotspots voor het eerst zijn bezocht: toon het eindscherm na een korte rustpauze
      if (!wasAllVisited && state.visitedHotspots.size >= DATA.HOTSPOTS.length && !state.summaryAutoShown) {
        state.summaryAutoShown = true;
        if (state.pendingSummaryTimer) clearTimeout(state.pendingSummaryTimer);
        state.pendingSummaryTimer = setTimeout(function () {
          openSummaryModal();
        }, 1600);
      }
    }

    function closeHotspotPopup() {
      state.selectedHotspotId = null;
      hotspotMgr.setSelected(null);
      processes.setActiveHotspot(null);
      dom.hotspotPopup.classList.add('hidden');
      updateProgressUI();
    }

    // =========================================================================
    // 7. Begrippenlijst & Samenvatting Modals
    // =========================================================================
    function renderGlossary(query) {
      const q = (query || '').trim().toLowerCase();
      const keys = Object.keys(DATA.TERMS);
      dom.glossaryList.innerHTML = '';

      for (let i = 0; i < keys.length; i++) {
        const term = keys[i];
        const entry = DATA.TERMS[term];
        if (q) {
          const hay = (term + ' ' + entry.def + ' ' + (entry.extra || '')).toLowerCase();
          if (hay.indexOf(q) === -1) continue;
        }
        const card = document.createElement('div');
        card.className = 'glossary-card';
        card.innerHTML =
          '<h3>' + term + '</h3>' +
          '<p>' + entry.def + '</p>' +
          (entry.extra ? '<p class="glossary-extra">' + entry.extra + '</p>' : '');
        dom.glossaryList.appendChild(card);
      }
    }

    function openGlossaryWithTerm(term) {
      dom.glossarySearch.value = term || '';
      renderGlossary(term || '');
      dom.glossaryModal.classList.remove('hidden');
    }

    function closeGlossaryModal() {
      dom.glossaryModal.classList.add('hidden');
    }

    function openSummaryModal() {
      if (state.pendingSummaryTimer) {
        clearTimeout(state.pendingSummaryTimer);
        state.pendingSummaryTimer = null;
      }
      dom.summaryModal.classList.remove('hidden');
    }

    function closeSummaryModal() {
      dom.summaryModal.classList.add('hidden');
    }

    // =========================================================================
    // 8. Camerapresets & Event Listeners
    // =========================================================================
    function setActiveCamButton(presetKey) {
      state.activePreset = presetKey;
      dom.camButtons.forEach(function (btn) {
        btn.classList.toggle('active', btn.dataset.preset === presetKey);
      });
    }

    function applyCameraPreset(presetKey) {
      setActiveCamButton(presetKey);
      camCtrl.applyPreset(presetKey);
    }

    dom.camButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyCameraPreset(btn.dataset.preset);
      });
    });

    dom.btnFlyMode.addEventListener('click', function () {
      camCtrl.setFlyMode(!camCtrl.flyMode);
      if (camCtrl.flyMode) setActiveCamButton(null);
    });

    dom.btnZoomIn.addEventListener('click', function () { camCtrl.zoomBy(0.82); });
    dom.btnZoomOut.addEventListener('click', function () { camCtrl.zoomBy(1.22); });

    // Topbar & tijdlijnknoppen
    dom.btnPlayEvolution.addEventListener('click', function () {
      if (state.isPlaying) {
        setPlaying(false);
      } else {
        startEvolutionPlayback();
      }
    });

    dom.btnPanelPlay.addEventListener('click', function () {
      if (state.isPlaying) {
        setPlaying(false);
      } else {
        startEvolutionPlayback();
      }
    });

    dom.btnGlossary.addEventListener('click', function () {
      openGlossaryWithTerm('');
    });

    dom.btnToggleHotspots.addEventListener('click', function () {
      state.hotspotsVisible = !state.hotspotsVisible;
      hotspotMgr.setEnabled(state.hotspotsVisible);
      dom.btnToggleHotspots.classList.toggle('active', state.hotspotsVisible);
      dom.btnToggleHotspots.setAttribute('aria-pressed', String(state.hotspotsVisible));
    });

    dom.btnOpenSummary.addEventListener('click', openSummaryModal);

    // Linkerpaneel inklappen/openen & tabs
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

    dom.panelTabs.forEach(function (tabBtn) {
      tabBtn.addEventListener('click', function () {
        const target = tabBtn.dataset.tab;
        dom.panelTabs.forEach(function (b) {
          const isAct = b === tabBtn;
          b.classList.toggle('active', isAct);
          b.setAttribute('aria-selected', String(isAct));
        });
        dom.tabPanes.forEach(function (pane) {
          pane.classList.toggle('active', pane.id === 'tab-' + target);
        });
      });
    });

    // Tijdlijn slider & ticks
    dom.timelineSlider.addEventListener('input', function () {
      setPlaying(false);
      state.targetProgress = null;
      state.progress = parseFloat(dom.timelineSlider.value);
    });

    dom.tickButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        goToPhase(Number(btn.dataset.phase));
      });
    });

    dom.speedButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.playSpeed = parseFloat(btn.dataset.speed) || 1.0;
        dom.speedButtons.forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
      });
    });

    dom.btnPrevPhase.addEventListener('click', function () {
      goToPhase(state.currentPhaseIdx - 1);
    });
    dom.btnNextPhase.addEventListener('click', function () {
      goToPhase(state.currentPhaseIdx + 1);
    });

    // Hotspot popup acties
    dom.popupClose.addEventListener('click', closeHotspotPopup);
    dom.popupPrev.addEventListener('click', function () {
      const idx = DATA.HOTSPOTS.findIndex(function (h) { return h.id === state.selectedHotspotId; });
      if (idx > 0) selectHotspot(DATA.HOTSPOTS[idx - 1].id, true);
    });
    dom.popupNext.addEventListener('click', function () {
      const idx = DATA.HOTSPOTS.findIndex(function (h) { return h.id === state.selectedHotspotId; });
      if (idx >= 0 && idx < DATA.HOTSPOTS.length - 1) {
        selectHotspot(DATA.HOTSPOTS[idx + 1].id, true);
      } else {
        openSummaryModal();
      }
    });

    // Modals sluiten
    dom.glossaryClose.addEventListener('click', closeGlossaryModal);
    dom.glossaryModal.addEventListener('click', function (e) {
      if (e.target === dom.glossaryModal) closeGlossaryModal();
    });
    dom.glossarySearch.addEventListener('input', function () {
      renderGlossary(dom.glossarySearch.value);
    });

    dom.summaryClose.addEventListener('click', closeSummaryModal);
    dom.btnSummaryContinue.addEventListener('click', closeSummaryModal);
    dom.btnSummaryEvolution.addEventListener('click', function () {
      startEvolutionPlayback();
    });
    dom.summaryModal.addEventListener('click', function (e) {
      if (e.target === dom.summaryModal) closeSummaryModal();
    });

    // Sneltoetsen (1-6 voor camerapresets, F voor vliegen, Spatie voor afspelen, I voor paneel, H voor hotspots, Esc)
    window.addEventListener('keydown', function (e) {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      const presetOrder = ['overzicht', 'strand', 'duinvoet', 'duintop', 'bosrand', 'zeezijde'];
      if (e.key >= '1' && e.key <= '6') {
        applyCameraPreset(presetOrder[Number(e.key) - 1]);
      } else if (e.key === 'f' || e.key === 'F') {
        camCtrl.setFlyMode(!camCtrl.flyMode);
      } else if (e.key === 'i' || e.key === 'I') {
        if (state.panelCollapsed) {
          dom.btnReopenPanel.click();
        } else {
          dom.btnCollapsePanel.click();
        }
      } else if (e.key === 'h' || e.key === 'H') {
        dom.btnToggleHotspots.click();
      } else if (e.code === 'Space') {
        e.preventDefault();
        dom.btnPlayEvolution.click();
      } else if (e.key === 'Escape') {
        closeGlossaryModal();
        closeSummaryModal();
        closeHotspotPopup();
      }
    });

    // Resize
    window.addEventListener('resize', function () {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Initiële UI-status
    renderPhasePanel(state.currentPhaseIdx);
    updateMetrics(state.progress);
    updateProgressUI();

    // =========================================================================
    // 9. Animatielus (60 FPS)
    // =========================================================================
    let lastTime = performance.now();
    let frameCount = 0;

    function animate(now) {
      requestAnimationFrame(animate);

      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;

      // Tijdreeks vloeiend afspelen (Fase 1 -> Fase 7 in ca. 22 sec bij 1x snelheid)
      if (state.isPlaying) {
        state.progress += dt * 0.28 * state.playSpeed;
        if (state.progress >= 6.0) {
          state.progress = 6.0;
          setPlaying(false);
        }
        dom.timelineSlider.value = state.progress.toFixed(3);
      } else if (state.targetProgress !== null) {
        const diff = state.targetProgress - state.progress;
        if (Math.abs(diff) < 0.005) {
          state.progress = state.targetProgress;
          state.targetProgress = null;
        } else {
          state.progress += diff * (1.0 - Math.exp(-4.5 * dt));
        }
        dom.timelineSlider.value = state.progress.toFixed(3);
      }

      const phaseIdx = getPhaseIndexForProgress(state.progress);
      if (phaseIdx !== state.currentPhaseIdx) {
        state.currentPhaseIdx = phaseIdx;
        renderPhasePanel(phaseIdx);
      }
      if ((frameCount % 6) === 0) {
        updateMetrics(state.progress);
      }

      // Update alle 3D-wereldsystemen
      terrain.update(state.progress);
      ocean.update(dt, state.progress);
      vegetation.update(dt, state.progress);
      atmosphere.update(dt, state.progress);
      processes.update(dt, state.progress, state.isPlaying);
      camCtrl.update(dt, state.progress);

      renderer.render(scene, camera);

      // Projecteer 3D-hotspots na camera-update
      hotspotMgr.update(state.progress, window.innerWidth, window.innerHeight);

      if (frameCount === 3 && dom.loadingOverlay) {
        dom.loadingOverlay.classList.add('fade-out');
        setTimeout(function () {
          if (dom.loadingOverlay) dom.loadingOverlay.style.display = 'none';
        }, 480);
      }
      frameCount++;
    }

    requestAnimationFrame(animate);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      if (!window.__waitForThree) bootApp();
    });
  } else if (!window.__waitForThree) {
    bootApp();
  }
})();
