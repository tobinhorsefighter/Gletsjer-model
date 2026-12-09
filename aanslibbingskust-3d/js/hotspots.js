/* ==========================================================================
   js/hotspots.js — 3D-geprojecteerde interactieve hotspots
   Identiek in werking en vormgeving aan gletsjer-simulatie-3d:
   klikken opent de uitlegkaart (en activeert de 3D-procesanimatie),
   nogmaals klikken sluit deze weer. Geen vinkjes of bezocht-status.
   ========================================================================== */

(function (global) {
  'use strict';

  function HotspotManager(containerEl, camera, terrain, onToggle) {
    this.container = containerEl;
    this.camera = camera;
    this.terrain = terrain;
    this.onToggle = onToggle;
    this.enabled = true;
    this.selectedId = null;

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
      btn.innerHTML = '<span class="hotspot-pulse" aria-hidden="true"></span><span>' + def.title + '</span>';

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.onToggle) {
          this.onToggle(def.id);
        }
      });

      this.container.appendChild(btn);
      this.items.push({
        def: def,
        el: btn,
        worldPos: new THREE.Vector3(),
        lastVisible: false,
        lastX: -9999,
        lastY: -9999
      });
    }
  };

  HotspotManager.prototype.setEnabled = function (enabled) {
    this.enabled = !!enabled;
    this.container.classList.toggle('hidden', !this.enabled);
  };

  HotspotManager.prototype.setSelected = function (id) {
    this.selectedId = id || null;
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      item.el.classList.toggle('selected', this.selectedId === item.def.id);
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
    } else if (id === 'kustduinen') {
      const z = 40;
      const prof = this.terrain.getProfileAt(z, progress);
      const x = prof.duneFootSeaX + prof.windwardWidth * 0.65;
      outVec.set(x, this.terrain.getElevationAt(x, z, progress) + 3.4, z);
    } else if (id === 'strandwal') {
      const z = -46;
      const sx = this.terrain.getShorelineX(z, progress);
      const x = sx + 12.5;
      outVec.set(x, this.terrain.getElevationAt(x, z, progress) + 3.0, z);
    }
  };

  HotspotManager.prototype.update = function (progress, viewportW, viewportH) {
    if (!this.enabled) return;

    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      this._computeWorldPos(item.def.id, progress, item.worldPos);
      this._projVec.copy(item.worldPos).project(this.camera);

      // Verberg als achter de camera
      if (this._projVec.z > 1.0 || this._projVec.z < -1.0) {
        if (item.lastVisible) {
          item.el.style.display = 'none';
          item.lastVisible = false;
        }
        continue;
      }

      const sx = Math.round(((this._projVec.x * 0.5 + 0.5) * viewportW) * 2) * 0.5;
      const sy = Math.round(((-this._projVec.y * 0.5 + 0.5) * viewportH) * 2) * 0.5;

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
      if (sx !== item.lastX || sy !== item.lastY) {
        item.el.style.transform =
          'translate3d(' + sx + 'px, ' + sy + 'px, 0) translate(-50%, -50%)';
        item.lastX = sx;
        item.lastY = sy;
      }
    }
  };

  global.HotspotManager = HotspotManager;
})(window);
