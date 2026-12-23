/* ==========================================================================
   GeoAtlas 3D — Gedeelde 3D-Tekentool (Surface Raycast + 3D Tube Strokes)
   Tekent echte 3D-lijnen en 3D-pijlen op het landschap of in de ruimte,
   zodat annotaties op hun exacte 3D-positie blijven staan bij draaien/vliegen.
   Ondersteunt zowel Three.js r147 (UMD) als r164+ (ES modules).
   ========================================================================== */

window.GeoDraw3D = (function () {
  'use strict';

  const COLORS = [
    { id: 'red',   hex: '#D91E18', label: 'Rood (erosie / warm)' },
    { id: 'blue',  hex: '#1C6EA4', label: 'Blauw (water / ijs)' },
    { id: 'gold',  hex: '#E0A122', label: 'Okergeel (sediment / accent)' },
    { id: 'white', hex: '#FAF9F5', label: 'Wit (contrast op rots)' },
    { id: 'ink',   hex: '#122634', label: 'Donkerblauw (contrast op sneeuw)' }
  ];

  const SIZES = [
    { id: 'sm', label: 'Dun',     mult: 0.62, dot: 5 },
    { id: 'md', label: 'Normaal', mult: 1.0,  dot: 8 },
    { id: 'lg', label: 'Dik',     mult: 1.6,  dot: 12 }
  ];

  function createDraw3D(options) {
    const T = options.THREE || window.THREE;
    if (!T) {
      console.warn('GeoDraw3D: THREE niet gevonden.');
      return null;
    }

    const scene = options.scene;
    const camera = options.camera;
    const canvas = options.canvas;
    const renderer = options.renderer || null;
    const toggleBtn = options.toggleBtn || null;
    const activeClass = options.activeClass || 'active';
    const uiContainer = options.uiContainer || document.body;
    const isEmbeddedUI = uiContainer !== document.body;
    const excludeObjects = new Set(options.excludeObjects || []);
    const fixedBaseRadius = typeof options.baseRadius === 'number' ? options.baseRadius : null;
    const getBaseRadiusFn = typeof options.getBaseRadius === 'function' ? options.getBaseRadius : null;
    const fallbackDistance = options.fallbackDistance || 90;
    const onActiveChange = options.onActiveChange || null;
    const isEnabledFn = typeof options.isEnabled === 'function' ? options.isEnabled : () => true;

    const drawGroup = new T.Group();
    drawGroup.name = 'GeoDraw3D_Root';
    drawGroup.userData.isGeoDraw = true;
    scene.add(drawGroup);
    excludeObjects.add(drawGroup);

    const state = {
      active: false,
      tool: 'pen', // 'pen' | 'arrow' | 'eraser'
      colorHex: COLORS[0].hex,
      sizeMult: SIZES[1].mult,
      visible: true,
      scope: 'default',
      strokes: [] // array of { group, meshes, colorHex, tool, scope }
    };

    const raycaster = new T.Raycaster();
    const ndc = new T.Vector2();
    const tempPlane = new T.Plane();
    const tempCamDir = new T.Vector3();
    const tempPoint = new T.Vector3();
    const tempNormalMat = new T.Matrix3();

    let isDrawing = false;
    let activePointerId = null;
    let currentPoints = [];
    let currentNormals = [];
    let currentStrokeBaseRadius = fixedBaseRadius || 0.5;
    let previewGroup = null;
    let lastHitDepth = fallbackDistance;
    let cachedRaycastTargets = [];

    function resolveBaseRadius(hitDist) {
      const dist = Number.isFinite(hitDist) && hitDist > 0 ? hitDist : fallbackDistance;
      if (getBaseRadiusFn) return Math.max(0.003, getBaseRadiusFn(dist));
      if (fixedBaseRadius !== null) return fixedBaseRadius;
      return Math.max(0.004, dist * 0.0052);
    }

    // =========================================================================
    // 1. UI opbouwen (Museum-stijl zwevende tekenbalk)
    // =========================================================================
    const barEl = document.createElement('div');
    barEl.className = 'geo-draw-bar is-hidden' + (isEmbeddedUI ? ' is-embedded' : '');
    barEl.setAttribute('role', 'toolbar');
    barEl.setAttribute('aria-label', '3D-tekengereedschap');
    barEl.innerHTML = `
      <div class="geo-draw-group" role="group" aria-label="Gereedschap">
        <button type="button" class="geo-draw-tool-btn is-active" data-draw-tool="pen" title="Vrije 3D-pen op het model">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>
          <span>Pen</span>
        </button>
        <button type="button" class="geo-draw-tool-btn" data-draw-tool="arrow" title="3D-pijl tekenen (bijv. stromingsrichting)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="19" x2="19" y2="5"/><polyline points="10 5 19 5 19 14"/></svg>
          <span>Pijl</span>
        </button>
        <button type="button" class="geo-draw-tool-btn" data-draw-tool="eraser" title="Klik op een getekende lijn om die weg te halen">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>
          <span>Gum</span>
        </button>
      </div>

      <div class="geo-draw-sep" aria-hidden="true"></div>

      <div class="geo-draw-group" role="group" aria-label="Kleur">
        ${COLORS.map((c, idx) => `
          <button type="button" class="geo-draw-swatch ${idx === 0 ? 'is-active' : ''}"
                  data-draw-color="${c.hex}"
                  style="background:${c.hex};"
                  title="${c.label}"
                  aria-label="${c.label}"></button>
        `).join('')}
      </div>

      <div class="geo-draw-sep" aria-hidden="true"></div>

      <div class="geo-draw-group" role="group" aria-label="Lijndikte">
        ${SIZES.map((s, idx) => `
          <button type="button" class="geo-draw-size-btn ${idx === 1 ? 'is-active' : ''}"
                  data-draw-size="${s.mult}"
                  title="Lijndikte: ${s.label}"
                  aria-label="Lijndikte ${s.label}">
            <span class="geo-draw-size-dot" style="width:${s.dot}px;height:${s.dot}px;"></span>
          </button>
        `).join('')}
      </div>

      <div class="geo-draw-sep" aria-hidden="true"></div>

      <div class="geo-draw-group">
        <button type="button" class="geo-draw-tool-btn" data-draw-action="undo" title="Laatste tekening ongedaan maken (Ctrl+Z)" disabled>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>
        </button>
        <button type="button" class="geo-draw-tool-btn" data-draw-action="vis" title="Tekeningen tijdelijk verbergen/tonen">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
        <button type="button" class="geo-draw-tool-btn is-danger" data-draw-action="clear" title="Alle tekeningen wissen" disabled>
          <span>Wis</span>
        </button>
        <span class="geo-draw-count" data-draw-count title="Aantal 3D-tekeningen">0</span>
      </div>

      <div class="geo-draw-sep" aria-hidden="true"></div>

      <button type="button" class="geo-draw-tool-btn is-done" data-draw-action="done" title="Terug naar 3D bewegen (Esc of T)">
        <span>Bewegen</span>
      </button>
    `;

    const bannerEl = document.createElement('div');
    bannerEl.className = 'geo-draw-banner is-hidden' + (isEmbeddedUI ? ' is-embedded' : '');
    bannerEl.textContent = '3D-tekenmodus · Sleep op het landschap · Scroll om te zoomen · Klik Bewegen om te draaien';

    uiContainer.appendChild(barEl);
    uiContainer.appendChild(bannerEl);

    const btnUndo = barEl.querySelector('[data-draw-action="undo"]');
    const btnVis = barEl.querySelector('[data-draw-action="vis"]');
    const btnClear = barEl.querySelector('[data-draw-action="clear"]');
    const btnDone = barEl.querySelector('[data-draw-action="done"]');
    const countEl = barEl.querySelector('[data-draw-count]');

    function getScopedStrokes() {
      return state.strokes.filter((s) => s.scope === state.scope);
    }

    function updateBannerText() {
      if (state.tool === 'eraser') {
        bannerEl.textContent = 'Gum actief · Klik op een getekende 3D-lijn om deze te verwijderen';
      } else if (state.tool === 'arrow') {
        bannerEl.textContent = '3D-pijl · Sleep over het model in de gewenste richting · Rechtsklik/scroll beweegt camera';
      } else {
        bannerEl.textContent = '3D-pen · Teken direct op het model (blijft op zijn 3D-plek) · Klik Bewegen om te draaien';
      }
    }

    function updateCountersUI() {
      const n = getScopedStrokes().length;
      if (countEl) countEl.textContent = String(n);
      if (btnUndo) btnUndo.disabled = n === 0;
      if (btnClear) btnClear.disabled = n === 0;
      if (btnVis) btnVis.classList.toggle('is-active', !state.visible);
    }

    function syncScopeVisibility() {
      for (let i = 0; i < state.strokes.length; i++) {
        const s = state.strokes[i];
        s.group.visible = state.visible && s.scope === state.scope;
      }
      drawGroup.visible = state.visible;
      updateCountersUI();
    }

    // =========================================================================
    // 2. Raycast helpers (vind exact 3D-punt op zichtbaar oppervlak)
    // =========================================================================
    function isExcludedOrHidden(obj) {
      let cur = obj;
      while (cur) {
        if (excludeObjects.has(cur)) return true;
        if (cur.visible === false) return true;
        if (cur.userData && (cur.userData.isGeoDraw || cur.userData.isSky || cur.userData.ignoreRaycast)) return true;
        cur = cur.parent;
      }
      return false;
    }

    function refreshRaycastTargets() {
      const list = [];
      scene.traverse((obj) => {
        if (!obj.isMesh) return;
        if (isExcludedOrHidden(obj)) return;
        const mat = obj.material;
        if (mat && !Array.isArray(mat)) {
          // Sla sky domes (BackSide) en puur transparante sfeer-/gloedlagen over
          if (mat.side === T.BackSide) return;
          if (mat.transparent && mat.depthWrite === false && mat.opacity < 0.45) return;
        }
        if (obj.geometry && obj.geometry.type === 'SphereGeometry') {
          const p = obj.geometry.parameters;
          if (p && p.radius > 200) return;
        }
        list.push(obj);
      });
      cachedRaycastTargets = list;
    }

    function pointerToNDC(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    }

    function get3DPoint(clientX, clientY, allowAirPlane, strokeBaseR) {
      pointerToNDC(clientX, clientY);
      raycaster.setFromCamera(ndc, camera);

      const hits = raycaster.intersectObjects(cachedRaycastTargets, false);
      if (hits.length > 0) {
        const hit = hits[0];
        lastHitDepth = hit.distance;

        const normal = new T.Vector3();
        if (hit.face && hit.face.normal) {
          tempNormalMat.getNormalMatrix(hit.object.matrixWorld);
          normal.copy(hit.face.normal).applyMatrix3(tempNormalMat).normalize();
        } else {
          normal.copy(camera.position).sub(hit.point).normalize();
        }
        // Zorg dat de normaal altijd richting de camera wijst (voorkomt wegzakken)
        const toCam = tempPoint.copy(camera.position).sub(hit.point).normalize();
        if (normal.dot(toCam) < 0) normal.negate();

        const useBaseR = strokeBaseR || resolveBaseRadius(hit.distance);
        const lift = useBaseR * state.sizeMult * 1.18;
        const pos = hit.point.clone().addScaledVector(normal, lift);
        return { point: pos, normal, distance: hit.distance, onSurface: true };
      }

      if (!allowAirPlane) return null;

      // Fallback: teken op een 3D-vlak loodrecht op de camera op de laatste kijkdiepte
      camera.getWorldDirection(tempCamDir);
      const depth = lastHitDepth || fallbackDistance;
      const planeCenter = camera.position.clone().addScaledVector(tempCamDir, depth);
      tempPlane.setFromNormalAndCoplanarPoint(tempCamDir.clone().negate(), planeCenter);
      const airPos = new T.Vector3();
      if (raycaster.ray.intersectPlane(tempPlane, airPos)) {
        return {
          point: airPos,
          normal: tempCamDir.clone().negate(),
          distance: camera.position.distanceTo(airPos),
          onSurface: false
        };
      }
      return null;
    }

    // =========================================================================
    // 3. 3D Geometrie bouwen (Pen-lint of 3D-pijl)
    // =========================================================================
    function createInkMaterial(colorHex) {
      const col = new T.Color(colorHex);
      const isSRGB = !!(
        renderer && (
          (T.sRGBEncoding !== undefined && renderer.outputEncoding === T.sRGBEncoding) ||
          (T.SRGBColorSpace !== undefined && renderer.outputColorSpace === T.SRGBColorSpace)
        )
      );
      // In Three.js r152+ converteert Color(hex) al naar linear als ColorManagement aan staat;
      // in r147 moet convertSRGBToLinear handmatig wanneer outputEncoding === sRGBEncoding.
      const colorMgmtEnabled = !!(T.ColorManagement && (T.ColorManagement.enabled || T.ColorManagement.legacyMode === false));
      if (isSRGB && !colorMgmtEnabled && typeof col.convertSRGBToLinear === 'function') {
        col.convertSRGBToLinear();
      }
      return new T.MeshBasicMaterial({
        color: col,
        toneMapped: false,
        fog: false
      });
    }

    function disposeGroup(group) {
      if (!group) return;
      group.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }

    function buildStrokeGroup(points, tool, colorHex, strokeBaseR, sizeMult, isFinal) {
      const group = new T.Group();
      const radius = strokeBaseR * sizeMult;
      const mat = createInkMaterial(colorHex);
      const meshes = [];

      if (points.length === 1) {
        const dot = new T.Mesh(new T.SphereGeometry(radius * 1.25, 12, 10), mat);
        dot.position.copy(points[0]);
        group.add(dot);
        meshes.push(dot);
        return { group, meshes };
      }

      const curve = new T.CatmullRomCurve3(points, false, 'centripetal', 0.5);
      const totalLen = curve.getLength();
      const radialSegs = isFinal ? 8 : 6;
      const tubularSegs = Math.max(8, Math.min(isFinal ? 180 : 72, Math.ceil(points.length * (isFinal ? 2.4 : 1.5))));

      if (tool === 'arrow' && totalLen > radius * 3.5) {
        const headLen = Math.min(totalLen * 0.38, radius * 5.2);
        const headRad = radius * 2.55;
        const shaftEndT = Math.max(0.05, 1 - (headLen * 0.78) / totalLen);

        const shaftPts = [];
        const steps = Math.max(6, Math.min(64, Math.ceil(tubularSegs * 0.75)));
        for (let i = 0; i <= steps; i++) {
          shaftPts.push(curve.getPoint((i / steps) * shaftEndT));
        }
        const shaftCurve = new T.CatmullRomCurve3(shaftPts);
        const shaftGeo = new T.TubeGeometry(shaftCurve, steps, radius, radialSegs, false);
        const shaftMesh = new T.Mesh(shaftGeo, mat);
        group.add(shaftMesh);
        meshes.push(shaftMesh);

        const startCap = new T.Mesh(new T.SphereGeometry(radius, 8, 6), mat);
        startCap.position.copy(points[0]);
        group.add(startCap);
        meshes.push(startCap);

        const tipPos = curve.getPoint(1);
        const prePos = curve.getPoint(Math.max(0, 1 - Math.min(0.18, headLen / totalLen)));
        const dir = tipPos.clone().sub(prePos).normalize();
        const coneGeo = new T.ConeGeometry(headRad, headLen, 14);
        const coneMesh = new T.Mesh(coneGeo, mat);
        coneMesh.position.copy(tipPos).addScaledVector(dir, -headLen * 0.45);
        coneMesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
        group.add(coneMesh);
        meshes.push(coneMesh);
      } else {
        const tubeGeo = new T.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
        const tubeMesh = new T.Mesh(tubeGeo, mat);
        group.add(tubeMesh);
        meshes.push(tubeMesh);

        const capGeo = new T.SphereGeometry(radius, 8, 6);
        const startCap = new T.Mesh(capGeo, mat);
        startCap.position.copy(points[0]);
        const endCap = new T.Mesh(capGeo, mat);
        endCap.position.copy(points[points.length - 1]);
        group.add(startCap, endCap);
        meshes.push(startCap, endCap);
      }

      return { group, meshes };
    }

    function updatePreview() {
      if (previewGroup) {
        drawGroup.remove(previewGroup);
        disposeGroup(previewGroup);
        previewGroup = null;
      }
      if (currentPoints.length === 0) return;
      const built = buildStrokeGroup(currentPoints, state.tool, state.colorHex, currentStrokeBaseRadius, state.sizeMult, false);
      previewGroup = built.group;
      drawGroup.add(previewGroup);
    }

    function commitCurrentStroke() {
      if (previewGroup) {
        drawGroup.remove(previewGroup);
        disposeGroup(previewGroup);
        previewGroup = null;
      }
      if (currentPoints.length === 0) return;

      const built = buildStrokeGroup(currentPoints, state.tool, state.colorHex, currentStrokeBaseRadius, state.sizeMult, true);
      const record = {
        group: built.group,
        meshes: built.meshes,
        colorHex: state.colorHex,
        tool: state.tool,
        scope: state.scope
      };
      built.meshes.forEach((m) => {
        m.userData.geoDrawRecord = record;
      });
      drawGroup.add(built.group);
      state.strokes.push(record);
      if (!state.visible) {
        state.visible = true;
      }
      syncScopeVisibility();
    }

    function eraseAtPointer(clientX, clientY) {
      const scoped = getScopedStrokes();
      if (scoped.length === 0) return false;
      pointerToNDC(clientX, clientY);
      raycaster.setFromCamera(ndc, camera);

      const strokeMeshes = [];
      scoped.forEach((s) => {
        for (let i = 0; i < s.meshes.length; i++) strokeMeshes.push(s.meshes[i]);
      });

      const hits = raycaster.intersectObjects(strokeMeshes, false);
      if (hits.length === 0) return false;

      const targetRecord = hits[0].object.userData.geoDrawRecord;
      if (!targetRecord) return false;

      const idx = state.strokes.indexOf(targetRecord);
      if (idx !== -1) {
        state.strokes.splice(idx, 1);
        drawGroup.remove(targetRecord.group);
        disposeGroup(targetRecord.group);
        updateCountersUI();
        return true;
      }
      return false;
    }

    function undo() {
      for (let i = state.strokes.length - 1; i >= 0; i--) {
        if (state.strokes[i].scope === state.scope) {
          const [removed] = state.strokes.splice(i, 1);
          drawGroup.remove(removed.group);
          disposeGroup(removed.group);
          updateCountersUI();
          return;
        }
      }
    }

    function clearScope() {
      for (let i = state.strokes.length - 1; i >= 0; i--) {
        if (state.strokes[i].scope === state.scope) {
          const [removed] = state.strokes.splice(i, 1);
          drawGroup.remove(removed.group);
          disposeGroup(removed.group);
        }
      }
      updateCountersUI();
    }

    function clearAll() {
      while (state.strokes.length > 0) {
        const s = state.strokes.pop();
        drawGroup.remove(s.group);
        disposeGroup(s.group);
      }
      updateCountersUI();
    }

    function setScope(scopeKey) {
      const next = String(scopeKey == null ? 'default' : scopeKey);
      if (next === state.scope) return;
      if (isDrawing) {
        isDrawing = false;
        activePointerId = null;
        commitCurrentStroke();
        currentPoints = [];
        currentNormals = [];
      }
      state.scope = next;
      syncScopeVisibility();
      if (state.active) refreshRaycastTargets();
    }

    // =========================================================================
    // 4. Pointer-events op canvas (capture phase zodat camera niet meedraait)
    // =========================================================================
    function onPointerDown(e) {
      if (!state.active) return;
      // Alleen linkermuisknop / pen / touch tekent; rechtermuisknop blijft pannen!
      if (e.button !== 0) return;

      e.stopImmediatePropagation();
      e.preventDefault();

      if (state.tool === 'eraser') {
        isDrawing = true;
        activePointerId = e.pointerId;
        eraseAtPointer(e.clientX, e.clientY);
        return;
      }

      refreshRaycastTargets();
      const firstHit = get3DPoint(e.clientX, e.clientY, true, null);
      if (!firstHit) return;

      currentStrokeBaseRadius = resolveBaseRadius(firstHit.distance);
      // Herbereken eerste punt met exacte strokeBaseRadius-lift
      const hit = get3DPoint(e.clientX, e.clientY, true, currentStrokeBaseRadius) || firstHit;

      isDrawing = true;
      activePointerId = e.pointerId;
      currentPoints = [hit.point];
      currentNormals = [hit.normal];
      updatePreview();
    }

    function onPointerMove(e) {
      if (!state.active || !isDrawing) return;
      if (activePointerId !== null && e.pointerId !== activePointerId) return;

      e.stopImmediatePropagation();
      e.preventDefault();

      if (state.tool === 'eraser') {
        eraseAtPointer(e.clientX, e.clientY);
        return;
      }

      const hit = get3DPoint(e.clientX, e.clientY, true, currentStrokeBaseRadius);
      if (!hit) return;

      const minStep = currentStrokeBaseRadius * state.sizeMult * 1.45;
      const lastPt = currentPoints[currentPoints.length - 1];
      if (!lastPt || lastPt.distanceTo(hit.point) >= minStep) {
        currentPoints.push(hit.point);
        currentNormals.push(hit.normal);
        updatePreview();
      }
    }

    function onPointerUp(e) {
      if (!isDrawing) return;
      if (activePointerId !== null && e.pointerId !== activePointerId) return;

      isDrawing = false;
      activePointerId = null;

      if (state.tool !== 'eraser') {
        commitCurrentStroke();
        currentPoints = [];
        currentNormals = [];
      }
    }

    // Blokkeer ook legacy mousedown / 1-vinger touchstart voor camera.js-controllers
    function onMouseDownCapture(e) {
      if (!state.active || e.button !== 0) return;
      e.stopImmediatePropagation();
      e.preventDefault();
    }

    function onTouchStartCapture(e) {
      if (!state.active || !e.touches || e.touches.length !== 1) return;
      e.stopImmediatePropagation();
      e.preventDefault();
    }

    canvas.addEventListener('pointerdown', onPointerDown, { capture: true });
    canvas.addEventListener('mousedown', onMouseDownCapture, { capture: true });
    canvas.addEventListener('touchstart', onTouchStartCapture, { capture: true, passive: false });
    window.addEventListener('pointermove', onPointerMove, { capture: true });
    window.addEventListener('pointerup', onPointerUp, { capture: true });
    window.addEventListener('pointercancel', onPointerUp, { capture: true });

    // =========================================================================
    // 5. UI & Sneltoetsen
    // =========================================================================
    function setActive(enabled) {
      state.active = !!enabled;
      if (!state.active && isDrawing) {
        isDrawing = false;
        activePointerId = null;
        commitCurrentStroke();
        currentPoints = [];
        currentNormals = [];
      }

      barEl.classList.toggle('is-hidden', !state.active);
      bannerEl.classList.toggle('is-hidden', !state.active);
      document.body.classList.toggle('geo-draw-active', state.active);
      document.body.classList.toggle('geo-draw-eraser', state.active && state.tool === 'eraser');

      if (toggleBtn) {
        toggleBtn.classList.toggle(activeClass, state.active);
        toggleBtn.setAttribute('aria-pressed', String(state.active));
      }

      if (state.active) {
        refreshRaycastTargets();
        updateBannerText();
      }

      if (typeof onActiveChange === 'function') {
        onActiveChange(state.active);
      }
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => setActive(!state.active));
    }

    barEl.querySelectorAll('[data-draw-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tool = btn.dataset.drawTool;
        barEl.querySelectorAll('[data-draw-tool]').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
        document.body.classList.toggle('geo-draw-eraser', state.active && state.tool === 'eraser');
        updateBannerText();
      });
    });

    barEl.querySelectorAll('[data-draw-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.colorHex = btn.dataset.drawColor;
        barEl.querySelectorAll('[data-draw-color]').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
        if (state.tool === 'eraser') {
          state.tool = 'pen';
          barEl.querySelectorAll('[data-draw-tool]').forEach((b) => {
            b.classList.toggle('is-active', b.dataset.drawTool === 'pen');
          });
          document.body.classList.remove('geo-draw-eraser');
          updateBannerText();
        }
      });
    });

    barEl.querySelectorAll('[data-draw-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.sizeMult = parseFloat(btn.dataset.drawSize) || 1.0;
        barEl.querySelectorAll('[data-draw-size]').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
      });
    });

    if (btnUndo) btnUndo.addEventListener('click', undo);
    if (btnClear) btnClear.addEventListener('click', clearScope);
    if (btnDone) btnDone.addEventListener('click', () => setActive(false));
    if (btnVis) {
      btnVis.addEventListener('click', () => {
        state.visible = !state.visible;
        syncScopeVisibility();
      });
    }

    window.addEventListener('keydown', (e) => {
      if (!isEnabledFn()) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && getScopedStrokes().length > 0) {
        e.preventDefault();
        undo();
      } else if (e.key === 'Escape' && state.active) {
        setActive(false);
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 't' || e.key === 'T')) {
        setActive(!state.active);
      }
    });

    updateCountersUI();

    return {
      setActive,
      isActive: () => state.active,
      setScope,
      undo,
      clearAll,
      clearScope,
      group: drawGroup
    };
  }

  return { create: createDraw3D };
})();
