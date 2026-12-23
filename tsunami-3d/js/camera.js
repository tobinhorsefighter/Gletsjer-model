/* ==========================================================================
   js/camera.js — Hybride 3D-camerabesturing voor Tsunami & Fukushima 3D:
   orbit, pannen, zoomen, touch-ondersteuning én vrij vliegen (WASD / Q-E).
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.TsunamiNoise;

  function TsunamiCamera(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement;

    const def = global.TSUNAMI_DATA.CAMERA_PRESETS.overzicht;
    this.azimuth = def.azimuth;
    this.elevation = def.elevation;
    this.distance = def.distance;
    this.target = new THREE.Vector3(def.target.x, def.target.y, def.target.z);

    this.goalAzimuth = this.azimuth;
    this.goalElevation = this.elevation;
    this.goalDistance = this.distance;
    this.goalTarget = this.target.clone();

    this.minElevation = 0.04;
    this.maxElevation = 1.44;
    this.minDistance = 42;
    this.maxDistance = 420;

    this.flyMode = false;
    this.flyYaw = 0;
    this.flyPitch = -0.32;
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

  TsunamiCamera.prototype._bindEvents = function () {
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
        this.flyPitch = N.clamp(this.flyPitch - dy * 0.0042, -1.25, 0.92);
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
          const step = e.deltaY > 0 ? -11.0 : 11.0;
          this._moveFlyBy(step, 0, 0);
        } else {
          const factor = e.deltaY > 0 ? 1.09 : 0.92;
          this.goalDistance = N.clamp(this.goalDistance * factor, this.minDistance, this.maxDistance);
        }
        if (this.onUserInteract) this.onUserInteract();
      },
      { passive: false }
    );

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
            this.flyPitch = N.clamp(this.flyPitch - dy * 0.0042, -1.25, 0.92);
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

  TsunamiCamera.prototype.setFlyMode = function (enabled) {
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
      const dist = 90;
      const focus = this.camera.position.clone().addScaledVector(dir, dist);
      focus.x = N.clamp(focus.x, -135, 135);
      focus.z = N.clamp(focus.z, -80, 80);
      focus.y = N.clamp(focus.y, -50, 35);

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

  TsunamiCamera.prototype._orbitBy = function (dx, dy) {
    const rotSpeed = 0.0052;
    this.goalAzimuth -= dx * rotSpeed;
    this.goalElevation = N.clamp(this.goalElevation + dy * rotSpeed, this.minElevation, this.maxElevation);
  };

  TsunamiCamera.prototype._panBy = function (dx, dy) {
    const panScale = this.goalDistance * 0.00145;
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() > 1e-6) forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    this.goalTarget.addScaledVector(right, -dx * panScale);
    this.goalTarget.addScaledVector(forward, dy * panScale);
    this.goalTarget.x = N.clamp(this.goalTarget.x, -135, 135);
    this.goalTarget.z = N.clamp(this.goalTarget.z, -85, 85);
    this.goalTarget.y = N.clamp(this.goalTarget.y, -55, 38);
  };

  TsunamiCamera.prototype._moveFlyBy = function (forwardDist, rightDist, upDist) {
    const fwd = new THREE.Vector3(
      -Math.sin(this.flyYaw) * Math.cos(this.flyPitch),
      Math.sin(this.flyPitch),
      -Math.cos(this.flyYaw) * Math.cos(this.flyPitch)
    ).normalize();
    const right = new THREE.Vector3(Math.cos(this.flyYaw), 0, -Math.sin(this.flyYaw)).normalize();
    this.goalFlyPos.addScaledVector(fwd, forwardDist);
    this.goalFlyPos.addScaledVector(right, rightDist);
    this.goalFlyPos.y += upDist;
    this.goalFlyPos.x = N.clamp(this.goalFlyPos.x, -260, 260);
    this.goalFlyPos.z = N.clamp(this.goalFlyPos.z, -200, 220);
    this.goalFlyPos.y = N.clamp(this.goalFlyPos.y, -55, 190);
  };

  TsunamiCamera.prototype.goToPreset = function (presetKey) {
    const p = global.TSUNAMI_DATA.CAMERA_PRESETS[presetKey];
    if (!p) return;
    if (this.flyMode) this.setFlyMode(false);
    this.goalAzimuth = p.azimuth;
    this.goalElevation = p.elevation;
    this.goalDistance = p.distance;
    this.goalTarget.set(p.target.x, p.target.y, p.target.z);
  };

  TsunamiCamera.prototype.zoomBy = function (factor) {
    if (this.flyMode) {
      this._moveFlyBy(factor < 1 ? 18 : -18, 0, 0);
    } else {
      this.goalDistance = N.clamp(this.goalDistance * factor, this.minDistance, this.maxDistance);
    }
  };

  TsunamiCamera.prototype._applyOrbitImmediate = function () {
    const cosE = Math.cos(this.elevation);
    const x = this.target.x + this.distance * cosE * Math.sin(this.azimuth);
    const y = this.target.y + this.distance * Math.sin(this.elevation);
    const z = this.target.z + this.distance * cosE * Math.cos(this.azimuth);
    this.camera.position.set(x, y, z);
    this.camera.lookAt(this.target);
  };

  TsunamiCamera.prototype.update = function (dt) {
    const k = this.keys;
    const anyMoveKey =
      k.KeyW || k.KeyS || k.KeyA || k.KeyD || k.KeyQ || k.KeyE ||
      k.ArrowUp || k.ArrowDown || k.ArrowLeft || k.ArrowRight;

    if (anyMoveKey && !this.flyMode) {
      this.setFlyMode(true);
    }

    const alpha = 1 - Math.exp(-7.5 * dt);

    if (this.flyMode) {
      const spd = 72 * dt;
      let fwd = 0;
      let right = 0;
      let up = 0;
      if (k.KeyW || k.ArrowUp) fwd += spd;
      if (k.KeyS || k.ArrowDown) fwd -= spd;
      if (k.KeyD || k.ArrowRight) right += spd;
      if (k.KeyA || k.ArrowLeft) right -= spd;
      if (k.KeyE) up += spd * 0.8;
      if (k.KeyQ) up -= spd * 0.8;

      if (fwd !== 0 || right !== 0 || up !== 0) {
        this._moveFlyBy(fwd, right, up);
      }

      this.flyPos.lerp(this.goalFlyPos, alpha);
      this.camera.position.copy(this.flyPos);
      const lookDir = new THREE.Vector3(
        -Math.sin(this.flyYaw) * Math.cos(this.flyPitch),
        Math.sin(this.flyPitch),
        -Math.cos(this.flyYaw) * Math.cos(this.flyPitch)
      );
      this.camera.lookAt(this.flyPos.clone().add(lookDir));
    } else {
      // Korte hoek-interpolatie voor azimuth
      let dAz = this.goalAzimuth - this.azimuth;
      while (dAz > Math.PI) dAz -= Math.PI * 2;
      while (dAz < -Math.PI) dAz += Math.PI * 2;
      this.azimuth += dAz * alpha;
      this.elevation += (this.goalElevation - this.elevation) * alpha;
      this.distance += (this.goalDistance - this.distance) * alpha;
      this.target.lerp(this.goalTarget, alpha);

      this._applyOrbitImmediate();
    }
  };

  global.TsunamiCamera = TsunamiCamera;
})(window);
