/* ==========================================================================
   GeoAtlas — Standalone Wereldkaart-lespagina (wereldkaart.html)
   Schermvullende interactieve wereldkaart met uitklapbaar Kaartlagen-menu,
   actieve laag-chips, les-presets, vrij zoom/pan en volledig scherm.
   ========================================================================== */

(function () {
  'use strict';

  const LAYER_LABELS = {
    relief: 'Reliëf',
    climate: 'Klimaatzones',
    density: 'Bevolkingsdichtheid',
    currents: 'Zeestromen & gyres',
    plates: 'Plaatgrenzen',
    rivers: 'Rivieren',
    mountains: 'Gebergten',
    latitudes: 'Breedtegraden',
    countries: 'Landennamen',
    capitals: 'Hoofdsteden',
    profile: 'Hoogteprofiel'
  };

  const LAYER_ORDER = [
    'relief', 'climate', 'density',
    'currents', 'plates', 'rivers', 'mountains', 'latitudes',
    'countries', 'capitals', 'profile'
  ];

  const PRESETS = {
    fysisch: {
      relief: true, climate: false, density: false,
      currents: false, plates: true, rivers: false, mountains: false, latitudes: false,
      countries: false, capitals: false, profile: false
    },
    klimaat: {
      relief: false, climate: true, density: false,
      currents: false, plates: false, rivers: false, mountains: false, latitudes: true,
      countries: false, capitals: false, profile: false
    },
    zeestromen: {
      relief: false, climate: true, density: false,
      currents: true, plates: false, rivers: false, mountains: false, latitudes: false,
      countries: false, capitals: false, profile: false
    },
    topografie: {
      relief: false, climate: false, density: false,
      currents: false, plates: false, rivers: true, mountains: false, latitudes: false,
      countries: true, capitals: true, profile: false
    },
    bevolking: {
      relief: false, climate: false, density: true,
      currents: false, plates: false, rivers: false, mountains: false, latitudes: false,
      countries: true, capitals: false, profile: false
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    if (!window.GeoWorldMap) return;

    const menuWrapEl = document.getElementById('wm-layers-menu-wrap');
    const menuTriggerBtn = document.getElementById('btn-layers-menu');
    const menuPopoverEl = document.getElementById('wm-layers-popover');
    const layersCountEl = document.getElementById('wm-layers-count');
    const activePillsEl = document.getElementById('wm-active-pills');
    const baseNoneBtn = document.getElementById('btn-base-none');
    const fullscreenTargetEl = document.getElementById('wm-fullscreen-wrap') || document.getElementById('wm-map-frame');
    const fullscreenBtn = document.getElementById('btn-map-fullscreen');

    let mapApi = null;
    let menuOpen = false;

    function setMenuOpen(open) {
      menuOpen = Boolean(open);
      if (menuPopoverEl) menuPopoverEl.classList.toggle('is-hidden', !menuOpen);
      if (menuTriggerBtn) {
        menuTriggerBtn.classList.toggle('is-open', menuOpen);
        menuTriggerBtn.setAttribute('aria-expanded', String(menuOpen));
      }
    }

    function syncLayersUi(state) {
      if (!state || !state.layers) return;
      const layers = state.layers;

      // "Alleen basiskaart" actief als geen van de 3 thematische lagen aan staat
      const noBaseTheme = !layers.relief && !layers.climate && !layers.density;
      if (baseNoneBtn) {
        baseNoneBtn.classList.toggle('is-active', noBaseTheme);
        baseNoneBtn.setAttribute('aria-pressed', String(noBaseTheme));
      }

      const activeKeys = LAYER_ORDER.filter((k) => Boolean(layers[k]));
      if (layersCountEl) {
        layersCountEl.textContent = String(activeKeys.length);
      }

      if (activePillsEl) {
        activePillsEl.innerHTML = activeKeys.map((key) => `
          <button type="button" class="wm-active-pill" data-dismiss-layer="${key}" title="Zet ${LAYER_LABELS[key]} uit">
            <span>${LAYER_LABELS[key]}</span>
            <span class="wm-pill-x" aria-hidden="true">×</span>
          </button>
        `).join('');

        activePillsEl.querySelectorAll('[data-dismiss-layer]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (!mapApi) return;
            const k = btn.dataset.dismissLayer;
            if (k === 'profile') {
              mapApi.setProfileActive(false);
            } else {
              mapApi.setLayerActive(k, false);
            }
          });
        });
      }
    }

    mapApi = window.GeoWorldMap.init(null, {
      enablePanZoom: true,
      showPins: false,
      showModelsDrawer: false,
      onStateChange: syncLayersUi
    });

    if (!mapApi) return;
    syncLayersUi(mapApi.getState());

    // Kaartlagen-menu openen / sluiten
    if (menuTriggerBtn) {
      menuTriggerBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setMenuOpen(!menuOpen);
      });
    }

    document.addEventListener('click', (e) => {
      if (!menuOpen) return;
      if (menuWrapEl && !menuWrapEl.contains(e.target)) {
        setMenuOpen(false);
      }
    });

    // "Alleen basiskaart" knop zet Reliëf, Klimaatzones & Bevolkingsdichtheid uit
    if (baseNoneBtn) {
      baseNoneBtn.addEventListener('click', () => {
        mapApi.setLayerActive('relief', false);
        mapApi.setLayerActive('climate', false);
        mapApi.setLayerActive('density', false);
      });
    }

    // Snelle les-presets
    document.querySelectorAll('[data-map-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cfg = PRESETS[btn.dataset.mapPreset];
        if (!cfg) return;
        Object.keys(cfg).forEach((k) => {
          if (k === 'profile') {
            mapApi.setProfileActive(cfg[k]);
          } else {
            mapApi.setLayerActive(k, cfg[k]);
          }
        });
      });
    });

    // Volledig scherm (Fullscreen API) voor het digibord
    function syncFullscreenButton() {
      if (!fullscreenBtn) return;
      const isFs = document.fullscreenElement === fullscreenTargetEl;
      fullscreenBtn.classList.toggle('is-active', isFs);
      fullscreenBtn.setAttribute('aria-pressed', String(isFs));
      fullscreenBtn.textContent = isFs ? 'Sluit volledig scherm' : 'Volledig scherm';
    }

    if (fullscreenBtn && fullscreenTargetEl) {
      if (!document.fullscreenEnabled && !fullscreenTargetEl.requestFullscreen) {
        fullscreenBtn.classList.add('is-hidden');
      } else {
        fullscreenBtn.addEventListener('click', () => {
          if (document.fullscreenElement === fullscreenTargetEl) {
            if (document.exitFullscreen) document.exitFullscreen();
          } else if (fullscreenTargetEl.requestFullscreen) {
            fullscreenTargetEl.requestFullscreen().catch(() => { /* ignore user/browser block */ });
          }
        });
        document.addEventListener('fullscreenchange', syncFullscreenButton);
      }
    }

    // Sneltoetsen voor in de klas (+, -, 0, Escape)
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menuOpen) {
        setMenuOpen(false);
        return;
      }
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        mapApi.zoomBy(0.74);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        mapApi.zoomBy(1.35);
      } else if (e.key === '0') {
        e.preventDefault();
        mapApi.resetView();
      }
    });

    // Optionele URL-parameters voor directe leslinks, bijv.:
    // wereldkaart.html?laag=bevolking&landen=aan&hoofdsteden=aan&rivieren=aan
    const params = new URLSearchParams(window.location.search);
    const layerParam = (params.get('laag') || '').toLowerCase();
    if (layerParam === 'klimaat' || layerParam === 'climate') {
      mapApi.setLayerActive('relief', false);
      mapApi.setLayerActive('climate', true);
    } else if (layerParam === 'bevolking' || layerParam === 'dichtheid' || layerParam === 'density') {
      mapApi.setLayerActive('relief', false);
      mapApi.setLayerActive('density', true);
    } else if (layerParam === 'basis' || layerParam === 'geen') {
      mapApi.setLayerActive('relief', false);
    } else if (layerParam === 'relief' || layerParam === 'reliëf') {
      mapApi.setLayerActive('climate', false);
      mapApi.setLayerActive('density', false);
      mapApi.setLayerActive('relief', true);
    }

    const toggleParam = (names, layerKey) => {
      for (let i = 0; i < names.length; i++) {
        const v = (params.get(names[i]) || '').toLowerCase();
        if (v === 'aan' || v === '1' || v === 'true') mapApi.setLayerActive(layerKey, true);
        else if (v === 'uit' || v === '0' || v === 'false') mapApi.setLayerActive(layerKey, false);
      }
    };

    toggleParam(['zeestromen', 'stromen', 'gyres', 'currents'], 'currents');
    toggleParam(['platen', 'plaatgrenzen'], 'plates');
    toggleParam(['breedtegraden', 'parallellen'], 'latitudes');
    toggleParam(['rivieren'], 'rivers');
    toggleParam(['gebergten', 'bergen'], 'mountains');
    toggleParam(['landen', 'landennamen'], 'countries');
    toggleParam(['hoofdsteden', 'steden'], 'capitals');

    const continentParam = (params.get('continent') || '').toLowerCase();
    if (continentParam) {
      mapApi.selectContinent(continentParam);
    }

    const profileParam = (params.get('profiel') || '').toLowerCase();
    if (profileParam) {
      if (profileParam !== 'aan' && profileParam !== '1' && profileParam !== 'true') {
        mapApi.selectProfilePreset(profileParam);
      }
      mapApi.setProfileActive(true);
    }
  });
})();
