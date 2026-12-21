/* ==========================================================================
   js/hotspots.js — 3D-geprojecteerde interactieve hotspots & zone-banners
   Identieke vormgeving en anti-overlap schermruimte-spreiding als
   GletsjerSim 3D en Aanslibbingskust 3D.
   ========================================================================== */

(function (global) {
  'use strict';

  function HotspotManager(containerEl, zoneBannerLayer, camera, terrain, onToggleHotspot, onSelectZone) {
    this.container = containerEl;
    this.zoneBannerLayer = zoneBannerLayer;
    this.camera = camera;
    this.terrain = terrain;
    this.onToggleHotspot = onToggleHotspot;
    this.onSelectZone = onSelectZone;

    this.enabled = true;
    this.zonesEnabled = true;
    this.channelized = false;
    this.selectedId = null;
    this.activeZone = 'all';

    this.items = [];
    this.zoneBanners = [];
    this._projVec = new THREE.Vector3();

    this._createDomHotspots();
    this._createZoneBanners();
  }

  HotspotManager.prototype._computeWorldPos = function (id, outVec) {
    const t = this.terrain;
    if (id === 'brongebied') {
      const x = -122;
      const z = t.getMainRiverZ(x, false) - 2;
      outVec.set(x, t.getElevationAt(x, z, false) + 5.5, z);
    } else if (id === 'vdal') {
      const x = -82;
      const z = t.getMainRiverZ(x, false);
      outVec.set(x, t.getRiverWaterY(x, false) + 6.0, z);
    } else if (id === 'puinwaaier') {
      const x = -47;
      const z = t.getMainRiverZ(x, false) + 6;
      outVec.set(x, t.getElevationAt(x, z, false) + 3.8, z);
    } else if (id === 'zijrivier-moezel') {
      const x = -22;
      const z = -42;
      outVec.set(x, t.getElevationAt(x, z, false) + 4.0, z);
    } else if (id === 'zijrivier-main') {
      const x = -32;
      const z = 42;
      outVec.set(x, t.getElevationAt(x, z, false) + 4.0, z);
    } else if (id === 'meander') {
      const x = 10;
      const z = t.getMainRiverZ(x, false);
      outVec.set(x, t.getRiverWaterY(x, false) + 3.6, z);
    } else if (id === 'hoefijzermeer') {
      const x = 26;
      const z = -31;
      outVec.set(x, t.getElevationAt(x, z, false) + 3.6, z);
    } else if (id === 'splitsing') {
      const x = 58;
      const z = t.getMainRiverZ(x, false) - 3;
      outVec.set(x, t.getRiverWaterY(x, false) + 3.6, z);
    } else if (id === 'uiterwaard') {
      const x = 75;
      const z = t.getMainRiverZ(x, false) + 12;
      outVec.set(x, t.getElevationAt(x, z, false) + 3.4, z);
    } else if (id === 'delta') {
      const x = 100;
      const z = -6;
      outVec.set(x, t.getElevationAt(x, z, false) + 3.6, z);
    } else if (id === 'sedimentpluim') {
      const x = 122;
      const z = 12;
      outVec.set(x, 2.2, z);
    } else if (id === 'kanalisatie-geul') {
      const x = 76;
      outVec.set(x, t.getRiverWaterY(x, true) + 4.8, 2.0);
    } else if (id === 'kanalisatie-dijk') {
      const x = 88;
      outVec.set(x, 5.4, 8.2);
    } else if (id === 'kanalisatie-bodem') {
      const x = 74;
      outVec.set(x, 3.6, -22);
    } else if (id === 'kanalisatie-monding') {
      const x = 114;
      outVec.set(x, 3.2, 2.0);
    }
  };

  HotspotManager.prototype._createDomHotspots = function () {
    const defs = global.RHINE_DATA.HOTSPOTS;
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
        lastX: -9999,
        lastY: -9999,
        sx: 0,
        sy: 0,
        w: 120,
        h: 28
      });
    }
  };

  /**
   * Drie duidelijke zone-labels langs de voorzijde van de maquette:
   * BOVENLOOP (Alpen) | MIDDENLOOP (Duitsland) | BENEDENLOOP (Nederland)
   */
  HotspotManager.prototype._createZoneBanners = function () {
    if (!this.zoneBannerLayer) return;
    this.zoneBannerLayer.innerHTML = '';
    const b = this.terrain.bounds;

    const defs = [
      { key: 'bovenloop',   sectionIdx: 1, label: 'BOVENLOOP',   sub: 'Alpen · V-dal',        x: -76 },
      { key: 'middenloop',  sectionIdx: 2, label: 'MIDDENLOOP',  sub: 'Duitsland · Meanders', x: 4   },
      { key: 'benedenloop', sectionIdx: 3, label: 'BENEDENLOOP', sub: 'Nederland · Delta',    x: 92  }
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
      const bz = b.Z_MAX - 10;
      const by = this.terrain.getElevationAt(d.x, bz) + 5.0;
      this.zoneBanners.push({
        def: d,
        el: btn,
        worldPos: new THREE.Vector3(d.x, Math.max(4.5, by), bz),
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

  HotspotManager.prototype.setZonesEnabled = function (enabled) {
    this.zonesEnabled = !!enabled;
    if (this.zoneBannerLayer) {
      this.zoneBannerLayer.classList.toggle('hidden', !this.zonesEnabled);
    }
  };

  HotspotManager.prototype.setChannelized = function (flag) {
    this.channelized = !!flag;
    for (let i = 0; i < this.zoneBanners.length; i++) {
      const zb = this.zoneBanners[i];
      if (zb.def.key === 'benedenloop') {
        const subEl = zb.el.querySelector('.zone-banner-sub');
        if (subEl) {
          subEl.textContent = this.channelized ? 'Nederland · Gekanaliseerd' : 'Nederland · Delta';
        }
      }
    }
  };

  HotspotManager.prototype.setActiveZone = function (zoneKey) {
    this.activeZone = zoneKey || 'all';
    for (let i = 0; i < this.zoneBanners.length; i++) {
      const zb = this.zoneBanners[i];
      zb.el.classList.toggle('is-active', this.activeZone === zb.def.key);
    }
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      const dimmed = this.activeZone !== 'all' && it.def.zone !== this.activeZone && it.def.zone !== 'stroomgebied';
      it.el.classList.toggle('is-dimmed', dimmed);
    }
  };

  HotspotManager.prototype.setSelected = function (id) {
    this.selectedId = id || null;
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      item.el.classList.toggle('selected', this.selectedId === item.def.id);
    }
  };

  HotspotManager.prototype.update = function (viewportW, viewportH) {
    // 1. Projecteer de 3D-hotspots met anti-overlap spreiding
    if (this.enabled) {
      const visibleItems = [];

      for (let i = 0; i < this.items.length; i++) {
        const item = this.items[i];
        // Filter natuurlijke vs. gekanaliseerde benedenloop-hotspots
        if (
          (item.def.mode === 'natural' && this.channelized) ||
          (item.def.mode === 'channelized' && !this.channelized)
        ) {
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

      const padX = 8;
      const padY = 7;
      const minY = 74;
      const maxY = viewportH - 86;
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
        const fx = Math.round(Math.max(minX, Math.min(maxX, item.sx)) * 2) * 0.5;
        const fy = Math.round(Math.max(minY, Math.min(maxY, item.sy)) * 2) * 0.5;
        if (fx !== item.lastX || fy !== item.lastY) {
          item.el.style.transform =
            'translate3d(' + fx + 'px, ' + fy + 'px, 0) translate(-50%, -50%)';
          item.lastX = fx;
          item.lastY = fy;
        }
      }
    }

    // 2. Projecteer de 3 Zone-banners (Bovenloop / Middenloop / Benedenloop)
    if (this.zonesEnabled && this.zoneBannerLayer) {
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

        if (sx < -60 || sx > viewportW + 60 || sy < 68 || sy > viewportH - 64) {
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

        const fx = Math.round(sx * 2) * 0.5;
        const fy = Math.round(sy * 2) * 0.5;
        if (fx !== zb.lastX || fy !== zb.lastY) {
          zb.el.style.transform = 'translate3d(' + fx + 'px, ' + fy + 'px, 0) translate(-50%, -50%)';
          zb.lastX = fx;
          zb.lastY = fy;
        }
      }
    }
  };

  global.HotspotManager = HotspotManager;
})(window);
