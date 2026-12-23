/* ==========================================================================
   js/app.js — Hoofdapplicatie Stroomgebied van de Rijn 3D (Alpen -> Noordzee)
   Volledige UI & interactie identiek aan GletsjerSim 3D, Afbraakkust 3D &
   Aanslibbingskust 3D: genummerde onderdeeltabs, museum-uitlegpaneel,
   3D-labels, begrippenlijst met niveau/onderdeel-filters, rivierreis en regime.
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
      console.error('Fout bij laden van Stroomgebied van de Rijn 3D:', err);
      var card = document.querySelector('#loading-overlay .loader-card');
      if (card) {
        card.innerHTML =
          '<h2>3D-leermodel kon niet starten</h2>' +
          '<p>Controleer of WebGL is ingeschakeld of ververs de pagina (Ctrl+F5).</p>';
      }
    }
  }

  window.initRhineBasinApp = bootApp;

  function startSimulation() {
    const N = window.RiverNoise;
    const DATA = window.RHINE_DATA;

    // =========================================================================
    // 1. Applicatiestatus
    // =========================================================================
    const state = {
      currentSectionIdx: 0,
      riverProgress: 0.02,      // 0.0 (Alpen bron) .. 1.0 (Noordzee delta)
      monthFloat: 5.0,          // 0 (Jan) .. 11 (Dec), start in Juni
      channelized: false,       // false = natuurlijke delta, true = gekanaliseerde benedenloop
      isPlayingJourney: false,
      playSpeed: 1.0,
      hotspotsVisible: true,
      zonesVisible: true,
      panelCollapsed: false,
      activePreset: 'overzicht',
      selectedHotspotId: null,
      showBeacon: false
    };

    const dom = {
      canvas: document.getElementById('scene-canvas'),
      hotspotsLayer: document.getElementById('hotspots-layer'),
      zoneBannersLayer: document.getElementById('zone-banners-layer'),
      loadingOverlay: document.getElementById('loading-overlay'),

      sectionNav: document.getElementById('section-nav'),
      btnGlossary: document.getElementById('btn-glossary'),
      btnPlayJourney: document.getElementById('btn-play-journey'),
      iconPlay: document.getElementById('icon-play'),
      iconPause: document.getElementById('icon-pause'),
      playLabel: document.getElementById('play-label'),
      btnToggleZones: document.getElementById('btn-toggle-zones'),
      btnOpenSummary: document.getElementById('btn-open-summary'),
      btnToggleHotspots: document.getElementById('btn-toggle-hotspots'),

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

      metricElev: document.getElementById('metric-elev'),
      metricSlope: document.getElementById('metric-slope'),
      metricSpeed: document.getElementById('metric-speed'),
      metricProcess: document.getElementById('metric-process'),
      metricSediment: document.getElementById('metric-sediment'),

      channelControlBox: document.getElementById('channel-control-box'),
      channelModeBadge: document.getElementById('channel-mode-badge'),
      btnModeNatural: document.getElementById('btn-mode-natural'),
      btnModeChannelized: document.getElementById('btn-mode-channelized'),
      channelEffectsCard: document.getElementById('channel-effects-card'),
      btnBarChannelized: document.getElementById('btn-bar-channelized'),

      riverSlider: document.getElementById('river-slider'),
      riverZoneReadout: document.getElementById('river-zone-readout'),
      profileCursorLine: document.getElementById('profile-cursor-line'),
      profileCursorDot: document.getElementById('profile-cursor-dot'),
      tickButtons: document.querySelectorAll('#river-ticks .tick-btn'),
      speedButtons: document.querySelectorAll('.speed-btn'),
      btnPanelPlay: document.getElementById('btn-panel-play'),

      seasonSlider: document.getElementById('season-slider'),
      seasonReadout: document.getElementById('season-readout'),
      barMelt: document.getElementById('bar-melt'),
      barRain: document.getElementById('bar-rain'),
      seasonNote: document.getElementById('season-note'),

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
      glossaryCount: document.getElementById('glossary-count'),
      glossarySearch: document.getElementById('glossary-search'),
      glossaryLevelFilters: document.getElementById('glossary-level-filters'),
      glossaryFilters: document.getElementById('glossary-filters'),
      glossaryList: document.getElementById('glossary-list'),

      summaryModal: document.getElementById('summary-modal'),
      summaryClose: document.getElementById('summary-close'),
      summaryZones: document.getElementById('summary-zones'),
      summaryText: document.getElementById('summary-text'),
      btnSummaryJourney: document.getElementById('btn-summary-journey'),
      btnSummaryContinue: document.getElementById('btn-summary-continue'),

      camButtons: document.querySelectorAll('.cam-btn[data-preset]'),
      btnFlyMode: document.getElementById('btn-fly-mode'),
      btnZoomIn: document.getElementById('btn-zoom-in'),
      btnZoomOut: document.getElementById('btn-zoom-out'),
      controlsHintText: document.getElementById('controls-hint-text')
    };

    // =========================================================================
    // 2. Three.js Renderer, Scène, Museum-Studiosfeer & Zonlicht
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

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xebe7dc); // Warm gebroken-wit atlassfeer zoals riviersystemen-maquette
    scene.fog = new THREE.FogExp2(0xebe7dc, 0.00085);

    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 1.0, 1200);

    const hemiLight = new THREE.HemisphereLight(0xedf4fb, 0x736957, 0.72);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff5e4, 1.48);
    sunLight.position.set(-115, 165, 130);
    sunLight.castShadow = true;
    const shadowRes = (window.devicePixelRatio || 1) > 1.5 ? 1024 : 2048;
    sunLight.shadow.mapSize.width = shadowRes;
    sunLight.shadow.mapSize.height = shadowRes;
    sunLight.shadow.camera.near = 40;
    sunLight.shadow.camera.far = 520;
    sunLight.shadow.camera.left = -185;
    sunLight.shadow.camera.right = 185;
    sunLight.shadow.camera.top = 155;
    sunLight.shadow.camera.bottom = -155;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0xc2d8eb, 0.36);
    fillLight.position.set(140, 85, -135);
    scene.add(fillLight);

    // =========================================================================
    // 3. Initialisatie 3D-Wereldmodules
    // =========================================================================
    const textures = {
      terrainBump: window.RiverTextures.createTerrainBumpTexture(),
      terrainDetail: window.RiverTextures.createTerrainDetailTexture(),
      strata: window.RiverTextures.createStrataTextures(),
      waterBump: window.RiverTextures.createWaterBumpTexture(),
      softParticle: window.RiverTextures.createSoftParticleTexture(),
      cloud: window.RiverTextures.createCloudTexture()
    };

    const terrain = new window.RhineTerrain(scene, textures);
    const riverWater = new window.RhineWaterSystem(scene, terrain, textures);
    const landscape = new window.RhineLandscape(scene, terrain, textures);
    const processes = new window.RhineProcesses(scene, terrain, textures);
    const camCtrl = new window.RhineCamera(camera, dom.canvas, terrain);
    const hotspotMgr = new window.HotspotManager(
      dom.hotspotsLayer,
      dom.zoneBannersLayer,
      camera,
      terrain,
      function (id) {
        toggleHotspot(id, false);
      },
      function (sectionIdx) {
        selectSection(sectionIdx);
      }
    );

    camCtrl.onUserInteract = function () {
      setActiveCamButton(null);
      if (state.isPlayingJourney) {
        setJourneyPlaying(false);
      }
    };

    camCtrl.onFlyModeChange = function (isFly) {
      dom.btnFlyMode.classList.toggle('active', isFly);
      dom.controlsHintText.textContent = isFly
        ? 'Vliegmodus actief • Sleep om rond te kijken • WASD/Pijltjes om te vliegen • Q/E voor hoogte'
        : 'Sleep om te draaien • Scroll om te zoomen • Rechtermuisknop om te pannen • WASD om te vliegen';
    };

    if (window.GeoDraw3D) {
      window.GeoDraw3D.create({
        scene: scene,
        camera: camera,
        canvas: dom.canvas,
        renderer: renderer,
        toggleBtn: document.getElementById('btn-draw-3d'),
        fallbackDistance: 165
      });
    }

    // =========================================================================
    // 4. Bovenste Onderdeeltabs (#section-nav) & Statische UI
    // =========================================================================
    const navPills = [];

    function buildTopNavTabs() {
      dom.sectionNav.innerHTML = '';
      for (let i = 0; i < DATA.SECTIONS.length; i++) {
        const sec = DATA.SECTIONS[i];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sec-pill';
        btn.dataset.sectionIdx = String(i);
        btn.innerHTML =
          '<span class="sec-num">' + (i + 1) + '</span>' +
          '<span>' + sec.shortLabel + '</span>';

        btn.addEventListener('click', function () {
          selectSection(i);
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

      // Samenvatting vergelijkingskaarten (Bovenloop / Middenloop / Benedenloop)
      dom.summaryZones.innerHTML = '';
      const cardClasses = ['card-boven', 'card-midden', 'card-beneden'];
      for (let i = 0; i < DATA.SUMMARY.zones.length; i++) {
        const z = DATA.SUMMARY.zones[i];
        const card = document.createElement('article');
        card.className = 'zone-summary-card ' + cardClasses[i];
        card.innerHTML =
          '<div class="zone-summary-head">' +
            '<h3>' + z.title + '</h3>' +
            '<span class="zone-summary-km">' + z.km + '</span>' +
          '</div>' +
          '<div class="zone-summary-grid">' +
            '<div><strong>Verhang:</strong> ' + z.slope + '</div>' +
            '<div><strong>Snelheid:</strong> ' + z.speed + '</div>' +
            '<div><strong>Proces:</strong> ' + z.process + '</div>' +
            '<div><strong>Sediment:</strong> ' + z.sediment + '</div>' +
            '<div style="grid-column: 1 / -1"><strong>Vormen:</strong> ' + z.forms + '</div>' +
          '</div>';
        dom.summaryZones.appendChild(card);
      }
      dom.summaryText.textContent = DATA.SUMMARY.text;
    }
    buildStaticUI();

    // =========================================================================
    // 5. Onderdelen, Meetwaarden, Lengteprofiel & Seizoensregime
    // =========================================================================
    function renderCurrentSectionText() {
      const sec = DATA.SECTIONS[state.currentSectionIdx];
      const useChText = state.channelized && sec.channelized;
      const src = useChText ? sec.channelized : sec;

      dom.phaseBadge.textContent = src.badge || sec.badge;
      dom.phaseTitle.textContent = src.title || sec.title;
      dom.phaseSummary.textContent = src.summary;
      dom.phaseDetail.textContent = src.detail;

      dom.phasePoints.innerHTML = '';
      for (let i = 0; i < src.points.length; i++) {
        const li = document.createElement('li');
        li.textContent = src.points[i];
        dom.phasePoints.appendChild(li);
      }

      dom.phaseTerms.innerHTML = '';
      for (let i = 0; i < src.terms.length; i++) {
        const term = src.terms[i];
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'term-chip';
        chip.textContent = term;
        chip.addEventListener('click', function () {
          openGlossaryWithTerm(term);
        });
        dom.phaseTerms.appendChild(chip);
      }
    }

    function setChannelized(flag, focusBenedenloop) {
      const next = !!flag;
      state.channelized = next;

      terrain.setChannelized(next);
      riverWater.setChannelized(next);
      landscape.setChannelized(next);
      hotspotMgr.setChannelized(next);

      if (dom.channelControlBox) dom.channelControlBox.classList.toggle('is-channelized', next);
      if (dom.channelModeBadge) dom.channelModeBadge.textContent = next ? 'Gekanaliseerd' : 'Natuurlijke delta';
      if (dom.btnModeNatural) {
        dom.btnModeNatural.classList.toggle('active', !next);
        dom.btnModeNatural.setAttribute('aria-pressed', String(!next));
      }
      if (dom.btnModeChannelized) {
        dom.btnModeChannelized.classList.toggle('active', next);
        dom.btnModeChannelized.setAttribute('aria-pressed', String(next));
      }
      if (dom.btnBarChannelized) {
        dom.btnBarChannelized.classList.toggle('active', next);
      }
      if (dom.channelEffectsCard) {
        dom.channelEffectsCard.classList.toggle('hidden', !next);
      }

      // Sluit hotspot-popup als het open label alleen bij de andere modus hoort
      if (state.selectedHotspotId) {
        const hs = DATA.HOTSPOTS.find(function (h) { return h.id === state.selectedHotspotId; });
        if (hs && ((hs.mode === 'natural' && next) || (hs.mode === 'channelized' && !next))) {
          closeHotspotPopup();
        }
      }

      if (focusBenedenloop && state.currentSectionIdx !== 3) {
        selectSection(3);
      } else {
        renderCurrentSectionText();
        updateRiverMetricsUI();
      }
    }

    function selectSection(idx) {
      const clamped = N.clamp(idx, 0, DATA.SECTIONS.length - 1);
      setJourneyPlaying(false);
      state.currentSectionIdx = clamped;
      const sec = DATA.SECTIONS[clamped];

      renderCurrentSectionText();

      for (let i = 0; i < navPills.length; i++) {
        navPills[i].classList.toggle('active', i === clamped);
      }

      dom.btnPrevPhase.disabled = clamped === 0;
      dom.btnNextPhase.disabled = clamped === DATA.SECTIONS.length - 1;

      // Zone highlight & camera preset
      processes.setActiveZone(sec.zoneKey);
      hotspotMgr.setActiveZone(sec.zoneKey);

      if (sec.cameraPreset) {
        applyCameraPreset(sec.cameraPreset);
      }

      // Synchroniseer riviertraject-positie bij wisselen onderdeel
      state.riverProgress = sec.targetProgress;
      state.showBeacon = clamped === 4; // Toon baken direct in Lengteprofiel
      dom.riverSlider.value = state.riverProgress.toFixed(3);
      updateRiverMetricsUI();
    }

    function updateRiverMetricsUI() {
      const m = terrain.getMetricsAtProgress(state.riverProgress, state.monthFloat);
      dom.metricElev.textContent = m.elevM.toLocaleString('nl-NL') + ' m · km ' + m.km;
      dom.metricSlope.textContent = m.slopeStr;
      dom.metricSpeed.textContent = m.speedStr;
      dom.metricProcess.textContent = m.processLabel;
      dom.metricSediment.textContent = m.sedimentLabel;
      dom.riverZoneReadout.textContent = m.zoneName;

      // Update SVG lengteprofiel-indicator
      const t = N.clamp(state.riverProgress, 0, 1);
      const cx = N.lerp(4, 296, t);
      const cy = 54 - 46 * Math.pow(1 - t, 3.1);
      if (dom.profileCursorLine && dom.profileCursorDot) {
        dom.profileCursorLine.setAttribute('x1', cx.toFixed(1));
        dom.profileCursorLine.setAttribute('x2', cx.toFixed(1));
        dom.profileCursorLine.setAttribute('y1', cy.toFixed(1));
        dom.profileCursorDot.setAttribute('cx', cx.toFixed(1));
        dom.profileCursorDot.setAttribute('cy', cy.toFixed(1));
      }

      // Markeer dichtstbijzijnde tick-knop
      let bestBtn = null;
      let bestDiff = 99;
      dom.tickButtons.forEach(function (btn) {
        const diff = Math.abs(parseFloat(btn.dataset.progress) - t);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestBtn = btn;
        }
      });
      dom.tickButtons.forEach(function (btn) {
        btn.classList.toggle('active', btn === bestBtn);
      });
    }

    function updateSeasonUI() {
      const mf = ((state.monthFloat % 12) + 12) % 12;
      const i0 = Math.floor(mf);
      const i1 = (i0 + 1) % 12;
      const frac = mf - i0;
      const m0 = DATA.MONTHS[i0];
      const m1 = DATA.MONTHS[i1];

      const displayMonth = frac < 0.5 ? m0 : m1;
      const discharge = Math.round(N.lerp(m0.discharge, m1.discharge, frac));
      const meltPct = Math.round(N.lerp(m0.meltFactor, m1.meltFactor, frac) * 100);
      const rainPct = Math.round(N.lerp(m0.rainFactor, m1.rainFactor, frac) * 100);

      dom.seasonReadout.textContent = displayMonth.name + ' · ' + discharge.toLocaleString('nl-NL') + ' m³/s';
      dom.barMelt.style.width = meltPct + '%';
      dom.barRain.style.width = rainPct + '%';
      dom.seasonNote.textContent = displayMonth.note;

      terrain.updateSeason(state.monthFloat);
    }

    function setJourneyPlaying(playing) {
      state.isPlayingJourney = !!playing;
      dom.iconPlay.classList.toggle('hidden', state.isPlayingJourney);
      dom.iconPause.classList.toggle('hidden', !state.isPlayingJourney);
      dom.playLabel.textContent = state.isPlayingJourney ? 'Pauze' : 'Volg Rijn';
      dom.btnPlayJourney.classList.toggle('playing', state.isPlayingJourney);
      dom.btnPanelPlay.textContent = state.isPlayingJourney ? 'Pauzeren' : 'Reis langs de Rijn';
      dom.btnPanelPlay.classList.toggle('active', state.isPlayingJourney);
      if (state.isPlayingJourney) {
        state.showBeacon = true;
      }
    }

    function startRiverJourney() {
      closeSummaryModal();
      closeHotspotPopup();
      if (state.riverProgress >= 0.96) {
        state.riverProgress = 0.0;
        dom.riverSlider.value = '0';
      }
      setActiveCamButton(null);
      setJourneyPlaying(true);
    }

    // =========================================================================
    // 6. Hotspots Popup
    // =========================================================================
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
      dom.popupLocation.textContent = hs.locationLabel || '';
      dom.popupText.textContent = hs.explanation;
      dom.popupDetails.textContent = hs.detail || '';
      dom.popupTermBtn.dataset.termKey = hs.termKey || hs.title;
      dom.hotspotPopup.classList.remove('hidden');

      if (flyCamera && hs.camera) {
        setActiveCamButton(null);
        camCtrl.flyToConfig(hs.camera);
      }
    }

    function closeHotspotPopup() {
      state.selectedHotspotId = null;
      hotspotMgr.setSelected(null);
      processes.setActiveHotspot(null);
      dom.hotspotPopup.classList.add('hidden');
    }

    // =========================================================================
    // 7. Begrippenlijst Modal (identiek aan GletsjerSim 3D & Aanslibbingskust 3D)
    // =========================================================================
    let glossaryLevelFilter = 'all';
    let glossarySectionFilter = 'all';

    function renderGlossarySectionFilters() {
      if (!dom.glossaryFilters) return;
      const totalKeys = Object.keys(DATA.TERMS).length;
      dom.glossaryFilters.innerHTML = '';

      const allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = 'glossary-filter-btn' + (glossarySectionFilter === 'all' ? ' is-active' : '');
      allBtn.textContent = 'Alle (' + totalKeys + ')';
      allBtn.addEventListener('click', function () {
        glossarySectionFilter = 'all';
        renderGlossarySectionFilters();
        renderGlossary();
      });
      dom.glossaryFilters.appendChild(allBtn);

      for (let i = 0; i < DATA.SECTIONS.length; i++) {
        const sec = DATA.SECTIONS[i];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'glossary-filter-btn' + (glossarySectionFilter === i ? ' is-active' : '');
        btn.textContent = (i + 1) + ' ' + sec.shortLabel;
        btn.addEventListener('click', function () {
          glossarySectionFilter = i;
          renderGlossarySectionFilters();
          renderGlossary();
        });
        dom.glossaryFilters.appendChild(btn);
      }
    }

    function renderGlossary(query) {
      const q = (query !== undefined ? query : dom.glossarySearch.value || '').trim().toLowerCase();
      const keys = Object.keys(DATA.TERMS);
      dom.glossaryList.innerHTML = '';
      let shown = 0;

      for (let i = 0; i < keys.length; i++) {
        const term = keys[i];
        const entry = DATA.TERMS[term];
        const level = entry.level || 'onderbouw';
        const secIdx = typeof entry.section === 'number' ? entry.section : 0;
        const secObj = DATA.SECTIONS[secIdx] || DATA.SECTIONS[0];

        if (glossaryLevelFilter !== 'all' && level !== glossaryLevelFilter) continue;
        if (glossarySectionFilter !== 'all' && secIdx !== glossarySectionFilter) continue;
        if (q) {
          const hay = (term + ' ' + entry.def + ' ' + (entry.extra || '') + ' ' + level + ' ' + secObj.shortLabel).toLowerCase();
          if (hay.indexOf(q) === -1) continue;
        }

        shown++;
        const levelLabel = level === 'bovenbouw' ? 'Bovenbouw' : 'Onderbouw';
        const card = document.createElement('article');
        card.className = 'glossary-item';
        card.innerHTML =
          '<div class="glossary-item-head">' +
            '<h3 class="glossary-term">' + term + '</h3>' +
            '<div class="glossary-item-tags">' +
              '<span class="glossary-level-tag level-' + level + '">' + levelLabel + '</span>' +
              '<span class="glossary-sec-tag">' + (secIdx + 1) + ' &middot; ' + secObj.shortLabel + '</span>' +
            '</div>' +
          '</div>' +
          '<p class="glossary-def">' + entry.def + '</p>' +
          (entry.extra ? '<p class="glossary-extra">' + entry.extra + '</p>' : '') +
          '<div class="glossary-item-foot">' +
            '<span class="metric-label">Onderdeel ' + (secIdx + 1) + ' / ' + DATA.SECTIONS.length + '</span>' +
            '<button type="button" class="glossary-jump-btn">Bekijk in 3D &rarr;</button>' +
          '</div>';

        const jumpBtn = card.querySelector('.glossary-jump-btn');
        if (jumpBtn) {
          jumpBtn.addEventListener('click', function () {
            closeGlossaryModal();
            if (entry.requiresChannelized) {
              setChannelized(true, false);
            } else if (entry.hotspotId === 'splitsing' || entry.hotspotId === 'uiterwaard' || entry.hotspotId === 'delta' || entry.hotspotId === 'sedimentpluim') {
              setChannelized(false, false);
            }
            selectSection(secIdx);
            if (entry.hotspotId) {
              if (state.selectedHotspotId !== entry.hotspotId) {
                toggleHotspot(entry.hotspotId, true);
              }
            }
          });
        }

        dom.glossaryList.appendChild(card);
      }

      if (dom.glossaryCount) {
        dom.glossaryCount.textContent = shown + ' van ' + keys.length + ' begrippen · ' + DATA.SECTIONS.length + ' onderdelen';
      }
      if (shown === 0) {
        dom.glossaryList.innerHTML = '<div class="glossary-empty">Geen begrippen gevonden voor deze combinatie van filters.</div>';
      }
    }

    function openGlossaryWithTerm(term) {
      if (term) {
        glossaryLevelFilter = 'all';
        glossarySectionFilter = 'all';
        if (dom.glossaryLevelFilters) {
          dom.glossaryLevelFilters.querySelectorAll('.glossary-level-btn').forEach(function (b) {
            b.classList.toggle('is-active', b.dataset.level === 'all');
          });
        }
      }
      dom.glossarySearch.value = term || '';
      renderGlossarySectionFilters();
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
        setJourneyPlaying(false);
        applyCameraPreset(btn.dataset.preset);
      });
    });

    dom.btnFlyMode.addEventListener('click', function () {
      setJourneyPlaying(false);
      camCtrl.setFlyMode(!camCtrl.flyMode);
      if (camCtrl.flyMode) setActiveCamButton(null);
    });

    if (dom.btnModeNatural) {
      dom.btnModeNatural.addEventListener('click', function () {
        setChannelized(false, true);
      });
    }
    if (dom.btnModeChannelized) {
      dom.btnModeChannelized.addEventListener('click', function () {
        setChannelized(true, true);
      });
    }
    if (dom.btnBarChannelized) {
      dom.btnBarChannelized.addEventListener('click', function () {
        setChannelized(!state.channelized, true);
      });
    }

    dom.btnZoomIn.addEventListener('click', function () { camCtrl.zoomBy(0.82); });
    dom.btnZoomOut.addEventListener('click', function () { camCtrl.zoomBy(1.22); });

    dom.btnPlayJourney.addEventListener('click', function () {
      if (state.isPlayingJourney) {
        setJourneyPlaying(false);
      } else {
        startRiverJourney();
      }
    });

    dom.btnPanelPlay.addEventListener('click', function () {
      if (state.isPlayingJourney) {
        setJourneyPlaying(false);
      } else {
        startRiverJourney();
      }
    });

    dom.btnGlossary.addEventListener('click', function () {
      openGlossaryWithTerm('');
    });

    dom.btnToggleZones.addEventListener('click', function () {
      state.zonesVisible = !state.zonesVisible;
      processes.setZonesVisible(state.zonesVisible);
      hotspotMgr.setZonesEnabled(state.zonesVisible);
      dom.btnToggleZones.classList.toggle('active', state.zonesVisible);
      dom.btnToggleZones.setAttribute('aria-pressed', String(state.zonesVisible));
    });

    dom.btnToggleHotspots.addEventListener('click', function () {
      state.hotspotsVisible = !state.hotspotsVisible;
      hotspotMgr.setEnabled(state.hotspotsVisible);
      if (!state.hotspotsVisible) closeHotspotPopup();
      dom.btnToggleHotspots.classList.toggle('active', state.hotspotsVisible);
      dom.btnToggleHotspots.setAttribute('aria-pressed', String(state.hotspotsVisible));
    });

    dom.btnOpenSummary.addEventListener('click', openSummaryModal);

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

    dom.riverSlider.addEventListener('input', function () {
      setJourneyPlaying(false);
      state.riverProgress = parseFloat(dom.riverSlider.value);
      state.showBeacon = true;
      updateRiverMetricsUI();
      const m = terrain.getMetricsAtProgress(state.riverProgress, state.monthFloat);
      camCtrl.followRiverPoint(m.x, m.y, m.z);
      setActiveCamButton(null);
    });

    dom.tickButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setJourneyPlaying(false);
        state.riverProgress = parseFloat(btn.dataset.progress);
        state.showBeacon = true;
        dom.riverSlider.value = state.riverProgress.toFixed(3);
        updateRiverMetricsUI();
        const m = terrain.getMetricsAtProgress(state.riverProgress, state.monthFloat);
        camCtrl.followRiverPoint(m.x, m.y, m.z);
        setActiveCamButton(null);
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

    dom.seasonSlider.addEventListener('input', function () {
      state.monthFloat = parseFloat(dom.seasonSlider.value);
      updateSeasonUI();
      updateRiverMetricsUI();
    });

    dom.btnPrevPhase.addEventListener('click', function () {
      selectSection(state.currentSectionIdx - 1);
    });
    dom.btnNextPhase.addEventListener('click', function () {
      selectSection(state.currentSectionIdx + 1);
    });

    dom.popupClose.addEventListener('click', closeHotspotPopup);
    dom.popupTermBtn.addEventListener('click', function () {
      const key = dom.popupTermBtn.dataset.termKey || '';
      openGlossaryWithTerm(key);
    });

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
    dom.btnSummaryJourney.addEventListener('click', startRiverJourney);
    dom.summaryModal.addEventListener('click', function (e) {
      if (e.target === dom.summaryModal) closeSummaryModal();
    });

    window.addEventListener('keydown', function (e) {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      const presetOrder = ['overzicht', 'bovenloop', 'middenloop', 'benedenloop', 'waterscheiding', 'lengteprofiel'];
      if (e.key >= '1' && e.key <= '6') {
        setJourneyPlaying(false);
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
      } else if (e.key === 'z' || e.key === 'Z') {
        dom.btnToggleZones.click();
      } else if (e.key === 'k' || e.key === 'K') {
        setChannelized(!state.channelized, true);
      } else if (e.code === 'Space') {
        e.preventDefault();
        dom.btnPlayJourney.click();
      } else if (e.key === 'Escape') {
        closeGlossaryModal();
        closeSummaryModal();
        closeHotspotPopup();
      }
    });

    window.addEventListener('resize', function () {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Initiële UI-status
    selectSection(0);
    updateSeasonUI();

    // =========================================================================
    // 9. Animatielus (60 FPS)
    // =========================================================================
    let lastTime = performance.now();
    let frameCount = 0;

    function animate(now) {
      requestAnimationFrame(animate);

      const dt = Math.max(0, Math.min((now - lastTime) * 0.001, 0.05));
      lastTime = now;

      if (state.isPlayingJourney) {
        state.riverProgress += dt * 0.045 * state.playSpeed;
        if (state.riverProgress >= 1.0) {
          state.riverProgress = 1.0;
          setJourneyPlaying(false);
        }
        dom.riverSlider.value = state.riverProgress.toFixed(3);
        const m = terrain.getMetricsAtProgress(state.riverProgress, state.monthFloat);
        camCtrl.followRiverPoint(m.x, m.y, m.z);
        if ((frameCount % 3) === 0) {
          updateRiverMetricsUI();
        }
      }

      terrain.update(dt);
      riverWater.update(dt, state.monthFloat);
      landscape.update(dt, state.monthFloat);
      processes.update(dt, state.riverProgress, state.showBeacon);
      camCtrl.update(dt);

      renderer.render(scene, camera);
      hotspotMgr.update(window.innerWidth, window.innerHeight);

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

  if (window.THREE) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bootApp);
    } else {
      bootApp();
    }
  }
})();
