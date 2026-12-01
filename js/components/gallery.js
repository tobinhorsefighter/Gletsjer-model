/* ==========================================================================
   GeoAtlas — Responsive Editorial Collection Gallery & Filters
   ========================================================================== */

window.GeoGallery = (function () {
  'use strict';

  function init(onOpenModel) {
    const galleryEl = document.getElementById('models-gallery');
    const countEl = document.getElementById('collection-count');
    const themeWrap = document.getElementById('theme-filters');
    const diffWrap = document.getElementById('difficulty-filters');

    if (!galleryEl || !window.GEO_ATLAS_DATA) return;

    const allModels = window.GEO_ATLAS_DATA.models;
    let activeTheme = 'all';
    let activeDifficulty = 'all';

    function render() {
      const filtered = allModels.filter((m) => {
        const themeMatch = activeTheme === 'all' || m.theme === activeTheme;
        const diffMatch = activeDifficulty === 'all' || m.difficulty === activeDifficulty;
        return themeMatch && diffMatch;
      });

      if (countEl) {
        countEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'plaat' : 'platen'}`;
      }

      if (filtered.length === 0) {
        galleryEl.innerHTML = `
          <div class="gallery-empty">
            Geen 3D-modellen gevonden voor deze combinatie van thema en niveau.
          </div>
        `;
        return;
      }

      // Only apply asymmetric featured spans when showing full collection so filtered rows stay balanced
      const useEditorialSpans = activeTheme === 'all' && activeDifficulty === 'all';

      galleryEl.innerHTML = filtered.map((m) => {
        const layoutClass = useEditorialSpans ? `layout-${m.cardLayout || 'standard'}` : '';
        return `
          <article class="model-card ${layoutClass}" data-model-card="${m.id}">
            <div class="card-media-wrap">
              <img class="card-media" src="${m.previewImage}" alt="Geologische maquette: ${m.title}" loading="lazy" />
              <span class="card-plate-tag">${m.plate}</span>
              ${m.workInProgress ? '<span class="card-wip-tag">Work in progress</span>' : ''}
            </div>
            <div class="card-body">
              <div class="card-meta-row">
                <span class="card-theme">${m.theme}</span>
                <span class="card-difficulty">${m.difficulty}</span>
              </div>
              <h3 class="card-title">${m.title}</h3>
              <p class="card-desc">${m.shortDesc}</p>
              ${m.workInProgress ? '<p class="card-wip-note">Work in progress — dit 3D-model is nog in ontwikkeling.</p>' : ''}
              <div class="card-footer">
                <span class="card-region" title="${m.region}">${m.region}</span>
                <button type="button" class="btn-open-model" data-open-model="${m.id}">
                  Open 3D-model <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </article>
        `;
      }).join('');

      galleryEl.querySelectorAll('[data-open-model]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          onOpenModel(btn.dataset.openModel);
        });
      });

      galleryEl.querySelectorAll('[data-model-card]').forEach((card) => {
        card.addEventListener('click', () => {
          onOpenModel(card.dataset.modelCard);
        });
      });
    }

    if (themeWrap) {
      themeWrap.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-theme]');
        if (!btn) return;
        activeTheme = btn.dataset.theme;
        themeWrap.querySelectorAll('[data-theme]').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
        render();
      });
    }

    if (diffWrap) {
      diffWrap.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-difficulty]');
        if (!btn) return;
        activeDifficulty = btn.dataset.difficulty;
        diffWrap.querySelectorAll('[data-difficulty]').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
        render();
      });
    }

    render();
  }

  return { init };
})();
