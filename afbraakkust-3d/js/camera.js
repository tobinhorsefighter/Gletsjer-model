/* ==========================================================================
   js/camera.js — Vloeiende helikopter-camerabesturing (roteren, pannen, zoomen)
   Ondersteunt muis, trackpad, touchscreen (Chromebook) en camerastandpunten.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.CoastNoise;

  function HelicopterCamera(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement;

    // Huidige (gedempte) en gewenste sferische cameraparameters
    const def = global.COAST_DATA.CAMERA_PRESETS.helicopter;
    this.azimuth = def.azimuth;
    this.elevation = def.elevation;
    this.distance = def.distance;
    this.target = new THREE.Vector3(def.targetOffset.x, def.targetOffset.y, def.targetOffset.z);

    this.goalAzimuth = this.azimuth;
    this.goalElevation = this.elevation;
    this.goalDistance = this.distance;
    this.goalTarget = this.target.clone();

    // Grenzen zodat de camera nooit onder water of te ver weg raakt
    this.minElevation = 0.08;
    this.maxElevation = 1.38;
    this.minDistance = 16;
    this.maxDistance = 98;

    // Pointer-interactiestatus
    this.isDragging = false;
    this.dragMode = 'orbit'; // 'orbit' | 'pan'
    this.lastX = 0;
    this.lastY = 0;
    this.activeTouches = new Map();
    this.lastPinchDist = 0;
    this.lastTouchMidX = 0;
    this.lastTouchMidY = 0;

    this.onUserInteract = null;

    this._bindEvents();
    this._applyImmediate();
  }

  HelicopterCamera.prototype._bindEvents = function () {
    const el = this.domElement;

    // Voorkom contextmenu bij rechtermuisknop-pannen
    el.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    });

    el.addEventListener('mousedown', (e) => {
      if (e.button === 0 && !e.shiftKey) {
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

      if (this.dragMode === 'orbit') {
        this._orbitBy(dx, dy);
      } else {
        this._panBy(dx, dy);
      }
    });

    window.addEventListener('mouseup', () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      el.classList.remove('is-dragging');
    });

    // Zoom met muiswiel of trackpad pinch
    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const factor = e.deltaY > 0 ? 1.09 : 0.92;
        this.goalDistance = N.clamp(this.goalDistance * factor, this.minDistance, this.maxDistance);
        if (this.onUserInteract) this.onUserInteract();
      },
      { passive: false }
    );

    // Touch-ondersteuning (Chromebook touchscreen / tablet)
    el.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length === 1) {
          this.isDragging = true;
          this.dragMode = 'orbit';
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

        if (e.touches.length === 1 && this.dragMode === 'orbit') {
          const dx = e.touches[0].clientX - this.lastX;
          const dy = e.touches[0].clientY - this.lastY;
          this.lastX = e.touches[0].clientX;
          this.lastY = e.touches[0].clientY;
          this._orbitBy(dx, dy);
        } else if (e.touches.length === 2) {
          const t0 = e.touches[0];
          const t1 = e.touches[1];
          const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
          const midX = (t0.clientX + t1.clientX) * 0.5;
          const midY = (t0.clientY + t1.clientY) * 0.5;

          if (this.lastPinchDist > 0) {
            const ratio = this.lastPinchDist / Math.max(dist, 1);
            this.goalDistance = N.clamp(this.goalDistance * ratio, this.minDistance, this.maxDistance);
          }
          this._panBy(midX - this.lastTouchMidX, midY - this.lastTouchMidY);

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
        this.dragMode = 'orbit';
        this.lastX = e.touches[0].clientX;
        this.lastY = e.touches[0].clientY;
      }
    });
  };

  HelicopterCamera.prototype._orbitBy = function (dx, dy) {
    const rotSpeed = 0.0056;
    this.goalAzimuth -= dx * rotSpeed;
    this.goalElevation = N.clamp(
      this.goalElevation + dy * rotSpeed,
      this.minElevation,
      this.maxElevation
    );
  };

  HelicopterCamera.prototype._panBy = function (dx, dy) {
    const panScale = this.distance * 0.00145;
    // Bereken camera-rechts en camera-voorwaarts geprojecteerd op het horizontale vlak
    const sinA = Math.sin(this.azimuth);
    const cosA = Math.cos(this.azimuth);

    // Rechts-vector loodrecht op kijkrichting in XZ-vlak
    const rightX = cosA;
    const rightZ = -sinA;
    // Voorwaarts-vector richting horizon in XZ-vlak
    const fwdX = -sinA;
    const fwdZ = -cosA;

    this.goalTarget.x += (-dx * rightX + dy * fwdX) * panScale;
    this.goalTarget.z += (-dx * rightZ + dy * fwdZ) * panScale;

    // Houd het focuspunt binnen het interessante kustgebied
    this.goalTarget.x = N.clamp(this.goalTarget.x, -20, 26);
    this.goalTarget.z = N.clamp(this.goalTarget.z, -30, 30);
    this.goalTarget.y = N.clamp(this.goalTarget.y, 0.5, 14);
  };

  HelicopterCamera.prototype.zoomBy = function (factor) {
    this.goalDistance = N.clamp(this.goalDistance * factor, this.minDistance, this.maxDistance);
  };

  /**
   * Vloeiende overgang naar een vooraf ingesteld camerastandpunt.
   * Houdt rekening met de huidige klifpositie (coastShiftX) zodat het detailzicht
   * altijd mooi gericht blijft op de actuele klifvoet.
   */
  HelicopterCamera.prototype.applyPreset = function (presetKey, coastShiftX) {
    const p = global.COAST_DATA.CAMERA_PRESETS[presetKey];
    if (!p) return;

    const shiftFactor = presetKey === 'cave' ? 0.0 : (presetKey === 'notch' ? 0.92 : 0.45);
    const shift = (coastShiftX || 0) * shiftFactor;
    this.goalAzimuth = p.azimuth;
    this.goalElevation = p.elevation;
    this.goalDistance = p.distance;
    this.goalTarget.set(p.targetOffset.x + shift, p.targetOffset.y, p.targetOffset.z);
  };

  HelicopterCamera.prototype._applyImmediate = function () {
    const cosEl = Math.cos(this.elevation);
    const x = this.target.x + this.distance * cosEl * Math.sin(this.azimuth);
    const y = this.target.y + this.distance * Math.sin(this.elevation);
    const z = this.target.z + this.distance * cosEl * Math.cos(this.azimuth);
    this.camera.position.set(x, Math.max(1.2, y), z);
    this.camera.lookAt(this.target);
  };

  HelicopterCamera.prototype.update = function (dt) {
    const safeDt = Math.min(dt, 0.05);
    // Vloeiende exponentiële demping onafhankelijk van framerate
    const k = 1.0 - Math.exp(-7.5 * safeDt);

    this.azimuth += (this.goalAzimuth - this.azimuth) * k;
    this.elevation += (this.goalElevation - this.elevation) * k;
    this.distance += (this.goalDistance - this.distance) * k;
    this.target.lerp(this.goalTarget, k);

    this._applyImmediate();
  };

  global.HelicopterCamera = HelicopterCamera;
})(window);
