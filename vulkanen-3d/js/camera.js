/* ==========================================================================
   js/camera.js — Hybride 3D-camerabesturing (orbit, pan, zoom & WASD-vliegen)
   met vloeiende overgangen naar alle 6 camerapresets.
   Identiek in bediening aan Aanslibbingskust 3D & Stroomgebied 3D.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.VolcanoNoise;

  function VolcanoCamera(camera, domElement, terrain) {
    this.camera = camera;
    this.domElement = domElement;
    this.terrain = terrain;

    const def = global.VOLCANO_DATA.CAMERA_PRESETS.overzicht;
    this.azimuth = def.azimuth;
    this.elevation = def.elevation;
    this.distance = def.distance;
    this.target = new THREE.Vector3(def.target.x, def.target.y, def.target.z);

    this.goalAzimuth = this.azimuth;
    this.goalElevation = this.elevation;
    this.goalDistance = this.distance;
    this.goalTarget = this.target.clone();

    this.minElevation = -0.18;
    this.maxElevation = 1.44;
    this.minDistance = 42;
    this.maxDistance = 265;

    this.flyMode = false;
    this.flyYaw = 0;
    this.flyPitch = -0.25;
    this.flyPos = new THREE.Vector3();
    this.goalFlyPos = new THREE.Vector3();
    this.keys = Object.create(null);

    this.isDragging = false;
    this.dragMode = 'orbit';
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

  VolcanoCamera.prototype._bindEvents = function () {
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
        this.flyYaw -= dx * 0.0046;
        this.flyPitch = N.clamp(this.flyPitch - dy * 0.0042, -1.25, 0.95);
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
          const step = e.deltaY > 0 ? -8.5 : 8.5;
          this._moveFlyBy(step, 0, 0);
        } else {
          const factor = e.deltaY > 0 ? 1.09 : 0.92;
          this.goalDistance = N.clamp(this.goalDistance * factor, this.minDistance, this.maxDistance);
        }
        if (this.onUserInteract) this.onUserInteract();
      },
      { passive: false }
    );

    // Touch-ondersteuning (tablet / Chromebook)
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
            this.flyYaw -= dx * 0.0046;
            this.flyPitch = N.clamp(this.flyPitch - dy * 0.0042, -1.25, 0.95);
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

    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      const code = e.code;
      if (
        code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD' ||
        code === 'KeyQ' || code === 'KeyE'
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

  VolcanoCamera.prototype.setFlyMode = function (enabled) {
    const next = !!enabled;
    if (this.flyMode === next) return;

    if (next) {
      this.flyPos.copy(this.camera.position);
      this.goalFlyPos.copy(this.camera.position);
      const dir = new THREE.Vector3();
      this.camera.getWorldDirection(dir);
      this.flyYaw = Math.atan2(-dir.x, -dir.z);
      this.flyPitch = Math.asin(N.clamp(dir.y, -0.98, 0.98));
      this.flyMode = true;
    } else {
      const dir = new THREE.Vector3();
      this.camera.getWorldDirection(dir);
      const focus = this.camera.position.clone().addScaledVector(dir, 58);
      focus.x = N.clamp(focus.x, -58, 58);
      focus.z = N.clamp(focus.z, -58, 58);
      focus.y = N.clamp(focus.y, -20, 42);

      const offset = this.camera.position.clone().sub(focus);
      const r = N.clamp(offset.length(), this.minDistance, this.maxDistance);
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

  VolcanoCamera.prototype.toggleFlyMode = function () {
    this.setFlyMode(!this.flyMode);
  };

  VolcanoCamera.prototype._orbitBy = function (dx, dy) {
    this.goalAzimuth -= dx * 0.0056;
    this.goalElevation = N.clamp(this.goalElevation + dy * 0.0046, this.minElevation, this.maxElevation);
  };

  VolcanoCamera.prototype._panBy = function (dx, dy) {
    const scale = this.distance * 0.00145;
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 1e-5) forward.set(0, 0, -1);
    forward.normalize();

    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    this.goalTarget.addScaledVector(right, -dx * scale);
    this.goalTarget.addScaledVector(forward, dy * scale);
    this.goalTarget.x = N.clamp(this.goalTarget.x, -60, 60);
    this.goalTarget.z = N.clamp(this.goalTarget.z, -60, 60);
    this.goalTarget.y = N.clamp(this.goalTarget.y, -24, 48);
  };

  VolcanoCamera.prototype._moveFlyBy = function (forwardDist, rightDist, upDist) {
    const sinY = Math.sin(this.flyYaw);
    const cosY = Math.cos(this.flyYaw);
    const cosP = Math.cos(this.flyPitch);
    const sinP = Math.sin(this.flyPitch);

    const fwdX = -sinY * cosP;
    const fwdY = sinP;
    const fwdZ = -cosY * cosP;
    const rightX = cosY;
    const rightZ = -sinY;

    this.goalFlyPos.x = N.clamp(this.goalFlyPos.x + fwdX * forwardDist + rightX * rightDist, -180, 180);
    this.goalFlyPos.y = N.clamp(this.goalFlyPos.y + fwdY * forwardDist + upDist, -26, 150);
    this.goalFlyPos.z = N.clamp(this.goalFlyPos.z + fwdZ * forwardDist + rightZ * rightDist, -180, 180);
  };

  VolcanoCamera.prototype.goToPreset = function (presetKey) {
    const preset = global.VOLCANO_DATA.CAMERA_PRESETS[presetKey];
    if (!preset) return;
    if (this.flyMode) this.setFlyMode(false);

    // Kortste hoekroute voor azimuth
    let delta = (preset.azimuth - this.azimuth) % (Math.PI * 2);
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;

    this.goalAzimuth = this.azimuth + delta;
    this.goalElevation = preset.elevation;
    this.goalDistance = preset.distance;
    this.goalTarget.set(preset.target.x, preset.target.y, preset.target.z);
  };

  VolcanoCamera.prototype.zoomBy = function (factor) {
    if (this.flyMode) {
      this._moveFlyBy(factor < 1 ? 14 : -14, 0, 0);
    } else {
      this.goalDistance = N.clamp(this.goalDistance * factor, this.minDistance, this.maxDistance);
    }
  };

  VolcanoCamera.prototype._applyOrbitImmediate = function () {
    const cosE = Math.cos(this.elevation);
    const x = this.target.x + this.distance * cosE * Math.sin(this.azimuth);
    const y = this.target.y + this.distance * Math.sin(this.elevation);
    const z = this.target.z + this.distance * cosE * Math.cos(this.azimuth);
    this.camera.position.set(x, y, z);
    this.camera.lookAt(this.target);
  };

  VolcanoCamera.prototype.update = function (dt) {
    const step = Math.min(dt || 0.016, 0.05);
    const speed = 58.0 * step;

    const fwd = (this.keys.KeyW ? 1 : 0) - (this.keys.KeyS ? 1 : 0);
    const side = (this.keys.KeyD ? 1 : 0) - (this.keys.KeyA ? 1 : 0);
    const up = (this.keys.KeyE ? 1 : 0) - (this.keys.KeyQ ? 1 : 0);

    if ((fwd || side || up) && !this.flyMode) {
      this.setFlyMode(true);
    }

    if (this.flyMode) {
      if (fwd || side || up) {
        this._moveFlyBy(fwd * speed, side * speed, up * speed);
        if (this.onUserInteract) this.onUserInteract();
      }
      const alpha = 1.0 - Math.exp(-8.5 * step);
      this.flyPos.lerp(this.goalFlyPos, alpha);
      this.camera.position.copy(this.flyPos);

      const sinY = Math.sin(this.flyYaw);
      const cosY = Math.cos(this.flyYaw);
      const cosP = Math.cos(this.flyPitch);
      const sinP = Math.sin(this.flyPitch);
      this.camera.lookAt(
        this.flyPos.x - sinY * cosP * 20,
        this.flyPos.y + sinP * 20,
        this.flyPos.z - cosY * cosP * 20
      );
      return;
    }

    const alpha = 1.0 - Math.exp(-7.5 * step);
    this.azimuth += (this.goalAzimuth - this.azimuth) * alpha;
    this.elevation += (this.goalElevation - this.elevation) * alpha;
    this.distance += (this.goalDistance - this.distance) * alpha;
    this.target.lerp(this.goalTarget, alpha);

    this._applyOrbitImmediate();
  };

  global.VolcanoCamera = VolcanoCamera;
})(window);
