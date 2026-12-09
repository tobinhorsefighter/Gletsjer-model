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
      selectedHotspotId: null
    };

    const dom = {
      canvas: document.getElementById('scene-canvas'),
      hotspotsLayer: document.getElementById('hotspots-layer'),
      loadingOverlay: document.getElementById('loading-overlay'),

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
      popupTitle: document.getElementById('popup-title'),
      popupText: document.getElementById('popup-text'),
      popupPhotoWrap: document.getElementById('popup-photo-wrap'),
      popupPhotoBtn: document.getElementById('popup-photo-btn'),
      popupPhotoImg: document.getElementById('popup-photo-img'),
      popupDetails: document.getElementById('popup-details'),
      popupClose: document.getElementById('popup-close'),

      photoLightbox: document.getElementById('photo-lightbox'),
      lightboxTitle: document.getElementById('lightbox-title'),
      lightboxImg: document.getElementById('lightbox-img'),
      lightboxClose: document.getElementById('lightbox-close'),

      glossaryModal: document.getElementById('glossary-modal'),
      glossaryClose: document.getElementById('glossary-close'),
      glossaryCount: document.getElementById('glossary-count'),
      glossarySearch: document.getElementById('glossary-search'),
      glossaryLevelFilters: document.getElementById('glossary-level-filters'),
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
      // Exact als in het gletsjermodel: klikken op een 3D-kopje opent/sluit de uitleg zonder de camera weg te trekken
      toggleHotspot(id, false);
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
          '<span class="hotspot-list-dot" aria-hidden="true"></span>' +
          '<span class="hotspot-list-info">' +
            '<span class="hotspot-list-title">' + hs.title + '</span>' +
            '<span class="hotspot-list-loc">' + hs.locationLabel + '</span>' +
          '</span>';
        btn.addEventListener('click', function () {
          toggleHotspot(hs.id, true);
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
    // 6. Hotspots (identiek aan GletsjerSim 3D: toggle open/sluiten)
    // =========================================================================
    function syncHotspotListUI() {
      const items = dom.hotspotList.querySelectorAll('.hotspot-list-item');
      items.forEach(function (el) {
        const id = el.dataset.hotspotId;
        el.classList.toggle('active', state.selectedHotspotId === id);
      });
    }

    function toggleHotspot(id, flyCamera) {
      if (state.selectedHotspotId === id) {
        closeHotspotPopup();
        return;
      }

      const hs = DATA.HOTSPOTS.find(function (h) { return h.id === id; });
      if (!hs) return;

      state.selectedHotspotId = hs.id;
      hotspotMgr.setSelected(hs.id);
      processes.setActiveHotspot(hs.id);

      dom.popupTitle.textContent = hs.title;
      dom.popupText.textContent = hs.explanation;
      dom.popupDetails.textContent = hs.detail || '';
      if (dom.popupPhotoWrap && dom.popupPhotoImg) {
        if (hs.image) {
          dom.popupPhotoImg.src = hs.image;
          dom.popupPhotoImg.alt = hs.title;
          dom.popupPhotoWrap.classList.remove('hidden');
        } else {
          dom.popupPhotoWrap.classList.add('hidden');
          dom.popupPhotoImg.removeAttribute('src');
        }
      }
      dom.hotspotPopup.classList.remove('hidden');

      if (flyCamera && hs.camera) {
        setActiveCamButton(null);
        camCtrl.flyToConfig(hs.camera);
      }

      syncHotspotListUI();
    }

    function closeHotspotPopup() {
      state.selectedHotspotId = null;
      hotspotMgr.setSelected(null);
      processes.setActiveHotspot(null);
      dom.hotspotPopup.classList.add('hidden');
      if (dom.popupPhotoWrap) dom.popupPhotoWrap.classList.add('hidden');
      syncHotspotListUI();
    }

    function openLightbox(title, imgSrc) {
      if (!dom.photoLightbox || !dom.lightboxImg || !imgSrc) return;
      dom.lightboxTitle.textContent = title || '';
      dom.lightboxImg.src = imgSrc;
      dom.lightboxImg.alt = title || '';
      dom.photoLightbox.classList.remove('hidden');
    }

    function closeLightbox() {
      if (dom.photoLightbox) dom.photoLightbox.classList.add('hidden');
    }

    // =========================================================================
    // 7. Begrippenlijst & Samenvatting Modals
    // =========================================================================
    let glossaryLevelFilter = 'all';

    function renderGlossary(query) {
      const q = (query !== undefined ? query : dom.glossarySearch.value || '').trim().toLowerCase();
      const keys = Object.keys(DATA.TERMS);
      dom.glossaryList.innerHTML = '';
      let shown = 0;

      for (let i = 0; i < keys.length; i++) {
        const term = keys[i];
        const entry = DATA.TERMS[term];
        const level = entry.level || 'onderbouw';

        if (glossaryLevelFilter !== 'all' && level !== glossaryLevelFilter) {
          continue;
        }
        if (q) {
          const hay = (term + ' ' + entry.def + ' ' + (entry.extra || '') + ' ' + level).toLowerCase();
          if (hay.indexOf(q) === -1) continue;
        }
        shown++;
        const levelLabel = level === 'bovenbouw' ? 'Bovenbouw' : 'Onderbouw';
        const card = document.createElement('div');
        card.className = 'glossary-card';
        card.innerHTML =
          '<div class="glossary-card-head">' +
            '<h3>' + term + '</h3>' +
            '<span class="glossary-level-tag level-' + level + '">' + levelLabel + '</span>' +
          '</div>' +
          '<p>' + entry.def + '</p>' +
          (entry.image
            ? '<button type="button" class="real-photo-btn glossary-photo-btn" title="Klik om de afbeelding te vergroten">' +
                '<img src="' + entry.image + '" alt="' + term + '" />' +
              '</button>'
            : '') +
          (entry.extra ? '<p class="glossary-extra">' + entry.extra + '</p>' : '');
        if (entry.image) {
          const photoBtn = card.querySelector('.glossary-photo-btn');
          if (photoBtn) {
            photoBtn.addEventListener('click', function () {
              openLightbox(term, entry.image);
            });
          }
        }
        dom.glossaryList.appendChild(card);
      }

      if (dom.glossaryCount) {
        dom.glossaryCount.textContent = 'Begrippenlijst · ' + shown + ' van ' + keys.length + ' begrippen';
      }
      if (shown === 0) {
        dom.glossaryList.innerHTML = '<div class="glossary-empty">Geen begrippen gevonden voor deze combinatie van filters.</div>';
      }
    }

    function openGlossaryWithTerm(term) {
      if (term) {
        glossaryLevelFilter = 'all';
        if (dom.glossaryLevelFilters) {
          dom.glossaryLevelFilters.querySelectorAll('.glossary-level-btn').forEach(function (b) {
            b.classList.toggle('is-active', b.dataset.level === 'all');
          });
        }
      }
      dom.glossarySearch.value = term || '';
      renderGlossary(term || '');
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
      if (!state.hotspotsVisible) closeHotspotPopup();
      dom.btnToggleHotspots.classList.toggle('active', state.hotspotsVisible);
      dom.btnToggleHotspots.setAttribute('aria-pressed', String(state.hotspotsVisible));
    });

    if (dom.btnOpenSummary) {
      dom.btnOpenSummary.addEventListener('click', openSummaryModal);
    }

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

    // Hotspot popup sluiten & lightbox
    dom.popupClose.addEventListener('click', closeHotspotPopup);
    if (dom.popupPhotoBtn) {
      dom.popupPhotoBtn.addEventListener('click', function () {
        if (dom.popupPhotoImg && dom.popupPhotoImg.src) {
          openLightbox(dom.popupTitle.textContent, dom.popupPhotoImg.src);
        }
      });
    }
    if (dom.lightboxClose) dom.lightboxClose.addEventListener('click', closeLightbox);
    if (dom.photoLightbox) {
      dom.photoLightbox.addEventListener('click', function (e) {
        if (e.target === dom.photoLightbox) closeLightbox();
      });
    }

    // Modals sluiten
    dom.glossaryClose.addEventListener('click', closeGlossaryModal);
    dom.glossaryModal.addEventListener('click', function (e) {
      if (e.target === dom.glossaryModal) closeGlossaryModal();
    });
    dom.glossarySearch.addEventListener('input', function () {
      renderGlossary(dom.glossarySearch.value);
    });
    if (dom.glossaryLevelFilters) {
      dom.glossaryLevelFilters.addEventListener('click', function (e) {
        const btn = e.target.closest('.glossary-level-btn');
        if (!btn) return;
        glossaryLevelFilter = btn.dataset.level;
        dom.glossaryLevelFilters.querySelectorAll('.glossary-level-btn').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        renderGlossary(dom.glossarySearch.value);
      });
    }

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
        closeLightbox();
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
    syncHotspotListUI();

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
