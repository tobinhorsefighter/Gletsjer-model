/* ==========================================================================
   js/hotspots.js — 3D-geprojecteerde interactieve hotspots (1..6)
   Volgt dynamisch de actuele terreinhoogte en toont bezochte voortgang.
   ========================================================================== */

(function (global) {
  'use strict';

  function HotspotManager(containerEl, camera, terrain, onSelect) {
    this.container = containerEl;
    this.camera = camera;
    this.terrain = terrain;
    this.onSelect = onSelect;
    this.enabled = true;
    this.selectedId = null;
    this.visitedSet = new Set();

    this.items = [];
    this._projVec = new THREE.Vector3();

    this._createDomHotspots();
  }

  HotspotManager.prototype._createDomHotspots = function () {
    const defs = global.DUNE_DATA.HOTSPOTS;
    this.container.innerHTML = '';

    for (let i = 0; i < defs.length; i++) {
      const def = defs[i];

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hotspot-marker';
      btn.dataset.hotspotId = def.id;
      btn.setAttribute('aria-label', 'Hotspot ' + def.number + ': ' + def.title);

      const badge = document.createElement('span');
      badge.className = 'hotspot-num';
      badge.textContent = String(def.number);

      const label = document.createElement('span');
      label.className = 'hotspot-label';
      label.textContent = def.title;

      btn.appendChild(badge);
      btn.appendChild(label);

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.onSelect) this.onSelect(def.id);
      });

      this.container.appendChild(btn);
      this.items.push({
        def: def,
        el: btn,
        badgeEl: badge,
        worldPos: new THREE.Vector3()
      });
    }
  };

  HotspotManager.prototype.setEnabled = function (enabled) {
    this.enabled = !!enabled;
    this.container.style.display = this.enabled ? 'block' : 'none';
  };

  HotspotManager.prototype.setSelected = function (id) {
    this.selectedId = id || null;
    this._syncClasses();
  };

  HotspotManager.prototype.markVisited = function (id) {
    this.visitedSet.add(id);
    this._syncClasses();
  };

  HotspotManager.prototype._syncClasses = function () {
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      const visited = this.visitedSet.has(item.def.id);
      const selected = this.selectedId === item.def.id;
      item.el.classList.toggle('selected', selected);
      item.el.classList.toggle('visited', visited);
      item.badgeEl.textContent = visited && !selected ? '✓' : String(item.def.number);
    }
  };

  /**
   * Berekent per hotspot het exacte 3D-ankerpunt op het actuele landschap.
   */
  HotspotManager.prototype._computeWorldPos = function (id, progress, outVec) {
    if (id === 'sedimentaanvoer') {
      const z = 18;
      const sx = this.terrain.getShorelineX(z, progress);
      outVec.set(sx - 28, 2.8, z);
    } else if (id === 'afzetting') {
      const z = 26;
      const sx = this.terrain.getShorelineX(z, progress);
      const x = sx + 4.5;
      outVec.set(x, this.terrain.getElevationAt(x, z, progress) + 2.4, z);
    } else if (id === 'aanslibbing') {
      const z = -6;
      const sx = this.terrain.getShorelineX(z, progress);
      const x = sx + 10.5;
      outVec.set(x, this.terrain.getElevationAt(x, z, progress) + 3.2, z);
    } else if (id === 'duinvorming') {
      const z = 8;
      const prof = this.terrain.getProfileAt(z, progress);
      const x = prof.duneFootSeaX + prof.windwardWidth * 0.48;
      outVec.set(x, this.terrain.getElevationAt(x, z, progress) + 3.2, z);
    } else if (id === 'duinmigratie') {
      const z = -16;
      const prof = this.terrain.getProfileAt(z, progress);
      const x = prof.crestX;
      outVec.set(x, this.terrain.getElevationAt(x, z, progress) + 3.8, z);
    } else if (id === 'bosbedekking') {
      const z = -26;
      const prof = this.terrain.getProfileAt(z, progress);
      const x = prof.slipToeX - 3.5;
      outVec.set(x, this.terrain.getElevationAt(x, z, progress) + 4.8, z);
    }
  };

  HotspotManager.prototype.update = function (progress, viewportW, viewportH) {
    if (!this.enabled) return;

    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      this._computeWorldPos(item.def.id, progress, item.worldPos);
      this._projVec.copy(item.worldPos).project(this.camera);

      const isBehind = this._projVec.z > 1.0 || this._projVec.z < -1.0;
      const sx = (this._projVec.x * 0.5 + 0.5) * viewportW;
      const sy = (-this._projVec.y * 0.5 + 0.5) * viewportH;
      const offScreen = sx < 32 || sx > viewportW - 32 || sy < 68 || sy > viewportH - 86;

      if (isBehind || offScreen) {
        item.el.classList.add('is-hidden-label');
        continue;
      }

      item.el.classList.remove('is-hidden-label');
      item.el.style.transform =
        'translate3d(' + sx.toFixed(1) + 'px, ' + sy.toFixed(1) + 'px, 0) translate(-50%, -50%)';
    }
  };

  global.HotspotManager = HotspotManager;
})(window);
