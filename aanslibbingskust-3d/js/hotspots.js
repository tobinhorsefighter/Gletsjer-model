/* ==========================================================================
   js/hotspots.js — 3D-geprojecteerde interactieve hotspots
   Identiek in werking en vormgeving aan gletsjer-simulatie-3d:
   klikken opent de uitlegkaart (en activeert de 3D-procesanimatie),
   nogmaals klikken sluit deze weer. Breed verdeeld over het hele kustmodel
   met subtiele schermruimte-spreiding zodat labels nooit over elkaar vallen.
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
        lastY: -9999,
        sx: 0,
        sy: 0,
        w: 120,
        h: 28,
        visibleNow: false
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
   * Berekent per hotspot het 3D-ankerpunt ruim verdeeld over de volledige kustlengte
   * (van Z = -84 tot Z = +82) en dwarsdoorsnede (van oceaan tot bosrand), zodat
   * begrippen ook in Fase 1 (vlakke kust) ruim en logisch verspreid blijven.
   */
  HotspotManager.prototype._computeWorldPos = function (id, progress, outVec) {
    if (id === 'strandwal') {
      const z = -84;
      const sx = this.terrain.getShorelineX(z, progress);
      const x = sx + 8.5;
      outVec.set(x, this.terrain.getElevationAt(x, z, progress) + 3.0, z);
    } else if (id === 'bosbedekking') {
      const z = -54;
      const curve = this.terrain.getCoastCurveX(z);
      const prof = this.terrain.getProfileAt(z, progress);
      // Blijft in vroege fasen bij de daadwerkelijke bosrand liggen en schuift mee met de afschuivingswand
      const x = Math.max(curve + 38.0, prof.slipToeX - 2.0);
      outVec.set(x, this.terrain.getElevationAt(x, z, progress) + 5.2, z);
    } else if (id === 'duinmigratie') {
      const z = -22;
      const curve = this.terrain.getCoastCurveX(z);
      const prof = this.terrain.getProfileAt(z, progress);
      const x = Math.max(curve + 19.0, prof.crestX + 1.5);
      outVec.set(x, this.terrain.getElevationAt(x, z, progress) + 4.2, z);
    } else if (id === 'aanslibbing') {
      const z = -4;
      const sx = this.terrain.getShorelineX(z, progress);
      const x = sx + 5.5;
      outVec.set(x, this.terrain.getElevationAt(x, z, progress) + 3.0, z);
    } else if (id === 'duinvorming') {
      const z = 24;
      const curve = this.terrain.getCoastCurveX(z);
      const prof = this.terrain.getProfileAt(z, progress);
      const x = Math.max(curve + 8.0, prof.duneFootSeaX + prof.windwardWidth * 0.45);
      outVec.set(x, this.terrain.getElevationAt(x, z, progress) + 3.5, z);
    } else if (id === 'sedimentaanvoer') {
      const z = 28;
      const sx = this.terrain.getShorelineX(z, progress);
      outVec.set(sx - 18.0, 2.6, z);
    } else if (id === 'afzetting') {
      const z = 58;
      const sx = this.terrain.getShorelineX(z, progress);
      const x = sx + 3.5;
      outVec.set(x, this.terrain.getElevationAt(x, z, progress) + 2.4, z);
    } else if (id === 'kustduinen') {
      const z = 54;
      const curve = this.terrain.getCoastCurveX(z);
      const prof = this.terrain.getProfileAt(z, progress);
      const x = Math.max(curve + 10.0, prof.duneFootSeaX + prof.windwardWidth * 0.54);
      outVec.set(x, this.terrain.getElevationAt(x, z, progress) + 4.0, z);
    } else if (id === 'zandbank') {
      const z = -34;
      const prof = this.terrain.getProfileAt(z, progress);
      const x = prof.sandbarX;
      outVec.set(x, Math.max(2.8, this.terrain.getElevationAt(x, z, progress) + 3.0), z);
    }
  };

  HotspotManager.prototype.update = function (progress, viewportW, viewportH) {
    if (!this.enabled) return;

    const visibleItems = [];

    // 1. Projecteer alle 3D-ankers naar schermcoördinaten
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      this._computeWorldPos(item.def.id, progress, item.worldPos);
      this._projVec.copy(item.worldPos).project(this.camera);

      if (this._projVec.z > 1.0 || this._projVec.z < -1.0) {
        item.visibleNow = false;
        if (item.lastVisible) {
          item.el.style.display = 'none';
          item.lastVisible = false;
        }
        continue;
      }

      const sx = (this._projVec.x * 0.5 + 0.5) * viewportW;
      const sy = (-this._projVec.y * 0.5 + 0.5) * viewportH;

      if (sx < -40 || sx > viewportW + 40 || sy < -40 || sy > viewportH + 40) {
        item.visibleNow = false;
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

      // Meet actuele afmeting zodra zichtbaar
      const w = item.el.offsetWidth;
      const h = item.el.offsetHeight;
      if (w > 0) item.w = w;
      if (h > 0) item.h = h;

      item.sx = sx;
      item.sy = sy;
      item.visibleNow = true;
      visibleItems.push(item);
    }

    // 2. Zachte schermruimte-spreiding zodat labels nooit over elkaar heen klonteren
    const padX = 10;
    const padY = 8;
    const minY = 74;
    const maxY = viewportH - 82;
    const minX = 64;
    const maxX = viewportW - 64;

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
            // Scheid langs de richting die de minste verplaatsing vereist (voorkeur verticaal bij gelijke overlap)
            if (overlapY <= overlapX * 0.85) {
              const pushY = (overlapY * 0.52) * (dy >= 0 ? 1 : -1);
              a.sy -= pushY;
              b.sy += pushY;
            } else {
              const pushX = (overlapX * 0.52) * (dx >= 0 ? 1 : -1);
              a.sx -= pushX;
              b.sx += pushX;
            }
          }
        }
      }
    }

    // 3. Pas afgeronde schermposities toe
    for (let i = 0; i < visibleItems.length; i++) {
      const item = visibleItems[i];
      const fx = Math.round(Math.max(minX, Math.min(maxX, item.sx)) * 2) * 0.5;
      const fy = Math.round(Math.max(minY, Math.min(maxY, item.sy)) * 2) * 0.5;

      if (fx !== item.lastX || fy !== item.lastY) {
        item.el.style.transform =
          'translate3d(' + fx + 'px, ' + fy + 'px, 0) translate(-50%, -50%)';
        item.lastX = fx;
        item.lastY = fy;
      }
    }
  };

  global.HotspotManager = HotspotManager;
})(window);
