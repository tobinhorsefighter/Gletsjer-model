/* ==========================================================================
   js/labels.js — 3D-geprojecteerde cartografische hotspots / labels
   Exact in de GletsjerSim 3D / GeoAtlas 3D .hotspot-marker stijl.
   ========================================================================== */

(function (global) {
  'use strict';

  function CoastLabels(containerEl, camera, terrain, seaCave, onLabelClick) {
    this.container = containerEl;
    this.camera = camera;
    this.terrain = terrain;
    this.seaCave = seaCave;
    this.onLabelClick = onLabelClick;
    this.enabled = true;
    this.selectedTermKey = null;

    this.items = [];
    this._projVec = new THREE.Vector3();

    this._createDomLabels();
  }

  CoastLabels.prototype._createDomLabels = function () {
    const defs = global.COAST_DATA.LABELS;
    this.container.innerHTML = '';

    for (let i = 0; i < defs.length; i++) {
      const def = defs[i];

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hotspot-marker';
      btn.dataset.labelId = def.id;

      const dot = document.createElement('span');
      dot.className = 'hotspot-pulse';
      dot.setAttribute('aria-hidden', 'true');

      const textSpan = document.createElement('span');
      textSpan.textContent = def.text;

      btn.appendChild(dot);
      btn.appendChild(textSpan);

      const itemObj = {
        def: def,
        el: btn,
        textEl: textSpan,
        activeTermKey: def.termKey,
        worldPos: new THREE.Vector3()
      };

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.onLabelClick) {
          this.onLabelClick({ id: def.id, termKey: itemObj.activeTermKey });
        }
      });

      this.container.appendChild(btn);
      this.items.push(itemObj);
    }
  };

  CoastLabels.prototype.setEnabled = function (enabled) {
    this.enabled = enabled;
    this.container.style.display = enabled ? 'block' : 'none';
  };

  CoastLabels.prototype.setSelectedTerm = function (termKey) {
    this.selectedTermKey = termKey || null;
  };

  /**
   * Berekent de actuele 3D-wereldpositie van elk label op basis van de
   * daadwerkelijke, meebewegende klif- en grotgeometrie.
   */
  CoastLabels.prototype._computeAnchorPosition = function (id, progress, outVec) {
    if (id === 'klif') {
      const z = -5.5;
      const st = this.terrain.getCliffStateAt(z, progress);
      outVec.set(st.topX + 1.4, st.cliffTopY + 0.5, z);
    } else if (id === 'golfslag') {
      const z = 8.5;
      const st = this.terrain.getCliffStateAt(z, progress);
      outVec.set(st.footX - 11.5, 0.7, z);
    } else if (id === 'brandingsnis') {
      const z = -4.0;
      const st = this.terrain.getCliffStateAt(z, progress);
      outVec.set(st.footX + Math.max(0.3, st.notchDepth * 0.45), 1.65, z);
    } else if (id === 'puin') {
      const z = 6.2;
      const st = this.terrain.getCliffStateAt(z, progress);
      outVec.set(st.initialX + 2.4, 2.35, z);
    } else if (id === 'terugwijking') {
      const z = -10.5;
      const st = this.terrain.getCliffStateAt(z, progress);
      const midX = (st.initialX + st.footX) * 0.5;
      outVec.set(midX - 0.8, 0.75, z);
    } else if (id === 'grot' && this.seaCave) {
      const info = this.seaCave.getLabelInfo(progress);
      outVec.set(info.x, info.y, info.z);
      return info;
    } else if (id === 'huis') {
      // Blijft in alle fasen op dezelfde vaste plek boven de oorspronkelijke huispositie
      const z = -1.2;
      const hx = this.terrain.getInitialCoastX(z) + 3.25;
      const hy = this.terrain.getLandElevation(hx, z) + 3.2;
      outVec.set(hx, hy, z);
    }
    return null;
  };

  /**
   * Projecteert alle zichtbare 3D-hotspots naar schermcoördinaten.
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

      const dynamicInfo = this._computeAnchorPosition(def.id, progress, item.worldPos);
      if (dynamicInfo) {
        if (item.textEl.textContent !== dynamicInfo.text) {
          item.textEl.textContent = dynamicInfo.text;
        }
        item.activeTermKey = dynamicInfo.termKey;
      }

      this._projVec.copy(item.worldPos).project(this.camera);

      // Verberg hotspot wanneer deze achter de camera of buiten het beeld valt
      const isBehind = this._projVec.z > 1.0 || this._projVec.z < -1.0;
      const sx = (this._projVec.x * 0.5 + 0.5) * viewportW;
      const sy = (-this._projVec.y * 0.5 + 0.5) * viewportH;
      const offScreen = sx < 30 || sx > viewportW - 30 || sy < 68 || sy > viewportH - 84;

      if (isBehind || offScreen) {
        item.el.classList.add('is-hidden-label');
        continue;
      }

      item.el.classList.remove('is-hidden-label');
      item.el.style.transform =
        'translate3d(' + sx.toFixed(1) + 'px, ' + sy.toFixed(1) + 'px, 0) translate(-50%, -50%)';

      const emphasized = dynamicInfo
        ? dynamicInfo.emphasized
        : def.emphasizePhases.indexOf(currentPhaseIndex) !== -1;
      item.el.classList.toggle('is-emphasized', emphasized);
      item.el.classList.toggle('selected', this.selectedTermKey === item.activeTermKey);
    }
  };

  global.CoastLabels = CoastLabels;
})(window);
