/* Full 3D Camera Controller: Orbit, Walk-Through (Terrain-Clamped), Free-Fly & Smooth Transitions */
window.GlacierSim = window.GlacierSim || {};

(function (GS) {
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function createCameraController(camera, domElement, getErosionT) {
    let mode = 'orbit'; // 'orbit' | 'walk' | 'free'

    // Orbit state
    const target = new THREE.Vector3(0, 14, 0);
    const desiredTarget = new THREE.Vector3(0, 14, 0);
    let spherical = new THREE.Spherical(118, 1.08, 0.55);
    let desiredSpherical = new THREE.Spherical(118, 1.08, 0.55);

    // Free / Walk Euler orientation (YXZ order)
    let yaw = 0;
    let pitch = -0.2;
    const keys = {};

    // Cinematic fly-to transition
    let transition = null;

    // Pointer drag state
    let isDragging = false;
    let dragButton = 0;
    let lastX = 0;
    let lastY = 0;
    let pointerDownPos = { x: 0, y: 0 };

    const hintEl = document.getElementById('hint-text');

    function updateHint() {
      if (!hintEl) return;
      if (mode === 'orbit') {
        hintEl.textContent = 'Orbit: Sleep om te draaien • Scroll om te zoomen • Rechtermuisknop om te verschuiven';
      } else if (mode === 'walk') {
        hintEl.textContent = 'Wandelen: WASD of pijltjestoetsen om te lopen • Sleep met muis om rond te kijken';
      } else {
        hintEl.textContent = 'Vrije camera: WASD om te vliegen • E/Spatie omhoog, Q/Shift omlaag • Sleep om rond te kijken';
      }
    }

    function syncYawPitchFromCamera() {
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      yaw = Math.atan2(-dir.x, -dir.z);
      pitch = Math.asin(clamp(dir.y, -0.98, 0.98));
    }

    function syncOrbitFromCamera() {
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      target.copy(camera.position).addScaledVector(dir, 36);
      desiredTarget.copy(target);
      const offset = camera.position.clone().sub(target);
      spherical.setFromVector3(offset);
      desiredSpherical.copy(spherical);
    }

    function setMode(newMode) {
      if (mode === newMode) return;
      transition = null;
      mode = newMode;
      if (mode === 'walk') {
        // Place user on the valley floor / overlook looking up-valley toward glacier
        const x = GS.Terrain.valleyCenterX(46) + 4;
        const z = 48;
        const y = GS.Terrain.getTerrainHeight(x, z, getErosionT()) + 2.6;
        camera.position.set(x, y, z);
        camera.lookAt(GS.Terrain.valleyCenterX(0), 16, 0);
        syncYawPitchFromCamera();
      } else if (mode === 'free') {
        syncYawPitchFromCamera();
      } else if (mode === 'orbit') {
        syncOrbitFromCamera();
      }

      document.querySelectorAll('.cam-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.camMode === mode);
      });
      updateHint();
    }

    function flyTo(posArr, targetArr, durationSec, switchToOrbit) {
      if (switchToOrbit !== false && mode !== 'orbit') {
        mode = 'orbit';
        document.querySelectorAll('.cam-btn').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.camMode === 'orbit');
        });
        updateHint();
      }
      const endPos = new THREE.Vector3(posArr[0], posArr[1], posArr[2]);
      const endTarget = new THREE.Vector3(targetArr[0], targetArr[1], targetArr[2]);
      transition = {
        elapsed: 0,
        duration: durationSec || 1.15,
        startPos: camera.position.clone(),
        startTarget: target.clone(),
        endPos,
        endTarget
      };
    }

    function zoomBy(factor) {
      transition = null;
      if (mode === 'orbit') {
        desiredSpherical.radius = clamp(desiredSpherical.radius * factor, 10, 235);
      } else {
        const dir = new THREE.Vector3();
        camera.getWorldDirection(dir);
        camera.position.addScaledVector(dir, factor < 1 ? 8 : -8);
      }
    }

    // Event listeners
    domElement.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.button !== 2 && e.button !== 1) return;
      isDragging = true;
      dragButton = e.button;
      lastX = e.clientX;
      lastY = e.clientY;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      transition = null;
    });

    window.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;

      if (mode === 'orbit') {
        if (dragButton === 2 || dragButton === 1 || e.shiftKey) {
          // Pan camera target in view plane
          const panSpeed = desiredSpherical.radius * 0.0014;
          const right = new THREE.Vector3();
          const up = new THREE.Vector3();
          camera.matrix.extractBasis(right, up, new THREE.Vector3());
          desiredTarget.addScaledVector(right, -dx * panSpeed);
          desiredTarget.addScaledVector(up, dy * panSpeed);
          desiredTarget.x = clamp(desiredTarget.x, -75, 75);
          desiredTarget.y = clamp(desiredTarget.y, -10, 68);
          desiredTarget.z = clamp(desiredTarget.z, -85, 85);
        } else {
          // Orbit rotate
          desiredSpherical.theta -= dx * 0.0062;
          desiredSpherical.phi = clamp(desiredSpherical.phi - dy * 0.0058, 0.08, Math.PI * 0.88);
        }
      } else {
        // Look around in Walk or Free mode
        yaw -= dx * 0.0042;
        pitch = clamp(pitch - dy * 0.0038, -1.42, 1.42);
      }
    });

    window.addEventListener('pointerup', () => {
      isDragging = false;
    });

    domElement.addEventListener('contextmenu', (e) => e.preventDefault());

    domElement.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        transition = null;
        const zoomFactor = e.deltaY > 0 ? 1.11 : 0.90;
        if (mode === 'orbit') {
          desiredSpherical.radius = clamp(desiredSpherical.radius * zoomFactor, 10, 235);
        } else {
          const dir = new THREE.Vector3();
          camera.getWorldDirection(dir);
          camera.position.addScaledVector(dir, e.deltaY > 0 ? -5.5 : 5.5);
        }
      },
      { passive: false }
    );

    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      keys[e.code] = true;
    });
    window.addEventListener('keyup', (e) => {
      keys[e.code] = false;
    });

    function update(dt) {
      const clampedDt = Math.min(dt, 0.05);

      if (transition) {
        transition.elapsed += clampedDt;
        const rawT = clamp(transition.elapsed / transition.duration, 0, 1);
        // Cubic ease-in-out
        const ease = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

        camera.position.lerpVectors(transition.startPos, transition.endPos, ease);
        target.lerpVectors(transition.startTarget, transition.endTarget, ease);
        desiredTarget.copy(target);
        camera.lookAt(target);

        const offset = camera.position.clone().sub(target);
        spherical.setFromVector3(offset);
        desiredSpherical.copy(spherical);
        syncYawPitchFromCamera();

        if (rawT >= 1.0) {
          transition = null;
        }
        return;
      }

      if (mode === 'orbit') {
        const damp = 1.0 - Math.exp(-8.5 * clampedDt);
        target.lerp(desiredTarget, damp);
        spherical.radius += (desiredSpherical.radius - spherical.radius) * damp;
        spherical.phi += (desiredSpherical.phi - spherical.phi) * damp;
        spherical.theta += (desiredSpherical.theta - spherical.theta) * damp;

        // Keyboard arrow/WASD gentle orbit nudge
        const keySpeed = 1.15 * clampedDt;
        if (keys['KeyA'] || keys['ArrowLeft']) desiredSpherical.theta -= keySpeed;
        if (keys['KeyD'] || keys['ArrowRight']) desiredSpherical.theta += keySpeed;
        if (keys['KeyW'] || keys['ArrowUp']) desiredSpherical.radius = clamp(desiredSpherical.radius - 38 * clampedDt, 10, 235);
        if (keys['KeyS'] || keys['ArrowDown']) desiredSpherical.radius = clamp(desiredSpherical.radius + 38 * clampedDt, 10, 235);

        const offset = new THREE.Vector3().setFromSpherical(spherical);
        camera.position.copy(target).add(offset);
        camera.lookAt(target);
      } else {
        // Walk-through or Free-fly mode
        camera.rotation.order = 'YXZ';
        camera.rotation.y = yaw;
        camera.rotation.x = pitch;
        camera.rotation.z = 0;

        const forward = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation);
        const right = new THREE.Vector3(1, 0, 0).applyEuler(camera.rotation);

        if (mode === 'walk') {
          forward.y = 0;
          forward.normalize();
          right.y = 0;
          right.normalize();
        }

        const speed = (mode === 'walk' ? 22 : 34) * clampedDt;
        const move = new THREE.Vector3();
        if (keys['KeyW'] || keys['ArrowUp']) move.add(forward);
        if (keys['KeyS'] || keys['ArrowDown']) move.sub(forward);
        if (keys['KeyD'] || keys['ArrowRight']) move.add(right);
        if (keys['KeyA'] || keys['ArrowLeft']) move.sub(right);

        if (mode === 'free') {
          if (keys['KeyE'] || keys['Space']) move.y += 1;
          if (keys['KeyQ'] || keys['ShiftLeft'] || keys['ShiftRight']) move.y -= 1;
        }

        if (move.lengthSq() > 0.0001) {
          move.normalize().multiplyScalar(speed);
          camera.position.add(move);
        }

        // Keep within reasonable world bounds
        camera.position.x = clamp(camera.position.x, -95, 95);
        camera.position.z = clamp(camera.position.z, -105, 110);

        if (mode === 'walk') {
          const gx = clamp(camera.position.x, -70, 70);
          const gz = clamp(camera.position.z, -84, 84);
          const groundY = GS.Terrain.getTerrainHeight(gx, gz, getErosionT());
          camera.position.y += (groundY + 2.65 - camera.position.y) * (1 - Math.exp(-10 * clampedDt));
        } else {
          camera.position.y = clamp(camera.position.y, -10, 120);
        }
      }
    }

    // Apply initial camera pose
    const initOffset = new THREE.Vector3().setFromSpherical(spherical);
    camera.position.copy(target).add(initOffset);
    camera.lookAt(target);
    updateHint();

    return {
      setMode,
      getMode: () => mode,
      flyTo,
      zoomBy,
      update
    };
  }

  GS.Camera = { createCameraController };
})(window.GlacierSim);
