/* Main Application Orchestrator: Scene, Lighting, Sky, Snowfall, Dual-Pass Split-Screen, UI & Animation Loop */
window.GlacierSim = window.GlacierSim || {};

(function (GS) {
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function initApp() {
    if (typeof THREE === 'undefined') {
      const loader = document.getElementById('loading-screen');
      if (loader) {
        loader.innerHTML =
          '<div class="loader-card"><h2>Three.js kon niet worden geladen</h2><p>Controleer de internetverbinding zodat Three.js van de CDN geladen kan worden, en herlaad de pagina.</p></div>';
      }
      return;
    }

    const canvas = document.getElementById('gl-canvas');
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.localClippingEnabled = true;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xbad5ec, 0.0023);

    const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.4, 900);

    // --- ALPINE SKY DOME SHADER ---
    const skyGeo = new THREE.SphereGeometry(420, 32, 24);
    const skyUniforms = {
      topColor: { value: new THREE.Color(0x164b8a) },
      horizonColor: { value: new THREE.Color(0xc5dff5) },
      bottomColor: { value: new THREE.Color(0x7c97b0) },
      sunDir: { value: new THREE.Vector3(0.55, 0.62, 0.45).normalize() }
    };
    const skyMat = new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 bottomColor;
        uniform vec3 sunDir;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = dir.y;
          vec3 col = h >= 0.0
            ? mix(horizonColor, topColor, pow(h, 0.58))
            : mix(horizonColor, bottomColor, pow(-h, 0.6));
          float sunAmt = max(dot(dir, sunDir), 0.0);
          col += vec3(1.0, 0.94, 0.80) * pow(sunAmt, 42.0) * 0.55;
          col += vec3(1.0, 0.98, 0.92) * smoothstep(0.996, 0.9994, sunAmt) * 0.9;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);

    // --- REALISTIC ALPINE DYNAMIC LIGHTING & SHADOWS ---
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3b4958, 0.72);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff7e6, 1.38);
    sunLight.position.set(82, 108, 72);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 20;
    sunLight.shadow.camera.far = 310;
    const d = 105;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.00055;
    scene.add(sunLight);

    // Cool glacial sky-fill bounce light from opposite Alpine valley flank
    const fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.34);
    fillLight.position.set(-75, 42, -55);
    scene.add(fillLight);

    // --- GENERATE PROCEDURAL TEXTURES & ALL 3D GEOLOGICAL SYSTEMS ---
    const textures = GS.Textures.init();
    const terrainSys = GS.Terrain.createTerrainSystem(scene, textures);
    const glacierSys = GS.Glacier.createGlacierSystem(scene, textures, terrainSys);
    const erosionSys = GS.Erosion.createErosionSystem(scene, textures, glacierSys);
    const moraineSys = GS.Moraines.createMoraineSystem(scene, textures, terrainSys);
    const meltwaterSys = GS.Meltwater.createMeltwaterSystem(scene, textures);
    const seasonSys = GS.Seasons.createSeasonSystem(scene, glacierSys);
    const retreatSys = GS.Retreat.createRetreatSystem(scene, textures);

    // --- 3D SNOWFALL PARTICLE SYSTEM (Section 2 Heavy Snowfall + Alpine Flurries) ---
    const snowCount = 1350;
    const snowGeo = new THREE.BufferGeometry();
    const snowPositions = new Float32Array(snowCount * 3);
    const snowSpeeds = new Float32Array(snowCount);
    const N = GS.createNoise(55109);

    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (N.rand() - 0.5) * 145;
      snowPositions[i * 3 + 1] = 10 + N.rand() * 88;
      snowPositions[i * 3 + 2] = (N.rand() - 0.5) * 165;
      snowSpeeds[i] = 5.5 + N.rand() * 7.5;
    }
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    const snowMat = new THREE.PointsMaterial({
      map: textures.snowParticleMap,
      size: 1.65,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const snowPoints = new THREE.Points(snowGeo, snowMat);
    snowPoints.visible = false;
    scene.add(snowPoints);

    // --- SHARED APPLICATION STATE ---
    const appState = {
      currentSectionIndex: 0,
      isPlaying: true,
      crossSectionActive: false,

      // Section 2: Glacier Formation (0..1 -> 0..10.000 jaar)
      formationProgress: 0.22,
      formationAutoPlay: true,
      firnCutaway: true,

      // Section 3: Glacier Movement (0..50 jaar tijdsverloop)
      showFlowArrows: false,
      movementXrayIce: false,
      movementYears: 0,
      movementAutoPlay: true,
      movementLoop: true,
      movementLoopHold: 0,

      // Section 4: Glacial Erosion & Split-Screen
      erosionProgress: 1.0,
      splitScreenActive: true,
      splitRatio: 0.5, // 0.05..0.95
      erosionXrayIce: false,

      // Section 5: Moraines
      moraineXrayIce: false,

      // Section 6: Meltwater Cutaway
      meltwaterCutaway: true,

      // Section 7: Influence of the Seasons (0..12 months)
      seasonMonth: 0.5,
      seasonAutoPlay: true,
      seasonState: GS.Seasons.evaluateSeasonState(0.5),

      // Section 8: Climate Retreat Timeline (1850..2100)
      retreatYear: 1850,
      retreatScenario: 'high', // 'moderate' | 'high'
      retreatAutoPlay: true,
      retreatClimate: GS.Retreat.evaluateClimateState(1850, 'high')
    };
    GS.AppState = appState;

    const sections = GS.Sections.buildSections();

    // Camera Controller
    const camCtrl = GS.Camera.createCameraController(camera, canvas, () => terrainSys.getCurrentErosion());

    // Hotspot Manager
    const hotspotMgr = GS.Hotspots.createHotspotManager(camera);

    // 3D Tekentool (teken direct in 3D op bergwanden en gletsjerijs)
    const draw3D = window.GeoDraw3D
      ? window.GeoDraw3D.create({
          scene,
          camera,
          canvas,
          renderer,
          toggleBtn: document.getElementById('btn-draw-3d'),
          excludeObjects: [skyMesh, snowPoints],
          baseRadius: 0.56,
          fallbackDistance: 95
        })
      : null;

    // --- UI ELEMENTS ---
    const navEl = document.getElementById('section-nav');
    const secBadge = document.getElementById('section-badge');
    const secTitle = document.getElementById('section-title');
    const secDesc = document.getElementById('section-desc');
    const secMetrics = document.getElementById('section-metrics');
    const secControls = document.getElementById('section-controls');
    const secLegend = document.getElementById('section-legend');
    const btnPrev = document.getElementById('btn-prev-section');
    const btnNext = document.getElementById('btn-next-section');
    const btnPlayPause = document.getElementById('btn-play-pause');
    const iconPause = document.getElementById('icon-pause');
    const iconPlay = document.getElementById('icon-play');
    const lblPlayPause = document.getElementById('lbl-play-pause');
    const btnCrossSection = document.getElementById('btn-cross-section');
    const btnToggleHotspots = document.getElementById('btn-toggle-hotspots');
    const infoPanel = document.getElementById('info-panel');
    const btnCollapsePanel = document.getElementById('btn-collapse-panel');
    const btnReopenPanel = document.getElementById('btn-reopen-panel');

    const splitOverlay = document.getElementById('split-screen-overlay');
    const splitDivider = document.getElementById('split-divider');
    const photoLightbox = document.getElementById('photo-lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxTitle = document.getElementById('lightbox-title');
    const lightboxCaption = document.getElementById('lightbox-caption');
    const lightboxClose = document.getElementById('lightbox-close');

    function getPhotoSrc(key, fallbackPath) {
      if (GS.PHOTO_DATA_URIS && GS.PHOTO_DATA_URIS[key]) {
        return GS.PHOTO_DATA_URIS[key];
      }
      if (key === 'retreat' && GS.RETREAT_PHOTO_DATA_URI) {
        return GS.RETREAT_PHOTO_DATA_URI;
      }
      return fallbackPath;
    }

    function openPhotoLightbox(src, title, caption, isDiagram) {
      if (!photoLightbox || !lightboxImg) return;
      lightboxImg.src = src;
      lightboxImg.classList.toggle('is-diagram', !!isDiagram);
      if (lightboxTitle && title) lightboxTitle.textContent = title;
      if (lightboxCaption && caption) lightboxCaption.textContent = caption;
      photoLightbox.classList.remove('hidden');
    }

    function closePhotoLightbox() {
      if (photoLightbox) photoLightbox.classList.add('hidden');
    }

    GS.openPhotoLightbox = openPhotoLightbox;

    if (lightboxClose) lightboxClose.addEventListener('click', closePhotoLightbox);
    if (photoLightbox) {
      photoLightbox.addEventListener('click', (e) => {
        if (e.target === photoLightbox) closePhotoLightbox();
      });
    }

    // --- GLOSSARY / BEGRIPPENOVERZICHT MODAL ---
    const btnGlossary = document.getElementById('btn-glossary');
    const glossaryModal = document.getElementById('glossary-modal');
    const glossaryClose = document.getElementById('glossary-close');
    const glossarySearch = document.getElementById('glossary-search');
    const glossaryLevelFilters = document.getElementById('glossary-level-filters');
    const glossaryFilters = document.getElementById('glossary-filters');
    const glossaryList = document.getElementById('glossary-list');
    const glossaryCount = document.getElementById('glossary-count');

    let glossaryActiveSection = 'all';
    let glossaryActiveLevel = 'all';

    // Indeling per leerniveau ('onderbouw' of 'bovenbouw') — eenvoudig zelf aan te passen
    const GLOSSARY_LEVELS = {
      'V-dal': 'onderbouw',
      'Bergrivier': 'onderbouw',
      'Firnbekken': 'onderbouw',
      'Firn': 'onderbouw',
      'Sneeuw → Firn → IJs': 'onderbouw',
      'Meetpalen (tijdmeting)': 'bovenbouw',
      'Bewegende gletsjer': 'onderbouw',
      'Effect op het land': 'onderbouw',
      'Gletsjerspleten': 'bovenbouw',
      'U-dal': 'onderbouw',
      'Hangdal': 'bovenbouw',
      'Abrasie (gletsjerkrassen)': 'bovenbouw',
      'Plucking (losrukken)': 'bovenbouw',
      'Zijmorene': 'onderbouw',
      'Grondmorene': 'onderbouw',
      'Eindmorene': 'onderbouw',
      'Gletsjertunnel': 'onderbouw',
      'Gletsjerpoort': 'onderbouw',
      'Gletsjerrivier': 'onderbouw',
      'Accumulatiezone': 'bovenbouw',
      'Sneeuwgrens (seizoen)': 'onderbouw',
      'Seizoensdebiet': 'bovenbouw',
      'Massabalans (neemt toe / neemt af)': 'bovenbouw',
      'Terugtrekkende gletsjer': 'onderbouw',
      'Gletsjermeer': 'onderbouw',
      'Eindmorene (1850)': 'onderbouw'
    };

    function buildGlossaryEntries() {
      const entries = [];
      const seenTerms = new Set();
      sections.forEach((sec, secIdx) => {
        (sec.hotspots || []).forEach((h) => {
          // Split Abrasie & Plucking into two crystal-clear dedicated concepts in the glossary
          if (h.id === 'abrasie-plucking') {
            seenTerms.add('Abrasie (gletsjerkrassen)');
            seenTerms.add('Plucking (losrukken)');
            entries.push({
              term: 'Abrasie (gletsjerkrassen)',
              level: GLOSSARY_LEVELS['Abrasie (gletsjerkrassen)'] || 'bovenbouw',
              definition:
                'Stenen en rotsgruis die vastgevroren zitten onderin de gletsjer schuren als grof schuurpapier over de rotsbodem en laten gladde rotsvlakken en evenwijdige gletsjerkrassen achter.',
              details:
                'De richting van gletsjerkrassen op kale rotsbodems laat geologen nog duizenden jaren later zien in welke richting de gletsjer heeft gestroomd.',
              sectionIndex: secIdx,
              sectionNum: sec.num,
              sectionShort: sec.shortTitle,
              hotspotId: h.id,
              photo: h.photo
            });
            entries.push({
              term: 'Plucking (losrukken)',
              level: GLOSSARY_LEVELS['Plucking (losrukken)'] || 'bovenbouw',
              definition:
                'Smeltwater dringt door in barsten en spleten van de rotsbodem, bevriest daar weer vast aan de gletsjer en rukt hele rotsblokken los zodra het ijs verder beweegt.',
              details:
                'Samen met abrasie verbreedt en verdiept plucking een smal V-dal tot een breed, steilwandig U-dal en levert het het grootste deel van het puin voor de morenen.',
              sectionIndex: secIdx,
              sectionNum: sec.num,
              sectionShort: sec.shortTitle,
              hotspotId: h.id,
              photo: null
            });
            return;
          }

          if (seenTerms.has(h.label)) return;
          seenTerms.add(h.label);

          entries.push({
            term: h.label,
            level: h.level || GLOSSARY_LEVELS[h.label] || 'onderbouw',
            definition: h.popup,
            details: h.details || '',
            sectionIndex: secIdx,
            sectionNum: sec.num,
            sectionShort: sec.shortTitle,
            hotspotId: h.id,
            photo: h.photo || null
          });
        });

        // Add Massabalans as an explicit core concept under Seizoenen
        if (sec.id === 'seasons') {
          entries.push({
            term: 'Massabalans (neemt toe / neemt af)',
            level: GLOSSARY_LEVELS['Massabalans (neemt toe / neemt af)'] || 'bovenbouw',
            definition:
              'Het verschil tussen de hoeveelheid sneeuw die een gletsjer in de winter krijgt (neemt toe / accumulatie) en de hoeveelheid ijs die in de zomer wegsmelt (neemt af / ablatie).',
            details:
              'Bij een positieve massabalans groeit de gletsjer aan en schuift de tong naar voren; bij een langdurig negatieve massabalans door klimaatopwarming krimpt de gletsjer en trekt zij terug.',
            sectionIndex: secIdx,
            sectionNum: sec.num,
            sectionShort: sec.shortTitle,
            hotspotId: 'seizoens-sneeuwgrens',
            photo: null
          });
        }
      });
      return entries;
    }

    const glossaryEntries = buildGlossaryEntries();

    function renderGlossaryFilters() {
      if (!glossaryFilters) return;
      glossaryFilters.innerHTML = '';
      const allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = `glossary-filter-btn ${glossaryActiveSection === 'all' ? 'is-active' : ''}`;
      allBtn.textContent = `Alle (${glossaryEntries.length})`;
      allBtn.addEventListener('click', () => {
        glossaryActiveSection = 'all';
        renderGlossaryFilters();
        renderGlossaryItems();
      });
      glossaryFilters.appendChild(allBtn);

      sections.forEach((sec, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `glossary-filter-btn ${glossaryActiveSection === idx ? 'is-active' : ''}`;
        btn.textContent = `${sec.num} ${sec.shortTitle}`;
        btn.addEventListener('click', () => {
          glossaryActiveSection = idx;
          renderGlossaryFilters();
          renderGlossaryItems();
        });
        glossaryFilters.appendChild(btn);
      });
    }

    function renderGlossaryItems() {
      if (!glossaryList) return;
      const q = (glossarySearch ? glossarySearch.value : '').trim().toLowerCase();
      const filtered = glossaryEntries.filter((item) => {
        if (glossaryActiveLevel !== 'all' && item.level !== glossaryActiveLevel) {
          return false;
        }
        if (glossaryActiveSection !== 'all' && item.sectionIndex !== glossaryActiveSection) {
          return false;
        }
        if (!q) return true;
        return (
          item.term.toLowerCase().includes(q) ||
          item.definition.toLowerCase().includes(q) ||
          item.details.toLowerCase().includes(q) ||
          item.sectionShort.toLowerCase().includes(q) ||
          item.level.toLowerCase().includes(q)
        );
      });

      if (glossaryCount) {
        glossaryCount.textContent = `${filtered.length} van ${glossaryEntries.length} begrippen · ${sections.length} onderdelen`;
      }

      if (!filtered.length) {
        glossaryList.innerHTML = '<div class="glossary-empty">Geen begrippen gevonden voor deze combinatie van filters.</div>';
        return;
      }

      glossaryList.innerHTML = '';
      filtered.forEach((item) => {
        const card = document.createElement('article');
        card.className = 'glossary-item';

        const levelLabel = item.level === 'bovenbouw' ? 'Bovenbouw' : 'Onderbouw';
        const photoSrc = item.photo ? getPhotoSrc(item.photo.key, item.photo.src) : '';
        card.innerHTML = `
          <div class="glossary-item-head">
            <h3 class="glossary-term">${item.term}</h3>
            <div class="glossary-item-tags">
              <span class="glossary-level-tag level-${item.level}">${levelLabel}</span>
              <span class="glossary-sec-tag">${item.sectionNum} · ${item.sectionShort}</span>
            </div>
          </div>
          <p class="glossary-def">${item.definition}</p>
          ${item.details ? `<p class="glossary-extra">${item.details}</p>` : ''}
          ${
            item.photo
              ? `<button type="button" class="glossary-thumb-btn${item.photo.contain ? ' is-diagram' : ''}" title="Klik om de afbeelding te vergroten">
                   <img src="${photoSrc}" alt="${item.photo.alt || item.term}" />
                 </button>`
              : ''
          }
          <div class="glossary-item-foot">
            <span class="metric-label">Onderdeel ${item.sectionNum} / ${sections.length}</span>
            <button type="button" class="glossary-jump-btn">Bekijk in 3D &rarr;</button>
          </div>
        `;

        if (item.photo) {
          const thumbBtn = card.querySelector('.glossary-thumb-btn');
          if (thumbBtn) {
            thumbBtn.addEventListener('click', () => {
              openPhotoLightbox(photoSrc, item.photo.title || item.term, item.photo.caption || item.definition, !!item.photo.contain);
            });
          }
        }

        const jumpBtn = card.querySelector('.glossary-jump-btn');
        if (jumpBtn) {
          jumpBtn.addEventListener('click', () => {
            closeGlossaryModal();
            goToSection(item.sectionIndex);
            // If jumping specifically to Gletsjermeer, advance retreat year so the lake is visibly filled!
            if (item.hotspotId === 'gletsjermeer') {
              appState.retreatAutoPlay = false;
              appState.retreatYear = 2065;
              syncSceneToState(true);
              renderSectionControls();
            } else if (item.hotspotId === 'meetpalen') {
              appState.showFlowArrows = true;
              syncSceneToState(true);
              renderSectionControls();
            }
            if (item.hotspotId) {
              setTimeout(() => hotspotMgr.openById(item.hotspotId), 120);
            }
          });
        }

        glossaryList.appendChild(card);
      });
    }

    function openGlossaryModal() {
      if (!glossaryModal) return;
      renderGlossaryFilters();
      renderGlossaryItems();
      glossaryModal.classList.remove('hidden');
      if (btnGlossary) btnGlossary.classList.add('active');
    }

    function closeGlossaryModal() {
      if (!glossaryModal) return;
      glossaryModal.classList.add('hidden');
      if (btnGlossary) btnGlossary.classList.remove('active');
    }

    if (btnGlossary) {
      btnGlossary.addEventListener('click', () => {
        if (glossaryModal && !glossaryModal.classList.contains('hidden')) {
          closeGlossaryModal();
        } else {
          openGlossaryModal();
        }
      });
    }
    if (glossaryClose) glossaryClose.addEventListener('click', closeGlossaryModal);
    if (glossarySearch) glossarySearch.addEventListener('input', renderGlossaryItems);
    if (glossaryLevelFilters) {
      glossaryLevelFilters.addEventListener('click', (e) => {
        const btn = e.target.closest('.glossary-level-btn');
        if (!btn) return;
        glossaryActiveLevel = btn.dataset.level;
        glossaryLevelFilters.querySelectorAll('.glossary-level-btn').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
        renderGlossaryItems();
      });
    }
    if (glossaryModal) {
      glossaryModal.addEventListener('click', (e) => {
        if (e.target === glossaryModal) closeGlossaryModal();
      });
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (photoLightbox && !photoLightbox.classList.contains('hidden')) {
          closePhotoLightbox();
        } else if (glossaryModal && !glossaryModal.classList.contains('hidden')) {
          closeGlossaryModal();
        }
      }
    });

    // Build Top Section Navigation Pills
    sections.forEach((sec, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sec-pill';
      btn.dataset.secIdx = String(idx);
      btn.innerHTML = `<span class="sec-num">${sec.num}</span><span>${sec.shortTitle}</span>`;
      btn.addEventListener('click', () => goToSection(idx));
      navEl.appendChild(btn);
    });

    // --- DYNAMIC SECTION METRICS & CONTROLS RENDERING ---
    let lastMetricsHtml = '';
    const _retreatColTopA = new THREE.Color(0x164b8a);
    const _retreatColTopB = new THREE.Color(0x285685);
    const _retreatColHorA = new THREE.Color(0xc5dff5);
    const _retreatColHorB = new THREE.Color(0xe8d9c2);
    const _retreatColSunA = new THREE.Color(0xfff7e6);
    const _retreatColSunB = new THREE.Color(0xffe0b2);
    const _scratchCol = new THREE.Color();

    function updateMetricsDOM() {
      const sec = sections[appState.currentSectionIndex];
      let cards = [];
      if (sec.id === 'pre-glacial') {
        cards = [
          { label: 'Dalvorm', value: 'Smal V-dal', cls: 'warm' },
          { label: 'Hoofdproces', value: 'Riviererosie', cls: 'accent' },
          { label: 'IJsdikte', value: '0 m', cls: '' },
          { label: 'Gem. temp.', value: '+4,5 °C', cls: 'success' }
        ];
      } else if (sec.id === 'formation') {
        const years = Math.round(appState.formationProgress * 10000);
        const stage =
          appState.formationProgress < 0.30
            ? 'Sneeuwophoping'
            : appState.formationProgress < 0.65
            ? 'Vorming van Firn'
            : 'Gletsjerijs (drukijs)';
        const density = lerp(0.12, 0.90, appState.formationProgress).toFixed(2);
        const thick = Math.round(lerp(6, 165, appState.formationProgress));
        cards = [
          { label: 'Tijdsduur', value: `${years.toLocaleString('nl-NL')} jaar`, cls: 'accent' },
          { label: 'Fase', value: stage, cls: 'accent' },
          { label: 'Dichtheid bodem', value: `${density} g/cm³`, cls: '' },
          { label: 'IJs/sneeuwdikte', value: `${thick} m`, cls: '' }
        ];
      } else if (sec.id === 'movement') {
        const yrs = appState.movementYears;
        const centerSpeed = GS.Glacier ? GS.Glacier.SPEED_CENTER_M_YR : 85;
        const edgeSpeed = GS.Glacier ? GS.Glacier.SPEED_EDGE_M_YR : 28;
        const centerDist = Math.round(yrs * centerSpeed);
        const edgeDist = Math.round(yrs * edgeSpeed);
        const diffDist = Math.max(0, centerDist - edgeDist);
        const depthM = Math.round((yrs / 50) * 78);
        cards = [
          { label: 'Verstreken tijd', value: `${yrs.toFixed(1).replace('.', ',')} jaar`, cls: 'accent' },
          { label: 'Afstand midden', value: `${centerDist.toLocaleString('nl-NL')} m`, cls: 'accent' },
          { label: 'Voorsprong midden', value: `+${diffDist.toLocaleString('nl-NL')} m`, cls: 'success' },
          { label: 'Dalverdieping', value: `-${depthM} m`, cls: 'warm' }
        ];
      } else if (sec.id === 'erosion') {
        const pct = Math.round(appState.erosionProgress * 100);
        const depth = Math.round(appState.erosionProgress * 115);
        cards = [
          { label: 'Dal-transformatie', value: `${pct}% U-dal`, cls: 'accent' },
          { label: 'Verdieping dal', value: `-${depth} m`, cls: 'warm' },
          { label: 'Mechanismen', value: 'Abrasie & Plucking', cls: '' },
          { label: 'Vergelijking', value: appState.splitScreenActive ? 'VOOR / NA actief' : 'Volledig beeld', cls: 'success' }
        ];
      } else if (sec.id === 'moraines') {
        cards = [
          { label: 'Zijmorenen', value: '2 puinwallen', cls: 'warm' },
          { label: 'Grondmorene', value: 'Onder het ijs', cls: 'accent' },
          { label: 'Eindmorene', value: 'Boogwal (front)', cls: 'warm' },
          { label: 'Materiaal', value: 'Ongesorteerd puin', cls: '' }
        ];
      } else if (sec.id === 'meltwater') {
        cards = [
          { label: 'Subglaciaal', value: 'Gletsjertunnel', cls: 'accent' },
          { label: 'Uitstroom', value: 'Gletsjerpoort', cls: 'accent' },
          { label: 'Rivierpatroon', value: 'Vlechtend', cls: 'success' },
          { label: 'Debiet zomer', value: '42 m³/s', cls: '' }
        ];
      } else if (sec.id === 'seasons') {
        const s = appState.seasonState;
        const tempStr = `${s.tempC >= 0 ? '+' : ''}${s.tempC.toFixed(1).replace('.', ',')} °C`;
        const tempCls = s.tempC > 3.0 ? 'warm' : s.tempC < -3.0 ? 'accent' : '';
        const balCls = s.balanceVal > 0.6 ? 'accent' : s.balanceVal < -0.6 ? 'danger' : 'success';
        cards = [
          { label: 'Temp. (2.500 m)', value: tempStr, cls: tempCls },
          { label: 'Sneeuwgrens', value: `${s.snowlineMeters.toLocaleString('nl-NL')} m`, cls: 'accent' },
          { label: 'Smeltwaterdebiet', value: `${s.dischargeM3s} m³/s`, cls: s.dischargeM3s > 28 ? 'success' : '' },
          { label: 'Massabalans', value: s.balanceLabel, cls: balCls }
        ];
      } else if (sec.id === 'retreat') {
        const c = appState.retreatClimate;
        const tempCls = c.tempC > 2.2 ? 'danger' : c.tempC > 1.0 ? 'warm' : 'accent';
        const volCls = c.volumePct < 30 ? 'danger' : c.volumePct < 65 ? 'warm' : 'accent';
        cards = [
          { label: 'Jaartal', value: `${c.year}`, cls: 'accent' },
          { label: 'Opwarming Alpen', value: `+${c.tempC.toFixed(1).replace('.', ',')} °C`, cls: tempCls },
          { label: 'Gletsjerlengte', value: `${c.lengthKm.toFixed(1).replace('.', ',')} km`, cls: volCls },
          { label: 'Resterend ijs', value: `${c.volumePct}%`, cls: volCls }
        ];
      }

      const html = cards
        .map(
          (c) => `
        <div class="metric-card">
          <div class="metric-label">${c.label}</div>
          <div class="metric-value ${c.cls}">${c.value}</div>
        </div>`
        )
        .join('');
      if (html !== lastMetricsHtml) {
        lastMetricsHtml = html;
        secMetrics.innerHTML = html;
      }
    }

    function getMovementPhaseLabel(yrs) {
      if (yrs < 1.0) return 'Start (t = 0 jr): gletsjer begint dalwaarts te schuiven';
      if (yrs < 15.0) return 'Gletsjer rukt op: midden sneller en eerste puin wordt vooruit geduwd';
      if (yrs < 35.0) return 'Sterke uitschuring: dal verbreedt, spleten bewegen mee en puinwal groeit';
      return 'Na 50 jr: dal diep uitgeschuurd en hoge puinwal opgestuwd voor de tong';
    }

    function renderSectionControls() {
      const sec = sections[appState.currentSectionIndex];
      secControls.innerHTML = '';

      if (sec.id === 'formation') {
        const firnPhotoSrc = getPhotoSrc('firn', 'img/firn-diagram.jpg');
        const firnPhotoCaption =
          'Onder druk verdwijnt steeds meer lucht tussen de sneeuwkristallen: van verse sneeuw (90% lucht) via firn (20–30% lucht) naar gletsjerijs.';
        secControls.innerHTML = `
          <div class="control-box">
            <div class="control-row">
              <span class="control-label">Sneeuwval &amp; samendrukking</span>
              <span id="val-formation" class="control-val">${Math.round(appState.formationProgress * 10000).toLocaleString('nl-NL')} jr</span>
            </div>
            <input id="slider-formation" class="sim-slider" type="range" min="0.05" max="1" step="0.005" value="${appState.formationProgress}" />
            <div class="slider-ticks"><span>0 jr (Sneeuw)</span><span>5.000 jr (Firn)</span><span>10.000 jr (IJs)</span></div>
            <label class="checkbox-row">
              <span>Doorsnede firnbekken (lagen tonen)</span>
              <input id="chk-firn-cut" type="checkbox" ${appState.firnCutaway ? 'checked' : ''} />
            </label>
          </div>
          <figure class="real-photo-card">
            <div class="real-photo-header">
              <span class="control-label">Schema &middot; Firn</span>
              <button type="button" id="btn-firn-photo-zoom" class="real-photo-zoom-hint">Vergroot</button>
            </div>
            <button type="button" id="btn-firn-photo" class="real-photo-btn is-diagram" title="Klik om het firn-schema te vergroten">
              <img src="${firnPhotoSrc}" alt="Schema van sneeuw (90% lucht) via grofkorrelige sneeuw (50% lucht) en firn (20-30% lucht) naar gletsjerijs" />
            </button>
            <figcaption class="real-photo-caption">${firnPhotoCaption}</figcaption>
          </figure>
        `;
        const openFirnPhoto = () =>
          openPhotoLightbox(
            firnPhotoSrc,
            'Schema: van sneeuw via firn naar gletsjerijs',
            firnPhotoCaption,
            true
          );
        const btnFirn = document.getElementById('btn-firn-photo');
        const btnFirnZoom = document.getElementById('btn-firn-photo-zoom');
        if (btnFirn) btnFirn.addEventListener('click', openFirnPhoto);
        if (btnFirnZoom) btnFirnZoom.addEventListener('click', openFirnPhoto);
        const sl = document.getElementById('slider-formation');
        const chk = document.getElementById('chk-firn-cut');
        sl.addEventListener('input', () => {
          appState.formationAutoPlay = false;
          appState.formationProgress = parseFloat(sl.value);
          const vl = document.getElementById('val-formation');
          if (vl) vl.textContent = `${Math.round(appState.formationProgress * 10000).toLocaleString('nl-NL')} jr`;
          syncSceneToState(true);
        });
        chk.addEventListener('change', () => {
          appState.firnCutaway = chk.checked;
          syncSceneToState(true);
        });
      } else if (sec.id === 'movement') {
        const yrs = appState.movementYears;
        secControls.innerHTML = `
          <div class="control-box">
            <div class="control-row">
              <span class="control-label">Tijdsverloop ijsbeweging</span>
              <span id="val-movement-years" class="control-val">${yrs.toFixed(1).replace('.', ',')} jaar</span>
            </div>
            <input id="slider-movement-years" class="sim-slider" type="range" min="0" max="50" step="0.2" value="${yrs}" />
            <div class="slider-ticks"><span>0 jr</span><span>10 jr</span><span>25 jr</span><span>50 jr</span></div>
            <div id="movement-phase-lbl" class="phase-caption">${getMovementPhaseLabel(yrs)}</div>
            <div class="toggle-btn-group">
              <button id="btn-movement-replay" class="seg-btn active">↺ Opnieuw (0 jr)</button>
              <button id="btn-movement-loop" class="seg-btn ${appState.movementLoop ? 'active' : ''}">Herhalen: ${appState.movementLoop ? 'Aan' : 'Uit'}</button>
            </div>
            <label class="checkbox-row" style="margin-top:2px;">
              <span>Meetpalen, sporen &amp; stroompijlen</span>
              <input id="chk-arrows" type="checkbox" ${appState.showFlowArrows ? 'checked' : ''} />
            </label>
            <label class="checkbox-row">
              <span>Halfdoorzichtig ijs (effect op bodem zien)</span>
              <input id="chk-movement-xray" type="checkbox" ${appState.movementXrayIce ? 'checked' : ''} />
            </label>
          </div>
        `;
        const sl = document.getElementById('slider-movement-years');
        const vl = document.getElementById('val-movement-years');
        const pl = document.getElementById('movement-phase-lbl');
        sl.addEventListener('input', () => {
          appState.movementAutoPlay = false;
          appState.movementLoopHold = 0;
          appState.movementYears = parseFloat(sl.value);
          if (vl) vl.textContent = `${appState.movementYears.toFixed(1).replace('.', ',')} jaar`;
          if (pl) pl.textContent = getMovementPhaseLabel(appState.movementYears);
          syncSceneToState(false);
        });
        document.getElementById('btn-movement-replay').addEventListener('click', () => {
          appState.movementYears = 0;
          appState.movementAutoPlay = true;
          appState.movementLoopHold = 0;
          if (!appState.isPlaying) {
            appState.isPlaying = true;
            iconPause.classList.remove('hidden');
            iconPlay.classList.add('hidden');
            lblPlayPause.textContent = 'Pauze';
            btnPlayPause.classList.remove('active');
          }
          if (sl) sl.value = '0';
          if (vl) vl.textContent = '0,0 jaar';
          if (pl) pl.textContent = getMovementPhaseLabel(0);
          syncSceneToState(false);
        });
        document.getElementById('btn-movement-loop').addEventListener('click', () => {
          appState.movementLoop = !appState.movementLoop;
          if (appState.movementLoop && !appState.movementAutoPlay) {
            appState.movementAutoPlay = true;
            if (appState.movementYears >= 50) {
              appState.movementYears = 0;
            }
          }
          renderSectionControls();
          syncSceneToState(false);
        });
        const chk = document.getElementById('chk-arrows');
        chk.addEventListener('change', () => {
          appState.showFlowArrows = chk.checked;
          syncSceneToState(true);
        });
        const chkMoveXray = document.getElementById('chk-movement-xray');
        if (chkMoveXray) {
          chkMoveXray.addEventListener('change', () => {
            appState.movementXrayIce = chkMoveXray.checked;
            syncSceneToState(true);
          });
        }
      } else if (sec.id === 'erosion') {
        const abrasiePhotoSrc = getPhotoSrc('abrasie', 'img/abrasie-praktijk.jpg');
        const abrasiePhotoCaption =
          'Gletsjerkrassen en diepe schuursporen (abrasie) in harde rots, uitgeslepen door vastgevroren stenen onderin een bewegende gletsjer.';
        secControls.innerHTML = `
          <div class="control-box">
            <div class="control-row">
              <span class="control-label">Vergelijkingsmodus (VOOR / NA)</span>
            </div>
            <div class="toggle-btn-group">
              <button id="btn-split-on" class="seg-btn ${appState.splitScreenActive ? 'active' : ''}">Split-screen V vs U</button>
              <button id="btn-split-off" class="seg-btn ${!appState.splitScreenActive ? 'active' : ''}">Volledig 3D beeld</button>
            </div>
            <div class="control-row" style="margin-top:4px;">
              <span class="control-label">Erosie-voortgang (U-dal)</span>
              <span id="val-erosion" class="control-val">${Math.round(appState.erosionProgress * 100)}%</span>
            </div>
            <input id="slider-erosion" class="sim-slider" type="range" min="0" max="1" step="0.01" value="${appState.erosionProgress}" />
            <div class="slider-ticks"><span>V-dal (0%)</span><span>Overgang</span><span>Breed U-dal (100%)</span></div>
            <label class="checkbox-row">
              <span>Halfdoorzichtig ijs (abrasie &amp; plucking)</span>
              <input id="chk-erosion-xray" type="checkbox" ${appState.erosionXrayIce ? 'checked' : ''} />
            </label>
          </div>
          <figure class="real-photo-card">
            <div class="real-photo-header">
              <span class="control-label">In het echt &middot; Abrasie</span>
              <button type="button" id="btn-abrasie-photo-zoom" class="real-photo-zoom-hint">Vergroot</button>
            </div>
            <button type="button" id="btn-abrasie-photo" class="real-photo-btn" title="Klik om de abrasiefoto te vergroten">
              <img src="${abrasiePhotoSrc}" alt="Echte foto van gletsjerkrassen (abrasie) op gladgeschuurde rots" />
            </button>
            <figcaption class="real-photo-caption">${abrasiePhotoCaption}</figcaption>
          </figure>
        `;
        const openAbrasiePhoto = () =>
          openPhotoLightbox(
            abrasiePhotoSrc,
            'In het echt: abrasie en gletsjerkrassen op gladgeschuurde rots',
            abrasiePhotoCaption
          );
        const btnAbr = document.getElementById('btn-abrasie-photo');
        const btnAbrZoom = document.getElementById('btn-abrasie-photo-zoom');
        if (btnAbr) btnAbr.addEventListener('click', openAbrasiePhoto);
        if (btnAbrZoom) btnAbrZoom.addEventListener('click', openAbrasiePhoto);
        document.getElementById('btn-split-on').addEventListener('click', () => {
          appState.splitScreenActive = true;
          appState.erosionProgress = 1.0;
          renderSectionControls();
          syncSceneToState(true);
        });
        document.getElementById('btn-split-off').addEventListener('click', () => {
          appState.splitScreenActive = false;
          renderSectionControls();
          syncSceneToState(true);
        });
        const sl = document.getElementById('slider-erosion');
        sl.addEventListener('input', () => {
          appState.erosionProgress = parseFloat(sl.value);
          document.getElementById('val-erosion').textContent = `${Math.round(appState.erosionProgress * 100)}%`;
          syncSceneToState(true);
        });
        const chk = document.getElementById('chk-erosion-xray');
        chk.addEventListener('change', () => {
          appState.erosionXrayIce = chk.checked;
          syncSceneToState(true);
        });
      } else if (sec.id === 'moraines') {
        secControls.innerHTML = `
          <div class="control-box">
            <label class="checkbox-row">
              <span>Halfdoorzichtig ijs (grondmorene zien)</span>
              <input id="chk-moraine-xray" type="checkbox" ${appState.moraineXrayIce ? 'checked' : ''} />
            </label>
          </div>
        `;
        const chk = document.getElementById('chk-moraine-xray');
        chk.addEventListener('change', () => {
          appState.moraineXrayIce = chk.checked;
          syncSceneToState(true);
        });
      } else if (sec.id === 'meltwater') {
        secControls.innerHTML = `
          <div class="control-box">
            <label class="checkbox-row">
              <span>Opengewerkte gletsjertong (cutaway)</span>
              <input id="chk-melt-cut" type="checkbox" ${appState.meltwaterCutaway ? 'checked' : ''} />
            </label>
            <button id="btn-dive-tunnel" class="seg-btn active" style="margin-top:2px;">
              Vlieg in de gletsjerpoort &rarr;
            </button>
          </div>
        `;
        const chk = document.getElementById('chk-melt-cut');
        chk.addEventListener('change', () => {
          appState.meltwaterCutaway = chk.checked;
          syncSceneToState(true);
        });
        document.getElementById('btn-dive-tunnel').addEventListener('click', () => {
          // Turn off side cutaway when diving straight into the Gletsjerpoort so the full 360° ice cavern arch surrounds the viewer
          if (appState.meltwaterCutaway) {
            appState.meltwaterCutaway = false;
            if (chk) chk.checked = false;
            syncSceneToState(true);
          }
          const z = 47;
          const cx = GS.Terrain.valleyCenterX(z);
          const y = GS.Terrain.getTerrainHeight(cx, z, 1.0) + 3.2;
          const tCx = GS.Terrain.valleyCenterX(22);
          const tY = GS.Terrain.getTerrainHeight(tCx, 22, 1.0) + 2.2;
          camCtrl.flyTo([cx + 0.6, y, z], [tCx, tY, 22], 1.15);
        });
      } else if (sec.id === 'seasons') {
        const s = appState.seasonState;
        secControls.innerHTML = `
          <div class="control-box">
            <div class="control-row">
              <span class="control-label">Jaarcyclus (seizoenen)</span>
              <span id="val-season-month" class="control-val">${s.monthName} &middot; ${s.seasonName}</span>
            </div>
            <input id="slider-season-month" class="sim-slider" type="range" min="0" max="11.9" step="0.05" value="${appState.seasonMonth.toFixed(2)}" />
            <div class="slider-ticks"><span>Winter</span><span>Lente</span><span>Zomer</span><span>Herfst</span></div>
            <div id="season-phase-lbl" class="phase-caption">${s.phaseLabel} &middot; lengte ${s.lengthKm.toFixed(1).replace('.', ',')} km</div>
            <div class="toggle-btn-group">
              <button type="button" class="seg-btn season-pick-btn ${s.seasonId === 'winter' ? 'active' : ''}" data-season-month="0.5" data-season-id="winter">Winter (Jan)</button>
              <button type="button" class="seg-btn season-pick-btn ${s.seasonId === 'spring' ? 'active' : ''}" data-season-month="3.5" data-season-id="spring">Lente (Apr)</button>
              <button type="button" class="seg-btn season-pick-btn ${s.seasonId === 'summer' ? 'active-warm' : ''}" data-season-month="6.5" data-season-id="summer">Zomer (Jul)</button>
              <button type="button" class="seg-btn season-pick-btn ${s.seasonId === 'autumn' ? 'active-warm' : ''}" data-season-month="9.5" data-season-id="autumn">Herfst (Okt)</button>
            </div>
            <label class="checkbox-row" style="margin-top:2px;">
              <span>Jaarcyclus automatisch afspelen</span>
              <input id="chk-season-auto" type="checkbox" ${appState.seasonAutoPlay ? 'checked' : ''} />
            </label>
          </div>
        `;
        const sl = document.getElementById('slider-season-month');
        const vl = document.getElementById('val-season-month');
        const pl = document.getElementById('season-phase-lbl');
        const chkAuto = document.getElementById('chk-season-auto');
        function refreshSeasonButtons() {
          const curId = appState.seasonState.seasonId;
          secControls.querySelectorAll('.season-pick-btn').forEach((b) => {
            const id = b.dataset.seasonId;
            b.classList.toggle('active', id === curId && (id === 'winter' || id === 'spring'));
            b.classList.toggle('active-warm', id === curId && (id === 'summer' || id === 'autumn'));
          });
        }
        sl.addEventListener('input', () => {
          appState.seasonAutoPlay = false;
          if (chkAuto) chkAuto.checked = false;
          appState.seasonMonth = parseFloat(sl.value);
          syncSceneToState(false);
          const st = appState.seasonState;
          if (vl) vl.textContent = `${st.monthName} · ${st.seasonName}`;
          if (pl) pl.textContent = `${st.phaseLabel} · lengte ${st.lengthKm.toFixed(1).replace('.', ',')} km`;
          refreshSeasonButtons();
        });
        secControls.querySelectorAll('.season-pick-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            appState.seasonAutoPlay = false;
            if (chkAuto) chkAuto.checked = false;
            appState.seasonMonth = parseFloat(btn.dataset.seasonMonth);
            syncSceneToState(true);
            const st = appState.seasonState;
            if (sl) sl.value = String(appState.seasonMonth);
            if (vl) vl.textContent = `${st.monthName} · ${st.seasonName}`;
            if (pl) pl.textContent = `${st.phaseLabel} · lengte ${st.lengthKm.toFixed(1).replace('.', ',')} km`;
            refreshSeasonButtons();
          });
        });
        chkAuto.addEventListener('change', () => {
          appState.seasonAutoPlay = chkAuto.checked;
        });
      } else if (sec.id === 'retreat') {
        const c = appState.retreatClimate;
        const retreatPhotoSrc = getPhotoSrc('retreat', 'img/terugtrekking-praktijk.jpg');
        const retreatPhotoCaption =
          'Links: een dikke gletsjertong met gletsjerpoort en smeltwaterrivier (let op de wandelaar rechtsonder voor schaal). Rechts: hetzelfde dal na sterke terugtrekking, met kale rotsbodem en een kleine ijsrest.';
        const lakePhotoSrc = getPhotoSrc('gletsjermeer', 'img/gletsjermeer-praktijk.jpg');
        const lakePhotoCaption =
          'Door al het puin en sediment krijgt het meer een melkachtige kleur.';
        secControls.innerHTML = `
          <div class="control-box">
            <div class="control-row">
              <span class="control-label">Klimaatverandering-tijdlijn</span>
              <span id="val-year" class="control-val">${c.year}</span>
            </div>
            <input id="slider-year" class="sim-slider" type="range" min="1850" max="2100" step="1" value="${appState.retreatYear}" />
            <div class="slider-ticks"><span>1850</span><span>1950</span><span>2025</span><span>2100</span></div>
            <div id="retreat-phase-lbl" class="phase-caption">${c.phaseLabel}</div>
            <div class="control-row" style="margin-top:3px;">
              <span class="control-label">Klimaatscenario</span>
            </div>
            <div class="toggle-btn-group">
              <button id="btn-scen-mod" class="seg-btn ${appState.retreatScenario === 'moderate' ? 'active' : ''}">Parijs (+1,5 °C)</button>
              <button id="btn-scen-high" class="seg-btn ${appState.retreatScenario === 'high' ? 'active-warm' : ''}">Hoge uitstoot (+3,5 °C)</button>
            </div>
          </div>
          <figure class="real-photo-card">
            <div class="real-photo-header">
              <span class="control-label">In het echt &middot; Voor &amp; na</span>
              <button type="button" id="btn-retreat-photo-zoom" class="real-photo-zoom-hint">Vergroot</button>
            </div>
            <button type="button" id="btn-retreat-photo" class="real-photo-btn" title="Klik om de praktijkfoto te vergroten">
              <img src="${retreatPhotoSrc}" alt="Voor- en nafoto van een terugtrekkende gletsjer in de Alpen" />
            </button>
            <figcaption class="real-photo-caption">${retreatPhotoCaption}</figcaption>
          </figure>
          <figure class="real-photo-card">
            <div class="real-photo-header">
              <span class="control-label">In het echt &middot; Gletsjermeer</span>
              <button type="button" id="btn-lake-photo-zoom" class="real-photo-zoom-hint">Vergroot</button>
            </div>
            <button type="button" id="btn-lake-photo" class="real-photo-btn" title="Klik om de gletsjermeerfoto te vergroten">
              <img src="${lakePhotoSrc}" alt="Echte foto van een proglaciaal gletsjermeer voor een Alpiene gletsjer" />
            </button>
            <figcaption class="real-photo-caption">${lakePhotoCaption}</figcaption>
          </figure>
        `;
        const openRetreatPhoto = () =>
          openPhotoLightbox(
            retreatPhotoSrc,
            'In het echt: terugtrekking van een Alpiene gletsjer (voor & na)',
            retreatPhotoCaption
          );
        const openLakePhoto = () =>
          openPhotoLightbox(
            lakePhotoSrc,
            'In het echt: proglaciaal gletsjermeer voor een terugtrekkende gletsjer',
            lakePhotoCaption
          );
        const btnPhoto = document.getElementById('btn-retreat-photo');
        const btnPhotoZoom = document.getElementById('btn-retreat-photo-zoom');
        if (btnPhoto) btnPhoto.addEventListener('click', openRetreatPhoto);
        if (btnPhotoZoom) btnPhotoZoom.addEventListener('click', openRetreatPhoto);
        const btnLake = document.getElementById('btn-lake-photo');
        const btnLakeZoom = document.getElementById('btn-lake-photo-zoom');
        if (btnLake) btnLake.addEventListener('click', openLakePhoto);
        if (btnLakeZoom) btnLakeZoom.addEventListener('click', openLakePhoto);
        const sl = document.getElementById('slider-year');
        sl.addEventListener('input', () => {
          appState.retreatAutoPlay = false;
          appState.retreatYear = parseFloat(sl.value);
          syncSceneToState(true);
          const vl = document.getElementById('val-year');
          const pl = document.getElementById('retreat-phase-lbl');
          if (vl) vl.textContent = String(Math.round(appState.retreatYear));
          if (pl) pl.textContent = appState.retreatClimate.phaseLabel;
        });
        document.getElementById('btn-scen-mod').addEventListener('click', () => {
          appState.retreatScenario = 'moderate';
          renderSectionControls();
          syncSceneToState(true);
        });
        document.getElementById('btn-scen-high').addEventListener('click', () => {
          appState.retreatScenario = 'high';
          renderSectionControls();
          syncSceneToState(true);
        });
      }
    }

    function updateLegendDOM(sec) {
      if (!sec.legend || !sec.legend.length) {
        secLegend.classList.add('hidden');
        return;
      }
      secLegend.classList.remove('hidden');
      secLegend.innerHTML =
        `<div class="legend-title">Legenda</div>` +
        sec.legend
          .map(
            (item) => `
          <div class="legend-item">
            <span class="legend-swatch" style="background:${item.color};"></span>
            <span>${item.label}</span>
          </div>`
          )
          .join('');
    }

    // --- SYNCHRONIZE ALL 3D SUBSYSTEMS TO CURRENT SECTION & PARAMETERS ---
    function syncSceneToState(forceRebuild) {
      const sec = sections[appState.currentSectionIndex];

      // Default atmospheric colors (crisp cold alpine sky)
      let skyTop = 0x164b8a;
      let skyHor = 0xc5dff5;
      let fogCol = 0xbad5ec;
      let sunWarmth = 0xfff7e6;
      let sunPos = [82, 108, 72];
      let snowVisible = false;
      let snowOpacity = 0.0;

      // Reset seasonal & lake clipping overrides for non-matching sections
      seasonSys.setVisible(false);
      meltwaterSys.setFlowIntensity(1.0);
      meltwaterSys.setSnoutZ(null);
      meltwaterSys.setLakeClipZ(null);
      glacierSys.configure({
        seasonSnowlineZ: null,
        seasonSnowCover: null,
        flowSpeedMult: 1.0
      });

      // Cross-section clipping
      terrainSys.setCrossSection(appState.crossSectionActive);
      moraineSys.setCrossSection(appState.crossSectionActive);

      // Split screen only active in Section 4 when toggled on
      const splitOn = sec.id === 'erosion' && appState.splitScreenActive;
      splitOverlay.classList.toggle('hidden', !splitOn);
      splitOverlay.setAttribute('aria-hidden', String(!splitOn));
      if (!splitOn) {
        terrainSys.setSplitModePass(false);
      }

      if (sec.id === 'pre-glacial') {
        terrainSys.updateTerrain(0.0, 44.0, false, forceRebuild);
        terrainSys.setHangdalVisuals(0.0, 0.0);
        terrainSys.setPreGlacialRiverVisible(true);
        glacierSys.configure({
          visible: false,
          timeDrivenFlow: false,
          crossSectionActive: appState.crossSectionActive,
          firnCutawayActive: false,
          meltwaterCutawayActive: false
        });
        erosionSys.setVisible(false);
        moraineSys.setVisible(false);
        meltwaterSys.setVisible(false);
        retreatSys.setVisible(false);
      } else if (sec.id === 'formation') {
        const f = appState.formationProgress;
        const lenT = lerp(0.06, 0.72, Math.pow(f, 1.35));
        const eroT = f * 0.25;
        terrainSys.updateTerrain(eroT, lerp(36, 26, f), true, forceRebuild);
        terrainSys.setHangdalVisuals(f * 0.55, 0.0);
        terrainSys.setPreGlacialRiverVisible(false);
        glacierSys.configure({
          visible: true,
          erosionT: eroT,
          formationT: f,
          lengthT: lenT,
          crevasseAmt: 0.15,
          tunnelOpen: false,
          timeDrivenFlow: false,
          crossSectionActive: appState.crossSectionActive,
          firnCutawayActive: appState.firnCutaway,
          meltwaterCutawayActive: false,
          semiTransparent: false,
          showArrows: false
        });
        erosionSys.setVisible(false);
        moraineSys.setVisible(false);
        meltwaterSys.setVisible(false);
        retreatSys.setVisible(false);
        snowVisible = true;
        snowOpacity = 0.88;
        skyTop = 0x29486d;
        skyHor = 0xb8cde0;
        fogCol = 0xb3c7db;
      } else if (sec.id === 'movement') {
        const moveProg = clamp(appState.movementYears / 50.0, 0, 1);
        const moveEroT = GS.Glacier.getMovementErosionT(appState.movementYears);
        const moveLenT = GS.Glacier.getMovementLengthT(appState.movementYears);
        terrainSys.updateTerrain(moveEroT, 31.0, true, forceRebuild);
        terrainSys.setHangdalVisuals(lerp(0.55, 0.95, moveProg), lerp(0.18, 0.55, moveProg));
        terrainSys.setPreGlacialRiverVisible(false);
        glacierSys.configure({
          visible: true,
          erosionT: moveEroT,
          formationT: 1.0,
          lengthT: moveLenT,
          crevasseAmt: 1.0,
          tunnelOpen: false,
          timeDrivenFlow: true,
          movementYears: appState.movementYears,
          crossSectionActive: appState.crossSectionActive,
          firnCutawayActive: false,
          meltwaterCutawayActive: false,
          semiTransparent: appState.movementXrayIce,
          showArrows: appState.showFlowArrows
        });
        erosionSys.setVisible(true);
        moraineSys.setVisible(false);
        meltwaterSys.setVisible(false);
        retreatSys.setVisible(false);
        snowVisible = true;
        snowOpacity = 0.28;
      } else if (sec.id === 'erosion') {
        const eroT = appState.erosionProgress;
        terrainSys.updateTerrain(eroT, 34.0, true, forceRebuild);
        terrainSys.setHangdalVisuals(0.92 * eroT, 0.78 * eroT);
        terrainSys.setPreGlacialRiverVisible(false);
        glacierSys.configure({
          visible: true,
          erosionT: eroT,
          formationT: 1.0,
          lengthT: 0.96,
          crevasseAmt: 0.65,
          tunnelOpen: false,
          timeDrivenFlow: false,
          crossSectionActive: appState.crossSectionActive,
          firnCutawayActive: false,
          meltwaterCutawayActive: false,
          semiTransparent: appState.erosionXrayIce || !appState.splitScreenActive,
          showArrows: false
        });
        erosionSys.setVisible(true);
        moraineSys.setVisible(false);
        meltwaterSys.setVisible(false);
        retreatSys.setVisible(false);
      } else if (sec.id === 'moraines') {
        terrainSys.updateTerrain(1.0, 35.0, true, forceRebuild);
        terrainSys.setHangdalVisuals(0.92, 0.65);
        terrainSys.setPreGlacialRiverVisible(false);
        glacierSys.configure({
          visible: true,
          erosionT: 1.0,
          formationT: 1.0,
          lengthT: 0.985,
          crevasseAmt: 0.5,
          tunnelOpen: true,
          timeDrivenFlow: false,
          crossSectionActive: appState.crossSectionActive,
          firnCutawayActive: false,
          meltwaterCutawayActive: false,
          semiTransparent: appState.moraineXrayIce,
          showArrows: false
        });
        erosionSys.setVisible(false);
        moraineSys.setVisible(true);
        meltwaterSys.setVisible(true);
        meltwaterSys.setTunnelVisible(true, false);
        retreatSys.setVisible(false);
      } else if (sec.id === 'meltwater') {
        terrainSys.updateTerrain(1.0, 36.0, true, forceRebuild);
        terrainSys.setHangdalVisuals(0.86, 0.95);
        terrainSys.setPreGlacialRiverVisible(false);
        glacierSys.configure({
          visible: true,
          erosionT: 1.0,
          formationT: 1.0,
          lengthT: 0.985,
          crevasseAmt: 0.45,
          tunnelOpen: true,
          timeDrivenFlow: false,
          crossSectionActive: appState.crossSectionActive,
          firnCutawayActive: false,
          meltwaterCutawayActive: appState.meltwaterCutaway,
          semiTransparent: false,
          showArrows: false
        });
        erosionSys.setVisible(false);
        moraineSys.setVisible(true);
        meltwaterSys.setVisible(true);
        meltwaterSys.setTunnelVisible(true, appState.meltwaterCutaway);
        retreatSys.setVisible(false);
      } else if (sec.id === 'seasons') {
        const s = GS.Seasons.evaluateSeasonState(appState.seasonMonth);
        appState.seasonState = s;
        terrainSys.updateTerrain(1.0, s.snowlineY, true, forceRebuild);
        terrainSys.setHangdalVisuals(lerp(0.75, 1.0, s.snowCover), s.meltFlow);
        terrainSys.setPreGlacialRiverVisible(false);
        glacierSys.configure({
          visible: true,
          erosionT: 1.0,
          formationT: s.formationT,
          lengthT: s.lengthT,
          crevasseAmt: s.crevasseAmt,
          tunnelOpen: true,
          timeDrivenFlow: false,
          seasonSnowlineZ: s.snowlineZ,
          seasonSnowCover: s.snowCover,
          flowSpeedMult: s.flowSpeedMult,
          crossSectionActive: appState.crossSectionActive,
          firnCutawayActive: false,
          meltwaterCutawayActive: false,
          semiTransparent: false,
          showArrows: false
        });
        erosionSys.setVisible(false);
        moraineSys.setVisible(true);
        meltwaterSys.setVisible(true);
        meltwaterSys.setTunnelVisible(true, false);
        meltwaterSys.setFlowIntensity(s.meltFlow);
        meltwaterSys.setSnoutZ(s.snoutZ);
        retreatSys.setVisible(false);
        seasonSys.setVisible(true);
        seasonSys.updateSeasonVisuals(s);

        skyTop = s.skyTop;
        skyHor = s.skyHor;
        fogCol = s.fogCol;
        sunWarmth = s.sunWarmth;
        sunPos = s.sunPos;
        snowVisible = s.snowfallOpacity > 0.05;
        snowOpacity = s.snowfallOpacity;
      } else if (sec.id === 'retreat') {
        const c = GS.Retreat.evaluateClimateState(appState.retreatYear, appState.retreatScenario);
        appState.retreatClimate = c;
        terrainSys.updateTerrain(1.0, c.snowlineY, c.lengthT > 0.12, forceRebuild);
        terrainSys.setHangdalVisuals(c.lengthT * 0.92, clamp(0.42 + (1.0 - c.lengthT) * 0.58, 0.35, 1.0));
        terrainSys.setPreGlacialRiverVisible(false);
        glacierSys.configure({
          visible: c.lengthT > 0.02,
          erosionT: 1.0,
          formationT: clamp(0.28 + c.lengthT * 0.72, 0.12, 1.0),
          lengthT: c.lengthT,
          crevasseAmt: 0.5 * c.lengthT,
          tunnelOpen: c.lengthT > 0.88,
          timeDrivenFlow: false,
          crossSectionActive: appState.crossSectionActive,
          firnCutawayActive: false,
          meltwaterCutawayActive: false,
          semiTransparent: false,
          showArrows: false
        });
        erosionSys.setVisible(false);
        moraineSys.setVisible(true);
        meltwaterSys.setVisible(true);
        meltwaterSys.setTunnelVisible(c.lengthT > 0.88, false);
        meltwaterSys.setSnoutZ(c.snoutZ);
        // Clip the river stream inside the proglacial lake so the waterfall feeds cleanly into the river at the breach!
        meltwaterSys.setLakeClipZ(c.lakeFill > 0.05 ? 43.2 : null);
        retreatSys.setVisible(true);
        retreatSys.updateLake(c);

        // Subtle warming atmosphere shift as climate heats up (zero per-frame Color allocations)
        const warmT = clamp(c.tempC / 3.8, 0, 1);
        skyTop = _scratchCol.copy(_retreatColTopA).lerp(_retreatColTopB, warmT).getHex();
        skyHor = _scratchCol.copy(_retreatColHorA).lerp(_retreatColHorB, warmT * 0.7).getHex();
        fogCol = skyHor;
        sunWarmth = _scratchCol.copy(_retreatColSunA).lerp(_retreatColSunB, warmT * 0.75).getHex();
      }

      skyUniforms.topColor.value.setHex(skyTop);
      skyUniforms.horizonColor.value.setHex(skyHor);
      scene.fog.color.setHex(fogCol);
      sunLight.color.setHex(sunWarmth);
      sunLight.position.set(sunPos[0], sunPos[1], sunPos[2]);
      snowPoints.visible = snowVisible;
      snowMat.opacity = snowOpacity;

      updateMetricsDOM();
    }

    // --- SECTION SWITCHING ---
    function goToSection(idx, skipCameraFly) {
      idx = clamp(idx, 0, sections.length - 1);
      appState.currentSectionIndex = idx;
      const sec = sections[idx];

      // Reset section-specific auto-play rhythms nicely when entering
      if (sec.id === 'formation') {
        appState.formationProgress = 0.14;
        appState.formationAutoPlay = true;
      } else if (sec.id === 'movement') {
        appState.movementYears = 0;
        appState.movementAutoPlay = true;
        appState.movementLoopHold = 0;
      } else if (sec.id === 'seasons') {
        appState.seasonMonth = 0.5;
        appState.seasonAutoPlay = true;
        appState.seasonState = GS.Seasons.evaluateSeasonState(0.5);
      } else if (sec.id === 'retreat') {
        appState.retreatYear = 1850;
        appState.retreatAutoPlay = true;
      }

      // Update Nav Pills
      document.querySelectorAll('.sec-pill').forEach((p, i) => {
        p.classList.toggle('active', i === idx);
      });

      secBadge.textContent = `Sectie ${sec.num} / ${sections.length}`;
      secTitle.textContent = sec.title;
      secDesc.textContent = sec.description;
      btnPrev.disabled = idx === 0;
      btnNext.disabled = idx === sections.length - 1;
      btnNext.textContent = idx === sections.length - 1 ? 'Voltooid ✓' : 'Volgende →';

      updateLegendDOM(sec);
      renderSectionControls();
      syncSceneToState(true);
      hotspotMgr.setHotspots(sec.hotspots);

      if (!skipCameraFly) {
        camCtrl.flyTo(sec.cameraPos, sec.cameraTarget, 1.15);
      }
    }

    // --- GLOBAL UI EVENT BINDINGS ---
    btnPrev.addEventListener('click', () => goToSection(appState.currentSectionIndex - 1));
    btnNext.addEventListener('click', () => goToSection(appState.currentSectionIndex + 1));

    btnPlayPause.addEventListener('click', () => {
      appState.isPlaying = !appState.isPlaying;
      iconPause.classList.toggle('hidden', !appState.isPlaying);
      iconPlay.classList.toggle('hidden', appState.isPlaying);
      lblPlayPause.textContent = appState.isPlaying ? 'Pauze' : 'Speel';
      btnPlayPause.classList.toggle('active', !appState.isPlaying);
    });

    btnCrossSection.addEventListener('click', () => {
      appState.crossSectionActive = !appState.crossSectionActive;
      btnCrossSection.classList.toggle('active', appState.crossSectionActive);
      syncSceneToState(true);
      if (appState.crossSectionActive) {
        camCtrl.flyTo([78, 28, 12], [0, 12, -8], 1.15);
      }
    });

    btnToggleHotspots.addEventListener('click', () => {
      const next = !hotspotMgr.isVisible();
      hotspotMgr.setVisible(next);
      btnToggleHotspots.classList.toggle('active', next);
    });

    btnCollapsePanel.addEventListener('click', () => {
      infoPanel.classList.add('collapsed');
      btnReopenPanel.classList.remove('hidden');
    });
    btnReopenPanel.addEventListener('click', () => {
      infoPanel.classList.remove('collapsed');
      btnReopenPanel.classList.add('hidden');
    });

    // Camera Mode Buttons
    document.querySelectorAll('.cam-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        camCtrl.setMode(btn.dataset.camMode);
      });
    });

    // Camera Standpoint Presets (Above, Beside, Underneath Glacier, Reset)
    document.querySelectorAll('.cam-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.preset;
        const sec = sections[appState.currentSectionIndex];
        if (preset === 'overview') {
          camCtrl.flyTo([0, 108, 92], [0, 14, -10], 1.15);
        } else if (preset === 'side') {
          camCtrl.flyTo([118, 54, 34], [-6, 14, -4], 1.15);
        } else if (preset === 'underneath') {
          // Ensure tunnel is open & full arch is intact so the user sees directly beneath the glacier ice vault!
          if (!glacierSys.state.visible) {
            goToSection(5, true);
          }
          appState.meltwaterCutaway = false;
          const chkMelt = document.getElementById('chk-melt-cut');
          if (chkMelt) chkMelt.checked = false;
          glacierSys.configure({ tunnelOpen: true, meltwaterCutawayActive: false });
          meltwaterSys.setVisible(true);
          meltwaterSys.setTunnelVisible(true, false);
          const z = 46;
          const cx = GS.Terrain.valleyCenterX(z);
          const y = GS.Terrain.getTerrainHeight(cx, z, terrainSys.getCurrentErosion()) + 3.1;
          const tCx = GS.Terrain.valleyCenterX(20);
          const tY = GS.Terrain.getTerrainHeight(tCx, 20, terrainSys.getCurrentErosion()) + 2.1;
          camCtrl.flyTo([cx + 0.5, y, z], [tCx, tY, 20], 1.2);
        } else if (preset === 'reset') {
          camCtrl.flyTo(sec.cameraPos, sec.cameraTarget, 1.05);
        }
      });
    });

    document.getElementById('btn-zoom-in').addEventListener('click', () => camCtrl.zoomBy(0.8));
    document.getElementById('btn-zoom-out').addEventListener('click', () => camCtrl.zoomBy(1.25));

    // --- INTERACTIVE SPLIT-SCREEN DIVIDER DRAG & KEYBOARD ---
    let draggingSplit = false;
    function setSplitRatio(r) {
      appState.splitRatio = clamp(r, 0.08, 0.92);
      const pct = (appState.splitRatio * 100).toFixed(2);
      splitDivider.style.left = `${pct}%`;
      splitDivider.setAttribute('aria-valuenow', String(Math.round(appState.splitRatio * 100)));
    }
    splitDivider.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      draggingSplit = true;
      splitDivider.setPointerCapture(e.pointerId);
    });
    window.addEventListener('pointermove', (e) => {
      if (!draggingSplit) return;
      setSplitRatio(e.clientX / window.innerWidth);
    });
    window.addEventListener('pointerup', () => {
      draggingSplit = false;
    });
    splitDivider.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') setSplitRatio(appState.splitRatio - 0.03);
      if (e.key === 'ArrowRight') setSplitRatio(appState.splitRatio + 0.03);
    });
    setSplitRatio(0.5);

    // Resize Handler
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // --- ANIMATE SNOWFALL ---
    function animateSnow(dt) {
      if (!snowPoints.visible || !appState.isPlaying) return;
      const pos = snowGeo.attributes.position;
      for (let i = 0; i < snowCount; i++) {
        let y = pos.getY(i) - snowSpeeds[i] * dt;
        let x = pos.getX(i) + Math.sin(y * 0.09 + i) * dt * 1.4;
        if (y < 6) {
          y = 95;
          x = (N.rand() - 0.5) * 145;
        }
        pos.setXY(i, x, y);
      }
      pos.needsUpdate = true;
    }

    // --- MAIN 60FPS RENDER LOOP ---
    const clock = new THREE.Clock();

    function animate() {
      requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      const sec = sections[appState.currentSectionIndex];

      // Auto-animate Section 2 (Thousands of years of snowfall -> Firn -> Ice)
      if (appState.isPlaying && sec.id === 'formation' && appState.formationAutoPlay) {
        appState.formationProgress += dt * 0.062;
        if (appState.formationProgress >= 1.0) {
          appState.formationProgress = 1.0;
          appState.formationAutoPlay = false;
        }
        const sl = document.getElementById('slider-formation');
        const vl = document.getElementById('val-formation');
        if (sl) sl.value = String(appState.formationProgress);
        if (vl) vl.textContent = `${Math.round(appState.formationProgress * 10000).toLocaleString('nl-NL')} jr`;
        syncSceneToState(false);
      }

      // Auto-animate Section 3 (Glacier Movement over 0..50 jaar)
      if (appState.isPlaying && sec.id === 'movement' && appState.movementAutoPlay) {
        if (appState.movementYears >= 50.0) {
          if (appState.movementLoop) {
            appState.movementLoopHold += dt;
            if (appState.movementLoopHold >= 1.8) {
              appState.movementYears = 0;
              appState.movementLoopHold = 0;
            }
          } else {
            appState.movementAutoPlay = false;
          }
        } else {
          appState.movementYears = Math.min(50.0, appState.movementYears + dt * 3.1);
        }
        const sl = document.getElementById('slider-movement-years');
        const vl = document.getElementById('val-movement-years');
        const pl = document.getElementById('movement-phase-lbl');
        if (sl) sl.value = String(appState.movementYears);
        if (vl) vl.textContent = `${appState.movementYears.toFixed(1).replace('.', ',')} jaar`;
        if (pl) pl.textContent = getMovementPhaseLabel(appState.movementYears);
        syncSceneToState(false);
      }

      // Auto-animate Section 7 (Seasonal annual cycle: Winter -> Lente -> Zomer -> Herfst)
      if (appState.isPlaying && sec.id === 'seasons' && appState.seasonAutoPlay) {
        appState.seasonMonth = (appState.seasonMonth + dt * 0.92) % 12.0;
        syncSceneToState(false);
        const st = appState.seasonState;
        const sl = document.getElementById('slider-season-month');
        const vl = document.getElementById('val-season-month');
        const pl = document.getElementById('season-phase-lbl');
        if (sl) sl.value = String(appState.seasonMonth.toFixed(2));
        if (vl) vl.textContent = `${st.monthName} · ${st.seasonName}`;
        if (pl) pl.textContent = `${st.phaseLabel} · lengte ${st.lengthKm.toFixed(1).replace('.', ',')} km`;
        secControls.querySelectorAll('.season-pick-btn').forEach((b) => {
          const id = b.dataset.seasonId;
          b.classList.toggle('active', id === st.seasonId && (id === 'winter' || id === 'spring'));
          b.classList.toggle('active-warm', id === st.seasonId && (id === 'summer' || id === 'autumn'));
        });
      }

      // Auto-animate Section 8 (Climate change timeline 1850 -> 2100)
      if (appState.isPlaying && sec.id === 'retreat' && appState.retreatAutoPlay) {
        appState.retreatYear += dt * 14.0;
        if (appState.retreatYear >= 2100) {
          appState.retreatYear = 2100;
          appState.retreatAutoPlay = false;
        }
        const sl = document.getElementById('slider-year');
        const vl = document.getElementById('val-year');
        const pl = document.getElementById('retreat-phase-lbl');
        if (sl) sl.value = String(Math.round(appState.retreatYear));
        if (vl) vl.textContent = String(Math.round(appState.retreatYear));
        syncSceneToState(false);
        if (pl) pl.textContent = appState.retreatClimate.phaseLabel;
      }

      // Update camera & all 3D subsystems
      camCtrl.update(dt);
      terrainSys.animate(dt);
      glacierSys.animate(dt, appState.isPlaying);
      if (sec.id === 'movement') {
        const moveEroT = GS.Glacier.getMovementErosionT(appState.movementYears);
        const moveLenT = GS.Glacier.getMovementLengthT(appState.movementYears);
        const moveSnoutZ = lerp(-48.0, 34.5, moveLenT);
        erosionSys.animate(dt, appState.isPlaying, moveEroT, moveSnoutZ - 1.5);
      } else {
        erosionSys.animate(dt, appState.isPlaying, appState.erosionProgress, 34.0);
      }
      moraineSys.animate(dt, appState.isPlaying, sec.id === 'moraines');
      meltwaterSys.animate(dt, appState.isPlaying);
      retreatSys.animate(dt, appState.isPlaying);
      animateSnow(dt);

      // Render: Dual-Pass WebGL Scissor Split-Screen in Section 4 OR Standard Full Viewport
      const w = window.innerWidth;
      const h = window.innerHeight;
      const splitOn = sec.id === 'erosion' && appState.splitScreenActive;

      if (splitOn) {
        const splitPx = Math.floor(w * appState.splitRatio);
        renderer.setScissorTest(true);

        // LEFT PASS: VOOR (Pre-glacial V-dal with river, no glacier)
        renderer.setViewport(0, 0, w, h);
        renderer.setScissor(0, 0, splitPx, h);
        terrainSys.setSplitModePass(true);
        const prevGlacVis = glacierSys.group.visible;
        const prevEroVis = erosionSys.group.visible;
        glacierSys.group.visible = false;
        erosionSys.group.visible = false;
        renderer.render(scene, camera);

        // RIGHT PASS: NA (Eroded U-dal with glacier & active abrasion/plucking)
        renderer.setScissor(splitPx, 0, w - splitPx, h);
        terrainSys.setSplitModePass(false);
        glacierSys.group.visible = prevGlacVis;
        erosionSys.group.visible = prevEroVis;
        renderer.render(scene, camera);

        renderer.setScissorTest(false);
      } else {
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, w, h);
        renderer.render(scene, camera);
      }

      // Project 3D Dutch Hotspots
      hotspotMgr.update(w, h);
    }

    // Initialize Section 1 & Hide Loading Screen
    goToSection(0, true);
    camCtrl.flyTo(sections[0].cameraPos, sections[0].cameraTarget, 0.01);
    animate();

    setTimeout(() => {
      const loader = document.getElementById('loading-screen');
      if (loader) {
        loader.classList.add('fade-out');
        setTimeout(() => loader.remove(), 500);
      }
    }, 350);
  }

  window.addEventListener('DOMContentLoaded', initApp);
})(window.GlacierSim);
