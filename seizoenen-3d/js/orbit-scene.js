/* ==========================================================================
   Zon, Aarde & Seizoenen 3D — Linker 3D-Venster: Aardbaan & Hemelbol
   - Baanweergave: Zon centraal, 23,5° gekantelde aarde op aardbaan,
     loodrechte zonnestraal & aanklikbare/versleepbare datum.
   - Hemelbol: Aarde centraal met verticale as, hemelequator, 23,5° gekantelde
     ecliptica en versleepbare zon langs de ecliptica.
   ========================================================================== */

window.SEIZOENEN_ORBIT_SCENE = (function () {
  'use strict';

  const DATA = window.SEIZOENEN_DATA;
  const TEX = window.SEIZOENEN_TEXTURES;

  function createLatitudeRing(radius, latDeg, colorHex, opacity, segments) {
    const segs = segments || 96;
    const latRad = latDeg * DATA.DEG2RAD;
    const y = radius * Math.sin(latRad);
    const r = radius * Math.cos(latRad);
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: opacity < 1,
      opacity: opacity
    });
    return new THREE.Line(geo, mat);
  }

  function createTubeLatitudeRing(radius, latDeg, tubeR, colorHex, opacity) {
    const latRad = latDeg * DATA.DEG2RAD;
    const y = radius * Math.sin(latRad);
    const r = Math.max(0.01, radius * Math.cos(latRad));
    const geo = new THREE.TorusGeometry(r, tubeR, 8, 72);
    geo.rotateX(Math.PI / 2);
    geo.translate(0, y, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: opacity < 1,
      opacity: opacity
    });
    return new THREE.Mesh(geo, mat);
  }

  function createOrbitScene(opts) {
    const canvas = opts.canvas;
    const frameEl = opts.frameEl;
    const labelsLayer = opts.labelsLayer;
    const earthTextures = opts.earthTextures;
    const onDayChange = opts.onDayChange || function () {};

    const ORBIT_R = 5.45;
    const EARTH_ORBIT_R = 0.74;
    const SUN_ORBIT_R = 1.18;

    const CEL_R = 4.65;
    const EARTH_CEL_R = 1.24;
    const SUN_CEL_R = 0.48;

    const renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1722); // GeoAtlas diep oceaandonker

    const camera = new THREE.PerspectiveCamera(40, 1.3, 0.1, 160);

    // Sterrenveld
    scene.add(TEX.createStarfield(950, 26, 56, 0.13));

    const sunCoronaTex = TEX.createSunCoronaTexture();

    // =======================================================================
    // 1. BAANWEERGAVE (ORBIT GROUP)
    // =======================================================================
    const orbitGroup = new THREE.Group();
    scene.add(orbitGroup);

    // Centrale zon + zachte corona
    const orbitSunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(SUN_ORBIT_R, 44, 32),
      new THREE.MeshBasicMaterial({ color: 0xf4e8ad })
    );
    orbitGroup.add(orbitSunMesh);

    const orbitCorona = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sunCoronaTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    orbitCorona.scale.set(6.8, 6.8, 1);
    orbitGroup.add(orbitCorona);

    // Aardbaan-ring (in XZ-vlak)
    const orbitPts = [];
    for (let i = 0; i <= 160; i++) {
      const a = (i / 160) * Math.PI * 2;
      orbitPts.push(new THREE.Vector3(Math.sin(a) * ORBIT_R, 0, Math.cos(a) * ORBIT_R));
    }
    const orbitLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(orbitPts),
      new THREE.LineBasicMaterial({ color: 0x7ba4c4, transparent: true, opacity: 0.56 })
    );
    orbitGroup.add(orbitLine);

    // 4 richtingspijlen op de baan (tegen de klok in: 21 mrt -> 21 jun -> 23 sep -> 21 dec)
    const dirConeGeo = new THREE.ConeGeometry(0.14, 0.34, 12);
    dirConeGeo.rotateX(Math.PI / 2);
    const dirConeMat = new THREE.MeshBasicMaterial({ color: 0x9bbbd4, transparent: true, opacity: 0.78 });
    [45, 135, 225, 315].forEach(function (deg) {
      const l = deg * DATA.DEG2RAD;
      const pos = new THREE.Vector3(Math.sin(l) * ORBIT_R, 0, Math.cos(l) * ORBIT_R);
      const tangent = new THREE.Vector3(Math.cos(l), 0, -Math.sin(l)).normalize();
      const cone = new THREE.Mesh(dirConeGeo, dirConeMat);
      cone.position.copy(pos);
      cone.lookAt(pos.clone().add(tangent));
      orbitGroup.add(cone);
    });

    // 4 ankerpunten (21 mrt, 21 jun, 23 sept, 21 dec)
    const orbitAnchors = [];
    DATA.KEY_DATES.forEach(function (kd) {
      const l = kd.lambdaDeg * DATA.DEG2RAD;
      const pos = new THREE.Vector3(Math.sin(l) * ORBIT_R, 0, Math.cos(l) * ORBIT_R);
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 18, 14),
        new THREE.MeshBasicMaterial({ color: 0xefd06b })
      );
      dot.position.copy(pos);
      orbitGroup.add(dot);
      orbitAnchors.push({ kd: kd, pos: pos, dot: dot });
    });

    // Gekantelde Aarde op de baan
    const orbitEarthPivot = new THREE.Group();
    orbitGroup.add(orbitEarthPivot);

    // Vaste scheefstand 23,44° richting -X (Noordpool wijst altijd linksboven in beeld)
    const orbitEarthTilt = new THREE.Group();
    orbitEarthTilt.rotation.z = DATA.OBLIQUITY_RAD;
    orbitEarthPivot.add(orbitEarthTilt);

    const orbitEarthMat = TEX.createEarthDayNightMaterial(earthTextures, {
      cloudOpacity: 0.24,
      nightFloor: 0.15,
      twilightStrength: 0.54
    });
    const orbitEarthSpin = new THREE.Mesh(new THREE.SphereGeometry(EARTH_ORBIT_R, 48, 36), orbitEarthMat);
    orbitEarthTilt.add(orbitEarthSpin);

    const orbitAtmoMat = TEX.createAtmosphereRimMaterial(0.65);
    const orbitAtmoMesh = new THREE.Mesh(new THREE.SphereGeometry(EARTH_ORBIT_R * 1.055, 36, 26), orbitAtmoMat);
    orbitEarthTilt.add(orbitAtmoMesh);

    // Aardas (stang + Noordpool-puntje)
    const axisGeo = new THREE.CylinderGeometry(0.017, 0.017, EARTH_ORBIT_R * 3.15, 10);
    const axisMesh = new THREE.Mesh(axisGeo, new THREE.MeshBasicMaterial({ color: 0xe6e4dc }));
    orbitEarthTilt.add(axisMesh);

    const npTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
    );
    npTip.position.set(0, EARTH_ORBIT_R * 1.58, 0);
    orbitEarthTilt.add(npTip);

    // Evenaar + keerkringen op de baanaarde
    orbitEarthTilt.add(createLatitudeRing(EARTH_ORBIT_R * 1.015, 0, 0x5ec6e8, 0.85, 72));
    orbitEarthTilt.add(createLatitudeRing(EARTH_ORBIT_R * 1.015, 23.44, 0xe8c768, 0.42, 64));
    orbitEarthTilt.add(createLatitudeRing(EARTH_ORBIT_R * 1.015, -23.44, 0xe8c768, 0.42, 64));

    // Dynamische rode breedtecirkel van de waarnemer
    let orbitObserverRing = createTubeLatitudeRing(EARTH_ORBIT_R * 1.022, 52, 0.022, 0xdf5645, 0.96);
    orbitEarthTilt.add(orbitObserverRing);

    // Loodrechte zonnestraal (gele 3D-pijl van zon naar subsolaire stip op aarde)
    const orbitSubsolarGroup = new THREE.Group();
    orbitGroup.add(orbitSubsolarGroup);

    const subRayShaftGeo = new THREE.CylinderGeometry(0.042, 0.042, 1, 12);
    subRayShaftGeo.translate(0, 0.5, 0);
    subRayShaftGeo.rotateX(Math.PI / 2);
    const subRayMat = new THREE.MeshBasicMaterial({ color: 0xf4cf56 });
    const orbitSubShaft = new THREE.Mesh(subRayShaftGeo, subRayMat);
    orbitSubsolarGroup.add(orbitSubShaft);

    const subRayConeGeo = new THREE.ConeGeometry(0.145, 0.42, 14);
    subRayConeGeo.rotateX(Math.PI / 2);
    const orbitSubCone = new THREE.Mesh(subRayConeGeo, subRayMat);
    orbitSubsolarGroup.add(orbitSubCone);

    const orbitSubDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.078, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe67a })
    );
    orbitSubsolarGroup.add(orbitSubDot);

    // =======================================================================
    // 2. HEMELBOL (CELESTIAL SPHERE GROUP)
    // =======================================================================
    const celestialGroup = new THREE.Group();
    celestialGroup.visible = false;
    scene.add(celestialGroup);

    // Centrale aarde (verticale poolas)
    const celEarthMat = TEX.createEarthDayNightMaterial(earthTextures, {
      cloudOpacity: 0.24,
      nightFloor: 0.16,
      twilightStrength: 0.54
    });
    const celEarthSpin = new THREE.Mesh(new THREE.SphereGeometry(EARTH_CEL_R, 56, 40), celEarthMat);
    celestialGroup.add(celEarthSpin);

    const celAtmoMat = TEX.createAtmosphereRimMaterial(0.70);
    celestialGroup.add(new THREE.Mesh(new THREE.SphereGeometry(EARTH_CEL_R * 1.045, 40, 28), celAtmoMat));

    // Evenaar & keerkringen op centrale aarde
    celestialGroup.add(createLatitudeRing(EARTH_CEL_R * 1.012, 0, 0x5ec6e8, 0.85, 84));
    celestialGroup.add(createLatitudeRing(EARTH_CEL_R * 1.012, 23.44, 0xe8c768, 0.42, 72));
    celestialGroup.add(createLatitudeRing(EARTH_CEL_R * 1.012, -23.44, 0xe8c768, 0.42, 72));

    let celObserverRing = createTubeLatitudeRing(EARTH_CEL_R * 1.018, 52, 0.026, 0xdf5645, 0.96);
    celestialGroup.add(celObserverRing);

    // Hemelbol wireframe (meridianen & breedtecirkels)
    const celWireMat = new THREE.LineBasicMaterial({ color: 0x8db8d8, transparent: true, opacity: 0.14 });
    [-60, -30, 30, 60].forEach(function (lat) {
      celestialGroup.add(createLatitudeRing(CEL_R, lat, 0x8db8d8, 0.14, 96));
    });
    for (let m = 0; m < 12; m++) {
      const phiM = (m / 12) * Math.PI;
      const pts = [];
      for (let s = 0; s <= 72; s++) {
        const theta = (s / 72) * Math.PI * 2;
        pts.push(new THREE.Vector3(
          CEL_R * Math.sin(theta) * Math.cos(phiM),
          CEL_R * Math.cos(theta),
          CEL_R * Math.sin(theta) * Math.sin(phiM)
        ));
      }
      celestialGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), celWireMat));
    }

    // Verlengde hemelas (Noordpool - Zuidpool)
    const celAxisMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, CEL_R * 2.16, 10),
      new THREE.MeshBasicMaterial({ color: 0xd8dce0, transparent: true, opacity: 0.72 })
    );
    celestialGroup.add(celAxisMesh);

    const celNorthPoleDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0x93d2e8 })
    );
    celNorthPoleDot.position.set(0, CEL_R, 0);
    celestialGroup.add(celNorthPoleDot);

    const celSouthPoleDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0x93d2e8 })
    );
    celSouthPoleDot.position.set(0, -CEL_R, 0);
    celestialGroup.add(celSouthPoleDot);

    // Hemelequator (horizontale cyaan ring)
    celestialGroup.add(createLatitudeRing(CEL_R, 0, 0x5cc3e6, 0.74, 144));

    // Ecliptica (23,44° gekantelde gouden ring)
    function eclipticPos(lambdaRad, r) {
      const sinL = Math.sin(lambdaRad);
      const cosL = Math.cos(lambdaRad);
      return new THREE.Vector3(
        r * Math.cos(DATA.OBLIQUITY_RAD) * sinL,
        r * Math.sin(DATA.OBLIQUITY_RAD) * sinL,
        r * cosL
      );
    }

    const eclipticPts = [];
    for (let i = 0; i <= 160; i++) {
      eclipticPts.push(eclipticPos((i / 160) * Math.PI * 2, CEL_R));
    }
    celestialGroup.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(eclipticPts),
        new THREE.LineBasicMaterial({ color: 0xebb847, transparent: true, opacity: 0.85 })
      )
    );

    // 4 ankerpunten op de ecliptica
    const celAnchors = [];
    DATA.KEY_DATES.forEach(function (kd) {
      const pos = eclipticPos(kd.lambdaDeg * DATA.DEG2RAD, CEL_R);
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.115, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0xf0cf66 })
      );
      dot.position.copy(pos);
      celestialGroup.add(dot);
      celAnchors.push({ kd: kd, pos: pos, dot: dot });
    });

    // Zon op de ecliptica + corona
    const celSunGroup = new THREE.Group();
    celestialGroup.add(celSunGroup);

    const celSunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(SUN_CEL_R, 32, 24),
      new THREE.MeshBasicMaterial({ color: 0xf6eab2 })
    );
    celSunGroup.add(celSunMesh);

    const celSunCorona = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sunCoronaTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    celSunCorona.scale.set(2.8, 2.8, 1);
    celSunGroup.add(celSunCorona);

    // Loodrechte zonnestraal in Hemelbol (van zon naar subsolair punt op centrale aarde)
    const celSubsolarGroup = new THREE.Group();
    celestialGroup.add(celSubsolarGroup);

    const celSubShaft = new THREE.Mesh(subRayShaftGeo, subRayMat);
    const celSubCone = new THREE.Mesh(subRayConeGeo, subRayMat);
    const celSubDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe67a })
    );
    celSubsolarGroup.add(celSubShaft, celSubCone, celSubDot);

    // =======================================================================
    // 3. GEPROJECTEERDE 2D LABELS (DOM)
    // =======================================================================
    const labelSpecs = {
      orbit: [],
      celestial: []
    };

    function createLabelEl(text, cls, clickableDay) {
      const el = document.createElement(clickableDay != null ? 'button' : 'div');
      el.className = 'orbit-label ' + (cls || '') + (clickableDay != null ? ' is-clickable' : '');
      if (clickableDay != null) {
        el.type = 'button';
        el.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        el.addEventListener('click', function (e) {
          e.stopPropagation();
          onDayChange(clickableDay, true);
        });
      }
      el.textContent = text;
      labelsLayer.appendChild(el);
      return el;
    }

    // Baanweergave labels
    orbitAnchors.forEach(function (a) {
      const outDir = a.pos.clone().normalize();
      const offsetDist = Math.abs(outDir.x) > 0.5 ? 1.15 : 0.78;
      const offsetPos = a.pos.clone().addScaledVector(outDir, offsetDist);
      labelSpecs.orbit.push({
        el: createLabelEl(a.kd.short, '', a.kd.day),
        day: a.kd.day,
        worldPos: offsetPos
      });
    });
    labelSpecs.orbit.push({
      el: createLabelEl('aardbaan', 'is-accent-cyan', null),
      worldPos: new THREE.Vector3(Math.sin(140 * DATA.DEG2RAD) * (ORBIT_R + 0.55), 0.15, Math.cos(140 * DATA.DEG2RAD) * (ORBIT_R + 0.55))
    });

    // Hemelbol labels
    celAnchors.forEach(function (a) {
      const outDir = a.pos.clone().normalize();
      const offsetPos = a.pos.clone().addScaledVector(outDir, 0.58);
      labelSpecs.celestial.push({
        el: createLabelEl(a.kd.short, '', a.kd.day),
        day: a.kd.day,
        worldPos: offsetPos
      });
    });
    labelSpecs.celestial.push({
      el: createLabelEl('hemelequator', 'is-accent-cyan', null),
      worldPos: new THREE.Vector3(-CEL_R - 0.3, 0, 0.5)
    });
    labelSpecs.celestial.push({
      el: createLabelEl('ecliptica (23,5°)', 'is-accent-gold', null),
      worldPos: eclipticPos(126 * DATA.DEG2RAD, CEL_R + 0.58)
    });
    labelSpecs.celestial.push({
      el: createLabelEl('Noordpool', '', null),
      worldPos: new THREE.Vector3(0, CEL_R + 0.42, 0)
    });
    labelSpecs.celestial.push({
      el: createLabelEl('Zuidpool', '', null),
      worldPos: new THREE.Vector3(0, -CEL_R - 0.42, 0)
    });

    // =======================================================================
    // 4. CAMERA & INTERACTIEVE BESTURING (Orbit Camera + Versleep Aarde/Zon)
    // =======================================================================
    const DEFAULT_CAMS = {
      orbit: { radius: 15.6, theta: 0.0, phi: 1.07, minR: 7.5, maxR: 24.0 },
      celestial: { radius: 13.4, theta: 0.34, phi: 1.24, minR: 7.5, maxR: 22.0 }
    };

    const camState = {
      radius: DEFAULT_CAMS.orbit.radius,
      theta: DEFAULT_CAMS.orbit.theta,
      phi: DEFAULT_CAMS.orbit.phi,
      goalRadius: DEFAULT_CAMS.orbit.radius,
      goalTheta: DEFAULT_CAMS.orbit.theta,
      goalPhi: DEFAULT_CAMS.orbit.phi
    };

    let currentMode = 'orbit';
    let currentDay = 172;
    let currentLat = 52;
    let showSubsolar = true;
    let showLabels = true;
    let earthSpinAngle = 0.8;

    function resetCamera(immediate) {
      const cfg = DEFAULT_CAMS[currentMode];
      camState.goalRadius = cfg.radius;
      camState.goalTheta = cfg.theta;
      camState.goalPhi = cfg.phi;
      if (immediate) {
        camState.radius = cfg.radius;
        camState.theta = cfg.theta;
        camState.phi = cfg.phi;
      }
    }

    function updateCamera(dt) {
      const k = Math.min(1, dt * 7.5);
      camState.radius += (camState.goalRadius - camState.radius) * k;
      let dTheta = camState.goalTheta - camState.theta;
      while (dTheta > Math.PI) dTheta -= Math.PI * 2;
      while (dTheta < -Math.PI) dTheta += Math.PI * 2;
      camState.theta += dTheta * k;
      camState.phi += (camState.goalPhi - camState.phi) * k;

      const sinPhi = Math.sin(camState.phi);
      camera.position.set(
        camState.radius * sinPhi * Math.sin(camState.theta),
        camState.radius * Math.cos(camState.phi),
        camState.radius * sinPhi * Math.cos(camState.theta)
      );
      camera.lookAt(0, 0, 0);
    }

    // Raycaster voor slepen langs de aardbaan of ecliptica
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();
    const orbitPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const eclipticNormal = new THREE.Vector3(
      -Math.sin(DATA.OBLIQUITY_RAD),
      Math.cos(DATA.OBLIQUITY_RAD),
      0
    ).normalize();
    const eclipticPlane = new THREE.Plane(eclipticNormal, 0);
    const eclipticAxisX = new THREE.Vector3(
      Math.cos(DATA.OBLIQUITY_RAD),
      Math.sin(DATA.OBLIQUITY_RAD),
      0
    ).normalize();
    const eclipticAxisZ = new THREE.Vector3(0, 0, 1);

    function getHandleWorldPos() {
      return currentMode === 'orbit' ? orbitEarthPivot.position : celSunGroup.position;
    }

    function isNearHandle(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      const p = getHandleWorldPos().clone().project(camera);
      if (p.z > 1) return false;
      const sx = rect.left + (p.x * 0.5 + 0.5) * rect.width;
      const sy = rect.top + (-p.y * 0.5 + 0.5) * rect.height;
      return Math.hypot(clientX - sx, clientY - sy) <= 44;
    }

    function dragHandleToClient(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);
      const hit = new THREE.Vector3();
      const plane = currentMode === 'orbit' ? orbitPlane : eclipticPlane;
      if (!raycaster.ray.intersectPlane(plane, hit)) return;

      let lambda;
      if (currentMode === 'orbit') {
        lambda = Math.atan2(hit.x, hit.z);
      } else {
        const localX = hit.dot(eclipticAxisX);
        const localZ = hit.dot(eclipticAxisZ);
        lambda = Math.atan2(localX, localZ);
      }
      if (lambda < 0) lambda += Math.PI * 2;
      const newDay = DATA.lambdaToDayOfYear(lambda);
      onDayChange(newDay, false);
    }

    let dragAction = null; // 'handle' | 'camera' | null
    let lastX = 0;
    let lastY = 0;

    canvas.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      lastX = e.clientX;
      lastY = e.clientY;
      if (isNearHandle(e.clientX, e.clientY)) {
        dragAction = 'handle';
        dragHandleToClient(e.clientX, e.clientY);
      } else {
        dragAction = 'camera';
      }
      frameEl.classList.add('is-dragging');
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    canvas.addEventListener('pointermove', function (e) {
      if (!dragAction) {
        frameEl.classList.toggle('is-hovering-handle', isNearHandle(e.clientX, e.clientY));
        return;
      }
      if (dragAction === 'handle') {
        dragHandleToClient(e.clientX, e.clientY);
      } else if (dragAction === 'camera') {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        camState.goalTheta -= dx * 0.007;
        camState.goalPhi = DATA.clamp(camState.goalPhi - dy * 0.0065, 0.18, Math.PI - 0.22);
      }
    });

    function endDrag(e) {
      if (!dragAction) return;
      dragAction = null;
      frameEl.classList.remove('is-dragging');
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    }

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      const cfg = DEFAULT_CAMS[currentMode];
      const factor = e.deltaY > 0 ? 1.08 : 0.92;
      camState.goalRadius = DATA.clamp(camState.goalRadius * factor, cfg.minR, cfg.maxR);
    }, { passive: false });

    // =======================================================================
    // 5. SYNCHRONISATIE & RENDERLUS
    // =======================================================================
    function rebuildObserverRings() {
      orbitEarthTilt.remove(orbitObserverRing);
      orbitObserverRing.geometry.dispose();
      orbitObserverRing = createTubeLatitudeRing(EARTH_ORBIT_R * 1.024, currentLat, 0.022, 0xdf5645, 0.96);
      orbitEarthTilt.add(orbitObserverRing);

      celestialGroup.remove(celObserverRing);
      celObserverRing.geometry.dispose();
      celObserverRing = createTubeLatitudeRing(EARTH_CEL_R * 1.020, currentLat, 0.026, 0xdf5645, 0.96);
      celestialGroup.add(celObserverRing);
    }

    function positionArrow(shaft, cone, dot, fromPos, toSurfacePos) {
      const dir = new THREE.Vector3().subVectors(toSurfacePos, fromPos);
      const totalLen = dir.length();
      if (totalLen < 0.2) return;
      dir.normalize();
      const headLen = 0.42;
      const shaftLen = Math.max(0.05, totalLen - headLen - 0.14);

      shaft.position.copy(fromPos);
      shaft.scale.set(1, 1, shaftLen);
      shaft.lookAt(toSurfacePos);

      cone.position.copy(fromPos).addScaledVector(dir, shaftLen + headLen * 0.5);
      cone.lookAt(toSurfacePos);

      dot.position.copy(toSurfacePos);
    }

    function syncAstronomy() {
      const astro = DATA.getSolarAstronomy(currentDay);
      const lambda = astro.lambdaRad;

      // 1) Baanweergave posities
      const ex = Math.sin(lambda) * ORBIT_R;
      const ez = Math.cos(lambda) * ORBIT_R;
      orbitEarthPivot.position.set(ex, 0, ez);

      const sunDirOrbit = new THREE.Vector3(-ex, 0, -ez).normalize();
      orbitEarthMat.uniforms.uSunDir.value.copy(sunDirOrbit);
      orbitAtmoMat.uniforms.uSunDir.value.copy(sunDirOrbit);

      const rayStartOrbit = sunDirOrbit.clone().multiplyScalar(-(SUN_ORBIT_R + 0.35));
      const subPointOrbit = orbitEarthPivot.position.clone().addScaledVector(sunDirOrbit, EARTH_ORBIT_R * 1.02);
      positionArrow(orbitSubShaft, orbitSubCone, orbitSubDot, rayStartOrbit, subPointOrbit);
      orbitSubsolarGroup.visible = showSubsolar;

      // 2) Hemelbol posities
      const sunPosCel = eclipticPos(lambda, CEL_R);
      celSunGroup.position.copy(sunPosCel);
      const sunDirCel = sunPosCel.clone().normalize();
      celEarthMat.uniforms.uSunDir.value.copy(sunDirCel);
      celAtmoMat.uniforms.uSunDir.value.copy(sunDirCel);

      const rayStartCel = sunPosCel.clone().addScaledVector(sunDirCel, -(SUN_CEL_R + 0.12));
      const subPointCel = sunDirCel.clone().multiplyScalar(EARTH_CEL_R * 1.02);
      positionArrow(celSubShaft, celSubCone, celSubDot, rayStartCel, subPointCel);
      celSubsolarGroup.visible = showSubsolar;
    }

    function updateProjectedLabels() {
      const w = frameEl.clientWidth;
      const h = frameEl.clientHeight;
      if (w <= 0 || h <= 0) return;

      const proj = new THREE.Vector3();
      const modes = ['orbit', 'celestial'];

      for (let m = 0; m < modes.length; m++) {
        const modeName = modes[m];
        const specs = labelSpecs[modeName];
        const active = modeName === currentMode && showLabels;

        for (let i = 0; i < specs.length; i++) {
          const sp = specs[i];
          if (!active) {
            sp.el.classList.add('is-hidden');
            continue;
          }
          proj.copy(sp.worldPos).project(camera);
          if (proj.z > 1) {
            sp.el.classList.add('is-hidden');
            continue;
          }
          const sx = (proj.x * 0.5 + 0.5) * w;
          const sy = (-proj.y * 0.5 + 0.5) * h;
          const clampedX = DATA.clamp(sx, 36, w - 36);
          const clampedY = DATA.clamp(sy, 26, h - 24);
          sp.el.classList.remove('is-hidden');
          sp.el.style.left = clampedX.toFixed(1) + 'px';
          sp.el.style.top = clampedY.toFixed(1) + 'px';

          if (sp.day != null) {
            const dist = Math.min(
              Math.abs(currentDay - sp.day),
              365 - Math.abs(currentDay - sp.day)
            );
            sp.el.classList.toggle('is-active-date', dist < 4);
          }
        }
      }
    }

    function resize() {
      const w = frameEl.clientWidth;
      const h = frameEl.clientHeight;
      if (w <= 0 || h <= 0) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    function setState(patch) {
      let modeChanged = false;
      let latChanged = false;

      if (patch.mode && patch.mode !== currentMode) {
        currentMode = patch.mode;
        orbitGroup.visible = currentMode === 'orbit';
        celestialGroup.visible = currentMode === 'celestial';
        modeChanged = true;
      }
      if (patch.day != null) {
        currentDay = DATA.wrapDay(patch.day);
      }
      if (patch.lat != null && Math.abs(patch.lat - currentLat) > 0.001) {
        currentLat = DATA.clamp(patch.lat, -90, 90);
        latChanged = true;
      }
      if (patch.showSubsolar != null) {
        showSubsolar = Boolean(patch.showSubsolar);
      }
      if (patch.showLabels != null) {
        showLabels = Boolean(patch.showLabels);
      }

      if (latChanged) rebuildObserverRings();
      if (modeChanged) resetCamera(false);
      syncAstronomy();
    }

    function render(dt, isPlaying) {
      earthSpinAngle += dt * (isPlaying ? 1.85 : 0.22);
      orbitEarthSpin.rotation.y = earthSpinAngle;
      celEarthSpin.rotation.y = earthSpinAngle * 0.7;

      updateCamera(dt);
      renderer.render(scene, camera);
      updateProjectedLabels();
    }

    // Initialisatie
    resetCamera(true);
    syncAstronomy();
    resize();

    return {
      setState: setState,
      resetCamera: function () { resetCamera(false); },
      resize: resize,
      render: render,
      getThreeContext: function () {
        return { scene: scene, camera: camera, renderer: renderer, canvas: canvas };
      }
    };
  }

  return { createOrbitScene: createOrbitScene };
})();
