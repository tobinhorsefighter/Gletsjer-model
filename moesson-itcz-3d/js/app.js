/* ==========================================================================
   ITCZ & Moesson 3D — GeoAtlas Hoofdapplicatie, Camera, Modals & 3D-Labels
   ========================================================================== */

(function () {
  'use strict';

  function initItczMoessonApp() {
    if (window.__itczAppInitialized) return;
    if (!window.THREE) return;
    window.__itczAppInitialized = true;

    const DATA = window.ITCZ_MOESSON_DATA;
    const TEX = window.ITCZ_TEXTURES;
    const SCENES = window.ITCZ_SCENES;

    // ======================================================================
    // DOM-referenties
    // ======================================================================
    const container = document.getElementById('webgl-container');
    const hotspotsLayer = document.getElementById('hotspots-layer');
    const loadingOverlay = document.getElementById('loading-overlay');

    // Top bar
    const sectionPills = Array.from(document.querySelectorAll('#section-nav .sec-pill'));
    const btnGlossary = document.getElementById('btn-glossary');
    const btnOpenSummary = document.getElementById('btn-open-summary');
    const btnToggleRotate = document.getElementById('btn-toggle-rotate');
    const btnToggleLabels = document.getElementById('btn-toggle-labels');

    // Linkerpaneel
    const infoPanel = document.getElementById('info-panel');
    const btnCollapsePanel = document.getElementById('btn-collapse-panel');
    const btnReopenPanel = document.getElementById('btn-reopen-panel');
    const phaseBadge = document.getElementById('phase-badge');
    const phaseTitle = document.getElementById('phase-title');
    const phaseSummary = document.getElementById('phase-summary');
    const phaseDetail = document.getElementById('phase-detail');
    const metricsGrid = document.getElementById('metrics-grid');
    const phasePoints = document.getElementById('phase-points');
    const phaseTerms = document.getElementById('phase-terms');
    const goalsList = document.getElementById('learning-goals-list');
    const btnPrevPhase = document.getElementById('btn-prev-phase');
    const btnNextPhase = document.getElementById('btn-next-phase');

    // Fase-specifieke bediening in het linkerpaneel
    const controlBoxes = {
      1: document.getElementById('control-phase-1'),
      2: document.getElementById('control-phase-2'),
      3: document.getElementById('control-phase-3'),
      4: document.getElementById('control-phase-4')
    };

    const tradesReadout = document.getElementById('trades-readout');
    const btnTradesOn = document.getElementById('btn-trades-on');
    const btnTradesOff = document.getElementById('btn-trades-off');

    const hadleySunReadout = document.getElementById('hadley-sun-readout');
    const hadleySunButtons = Array.from(document.querySelectorAll('#hadley-sun-buttons .seg-btn'));

    const monthSlider = document.getElementById('month-slider');
    const monthReadout = document.getElementById('month-readout');
    const monthTicks = Array.from(document.querySelectorAll('#month-ticks .tick-btn'));
    const btnPlayCycle = document.getElementById('btn-play-cycle');

    const seasonReadout = document.getElementById('season-readout');
    const btnSeasonSummer = document.getElementById('btn-season-summer');
    const btnSeasonWinter = document.getElementById('btn-season-winter');

    // Onderste camerabalk
    const camPresetBtns = Array.from(document.querySelectorAll('#camera-bar .cam-btn[data-cam-preset]'));
    const btnResetCam = document.getElementById('btn-reset-cam');
    const btnZoomIn = document.getElementById('btn-zoom-in');
    const btnZoomOut = document.getElementById('btn-zoom-out');

    // Begrippenlijst modal
    const glossaryModal = document.getElementById('glossary-modal');
    const glossaryClose = document.getElementById('glossary-close');
    const glossaryCount = document.getElementById('glossary-count');
    const glossarySearch = document.getElementById('glossary-search');
    const glossaryLevelBtns = Array.from(document.querySelectorAll('#glossary-level-filters .glossary-level-btn'));
    const glossaryFiltersWrap = document.getElementById('glossary-filters');
    const glossaryList = document.getElementById('glossary-list');

    // Samenvatting modal
    const summaryModal = document.getElementById('summary-modal');
    const summaryClose = document.getElementById('summary-close');
    const summaryZones = document.getElementById('summary-zones');
    const summaryText = document.getElementById('summary-text');
    const btnSummaryIndia = document.getElementById('btn-summary-india');
    const btnSummaryContinue = document.getElementById('btn-summary-continue');

    // ======================================================================
    // Three.js Renderer, Scene & Verlichting
    // ======================================================================
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgDark = new THREE.Color(0x0b1722);   // Diep GeoAtlas-oceaandonker voor wereldbol
    const bgLight = new THREE.Color(0xdfe7ee);  // Helder atmosferisch daglicht voor doorsnede & India
    scene.background = bgDark.clone();
    let targetBg = bgDark.clone();

    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 120);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.56);
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.40);
    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    sunLight.position.set(-5, 9, 6);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.42);
    rimLight.position.set(7, 3, -6);
    scene.add(ambientLight, hemiLight, sunLight, rimLight);

    // ======================================================================
    // Soepele Orbit/Pan/Zoom Cameracontroller
    // (Doelpunten licht links van het object zodat het 3D-model rechts naast
    //  het linker uitlegpaneel gecentreerd staat!)
    // ======================================================================
    const camState = {
      radius: 3.55,
      theta: 2.18,
      phi: 1.32,
      target: new THREE.Vector3(0, 0, 0),
      goalRadius: 3.55,
      goalTheta: 2.18,
      goalPhi: 1.32,
      goalTarget: new THREE.Vector3(0, 0, 0),
      minRadius: 1.55,
      maxRadius: 22.0
    };

    const PHASE_CAMERAS = {
      1: { radius: 3.65, theta: 2.18, phi: 1.46, target: [0.22, -0.02, 0.30], minR: 1.55, maxR: 7.5 },
      2: { radius: 15.8, theta: 0.12, phi: 1.28, target: [-1.75, 1.25, 0.0],  minR: 6.5,  maxR: 22.0 },
      3: { radius: 3.45, theta: 2.66, phi: 1.32, target: [0.30, 0.02, 0.16],  minR: 1.55, maxR: 7.5 },
      4: { radius: 14.8, theta: -0.08, phi: 0.92, target: [-1.80, -0.15, 0.65], minR: 6.0, maxR: 22.0 }
    };

    function setCameraForPhase(phaseId, immediate) {
      const cfg = PHASE_CAMERAS[phaseId];
      if (!cfg) return;
      camState.minRadius = cfg.minR;
      camState.maxRadius = cfg.maxR;
      camState.goalRadius = cfg.radius;
      camState.goalTheta = cfg.theta;
      camState.goalPhi = cfg.phi;
      camState.goalTarget.set(cfg.target[0], cfg.target[1], cfg.target[2]);
      if (immediate) {
        camState.radius = cfg.radius;
        camState.theta = cfg.theta;
        camState.phi = cfg.phi;
        camState.target.copy(camState.goalTarget);
      }
    }

    function updateCamera(dt) {
      const k = Math.min(1, dt * 6.5);
      camState.radius += (camState.goalRadius - camState.radius) * k;
      let dTheta = camState.goalTheta - camState.theta;
      while (dTheta > Math.PI) dTheta -= Math.PI * 2;
      while (dTheta < -Math.PI) dTheta += Math.PI * 2;
      camState.theta += dTheta * k;
      camState.phi += (camState.goalPhi - camState.phi) * k;
      camState.target.lerp(camState.goalTarget, k);

      const sinPhi = Math.sin(camState.phi);
      camera.position.set(
        camState.target.x + camState.radius * sinPhi * Math.sin(camState.theta),
        camState.target.y + camState.radius * Math.cos(camState.phi),
        camState.target.z + camState.radius * sinPhi * Math.cos(camState.theta)
      );
      camera.lookAt(camState.target);
    }

    // Muis- en touchbediening
    let isDragging = false;
    let dragMode = 'orbit';
    let lastX = 0;
    let lastY = 0;
    let pinchStartDist = 0;
    let pinchStartRadius = 0;

    renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

    renderer.domElement.addEventListener('pointerdown', (e) => {
      isDragging = true;
      dragMode = e.button === 2 || e.shiftKey ? 'pan' : 'orbit';
      lastX = e.clientX;
      lastY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
    });

    renderer.domElement.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;

      if (dragMode === 'orbit') {
        camState.goalTheta -= dx * 0.0065;
        camState.goalPhi = TEX.clamp(camState.goalPhi - dy * 0.0065, 0.22, Math.PI - 0.28);
      } else {
        const panScale = camState.radius * 0.0014;
        const right = new THREE.Vector3();
        const up = new THREE.Vector3();
        camera.matrix.extractBasis(right, up, new THREE.Vector3());
        camState.goalTarget.addScaledVector(right, -dx * panScale);
        camState.goalTarget.addScaledVector(up, dy * panScale);
      }
    });

    renderer.domElement.addEventListener('pointerup', (e) => {
      isDragging = false;
      try { renderer.domElement.releasePointerCapture(e.pointerId); } catch (_) {}
    });

    renderer.domElement.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1.09 : 0.91;
      camState.goalRadius = TEX.clamp(camState.goalRadius * factor, camState.minRadius, camState.maxRadius);
    }, { passive: false });

    renderer.domElement.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        isDragging = false;
        pinchStartDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        pinchStartRadius = camState.goalRadius;
      }
    }, { passive: true });

    renderer.domElement.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && pinchStartDist > 0) {
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        camState.goalRadius = TEX.clamp(pinchStartRadius * (pinchStartDist / dist), camState.minRadius, camState.maxRadius);
      }
    }, { passive: true });

    // ======================================================================
    // Applicatiestatus
    // ======================================================================
    let activePhase = 1;
    let autoRotate = true;
    let showLabels = true;
    let isCyclePlaying = false;
    let currentSeason = 'summer';
    let currentMonth = 6;
    let phaseScenes = {};
    let hudElements = [];
    let draw3d = null;

    // Begrippenlijst-filterstatus
    let glossaryLevel = 'all';
    let glossaryPhaseFilter = 'all';

    // ======================================================================
    // 3D-geprojecteerde labels (met botsingsvermijding rondom het linkerpaneel)
    // ======================================================================
    function rebuildHudDom(phaseObj) {
      hotspotsLayer.innerHTML = '';
      hudElements = [];
      if (!phaseObj || !phaseObj.hudDefs) return;

      phaseObj.hudDefs.forEach((def) => {
        const el = document.createElement(def.actionPhase ? 'button' : 'div');
        el.className = 'hotspot-marker marker-' + (def.dot || 'slate') + (def.actionPhase ? ' is-clickable' : '');
        if (def.actionPhase) {
          el.type = 'button';
          el.addEventListener('click', () => setPhase(def.actionPhase));
        }
        el.textContent = def.text;
        hotspotsLayer.appendChild(el);
        hudElements.push({ def, el });
      });
    }

    function updateHudPositions() {
      const phaseObj = phaseScenes[activePhase];
      if (!phaseObj) return;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const worldPos = new THREE.Vector3();
      const proj = new THREE.Vector3();
      const camDir = new THREE.Vector3();
      const visibleItems = [];

      const panelCollapsed = infoPanel.classList.contains('collapsed');
      const panelWidth = window.innerWidth <= 1180 ? 326 : 362;
      const leftSafe = (!panelCollapsed && w > 780) ? panelWidth + 10 : 14;
      const topSafe = 74;
      const bottomSafe = h - 102;

      for (let i = 0; i < hudElements.length; i++) {
        const { def, el } = hudElements[i];

        if (!showLabels && !def.actionPhase) {
          el.classList.add('is-hidden');
          continue;
        }
        if (phaseObj.isLabelAllowed && !phaseObj.isLabelAllowed(def)) {
          el.classList.add('is-hidden');
          continue;
        }

        worldPos.copy(def.anchor);

        if (def.globeBound && phaseObj.globeGroup) {
          worldPos.applyMatrix4(phaseObj.globeGroup.matrixWorld);
          camDir.copy(camera.position).normalize();
          if (worldPos.clone().normalize().dot(camDir) < 0.16) {
            el.classList.add('is-hidden');
            continue;
          }
        }

        if (def.shiftWithHadley && typeof phaseObj.getShiftX === 'function') {
          worldPos.x += phaseObj.getShiftX();
        }

        proj.copy(worldPos).project(camera);
        if (proj.z > 1) {
          el.classList.add('is-hidden');
          continue;
        }

        const sx = (proj.x * 0.5 + 0.5) * w;
        const sy = (-proj.y * 0.5 + 0.5) * h;

        // Verberg labels die buiten het zichtbare venster vallen (voorkomt opstapelen op de onderste rand!)
        if (sx < leftSafe - 80 || sx > w + 40 || sy < topSafe - 24 || sy > bottomSafe + 28) {
          el.classList.add('is-hidden');
          continue;
        }

        el.classList.remove('is-hidden');
        const lw = el.offsetWidth || 148;
        const lh = el.offsetHeight || 25;
        const halfW = lw * 0.5;
        let cx = sx;
        if (cx - halfW < leftSafe && cx + halfW > leftSafe - 90) {
          cx = leftSafe + halfW;
        }
        cx = TEX.clamp(cx, halfW + 12, w - halfW - 12);
        const cy = TEX.clamp(sy, topSafe, bottomSafe);
        visibleItems.push({ el, sx: cx, sy: cy, w: lw, h: lh });
      }

      // 2D-botsingsvermijding NA clamping: duw overlappende labels netjes omhoog/uit elkaar
      for (let pass = 0; pass < 4; pass++) {
        for (let i = 0; i < visibleItems.length; i++) {
          for (let j = i + 1; j < visibleItems.length; j++) {
            const a = visibleItems[i];
            const b = visibleItems[j];
            const dx = b.sx - a.sx;
            const dy = b.sy - a.sy;
            const minX = (a.w + b.w) * 0.5 + 8;
            const minY = (a.h + b.h) * 0.5 + 6;
            if (Math.abs(dx) < minX && Math.abs(dy) < minY) {
              const pushY = (minY - Math.abs(dy)) * 0.55;
              if (dy >= 0) {
                a.sy -= pushY;
                b.sy += pushY;
              } else {
                a.sy += pushY;
                b.sy -= pushY;
              }
              // Als onderste label tegen bottomSafe drukt, schuif beide omhoog i.p.v. op elkaar!
              if (b.sy > bottomSafe) {
                const diff = b.sy - bottomSafe;
                b.sy = bottomSafe;
                a.sy -= diff;
              }
              if (a.sy > bottomSafe) {
                const diff = a.sy - bottomSafe;
                a.sy = bottomSafe;
                b.sy -= diff;
              }
              a.sy = TEX.clamp(a.sy, topSafe, bottomSafe);
              b.sy = TEX.clamp(b.sy, topSafe, bottomSafe);
            }
          }
        }
      }

      for (let i = 0; i < visibleItems.length; i++) {
        const it = visibleItems[i];
        it.el.style.left = it.sx.toFixed(1) + 'px';
        it.el.style.top = it.sy.toFixed(1) + 'px';
      }
    }

    // ======================================================================
    // Linkerpaneel & Metrics bijwerken
    // ======================================================================
    function renderMetrics(metrics) {
      metricsGrid.innerHTML = (metrics || [])
        .map(
          (m) =>
            '<div class="metric-card">' +
              '<div class="metric-label">' + m.label + '</div>' +
              '<div class="metric-value ' + (m.cls || '') + '">' + m.value + '</div>' +
            '</div>'
        )
        .join('');
    }

    function updatePanelContent() {
      const info = DATA.PHASES[activePhase];
      if (!info) return;

      phaseBadge.textContent = info.badge;

      let title = info.title;
      let summary = info.summary;
      let detail = info.detail;
      let metrics = info.metrics;
      let points = info.points;

      if (activePhase === 4) {
        const s = info[currentSeason];
        title = s.title;
        summary = s.summary;
        detail = s.detail;
        metrics = s.metrics;
        points = s.points;
      } else if (activePhase === 3) {
        const mIdx = Math.round(currentMonth) % 12;
        const mObj = DATA.MONTHS_NL[mIdx];
        const indiaLat = DATA.getItczLatForMonth(78, currentMonth);
        const latStr = indiaLat >= 0
          ? Math.round(indiaLat) + '° NB'
          : Math.abs(Math.round(indiaLat)) + '° ZB';
        const windLabel = indiaLat > 6 ? 'ZW-moesson (aanlandig)' : 'NO-moesson (aflandig)';
        metrics = [
          { label: 'MAAND', value: mObj.name, cls: 'warm' },
          { label: 'ITCZ BIJ INDIA', value: latStr, cls: 'accent' },
          { label: 'HEERSENDE WIND', value: windLabel, cls: 'success' },
          { label: 'SEIZOENSSTAND', value: mObj.tag, cls: '' }
        ];
      }

      phaseTitle.textContent = title;
      phaseSummary.textContent = summary;
      phaseDetail.textContent = detail;
      renderMetrics(metrics);

      phasePoints.innerHTML = (points || []).map((p) => '<li>' + p + '</li>').join('');
      phaseTerms.innerHTML = (info.terms || [])
        .map((t) => '<button type="button" class="term-chip" data-term="' + t + '">' + t + '</button>')
        .join('');
      goalsList.innerHTML = (info.goals || []).map((g) => '<li>' + g + '</li>').join('');

      // Klikbare begrippen-chips openen de Begrippenlijst direct op dat begrip
      phaseTerms.querySelectorAll('.term-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          openGlossary(chip.dataset.term);
        });
      });

      btnPrevPhase.disabled = activePhase <= 1;
      btnNextPhase.disabled = activePhase >= 4;
    }

    function updateCamPresetHighlight() {
      let activePreset = 'phase' + activePhase;
      if (activePhase === 4) {
        activePreset = currentSeason === 'winter' ? 'india-winter' : 'india-summer';
      }
      camPresetBtns.forEach((b) => {
        b.classList.toggle('active', b.dataset.camPreset === activePreset);
      });
    }

    function setPhase(phaseId) {
      activePhase = Number(phaseId);
      const info = DATA.PHASES[activePhase];
      if (!info) return;

      const isLight = info.theme === 'light';
      targetBg.copy(isLight ? bgLight : bgDark);

      ambientLight.intensity = isLight ? 0.50 : 0.42;
      hemiLight.intensity = isLight ? 0.36 : 0.24;
      sunLight.intensity = isLight ? 1.12 : 1.52;

      if (activePhase === 3) {
        autoRotate = false;
        btnToggleRotate.classList.remove('active');
        btnToggleRotate.setAttribute('aria-pressed', 'false');
      } else if (activePhase === 1) {
        autoRotate = true;
        btnToggleRotate.classList.add('active');
        btnToggleRotate.setAttribute('aria-pressed', 'true');
      }

      Object.keys(phaseScenes).forEach((k) => {
        phaseScenes[k].root.visible = Number(k) === activePhase;
      });

      sectionPills.forEach((p) => {
        const on = Number(p.dataset.phase) === activePhase;
        p.classList.toggle('active', on);
        p.setAttribute('aria-pressed', String(on));
      });

      Object.keys(controlBoxes).forEach((k) => {
        controlBoxes[k].classList.toggle('hidden', Number(k) !== activePhase);
      });

      if (activePhase !== 3) {
        isCyclePlaying = false;
        btnPlayCycle.classList.remove('active');
        btnPlayCycle.innerHTML = '&#9654; Jaarcyclus afspelen';
      }

      if ((activePhase === 1 || activePhase === 3) && phaseScenes[activePhase] && phaseScenes[activePhase].globeGroup) {
        phaseScenes[activePhase].globeGroup.rotation.y = 0;
      }

      setCameraForPhase(activePhase, false);
      if (draw3d) draw3d.setScope('phase-' + activePhase);
      rebuildHudDom(phaseScenes[activePhase]);
      updatePanelContent();
      updateCamPresetHighlight();
    }

    function setSeason(season) {
      currentSeason = season === 'winter' ? 'winter' : 'summer';
      btnSeasonSummer.classList.toggle('active', currentSeason === 'summer');
      btnSeasonWinter.classList.toggle('active', currentSeason === 'winter');
      seasonReadout.textContent = currentSeason === 'summer' ? 'Zomer (Juli)' : 'Winter (Januari)';

      if (phaseScenes[4]) {
        phaseScenes[4].setSeason(currentSeason);
      }
      if (activePhase === 4) {
        updatePanelContent();
        updateCamPresetHighlight();
      }
    }

    function setMonth(mVal) {
      currentMonth = ((mVal % 12) + 12) % 12;
      monthSlider.value = currentMonth.toFixed(2);
      const mIdx = Math.round(currentMonth) % 12;
      const mObj = DATA.MONTHS_NL[mIdx];
      const indiaLat = DATA.getItczLatForMonth(78, currentMonth);
      const latStr = indiaLat >= 0
        ? Math.round(indiaLat) + '° NB'
        : Math.abs(Math.round(indiaLat)) + '° ZB';
      monthReadout.textContent = mObj.name + ' · ' + latStr;

      monthTicks.forEach((t) => {
        const pm = Number(t.dataset.month);
        t.classList.toggle('active', Math.abs(mIdx - pm) <= 1 && !(mIdx === 11 && pm === 0));
      });

      if (phaseScenes[3]) {
        phaseScenes[3].setMonth(currentMonth);
      }
      if (activePhase === 3) {
        updatePanelContent();
      }
    }

    // ======================================================================
    // Begrippenlijst Modal
    // ======================================================================
    function buildGlossaryFilters() {
      const filters = [
        { id: 'all', label: 'Alle onderdelen' },
        { id: '1', label: '01 Wereldbol' },
        { id: '2', label: '02 Hadleycel' },
        { id: '3', label: '03 ITCZ-verschuiving' },
        { id: '4', label: '04 Moesson India' }
      ];
      glossaryFiltersWrap.innerHTML = filters
        .map(
          (f) =>
            '<button type="button" class="glossary-filter-btn' +
            (f.id === glossaryPhaseFilter ? ' is-active' : '') +
            '" data-gphase="' + f.id + '">' + f.label + '</button>'
        )
        .join('');

      glossaryFiltersWrap.querySelectorAll('.glossary-filter-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          glossaryPhaseFilter = btn.dataset.gphase;
          glossaryFiltersWrap.querySelectorAll('.glossary-filter-btn').forEach((b) => {
            b.classList.toggle('is-active', b === btn);
          });
          renderGlossaryList();
        });
      });
    }

    function renderGlossaryList() {
      const q = (glossarySearch.value || '').trim().toLowerCase();
      const items = DATA.GLOSSARY.filter((item) => {
        if (glossaryLevel !== 'all' && item.level !== glossaryLevel) return false;
        if (glossaryPhaseFilter !== 'all' && String(item.phaseId) !== glossaryPhaseFilter) return false;
        if (q) {
          const hay = (item.term + ' ' + item.def + ' ' + item.extra).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      glossaryCount.textContent = 'Begrippenlijst · ' + items.length + ' van ' + DATA.GLOSSARY.length + ' begrippen';

      if (items.length === 0) {
        glossaryList.innerHTML = '<div class="glossary-empty">Geen begrippen gevonden voor deze zoekopdracht of filter.</div>';
        return;
      }

      glossaryList.innerHTML = items
        .map(
          (it) =>
            '<article class="glossary-item">' +
              '<div class="glossary-item-head">' +
                '<h3 class="glossary-term">' + it.term + '</h3>' +
                '<div class="glossary-item-tags">' +
                  '<span class="glossary-level-tag level-' + it.level + '">' +
                    (it.level === 'onderbouw' ? 'Onderbouw' : 'Bovenbouw') +
                  '</span>' +
                  '<span class="glossary-sec-tag">' + it.phaseLabel + '</span>' +
                '</div>' +
              '</div>' +
              '<p class="glossary-def">' + it.def + '</p>' +
              '<p class="glossary-extra">' + it.extra + '</p>' +
              '<div class="glossary-item-foot">' +
                '<button type="button" class="glossary-jump-btn" data-jump-phase="' + it.phaseId + '">Bekijk in 3D &rarr;</button>' +
              '</div>' +
            '</article>'
        )
        .join('');

      glossaryList.querySelectorAll('.glossary-jump-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pid = Number(btn.dataset.jumpPhase);
          glossaryModal.classList.add('hidden');
          setPhase(pid);
        });
      });
    }

    function openGlossary(initialQuery) {
      glossarySearch.value = initialQuery || '';
      glossaryLevel = 'all';
      glossaryPhaseFilter = 'all';
      glossaryLevelBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.level === 'all'));
      buildGlossaryFilters();
      renderGlossaryList();
      glossaryModal.classList.remove('hidden');
      if (!initialQuery) glossarySearch.focus();
    }

    // ======================================================================
    // Samenvatting Modal (Zomermoesson vs Wintermoesson)
    // ======================================================================
    function populateSummaryModal() {
      summaryZones.innerHTML = DATA.SUMMARY_COMPARE.map(
        (c) =>
          '<div class="zone-summary-card ' + c.cls + '">' +
            '<div class="zone-summary-head">' +
              '<h3>' + c.title + '</h3>' +
              '<span class="zone-summary-km">' + c.tag + '</span>' +
            '</div>' +
            '<div class="zone-summary-grid">' +
              c.items.map((it) => '<div><strong>' + it.k + ':</strong> ' + it.v + '</div>').join('') +
            '</div>' +
          '</div>'
      ).join('');
      summaryText.textContent = DATA.SUMMARY_TEXT;
    }

    // ======================================================================
    // UI Event Listeners
    // ======================================================================
    sectionPills.forEach((pill) => {
      pill.addEventListener('click', () => setPhase(Number(pill.dataset.phase)));
    });

    btnPrevPhase.addEventListener('click', () => {
      if (activePhase > 1) setPhase(activePhase - 1);
    });

    btnNextPhase.addEventListener('click', () => {
      if (activePhase < 4) setPhase(activePhase + 1);
    });

    btnCollapsePanel.addEventListener('click', () => {
      infoPanel.classList.add('collapsed');
      btnReopenPanel.classList.remove('hidden');
    });

    btnReopenPanel.addEventListener('click', () => {
      infoPanel.classList.remove('collapsed');
      btnReopenPanel.classList.add('hidden');
    });

    // Top-bar knoppen
    btnGlossary.addEventListener('click', () => openGlossary(''));
    glossaryClose.addEventListener('click', () => glossaryModal.classList.add('hidden'));
    glossaryModal.addEventListener('click', (e) => {
      if (e.target === glossaryModal) glossaryModal.classList.add('hidden');
    });
    glossarySearch.addEventListener('input', renderGlossaryList);
    glossaryLevelBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        glossaryLevel = btn.dataset.level;
        glossaryLevelBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        renderGlossaryList();
      });
    });

    btnOpenSummary.addEventListener('click', () => summaryModal.classList.remove('hidden'));
    summaryClose.addEventListener('click', () => summaryModal.classList.add('hidden'));
    btnSummaryContinue.addEventListener('click', () => summaryModal.classList.add('hidden'));
    btnSummaryIndia.addEventListener('click', () => {
      summaryModal.classList.add('hidden');
      setPhase(4);
    });
    summaryModal.addEventListener('click', (e) => {
      if (e.target === summaryModal) summaryModal.classList.add('hidden');
    });

    btnToggleRotate.addEventListener('click', () => {
      autoRotate = !autoRotate;
      btnToggleRotate.classList.toggle('active', autoRotate);
      btnToggleRotate.setAttribute('aria-pressed', String(autoRotate));
    });

    btnToggleLabels.addEventListener('click', () => {
      showLabels = !showLabels;
      btnToggleLabels.classList.toggle('active', showLabels);
      btnToggleLabels.setAttribute('aria-pressed', String(showLabels));
    });

    // Fase 1 passaat-toggles
    btnTradesOn.addEventListener('click', () => {
      btnTradesOn.classList.add('active');
      btnTradesOff.classList.remove('active');
      tradesReadout.textContent = 'Zichtbaar';
      if (phaseScenes[1]) phaseScenes[1].setTradesVisible(true);
    });
    btnTradesOff.addEventListener('click', () => {
      btnTradesOff.classList.add('active');
      btnTradesOn.classList.remove('active');
      tradesReadout.textContent = 'Verborgen';
      if (phaseScenes[1]) phaseScenes[1].setTradesVisible(false);
    });

    // Fase 2 zonnestand
    hadleySunButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.hadleyMode;
        hadleySunButtons.forEach((b) => b.classList.toggle('active', b === btn));
        if (mode === 'jan') hadleySunReadout.textContent = '23,5° ZB (Jan)';
        else if (mode === 'jul') hadleySunReadout.textContent = '23,5° NB (Jul)';
        else hadleySunReadout.textContent = '0° (Evenaar)';
        if (phaseScenes[2]) phaseScenes[2].setSunMode(mode);
      });
    });

    // Fase 3 maandslider & jaarcyclus
    monthSlider.addEventListener('input', () => {
      isCyclePlaying = false;
      btnPlayCycle.classList.remove('active');
      btnPlayCycle.innerHTML = '&#9654; Jaarcyclus afspelen';
      setMonth(parseFloat(monthSlider.value));
    });

    monthTicks.forEach((tick) => {
      tick.addEventListener('click', () => {
        isCyclePlaying = false;
        btnPlayCycle.classList.remove('active');
        btnPlayCycle.innerHTML = '&#9654; Jaarcyclus afspelen';
        setMonth(Number(tick.dataset.month));
      });
    });

    btnPlayCycle.addEventListener('click', () => {
      isCyclePlaying = !isCyclePlaying;
      btnPlayCycle.classList.toggle('active', isCyclePlaying);
      btnPlayCycle.innerHTML = isCyclePlaying ? '&#10074;&#10074; Pauzeren' : '&#9654; Jaarcyclus afspelen';
    });

    // Fase 4 seizoensknoppen
    btnSeasonSummer.addEventListener('click', () => setSeason('summer'));
    btnSeasonWinter.addEventListener('click', () => setSeason('winter'));

    // Onderste camerabalk
    camPresetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.camPreset;
        if (p === 'phase1') setPhase(1);
        else if (p === 'phase2') setPhase(2);
        else if (p === 'phase3') setPhase(3);
        else if (p === 'india-summer') {
          setSeason('summer');
          setPhase(4);
        } else if (p === 'india-winter') {
          setSeason('winter');
          setPhase(4);
        }
      });
    });

    btnResetCam.addEventListener('click', () => {
      setCameraForPhase(activePhase, false);
      if (phaseScenes[activePhase] && phaseScenes[activePhase].globeGroup) {
        phaseScenes[activePhase].globeGroup.rotation.y = 0;
      }
    });

    btnZoomIn.addEventListener('click', () => {
      camState.goalRadius = TEX.clamp(camState.goalRadius * 0.84, camState.minRadius, camState.maxRadius);
    });

    btnZoomOut.addEventListener('click', () => {
      camState.goalRadius = TEX.clamp(camState.goalRadius * 1.18, camState.minRadius, camState.maxRadius);
    });

    // Sneltoetsen (identiek aan de rest van GeoAtlas: 1-4, I, H, R, Spatie, Esc)
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === '1') setPhase(1);
      else if (e.key === '2') setPhase(2);
      else if (e.key === '3') setPhase(3);
      else if (e.key === '4') setPhase(4);
      else if (e.key === 'r' || e.key === 'R') btnResetCam.click();
      else if (e.key === 'h' || e.key === 'H') btnToggleLabels.click();
      else if (e.key === 'i' || e.key === 'I') {
        if (infoPanel.classList.contains('collapsed')) btnReopenPanel.click();
        else btnCollapsePanel.click();
      } else if (e.key === 'Escape') {
        glossaryModal.classList.add('hidden');
        summaryModal.classList.add('hidden');
      } else if (e.key === ' ') {
        e.preventDefault();
        if (activePhase === 4) {
          setSeason(currentSeason === 'summer' ? 'winter' : 'summer');
        } else if (activePhase === 3) {
          btnPlayCycle.click();
        }
      }
    });

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // ======================================================================
    // Datasets laden & renderlus starten
    // ======================================================================
    populateSummaryModal();

    TEX.loadGeoDatasets().then(async (datasets) => {
      const earthTextures = await TEX.createEarthTextures(datasets);

      phaseScenes[1] = SCENES.buildPhase1Scene(earthTextures);
      phaseScenes[2] = SCENES.buildPhase2Scene();
      phaseScenes[3] = SCENES.buildPhase3Scene(earthTextures);
      phaseScenes[4] = SCENES.buildPhase4Scene(datasets);

      Object.keys(phaseScenes).forEach((k) => {
        phaseScenes[k].root.visible = Number(k) === 1;
        scene.add(phaseScenes[k].root);
      });

      setCameraForPhase(1, true);
      if (window.GeoDraw3D) {
        draw3d = window.GeoDraw3D.create({
          scene: scene,
          camera: camera,
          canvas: renderer.domElement,
          renderer: renderer,
          toggleBtn: document.getElementById('btn-draw-3d'),
          fallbackDistance: 6,
          onActiveChange: function (isOn) {
            if (isOn && autoRotate) {
              autoRotate = false;
              btnToggleRotate.classList.remove('active');
              btnToggleRotate.setAttribute('aria-pressed', 'false');
            }
          }
        });
      }
      setSeason('summer');
      setMonth(6);
      setPhase(1);

      loadingOverlay.classList.add('fade-out');
      setTimeout(() => {
        loadingOverlay.style.display = 'none';
      }, 460);

      const clock = new THREE.Clock();
      function animate() {
        requestAnimationFrame(animate);
        const dt = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.elapsedTime;

        scene.background.lerp(targetBg, Math.min(1, dt * 5.5));

        if (activePhase === 3 && isCyclePlaying) {
          setMonth(currentMonth + dt * 1.45);
        }

        const currentSceneObj = phaseScenes[activePhase];
        if (currentSceneObj && currentSceneObj.update) {
          currentSceneObj.update(dt, elapsed, autoRotate && !isDragging);
        }

        updateCamera(dt);
        renderer.render(scene, camera);
        updateHudPositions();
      }
      animate();
    });
  }

  window.initItczMoessonApp = initItczMoessonApp;
  if (!window.__waitForThree) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initItczMoessonApp);
    } else {
      initItczMoessonApp();
    }
  }
})();
