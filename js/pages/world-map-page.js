/* ==========================================================================
   GeoAtlas — Standalone Wereldkaart-lespagina (wereldkaart.html)
   Schermvullende interactieve wereldkaart zonder 3D-modellen of zijpaneel,
   met vrij in-/uitzoomen, pannen, volledig scherm en optionele URL-parameters.
   ========================================================================== */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    if (!window.GeoWorldMap) return;

    const mapApi = window.GeoWorldMap.init(null, {
      enablePanZoom: true,
      showPins: false,
      showModelsDrawer: false
    });

    if (!mapApi) return;

    const fullscreenTargetEl = document.getElementById('wm-fullscreen-wrap') || document.getElementById('wm-map-frame');
    const fullscreenBtn = document.getElementById('btn-map-fullscreen');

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

    // Sneltoetsen voor in de klas (+, -, 0)
    window.addEventListener('keydown', (e) => {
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
    // wereldkaart.html?laag=klimaat&continent=europa&profiel=alpen
    const params = new URLSearchParams(window.location.search);
    const layerParam = (params.get('laag') || '').toLowerCase();
    if (layerParam === 'klimaat' || layerParam === 'climate') {
      mapApi.setLayerActive('relief', false);
      mapApi.setLayerActive('climate', true);
    } else if (layerParam === 'relief' || layerParam === 'reliëf') {
      mapApi.setLayerActive('climate', false);
      mapApi.setLayerActive('relief', true);
    }

    const platesParam = (params.get('platen') || params.get('plaatgrenzen') || '').toLowerCase();
    if (platesParam === 'uit' || platesParam === '0' || platesParam === 'false') {
      mapApi.setLayerActive('plates', false);
    }

    const latParam = (params.get('breedtegraden') || params.get('parallellen') || '').toLowerCase();
    if (latParam === 'aan' || latParam === '1' || latParam === 'true') {
      mapApi.setLayerActive('latitudes', true);
    }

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
