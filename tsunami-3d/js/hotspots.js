/* ==========================================================================
   js/hotspots.js — 3D-geprojecteerde interactieve hotspots & zone-banners
   met anti-overlap schermruimte-spreiding (GeoAtlas Museum Theme).
   ========================================================================== */

(function (global) {
  'use strict';

  function TsunamiHotspots(containerEl, zoneBannerLayer, camera, terrain, onToggleHotspot, onSelectZone) {
    this.container = containerEl;
    this.zoneBannerLayer = zoneBannerLayer;
    this.camera = camera;
    this.terrain = terrain;
    this.onToggleHotspot = onToggleHotspot;
    this.onSelectZone = onSelectZone;

    this.enabled = true;
    this.zonesEnabled = true;
    this.preventionMode = false;
    this.selectedId = null;
    this.activeZone = 'all';

    this.items = [];
    this.zoneBanners = [];
    this._projVec = new THREE.Vector3();

    this._createDomHotspots();
    this._createZoneBanners();
  }

  TsunamiHotspots.prototype._computeWorldPos = function (id, outVec) {
    const b = this.terrain.bounds;
    if (id === 'japantrog') {
      outVec.set(-100, -34, b.Z_MAX + 1.5);
    } else if (id === 'hypocentrum') {
      outVec.set(-60, this.terrain.getSlabTopY(-60) + 1.5, b.Z_MAX + 1.5);
    } else if (id === 'openzeegolf') {
      outVec.set(-56, 5.5, -14);
    } else if (id === 'shoaling') {
      outVec.set(-2, 4.5, 16);
    } else if (id === 'haven') {
      outVec.set(17, 5.5, 44);
    } else if (id === 'puinstroom') {
      outVec.set(50, 9.5, 34);
    } else if (id === 'zeewering') {
      outVec.set(27, 10.5, 2);
    } else if (id === 'fukushima-centrale') {
      outVec.set(52, 18.5, -30);
    } else if (id === 'evacuatie') {
      const ey = this.terrain.getElevationAt(104, 24, 0);
      outVec.set(104, ey + 9.5, 24);
    } else if (id === 'tsunamiboei') {
      outVec.set(-34, 7.5, -34);
    } else if (id === 'evacuatietoren') {
      const ty = this.terrain.getElevationAt(46, 47, 0);
      outVec.set(46, ty + 14.5, 47);
    } else if (id === 'hoge-generatoren') {
      const gy = this.terrain.getElevationAt(90, -22, 0);
      outVec.set(90, gy + 8.5, -22);
    } else {
      outVec.set(0, 6, 0);
    }
  };

  TsunamiHotspots.prototype._createDomHotspots = function () {
    const defs = global.TSUNAMI_DATA.HOTSPOTS;
    this.container.innerHTML = '';

    for (let i = 0; i < defs.length; i++) {
      const def = defs[i];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hotspot-marker';
      btn.dataset.hotspotId = def.id;
      btn.dataset.zone = def.zone;
      btn.innerHTML = '<span class="hotspot-pulse" aria-hidden="true"></span><span>' + def.title + '</span>';

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.onToggleHotspot) this.onToggleHotspot(def.id);
      });

      this.container.appendChild(btn);
      const worldPos = new THREE.Vector3();
      this._computeWorldPos(def.id, worldPos);

      this.items.push({
        def: def,
        el: btn,
        worldPos: worldPos,
        lastVisible: false,
        sx: 0,
        sy: 0,
        w: 138,
        h: 28
      });
    }
  };

  TsunamiHotspots.prototype._createZoneBanners = function () {
    if (!this.zoneBannerLayer) return;
    this.zoneBannerLayer.innerHTML = '';
    const b = this.terrain.bounds;

    const defs = [
      { key: 'subductie', sectionIdx: 0, label: 'SUBDUCTIEZONE', sub: 'Japantrog · M 9,1', x: -86, y: -58 },
      { key: 'oceaan',    sectionIdx: 2, label: 'OPEN OCEAAN',   sub: '800 km/u · 4.500 m', x: -16, y: -38 },
      { key: 'fukushima', sectionIdx: 5, label: 'KUST & FUKUSHIMA', sub: 'Haven · Puin · Centrale', x: 64, y: -12 }
    ];

    for (let i = 0; i < defs.length; i++) {
      const d = defs[i];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'zone-banner-pill zone-' + d.key;
      btn.dataset.zoneKey = d.key;
      btn.innerHTML =
        '<span class="zone-banner-dot" aria-hidden="true"></span>' +
        '<span class="zone-banner-name">' + d.label + '</span>' +
        '<span class="zone-banner-sub">' + d.sub + '</span>';

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.onSelectZone) this.onSelectZone(d.sectionIdx);
      });

      this.zoneBannerLayer.appendChild(btn);
      this.zoneBanners.push({
        def: d,
        el: btn,
        worldPos: new THREE.Vector3(d.x, d.y, b.Z_MAX + 2.5),
        lastVisible: false
      });
    }
  };

  TsunamiHotspots.prototype.setEnabled = function (enabled) {
    this.enabled = !!enabled;
    this.container.classList.toggle('hidden', !this.enabled);
  };

  TsunamiHotspots.prototype.setZonesEnabled = function (enabled) {
    this.zonesEnabled = !!enabled;
    if (this.zoneBannerLayer) {
      this.zoneBannerLayer.classList.toggle('hidden', !this.zonesEnabled);
    }
  };

  TsunamiHotspots.prototype.setPreventionMode = function (flag) {
    this.preventionMode = !!flag;
  };

  TsunamiHotspots.prototype.setActiveZone = function (zoneKey) {
    this.activeZone = zoneKey || 'all';
    for (let i = 0; i < this.zoneBanners.length; i++) {
      const zb = this.zoneBanners[i];
      zb.el.classList.toggle('is-active', this.activeZone === zb.def.key);
    }
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      const dimmed = this.activeZone !== 'all' && it.def.zone !== this.activeZone;
      it.el.classList.toggle('is-dimmed', dimmed);
    }
  };

  TsunamiHotspots.prototype.setSelected = function (id) {
    this.selectedId = id || null;
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      item.el.classList.toggle('selected', this.selectedId === item.def.id);
    }
  };

  TsunamiHotspots.prototype.update = function (viewportW, viewportH, panelCollapsed) {
    const safeLeft = panelCollapsed || viewportW <= 720 ? 52 : 386;
    const safeRight = viewportW - 68;
    const safeTop = 64;
    const safeBottom = viewportH - 72;

    if (this.enabled) {
      const visibleItems = [];
      for (let i = 0; i < this.items.length; i++) {
        const item = this.items[i];
        if (item.def.mode === 'prevention' && !this.preventionMode) {
          if (item.lastVisible) {
            item.el.style.display = 'none';
            item.lastVisible = false;
          }
          continue;
        }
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

        if (sx < safeLeft || sx > viewportW - 24 || sy < safeTop || sy > safeBottom) {
          if (item.lastVisible) {
            item.el.style.display = 'none';
            item.lastVisible = false;
          }
          continue;
        }

        item.sx = Math.min(sx, safeRight);
        item.sy = sy;
        if (!item.lastVisible) {
          item.el.style.display = 'inline-flex';
          item.lastVisible = true;
          item.w = Math.max(105, item.el.offsetWidth || 135);
          item.h = Math.max(26, item.el.offsetHeight || 28);
        }
        visibleItems.push(item);
      }

      // Anti-overlap spreiding in schermruimte (6 iteraties + viewport clamping)
      for (let iter = 0; iter < 6; iter++) {
        for (let a = 0; a < visibleItems.length; a++) {
          for (let b = a + 1; b < visibleItems.length; b++) {
            const ia = visibleItems[a];
            const ib = visibleItems[b];
            const minDX = (ia.w + ib.w) * 0.5 + 10;
            const minDY = (ia.h + ib.h) * 0.5 + 8;
            const dx = ib.sx - ia.sx;
            const dy = ib.sy - ia.sy;
            if (Math.abs(dx) < minDX && Math.abs(dy) < minDY) {
              const pushY = (minDY - Math.abs(dy)) * 0.55;
              const dirY = dy >= 0 ? 1 : -1;
              ia.sy -= dirY * pushY;
              ib.sy += dirY * pushY;
            }
          }
        }
        for (let i = 0; i < visibleItems.length; i++) {
          const it = visibleItems[i];
          const halfW = it.w * 0.5 + 8;
          it.sx = Math.max(safeLeft + halfW, Math.min(viewportW - halfW, it.sx));
          it.sy = Math.max(safeTop + 14, Math.min(safeBottom - 14, it.sy));
        }
      }

      for (let i = 0; i < visibleItems.length; i++) {
        const it = visibleItems[i];
        it.el.style.transform =
          'translate3d(' + Math.round(it.sx) + 'px,' + Math.round(it.sy) + 'px,0) translate(-50%,-50%)';
      }
    }

    if (this.zonesEnabled && this.zoneBanners.length > 0) {
      for (let i = 0; i < this.zoneBanners.length; i++) {
        const zb = this.zoneBanners[i];
        this._projVec.copy(zb.worldPos).project(this.camera);
        if (this._projVec.z > 1.0 || this._projVec.z < -1.0) {
          if (zb.lastVisible) {
            zb.el.style.display = 'none';
            zb.lastVisible = false;
          }
          continue;
        }
        const sx = (this._projVec.x * 0.5 + 0.5) * viewportW;
        const sy = (-this._projVec.y * 0.5 + 0.5) * viewportH;
        if (sx < safeLeft + 24 || sx > viewportW - 40 || sy < safeTop || sy > safeBottom) {
          if (zb.lastVisible) {
            zb.el.style.display = 'none';
            zb.lastVisible = false;
          }
          continue;
        }
        if (!zb.lastVisible) {
          zb.el.style.display = 'inline-flex';
          zb.lastVisible = true;
        }
        zb.el.style.transform =
          'translate3d(' + Math.round(sx) + 'px,' + Math.round(sy) + 'px,0) translate(-50%,-50%)';
      }
    }
  };

  global.TsunamiHotspots = TsunamiHotspots;
})(window);
