/* ==========================================================================
   GeoAtlas — Three.js 3D Exhibit Scene Engine
   Smooth damped orbit controls, eased camera transitions, 3D hotspot projection
   ========================================================================== */

window.GeoSceneEngine = (function () {
  'use strict';

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  class SceneEngine {
    constructor(canvas, hotspotLayer, options = {}) {
      this.canvas = canvas;
      this.hotspotLayer = hotspotLayer;
      this.onCompassChange = options.onCompassChange || null;
      this.onHotspotSelect = options.onHotspotSelect || null;

      this.width = canvas.clientWidth || 800;
      this.height = canvas.clientHeight || 560;

      // Renderer
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        powerPreference: 'high-performance'
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(this.width, this.height, false);
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.06;
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      // Scene
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x10202b);
      this.scene.fog = new THREE.Fog(0x10202b, 20, 46);

      // Camera
      this.camera = new THREE.PerspectiveCamera(40, this.width / this.height, 0.1, 100);

      // Orbit spherical state
      this.target = new THREE.Vector3(0, 0.2, 0);
      this.desiredTarget = new THREE.Vector3(0, 0.2, 0);
      this.spherical = { radius: 10.5, theta: 0.62, phi: 1.05 };
      this.desiredSpherical = { radius: 10.5, theta: 0.62, phi: 1.05 };
      this.defaultView = { pos: [6.4, 4.4, 6.8], target: [0, 0.2, 0] };

      // Camera flight tween
      this.tween = null;

      // Studio lighting & pedestal
      this._setupLights();
      this._setupStudioStage();

      // Active model container
      this.modelRoot = new THREE.Group();
      this.scene.add(this.modelRoot);
      this.activeController = null;

      // Hotspots
      this.hotspots = [];
      this.hotspotElements = [];
      this.hotspotsVisible = true;
      this.selectedHotspotId = null;

      // Interaction state
      this.isDragging = false;
      this.dragMode = 'orbit';
      this.lastPointer = { x: 0, y: 0 };
      this.pinchDist = 0;

      this._bindEvents();

      // 3D-tekentool voor ingebouwde modellen (Platentektoniek, Klimaatzones, enz.)
      this.draw3d = null;
      if (window.GeoDraw3D) {
        const viewerEl = document.getElementById('model-viewer-view');
        const workspaceEl = viewerEl ? viewerEl.querySelector('.viewer-workspace') : null;
        this.draw3d = window.GeoDraw3D.create({
          scene: this.scene,
          camera: this.camera,
          canvas: this.canvas,
          renderer: this.renderer,
          toggleBtn: document.getElementById('btn-viewer-draw-3d'),
          activeClass: 'is-active',
          uiContainer: document.getElementById('viewer-stage') || document.body,
          fallbackDistance: 9.5,
          isEnabled: () => !!(
            viewerEl &&
            !viewerEl.classList.contains('is-hidden') &&
            (!workspaceEl || !workspaceEl.classList.contains('is-hidden'))
          )
        });
      }

      // Loop
      this.clock = new THREE.Clock();
      this.rafId = null;
      this.disposed = false;
      this._animate();
    }

    _setupLights() {
      const hemi = new THREE.HemisphereLight(0xf3efe4, 0x162b38, 0.72);
      this.scene.add(hemi);

      const sun = new THREE.DirectionalLight(0xfff7e8, 1.15);
      sun.position.set(8.5, 13, 7.5);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 1024;
      sun.shadow.mapSize.height = 1024;
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 32;
      const d = 7.5;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
      this.scene.add(sun);

      const rim = new THREE.DirectionalLight(0x88b1c4, 0.38);
      rim.position.set(-9, 5, -8);
      this.scene.add(rim);
    }

    _setupStudioStage() {
      // Subtle cartographic reference grid far below diorama
      const ringGeo = new THREE.RingGeometry(5.6, 5.64, 96);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x3b5868,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.35
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -2.35;
      this.scene.add(ring);

      const innerRing = new THREE.Mesh(
        new THREE.RingGeometry(4.4, 4.42, 72),
        new THREE.MeshBasicMaterial({
          color: 0x2c4452,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.25
        })
      );
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.position.y = -2.35;
      this.scene.add(innerRing);

      // Subtle compass ticks on stage ring
      const tickMat = new THREE.LineBasicMaterial({ color: 0x4b6a7a, transparent: true, opacity: 0.38 });
      const tickPoints = [];
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const r1 = i % 9 === 0 ? 5.32 : 5.5;
        const r2 = 5.64;
        tickPoints.push(new THREE.Vector3(Math.cos(a) * r1, -2.34, Math.sin(a) * r1));
        tickPoints.push(new THREE.Vector3(Math.cos(a) * r2, -2.34, Math.sin(a) * r2));
      }
      const tickGeo = new THREE.BufferGeometry().setFromPoints(tickPoints);
      this.scene.add(new THREE.LineSegments(tickGeo, tickMat));
    }

    _bindEvents() {
      this._onPointerDown = (e) => {
        if (e.button === 2 || e.shiftKey) {
          this.dragMode = 'pan';
        } else {
          this.dragMode = 'orbit';
        }
        this.isDragging = true;
        this.tween = null; // user takes control cleanly
        this.lastPointer = { x: e.clientX, y: e.clientY };
        this.canvas.setPointerCapture && this.canvas.setPointerCapture(e.pointerId);
      };

      this._onPointerMove = (e) => {
        if (!this.isDragging) return;
        const dx = e.clientX - this.lastPointer.x;
        const dy = e.clientY - this.lastPointer.y;
        this.lastPointer = { x: e.clientX, y: e.clientY };

        if (this.dragMode === 'orbit') {
          this.desiredSpherical.theta -= dx * 0.0065;
          this.desiredSpherical.phi = clamp(this.desiredSpherical.phi - dy * 0.0055, 0.22, 1.52);
        } else {
          const panScale = this.desiredSpherical.radius * 0.0014;
          const right = new THREE.Vector3();
          const up = new THREE.Vector3();
          right.setFromMatrixColumn(this.camera.matrix, 0);
          up.setFromMatrixColumn(this.camera.matrix, 1);
          this.desiredTarget.addScaledVector(right, -dx * panScale);
          this.desiredTarget.addScaledVector(up, dy * panScale);
          this.desiredTarget.x = clamp(this.desiredTarget.x, -4.5, 4.5);
          this.desiredTarget.y = clamp(this.desiredTarget.y, -2.2, 3.0);
          this.desiredTarget.z = clamp(this.desiredTarget.z, -4.5, 4.5);
        }
      };

      this._onPointerUp = () => {
        this.isDragging = false;
      };

      this._onWheel = (e) => {
        e.preventDefault();
        this.tween = null;
        const factor = e.deltaY > 0 ? 1.08 : 0.92;
        this.desiredSpherical.radius = clamp(this.desiredSpherical.radius * factor, 4.0, 17.5);
      };

      this._onContextMenu = (e) => e.preventDefault();

      this._onResize = () => this.resize();

      this.canvas.addEventListener('pointerdown', this._onPointerDown);
      window.addEventListener('pointermove', this._onPointerMove);
      window.addEventListener('pointerup', this._onPointerUp);
      this.canvas.addEventListener('wheel', this._onWheel, { passive: false });
      this.canvas.addEventListener('contextmenu', this._onContextMenu);
      window.addEventListener('resize', this._onResize);
    }

    resize() {
      if (this.disposed) return;
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth || 800;
      const h = parent.clientHeight || 540;
      if (w === this.width && h === this.height) return;
      this.width = w;
      this.height = h;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    }

    loadModel(modelData) {
      this._clearCurrentModel();
      if (this.draw3d) {
        this.draw3d.setActive(false);
        this.draw3d.clearAll();
      }

      if (window.GeoModelsBuilder && typeof window.GeoModelsBuilder.build === 'function') {
        this.activeController = window.GeoModelsBuilder.build(modelData.id, this.modelRoot);
      }

      // Default camera framing
      const defaultCam = (this.activeController && this.activeController.defaultView) || {
        pos: [6.4, 4.4, 6.8],
        target: [0, 0.2, 0]
      };
      this.defaultView = defaultCam;
      this.setCameraImmediate(defaultCam.pos, defaultCam.target);

      // Build hotspot DOM markers
      this._buildHotspots(modelData.locations || []);
    }

    _clearCurrentModel() {
      this.modelRoot.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => {
              if (m.map) m.map.dispose();
              m.dispose();
            });
          } else {
            if (obj.material.map) obj.material.map.dispose();
            obj.material.dispose();
          }
        }
      });
      while (this.modelRoot.children.length > 0) {
        this.modelRoot.remove(this.modelRoot.children[0]);
      }
      this.activeController = null;
      this.hotspotLayer.innerHTML = '';
      this.hotspots = [];
      this.hotspotElements = [];
    }

    _buildHotspots(locations) {
      this.hotspotLayer.innerHTML = '';
      this.hotspots = locations;
      this.hotspotElements = locations.map((loc) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'scene-hotspot';
        btn.dataset.locId = loc.id;
        btn.setAttribute('aria-label', `${loc.index}: ${loc.name}`);
        btn.innerHTML = `<span class="hotspot-index">${loc.index}</span><span class="hotspot-label">${loc.name}</span>`;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.selectHotspot(loc.id, true);
          if (this.onHotspotSelect) this.onHotspotSelect(loc.id);
        });
        this.hotspotLayer.appendChild(btn);
        return { loc, el: btn, vec: new THREE.Vector3(...loc.position) };
      });
    }

    selectHotspot(locId, flyCamera = true) {
      this.selectedHotspotId = locId;
      this.hotspotElements.forEach(({ loc, el }) => {
        el.classList.toggle('is-active', loc.id === locId);
      });
      if (flyCamera) {
        const found = this.hotspots.find((l) => l.id === locId);
        if (found && found.cameraPos && found.cameraTarget) {
          this.flyTo(found.cameraPos, found.cameraTarget, 820);
        }
      }
    }

    setHotspotsVisible(visible) {
      this.hotspotsVisible = visible;
      this.hotspotLayer.classList.toggle('is-hidden', !visible);
    }

    setLayerVisible(layerName, visible) {
      if (this.activeController && typeof this.activeController.setLayerVisible === 'function') {
        this.activeController.setLayerVisible(layerName, visible);
      }
    }

    setTimelineState(t) {
      if (this.activeController && typeof this.activeController.setTimelineState === 'function') {
        this.activeController.setTimelineState(t);
      }
    }

    _posToSpherical(posArr, targetArr) {
      const offset = new THREE.Vector3(
        posArr[0] - targetArr[0],
        posArr[1] - targetArr[1],
        posArr[2] - targetArr[2]
      );
      const radius = Math.max(3.5, offset.length());
      const phi = clamp(Math.acos(clamp(offset.y / radius, -1, 1)), 0.2, 1.52);
      const theta = Math.atan2(offset.x, offset.z);
      return { radius, theta, phi };
    }

    setCameraImmediate(posArr, targetArr) {
      this.tween = null;
      this.target.set(targetArr[0], targetArr[1], targetArr[2]);
      this.desiredTarget.copy(this.target);
      const sph = this._posToSpherical(posArr, targetArr);
      this.spherical = { ...sph };
      this.desiredSpherical = { ...sph };
      this._applyCameraFromSpherical();
    }

    flyTo(posArr, targetArr, durationMs = 820) {
      const endSph = this._posToSpherical(posArr, targetArr);
      // Shortest angular path for theta
      let dTheta = endSph.theta - this.spherical.theta;
      while (dTheta > Math.PI) dTheta -= Math.PI * 2;
      while (dTheta < -Math.PI) dTheta += Math.PI * 2;
      endSph.theta = this.spherical.theta + dTheta;

      this.tween = {
        startTime: performance.now(),
        duration: durationMs,
        startSph: { ...this.spherical },
        endSph,
        startTarget: this.target.clone(),
        endTarget: new THREE.Vector3(targetArr[0], targetArr[1], targetArr[2])
      };
    }

    setDrawActive(enabled) {
      if (this.draw3d) this.draw3d.setActive(enabled);
    }

    clearDrawings() {
      if (this.draw3d) this.draw3d.clearAll();
    }

    resetView() {
      this.flyTo(this.defaultView.pos, this.defaultView.target, 760);
    }

    zoomBy(multiplier) {
      this.tween = null;
      this.desiredSpherical.radius = clamp(this.desiredSpherical.radius * multiplier, 4.0, 17.5);
    }

    _applyCameraFromSpherical() {
      const { radius, theta, phi } = this.spherical;
      const sinPhi = Math.sin(phi);
      this.camera.position.set(
        this.target.x + radius * sinPhi * Math.sin(theta),
        this.target.y + radius * Math.cos(phi),
        this.target.z + radius * sinPhi * Math.cos(theta)
      );
      this.camera.lookAt(this.target);

      if (this.onCompassChange) {
        const deg = ((-theta * 180) / Math.PI) % 360;
        this.onCompassChange(deg);
      }
    }

    _updateHotspotPositions() {
      if (!this.hotspotsVisible || this.hotspotElements.length === 0) return;
      const temp = new THREE.Vector3();
      for (let i = 0; i < this.hotspotElements.length; i++) {
        const item = this.hotspotElements[i];
        temp.copy(item.vec);
        // Allow model controller to adjust dynamic hotspot coordinates if needed
        if (this.activeController && typeof this.activeController.getHotspotPosition === 'function') {
          const override = this.activeController.getHotspotPosition(item.loc.id);
          if (override) temp.copy(override);
        }
        temp.project(this.camera);
        const visible = temp.z > -1 && temp.z < 1;
        if (!visible) {
          item.el.style.opacity = '0';
          item.el.style.pointerEvents = 'none';
          continue;
        }
        const x = (temp.x * 0.5 + 0.5) * this.width;
        const y = (-temp.y * 0.5 + 0.5) * this.height;
        const outOfBounds = x < 14 || x > this.width - 14 || y < 14 || y > this.height - 54;
        if (outOfBounds) {
          item.el.style.opacity = '0';
          item.el.style.pointerEvents = 'none';
          continue;
        }
        item.el.classList.toggle('align-left', x > this.width - 215);
        item.el.style.opacity = '';
        item.el.style.pointerEvents = '';
        item.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      }
    }

    _animate() {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(() => this._animate());

      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;

      if (this.tween) {
        const progress = clamp((performance.now() - this.tween.startTime) / this.tween.duration, 0, 1);
        const k = easeInOutCubic(progress);
        this.spherical.radius = this.tween.startSph.radius + (this.tween.endSph.radius - this.tween.startSph.radius) * k;
        this.spherical.theta = this.tween.startSph.theta + (this.tween.endSph.theta - this.tween.startSph.theta) * k;
        this.spherical.phi = this.tween.startSph.phi + (this.tween.endSph.phi - this.tween.startSph.phi) * k;
        this.target.lerpVectors(this.tween.startTarget, this.tween.endTarget, k);

        this.desiredSpherical = { ...this.spherical };
        this.desiredTarget.copy(this.target);

        if (progress >= 1) this.tween = null;
      } else {
        const damp = 1 - Math.exp(-8.5 * dt);
        this.spherical.radius += (this.desiredSpherical.radius - this.spherical.radius) * damp;
        this.spherical.theta += (this.desiredSpherical.theta - this.spherical.theta) * damp;
        this.spherical.phi += (this.desiredSpherical.phi - this.spherical.phi) * damp;
        this.target.lerp(this.desiredTarget, damp);
      }

      this._applyCameraFromSpherical();

      if (this.activeController && typeof this.activeController.update === 'function') {
        this.activeController.update(dt, elapsed);
      }

      this.renderer.render(this.scene, this.camera);
      this._updateHotspotPositions();
    }

    dispose() {
      this.disposed = true;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.canvas.removeEventListener('pointerdown', this._onPointerDown);
      window.removeEventListener('pointermove', this._onPointerMove);
      window.removeEventListener('pointerup', this._onPointerUp);
      this.canvas.removeEventListener('wheel', this._onWheel);
      this.canvas.removeEventListener('contextmenu', this._onContextMenu);
      window.removeEventListener('resize', this._onResize);
      this._clearCurrentModel();
      this.renderer.dispose();
    }
  }

  return SceneEngine;
})();
