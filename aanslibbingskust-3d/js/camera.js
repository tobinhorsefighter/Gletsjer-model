/* ==========================================================================
   js/camera.js — Hybride 3D-camerabesturing: draaien, pannen, zoomen én
   vrij vliegen (WASD / pijltjestoetsen / Q-E + optionele vliegmodus).
   Inclusief vloeiende overgangen naar alle 6 camerapresets en hotspots.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.DuneNoise;

  function CoastalCamera(camera, domElement, terrain) {
    this.camera = camera;
    this.domElement = domElement;
    this.terrain = terrain;

    const def = global.DUNE_DATA.CAMERA_PRESETS.overzicht;
    this.azimuth = def.azimuth;
    this.elevation = def.elevation;
    this.distance = def.distance;
    this.target = new THREE.Vector3(def.target.x, def.target.y, def.target.z);

    this.goalAzimuth = this.azimuth;
    this.goalElevation = this.elevation;
    this.goalDistance = this.distance;
    this.goalTarget = this.target.clone();

    // Grenzen voor grote kustwereld
    this.minElevation = 0.06;
    this.maxElevation = 1.42;
    this.minDistance = 14;
    this.maxDistance = 260;

    // Vrij-vliegen modus (drone-besturing)
    this.flyMode = false;
    this.flyYaw = 0;
    this.flyPitch = -0.25;
    this.flyPos = new THREE.Vector3();
    this.goalFlyPos = new THREE.Vector3();
    this.keys = Object.create(null);

    // Muis/touch status
    this.isDragging = false;
    this.dragMode = 'orbit'; // 'orbit' | 'pan' | 'pinch' | 'flylook'
    this.lastX = 0;
    this.lastY = 0;
    this.lastPinchDist = 0;
    this.lastTouchMidX = 0;
    this.lastTouchMidY = 0;

    this.onUserInteract = null;
    this.onFlyModeChange = null;

    this._bindEvents();
    this._applyOrbitImmediate();
  }

  CoastalCamera.prototype._bindEvents = function () {
    const el = this.domElement;

    el.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    });

    el.addEventListener('mousedown', (e) => {
      if (this.flyMode) {
        this.dragMode = 'flylook';
      } else if (e.button === 0 && !e.shiftKey) {
        this.dragMode = 'orbit';
      } else if (e.button === 2 || e.button === 1 || (e.button === 0 && e.shiftKey)) {
        this.dragMode = 'pan';
      } else {
        return;
      }

      this.isDragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      el.classList.add('is-dragging');
      if (this.onUserInteract) this.onUserInteract();
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;

      if (this.dragMode === 'flylook') {
        this.flyYaw -= dx * 0.0048;
        this.flyPitch = N.clamp(this.flyPitch - dy * 0.0044, -1.25, 0.95);
      } else if (this.dragMode === 'orbit') {
        this._orbitBy(dx, dy);
      } else if (this.dragMode === 'pan') {
        this._panBy(dx, dy);
      }
    });

    window.addEventListener('mouseup', () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      el.classList.remove('is-dragging');
    });

    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (this.flyMode) {
          // In vliegmodus: vooruit/achteruit vliegen met scrollwiel
          const step = e.deltaY > 0 ? -9.0 : 9.0;
          this._moveFlyBy(step, 0, 0);
        } else {
          const factor = e.deltaY > 0 ? 1.09 : 0.92;
          this.goalDistance = N.clamp(this.goalDistance * factor, this.minDistance, this.maxDistance);
        }
        if (this.onUserInteract) this.onUserInteract();
      },
      { passive: false }
    );

    // Touch-ondersteuning (Chromebook / tablet)
    el.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length === 1) {
          this.isDragging = true;
          this.dragMode = this.flyMode ? 'flylook' : 'orbit';
          this.lastX = e.touches[0].clientX;
          this.lastY = e.touches[0].clientY;
        } else if (e.touches.length === 2) {
          this.isDragging = true;
          this.dragMode = 'pinch';
          const t0 = e.touches[0];
          const t1 = e.touches[1];
          this.lastPinchDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
          this.lastTouchMidX = (t0.clientX + t1.clientX) * 0.5;
          this.lastTouchMidY = (t0.clientY + t1.clientY) * 0.5;
        }
        if (this.onUserInteract) this.onUserInteract();
      },
      { passive: true }
    );

    el.addEventListener(
      'touchmove',
      (e) => {
        if (!this.isDragging) return;
        e.preventDefault();
        if (e.touches.length === 1) {
          const dx = e.touches[0].clientX - this.lastX;
          const dy = e.touches[0].clientY - this.lastY;
          this.lastX = e.touches[0].clientX;
          this.lastY = e.touches[0].clientY;
          if (this.dragMode === 'flylook') {
            this.flyYaw -= dx * 0.0048;
            this.flyPitch = N.clamp(this.flyPitch - dy * 0.0044, -1.25, 0.95);
          } else {
            this._orbitBy(dx, dy);
          }
        } else if (e.touches.length === 2) {
          const t0 = e.touches[0];
          const t1 = e.touches[1];
          const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
          const midX = (t0.clientX + t1.clientX) * 0.5;
          const midY = (t0.clientY + t1.clientY) * 0.5;
          if (this.lastPinchDist > 0 && !this.flyMode) {
            const ratio = this.lastPinchDist / Math.max(dist, 1);
            this.goalDistance = N.clamp(this.goalDistance * ratio, this.minDistance, this.maxDistance);
          }
          if (!this.flyMode) {
            this._panBy(midX - this.lastTouchMidX, midY - this.lastTouchMidY);
          }
          this.lastPinchDist = dist;
          this.lastTouchMidX = midX;
          this.lastTouchMidY = midY;
        }
      },
      { passive: false }
    );

    el.addEventListener('touchend', (e) => {
      if (e.touches.length === 0) {
        this.isDragging = false;
      } else if (e.touches.length === 1) {
        this.dragMode = this.flyMode ? 'flylook' : 'orbit';
        this.lastX = e.touches[0].clientX;
        this.lastY = e.touches[0].clientY;
      }
    });

    // Toetsenbord-vluchtbesturing (WASD / Pijltjes / Q / E)
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      const code = e.code;
      if (
        code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD' ||
        code === 'KeyQ' || code === 'KeyE' ||
        code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight'
      ) {
        this.keys[code] = true;
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    window.addEventListener('blur', () => {
      this.keys = Object.create(null);
    });
  };

  CoastalCamera.prototype.setFlyMode = function (enabled) {
    const next = !!enabled;
    if (this.flyMode === next) return;

    if (next) {
      // Naadloze overgang vanuit huidige orbit-positie naar vrij vliegen
      this.flyPos.copy(this.camera.position);
      this.goalFlyPos.copy(this.camera.position);
      const dir = new THREE.Vector3();
      this.camera.getWorldDirection(dir);
      this.flyYaw = Math.atan2(-dir.x, -dir.z);
      this.flyPitch = Math.asin(N.clamp(dir.y, -0.98, 0.98));
      this.flyMode = true;
    } else {
      // Naadloos terug naar orbit rondom een focuspunt voor de camera
      const dir = new THREE.Vector3();
      this.camera.getWorldDirection(dir);
      const dist = 56;
      const focus = this.camera.position.clone().addScaledVector(dir, dist);
      focus.x = N.clamp(focus.x, -90, 120);
      focus.z = N.clamp(focus.z, -140, 140);
      focus.y = N.clamp(focus.y, 2, 32);

      const offset = this.camera.position.clone().sub(focus);
      const r = Math.max(16, Math.min(240, offset.length()));
      this.goalTarget.copy(focus);
      this.target.copy(focus);
      this.goalDistance = r;
      this.distance = r;
      this.goalElevation = N.clamp(Math.asin(N.clamp(offset.y / r, -0.95, 0.95)), this.minElevation, this.maxElevation);
      this.elevation = this.goalElevation;
      this.goalAzimuth = Math.atan2(offset.x, offset.z);
      this.azimuth = this.goalAzimuth;
      this.flyMode = false;
    }

    if (this.onFlyModeChange) this.onFlyModeChange(this.flyMode);
  };

  CoastalCamera.prototype._orbitBy = function (dx, dy) {
    const rotSpeed = 0.0052;
    this.goalAzimuth -= dx * rotSpeed;
    this.goalElevation = N.clamp(
      this.goalElevation + dy * rotSpeed,
      this.minElevation,
      this.maxElevation
    );
  };

  CoastalCamera.prototype._panBy = function (dx, dy) {
    const panScale = this.distance * 0.00145;
    const sinA = Math.sin(this.azimuth);
    const cosA = Math.cos(this.azimuth);

    const rightX = cosA;
    const rightZ = -sinA;
    const fwdX = -sinA;
    const fwdZ = -cosA;

    this.goalTarget.x += (-dx * rightX + dy * fwdX) * panScale;
    this.goalTarget.z += (-dx * rightZ + dy * fwdZ) * panScale;

    this.goalTarget.x = N.clamp(this.goalTarget.x, -95, 130);
    this.goalTarget.z = N.clamp(this.goalTarget.z, -155, 155);
    this.goalTarget.y = N.clamp(this.goalTarget.y, 1.0, 36);
  };

  CoastalCamera.prototype._moveFlyBy = function (forward, right, up) {
    const cosP = Math.cos(this.flyPitch);
    const sinP = Math.sin(this.flyPitch);
    const sinY = Math.sin(this.flyYaw);
    const cosY = Math.cos(this.flyYaw);

    const fx = -sinY * cosP;
    const fy = sinP;
    const fz = -cosY * cosP;

    const rx = cosY;
    const rz = -sinY;

    this.goalFlyPos.x += fx * forward + rx * right;
    this.goalFlyPos.y += fy * forward + up;
    this.goalFlyPos.z += fz * forward + rz * right;

    this.goalFlyPos.x = N.clamp(this.goalFlyPos.x, -195, 195);
    this.goalFlyPos.z = N.clamp(this.goalFlyPos.z, -210, 210);
    this.goalFlyPos.y = N.clamp(this.goalFlyPos.y, 3.0, 145);
  };

  CoastalCamera.prototype.zoomBy = function (factor) {
    if (this.flyMode) {
      this._moveFlyBy(factor < 1 ? 14 : -14, 0, 0);
    } else {
      this.goalDistance = N.clamp(this.goalDistance * factor, this.minDistance, this.maxDistance);
    }
  };

  CoastalCamera.prototype.flyToConfig = function (cfg) {
    if (!cfg) return;
    if (this.flyMode) {
      this.setFlyMode(false);
    }
    this.goalAzimuth = cfg.azimuth;
    this.goalElevation = cfg.elevation;
    this.goalDistance = cfg.distance;
    this.goalTarget.set(cfg.target.x, cfg.target.y, cfg.target.z);
  };

  CoastalCamera.prototype.applyPreset = function (presetKey) {
    const p = global.DUNE_DATA.CAMERA_PRESETS[presetKey];
    if (p) this.flyToConfig(p);
  };

  CoastalCamera.prototype._clampAboveTerrain = function (vec, progress) {
    let minY = 2.6;
    if (this.terrain && vec.x > -135 && vec.x < 210 && vec.z > -210 && vec.z < 210) {
      const ground = this.terrain.getElevationAt(vec.x, vec.z, progress);
      minY = Math.max(2.6, ground + 2.4);
    }
    if (vec.y < minY) vec.y = minY;
  };

  CoastalCamera.prototype._applyOrbitImmediate = function (progress) {
    const cosEl = Math.cos(this.elevation);
    const x = this.target.x + this.distance * cosEl * Math.sin(this.azimuth);
    const y = this.target.y + this.distance * Math.sin(this.elevation);
    const z = this.target.z + this.distance * cosEl * Math.cos(this.azimuth);
    this.camera.position.set(x, y, z);
    this._clampAboveTerrain(this.camera.position, progress);
    this.camera.lookAt(this.target);
  };

  CoastalCamera.prototype.update = function (dt, progress) {
    const safeDt = Math.min(dt, 0.05);

    // Toetsenbord-vliegen werkt altijd (zowel in orbit- als vliegmodus!)
    const fwd = (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) - (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0);
    const str = (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) - (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0);
    const vert = (this.keys.KeyE ? 1 : 0) - (this.keys.KeyQ ? 1 : 0);

    if (fwd !== 0 || str !== 0 || vert !== 0) {
      if (this.onUserInteract) this.onUserInteract();
      const speed = (this.flyMode ? 48.0 : Math.max(32.0, this.distance * 0.45)) * safeDt;
      if (this.flyMode) {
        this._moveFlyBy(fwd * speed, str * speed, vert * speed * 0.72);
      } else {
        const sinA = Math.sin(this.azimuth);
        const cosA = Math.cos(this.azimuth);
        this.goalTarget.x += (-sinA * fwd + cosA * str) * speed;
        this.goalTarget.z += (-cosA * fwd - sinA * str) * speed;
        this.goalTarget.y = N.clamp(this.goalTarget.y + vert * speed * 0.55, 1.0, 38);
        this.goalTarget.x = N.clamp(this.goalTarget.x, -95, 130);
        this.goalTarget.z = N.clamp(this.goalTarget.z, -155, 155);
      }
    }

    const k = 1.0 - Math.exp(-6.5 * safeDt);

    if (this.flyMode) {
      this._clampAboveTerrain(this.goalFlyPos, progress);
      this.flyPos.lerp(this.goalFlyPos, k);
      this._clampAboveTerrain(this.flyPos, progress);
      this.camera.position.copy(this.flyPos);

      const cosP = Math.cos(this.flyPitch);
      const lookX = this.flyPos.x - Math.sin(this.flyYaw) * cosP * 20;
      const lookY = this.flyPos.y + Math.sin(this.flyPitch) * 20;
      const lookZ = this.flyPos.z - Math.cos(this.flyYaw) * cosP * 20;
      this.camera.lookAt(lookX, lookY, lookZ);
    } else {
      // Kortste hoek voor azimuth
      let dAz = this.goalAzimuth - this.azimuth;
      while (dAz > Math.PI) dAz -= Math.PI * 2;
      while (dAz < -Math.PI) dAz += Math.PI * 2;
      this.azimuth += dAz * k;
      this.elevation += (this.goalElevation - this.elevation) * k;
      this.distance += (this.goalDistance - this.distance) * k;
      this.target.lerp(this.goalTarget, k);

      this._applyOrbitImmediate(progress);
    }
  };

  global.CoastalCamera = CoastalCamera;
})(window);
