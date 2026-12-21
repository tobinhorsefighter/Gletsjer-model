/* ==========================================================================
   js/hotspots.js — 3D-geprojecteerde interactieve vulkanologische hotspots
   met fase-afhankelijke zichtbaarheid, doorsnede-awareness en zachte
   schermruimte-spreiding zodat labels nooit over elkaar vallen.
   ========================================================================== */

(function (global) {
  'use strict';

  function VolcanoHotspots(containerEl, camera, terrain, onToggle) {
    this.container = containerEl;
    this.camera = camera;
    this.terrain = terrain;
    this.onToggle = onToggle;
    this.enabled = true;
    this.cutawayEnabled = true;
    this.panelOpen = true;
    this.selectedId = null;

    this.items = [];
    this._projVec = new THREE.Vector3();

    this._createDomHotspots();
  }

  VolcanoHotspots.prototype._createDomHotspots = function () {
    const defs = global.VOLCANO_DATA.HOTSPOTS;
    this.container.innerHTML = '';

    for (let i = 0; i < defs.length; i++) {
      const def = defs[i];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hotspot-marker' + (def.isMagma ? ' is-magma-hotspot' : '');
      btn.dataset.hotspotId = def.id;
      btn.innerHTML =
        '<span class="hotspot-pulse" aria-hidden="true"></span>' +
        '<span>' + def.title + '</span>';

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.onToggle) this.onToggle(def.id);
      });

      this.container.appendChild(btn);
      this.items.push({
        def: def,
        el: btn,
        worldPos: new THREE.Vector3(),
        lastVisible: false,
        lastX: -9999,
        lastY: -9999,
        sx: 0,
        sy: 0,
        w: 130,
        h: 28
      });
    }
  };

  VolcanoHotspots.prototype.setEnabled = function (enabled) {
    this.enabled = !!enabled;
    this.container.classList.toggle('hidden', !this.enabled);
  };

  VolcanoHotspots.prototype.setCutaway = function (enabled) {
    this.cutawayEnabled = !!enabled;
  };

  VolcanoHotspots.prototype.setPanelOpen = function (open) {
    this.panelOpen = !!open;
  };

  VolcanoHotspots.prototype.setSelected = function (id) {
    this.selectedId = id || null;
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      item.el.classList.toggle('selected', this.selectedId === item.def.id);
    }
  };

  /**
   * Bepaalt of een hotspot op deze tijdlijnpositie relevant & zichtbaar is.
   */
  VolcanoHotspots.prototype._isActiveAt = function (def, progress) {
    if (this.selectedId === def.id) return true;

    // Interne doorsnede-hotspots verbergen wanneer de doorsnede dichtgeklapt is
    const interiorOnly =
      def.id === 'magmakamer' ||
      def.id === 'kraterpijp' ||
      def.id === 'ringbreuken';
    if (interiorOnly && !this.cutawayEnabled) return false;

    return progress >= def.minPhase - 0.15 && progress <= def.maxPhase + 0.15;
  };

  /**
   * Berekent per begrip het exacte 3D-ankerpunt afgestemd op de actuele morfologie.
   */
  VolcanoHotspots.prototype._computeWorldPos = function (id, progress, ms, outVec) {
    const summitY = this.terrain.getElevationAtState(0, 0, ms);
    const calR = global.VOLCANO_CONSTS.CALDERA_BASE_R;
    const paraX = global.VOLCANO_CONSTS.PARASITIC_X;

    if (id === 'magmakamer') {
      outVec.set(7.5, -17.5, 7.5);
    } else if (id === 'kraterpijp') {
      outVec.set(2.2, Math.max(6.0, summitY * 0.42), 2.2);
    } else if (id === 'stratovulkaan') {
      const x = -18.0;
      const z = -12.0;
      outVec.set(x, this.terrain.getElevationAtState(x, z, ms) + 4.5, z);
    } else if (id === 'gelaagdheid') {
      // Langs de +Z doorsnedewand (x = 0) of binnenwand van de caldera
      if (this.cutawayEnabled) {
        const z = ms.collapse > 0.5 ? calR + 8.5 : 17.5;
        const y = Math.max(4.5, this.terrain.getElevationAtState(0, z, ms) * 0.58);
        outVec.set(1.2, y, z);
      } else {
        const x = -22.0;
        const z = 12.0;
        outVec.set(x, this.terrain.getElevationAtState(x, z, ms) + 3.0, z);
      }
    } else if (id === 'zijkrater') {
      const py = this.terrain.getElevationAtState(paraX, 0, ms);
      outVec.set(paraX + 1.5, py + 3.8, 1.5);
    } else if (id === 'viscositeit') {
      outVec.set(0.0, summitY + 4.2, 0.0);
    } else if (id === 'eruptiekolom') {
      outVec.set(4.0, summitY + 34.0, -3.0);
    } else if (id === 'pyroclastisch') {
      const x = -11.0;
      const z = 25.0;
      outVec.set(x, this.terrain.getElevationAtState(x, z, ms) + 7.5, z);
    } else if (id === 'ringbreuken') {
      outVec.set(calR - 1.5, 8.0, 2.0);
    } else if (id === 'caldera') {
      const x = -calR * 0.82;
      const z = -calR * 0.62;
      outVec.set(x, this.terrain.getElevationAtState(x, z, ms) + 4.5, z);
    } else if (id === 'calderameer') {
      outVec.set(-10.5, Math.max(ms.waterY, 12.0) + 2.2, 9.5);
    } else if (id === 'nieuwe-kegel') {
      outVec.set(0.0, summitY + 4.5, 0.0);
    }
  };

  VolcanoHotspots.prototype.update = function (progress, viewportW, viewportH) {
    if (!this.enabled) return;

    const ms = this.terrain.getMorphState(progress);
    const visibleItems = [];

    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (!this._isActiveAt(item.def, progress)) {
        if (item.lastVisible) {
          item.el.style.display = 'none';
          item.lastVisible = false;
        }
        continue;
      }

      this._computeWorldPos(item.def.id, progress, ms, item.worldPos);
      this._projVec.copy(item.worldPos).project(this.camera);

      if (this._projVec.z > 1.0 || this._projVec.z < -1.0) {
        if (item.lastVisible) {
          item.el.style.display = 'none';
          item.lastVisible = false;
        }
        continue;
      }

      const sx = (this._projVec.x * 0.5 + 0.5) * viewportW;
      const sy = (-this._projVec.y * 0.5 + 0.5) * viewportH;

      if (sx < -40 || sx > viewportW + 40 || sy < -40 || sy > viewportH + 40) {
        if (item.lastVisible) {
          item.el.style.display = 'none';
          item.lastVisible = false;
        }
        continue;
      }

      if (!item.lastVisible) {
        item.el.style.display = 'inline-flex';
        item.lastVisible = true;
      }

      const w = item.el.offsetWidth;
      const h = item.el.offsetHeight;
      if (w > 0) item.w = w;
      if (h > 0) item.h = h;

      item.sx = sx;
      item.sy = sy;
      visibleItems.push(item);
    }

    // Zachte schermruimte-spreiding zodat labels nooit overlappen of achter het linkerpaneel vallen
    const padX = 10;
    const padY = 8;
    const minY = 74;
    const maxY = viewportH - 86;
    let panelRight = 18;
    if (this.panelOpen && viewportW > 780) {
      const panelEl = document.getElementById('info-panel');
      panelRight = panelEl ? Math.ceil(panelEl.getBoundingClientRect().right) + 12 : 364;
    }

    for (let iter = 0; iter < 5; iter++) {
      for (let i = 0; i < visibleItems.length; i++) {
        const a = visibleItems[i];
        for (let j = i + 1; j < visibleItems.length; j++) {
          const b = visibleItems[j];
          const dx = b.sx - a.sx;
          const dy = b.sy - a.sy;
          const minDistX = (a.w + b.w) * 0.5 + padX;
          const minDistY = (a.h + b.h) * 0.5 + padY;

          const overlapX = minDistX - Math.abs(dx);
          const overlapY = minDistY - Math.abs(dy);

          if (overlapX > 0 && overlapY > 0) {
            if (overlapY <= overlapX * 0.85) {
              const pushY = overlapY * 0.52 * (dy >= 0 ? 1 : -1);
              a.sy -= pushY;
              b.sy += pushY;
            } else {
              const pushX = overlapX * 0.52 * (dx >= 0 ? 1 : -1);
              a.sx -= pushX;
              b.sx += pushX;
            }
          }
        }
      }
    }

    for (let i = 0; i < visibleItems.length; i++) {
      const item = visibleItems[i];
      const itemMinX = panelRight + item.w * 0.5;
      const itemMaxX = viewportW - item.w * 0.5 - 16;
      const fx = Math.round(Math.max(itemMinX, Math.min(itemMaxX, item.sx)) * 2) * 0.5;
      const fy = Math.round(Math.max(minY, Math.min(maxY, item.sy)) * 2) * 0.5;

      if (fx !== item.lastX || fy !== item.lastY) {
        item.el.style.transform =
          'translate3d(' + fx + 'px, ' + fy + 'px, 0) translate(-50%, -50%)';
        item.lastX = fx;
        item.lastY = fy;
      }
    }
  };

  global.VolcanoHotspots = VolcanoHotspots;
})(window);
