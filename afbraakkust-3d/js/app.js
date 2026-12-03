/* ==========================================================================
   js/app.js — Hoofdapplicatie: Three.js scène, belichting, luchtsfeer,
   6-fasen tijdlijnbeheer, automatisch afspelen en gebruikersinterface.
   ========================================================================== */

(function () {
  'use strict';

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
    panelOpen: true,
    activePreset: 'helicopter'
  };

  // DOM-referenties
  const dom = {
    canvas: document.getElementById('scene-canvas'),
    labelsLayer: document.getElementById('labels-layer'),
    loadingOverlay: document.getElementById('loading-overlay'),

    metricTime: document.getElementById('metric-time'),
    metricRetreat: document.getElementById('metric-retreat'),
    metricNotch: document.getElementById('metric-notch'),

    btnToggleLabels: document.getElementById('btn-toggle-labels'),
    btnToggleRefline: document.getElementById('btn-toggle-refline'),
    btnTogglePanel: document.getElementById('btn-toggle-panel'),

    infoPanel: document.getElementById('info-panel'),
    phaseBadge: document.getElementById('phase-badge'),
    phaseEpoch: document.getElementById('phase-epoch'),
    phaseTitle: document.getElementById('phase-title'),
    phaseSummary: document.getElementById('phase-summary'),
    phaseDetail: document.getElementById('phase-detail'),
    phasePoints: document.getElementById('phase-points'),
    phaseTerms: document.getElementById('phase-terms'),
    termCallout: document.getElementById('term-callout'),
    termCalloutTitle: document.getElementById('term-callout-title'),
    termCalloutBody: document.getElementById('term-callout-body'),
    btnCloseCallout: document.getElementById('btn-close-callout'),

    btnPrev: document.getElementById('btn-prev'),
    btnPlay: document.getElementById('btn-play'),
    btnNext: document.getElementById('btn-next'),
    btnRestart: document.getElementById('btn-restart'),
    iconPlay: document.getElementById('icon-play'),
    iconPause: document.getElementById('icon-pause'),
    playLabel: document.getElementById('play-label'),

    timelineSlider: document.getElementById('timeline-slider'),
    sliderFill: document.getElementById('slider-progress-fill'),
    phaseSteps: document.getElementById('phase-steps'),

    btnZoomIn: document.getElementById('btn-zoom-in'),
    btnZoomOut: document.getElementById('btn-zoom-out'),
    btnResetCam: document.getElementById('btn-reset-cam'),
    camButtons: document.querySelectorAll('.cam-btn'),
    speedButtons: document.querySelectorAll('.speed-btn')
  };

  // =========================================================================
  // 2. Three.js Renderer, Scène, Hemelkoepel en Natuurlijke Belichting
  // =========================================================================
  const renderer = new THREE.WebGLRenderer({
    canvas: dom.canvas,
    antialias: true,
    powerPreference: 'high-performance'
  });
  // Begrens pixelRatio voor vloeiende prestaties op Chromebooks en HiDPI-schermen
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd5e3ec);
  // Rustige kustmist voor ruimtelijke diepte richting de horizon
  scene.fog = new THREE.FogExp2(0xd7e4ec, 0.0044);

  const camera = new THREE.PerspectiveCamera(
    44,
    window.innerWidth / window.innerHeight,
    0.5,
    380
  );

  /**
   * Bouwt een rustige, natuurgetrouwe hemelkoepel (zacht kustblauw naar lichte mist-horizon).
   */
  function createSkyDome() {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#7ea3be');   // rustig zenitblauw
    grad.addColorStop(0.45, '#b6cddc');  // zachte kustlucht
    grad.addColorStop(0.62, '#dce7ee');  // lichte horizonmist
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

  // Natuurlijke daglicht-opstelling: zacht hemellicht + schuine kustzon met schaduwen
  const hemiLight = new THREE.HemisphereLight(0xddecf7, 0x7d7362, 0.72);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff5e4, 1.28);
  // Zon schuin vanaf zee/zuidwest zodat de kliflagen én de schaduw in de brandingsnis helder uitkomen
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

  // Zacht invullicht vanaf noordoost zodat schaduwvlakken detail behouden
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
  const camCtrl = new window.HelicopterCamera(camera, dom.canvas);

  const labels = new window.CoastLabels(dom.labelsLayer, camera, terrain, function (labelDef) {
    showTermCallout(labelDef.termKey);
  });

  camCtrl.onUserInteract = function () {
    setActiveCamButton(null);
  };

  // =========================================================================
  // 4. UI-opbouw: Fasen, Informatiepaneel, Tijdlijn en Bediening
  // =========================================================================
  const stepButtons = [];

  function buildPhaseStepButtons() {
    dom.phaseSteps.innerHTML = '';
    for (let i = 0; i < DATA.PHASES.length; i++) {
      const ph = DATA.PHASES[i];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'phase-step-btn';
      btn.dataset.phaseIndex = String(i);
      btn.innerHTML =
        '<span class="phase-step-num">Fase ' + (i + 1) + '</span>' +
        '<span class="phase-step-name">' + ph.shortLabel + '</span>';

      btn.addEventListener('click', function () {
        goToPhase(i, true);
      });

      dom.phaseSteps.appendChild(btn);
      stepButtons.push(btn);
    }
  }
  buildPhaseStepButtons();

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
        showTermCallout(term);
      });
      dom.phaseTerms.appendChild(chip);
    }

    // Update Vorige/Volgende status
    dom.btnPrev.disabled = phaseIdx === 0;
    dom.btnNext.disabled = phaseIdx === DATA.PHASES.length - 1;

    // Update fase-stappenbalk onderaan
    for (let i = 0; i < stepButtons.length; i++) {
      stepButtons[i].classList.toggle('is-current', i === phaseIdx);
      stepButtons[i].classList.toggle('is-passed', i < phaseIdx);
    }
  }

  function showTermCallout(termKey) {
    const desc = DATA.TERMS[termKey];
    if (!desc) return;

    // Open het informatiepaneel automatisch als het ingeklapt was
    if (!state.panelOpen) {
      toggleInfoPanel(true);
    }

    dom.termCalloutTitle.textContent = termKey;
    dom.termCalloutBody.textContent = desc;
    dom.termCallout.classList.remove('is-hidden');
    dom.infoPanel.scrollTo({ top: 0, behavior: 'smooth' });

    // Markeer bijbehorende chip als geselecteerd
    const chips = dom.phaseTerms.querySelectorAll('.term-chip');
    for (let i = 0; i < chips.length; i++) {
      chips[i].classList.toggle('is-selected', chips[i].textContent === termKey);
    }
  }

  function hideTermCallout() {
    dom.termCallout.classList.add('is-hidden');
    const chips = dom.phaseTerms.querySelectorAll('.term-chip');
    for (let i = 0; i < chips.length; i++) {
      chips[i].classList.remove('is-selected');
    }
  }

  function updateMetricsUI(progress) {
    const m = DATA.getMetricsAtProgress(progress);
    const retreatM = terrain.getRetreatMeters(progress);
    const notchM = terrain.getNotchMeters(progress);

    dom.metricTime.textContent = m.years.toLocaleString('nl-NL') + ' jaar';
    dom.metricRetreat.textContent = Math.round(retreatM) + ' m';
    dom.metricNotch.textContent = notchM.toFixed(1).replace('.', ',') + ' m';

    dom.timelineSlider.value = progress.toFixed(3);
    dom.sliderFill.style.width = ((progress / 6.0) * 100).toFixed(2) + '%';
  }

  function setPlaying(playing) {
    state.isPlaying = playing;
    if (playing) {
      state.targetProgress = null;
      // Als we al aan het einde zijn, start netjes opnieuw vanaf Fase 1
      if (state.progress >= 5.95) {
        state.progress = 0.0;
      }
    }
    dom.iconPlay.classList.toggle('is-hidden', playing);
    dom.iconPause.classList.toggle('is-hidden', !playing);
    dom.playLabel.textContent = playing ? 'Pauzeren' : 'Automatisch afspelen';
  }

  function goToPhase(phaseIdx, animateTransition) {
    const clamped = N.clamp(phaseIdx, 0, DATA.PHASES.length - 1);
    const target = DATA.PHASES[clamped].targetProgress;
    setPlaying(false);
    hideTermCallout();

    // Als leerling op Fase 4 klikt terwijl we al in Fase 4 zitten, speel de klifinstorting (incl. huis) opnieuw af
    if (clamped === 3 && state.currentPhaseIdx === 3) {
      rockfall.replayCollapseAnimation();
      coastalHouse.replayCollapse();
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
    hideTermCallout();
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
        'is-active',
        dom.camButtons[i].dataset.preset === presetKey
      );
    }
  }

  function applyCameraPreset(presetKey) {
    const st = terrain.getCliffStateAt(0, state.progress);
    camCtrl.applyPreset(presetKey, st.retreat);
    setActiveCamButton(presetKey);
  }

  function toggleInfoPanel(forceState) {
    state.panelOpen = typeof forceState === 'boolean' ? forceState : !state.panelOpen;
    dom.infoPanel.classList.toggle('is-collapsed', !state.panelOpen);
    dom.btnTogglePanel.classList.toggle('is-active', state.panelOpen);
    dom.btnTogglePanel.setAttribute('aria-expanded', String(state.panelOpen));
  }

  // =========================================================================
  // 5. Event Listeners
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

  dom.btnRestart.addEventListener('click', restartSimulation);

  dom.timelineSlider.addEventListener('input', function () {
    setPlaying(false);
    state.targetProgress = null;
    state.progress = parseFloat(dom.timelineSlider.value);
  });

  dom.btnToggleLabels.addEventListener('click', function () {
    state.labelsVisible = !state.labelsVisible;
    labels.setEnabled(state.labelsVisible);
    dom.btnToggleLabels.classList.toggle('is-active', state.labelsVisible);
    dom.btnToggleLabels.setAttribute('aria-pressed', String(state.labelsVisible));
    dom.btnToggleLabels.textContent = state.labelsVisible ? 'Labels: AAN' : 'Labels: UIT';
  });

  dom.btnToggleRefline.addEventListener('click', function () {
    state.refLineVisible = !state.refLineVisible;
    terrain.setReferenceVisible(state.refLineVisible);
    dom.btnToggleRefline.classList.toggle('is-active', state.refLineVisible);
    dom.btnToggleRefline.setAttribute('aria-pressed', String(state.refLineVisible));
  });

  dom.btnTogglePanel.addEventListener('click', function () {
    toggleInfoPanel();
  });

  dom.btnCloseCallout.addEventListener('click', hideTermCallout);

  for (let i = 0; i < dom.camButtons.length; i++) {
    dom.camButtons[i].addEventListener('click', function () {
      applyCameraPreset(this.dataset.preset);
    });
  }

  for (let i = 0; i < dom.speedButtons.length; i++) {
    dom.speedButtons[i].addEventListener('click', function () {
      state.playSpeed = parseFloat(this.dataset.speed);
      for (let j = 0; j < dom.speedButtons.length; j++) {
        dom.speedButtons[j].classList.toggle('is-active', dom.speedButtons[j] === this);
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

  // Handige sneltoetsen voor op het digibord of laptop
  window.addEventListener('keydown', function (e) {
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
      toggleInfoPanel();
    } else if (e.key === '1') {
      applyCameraPreset('helicopter');
    } else if (e.key === '2') {
      applyCameraPreset('notch');
    } else if (e.key === '3') {
      applyCameraPreset('coastline');
    } else if (e.key === '4') {
      applyCameraPreset('sea');
    }
  });

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // =========================================================================
  // 6. Hoofd-animatielus (60 FPS, Chromebook-geoptimaliseerd)
  // =========================================================================
  renderInfoPanel(0);
  updateMetricsUI(state.progress);
  toggleInfoPanel(true);

  let lastTime = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);

    const dt = Math.min((now - lastTime) * 0.001, 0.05);
    lastTime = now;

    // 1. Automatisch afspelen door alle 6 fasen (~34 seconden op 1x snelheid)
    if (state.isPlaying) {
      // Geef Fase 4 (instorting) iets meer kijktijd zodat vallende rotsblokken goed zichtbaar zijn
      const inCollapse = state.progress >= 3.0 && state.progress <= 4.05;
      const baseRate = inCollapse ? 0.14 : 0.21;
      state.progress += dt * baseRate * state.playSpeed;

      if (state.progress >= 6.0) {
        state.progress = 6.0;
        setPlaying(false);
      }
    }
    // 2. Vloeiende overgang bij klikken op een faseknop
    else if (state.targetProgress !== null) {
      const diff = state.targetProgress - state.progress;
      if (Math.abs(diff) < 0.008) {
        state.progress = state.targetProgress;
        state.targetProgress = null;
      } else {
        // Begrens maximale snelheid zodat leerlingen het landschap echt zien veranderen
        const step = Math.sign(diff) * Math.min(Math.abs(diff), Math.max(0.85, Math.abs(diff) * 2.4) * dt);
        state.progress += step;
      }
    }

    // 3. Synchroniseer fase-uitleg wanneer de voortgang een nieuwe fase binnengaat
    const newPhaseIdx = getPhaseIndexForProgress(state.progress);
    if (newPhaseIdx !== state.currentPhaseIdx) {
      state.currentPhaseIdx = newPhaseIdx;
      renderInfoPanel(newPhaseIdx);
    }

    // 4. Werk 3D-wereld bij
    terrain.update(state.progress);
    ocean.update(dt, state.progress);
    rockfall.update(dt, state.progress);
    coastalHouse.update(dt, state.progress);
    camCtrl.update(dt);

    // 5. Werk UI-meters en 3D-labels bij
    updateMetricsUI(state.progress);
    labels.update(state.progress, state.currentPhaseIdx, window.innerWidth, window.innerHeight);

    renderer.render(scene, camera);
  }

  // Verberg laadscherm zodra het eerste frame klaar is
  requestAnimationFrame(function (now) {
    lastTime = now;
    animate(now);
    setTimeout(function () {
      dom.loadingOverlay.classList.add('is-done');
      setTimeout(function () {
        dom.loadingOverlay.style.display = 'none';
      }, 480);
    }, 150);
  });
})();
