/* ==========================================================================
   Zon, Aarde & Seizoenen 3D — Hoofdapplicatie, Tijdlijn, Modals & Synchronisatie
   ========================================================================== */

(function () {
  'use strict';

  function initSeizoenenApp() {
    if (window.__seizoenenInitialized) return;
    if (!window.THREE) return;
    window.__seizoenenInitialized = true;

    const DATA = window.SEIZOENEN_DATA;
    const TEX = window.SEIZOENEN_TEXTURES;
    const ORBIT_MOD = window.SEIZOENEN_ORBIT_SCENE;
    const EARTH_MOD = window.SEIZOENEN_EARTH_SCENE;
    const SURFACE_MOD = window.SEIZOENEN_SURFACE_CANVAS;

    // Verberg terugknop wanneer ingebed in een iframe op meneersijs.nl
    const btnBackOverview = document.getElementById('btn-back-overview');
    if (btnBackOverview && window.self !== window.top) {
      btnBackOverview.classList.add('hidden');
    }

    // =======================================================================
    // DOM-referenties
    // =======================================================================
    const loadingOverlay = document.getElementById('loading-overlay');

    // Topbar
    const sectionPills = Array.from(document.querySelectorAll('#section-nav .sec-pill'));
    const btnGlossary = document.getElementById('btn-glossary');
    const btnSummary = document.getElementById('btn-summary');
    const btnScrollExplain = document.getElementById('btn-scroll-explain');

    // Linkerpaneel
    const orbitFrame = document.getElementById('orbit-frame');
    const orbitCanvas = document.getElementById('orbit-canvas');
    const orbitLabelsLayer = document.getElementById('orbit-labels-layer');
    const orbitDragHint = document.getElementById('orbit-drag-hint');
    const subsolarLatText = document.getElementById('subsolar-lat-text');
    const subsolarDateText = document.getElementById('subsolar-date-text');
    const subsolarMetaText = document.getElementById('subsolar-meta-text');
    const btnResetOrbitCam = document.getElementById('btn-reset-orbit-cam');
    const leftModeBtns = Array.from(document.querySelectorAll('[data-left-mode]'));
    const chkSubsolar = document.getElementById('chk-subsolar');
    const chkOrbitLabels = document.getElementById('chk-orbit-labels');

    // Rechterpaneel
    const earthFrame = document.getElementById('earth-frame');
    const earthWebglCanvas = document.getElementById('earth-webgl-canvas');
    const earthOverlayCanvas = document.getElementById('earth-overlay-canvas');
    const observerLatReadout = document.getElementById('observer-lat-readout');
    const beamsCompareBadge = document.getElementById('beams-compare-badge');
    const beamAText = document.getElementById('beam-a-text');
    const beamBText = document.getElementById('beam-b-text');

    const surfaceModeBtns = Array.from(document.querySelectorAll('[data-surface-mode]'));
    const earthViewBtns = Array.from(document.querySelectorAll('[data-earth-view]'));
    const latChips = Array.from(document.querySelectorAll('.lat-chip'));
    const chkBeams = document.getElementById('chk-beams');
    const chkBeamsLabel = chkBeams ? chkBeams.closest('.atlas-check') : null;
    const chkAtmosphere = document.getElementById('chk-atmosphere');
    const chkEarthLabels = document.getElementById('chk-earth-labels');

    const surfaceFrame = document.getElementById('surface-frame');
    const surfaceCanvas = document.getElementById('surface-canvas');
    const surfaceInfobox = document.getElementById('surface-infobox');

    // Tijdlijn
    const monthTrack = document.getElementById('month-track');
    const monthsGrid = document.getElementById('months-grid');
    const keyTicksLayer = document.getElementById('key-ticks-layer');
    const dayMarker = document.getElementById('day-marker');
    const timelineDatePill = document.getElementById('timeline-date-pill');
    const dateChips = Array.from(document.querySelectorAll('.date-chip'));
    const btnPlayAnim = document.getElementById('btn-play-anim');
    const playIcon = document.getElementById('play-icon');
    const playLabel = document.getElementById('play-label');
    const speedBtns = Array.from(document.querySelectorAll('.speed-btn'));

    // Uitlegsectie
    const explainCardsGrid = document.getElementById('explain-cards-grid');
    const learningGoalsList = document.getElementById('learning-goals-list');
    const explainTermChips = document.getElementById('explain-term-chips');

    // Modals
    const glossaryModal = document.getElementById('glossary-modal');
    const glossaryClose = document.getElementById('glossary-close');
    const glossaryCount = document.getElementById('glossary-count');
    const glossarySearch = document.getElementById('glossary-search');
    const glossaryLevelBtns = Array.from(document.querySelectorAll('#glossary-level-filters .glossary-level-btn'));
    const glossaryFiltersWrap = document.getElementById('glossary-filters');
    const glossaryList = document.getElementById('glossary-list');

    const summaryModal = document.getElementById('summary-modal');
    const summaryClose = document.getElementById('summary-close');
    const summaryDatesGrid = document.getElementById('summary-dates-grid');
    const summaryText = document.getElementById('summary-text');
    const btnSummaryBeams = document.getElementById('btn-summary-beams');
    const btnSummaryContinue = document.getElementById('btn-summary-continue');

    // =======================================================================
    // Centrale Applicatiestatus
    // =======================================================================
    const state = {
      day: 172, // 21 juni
      lat: 52,  // 52° NB (Nederland)
      leftMode: 'orbit',       // 'orbit' | 'celestial'
      earthView: 'side',       // 'side' | 'sun'
      surfaceMode: 'angle',    // 'angle' | 'spread'
      showSubsolar: true,
      showOrbitLabels: true,
      showBeams: false,
      showAtmosphere: true,
      showEarthLabels: true,
      isPlaying: false,
      speed: 1
    };

    let orbitScene = null;
    let earthScene = null;
    let surfaceView = null;
    let draw3d = null;
    let monthCells = [];

    let glossaryLevel = 'all';
    let glossaryCat = 'all';

    // =======================================================================
    // Tijdlijn opbouwen (proportionele 12 maanden + 4 sleutelticks)
    // =======================================================================
    function buildTimeline() {
      monthsGrid.innerHTML = '';
      monthCells = [];
      DATA.MONTHS.forEach(function (m, idx) {
        const cell = document.createElement('div');
        cell.className = 'month-cell';
        cell.style.flex = String(m.days);
        cell.textContent = m.short;
        cell.dataset.monthIdx = String(idx);
        monthsGrid.appendChild(cell);
        monthCells.push(cell);
      });

      keyTicksLayer.innerHTML = '';
      DATA.KEY_DATES.forEach(function (kd) {
        const tick = document.createElement('span');
        tick.className = 'key-tick';
        tick.style.left = (((kd.day - 0.5) / 365) * 100).toFixed(3) + '%';
        tick.title = kd.label;
        keyTicksLayer.appendChild(tick);
      });
    }

    // =======================================================================
    // Redactionele Uitlegsectie & Modals vullen
    // =======================================================================
    function populateEditorialContent() {
      explainCardsGrid.innerHTML = DATA.EXPLAIN_CARDS.map(function (c, idx) {
        return (
          '<article class="explain-card ' + c.accentClass + '">' +
            '<div class="explain-card-head">' +
              '<span class="explain-num">' + c.num + '</span>' +
              '<h3>' + c.title + '</h3>' +
            '</div>' +
            c.paragraphs.map(function (p) { return '<p>' + p + '</p>'; }).join('') +
            '<div class="explain-card-actions">' +
              '<button type="button" class="explain-try-btn" data-try-idx="' + idx + '">' + c.tryLabel + '</button>' +
            '</div>' +
          '</article>'
        );
      }).join('');

      explainCardsGrid.querySelectorAll('.explain-try-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const card = DATA.EXPLAIN_CARDS[Number(btn.dataset.tryIdx)];
          if (!card || !card.action) return;
          applyJumpAction(card.action);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      });

      learningGoalsList.innerHTML = DATA.LEARNING_GOALS.map(function (g) {
        return '<li>' + g + '</li>';
      }).join('');

      explainTermChips.innerHTML = DATA.GLOSSARY.map(function (item) {
        return '<button type="button" class="term-chip" data-term="' + item.term + '">' + item.term + '</button>';
      }).join('');

      explainTermChips.querySelectorAll('.term-chip').forEach(function (chip) {
        chip.addEventListener('click', function () {
          openGlossary(chip.dataset.term);
        });
      });

      // Samenvatting modal
      summaryDatesGrid.innerHTML = DATA.SUMMARY_DATES.map(function (sd) {
        return (
          '<article class="summary-date-card ' + sd.cls + '">' +
            '<div class="summary-date-head">' +
              '<h3>' + sd.title + '</h3>' +
              '<span class="summary-date-tag">' + sd.tag + '</span>' +
            '</div>' +
            '<div class="summary-kv">' +
              sd.rows.map(function (r) {
                return '<div><strong>' + r.k + ':</strong> ' + r.v + '</div>';
              }).join('') +
            '</div>' +
            '<div class="summary-card-foot">' +
              '<button type="button" class="glossary-jump-btn" data-jump-day="' + sd.day + '">Toon in 3D &rarr;</button>' +
            '</div>' +
          '</article>'
        );
      }).join('');

      summaryDatesGrid.querySelectorAll('[data-jump-day]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          summaryModal.classList.add('hidden');
          setPlaying(false);
          state.day = Number(btn.dataset.jumpDay);
          syncAll();
        });
      });

      summaryText.textContent = DATA.SUMMARY_TEXT;
    }

    // =======================================================================
    // Begrippenlijst Modal
    // =======================================================================
    function buildGlossaryFilters() {
      const filters = [
        { id: 'all', label: 'Alle onderdelen' },
        { id: 'baan', label: '01 Aardbaan & Hemelbol' },
        { id: 'aarde', label: '02 Aarde & Polen' },
        { id: 'instraling', label: '03 Zonlicht & Spreiding' }
      ];
      glossaryFiltersWrap.innerHTML = filters.map(function (f) {
        return (
          '<button type="button" class="glossary-filter-btn' +
          (f.id === glossaryCat ? ' is-active' : '') +
          '" data-gcat="' + f.id + '">' + f.label + '</button>'
        );
      }).join('');

      glossaryFiltersWrap.querySelectorAll('.glossary-filter-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          glossaryCat = btn.dataset.gcat;
          glossaryFiltersWrap.querySelectorAll('.glossary-filter-btn').forEach(function (b) {
            b.classList.toggle('is-active', b === btn);
          });
          renderGlossaryList();
        });
      });
    }

    function renderGlossaryList() {
      const q = (glossarySearch.value || '').trim().toLowerCase();
      const items = DATA.GLOSSARY.filter(function (it) {
        if (glossaryLevel !== 'all' && it.level !== glossaryLevel) return false;
        if (glossaryCat !== 'all' && it.category !== glossaryCat) return false;
        if (q) {
          const hay = (it.term + ' ' + it.def + ' ' + it.extra).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      glossaryCount.textContent = 'Begrippenlijst · ' + items.length + ' van ' + DATA.GLOSSARY.length + ' begrippen';

      if (items.length === 0) {
        glossaryList.innerHTML = '<div class="glossary-empty">Geen begrippen gevonden voor deze zoekopdracht of filter.</div>';
        return;
      }

      glossaryList.innerHTML = items.map(function (it) {
        const idx = DATA.GLOSSARY.indexOf(it);
        return (
          '<article class="glossary-item">' +
            '<div class="glossary-item-head">' +
              '<h3 class="glossary-term">' + it.term + '</h3>' +
              '<div class="glossary-item-tags">' +
                '<span class="glossary-level-tag level-' + it.level + '">' +
                  (it.level === 'onderbouw' ? 'Onderbouw' : 'Bovenbouw') +
                '</span>' +
                '<span class="glossary-sec-tag">' + it.categoryLabel + '</span>' +
              '</div>' +
            '</div>' +
            '<p class="glossary-def">' + it.def + '</p>' +
            '<p class="glossary-extra">' + it.extra + '</p>' +
            '<div class="glossary-item-foot">' +
              '<button type="button" class="glossary-jump-btn" data-gidx="' + idx + '">Bekijk in 3D &rarr;</button>' +
            '</div>' +
          '</article>'
        );
      }).join('');

      glossaryList.querySelectorAll('.glossary-jump-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const it = DATA.GLOSSARY[Number(btn.dataset.gidx)];
          glossaryModal.classList.add('hidden');
          if (it && it.jump) {
            applyJumpAction(it.jump);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        });
      });
    }

    function openGlossary(initialQuery) {
      glossarySearch.value = initialQuery || '';
      glossaryLevel = 'all';
      glossaryCat = 'all';
      glossaryLevelBtns.forEach(function (b) {
        b.classList.toggle('is-active', b.dataset.level === 'all');
      });
      buildGlossaryFilters();
      renderGlossaryList();
      glossaryModal.classList.remove('hidden');
      if (!initialQuery) glossarySearch.focus();
    }

    // =======================================================================
    // Synchronisatie van alle 3 vensters + HUD-badges + knoppen
    // =======================================================================
    function syncTopPresetHighlight() {
      let activeKey = 'orbit';
      if (state.showBeams) activeKey = 'beams';
      else if (state.leftMode === 'celestial') activeKey = 'celestial';
      else if (state.earthView === 'sun') activeKey = 'sunview';

      sectionPills.forEach(function (pill) {
        const on = pill.dataset.preset === activeKey;
        pill.classList.toggle('active', on);
        pill.setAttribute('aria-pressed', String(on));
      });
    }

    function updateReadouts() {
      const m = DATA.getObserverMetrics(state.day, state.lat);
      const astro = m.astro;
      const dateInfo = astro.dateInfo;

      // 1) Linker hoekbadge: loodrechte zonnestand
      subsolarLatText.textContent = astro.subsolarLabel;
      subsolarDateText.textContent = dateInfo.formatted;
      if (state.leftMode === 'celestial') {
        const sign = astro.declDeg >= -0.04 ? '+' : '−';
        subsolarMetaText.textContent =
          'Declinatie ' + sign + DATA.fmtNL(Math.abs(astro.declDeg), 1) + '° · RK ' +
          DATA.fmtNL(astro.raHours, 1) + ' u';
        orbitDragHint.textContent = 'Sleep de zon langs de ecliptica om de datum te wijzigen';
      } else {
        subsolarMetaText.textContent = 'Aardas-helling 23,5°';
        orbitDragHint.textContent = 'Sleep de aarde langs de baan om de datum te wijzigen';
      }

      // 2) Rechterboven badges
      observerLatReadout.textContent = DATA.formatLat(state.lat, 1);

      const showBeamsBadge = state.showBeams && state.earthView === 'side';
      beamsCompareBadge.classList.toggle('hidden', !showBeamsBadge);
      if (showBeamsBadge) {
        const b = m.bundleB;
        beamAText.innerHTML = '<strong>Bundel A</strong> (subsolair): 90&deg; &middot; 1,0&times; atm. &middot; 1,0&times; vlak';
        beamBText.innerHTML =
          '<strong>Bundel B</strong> (' + b.latDeg + '&deg; NB): ' +
          Math.round(b.elevDeg) + '&deg; &middot; ' +
          DATA.fmtNL(b.atmFactor, 1) + '&times; atm. &middot; ' +
          DATA.fmtNL(b.spreadFactor, 1) + '&times; vlak';
      }

      // 3) Rechtsonder infobox (Zonlichthoek vs. Zonnestraalspreiding)
      if (state.surfaceMode === 'angle') {
        const elevTxt = m.isPolarNight
          ? '0,0° (poolnacht)'
          : (m.elevDeg >= 89.7 ? '90,0° (loodrecht)' : DATA.fmtNL(m.elevDeg, 1) + '°');
        surfaceInfobox.innerHTML =
          '<div class="sb-row"><span class="sb-label">Seizoen:</span><span class="sb-val">' + m.season.label + '</span></div>' +
          '<div class="sb-row"><span class="sb-label">Hoek van instraling:</span><span class="sb-val is-warm">' + elevTxt + '</span></div>' +
          '<div class="sb-row"><span class="sb-label">Daglengte:</span><span class="sb-val is-sea">' + m.dayLengthText + '</span></div>' +
          '<div class="sb-row"><span class="sb-label">Breedte:</span><span class="sb-val">' + DATA.formatLat(state.lat, 1) + '</span></div>';
      } else {
        const elevTxt = m.isPolarNight
          ? '0,0° (poolnacht)'
          : (m.elevDeg >= 89.7 ? '90,0° (loodrecht)' : DATA.fmtNL(m.elevDeg, 1) + '°');
        const spreadTxt = m.isPolarNight
          ? '— (geen zon)'
          : DATA.fmtNL(m.spreadFactor, 2) + '× (t.o.v. 90°)';
        const pct = m.isPolarNight ? 0 : m.insolationPct;
        surfaceInfobox.innerHTML =
          '<div class="sb-row"><span class="sb-label">Hoek van instraling:</span><span class="sb-val is-warm">' + elevTxt + '</span></div>' +
          '<div class="sb-row"><span class="sb-label">Instraling van max.:</span><span class="sb-val is-warm">' + DATA.fmtNL(pct, 1) + '%</span></div>' +
          '<div class="sb-row"><span class="sb-label">Verlicht oppervlak:</span><span class="sb-val">' + spreadTxt + '</span></div>' +
          '<div class="sb-meter" aria-hidden="true"><div class="sb-meter-fill" style="width:' + pct.toFixed(1) + '%"></div></div>' +
          '<div class="sb-row"><span class="sb-label">Breedte:</span><span class="sb-val">' + DATA.formatLat(state.lat, 1) + '</span></div>';
      }

      // 4) Tijdlijn positie & datum-chips
      const frac = ((state.day - 1) / 365) * 100;
      dayMarker.style.left = DATA.clamp(frac, 0, 100).toFixed(3) + '%';
      timelineDatePill.textContent = dateInfo.formatted;
      monthTrack.setAttribute('aria-valuenow', String(dateInfo.dayInt));
      monthTrack.setAttribute('aria-valuetext', dateInfo.formatted);

      monthCells.forEach(function (cell, idx) {
        cell.classList.toggle('is-current', idx === dateInfo.monthIndex);
      });

      dateChips.forEach(function (chip) {
        const target = Number(chip.dataset.day);
        const diff = Math.min(Math.abs(state.day - target), 365 - Math.abs(state.day - target));
        chip.classList.toggle('active', diff < 1.6);
      });

      // 5) Breedte-snelkeuze chips
      latChips.forEach(function (chip) {
        const target = Number(chip.dataset.lat);
        chip.classList.toggle('active', Math.abs(state.lat - target) < 0.3);
      });
    }

    function syncControlsUI() {
      leftModeBtns.forEach(function (b) {
        const on = b.dataset.leftMode === state.leftMode;
        b.classList.toggle('active', on);
        b.setAttribute('aria-checked', String(on));
      });

      earthViewBtns.forEach(function (b) {
        const on = b.dataset.earthView === state.earthView;
        b.classList.toggle('active', on);
        b.setAttribute('aria-checked', String(on));
      });

      surfaceModeBtns.forEach(function (b) {
        const on = b.dataset.surfaceMode === state.surfaceMode;
        b.classList.toggle('active', on);
        b.setAttribute('aria-checked', String(on));
      });

      chkSubsolar.checked = state.showSubsolar;
      chkOrbitLabels.checked = state.showOrbitLabels;
      chkBeams.checked = state.showBeams;
      if (chkBeamsLabel) chkBeamsLabel.classList.toggle('is-checked', state.showBeams);
      chkAtmosphere.checked = state.showAtmosphere;
      chkEarthLabels.checked = state.showEarthLabels;

      syncTopPresetHighlight();
    }

    function syncAll() {
      syncControlsUI();
      updateReadouts();

      if (orbitScene) {
        orbitScene.setState({
          mode: state.leftMode,
          day: state.day,
          lat: state.lat,
          showSubsolar: state.showSubsolar,
          showLabels: state.showOrbitLabels
        });
      }
      if (draw3d) {
        draw3d.setScope(state.leftMode);
      }
      if (earthScene) {
        earthScene.setState({
          day: state.day,
          lat: state.lat,
          earthView: state.earthView,
          showBeams: state.showBeams,
          showAtmosphere: state.showAtmosphere,
          showLabels: state.showEarthLabels
        });
      }
      if (surfaceView) {
        surfaceView.setState({
          mode: state.surfaceMode,
          day: state.day,
          lat: state.lat
        });
      }
    }

    function setPlaying(on) {
      state.isPlaying = Boolean(on);
      btnPlayAnim.classList.toggle('is-playing', state.isPlaying);
      btnPlayAnim.setAttribute('aria-pressed', String(state.isPlaying));
      playIcon.innerHTML = state.isPlaying ? '&#10074;&#10074;' : '&#9654;';
      playLabel.textContent = state.isPlaying ? 'Pauzeer' : 'Start animatie';
    }

    function applyPreset(presetKey) {
      const cfg = DATA.PRESETS[presetKey];
      if (!cfg) return;
      state.leftMode = cfg.leftMode;
      state.earthView = cfg.earthView;
      state.surfaceMode = cfg.surfaceMode;
      state.showBeams = cfg.showBeams;
      state.showSubsolar = cfg.showSubsolar;
      syncAll();
    }

    function applyJumpAction(action) {
      setPlaying(false);
      if (action.preset) {
        const cfg = DATA.PRESETS[action.preset];
        if (cfg) {
          state.leftMode = cfg.leftMode;
          state.earthView = cfg.earthView;
          state.surfaceMode = cfg.surfaceMode;
          state.showBeams = cfg.showBeams;
          state.showSubsolar = cfg.showSubsolar;
        }
      }
      if (action.day != null) state.day = DATA.wrapDay(action.day);
      if (action.lat != null) state.lat = DATA.clamp(action.lat, -90, 90);
      syncAll();
    }

    // =======================================================================
    // UI Event Listeners
    // =======================================================================
    sectionPills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        applyPreset(pill.dataset.preset);
      });
    });

    leftModeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.leftMode = btn.dataset.leftMode;
        syncAll();
      });
    });

    earthViewBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.earthView = btn.dataset.earthView;
        syncAll();
      });
    });

    surfaceModeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.surfaceMode = btn.dataset.surfaceMode;
        syncAll();
      });
    });

    latChips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        state.lat = Number(chip.dataset.lat);
        syncAll();
      });
    });

    chkSubsolar.addEventListener('change', function () {
      state.showSubsolar = chkSubsolar.checked;
      syncAll();
    });

    chkOrbitLabels.addEventListener('change', function () {
      state.showOrbitLabels = chkOrbitLabels.checked;
      syncAll();
    });

    chkBeams.addEventListener('change', function () {
      state.showBeams = chkBeams.checked;
      // Bundel A vs. B is het duidelijkst in Zijaanzicht
      if (state.showBeams && state.earthView === 'sun') {
        state.earthView = 'side';
      }
      syncAll();
    });

    chkAtmosphere.addEventListener('change', function () {
      state.showAtmosphere = chkAtmosphere.checked;
      syncAll();
    });

    chkEarthLabels.addEventListener('change', function () {
      state.showEarthLabels = chkEarthLabels.checked;
      syncAll();
    });

    btnResetOrbitCam.addEventListener('click', function () {
      if (orbitScene) orbitScene.resetCamera();
    });

    // Tijdlijn slepen & klikken
    let draggingTrack = false;
    function setDayFromTrackClientX(clientX) {
      const rect = monthTrack.getBoundingClientRect();
      if (rect.width <= 0) return;
      const frac = DATA.clamp((clientX - rect.left) / rect.width, 0, 1);
      state.day = DATA.clamp(1 + frac * 364.99, 1, 365.99);
      syncAll();
    }

    monthTrack.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      setPlaying(false);
      draggingTrack = true;
      setDayFromTrackClientX(e.clientX);
      try { monthTrack.setPointerCapture(e.pointerId); } catch (_) {}
    });

    monthTrack.addEventListener('pointermove', function (e) {
      if (!draggingTrack) return;
      setDayFromTrackClientX(e.clientX);
    });

    function stopTrackDrag(e) {
      if (!draggingTrack) return;
      draggingTrack = false;
      try { monthTrack.releasePointerCapture(e.pointerId); } catch (_) {}
    }

    monthTrack.addEventListener('pointerup', stopTrackDrag);
    monthTrack.addEventListener('pointercancel', stopTrackDrag);

    dateChips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        setPlaying(false);
        state.day = Number(chip.dataset.day);
        syncAll();
      });
    });

    btnPlayAnim.addEventListener('click', function () {
      setPlaying(!state.isPlaying);
    });

    speedBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.speed = Number(btn.dataset.speed);
        speedBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
      });
    });

    // Topbar modals & scroll
    btnScrollExplain.addEventListener('click', function () {
      const el = document.getElementById('explain-section');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    btnGlossary.addEventListener('click', function () { openGlossary(''); });
    glossaryClose.addEventListener('click', function () { glossaryModal.classList.add('hidden'); });
    glossaryModal.addEventListener('click', function (e) {
      if (e.target === glossaryModal) glossaryModal.classList.add('hidden');
    });
    glossarySearch.addEventListener('input', renderGlossaryList);
    glossaryLevelBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        glossaryLevel = btn.dataset.level;
        glossaryLevelBtns.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        renderGlossaryList();
      });
    });

    btnSummary.addEventListener('click', function () { summaryModal.classList.remove('hidden'); });
    summaryClose.addEventListener('click', function () { summaryModal.classList.add('hidden'); });
    btnSummaryContinue.addEventListener('click', function () { summaryModal.classList.add('hidden'); });
    btnSummaryBeams.addEventListener('click', function () {
      summaryModal.classList.add('hidden');
      applyJumpAction({ preset: 'beams', day: 355, lat: 52 });
    });
    summaryModal.addEventListener('click', function (e) {
      if (e.target === summaryModal) summaryModal.classList.add('hidden');
    });

    // Toetsenbordbediening (↑/↓ breedte, ←/→ datum, Spatie animatie, 1-4 presets, R reset, G begrippen)
    window.addEventListener('keydown', function (e) {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
        if (e.key === 'Escape') {
          glossaryModal.classList.add('hidden');
          summaryModal.classList.add('hidden');
        }
        return;
      }

      if (e.key === 'Escape') {
        glossaryModal.classList.add('hidden');
        summaryModal.classList.add('hidden');
        return;
      }
      if (!glossaryModal.classList.contains('hidden') || !summaryModal.classList.contains('hidden')) {
        return;
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        state.lat = DATA.clamp(state.lat + (e.shiftKey ? 5 : 1), -90, 90);
        syncAll();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        state.lat = DATA.clamp(state.lat - (e.shiftKey ? 5 : 1), -90, 90);
        syncAll();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPlaying(false);
        state.day = DATA.wrapDay(state.day + (e.shiftKey ? 7 : 1));
        syncAll();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPlaying(false);
        state.day = DATA.wrapDay(state.day - (e.shiftKey ? 7 : 1));
        syncAll();
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlaying(!state.isPlaying);
      } else if (e.key === '1') {
        applyPreset('orbit');
      } else if (e.key === '2') {
        applyPreset('celestial');
      } else if (e.key === '3') {
        applyPreset('sunview');
      } else if (e.key === '4') {
        applyPreset('beams');
      } else if (e.key === 'r' || e.key === 'R') {
        if (orbitScene) orbitScene.resetCamera();
      } else if (e.key === 'g' || e.key === 'G') {
        openGlossary('');
      }
    });

    // =======================================================================
    // Initialisatie 3D-scènes, ResizeObserver & Animatielus
    // =======================================================================
    buildTimeline();
    populateEditorialContent();

    TEX.loadEarthTextures().then(function (earthTextures) {
      orbitScene = ORBIT_MOD.createOrbitScene({
        canvas: orbitCanvas,
        frameEl: orbitFrame,
        labelsLayer: orbitLabelsLayer,
        earthTextures: earthTextures,
        onDayChange: function (newDay, stopPlay) {
          if (stopPlay !== false) setPlaying(false);
          else if (state.isPlaying) setPlaying(false);
          state.day = DATA.wrapDay(newDay);
          syncAll();
        }
      });

      earthScene = EARTH_MOD.createEarthScene({
        webglCanvas: earthWebglCanvas,
        overlayCanvas: earthOverlayCanvas,
        frameEl: earthFrame,
        earthTextures: earthTextures,
        onLatChange: function (newLat) {
          state.lat = DATA.clamp(newLat, -90, 90);
          syncAll();
        }
      });

      surfaceView = SURFACE_MOD.createSurfaceCanvas({
        canvas: surfaceCanvas,
        frameEl: surfaceFrame
      });

      if (window.GeoDraw3D && orbitScene && typeof orbitScene.getThreeContext === 'function') {
        const ctx = orbitScene.getThreeContext();
        draw3d = window.GeoDraw3D.create({
          scene: ctx.scene,
          camera: ctx.camera,
          canvas: ctx.canvas,
          renderer: ctx.renderer,
          toggleBtn: document.getElementById('btn-draw-3d'),
          fallbackDistance: 14,
          onActiveChange: function (isOn) {
            if (isOn && state.isPlaying) setPlaying(false);
          }
        });
      }

      function handleResize() {
        if (orbitScene) orbitScene.resize();
        if (earthScene) earthScene.resize();
        if (surfaceView) surfaceView.resize();
      }

      window.addEventListener('resize', handleResize);
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(handleResize);
        ro.observe(orbitFrame);
        ro.observe(earthFrame);
        ro.observe(surfaceFrame);
      }

      syncAll();

      // Verberg laadscherm soepel
      if (loadingOverlay) {
        loadingOverlay.classList.add('fade-out');
        setTimeout(function () {
          loadingOverlay.classList.add('hidden');
        }, 420);
      }

      let lastTs = performance.now();
      function animate(now) {
        requestAnimationFrame(animate);
        const dt = Math.min((now - lastTs) / 1000, 0.05);
        lastTs = now;

        if (state.isPlaying) {
          // 1× snelheid = 1 jaar per ~24 seconden (~15,2 dagen/sec)
          state.day = DATA.wrapDay(state.day + dt * 15.2 * state.speed);
          updateReadouts();
          orbitScene.setState({ day: state.day });
          earthScene.setState({ day: state.day });
          surfaceView.setState({ day: state.day });
        }

        orbitScene.render(dt, state.isPlaying);
        earthScene.render(dt, state.isPlaying);
        surfaceView.render(dt);
      }
      requestAnimationFrame(animate);
    });
  }

  window.initSeizoenenApp = initSeizoenenApp;
  if (!window.__waitForThree) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initSeizoenenApp);
    } else {
      initSeizoenenApp();
    }
  }
})();
