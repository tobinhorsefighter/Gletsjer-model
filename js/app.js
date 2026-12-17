/* ==========================================================================
   GeoAtlas 3D — Main Application Bootstrap & Hash Router
   Routes:
     #hoofdstukken / #collectie / #wereldkaart / #over
     #klas-1 / #klas-2 / #klas-3
     #hoofdstuk/<chapterId>
     #paragraaf/<paragraphId>
     #model/<modelId>
   ========================================================================== */

(function () {
  'use strict';

  let lastNonModelHash = '#hoofdstukken';

  function setHashSilently(nextHash) {
    if (!nextHash) return;
    if (!nextHash.startsWith('#model/')) {
      lastNonModelHash = nextHash;
    }
    if (window.location.hash !== nextHash) {
      history.replaceState(null, '', nextHash);
    }
  }

  function openModelRoute(modelId) {
    if (!modelId) return;
    const currentHash = window.location.hash || '#hoofdstukken';
    if (!currentHash.startsWith('#model/')) {
      lastNonModelHash = currentHash;
    }
    const targetHash = `#model/${modelId}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      window.GeoModelViewer.open(modelId);
    }
  }

  function closeModelRoute() {
    if (window.location.hash.startsWith('#model/')) {
      history.replaceState(null, '', lastNonModelHash || '#hoofdstukken');
    }
    window.GeoModelViewer.close();
  }

  function updateNavHighlight(activeKey) {
    document.querySelectorAll('.site-nav .nav-link').forEach((link) => {
      link.classList.toggle('is-active', link.dataset.nav === activeKey);
    });
  }

  function scrollToSection(sectionId) {
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function syncRoute(isInitial = false) {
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
    if (hash) lastNonModelHash = hash;

    if (hash === '#klas-1' || hash === '#klas-2' || hash === '#klas-3') {
      const gradeId = hash.slice(1);
      window.GeoGallery.selectGrade(gradeId, false);
      updateNavHighlight('hoofdstukken');
      scrollToSection('hoofdstukken-sectie');
      return;
    }

    if (hash.startsWith('#hoofdstuk/')) {
      const chId = hash.slice('#hoofdstuk/'.length).trim();
      window.GeoGallery.openChapter(chId, null, false);
      updateNavHighlight('hoofdstukken');
      scrollToSection('hoofdstukken-sectie');
      return;
    }

    if (hash.startsWith('#paragraaf/')) {
      const paraId = hash.slice('#paragraaf/'.length).trim();
      window.GeoGallery.openParagraph(paraId, false);
      updateNavHighlight('hoofdstukken');
      return;
    }

    const sectionMap = {
      '#hoofdstukken': 'hoofdstukken-sectie',
      '#hoofdstukken-sectie': 'hoofdstukken-sectie',
      '#collectie': 'hoofdstukken-sectie',
      '#collectie-sectie': 'hoofdstukken-sectie',
      '#wereldkaart': 'wereldkaart-sectie',
      '#wereldkaart-sectie': 'wereldkaart-sectie',
      '#over': 'over-sectie',
      '#over-sectie': 'over-sectie'
    };

    let navKey = 'hoofdstukken';
    if (hash.startsWith('#wereldkaart')) navKey = 'wereldkaart';
    else if (hash.startsWith('#over')) navKey = 'over';
    updateNavHighlight(navKey);

    if (sectionMap[hash] && !isInitial) {
      scrollToSection(sectionMap[hash]);
    } else if (sectionMap[hash] && isInitial && hash !== '#hoofdstukken') {
      scrollToSection(sectionMap[hash]);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.GeoHeroRelief.init();
    window.GeoWorldMap.init(openModelRoute);
    window.GeoGallery.init(openModelRoute, setHashSilently);
    window.GeoModelViewer.init(closeModelRoute);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && window.location.hash.startsWith('#model/')) {
        closeModelRoute();
      }
    });

    window.addEventListener('hashchange', () => syncRoute(false));

    if (window.location.hash) {
      syncRoute(true);
    }
  });
})();
