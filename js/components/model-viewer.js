/* ==========================================================================
   GeoAtlas — 3D Model Exhibit Viewer Controller (3-Column Museum Layout)
   Links: Uitleg, Leerdoelen, Begrippenlijst
   Midden: Three.js 3D Canvas + 3D Hotspots + Compass + Camera Transitions
   Rechts: Dynamische locatie-uitleg + Tijdlijn / Processtappen
   ========================================================================== */

window.GeoModelViewer = (function () {
  'use strict';

  let engine = null;
  let currentModel = null;
  let activeLeftTab = 'uitleg';
  let activeGlossaryLevel = 'all';
  let activeLocationId = null;
  let activeStepIndex = 0;

  // DOM references
  let viewerEl, workspaceEl, mobileTabsEl, layerTogglesEl, embedWrapEl, embedFrameEl;
  let titleEl, plateEl, metaEl, externalBtn;
  let leftContentEl, locDetailEl, timelineBoxEl, compassNeedleEl;
  let btnHotspots, btnProcesses, btnWater;
  let onCloseCallback = null;

  function init(onClose) {
    onCloseCallback = onClose;
    viewerEl = document.getElementById('model-viewer-view');
    workspaceEl = viewerEl.querySelector('.viewer-workspace');
    mobileTabsEl = document.getElementById('viewer-mobile-tabs');
    layerTogglesEl = viewerEl.querySelector('.viewer-layer-toggles');
    embedWrapEl = document.getElementById('viewer-embed-wrap');
    embedFrameEl = document.getElementById('viewer-embed-frame');
    titleEl = document.getElementById('viewer-title');
    plateEl = document.getElementById('viewer-plate');
    metaEl = document.getElementById('viewer-meta');
    externalBtn = document.getElementById('btn-external-sim');
    leftContentEl = document.getElementById('left-panel-content');
    locDetailEl = document.getElementById('location-detail-box');
    timelineBoxEl = document.getElementById('timeline-box');
    compassNeedleEl = document.getElementById('compass-needle');

    btnHotspots = document.getElementById('toggle-hotspots');
    btnProcesses = document.getElementById('toggle-processes');
    btnWater = document.getElementById('toggle-water');

    // Back button
    document.getElementById('btn-back-to-library').addEventListener('click', () => {
      close();
      if (onCloseCallback) onCloseCallback();
    });

    // Left panel tabs
    viewerEl.querySelectorAll('[data-left-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        activeLeftTab = tab.dataset.leftTab;
        viewerEl.querySelectorAll('[data-left-tab]').forEach((t) => {
          const on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', String(on));
        });
        renderLeftPanel();
      });
    });

    // Mobile panel switcher
    workspaceEl.dataset.mobilePanel = 'center';
    document.getElementById('viewer-mobile-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-panel]');
      if (!btn) return;
      workspaceEl.dataset.mobilePanel = btn.dataset.panel;
      document.querySelectorAll('#viewer-mobile-tabs .mobile-tab').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      if (btn.dataset.panel === 'center' && engine) {
        requestAnimationFrame(() => engine.resize());
      }
    });

    // 3D Topbar layer toggles
    btnHotspots.addEventListener('click', () => {
      const on = !btnHotspots.classList.contains('is-active');
      btnHotspots.classList.toggle('is-active', on);
      btnHotspots.setAttribute('aria-pressed', String(on));
      if (engine) engine.setHotspotsVisible(on);
    });

    btnProcesses.addEventListener('click', () => {
      const on = !btnProcesses.classList.contains('is-active');
      btnProcesses.classList.toggle('is-active', on);
      btnProcesses.setAttribute('aria-pressed', String(on));
      if (engine) engine.setLayerVisible('processen', on);
    });

    btnWater.addEventListener('click', () => {
      const on = !btnWater.classList.contains('is-active');
      btnWater.classList.toggle('is-active', on);
      btnWater.setAttribute('aria-pressed', String(on));
      if (engine) engine.setLayerVisible('water', on);
    });

    document.getElementById('btn-reset-camera').addEventListener('click', () => {
      if (engine) engine.resetView();
    });

    document.getElementById('btn-zoom-in').addEventListener('click', () => {
      if (engine) engine.zoomBy(0.84);
    });

    document.getElementById('btn-zoom-out').addEventListener('click', () => {
      if (engine) engine.zoomBy(1.18);
    });
  }

  function ensureEngine() {
    if (engine) return;
    const canvas = document.getElementById('viewer-canvas');
    const hotspotLayer = document.getElementById('viewer-hotspots-layer');
    engine = new window.GeoSceneEngine(canvas, hotspotLayer, {
      onCompassChange(deg) {
        if (compassNeedleEl) {
          compassNeedleEl.style.transform = `rotate(${deg.toFixed(1)}deg)`;
        }
      },
      onHotspotSelect(locId) {
        selectLocation(locId, false); // engine already flies camera
      }
    });
  }

  function open(modelId) {
    const model = window.GEO_ATLAS_DATA.models.find((m) => m.id === modelId);
    if (!model) return false;

    currentModel = model;
    activeLeftTab = 'uitleg';
    activeGlossaryLevel = 'all';
    activeStepIndex = 0;
    activeLocationId = model.locations && model.locations[0] ? model.locations[0].id : null;

    // Show overlay
    viewerEl.classList.remove('is-hidden');
    document.body.classList.add('viewer-open');

    // Update topbar
    const deGeoTag = window.DE_GEO_CURRICULUM ? window.DE_GEO_CURRICULUM.getCurriculumTag(model.id) : '';
    plateEl.textContent = deGeoTag ? `${deGeoTag} · ${model.plate}` : model.plate;
    titleEl.innerHTML = model.workInProgress
      ? `${model.title} <span class="viewer-wip-tag">Work in progress</span>`
      : model.title;
    metaEl.textContent = `${model.region} · ${model.coordinates} · Schaal ${model.scale}`;

    if (model.externalAppUrl) {
      externalBtn.href = model.externalAppUrl;
      externalBtn.textContent = `${model.externalAppLabel || 'Open in nieuw tabblad'} ↗`;
      externalBtn.classList.remove('is-hidden');
    } else {
      externalBtn.classList.add('is-hidden');
    }

    // Direct full standalone 3D simulation mode (Gletsjers & Subductiezones)
    if (model.directSimUrl && embedWrapEl && embedFrameEl) {
      workspaceEl.classList.add('is-hidden');
      if (mobileTabsEl) mobileTabsEl.classList.add('is-hidden');
      if (layerTogglesEl) layerTogglesEl.classList.add('is-hidden');
      embedWrapEl.classList.remove('is-hidden');
      embedFrameEl.title = `${model.title} — Interactieve 3D-simulatie`;
      embedFrameEl.src = model.directSimUrl;
      return true;
    }

    // Standard 3-column GeoAtlas exhibit viewer mode
    if (embedWrapEl && embedFrameEl) {
      embedWrapEl.classList.add('is-hidden');
      embedFrameEl.src = 'about:blank';
    }
    workspaceEl.classList.remove('is-hidden');
    if (mobileTabsEl) mobileTabsEl.classList.remove('is-hidden');
    if (layerTogglesEl) layerTogglesEl.classList.remove('is-hidden');

    // Reset layer toggle UI
    [btnHotspots, btnProcesses, btnWater].forEach((b) => {
      b.classList.add('is-active');
      b.setAttribute('aria-pressed', 'true');
    });

    // Reset left tab buttons
    viewerEl.querySelectorAll('[data-left-tab]').forEach((t) => {
      const on = t.dataset.leftTab === 'uitleg';
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
    });

    // Initialize or reuse Three.js scene engine
    ensureEngine();
    engine.resize();
    engine.loadModel(model);
    engine.setHotspotsVisible(true);

    // Apply initial timeline step & location
    if (model.timeline && model.timeline[0]) {
      engine.setTimelineState(model.timeline[0].stateValue);
    }
    if (activeLocationId) {
      engine.selectHotspot(activeLocationId, false);
    }

    renderLeftPanel();
    renderLocationDetail();
    renderTimeline();

    // Ensure proper resize after DOM layout paint
    requestAnimationFrame(() => engine && engine.resize());
    return true;
  }

  function close() {
    if (!viewerEl) return;
    if (engine && typeof engine.setDrawActive === 'function') {
      engine.setDrawActive(false);
    }
    viewerEl.classList.add('is-hidden');
    document.body.classList.remove('viewer-open');
    if (embedFrameEl) embedFrameEl.src = 'about:blank';
    currentModel = null;
  }

  function selectLocation(locId, flyCamera = true) {
    if (!currentModel) return;
    const found = currentModel.locations.find((l) => l.id === locId);
    if (!found) return;
    activeLocationId = locId;
    if (engine) engine.selectHotspot(locId, flyCamera);
    renderLocationDetail();
  }

  function selectTimelineStep(index) {
    if (!currentModel || !currentModel.timeline) return;
    const clamped = Math.max(0, Math.min(currentModel.timeline.length - 1, index));
    activeStepIndex = clamped;
    const step = currentModel.timeline[clamped];

    if (engine) {
      engine.setTimelineState(step.stateValue);
      if (step.cameraPos && step.cameraTarget) {
        engine.flyTo(step.cameraPos, step.cameraTarget, 860);
      }
    }

    if (step.focusLocationId) {
      activeLocationId = step.focusLocationId;
      if (engine) engine.selectHotspot(step.focusLocationId, false);
      renderLocationDetail();
    }

    renderTimeline();
  }

  function renderLeftPanel() {
    if (!currentModel) return;

    if (activeLeftTab === 'uitleg') {
      leftContentEl.innerHTML = `
        <h2 class="info-subtitle">${currentModel.subtitle}</h2>
        <div class="info-badges">
          <span class="info-tag">${currentModel.theme}</span>
          <span class="info-tag">${currentModel.difficulty}</span>
        </div>
        ${currentModel.overview.map((p) => `<p class="info-paragraph">${p}</p>`).join('')}
        <div class="case-study-box">
          <div class="case-study-label">Praktijkvoorbeeld · ${currentModel.region}</div>
          <p class="case-study-text">${currentModel.caseStudy}</p>
        </div>
      `;
    } else if (activeLeftTab === 'leerdoelen') {
      leftContentEl.innerHTML = `
        <h2 class="info-subtitle">Leerdoelen bij dit model</h2>
        <p class="info-paragraph">Na het bestuderen van deze interactieve 3D-plaat kun je:</p>
        <ol class="goals-list">
          ${currentModel.learningGoals.map((g, i) => `
            <li class="goal-item">
              <span class="goal-num">0${i + 1}</span>
              <span>${g}</span>
            </li>
          `).join('')}
        </ol>
      `;
    } else if (activeLeftTab === 'begrippen') {
      const allTerms = currentModel.glossary || [];
      const filteredTerms = allTerms.filter((item) => {
        const lvl = item.level || 'onderbouw';
        return activeGlossaryLevel === 'all' || lvl === activeGlossaryLevel;
      });

      leftContentEl.innerHTML = `
        <h2 class="info-subtitle">Begrippenlijst</h2>
        <p class="info-paragraph">Filter op leerniveau of klik op een begrip om het onderdeel direct in het 3D-model te bekijken.</p>
        <div class="glossary-level-bar" role="group" aria-label="Filter begrippen op leerniveau">
          <button type="button" class="glossary-level-chip ${activeGlossaryLevel === 'all' ? 'is-active' : ''}" data-glossary-level="all">Alle (${allTerms.length})</button>
          <button type="button" class="glossary-level-chip ${activeGlossaryLevel === 'onderbouw' ? 'is-active' : ''}" data-glossary-level="onderbouw">Onderbouw</button>
          <button type="button" class="glossary-level-chip ${activeGlossaryLevel === 'bovenbouw' ? 'is-active' : ''}" data-glossary-level="bovenbouw">Bovenbouw</button>
        </div>
        <div class="glossary-list">
          ${filteredTerms.length === 0
            ? '<div class="glossary-empty">Geen begrippen voor dit leerniveau in dit model.</div>'
            : filteredTerms.map((item) => {
                const lvl = item.level || 'onderbouw';
                const lvlLabel = lvl === 'bovenbouw' ? 'Bovenbouw' : 'Onderbouw';
                return `
                  <button type="button" class="glossary-card" data-focus-loc="${item.focusLocationId || ''}">
                    <div class="glossary-term-row">
                      <span class="glossary-term">${item.term}</span>
                      <span class="glossary-level-tag level-${lvl}">${lvlLabel}</span>
                    </div>
                    <p class="glossary-def">${item.def}</p>
                    ${item.focusLocationId ? '<span class="glossary-focus-hint">Toon in 3D →</span>' : ''}
                  </button>
                `;
              }).join('')}
        </div>
      `;

      leftContentEl.querySelectorAll('[data-glossary-level]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeGlossaryLevel = btn.dataset.glossaryLevel;
          renderLeftPanel();
        });
      });

      leftContentEl.querySelectorAll('[data-focus-loc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const targetLoc = btn.dataset.focusLoc;
          if (targetLoc) selectLocation(targetLoc, true);
        });
      });
    }
  }

  function renderLocationDetail() {
    if (!currentModel || !currentModel.locations) return;
    const loc = currentModel.locations.find((l) => l.id === activeLocationId) || currentModel.locations[0];
    if (!loc) return;

    locDetailEl.innerHTML = `
      <div class="loc-header-row">
        <span class="loc-index-badge">Locatie ${loc.index}</span>
        <div class="loc-selector-strip" role="group" aria-label="Kies locatie in het 3D-model">
          ${currentModel.locations.map((l) => `
            <button type="button" class="loc-pill-btn ${l.id === loc.id ? 'is-active' : ''}"
                    data-select-loc="${l.id}" title="${l.name}">
              ${l.index}
            </button>
          `).join('')}
        </div>
      </div>
      <h2 class="loc-title">${loc.name}</h2>
      <p class="loc-summary">${loc.summary}</p>
      <p class="loc-details">${loc.details}</p>
      <div class="loc-metrics">
        ${loc.metrics.map((m) => `
          <div class="metric-cell">
            <span class="metric-label">${m.label}</span>
            <span class="metric-value">${m.value}</span>
          </div>
        `).join('')}
      </div>
    `;

    locDetailEl.querySelectorAll('[data-select-loc]').forEach((btn) => {
      btn.addEventListener('click', () => selectLocation(btn.dataset.selectLoc, true));
    });
  }

  function renderTimeline() {
    if (!currentModel || !currentModel.timeline) return;
    const steps = currentModel.timeline;

    timelineBoxEl.innerHTML = `
      <div class="timeline-header">
        <h3 class="timeline-heading">Processtappen &amp; tijdlijn</h3>
        <div class="timeline-nav-btns">
          <button type="button" class="step-nav-btn" id="btn-step-prev" ${activeStepIndex === 0 ? 'disabled' : ''}>← Vorige</button>
          <button type="button" class="step-nav-btn" id="btn-step-next" ${activeStepIndex === steps.length - 1 ? 'disabled' : ''}>Volgende →</button>
        </div>
      </div>
      <div class="timeline-steps">
        ${steps.map((s, idx) => `
          <button type="button" class="timeline-step-card ${idx === activeStepIndex ? 'is-active' : ''}" data-step-idx="${idx}">
            <div class="step-period">${s.period}</div>
            <div class="step-title">${s.title}</div>
            <p class="step-desc">${s.description}</p>
          </button>
        `).join('')}
      </div>
    `;

    timelineBoxEl.querySelectorAll('[data-step-idx]').forEach((card) => {
      card.addEventListener('click', () => selectTimelineStep(parseInt(card.dataset.stepIdx, 10)));
    });

    const prevBtn = document.getElementById('btn-step-prev');
    const nextBtn = document.getElementById('btn-step-next');
    if (prevBtn) prevBtn.addEventListener('click', () => selectTimelineStep(activeStepIndex - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => selectTimelineStep(activeStepIndex + 1));
  }

  return { init, open, close };
})();
