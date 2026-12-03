/* ==========================================================================
   js/labels.js — Dynamische 3D-naar-2D geprojecteerde educatieve labels
   Verplichte onderdelen: Klif, Golfslag, Brandingsnis, Puin, Terugwijkende kustlijn
   ========================================================================== */

(function (global) {
  'use strict';

  function CoastLabels(containerEl, camera, terrain, onLabelClick) {
    this.container = containerEl;
    this.camera = camera;
    this.terrain = terrain;
    this.onLabelClick = onLabelClick;
    this.enabled = true;

    this.items = [];
    this._projVec = new THREE.Vector3();

    this._createDomLabels();
  }

  CoastLabels.prototype._createDomLabels = function () {
    const defs = global.COAST_DATA.LABELS;
    this.container.innerHTML = '';

    for (let i = 0; i < defs.length; i++) {
      const def = defs[i];

      const wrapper = document.createElement('div');
      wrapper.className = 'coast-label';
      wrapper.dataset.labelId = def.id;

      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'coast-label-pill';
      pill.innerHTML =
        '<span class="coast-label-dot" aria-hidden="true"></span>' +
        '<span>' + def.text + '</span>';

      pill.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.onLabelClick) {
          this.onLabelClick(def);
        }
      });

      const stem = document.createElement('div');
      stem.className = 'coast-label-stem';

      const anchor = document.createElement('div');
      anchor.className = 'coast-label-anchor';

      wrapper.appendChild(pill);
      wrapper.appendChild(stem);
      wrapper.appendChild(anchor);
      this.container.appendChild(wrapper);

      this.items.push({
        def: def,
        el: wrapper,
        worldPos: new THREE.Vector3()
      });
    }
  };

  CoastLabels.prototype.setEnabled = function (enabled) {
    this.enabled = enabled;
    this.container.style.display = enabled ? 'block' : 'none';
  };

  /**
   * Berekent de actuele 3D-wereldpositie van elk label op basis van de
   * daadwerkelijke, meebewegende klifgeometrie.
   */
  CoastLabels.prototype._computeAnchorPosition = function (id, progress, outVec) {
    if (id === 'klif') {
      const z = -5.5;
      const st = this.terrain.getCliffStateAt(z, progress);
      outVec.set(st.topX + 1.4, st.cliffTopY + 0.5, z);
    } else if (id === 'golfslag') {
      const z = 16.5;
      const st = this.terrain.getCliffStateAt(z, progress);
      outVec.set(st.footX - 10.5, 0.7, z);
    } else if (id === 'brandingsnis') {
      const z = -4.0;
      const st = this.terrain.getCliffStateAt(z, progress);
      outVec.set(st.footX + Math.max(0.3, st.notchDepth * 0.45), 1.65, z);
    } else if (id === 'puin') {
      const z = 7.2;
      const st = this.terrain.getCliffStateAt(z, progress);
      outVec.set(st.initialX + 2.4, 2.35, z);
    } else if (id === 'terugwijking') {
      const z = -9.5;
      const st = this.terrain.getCliffStateAt(z, progress);
      const midX = (st.initialX + st.footX) * 0.5;
      outVec.set(midX - 0.8, 0.75, z);
    }
  };

  /**
   * Projecteert alle zichtbare 3D-labels naar schermcoördinaten.
   */
  CoastLabels.prototype.update = function (progress, currentPhaseIndex, viewportW, viewportH) {
    if (!this.enabled) return;

    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      const def = item.def;

      const inPhaseWindow =
        progress >= def.minProgress && progress <= def.maxProgress;

      if (!inPhaseWindow) {
        item.el.classList.add('is-hidden-label');
        continue;
      }

      this._computeAnchorPosition(def.id, progress, item.worldPos);

      this._projVec.copy(item.worldPos).project(this.camera);

      // Verberg label wanneer het achter de camera of buiten het beeld valt
      const isBehind = this._projVec.z > 1.0 || this._projVec.z < -1.0;
      const sx = (this._projVec.x * 0.5 + 0.5) * viewportW;
      const sy = (-this._projVec.y * 0.5 + 0.5) * viewportH;
      const offScreen = sx < 30 || sx > viewportW - 30 || sy < 72 || sy > viewportH - 120;

      if (isBehind || offScreen) {
        item.el.classList.add('is-hidden-label');
        continue;
      }

      item.el.classList.remove('is-hidden-label');
      item.el.style.transform =
        'translate3d(' + sx.toFixed(1) + 'px, ' + sy.toFixed(1) + 'px, 0) translate(-50%, -100%)';

      const emphasized = def.emphasizePhases.indexOf(currentPhaseIndex) !== -1;
      item.el.classList.toggle('is-emphasized', emphasized);
    }
  };

  global.CoastLabels = CoastLabels;
})(window);
