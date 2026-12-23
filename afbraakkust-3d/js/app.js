/* ==========================================================================
   js/app.js — Hoofdapplicatie: Three.js scène, belichting, luchtsfeer,
   6-fasen navigatie, begrippen-modal, hotspot-popup en GletsjerSim-stijl UI.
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
      console.error('Fout bij laden van Afbraakkust 3D:', err);
      var card = document.querySelector('#loading-overlay .loader-card');
      if (card) {
        card.innerHTML =
          '<h2>3D-simulatie kon niet starten</h2>' +
          '<p>Controleer of WebGL is ingeschakeld of ververs de pagina met Ctrl+F5.</p>';
      }
    }
  }

  window.initAfbraakkustApp = bootApp;

  function startSimulation() {
  const N = window.CoastNoise;
  const DATA = window.COAST_DATA;

  // =========================================================================
  // 1. Applicatiestatus
  // =========================================================================
  const state = {
    progress: DATA.PHASES[0].targetProgress, // continue tijdlijnwaarde 0.0 .. 6.0
    targetProgress: null,                    // vloeiende transitie bij fase-klik
    currentPhaseIdx: 0,
    isPlaying: false,
    playSpeed: 1.0,
    labelsVisible: true,
    refLineVisible: true,
    panelCollapsed: false,
    activePreset: 'helicopter',
    selectedTermKey: null,
    glossaryFilterPhase: 'all',
    glossaryFilterLevel: 'all',
    glossarySearch: ''
  };

  // DOM-referenties
  const dom = {
    canvas: document.getElementById('scene-canvas'),
    labelsLayer: document.getElementById('labels-layer'),
    loadingOverlay: document.getElementById('loading-overlay'),

    sectionNav: document.getElementById('section-nav'),
    btnGlossary: document.getElementById('btn-glossary'),
    btnPlay: document.getElementById('btn-play'),
    iconPlay: document.getElementById('icon-play'),
    iconPause: document.getElementById('icon-pause'),
    playLabel: document.getElementById('play-label'),
    btnToggleRefline: document.getElementById('btn-toggle-refline'),
    btnToggleLabels: document.getElementById('btn-toggle-labels'),

    infoPanel: document.getElementById('info-panel'),
    btnCollapsePanel: document.getElementById('btn-collapse-panel'),
    btnReopenPanel: document.getElementById('btn-reopen-panel'),
    phaseBadge: document.getElementById('phase-badge'),
    phaseEpoch: document.getElementById('phase-epoch'),
    phaseTitle: document.getElementById('phase-title'),
    phaseSummary: document.getElementById('phase-summary'),
    phaseDetail: document.getElementById('phase-detail'),
    phasePoints: document.getElementById('phase-points'),
    phaseTerms: document.getElementById('phase-terms'),
    phaseBuildingCard: document.getElementById('phase-building-card'),
    buildingCardTag: document.getElementById('building-card-tag'),
    buildingCardTitle: document.getElementById('building-card-title'),
    buildingCardText: document.getElementById('building-card-text'),
    buildingPhotoBtn: document.getElementById('building-photo-btn'),
    buildingPhotoZoom: document.getElementById('building-photo-zoom'),
    buildingPhotoImg: document.getElementById('building-photo-img'),
    buildingPhotoCaption: document.getElementById('building-photo-caption'),

    metricTime: document.getElementById('metric-time'),
    metricRetreat: document.getElementById('metric-retreat'),
    metricNotch: document.getElementById('metric-notch'),
    metricCave: document.getElementById('metric-cave'),

    timelineSlider: document.getElementById('timeline-slider'),
    bottomTimelineSlider: document.getElementById('bottom-timeline-slider'),
    btnPrev: document.getElementById('btn-prev'),
    btnNext: document.getElementById('btn-next'),
    btnRestart: document.getElementById('btn-restart'),
    btnBarPlay: document.getElementById('btn-bar-play'),
    btnBarRestart: document.getElementById('btn-bar-restart'),
    speedButtons: document.querySelectorAll('.speed-btn'),

    hotspotPopup: document.getElementById('hotspot-popup'),
    popupTitle: document.getElementById('popup-title'),
    popupText: document.getElementById('popup-text'),
    popupPhotoWrap: document.getElementById('popup-photo-wrap'),
    popupPhotoBtn: document.getElementById('popup-photo-btn'),
    popupPhotoImg: document.getElementById('popup-photo-img'),
    popupPhotoCaption: document.getElementById('popup-photo-caption'),
    popupDetails: document.getElementById('popup-details'),
    popupClose: document.getElementById('popup-close'),

    photoLightbox: document.getElementById('photo-lightbox'),
    lightboxTitle: document.getElementById('lightbox-title'),
    lightboxImg: document.getElementById('lightbox-img'),
    lightboxCaption: document.getElementById('lightbox-caption'),
    lightboxClose: document.getElementById('lightbox-close'),

    glossaryModal: document.getElementById('glossary-modal'),
    glossaryCount: document.getElementById('glossary-count'),
    glossaryClose: document.getElementById('glossary-close'),
    glossarySearch: document.getElementById('glossary-search'),
    glossaryLevelFilters: document.getElementById('glossary-level-filters'),
    glossaryFilters: document.getElementById('glossary-filters'),
    glossaryList: document.getElementById('glossary-list'),

    btnZoomIn: document.getElementById('btn-zoom-in'),
    btnZoomOut: document.getElementById('btn-zoom-out'),
    btnResetCam: document.getElementById('btn-reset-cam'),
    camButtons: document.querySelectorAll('.cam-btn')
  };

  // =========================================================================
  // 2. Three.js Renderer, Scène, Hemelkoepel en Natuurlijke Belichting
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
  scene.background = new THREE.Color(0xd5e3ec);
  scene.fog = new THREE.FogExp2(0xd7e4ec, 0.0044);

  const camera = new THREE.PerspectiveCamera(
    44,
    window.innerWidth / window.innerHeight,
    0.5,
    380
  );

  function createSkyDome() {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#7ea3be');
    grad.addColorStop(0.45, '#b6cddc');
    grad.addColorStop(0.62, '#dce7ee');
    grad.addColorStop(1.0, '#c8d6df');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 256);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(220, 24, 16),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
    );
    scene.add(sky);
  }
  createSkyDome();

  const hemiLight = new THREE.HemisphereLight(0xddecf7, 0x7d7362, 0.72);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff5e4, 1.28);
  sunLight.position.set(-38, 44, 28);
  sunLight.castShadow = true;
  const shadowRes = (window.devicePixelRatio || 1) > 1.5 ? 1024 : 2048;
  sunLight.shadow.mapSize.width = shadowRes;
  sunLight.shadow.mapSize.height = shadowRes;
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 145;
  sunLight.shadow.camera.left = -56;
  sunLight.shadow.camera.right = 56;
  sunLight.shadow.camera.top = 56;
  sunLight.shadow.camera.bottom = -56;
  sunLight.shadow.bias = -0.0007;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0xb8d0e2, 0.34);
  fillLight.position.set(30, 22, -32);
  scene.add(fillLight);

  // =========================================================================
  // 3. Initialisatie van Procedurele Texturen en 3D-Deelsystemen
  // =========================================================================
  const cliffTex = window.CoastTextures.createCliffTextures();
  const textures = {
    cliffMap: cliffTex.map,
    cliffBumpMap: cliffTex.bumpMap,
    sprayMap: window.CoastTextures.createSoftParticleTexture(),
    rockMap: window.CoastTextures.createRockTexture()
  };

  const terrain = new window.CoastTerrain(scene, textures);
  const ocean = new window.OceanSystem(scene, terrain, textures);
  const rockfall = new window.RockfallSystem(scene, terrain, ocean, textures);
  const coastalHouse = new window.CoastalHouse(scene, terrain, ocean, textures);
  const seaCave = new window.SeaCaveArchSystem(scene, terrain, ocean, textures);
  const camCtrl = new window.HelicopterCamera(camera, dom.canvas);

  const labels = new window.CoastLabels(dom.labelsLayer, camera, terrain, seaCave, function (labelDef) {
    openTermPopup(labelDef.termKey);
  });

  camCtrl.onUserInteract = function () {
    setActiveCamButton(null);
  };

  if (window.GeoDraw3D) {
    window.GeoDraw3D.create({
      scene: scene,
      camera: camera,
      canvas: dom.canvas,
      renderer: renderer,
      toggleBtn: document.getElementById('btn-draw-3d'),
      fallbackDistance: 56
    });
  }

  // =========================================================================
  // 4. Bovenste Fasetabs (#section-nav — exact GletsjerSim 3D .sec-pill stijl)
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
        goToPhase(i, true);
      });

      dom.sectionNav.appendChild(btn);
      navPills.push(btn);
    }
  }
  buildTopNavTabs();

  function getPhaseIndexForProgress(p) {
    return N.clamp(Math.floor(p), 0, DATA.PHASES.length - 1);
  }

  function renderInfoPanel(phaseIdx) {
    const ph = DATA.PHASES[phaseIdx];
    dom.phaseBadge.textContent = ph.badge;
    dom.phaseEpoch.textContent = ph.epoch;
    dom.phaseTitle.textContent = ph.title;
    dom.phaseSummary.textContent = ph.summary;
    dom.phaseDetail.textContent = ph.detail;

    // Toon kopje Bebouwing / Huis met praktijkfoto wanneer deze bij de fase hoort (Fase 4)
    if (ph.buildingSection && dom.phaseBuildingCard) {
      const bs = ph.buildingSection;
      dom.buildingCardTag.textContent = bs.tag || 'BEBOUWING';
      dom.buildingCardTitle.textContent = bs.title;
      dom.buildingCardText.textContent = bs.text;
      dom.buildingPhotoImg.src = bs.image;
      dom.buildingPhotoImg.alt = bs.imageCaption || bs.title;
      dom.buildingPhotoCaption.textContent = bs.imageCaption || '';
      dom.phaseBuildingCard.classList.remove('hidden');
    } else if (dom.phaseBuildingCard) {
      dom.phaseBuildingCard.classList.add('hidden');
    }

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
      if (state.selectedTermKey === term) chip.classList.add('is-selected');
      chip.textContent = term;
      chip.addEventListener('click', function () {
        openTermPopup(term);
      });
      dom.phaseTerms.appendChild(chip);
    }

    dom.btnPrev.disabled = phaseIdx === 0;
    dom.btnNext.disabled = phaseIdx === DATA.PHASES.length - 1;

    for (let i = 0; i < navPills.length; i++) {
      navPills[i].classList.toggle('active', i === phaseIdx);
    }
  }

  // =========================================================================
  // 5. Begrips-Popup rechtsboven (#hotspot-popup)
  // =========================================================================
  function getEntryImages(entry) {
    if (!entry || typeof entry !== 'object') return [];
    if (Array.isArray(entry.images) && entry.images.length > 0) {
      return entry.images;
    }
    if (entry.image) {
      return [{ src: entry.image, caption: entry.imageCaption || '', isDiagram: !!entry.isDiagram }];
    }
    return [];
  }

  function openLightbox(title, imgSrc, caption, isDiagram) {
    if (!dom.photoLightbox || !imgSrc) return;
    dom.lightboxTitle.textContent = title || 'Praktijkvoorbeeld';
    dom.lightboxImg.src = imgSrc;
    dom.lightboxImg.alt = caption || title || '';
    dom.lightboxImg.classList.toggle('is-diagram', !!isDiagram);
    dom.lightboxCaption.textContent = caption || '';
    dom.photoLightbox.classList.remove('hidden');
  }

  function closeLightbox() {
    if (dom.photoLightbox) dom.photoLightbox.classList.add('hidden');
  }

  function openTermPopup(termKey) {
    const entry = DATA.TERMS[termKey];
    if (!entry) return;

    state.selectedTermKey = termKey;
    labels.setSelectedTerm(termKey);

    dom.popupTitle.textContent = termKey;
    dom.popupText.textContent = typeof entry === 'string' ? entry : entry.def;
    dom.popupDetails.textContent = (typeof entry === 'object' && entry.extra) ? entry.extra : '';

    const imgs = getEntryImages(entry);
    if (imgs.length > 0 && dom.popupPhotoWrap) {
      dom.popupPhotoWrap.innerHTML = '';
      for (let i = 0; i < imgs.length; i++) {
        const imgObj = imgs[i];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'real-photo-btn' + (imgObj.isDiagram ? ' is-diagram' : '');
        btn.title = 'Klik om de afbeelding te vergroten';

        const img = document.createElement('img');
        img.src = imgObj.src;
        img.alt = imgObj.caption || termKey;
        btn.appendChild(img);

        btn.addEventListener('click', function () {
          openLightbox(termKey + (imgObj.isDiagram ? ' — Schema' : ' — Praktijkvoorbeeld'), imgObj.src, imgObj.caption || dom.popupText.textContent, imgObj.isDiagram);
        });

        dom.popupPhotoWrap.appendChild(btn);

        if (imgObj.caption) {
          const cap = document.createElement('p');
          cap.className = 'popup-photo-caption';
          cap.textContent = imgObj.caption;
          dom.popupPhotoWrap.appendChild(cap);
        }
      }
      dom.popupPhotoWrap.classList.remove('hidden');
    } else if (dom.popupPhotoWrap) {
      dom.popupPhotoWrap.innerHTML = '';
      dom.popupPhotoWrap.classList.add('hidden');
    }

    dom.hotspotPopup.classList.remove('hidden');
    syncTermChipSelection();
  }

  function closeTermPopup() {
    state.selectedTermKey = null;
    labels.setSelectedTerm(null);
    dom.hotspotPopup.classList.add('hidden');
    syncTermChipSelection();
  }

  function syncTermChipSelection() {
    const chips = dom.phaseTerms.querySelectorAll('.term-chip');
    for (let i = 0; i < chips.length; i++) {
      chips[i].classList.toggle('is-selected', chips[i].textContent === state.selectedTermKey);
    }
  }

  // =========================================================================
  // 6. Volledige Begrippenlijst Modal (#glossary-modal, identiek aan GletsjerSim)
  // =========================================================================
  function buildGlossaryFilters() {
    dom.glossaryFilters.innerHTML = '';

    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'glossary-filter-btn is-active';
    allBtn.dataset.filter = 'all';
    allBtn.textContent = 'Alle fasen';
    dom.glossaryFilters.appendChild(allBtn);

    for (let i = 0; i < DATA.PHASES.length; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'glossary-filter-btn';
      btn.dataset.filter = String(i);
      btn.textContent = (i + 1) + '. ' + DATA.PHASES[i].shortLabel;
      dom.glossaryFilters.appendChild(btn);
    }

    dom.glossaryFilters.addEventListener('click', function (e) {
      const btn = e.target.closest('.glossary-filter-btn');
      if (!btn) return;
      state.glossaryFilterPhase = btn.dataset.filter;
      const all = dom.glossaryFilters.querySelectorAll('.glossary-filter-btn');
      for (let i = 0; i < all.length; i++) {
        all[i].classList.toggle('is-active', all[i] === btn);
      }
      renderGlossaryList();
    });
  }
  buildGlossaryFilters();

  function renderGlossaryList() {
    const query = state.glossarySearch.trim().toLowerCase();
    const termKeys = Object.keys(DATA.TERMS);
    dom.glossaryList.innerHTML = '';

    let shown = 0;

    for (let i = 0; i < termKeys.length; i++) {
      const term = termKeys[i];
      const entry = DATA.TERMS[term];
      const defText = typeof entry === 'string' ? entry : entry.def;
      const extraText = (typeof entry === 'object' && entry.extra) ? entry.extra : '';
      const phaseIdx = (typeof entry === 'object' && typeof entry.phaseIndex === 'number') ? entry.phaseIndex : 0;
      const level = (typeof entry === 'object' && entry.level) ? entry.level : 'onderbouw';

      if (state.glossaryFilterLevel !== 'all' && level !== state.glossaryFilterLevel) {
        continue;
      }

      if (state.glossaryFilterPhase !== 'all' && String(phaseIdx) !== state.glossaryFilterPhase) {
        continue;
      }

      if (query) {
        const hay = (term + ' ' + defText + ' ' + extraText + ' ' + level).toLowerCase();
        if (hay.indexOf(query) === -1) continue;
      }

      shown++;
      const ph = DATA.PHASES[phaseIdx];
      const levelLabel = level === 'bovenbouw' ? 'Bovenbouw' : 'Onderbouw';

      const card = document.createElement('article');
      card.className = 'glossary-item';

      const head = document.createElement('div');
      head.className = 'glossary-item-head';
      head.innerHTML =
        '<h3 class="glossary-term">' + term + '</h3>' +
        '<div class="glossary-item-tags">' +
          '<span class="glossary-level-tag level-' + level + '">' + levelLabel + '</span>' +
          '<span class="glossary-sec-tag">Fase ' + (phaseIdx + 1) + ' · ' + ph.shortLabel + '</span>' +
        '</div>';

      const defEl = document.createElement('p');
      defEl.className = 'glossary-def';
      defEl.textContent = defText;

      card.appendChild(head);
      card.appendChild(defEl);

      const entryImgs = getEntryImages(entry);
      if (entryImgs.length > 0) {
        const mediaWrap = document.createElement('div');
        mediaWrap.className = entryImgs.length > 1 ? 'glossary-thumb-grid' : 'glossary-thumb-single';

        for (let k = 0; k < entryImgs.length; k++) {
          const imgObj = entryImgs[k];
          const thumbBtn = document.createElement('button');
          thumbBtn.type = 'button';
          thumbBtn.className = 'glossary-thumb-btn' + (imgObj.isDiagram ? ' is-diagram' : '');
          thumbBtn.title = 'Klik om de afbeelding te vergroten';
          const thumbImg = document.createElement('img');
          thumbImg.src = imgObj.src;
          thumbImg.alt = imgObj.caption || term;
          thumbBtn.appendChild(thumbImg);
          thumbBtn.addEventListener('click', function () {
            openLightbox(term + (imgObj.isDiagram ? ' — Schema' : ' — Praktijkvoorbeeld'), imgObj.src, imgObj.caption || defText, imgObj.isDiagram);
          });
          mediaWrap.appendChild(thumbBtn);
        }

        card.appendChild(mediaWrap);
      }

      if (extraText) {
        const extraEl = document.createElement('p');
        extraEl.className = 'glossary-extra';
        extraEl.textContent = extraText;
        card.appendChild(extraEl);
      }

      const foot = document.createElement('div');
      foot.className = 'glossary-item-foot';
      const jumpBtn = document.createElement('button');
      jumpBtn.type = 'button';
      jumpBtn.className = 'glossary-jump-btn';
      jumpBtn.textContent = 'Bekijk in fase ' + (phaseIdx + 1) + ' →';
      jumpBtn.addEventListener('click', function () {
        closeGlossaryModal();
        goToPhase(phaseIdx, true);
        openTermPopup(term);
        if (term === 'Zeegrot' || term === 'Natuurlijke boog' || term === 'Brandingspilaar' || term === 'Rotsstomp') {
          applyCameraPreset('cave');
        }
      });
      foot.appendChild(jumpBtn);
      card.appendChild(foot);

      dom.glossaryList.appendChild(card);
    }

    dom.glossaryCount.textContent = 'Begrippenlijst · ' + shown + ' van ' + termKeys.length + ' begrippen';

    if (shown === 0) {
      const empty = document.createElement('div');
      empty.className = 'glossary-empty';
      empty.textContent = 'Geen begrippen gevonden voor deze combinatie van filters.';
      dom.glossaryList.appendChild(empty);
    }
  }

  function openGlossaryModal() {
    renderGlossaryList();
    dom.glossaryModal.classList.remove('hidden');
    dom.glossarySearch.focus();
  }

  function closeGlossaryModal() {
    dom.glossaryModal.classList.add('hidden');
  }

  // =========================================================================
  // 7. Meetwaarden, Afspelen & Fase-navigatie
  // =========================================================================
  function getCaveStatusText(p) {
    if (p < 0.9) return 'Intacte kaap';
    if (p < 2.15) return 'Zeegrot';
    if (p < 3.28) return 'Natuurlijke boog';
    if (p < 5.25) return 'Brandingspilaar';
    return 'Rotsstomp';
  }

  function updateMetricsUI(progress) {
    const m = DATA.getMetricsAtProgress(progress);
    const retreatM = terrain.getRetreatMeters(progress);
    const notchM = terrain.getNotchMeters(progress);

    dom.metricTime.textContent = m.years.toLocaleString('nl-NL') + ' jaar';
    dom.metricRetreat.textContent = Math.round(retreatM) + ' m';
    dom.metricNotch.textContent = notchM.toFixed(1).replace('.', ',') + ' m';
    dom.metricCave.textContent = getCaveStatusText(progress);

    const valStr = progress.toFixed(3);
    dom.timelineSlider.value = valStr;
    dom.bottomTimelineSlider.value = valStr;
  }

  function setPlaying(playing) {
    state.isPlaying = playing;
    if (playing) {
      state.targetProgress = null;
      if (state.progress >= 5.95) {
        state.progress = 0.0;
      }
    }
    dom.iconPlay.classList.toggle('hidden', playing);
    dom.iconPause.classList.toggle('hidden', !playing);
    dom.playLabel.textContent = playing ? 'Pauze' : 'Afspelen';
    dom.btnPlay.classList.toggle('playing', playing);
    dom.btnBarPlay.innerHTML = playing ? '&#10074;&#10074;' : '&#9654;';
  }

  function goToPhase(phaseIdx, animateTransition) {
    const clamped = N.clamp(phaseIdx, 0, DATA.PHASES.length - 1);
    const target = DATA.PHASES[clamped].targetProgress;
    setPlaying(false);

    if (clamped === 3 && state.currentPhaseIdx === 3) {
      rockfall.replayCollapseAnimation();
      coastalHouse.replayCollapse();
      seaCave.replayCollapse();
      return;
    }

    if (animateTransition) {
      state.targetProgress = target;
    } else {
      state.targetProgress = null;
      state.progress = target;
    }
  }

  function restartSimulation() {
    setPlaying(false);
    closeTermPopup();
    state.targetProgress = null;
    state.progress = DATA.PHASES[0].targetProgress;
    state.currentPhaseIdx = 0;
    terrain.update(state.progress);
    renderInfoPanel(0);
    updateMetricsUI(state.progress);
    applyCameraPreset('helicopter');
  }

  function setActiveCamButton(presetKey) {
    state.activePreset = presetKey;
    for (let i = 0; i < dom.camButtons.length; i++) {
      dom.camButtons[i].classList.toggle(
        'active',
        dom.camButtons[i].dataset.preset === presetKey
      );
    }
  }

  function applyCameraPreset(presetKey) {
    const st = terrain.getCliffStateAt(0, state.progress);
    camCtrl.applyPreset(presetKey, st.retreat);
    setActiveCamButton(presetKey);
  }

  function setPanelCollapsed(collapsed) {
    state.panelCollapsed = collapsed;
    dom.infoPanel.classList.toggle('collapsed', collapsed);
    dom.btnReopenPanel.classList.toggle('hidden', !collapsed);
  }

  // =========================================================================
  // 8. Event Listeners
  // =========================================================================
  dom.btnPrev.addEventListener('click', function () {
    goToPhase(state.currentPhaseIdx - 1, true);
  });

  dom.btnNext.addEventListener('click', function () {
    goToPhase(state.currentPhaseIdx + 1, true);
  });

  dom.btnPlay.addEventListener('click', function () {
    setPlaying(!state.isPlaying);
  });

  dom.btnBarPlay.addEventListener('click', function () {
    setPlaying(!state.isPlaying);
  });

  dom.btnRestart.addEventListener('click', restartSimulation);
  dom.btnBarRestart.addEventListener('click', restartSimulation);

  function onSliderScrub(e) {
    setPlaying(false);
    state.targetProgress = null;
    state.progress = parseFloat(e.target.value);
  }
  dom.timelineSlider.addEventListener('input', onSliderScrub);
  dom.bottomTimelineSlider.addEventListener('input', onSliderScrub);

  dom.btnToggleLabels.addEventListener('click', function () {
    state.labelsVisible = !state.labelsVisible;
    labels.setEnabled(state.labelsVisible);
    dom.btnToggleLabels.classList.toggle('active', state.labelsVisible);
    dom.btnToggleLabels.setAttribute('aria-pressed', String(state.labelsVisible));
  });

  dom.btnToggleRefline.addEventListener('click', function () {
    state.refLineVisible = !state.refLineVisible;
    terrain.setReferenceVisible(state.refLineVisible);
    dom.btnToggleRefline.classList.toggle('active', state.refLineVisible);
    dom.btnToggleRefline.setAttribute('aria-pressed', String(state.refLineVisible));
  });

  dom.btnCollapsePanel.addEventListener('click', function () {
    setPanelCollapsed(true);
  });

  dom.btnReopenPanel.addEventListener('click', function () {
    setPanelCollapsed(false);
  });

  dom.popupClose.addEventListener('click', closeTermPopup);

  function openCurrentBuildingLightbox() {
    const ph = DATA.PHASES[state.currentPhaseIdx];
    if (ph && ph.buildingSection && ph.buildingSection.image) {
      openLightbox(
        ph.buildingSection.title + ' — Bebouwing aan de kust',
        ph.buildingSection.image,
        ph.buildingSection.text
      );
    }
  }
  if (dom.buildingPhotoBtn) dom.buildingPhotoBtn.addEventListener('click', openCurrentBuildingLightbox);
  if (dom.buildingPhotoZoom) dom.buildingPhotoZoom.addEventListener('click', openCurrentBuildingLightbox);

  if (dom.popupPhotoBtn) {
    dom.popupPhotoBtn.addEventListener('click', function () {
      const entry = DATA.TERMS[state.selectedTermKey];
      if (entry && entry.image) {
        openLightbox(state.selectedTermKey + ' — Praktijkvoorbeeld', entry.image, entry.imageCaption || entry.def);
      }
    });
  }

  if (dom.lightboxClose) dom.lightboxClose.addEventListener('click', closeLightbox);
  if (dom.photoLightbox) {
    dom.photoLightbox.addEventListener('click', function (e) {
      if (e.target === dom.photoLightbox) closeLightbox();
    });
  }

  dom.btnGlossary.addEventListener('click', openGlossaryModal);
  dom.glossaryClose.addEventListener('click', closeGlossaryModal);
  dom.glossaryModal.addEventListener('click', function (e) {
    if (e.target === dom.glossaryModal) closeGlossaryModal();
  });
  dom.glossarySearch.addEventListener('input', function () {
    state.glossarySearch = dom.glossarySearch.value;
    renderGlossaryList();
  });

  if (dom.glossaryLevelFilters) {
    dom.glossaryLevelFilters.addEventListener('click', function (e) {
      const btn = e.target.closest('.glossary-level-btn');
      if (!btn) return;
      state.glossaryFilterLevel = btn.dataset.level;
      const all = dom.glossaryLevelFilters.querySelectorAll('.glossary-level-btn');
      for (let i = 0; i < all.length; i++) {
        all[i].classList.toggle('is-active', all[i] === btn);
      }
      renderGlossaryList();
    });
  }

  for (let i = 0; i < dom.camButtons.length; i++) {
    dom.camButtons[i].addEventListener('click', function () {
      applyCameraPreset(this.dataset.preset);
    });
  }

  for (let i = 0; i < dom.speedButtons.length; i++) {
    dom.speedButtons[i].addEventListener('click', function () {
      state.playSpeed = parseFloat(this.dataset.speed);
      for (let j = 0; j < dom.speedButtons.length; j++) {
        dom.speedButtons[j].classList.toggle('active', dom.speedButtons[j] === this);
      }
    });
  }

  dom.btnZoomIn.addEventListener('click', function () {
    camCtrl.zoomBy(0.84);
  });

  dom.btnZoomOut.addEventListener('click', function () {
    camCtrl.zoomBy(1.18);
  });

  dom.btnResetCam.addEventListener('click', function () {
    applyCameraPreset('helicopter');
  });

  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeLightbox();
      closeGlossaryModal();
      closeTermPopup();
      return;
    }
    if (e.target.tagName === 'INPUT') return;

    if (e.code === 'Space') {
      e.preventDefault();
      setPlaying(!state.isPlaying);
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      goToPhase(state.currentPhaseIdx + 1, true);
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      goToPhase(state.currentPhaseIdx - 1, true);
    } else if (e.key === 'l' || e.key === 'L') {
      dom.btnToggleLabels.click();
    } else if (e.key === 'r' || e.key === 'R') {
      applyCameraPreset('helicopter');
    } else if (e.key === 'i' || e.key === 'I') {
      setPanelCollapsed(!state.panelCollapsed);
    } else if (e.key === '1') {
      applyCameraPreset('helicopter');
    } else if (e.key === '2') {
      applyCameraPreset('notch');
    } else if (e.key === '3') {
      applyCameraPreset('cave');
    } else if (e.key === '4') {
      applyCameraPreset('coastline');
    }
  });

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // =========================================================================
  // 9. Hoofd-animatielus
  // =========================================================================
  renderInfoPanel(0);
  updateMetricsUI(state.progress);

  let lastTime = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);

    const dt = Math.min((now - lastTime) * 0.001, 0.05);
    lastTime = now;

    if (state.isPlaying) {
      const inCollapse = state.progress >= 3.0 && state.progress <= 4.05;
      const baseRate = inCollapse ? 0.14 : 0.21;
      state.progress += dt * baseRate * state.playSpeed;

      if (state.progress >= 6.0) {
        state.progress = 6.0;
        setPlaying(false);
      }
    } else if (state.targetProgress !== null) {
      const diff = state.targetProgress - state.progress;
      if (Math.abs(diff) < 0.008) {
        state.progress = state.targetProgress;
        state.targetProgress = null;
      } else {
        const step =
          Math.sign(diff) * Math.min(Math.abs(diff), Math.max(0.85, Math.abs(diff) * 2.4) * dt);
        state.progress += step;
      }
    }

    const newPhaseIdx = getPhaseIndexForProgress(state.progress);
    if (newPhaseIdx !== state.currentPhaseIdx) {
      state.currentPhaseIdx = newPhaseIdx;
      renderInfoPanel(newPhaseIdx);
    }

    terrain.update(state.progress);
    ocean.update(dt, state.progress);
    rockfall.update(dt, state.progress);
    coastalHouse.update(dt, state.progress);
    seaCave.update(dt, state.progress);
    camCtrl.update(dt);

    updateMetricsUI(state.progress);
    labels.update(state.progress, state.currentPhaseIdx, window.innerWidth, window.innerHeight);

    renderer.render(scene, camera);
  }

  requestAnimationFrame(function (now) {
    lastTime = now;
    animate(now);
    setTimeout(function () {
      dom.loadingOverlay.classList.add('is-done');
      setTimeout(function () {
        dom.loadingOverlay.style.display = 'none';
      }, 500);
    }, 350);
  });
  }

  if (window.THREE) {
    bootApp();
  }
})();
