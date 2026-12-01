/* ==========================================================================
   GeoAtlas 3D — Main Application Bootstrap & Hash Router
   ========================================================================== */

(function () {
  'use strict';

  function openModelRoute(modelId) {
    if (!modelId) return;
    const targetHash = `#model/${modelId}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      window.GeoModelViewer.open(modelId);
    }
  }

  function closeModelRoute() {
    if (window.location.hash.startsWith('#model/')) {
      history.replaceState(null, '', '#collectie');
    }
    window.GeoModelViewer.close();
  }

  function syncRoute() {
    const hash = window.location.hash || '';
    if (hash.startsWith('#model/')) {
      const modelId = hash.slice('#model/'.length).trim();
      const opened = window.GeoModelViewer.open(modelId);
      if (!opened) {
        window.GeoModelViewer.close();
      }
      return;
    }

    window.GeoModelViewer.close();

    // Smooth section navigation for top-level anchors
    const sectionMap = {
      '#collectie': 'collectie-sectie',
      '#wereldkaart': 'wereldkaart-sectie',
      '#over': 'over-sectie'
    };
    const navKey = hash.replace('#', '') || 'collectie';
    document.querySelectorAll('.site-nav .nav-link').forEach((link) => {
      link.classList.toggle('is-active', link.dataset.nav === navKey);
    });

    if (sectionMap[hash]) {
      const el = document.getElementById(sectionMap[hash]);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    // Initialize components
    window.GeoHeroRelief.init();
    window.GeoWorldMap.init(openModelRoute);
    window.GeoGallery.init(openModelRoute);
    window.GeoModelViewer.init(closeModelRoute);

    // Keyboard shortcut: Escape closes active 3D model view
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && window.location.hash.startsWith('#model/')) {
        closeModelRoute();
      }
    });

    window.addEventListener('hashchange', syncRoute);

    // Handle initial hash (e.g. direct deep link to #model/subductiezones)
    if (window.location.hash.startsWith('#model/')) {
      syncRoute();
    }
  });
})();
