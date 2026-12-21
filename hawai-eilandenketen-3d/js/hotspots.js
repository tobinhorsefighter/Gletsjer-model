/* ==========================================================================
   js/hotspots.js — 3D-geprojecteerde interactieve hotspots voor de volledige
   Hawaï-eilandenketen (Kauaʻi, Oʻahu, Maui, Big Island & Kamaʻehuakanaloa/Lōʻihi)
   met fase-afhankelijke zichtbaarheid, doorsnede-awareness en anti-overlap.
   ========================================================================== */

(function (global) {
  'use strict';

  function ShieldHotspots(containerEl, camera, terrain, onToggle) {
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

  ShieldHotspots.prototype._createDomHotspots = function () {
    const defs = global.SHIELD_DATA.HOTSPOTS;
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
        w: 136,
        h: 28
      });
    }
  };

  ShieldHotspots.prototype.setEnabled = function (enabled) {
    this.enabled = !!enabled;
    this.container.classList.toggle('hidden', !this.enabled);
  };

  ShieldHotspots.prototype.setCutaway = function (enabled) {
    this.cutawayEnabled = !!enabled;
  };

  ShieldHotspots.prototype.setPanelOpen = function (open) {
    this.panelOpen = !!open;
  };

  ShieldHotspots.prototype.setSelected = function (id) {
    this.selectedId = id || null;
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      item.el.classList.toggle('selected', this.selectedId === item.def.id);
    }
  };

  ShieldHotspots.prototype._isActiveAt = function (def, progress) {
    if (this.selectedId === def.id) return true;

    const interiorOnly =
      def.id === 'mantelpluim' ||
      def.id === 'plaatbeweging' ||
      def.id === 'oceanische-korst' ||
      def.id === 'magmakamer' ||
      def.id === 'basaltlagen';
    if (interiorOnly && !this.cutawayEnabled) return false;

    return progress >= def.minPhase - 0.15 && progress <= def.maxPhase + 0.15;
  };

  /**
   * Exacte 3D-ankerpunten afgestemd op de hele Hawaï-keten (NW -> ZO).
   */
  ShieldHotspots.prototype._computeWorldPos = function (id, progress, ms, outVec) {
    const hx = global.SHIELD_CONSTS.HOTSPOT_X;
    const lx = global.SHIELD_CONSTS.ISLAND_BASES.loihi.x;
    const summitY = this.terrain.getElevationAtState(hx, 0, ms);
    const fs = global.SHIELD_CONSTS.FISSURE_START;
    const fe = global.SHIELD_CONSTS.FISSURE_END;
    const dc = global.SHIELD_CONSTS.DELTA_CENTER;

    if (id === 'mantelpluim') {
      outVec.set(hx, -23.0, 2.0);
    } else if (id === 'plaatbeweging') {
      outVec.set(-28.0, -14.8, 2.0);
    } else if (id === 'oceanische-korst') {
      outVec.set(-66.0, -14.8, 2.0);
    } else if (id === 'oude-eilanden') {
      const ox = ms.oahuX;
      outVec.set(ox, this.terrain.getElevationAtState(ox, -2, ms) + 4.8, -2.0);
    } else if (id === 'big-island') {
      const bx = hx - 12.0;
      outVec.set(bx, this.terrain.getElevationAtState(bx, -14, ms) + 4.5, -14.0);
    } else if (id === 'basaltlagen') {
      const x = hx - 14.0;
      const y = Math.max(0.5, this.terrain.getElevationAtState(x, 0, ms) * 0.45);
      outVec.set(x, y, 1.5);
    } else if (id === 'viscositeit') {
      const x = hx - 10.0;
      outVec.set(x, this.terrain.getElevationAtState(x, -10, ms) + 4.2, -10.0);
    } else if (id === 'magmakamer') {
      outVec.set(hx, -4.0, 2.0);
    } else if (id === 'topcaldera') {
      outVec.set(hx, summitY + 4.4, -1.0);
    } else if (id === 'riftzone') {
      outVec.set(35.0, 3.2, 1.5);
    } else if (id === 'spleeteruptie') {
      const mx = (fs.x + fe.x) * 0.5;
      const mz = (fs.z + fe.z) * 0.5;
      outVec.set(mx, this.terrain.getElevationAtState(mx, mz, ms) + 7.8, mz);
    } else if (id === 'effusief') {
      outVec.set(hx - 2.0, summitY + 11.5, -4.0);
    } else if (id === 'lavatunnel') {
      outVec.set(44.5, 3.2, 1.8);
    } else if (id === 'lavadelta') {
      outVec.set(dc.x + 2.0, 5.2, dc.z - 1.0);
    } else if (id === 'loihi') {
      outVec.set(lx, this.terrain.getElevationAtState(lx, 0, ms) + 2.0, 1.5);
    }
  };

  ShieldHotspots.prototype.update = function (progress, viewportW, viewportH) {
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

      const panelEdge = this.panelOpen && viewportW > 860 ? 356 : 16;
      if (
        sx < (this.selectedId === item.def.id ? -40 : panelEdge - 30) ||
        sx > viewportW + 40 ||
        sy < -40 ||
        sy > viewportH + 40
      ) {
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

    const padX = 10;
    const padY = 8;
    const minY = 74;
    const maxY = viewportH - 86;
    const leftBound = this.panelOpen && viewportW > 860 ? 368 : 16;
    const rightBound = viewportW - 16;

    for (let iter = 0; iter < 6; iter++) {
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
      const minCenterX = leftBound + item.w * 0.5;
      const maxCenterX = rightBound - item.w * 0.5;
      const fx = Math.round(Math.max(minCenterX, Math.min(maxCenterX, item.sx)) * 2) * 0.5;
      const fy = Math.round(Math.max(minY, Math.min(maxY, item.sy)) * 2) * 0.5;

      if (fx !== item.lastX || fy !== item.lastY) {
        item.el.style.transform =
          'translate3d(' + fx + 'px, ' + fy + 'px, 0) translate(-50%, -50%)';
        item.lastX = fx;
        item.lastY = fy;
      }
    }
  };

  global.ShieldHotspots = ShieldHotspots;
})(window);
