/* ==========================================================================
   Meneer Sijs — H1 Australië & Kaartvaardigheden (Interactieve Oefenmodule)
   Volledig gelijkgetrokken met alle 41 opgaven van De Geo H1 Australië:
   - Ronde 1: Coördinaten-jacht (21 opgaven · Volledige set / Oefentoets 9 / Bron W20 16)
   - Ronde 2: 2A Liniaal & Schaalstok (3) · 2B Kaartonderdelen (4) · 2C Schaalniveaus (5)
   - Ronde 3: 3A Natuur vs. Ingericht (6) · 3B Bevolkingsdichtheid & -spreiding (2)
   ========================================================================== */

(function () {
  'use strict';

  const DATA = window.AUSTRALIE_H1_DATA;
  if (!DATA) return;

  // --------------------------------------------------------------------------
  // Hulpfuncties: deterministisch schudden, normalisatie, projecties, Haversine
  // --------------------------------------------------------------------------
  function seededShuffle(seedStr, arr) {
    const out = arr.slice();
    let h = 2166136261 >>> 0;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    let x = h || 123456789;
    function nextRand() {
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      return (x >>> 0) / 4294967296;
    }
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(nextRand() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function normalizeText(str) {
    return String(str || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ');
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function projWorld(lon, lat) {
    return [((lon + 180) / 360) * 1000, ((90 - lat) / 180) * 500];
  }

  function unprojWorld(x, y) {
    const lon = Math.max(-180, Math.min(180, (x / 1000) * 360 - 180));
    const lat = Math.max(-70, Math.min(90, 90 - (y / 500) * 180));
    return [lon, lat];
  }

  // Aspect-gecorrigeerde Australië-projectie (0..1000 x 0..840)
  const AUS_LON_MIN = 108;
  const AUS_LON_SPAN = 52;
  const AUS_LAT_MAX = -7;
  const AUS_LAT_SPAN = 39;
  const AUS_W = 1000;
  const AUS_H = 840;

  function projAus(lon, lat) {
    return [
      ((lon - AUS_LON_MIN) / AUS_LON_SPAN) * AUS_W,
      ((AUS_LAT_MAX - lat) / AUS_LAT_SPAN) * AUS_H
    ];
  }

  function unprojAus(x, y) {
    return [
      AUS_LON_MIN + (x / AUS_W) * AUS_LON_SPAN,
      AUS_LAT_MAX - (y / AUS_H) * AUS_LAT_SPAN
    ];
  }

  const AUS_WORLD_TRANSFORM = 'scale(6.9230769, 7.7538462) translate(-800, -269.4444444)';

  function haversineKm(lon1, lat1, lon2, lat2) {
    const R = 6371;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function formatCoords(lat, lon) {
    const latAbs = Math.round(Math.abs(lat));
    const lonAbs = Math.round(Math.abs(lon));
    const latH = lat >= 0 ? 'N.B.' : 'Z.B.';
    const lonH = lon >= 0 ? 'O.L.' : 'W.L.';
    return `${latAbs}° ${latH} ${lonAbs}° ${lonH}`;
  }

  function getCountryPathsMarkup(filterSet) {
    const list = window.GEO_COUNTRIES_ISO || [];
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (filterSet && !filterSet.has(c.iso3)) continue;
      out.push(`<path d="${c.d}" data-iso="${c.iso3}" />`);
    }
    return out.join('');
  }

  const WORLD_BORDERS_MARKUP = getCountryPathsMarkup(null);
  const POLAR_BORDERS_MARKUP = getCountryPathsMarkup(new Set(['GRL', 'ATA']));
  const AUS_NEIGHBOR_BORDERS = getCountryPathsMarkup(new Set(['AUS', 'IDN', 'PNG', 'TLS', 'NZL', 'SLB', 'VUT', 'NCL']));

  function getAusStateBordersMarkup() {
    const lines = [
      [[129, -14.8], [129, -31.7]],
      [[129, -26.0], [138, -26.0]],
      [[138, -16.8], [138, -26.0]],
      [[138, -26.0], [141, -26.0], [141, -38.05]],
      [[141, -29.0], [149.0, -29.0], [153.55, -28.16]],
      [[141, -34.0], [144.8, -36.05], [147.2, -36.0], [149.95, -37.5]]
    ];
    return lines
      .map((pts) => {
        const d = pts
          .map((p, idx) => {
            const [x, y] = projAus(p[0], p[1]);
            return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join('');
        return `<path d="${d}" fill="none" stroke="rgba(250,249,245,0.58)" stroke-width="1.5" stroke-dasharray="6 5" />`;
      })
      .join('');
  }

  const AUS_STATE_BORDERS = getAusStateBordersMarkup();

  // --------------------------------------------------------------------------
  // Applicatiestatus (in-memory per sessie)
  // --------------------------------------------------------------------------
  const state = {
    tab: 'start',           // 'start' | 'ronde1' | 'ronde2' | 'ronde3' | 'samenvatting'
    r1Filter: 'all',        // 'all' | 'toets' | 'w20'
    r1Index: 0,
    r1Region: 'world',
    r1Hints: {},            // taskId -> 0 | 1 | 2
    r1Drafts: {},           // taskId -> { latDeg, latHemi, lonDeg, lonHemi, warn }
    r2Sub: '2a',            // '2a' | '2b' | '2c'
    r2aIndex: 0,
    r2aHintOpen: false,
    r2bIndex: 0,
    r2bHintOpen: false,
    r2bWrongClicks: {},     // taskId -> { count, lastClickedLabel }
    r2cInsightHint: false,
    r3Sub: '3a',            // '3a' | '3b'
    r3bRegion: 'oostkust',
    r3bHints: {},
    ruler: {
      a: projAus(124.0, -24.5),
      b: projAus(142.0, -28.5),
      nextClickSlot: 'a'
    },
    results: {},            // taskId -> { correct, partial, points, status, title, message, meta }
    sortPlaced: {},         // cardId -> { bucket, corrected }
    sortFeedback: null
  };

  // Ondersteunt URL-parameters (?ronde=1 / ?view=round1&q=2 / ?sub=2a|ruler|parts|levels|sort|population)
  (function applyUrlParams() {
    try {
      const p = new URLSearchParams(window.location.search);
      const v = (p.get('ronde') || p.get('view') || p.get('tab') || '').toLowerCase();
      if (v === '1' || v === 'ronde1' || v === 'round1') state.tab = 'ronde1';
      else if (v === '2' || v === 'ronde2' || v === 'round2') state.tab = 'ronde2';
      else if (v === '3' || v === 'ronde3' || v === 'round3') state.tab = 'ronde3';
      else if (v === 'samenvatting' || v === 'summary') state.tab = 'samenvatting';

      const sub = (p.get('sub') || '').toLowerCase();
      if (sub === '2a' || sub === 'ruler') { state.tab = 'ronde2'; state.r2Sub = '2a'; }
      else if (sub === '2b' || sub === 'parts') { state.tab = 'ronde2'; state.r2Sub = '2b'; }
      else if (sub === '2c' || sub === 'levels') { state.tab = 'ronde2'; state.r2Sub = '2c'; }
      else if (sub === '3a' || sub === 'sort') { state.tab = 'ronde3'; state.r3Sub = '3a'; }
      else if (sub === '3b' || sub === 'population') { state.tab = 'ronde3'; state.r3Sub = '3b'; }

      const q = p.get('q');
      if (q !== null && !Number.isNaN(Number(q))) {
        const idx = Math.max(0, Math.min(DATA.ROUND1_TASKS.length - 1, Number(q)));
        state.r1Index = idx;
      }
    } catch (_) {
      // negeer
    }
  })();

  // --------------------------------------------------------------------------
  // Score- & voortgangsberekening
  // --------------------------------------------------------------------------
  function getAllTaskIds() {
    const ids = [];
    DATA.ROUND1_TASKS.forEach((t) => ids.push(t.id));
    DATA.ROUND2_RULER.forEach((t) => ids.push(t.id));
    DATA.ROUND2_PARTS.forEach((t) => ids.push(t.id));
    DATA.ROUND2_LEVELS.cards.forEach((t) => ids.push(t.id));
    ids.push(DATA.ROUND2_LEVELS.insight.id);
    DATA.ROUND3_SORT.forEach((t) => ids.push(t.id));
    DATA.ROUND3_POP.questions.forEach((t) => ids.push(t.id));
    return ids;
  }

  const ALL_TASK_IDS = getAllTaskIds();

  function countDone(ids) {
    return ids.reduce((acc, id) => acc + (state.results[id] ? 1 : 0), 0);
  }

  function countCorrect(ids) {
    return ids.reduce((acc, id) => acc + (state.results[id] && state.results[id].correct ? 1 : 0), 0);
  }

  function getStats() {
    let score = 0;
    let correct = 0;
    let attempted = 0;
    ALL_TASK_IDS.forEach((id) => {
      const r = state.results[id];
      if (!r) return;
      attempted += 1;
      if (r.correct) correct += 1;
      score += r.points || 0;
    });

    const r1Ids = DATA.ROUND1_TASKS.map((t) => t.id);
    const r2aIds = DATA.ROUND2_RULER.map((t) => t.id);
    const r2bIds = DATA.ROUND2_PARTS.map((t) => t.id);
    const r2cIds = [...DATA.ROUND2_LEVELS.cards.map((t) => t.id), DATA.ROUND2_LEVELS.insight.id];
    const r2Ids = [...r2aIds, ...r2bIds, ...r2cIds];
    const r3aIds = DATA.ROUND3_SORT.map((t) => t.id);
    const r3bIds = DATA.ROUND3_POP.questions.map((t) => t.id);
    const r3Ids = [...r3aIds, ...r3bIds];

    return {
      score,
      correct,
      attempted,
      total: ALL_TASK_IDS.length,
      pct: Math.round((attempted / ALL_TASK_IDS.length) * 100),
      r1: { done: countDone(r1Ids), correct: countCorrect(r1Ids), total: r1Ids.length },
      r2: { done: countDone(r2Ids), correct: countCorrect(r2Ids), total: r2Ids.length },
      r2a: { done: countDone(r2aIds), total: r2aIds.length },
      r2b: { done: countDone(r2bIds), total: r2bIds.length },
      r2c: { done: countDone(r2cIds), total: r2cIds.length },
      r3: { done: countDone(r3Ids), correct: countCorrect(r3Ids), total: r3Ids.length },
      r3a: { done: countDone(r3aIds), total: r3aIds.length },
      r3b: { done: countDone(r3bIds), total: r3bIds.length }
    };
  }

  function getConceptProgress(conceptId) {
    const taskIds = [];
    DATA.ROUND1_TASKS.forEach((t) => { if (t.concept === conceptId) taskIds.push(t.id); });
    DATA.ROUND2_RULER.forEach((t) => { if (t.concept === conceptId) taskIds.push(t.id); });
    DATA.ROUND2_PARTS.forEach((t) => { if (t.concept === conceptId) taskIds.push(t.id); });
    DATA.ROUND2_LEVELS.cards.forEach((t) => { if (t.concept === conceptId) taskIds.push(t.id); });
    if (DATA.ROUND2_LEVELS.insight.concept === conceptId) taskIds.push(DATA.ROUND2_LEVELS.insight.id);
    DATA.ROUND3_SORT.forEach((t) => { if (t.concept === conceptId) taskIds.push(t.id); });
    DATA.ROUND3_POP.questions.forEach((t) => { if (t.concept === conceptId) taskIds.push(t.id); });

    const correct = countCorrect(taskIds);
    const attempted = countDone(taskIds);
    const pct = taskIds.length ? Math.round((correct / taskIds.length) * 100) : 0;
    return { done: correct, attempted, total: taskIds.length, pct };
  }

  function recordResult(taskId, resultObj) {
    state.results[taskId] = resultObj;
    updateHeaderUI();
  }

  function getFilteredR1Tasks() {
    return DATA.ROUND1_TASKS.filter((t) => t.sets.includes(state.r1Filter));
  }

  // --------------------------------------------------------------------------
  // Navigatiebalk & live tellers
  // --------------------------------------------------------------------------
  function updateHeaderUI() {
    const st = getStats();
    const scoreEl = document.getElementById('aus-score-val');
    const correctEl = document.getElementById('aus-correct-val');
    const fillEl = document.getElementById('aus-progress-fill');
    const labelEl = document.getElementById('aus-progress-label');
    const navEl = document.getElementById('aus-round-nav');

    if (scoreEl) scoreEl.textContent = `${st.score} pt`;
    if (correctEl) correctEl.textContent = `${st.correct} / ${st.attempted}`;
    if (fillEl) fillEl.style.width = `${st.pct}%`;
    if (labelEl) labelEl.textContent = `${st.pct}% klaar (${st.attempted} / ${st.total})`;

    if (navEl) {
      const tabs = [
        { id: 'start', label: 'Start' },
        { id: 'ronde1', label: '1. Coördinaten-jacht', done: st.r1.done, total: st.r1.total },
        { id: 'ronde2', label: '2. Schaal & Kaart', done: st.r2.done, total: st.r2.total },
        { id: 'ronde3', label: '3. Landschap & Bevolking', done: st.r3.done, total: st.r3.total },
        { id: 'samenvatting', label: 'Samenvatting' }
      ];
      navEl.innerHTML = tabs
        .map((t) => {
          const active = state.tab === t.id ? 'is-active' : '';
          const badge =
            typeof t.total === 'number'
              ? `<span class="aus-tab-count ${t.done === t.total ? 'is-done' : ''}">${t.done}/${t.total}</span>`
              : '';
          return `<button type="button" class="aus-tab-btn ${active}" data-nav-tab="${t.id}" aria-pressed="${state.tab === t.id}">${t.label}${badge}</button>`;
        })
        .join('');

      navEl.querySelectorAll('[data-nav-tab]').forEach((btn) => {
        btn.addEventListener('click', () => goToTab(btn.dataset.navTab));
      });
    }
  }

  function goToTab(tabId, subTab) {
    state.tab = tabId;
    if (tabId === 'ronde1') {
      const list = getFilteredR1Tasks();
      if (state.r1Index >= list.length) state.r1Index = 0;
    }
    if (tabId === 'ronde2' && subTab) state.r2Sub = subTab;
    if (tabId === 'ronde3' && subTab) state.r3Sub = subTab;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // --------------------------------------------------------------------------
  // Mini-atlas SVG van Australië (Startscherm)
  // --------------------------------------------------------------------------
  function renderHeroAustraliaSvg() {
    const [cx, cy] = projAus(149.13, -35.28);
    const [sx, sy] = projAus(151.21, -33.87);
    const [px, py] = projAus(115.86, -31.95);
    const [dx, dy] = projAus(130.84, -12.46);
    const [ax, ay] = projAus(133.88, -23.70);

    const gridLines = [];
    for (let lon = 110; lon <= 155; lon += 10) {
      const [gx] = projAus(lon, -10);
      gridLines.push(`<line x1="${gx.toFixed(1)}" y1="0" x2="${gx.toFixed(1)}" y2="${AUS_H}" stroke="rgba(232,222,201,0.16)" stroke-width="1" />`);
    }
    for (let lat = -10; lat >= -40; lat -= 10) {
      const [, gy] = projAus(110, lat);
      gridLines.push(`<line x1="0" y1="${gy.toFixed(1)}" x2="${AUS_W}" y2="${gy.toFixed(1)}" stroke="rgba(232,222,201,0.16)" stroke-width="1" />`);
    }

    return `
      <svg viewBox="0 0 ${AUS_W} ${AUS_H}" role="img" aria-label="Overzichtskaart van Australië met Canberra en grote steden">
        <defs>
          <clipPath id="hero-aus-land-clip">${AUS_NEIGHBOR_BORDERS}</clipPath>
        </defs>
        <g transform="${AUS_WORLD_TRANSFORM}">
          <image href="assets/maps/world-ocean-osm.png" x="0" y="0" width="1000" height="500" preserveAspectRatio="none" />
          <image href="assets/maps/world-relief-osm.png" x="0" y="0" width="1000" height="500" preserveAspectRatio="none" clip-path="url(#hero-aus-land-clip)" />
          <g fill="none" stroke="rgba(18,38,52,0.55)" stroke-width="0.22">${AUS_NEIGHBOR_BORDERS}</g>
        </g>
        ${gridLines.join('')}
        ${AUS_STATE_BORDERS}
        <g font-family="IBM Plex Sans, sans-serif" font-size="23" font-weight="600" fill="#FAF9F5" stroke="#0D1C27" stroke-width="4" paint-order="stroke">
          <circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="6" fill="#E8DEC9" stroke="#0D1C27" stroke-width="2" />
          <text x="${(dx + 12).toFixed(1)}" y="${(dy + 6).toFixed(1)}">Darwin</text>
          <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="6" fill="#E8DEC9" stroke="#0D1C27" stroke-width="2" />
          <text x="${(px - 12).toFixed(1)}" y="${(py + 6).toFixed(1)}" text-anchor="end">Perth</text>
          <circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="6" fill="#E8DEC9" stroke="#0D1C27" stroke-width="2" />
          <text x="${(ax + 12).toFixed(1)}" y="${(ay + 6).toFixed(1)}">Alice Springs</text>
          <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="6" fill="#E8DEC9" stroke="#0D1C27" stroke-width="2" />
          <text x="${(sx + 12).toFixed(1)}" y="${(sy - 8).toFixed(1)}">Sydney</text>
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="10" fill="#D96B59" stroke="#FAF9F5" stroke-width="3" />
          <text x="${(cx - 14).toFixed(1)}" y="${(cy + 28).toFixed(1)}" text-anchor="end" fill="#FDE6D2">★ Canberra</text>
        </g>
      </svg>
    `;
  }

  // --------------------------------------------------------------------------
  // VIEW 0: START-TAB
  // --------------------------------------------------------------------------
  function renderStart(root) {
    const st = getStats();
    root.innerHTML = `
      <div class="aus-container">
        <section class="aus-card aus-hero-card" aria-labelledby="aus-hero-h">
          <div>
            <span class="aus-kicker">DE GEO · 1 HAVO/VWO · HOOFDSTUK 1</span>
            <h1 class="aus-hero-title" id="aus-hero-h">Ontdek Australië &amp; word meester in kaartvaardigheden</h1>
            <p class="aus-hero-lead">
              Oefen stap voor stap alle vaardigheden van Hoofdstuk 1: wereldcoördinaten opzoeken en aflezen (inclusief alle opgaven uit Bron W20 en de oefentoets), afstanden meten met een interactieve liniaal, kaartonderdelen aanwijzen, schaalniveaus herkennen en de landschappen &amp; bevolking van Australië begrijpen.
            </p>
            <div class="aus-hero-actions">
              <button type="button" class="aus-btn aus-btn-primary" id="btn-start-r1">
                ${st.r1.done > 0 ? 'Verder met Ronde 1 →' : 'Start Ronde 1: Coördinaten-jacht →'}
              </button>
              <button type="button" class="aus-btn aus-btn-secondary" id="btn-start-summary">
                Bekijk voortgang &amp; samenvatting
              </button>
            </div>
          </div>

          <figure class="aus-hero-map-card">
            ${renderHeroAustraliaSvg()}
            <figcaption class="aus-hero-map-caption">
              <span>36° Z.B. 149° O.L. · Canberra</span>
              <span>OSM / Natural Earth</span>
            </figcaption>
          </figure>
        </section>

        <section class="aus-rounds-grid" aria-label="Overzicht van de drie rondes">
          <article class="aus-card aus-round-card">
            <div>
              <div class="aus-round-card-head">
                <span class="aus-round-num">Ronde 1</span>
                <span class="aus-round-pill ${st.r1.done === st.r1.total ? 'is-complete' : ''}">${st.r1.done} / ${st.r1.total}</span>
              </div>
              <h2 class="aus-round-title">Coördinaten-jacht</h2>
              <p class="aus-round-desc">
                Speur met het gradennet over de wereldkaart. Oefen met nulmeridiaan, parallel, alle 9 oefentoetsvragen en alle 16 steden uit Bron W20.
              </p>
              <div class="aus-tag-list">
                <span class="aus-mini-tag">N.B. / Z.B.</span>
                <span class="aus-mini-tag">O.L. / W.L.</span>
                <span class="aus-mini-tag">Bron W20 (16)</span>
                <span class="aus-mini-tag">Oefentoets (9)</span>
              </div>
            </div>
            <button type="button" class="aus-btn aus-btn-primary" data-jump-round="ronde1">
              ${st.r1.done > 0 ? 'Ga verder met Ronde 1 →' : 'Start Ronde 1 →'}
            </button>
          </article>

          <article class="aus-card aus-round-card">
            <div>
              <div class="aus-round-card-head">
                <span class="aus-round-num">Ronde 2</span>
                <span class="aus-round-pill ${st.r2.done === st.r2.total ? 'is-complete' : ''}">${st.r2.done} / ${st.r2.total}</span>
              </div>
              <h2 class="aus-round-title">Schaal, Kaart &amp; Schaalniveaus</h2>
              <p class="aus-round-desc">
                Sleep de liniaal over Australië om afstanden in kilometers te berekenen, wijs de vier kaartonderdelen aan en koppel schaalniveaus.
              </p>
              <div class="aus-tag-list">
                <span class="aus-mini-tag">2A Liniaal (3)</span>
                <span class="aus-mini-tag">2B Kaartonderdelen (4)</span>
                <span class="aus-mini-tag">2C Schaalniveaus (5)</span>
              </div>
            </div>
            <button type="button" class="aus-btn aus-btn-primary" data-jump-round="ronde2">
              ${st.r2.done > 0 ? 'Ga verder met Ronde 2 →' : 'Start Ronde 2 →'}
            </button>
          </article>

          <article class="aus-card aus-round-card">
            <div>
              <div class="aus-round-card-head">
                <span class="aus-round-num">Ronde 3</span>
                <span class="aus-round-pill ${st.r3.done === st.r3.total ? 'is-complete' : ''}">${st.r3.done} / ${st.r3.total}</span>
              </div>
              <h2 class="aus-round-title">Landschap &amp; Bevolking</h2>
              <p class="aus-round-desc">
                Sorteer Australische landschappen in natuur- of ingericht landschap en onderzoek waarom bijna iedereen aan de kust woont.
              </p>
              <div class="aus-tag-list">
                <span class="aus-mini-tag">3A Natuur vs. Ingericht (6)</span>
                <span class="aus-mini-tag">3B Dichtheid &amp; spreiding (2)</span>
              </div>
            </div>
            <button type="button" class="aus-btn aus-btn-primary" data-jump-round="ronde3">
              ${st.r3.done > 0 ? 'Ga verder met Ronde 3 →' : 'Start Ronde 3 →'}
            </button>
          </article>
        </section>

        <section class="aus-card aus-concepts-strip" aria-label="Begrippen die je oefent">
          <span class="aus-concepts-strip-title">Begrippen die je in deze module oefent</span>
          <div class="aus-concepts-chips">
            <span class="aus-concept-chip">Nulmeridiaan &amp; parallel</span>
            <span class="aus-concept-chip">N.B. / Z.B. &amp; O.L. / W.L.</span>
            <span class="aus-concept-chip">Schaal &amp; schaalstok</span>
            <span class="aus-concept-chip">Titel, legenda &amp; noordpijl</span>
            <span class="aus-concept-chip">Lokaal · Regionaal · Nationaal · Mondiaal</span>
            <span class="aus-concept-chip">Natuur- vs. ingericht landschap</span>
            <span class="aus-concept-chip">Bevolkingsdichtheid &amp; -spreiding</span>
          </div>
        </section>
      </div>
    `;

    root.querySelector('#btn-start-r1').addEventListener('click', () => goToTab('ronde1'));
    root.querySelector('#btn-start-summary').addEventListener('click', () => goToTab('samenvatting'));
    root.querySelectorAll('[data-jump-round]').forEach((btn) => {
      btn.addEventListener('click', () => goToTab(btn.dataset.jumpRound));
    });
  }

  // --------------------------------------------------------------------------
  // VIEW 1: RONDE 1 — COÖRDINATEN-JACHT (21 opgaven, originele pastel-atlaskaart)
  // --------------------------------------------------------------------------
  const R1_SVG_W = 1120;
  const R1_SVG_H = 520;
  const R1_MAP_X = 56;
  const R1_MAP_Y = 30;
  const R1_MAP_W = 1008;
  const R1_MAP_H = 460;

  function worldToR1Svg(lon, lat, regionObj) {
    const [vx, vy, vw, vh] = regionObj.vb;
    const [wx, wy] = projWorld(lon, lat);
    return [R1_MAP_X + (wx - vx) * (R1_MAP_W / vw), R1_MAP_Y + (wy - vy) * (R1_MAP_H / vh)];
  }

  function r1SvgToWorld(px, py, regionObj) {
    const [vx, vy, vw, vh] = regionObj.vb;
    const wx = vx + (px - R1_MAP_X) / (R1_MAP_W / vw);
    const wy = vy + (py - R1_MAP_Y) / (R1_MAP_H / vh);
    return unprojWorld(wx, wy);
  }

  function buildWorldSvgMarkup(task, res, regionObj, hintLevel) {
    const [vx, vy, vw, vh] = regionObj.vb;
    const sx = R1_MAP_W / vw;
    const sy = R1_MAP_H / vh;
    const tx = R1_MAP_X - vx * sx;
    const ty = R1_MAP_Y - vy * sy;

    const lonStep = regionObj.lonStep;
    const latStep = regionObj.latStep;
    const gridLines = [];
    const marginLabels = [];
    const refBadges = [];

    const highlightParallels = task.highlightLine && task.highlightLine.type === 'parallels';
    const highlightPrime = task.highlightLine && task.highlightLine.type === 'lon' && task.highlightLine.value === 0;

    // Lengtegraden
    for (let lon = -180; lon <= 180; lon += lonStep) {
      const [px] = worldToR1Svg(lon, 0, regionObj);
      if (px < R1_MAP_X - 1 || px > R1_MAP_X + R1_MAP_W + 1) continue;
      const isPrime = lon === 0;

      if (px > R1_MAP_X + 1 && px < R1_MAP_X + R1_MAP_W - 1) {
        if (isPrime) {
          gridLines.push(
            `<line x1="${px.toFixed(1)}" y1="${R1_MAP_Y}" x2="${px.toFixed(1)}" y2="${R1_MAP_Y + R1_MAP_H}" stroke="#1F7A63" stroke-width="${highlightPrime ? '3.6' : '2.2'}" />`
          );
          refBadges.push(`
            <g transform="translate(${(px + 8).toFixed(1)}, ${R1_MAP_Y + 8})">
              <rect x="0" y="0" width="106" height="19" rx="9.5" fill="rgba(255,255,255,0.92)" stroke="#74B49F" stroke-width="1" />
              <text x="53" y="13" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-size="10.5" font-weight="700" fill="#186652">Nulmeridiaan (0°)</text>
            </g>
          `);
        } else {
          gridLines.push(
            `<line x1="${px.toFixed(1)}" y1="${R1_MAP_Y}" x2="${px.toFixed(1)}" y2="${R1_MAP_Y + R1_MAP_H}" stroke="#8FA9BE" stroke-width="0.85" stroke-dasharray="3 3" opacity="0.85" />`
          );
        }
      }

      const lbl = lon === 0 ? '0°' : Math.abs(lon) === 180 ? '180°' : `${Math.abs(lon)}°${lon > 0 ? 'OL' : 'WL'}`;
      const fillCol = isPrime ? '#186652' : '#43535E';
      const fw = isPrime ? '700' : '600';
      marginLabels.push(`<text x="${px.toFixed(1)}" y="19" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="${fw}" fill="${fillCol}">${lbl}</text>`);
      marginLabels.push(`<text x="${px.toFixed(1)}" y="${R1_SVG_H - 9}" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="${fw}" fill="${fillCol}">${lbl}</text>`);
    }

    // Breedtegraden
    for (let lat = -80; lat <= 80; lat += latStep) {
      const [, py] = worldToR1Svg(0, lat, regionObj);
      if (py < R1_MAP_Y + 2 || py > R1_MAP_Y + R1_MAP_H - 2) continue;
      const isEq = lat === 0;

      if (isEq) {
        gridLines.push(
          `<line x1="${R1_MAP_X}" y1="${py.toFixed(1)}" x2="${R1_MAP_X + R1_MAP_W}" y2="${py.toFixed(1)}" stroke="#C24D3A" stroke-width="2.2" />`
        );
        const eqPillY = py - 23 < R1_MAP_Y + 4 ? py + 5 : py - 23;
        refBadges.push(`
          <g transform="translate(${R1_MAP_X + 8}, ${eqPillY.toFixed(1)})">
            <rect x="0" y="0" width="78" height="19" rx="9.5" fill="rgba(255,255,255,0.92)" stroke="#DDA095" stroke-width="1" />
            <text x="39" y="13" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-size="10.5" font-weight="700" fill="#B53E2C">Evenaar (0°)</text>
          </g>
        `);
      } else {
        gridLines.push(
          `<line x1="${R1_MAP_X}" y1="${py.toFixed(1)}" x2="${R1_MAP_X + R1_MAP_W}" y2="${py.toFixed(1)}" stroke="${highlightParallels ? '#C24D3A' : '#8FA9BE'}" stroke-width="${highlightParallels ? '1.8' : '0.85'}" stroke-dasharray="${highlightParallels ? '6 4' : '3 3'}" opacity="${highlightParallels ? '0.9' : '0.85'}" />`
        );
      }

      const lbl = lat === 0 ? '0°' : `${Math.abs(lat)}°${lat > 0 ? 'NB' : 'ZB'}`;
      const fillCol = isEq ? '#B53E2C' : '#43535E';
      const fw = isEq ? '700' : '600';
      marginLabels.push(`<text x="${R1_MAP_X - 7}" y="${(py + 4).toFixed(1)}" text-anchor="end" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="${fw}" fill="${fillCol}">${lbl}</text>`);
      marginLabels.push(`<text x="${R1_MAP_X + R1_MAP_W + 7}" y="${(py + 4).toFixed(1)}" text-anchor="start" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="${fw}" fill="${fillCol}">${lbl}</text>`);
    }

    // Hint-hulplijnen / halfrond-arcering op de kaart
    let hintOverlay = '';
    if (hintLevel >= 1 && !res) {
      if ((task.kind === 'map-click' || task.kind === 'map-find-city') && typeof task.lat === 'number') {
        const [, hy] = worldToR1Svg(0, task.lat, regionObj);
        if (hy >= R1_MAP_Y && hy <= R1_MAP_Y + R1_MAP_H) {
          hintOverlay += `<line x1="${R1_MAP_X}" y1="${hy.toFixed(1)}" x2="${R1_MAP_X + R1_MAP_W}" y2="${hy.toFixed(1)}" stroke="#0E7C95" stroke-width="2" stroke-dasharray="6 4" />`;
        }
        if (hintLevel >= 2 && typeof task.lon === 'number') {
          const [zeroX, zeroY] = worldToR1Svg(0, 0, regionObj);
          const qx = task.lon >= 0 ? Math.max(R1_MAP_X, zeroX) : R1_MAP_X;
          const qw = task.lon >= 0 ? Math.max(0, R1_MAP_X + R1_MAP_W - qx) : Math.max(0, Math.min(R1_MAP_X + R1_MAP_W, zeroX) - R1_MAP_X);
          const qy = task.lat >= 0 ? R1_MAP_Y : Math.max(R1_MAP_Y, zeroY);
          const qh = task.lat >= 0 ? Math.max(0, Math.min(R1_MAP_Y + R1_MAP_H, zeroY) - R1_MAP_Y) : Math.max(0, R1_MAP_Y + R1_MAP_H - qy);
          hintOverlay += `<rect x="${qx.toFixed(1)}" y="${qy.toFixed(1)}" width="${qw.toFixed(1)}" height="${qh.toFixed(1)}" fill="rgba(21,115,71,0.12)" stroke="#157347" stroke-width="1.2" stroke-dasharray="5 4" />`;
        }
      } else if ((task.kind === 'read-input' || task.kind === 'read-mc') && typeof task.lat === 'number') {
        const [hx, hy] = worldToR1Svg(task.lon, task.lat, regionObj);
        hintOverlay += `<line x1="${R1_MAP_X}" y1="${hy.toFixed(1)}" x2="${R1_MAP_X + R1_MAP_W}" y2="${hy.toFixed(1)}" stroke="#0E7C95" stroke-width="1.8" stroke-dasharray="5 4" />`;
        hintOverlay += `<line x1="${hx.toFixed(1)}" y1="${R1_MAP_Y}" x2="${hx.toFixed(1)}" y2="${R1_MAP_Y + R1_MAP_H}" stroke="#0E7C95" stroke-width="1.8" stroke-dasharray="5 4" />`;
      }
    }

    // Pins, kandidaat-steden & resultaat-overlays
    let pinsMarkup = '';

    // 1) Kandidaat-pinnen voor map-find-city (Bangkok, Brasília, Cairo, Parijs)
    if (task.kind === 'map-find-city' && Array.isArray(task.candidates)) {
      task.candidates.forEach((cand) => {
        const [cx, cy] = worldToR1Svg(cand.lon, cand.lat, regionObj);
        const isChosen = res && res.meta && res.meta.chosenName === cand.name;
        let fill = '#0F5143';
        if (res) {
          if (cand.correct) fill = '#157347';
          else if (isChosen) fill = '#B42318';
          else fill = '#6E7F8A';
        }
        const dx = cand.labelDx || 10;
        const dy = cand.labelDy || 14;
        const anchor = dx < 0 ? 'end' : 'start';
        pinsMarkup += `
          <g class="aus-cand-pin" data-cand-pin="${escHtml(cand.name)}" transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)})" role="button" tabindex="0" aria-label="Kies ${escHtml(cand.name)}">
            <circle cx="0" cy="0" r="14" fill="transparent" />
            <circle class="aus-cand-dot" cx="0" cy="0" r="${res && cand.correct ? 7.5 : 6}" fill="${fill}" stroke="#FFFFFF" stroke-width="2" />
            <text x="${dx}" y="${dy}" text-anchor="${anchor}" font-family="IBM Plex Sans, sans-serif" font-size="12.5" font-weight="700" fill="${res && cand.correct ? '#0E4F30' : '#142421'}" stroke="rgba(255,255,255,0.92)" stroke-width="3.5" paint-order="stroke">${escHtml(cand.name)}</text>
          </g>
        `;
      });
    }

    // 2) Rode vlag bij read-input / read-mc, of na beantwoording bij map-click
    const showFlag =
      task.kind === 'read-input' ||
      task.kind === 'read-mc' ||
      (task.kind === 'map-click' && res);

    if (showFlag && typeof task.lat === 'number') {
      const targetLat = task.realLat !== undefined ? task.realLat : task.lat;
      const targetLon = task.realLon !== undefined ? task.realLon : task.lon;
      const [ptx, pty] = worldToR1Svg(targetLon, targetLat, regionObj);
      pinsMarkup += `
        <g transform="translate(${ptx.toFixed(1)}, ${pty.toFixed(1)})">
          <circle cx="0" cy="0" r="11" fill="rgba(194, 77, 58, 0.22)" />
          <line x1="0" y1="0" x2="0" y2="-24" stroke="#142421" stroke-width="2.4" stroke-linecap="round" />
          <polygon points="0,-24 18,-17 0,-10" fill="#C24D3A" stroke="#FFFFFF" stroke-width="1.2" />
          <circle cx="0" cy="0" r="4.8" fill="#C24D3A" stroke="#FFFFFF" stroke-width="1.8" />
          ${
            task.place
              ? `<text x="10" y="16" font-family="IBM Plex Sans, sans-serif" font-size="12" font-weight="700" fill="#142421" stroke="rgba(255,255,255,0.92)" stroke-width="3.4" paint-order="stroke">${escHtml(task.place)}</text>`
              : ''
          }
        </g>
      `;
    }

    // 3) Klikmarkering van de leerling bij map-click
    if (task.kind === 'map-click' && res && res.meta && typeof res.meta.clickLon === 'number') {
      const targetLat = task.realLat !== undefined ? task.realLat : task.lat;
      const targetLon = task.realLon !== undefined ? task.realLon : task.lon;
      const [ux, uy] = worldToR1Svg(res.meta.clickLon, res.meta.clickLat, regionObj);
      const [ptx, pty] = worldToR1Svg(targetLon, targetLat, regionObj);
      pinsMarkup += `<line x1="${ux.toFixed(1)}" y1="${uy.toFixed(1)}" x2="${ptx.toFixed(1)}" y2="${pty.toFixed(1)}" stroke="#1F7A63" stroke-width="2" stroke-dasharray="4 3" />`;
      pinsMarkup += `
        <g transform="translate(${ux.toFixed(1)}, ${uy.toFixed(1)})">
          <circle cx="0" cy="0" r="6" fill="${res.correct ? '#157347' : res.partial ? '#C27400' : '#B42318'}" stroke="#FFFFFF" stroke-width="2" />
        </g>
      `;
    }

    const isClickable = task.kind === 'map-click' && !res;
    const borderStrokeW = (0.7 / sx).toFixed(3);

    return `
      <svg id="aus-world-svg" class="aus-world-svg ${isClickable ? 'is-clickable' : ''}" viewBox="0 0 ${R1_SVG_W} ${R1_SVG_H}" role="img" aria-label="Interactieve wereldkaart met gradennet">
        <defs>
          <clipPath id="r1-frame-clip">
            <rect x="${R1_MAP_X}" y="${R1_MAP_Y}" width="${R1_MAP_W}" height="${R1_MAP_H}" />
          </clipPath>
          <clipPath id="r1-world-land-clip">${WORLD_BORDERS_MARKUP}</clipPath>
          <filter id="r1-pastel-atlas" color-interpolation-filters="sRGB">
            <feColorMatrix type="saturate" values="0.48" />
            <feComponentTransfer>
              <feFuncR type="linear" slope="0.72" intercept="0.28" />
              <feFuncG type="linear" slope="0.72" intercept="0.28" />
              <feFuncB type="linear" slope="0.70" intercept="0.27" />
            </feComponentTransfer>
          </filter>
        </defs>

        <rect x="0" y="0" width="${R1_SVG_W}" height="${R1_SVG_H}" fill="#FAFBF9" />

        <g clip-path="url(#r1-frame-clip)">
          <rect x="${R1_MAP_X}" y="${R1_MAP_Y}" width="${R1_MAP_W}" height="${R1_MAP_H}" fill="#D2E6F6" />

          <g transform="translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})">
            <image href="assets/maps/world-ocean-osm.png" x="0" y="0" width="1000" height="500" preserveAspectRatio="none" opacity="0.16" />
            <g fill="#DAE7CF">${WORLD_BORDERS_MARKUP}</g>
            <image href="assets/maps/world-relief-osm.png" x="0" y="0" width="1000" height="500" preserveAspectRatio="none" clip-path="url(#r1-world-land-clip)" filter="url(#r1-pastel-atlas)" opacity="0.88" />
            <g fill="#F4F6F7" opacity="0.82">${POLAR_BORDERS_MARKUP}</g>
            <g fill="none" stroke="#8DA09E" stroke-width="${borderStrokeW}" stroke-linejoin="round">${WORLD_BORDERS_MARKUP}</g>
          </g>

          <g class="aus-graticule">${gridLines.join('')}</g>
          <g class="aus-hint-layer">${hintOverlay}</g>
          <g class="aus-ref-badges">${refBadges.join('')}</g>

          <g id="aus-world-crosshair" style="display:none;pointer-events:none">
            <line id="aus-ch-h" x1="${R1_MAP_X}" y1="0" x2="${R1_MAP_X + R1_MAP_W}" y2="0" stroke="#365A6D" stroke-width="1.15" stroke-dasharray="4 3" opacity="0.85" />
            <line id="aus-ch-v" x1="0" y1="${R1_MAP_Y}" x2="0" y2="${R1_MAP_Y + R1_MAP_H}" stroke="#365A6D" stroke-width="1.15" stroke-dasharray="4 3" opacity="0.85" />
            <circle id="aus-ch-dot" cx="0" cy="0" r="3.4" fill="#2A586B" stroke="#FFFFFF" stroke-width="1.2" />
          </g>

          <g class="aus-world-pins">${pinsMarkup}</g>
        </g>

        <rect x="${R1_MAP_X}" y="${R1_MAP_Y}" width="${R1_MAP_W}" height="${R1_MAP_H}" fill="none" stroke="#89A1B4" stroke-width="1.2" />
        <g class="aus-margin-labels">${marginLabels.join('')}</g>
      </svg>
    `;
  }

  function evaluateMapClick(task, clickLat, clickLon) {
    const targetLat = task.realLat !== undefined ? task.realLat : task.lat;
    const targetLon = task.realLon !== undefined ? task.realLon : task.lon;
    const distKm = Math.round(haversineKm(clickLon, clickLat, targetLon, targetLat));
    const dLat = Math.abs(clickLat - targetLat);
    let dLon = Math.abs(clickLon - targetLon);
    if (dLon > 180) dLon = 360 - dLon;
    const degErr = Math.round(Math.hypot(dLat, dLon));

    const wrongLatHemi = (task.lat > 3 && clickLat < -2) || (task.lat < -3 && clickLat > 2);
    const wrongLonHemi = (task.lon > 4 && clickLon < -3) || (task.lon < -4 && clickLon > 3);

    const placeInfo = `${task.place} (${task.country}) op ${task.coordDisplay}`;

    if (distKm <= 580 || degErr <= 5) {
      return {
        correct: true,
        partial: false,
        points: 100,
        status: 'good',
        title: `Voltreffer! +100 pt`,
        message: `Super! Je klikte vlak bij <strong>${escHtml(placeInfo)}</strong> (afwijking: ${distKm.toLocaleString('nl-NL')} km · ±${degErr}°).`,
        meta: { clickLat, clickLon }
      };
    }
    if (!wrongLatHemi && !wrongLonHemi && (distKm <= 1250 || degErr <= 11)) {
      return {
        correct: true,
        partial: false,
        points: 70,
        status: 'good',
        title: `Heel dichtbij! +70 pt`,
        message: `Goed gevonden! Dit is <strong>${escHtml(placeInfo)}</strong> (afwijking: ${distKm.toLocaleString('nl-NL')} km · ±${degErr}°).`,
        meta: { clickLat, clickLon }
      };
    }
    if (!wrongLatHemi && !wrongLonHemi && (distKm <= 2200 || degErr <= 19)) {
      return {
        correct: false,
        partial: true,
        points: 35,
        status: 'warn',
        title: `In de buurt (+35 pt)`,
        message: `Je zit al op de goede halfronden, maar nog ${distKm.toLocaleString('nl-NL')} km (±${degErr}°) van <strong>${escHtml(placeInfo)}</strong>. Probeer nog iets preciezer te klikken!`,
        meta: { clickLat, clickLon }
      };
    }

    const tips = [];
    if (wrongLatHemi) {
      tips.push(task.lat >= 0 ? 'Let op: N.B. ligt ten noorden (boven) van de evenaar!' : 'Let op: Z.B. ligt ten zuiden (onder) van de evenaar!');
    }
    if (wrongLonHemi) {
      tips.push(task.lon >= 0 ? 'Let op: O.L. ligt ten oosten (rechts) van de nulmeridiaan!' : 'Let op: W.L. ligt ten westen (links) van de nulmeridiaan!');
    }
    return {
      correct: false,
      partial: false,
      points: 0,
      status: 'err',
      title: 'Verkeerde plek… (0 pt)',
      message: `Je zat ${distKm.toLocaleString('nl-NL')} km van <strong>${escHtml(placeInfo)}</strong>. ${tips.join(' ')} Klik op “Opnieuw proberen” en kijk goed naar de graden langs de rand!`,
      meta: { clickLat, clickLon }
    };
  }

  function evaluateReadInput(task, draft) {
    const latNum = Number(draft.latDeg);
    const lonNum = Number(draft.lonDeg);
    const expLatAbs = Math.abs(task.targetLat);
    const expLonAbs = Math.abs(task.targetLon);
    const expLatHemi = task.targetLat >= 0 ? 'NB' : 'ZB';
    const expLonHemi = task.targetLon >= 0 ? 'OL' : 'WL';
    const tol = task.tolDeg || 3;

    const latHemiOk = expLatAbs === 0 ? true : draft.latHemi === expLatHemi;
    const lonHemiOk = expLonAbs === 0 ? true : draft.lonHemi === expLonHemi;
    const dLat = Math.abs(latNum - expLatAbs);
    const dLon = Math.abs(lonNum - expLonAbs);

    if (latHemiOk && lonHemiOk && dLat <= tol && dLon <= tol) {
      return {
        correct: true,
        partial: false,
        points: 100,
        status: 'good',
        title: 'Knap afgelezen! +100 pt',
        message: `Helemaal goed! <strong>${escHtml(task.place)}</strong> (${escHtml(task.country)}) ligt op <strong>${escHtml(task.displayCoords)}</strong>.`,
        meta: Object.assign({}, draft)
      };
    }

    // Check op verwisselde breedte- en lengtegraad
    if (Math.abs(latNum - expLonAbs) <= 4 && Math.abs(lonNum - expLatAbs) <= 4 && Math.abs(expLatAbs - expLonAbs) > 6) {
      return {
        correct: false,
        partial: false,
        points: 0,
        status: 'err',
        title: 'Breedte en lengte omgewisseld! (0 pt)',
        message: `Je noteerde eerst de lengtegraad en toen de breedtegraad. Lees altijd eerst <strong>N.B./Z.B.</strong> (links/rechts langs de rand) en daarna <strong>O.L./W.L.</strong> (boven/onder). Het juiste antwoord is <strong>${escHtml(task.displayCoords)}</strong>.`,
        meta: Object.assign({}, draft)
      };
    }

    if (latHemiOk && lonHemiOk && dLat <= 7 && dLon <= 7) {
      return {
        correct: false,
        partial: true,
        points: 50,
        status: 'warn',
        title: 'Bijna goed! (+50 pt)',
        message: `De halfronden kloppen, maar je graden zitten er net iets naast (verschil: ${Math.round(dLat)}° breedte, ${Math.round(dLon)}° lengte). <strong>${escHtml(task.place)}</strong> ligt op <strong>${escHtml(task.displayCoords)}</strong>.`,
        meta: Object.assign({}, draft)
      };
    }

    const tips = [];
    if (!latHemiOk) tips.push(expLatHemi === 'NB' ? `${task.place} ligt boven de evenaar (N.B.).` : `${task.place} ligt onder de evenaar (Z.B.).`);
    if (!lonHemiOk) tips.push(expLonHemi === 'OL' ? `${task.place} ligt rechts van de nulmeridiaan (O.L.).` : `${task.place} ligt links van de nulmeridiaan (W.L.).`);

    return {
      correct: false,
      partial: false,
      points: 0,
      status: 'err',
      title: 'Nog niet helemaal (0 pt)',
      message: `${tips.join(' ')} Het juiste antwoord voor ${escHtml(task.place)} is <strong>${escHtml(task.displayCoords)}</strong>.`,
      meta: Object.assign({}, draft)
    };
  }

  function renderRound1(root) {
    const tasks = getFilteredR1Tasks();
    if (state.r1Index >= tasks.length) state.r1Index = 0;
    const task = tasks[state.r1Index];
    const res = state.results[task.id] || null;
    const hintLevel = state.r1Hints[task.id] || 0;
    const regionObj = DATA.WORLD_REGIONS.find((r) => r.id === state.r1Region) || DATA.WORLD_REGIONS[0];
    const doneInPreset = tasks.filter((t) => !!state.results[t.id]).length;

    let inputHtml = '';
    if (task.kind === 'concept-input') {
      const val = res && res.meta && res.meta.typed ? res.meta.typed : '';
      inputHtml = `
        <form id="r1-concept-form" class="aus-input-row">
          <input type="text" class="aus-text-input" id="r1-concept-input" placeholder="Typ je antwoord…" value="${escHtml(val)}" autocomplete="off" ${res ? 'disabled' : ''} />
          <button type="submit" class="aus-btn aus-btn-primary" ${res ? 'disabled' : ''}>Controleer</button>
        </form>
      `;
    } else if (task.kind === 'concept-mc' || task.kind === 'read-mc') {
      const opts = seededShuffle(task.id, task.options);
      const letters = ['A', 'B', 'C', 'D'];
      inputHtml = `
        <div class="aus-mc-grid">
          ${opts
            .map((opt, idx) => {
              let cls = '';
              if (res) {
                if (opt.correct) cls = 'is-correct';
                else if (res.meta && res.meta.chosenText === opt.text) cls = 'is-wrong';
              }
              return `
                <button type="button" class="aus-mc-btn ${cls}" data-mc-text="${escHtml(opt.text)}" ${res ? 'disabled' : ''}>
                  <span class="aus-mc-letter">${letters[idx]}</span>
                  <span>${escHtml(opt.text)}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      `;
    } else if (task.kind === 'map-find-city') {
      const cands = seededShuffle(task.id, task.candidates);
      const letters = ['A', 'B', 'C', 'D'];
      inputHtml = `
        <div class="aus-coord-target-pill">${escHtml(task.coordDisplay)}</div>
        <div class="aus-mc-grid">
          ${cands
            .map((c, idx) => {
              let cls = '';
              if (res) {
                if (c.correct) cls = 'is-correct';
                else if (res.meta && res.meta.chosenName === c.name) cls = 'is-wrong';
              }
              return `
                <button type="button" class="aus-mc-btn ${cls}" data-r1-city="${escHtml(c.name)}" ${res ? 'disabled' : ''}>
                  <span class="aus-mc-letter">${letters[idx]}</span>
                  <span><strong>${escHtml(c.name)}</strong> (${escHtml(c.country)})</span>
                </button>
              `;
            })
            .join('')}
        </div>
      `;
    } else if (task.kind === 'map-click') {
      inputHtml = `
        <div class="aus-coord-target-pill">${escHtml(task.coordDisplay)}</div>
        <div class="aus-hint-box" style="background:var(--bg-paper);border-color:var(--border-hairline);color:var(--ink-ocean-soft)">
          Klik direct op de wereldkaart hieronder op de plek van <strong>${escHtml(task.coordDisplay)}</strong>. Gebruik eventueel een zoomknop boven de kaart!
        </div>
      `;
    } else if (task.kind === 'read-input') {
      const draft = state.r1Drafts[task.id] || { latDeg: '', latHemi: '', lonDeg: '', lonHemi: '', warn: '' };
      inputHtml = `
        <form id="r1-read-form">
          <div class="aus-coord-input-grid" style="margin-bottom:10px">
            <div class="aus-coord-field">
              <label for="r1-lat-deg">1. Breedtegraad (N.B. of Z.B.)</label>
              <div class="aus-coord-inline">
                <input type="number" id="r1-lat-deg" min="0" max="90" step="1" placeholder="0–90" value="${escHtml(draft.latDeg)}" ${res ? 'disabled' : ''} />
                <div class="aus-hemi-group">
                  <button type="button" class="aus-hemi-btn ${draft.latHemi === 'NB' ? 'is-selected' : ''}" data-hemi-field="latHemi" data-hemi-val="NB" ${res ? 'disabled' : ''}>N.B.</button>
                  <button type="button" class="aus-hemi-btn ${draft.latHemi === 'ZB' ? 'is-selected' : ''}" data-hemi-field="latHemi" data-hemi-val="ZB" ${res ? 'disabled' : ''}>Z.B.</button>
                </div>
              </div>
            </div>
            <div class="aus-coord-field">
              <label for="r1-lon-deg">2. Lengtegraad (O.L. of W.L.)</label>
              <div class="aus-coord-inline">
                <input type="number" id="r1-lon-deg" min="0" max="180" step="1" placeholder="0–180" value="${escHtml(draft.lonDeg)}" ${res ? 'disabled' : ''} />
                <div class="aus-hemi-group">
                  <button type="button" class="aus-hemi-btn ${draft.lonHemi === 'OL' ? 'is-selected' : ''}" data-hemi-field="lonHemi" data-hemi-val="OL" ${res ? 'disabled' : ''}>O.L.</button>
                  <button type="button" class="aus-hemi-btn ${draft.lonHemi === 'WL' ? 'is-selected' : ''}" data-hemi-field="lonHemi" data-hemi-val="WL" ${res ? 'disabled' : ''}>W.L.</button>
                </div>
              </div>
            </div>
          </div>
          ${draft.warn ? `<div class="aus-feedback is-warn" style="margin-bottom:10px">${escHtml(draft.warn)}</div>` : ''}
          <button type="submit" class="aus-btn aus-btn-primary" ${res ? 'disabled' : ''}>Controleer coördinaten</button>
        </form>
      `;
    }

    const feedbackHtml = res
      ? `
        <div class="aus-feedback is-${res.status}">
          <strong>${escHtml(res.title)}</strong>
          <div>${res.message}</div>
          <div style="margin-top:10px">
            <button type="button" class="aus-btn aus-btn-secondary" id="r1-retry-btn" style="padding:6px 12px;font-size:0.82rem">Opnieuw proberen</button>
          </div>
        </div>
      `
      : '';

    const maxHintLevel = task.kind === 'map-click' || task.kind === 'map-find-city' ? 2 : 1;
    const hintBtnLabel =
      hintLevel === 0
        ? 'Hint tonen'
        : hintLevel < maxHintLevel
        ? 'Extra hint (halfrond)'
        : 'Hint verbergen';

    const hintHtml =
      hintLevel >= 1
        ? `<div class="aus-hint-box"><strong>Hint${hintLevel >= 2 ? ' (inclusief halfrond-vak op de kaart)' : ''}:</strong> ${escHtml(task.hint)}</div>`
        : '';

    root.innerHTML = `
      <div class="aus-container">
        <div class="aus-r1-topbar">
          <div class="aus-chip-group" role="group" aria-label="Kies vragenset">
            <span class="mono-note" style="margin-right:4px">Vragenset:</span>
            <button type="button" class="aus-chip ${state.r1Filter === 'all' ? 'is-active' : ''}" data-r1-filter="all">Volledige set (21)</button>
            <button type="button" class="aus-chip ${state.r1Filter === 'toets' ? 'is-active' : ''}" data-r1-filter="toets">Oefentoets (9)</button>
            <button type="button" class="aus-chip ${state.r1Filter === 'w20' ? 'is-active' : ''}" data-r1-filter="w20">Bron W20 (16)</button>
          </div>
          <div class="mono-note">Opgave ${state.r1Index + 1} van ${tasks.length} · ${doneInPreset}/${tasks.length} gemaakt</div>
        </div>

        <div class="aus-r1-layout">
          <section class="aus-card aus-task-panel">
            <div class="aus-task-meta">
              <span class="aus-task-badge">${escHtml(task.source)}</span>
              <span class="aus-task-counter">${escHtml(task.concept)}</span>
            </div>

            <div class="aus-r1-task-row">
              <div style="display:flex;flex-direction:column;gap:12px">
                <h2 class="aus-task-prompt">${escHtml(task.prompt)}</h2>
                ${task.subprompt ? `<p class="aus-task-subprompt">${escHtml(task.subprompt)}</p>` : ''}
                ${inputHtml}
              </div>
              <div style="display:flex;flex-direction:column;gap:10px">
                ${feedbackHtml}
                ${hintHtml}
              </div>
            </div>

            <div class="aus-task-footer">
              <button type="button" class="aus-btn aus-btn-ghost" id="r1-hint-btn" style="padding:7px 12px;font-size:0.84rem" ${res ? 'disabled' : ''}>
                ${hintBtnLabel}
              </button>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="aus-btn aus-btn-secondary" id="r1-prev-btn" ${state.r1Index === 0 ? 'disabled' : ''}>← Vorige</button>
                <button type="button" class="aus-btn aus-btn-primary" id="r1-next-btn">
                  ${state.r1Index === tasks.length - 1 ? 'Naar Ronde 2 →' : res ? 'Volgende opgave →' : 'Sla even over →'}
                </button>
              </div>
            </div>

            <div class="aus-task-dots" aria-label="Spring naar opgave">
              ${tasks
                .map((t, idx) => {
                  const r = state.results[t.id];
                  const cls = [
                    idx === state.r1Index ? 'is-current' : '',
                    r ? (r.correct ? 'is-correct' : 'is-wrong') : ''
                  ].join(' ');
                  return `<button type="button" class="aus-dot-btn ${cls}" data-r1-goto="${idx}" title="Opgave ${idx + 1}">${idx + 1}</button>`;
                })
                .join('')}
            </div>
          </section>

          <div class="aus-card aus-map-panel">
            <div class="aus-map-toolbar">
              <div class="aus-chip-group" role="group" aria-label="Zoom op werelddeel">
                ${DATA.WORLD_REGIONS.map(
                  (r) =>
                    `<button type="button" class="aus-chip ${state.r1Region === r.id ? 'is-active' : ''}" data-r1-region="${r.id}">${r.label}</button>`
                ).join('')}
              </div>
            </div>

            <div class="aus-svg-stage is-atlas-frame">
              ${buildWorldSvgMarkup(task, res, regionObj, hintLevel)}
            </div>

            <div class="aus-map-legend-bar">
              <div class="aus-legend-items">
                <span class="aus-legend-dot"><span class="aus-swatch-line" style="background:#C24D3A"></span>Evenaar (0° N.B./Z.B.)</span>
                <span class="aus-legend-dot"><span class="aus-swatch-line" style="background:#1F7A63"></span>Nulmeridiaan (0° O.L./W.L.)</span>
              </div>
              <span class="mono-note">Equirectangulaire atlasprojectie · Gradennet langs de randen</span>
            </div>
          </div>
        </div>
      </div>
    `;

    // Vragenset wisselen (reset index & zoom naar Wereld)
    root.querySelectorAll('[data-r1-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.r1Filter = btn.dataset.r1Filter;
        state.r1Index = 0;
        state.r1Region = 'world';
        render();
      });
    });

    // Regio-zoom
    root.querySelectorAll('[data-r1-region]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.r1Region = btn.dataset.r1Region;
        render();
      });
    });

    // 2-staps hint
    root.querySelector('#r1-hint-btn').addEventListener('click', () => {
      const cur = state.r1Hints[task.id] || 0;
      state.r1Hints[task.id] = cur < maxHintLevel ? cur + 1 : 0;
      render();
    });

    // Navigatie
    root.querySelector('#r1-prev-btn').addEventListener('click', () => {
      if (state.r1Index > 0) {
        state.r1Index -= 1;
        state.r1Region = 'world';
        render();
      }
    });

    root.querySelector('#r1-next-btn').addEventListener('click', () => {
      if (state.r1Index < tasks.length - 1) {
        state.r1Index += 1;
        state.r1Region = 'world';
        render();
      } else {
        goToTab('ronde2', '2a');
      }
    });

    root.querySelectorAll('[data-r1-goto]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.r1Index = Number(btn.dataset.r1Goto);
        state.r1Region = 'world';
        render();
      });
    });

    // Opnieuw proberen
    const retryBtn = root.querySelector('#r1-retry-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        delete state.results[task.id];
        delete state.r1Drafts[task.id];
        state.r1Hints[task.id] = 0;
        updateHeaderUI();
        render();
      });
    }

    // Concept-invulvraag (nulmeridiaan)
    const conceptForm = root.querySelector('#r1-concept-form');
    if (conceptForm) {
      conceptForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const raw = (root.querySelector('#r1-concept-input').value || '').trim();
        if (!raw) return;
        const norm = normalizeText(raw);
        const ok = task.accepted.some((a) => normalizeText(a) === norm);
        recordResult(task.id, {
          correct: ok,
          partial: false,
          points: ok ? 100 : 0,
          status: ok ? 'good' : 'err',
          title: ok ? 'Helemaal goed! +100 pt' : 'Nog niet helemaal (0 pt)',
          message: ok
            ? task.explain
            : `Je typte “${escHtml(raw)}”. Het juiste begrip is <strong>${escHtml(task.displayAnswer)}</strong>. ${task.explain}`,
          meta: { typed: raw }
        });
        render();
      });
    }

    // Concept-MC & Read-MC
    root.querySelectorAll('[data-mc-text]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosenText = btn.dataset.mcText;
        const opt = task.options.find((o) => o.text === chosenText);
        if (!opt) return;
        const correctOpt = task.options.find((o) => o.correct);
        const ok = !!opt.correct;
        recordResult(task.id, {
          correct: ok,
          partial: false,
          points: ok ? 100 : 0,
          status: ok ? 'good' : 'err',
          title: ok ? 'Helemaal goed! +100 pt' : 'Helaas… (0 pt)',
          message: ok
            ? task.explain || `Klopt! <strong>${escHtml(task.place)}</strong> (${escHtml(task.country)}) ligt op <strong>${escHtml(correctOpt.text)}</strong>.`
            : `${escHtml(opt.why || 'Kijk nog eens goed op de kaart.')} Het juiste antwoord is <strong>${escHtml(correctOpt.text)}</strong>.`,
          meta: { chosenText }
        });
        render();
      });
    });

    // Map-find-city (zowel knop als pin op kaart!)
    function handleFindCity(chosenName) {
      if (state.results[task.id]) return;
      const cand = task.candidates.find((c) => c.name === chosenName);
      if (!cand) return;
      const ok = !!cand.correct;
      recordResult(task.id, {
        correct: ok,
        partial: false,
        points: ok ? 100 : 0,
        status: ok ? 'good' : 'err',
        title: ok ? `Goed gevonden! +100 pt (${task.place})` : `Helaas, niet ${chosenName} (0 pt)`,
        message: ok
          ? `Klopt! Op <strong>${escHtml(task.coordDisplay)}</strong> ligt <strong>${escHtml(task.place)}</strong> (${escHtml(task.country)}).`
          : `${escHtml(cand.why || '')} Op <strong>${escHtml(task.coordDisplay)}</strong> ligt <strong>${escHtml(task.place)}</strong> (${escHtml(task.country)}).`,
        meta: { chosenName }
      });
      render();
    }

    root.querySelectorAll('[data-r1-city]').forEach((btn) => {
      btn.addEventListener('click', () => handleFindCity(btn.dataset.r1City));
    });
    root.querySelectorAll('[data-cand-pin]').forEach((pin) => {
      pin.addEventListener('click', () => handleFindCity(pin.dataset.candPin));
      pin.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleFindCity(pin.dataset.candPin);
        }
      });
    });

    // Read-input (met N.B./Z.B. & O.L./W.L. toggle-knoppen)
    const readForm = root.querySelector('#r1-read-form');
    if (readForm) {
      const getDraft = () => {
        if (!state.r1Drafts[task.id]) {
          state.r1Drafts[task.id] = { latDeg: '', latHemi: '', lonDeg: '', lonHemi: '', warn: '' };
        }
        return state.r1Drafts[task.id];
      };

      const latIn = root.querySelector('#r1-lat-deg');
      const lonIn = root.querySelector('#r1-lon-deg');
      latIn.addEventListener('input', () => { getDraft().latDeg = latIn.value; });
      lonIn.addEventListener('input', () => { getDraft().lonDeg = lonIn.value; });

      root.querySelectorAll('[data-hemi-field]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const d = getDraft();
          d[btn.dataset.hemiField] = btn.dataset.hemiVal;
          d.warn = '';
          render();
        });
      });

      readForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const d = getDraft();
        d.latDeg = latIn.value.trim();
        d.lonDeg = lonIn.value.trim();
        if (d.latDeg === '' || d.lonDeg === '') {
          d.warn = 'Vul zowel het aantal graden breedte als het aantal graden lengte in.';
          render();
          return;
        }
        if (!d.latHemi || !d.lonHemi) {
          d.warn = 'Kies eerst N.B. of Z.B. én O.L. of W.L. met de knoppen naast de invoervakken.';
          render();
          return;
        }
        d.warn = '';
        recordResult(task.id, evaluateReadInput(task, d));
        render();
      });
    }

    // Wereldkaart hover-kruisdraad & map-click
    const worldSvg = root.querySelector('#aus-world-svg');
    const crosshairG = root.querySelector('#aus-world-crosshair');
    const chH = root.querySelector('#aus-ch-h');
    const chV = root.querySelector('#aus-ch-v');
    const chDot = root.querySelector('#aus-ch-dot');

    function svgPointFromEvent(svgEl, evt) {
      const pt = svgEl.createSVGPoint();
      pt.x = evt.clientX;
      pt.y = evt.clientY;
      const ctm = svgEl.getScreenCTM();
      if (!ctm) return null;
      return pt.matrixTransform(ctm.inverse());
    }

    function isInsideR1Map(p) {
      return p.x >= R1_MAP_X && p.x <= R1_MAP_X + R1_MAP_W && p.y >= R1_MAP_Y && p.y <= R1_MAP_Y + R1_MAP_H;
    }

    const showCrosshair = !res && (task.kind === 'map-click' || task.kind === 'read-input' || task.kind === 'read-mc');

    if (worldSvg) {
      worldSvg.addEventListener('pointermove', (evt) => {
        if (!showCrosshair) return;
        const p = svgPointFromEvent(worldSvg, evt);
        if (!p || !isInsideR1Map(p)) {
          if (crosshairG) crosshairG.style.display = 'none';
          return;
        }
        if (crosshairG && chH && chV && chDot) {
          crosshairG.style.display = 'block';
          chH.setAttribute('y1', p.y.toFixed(1));
          chH.setAttribute('y2', p.y.toFixed(1));
          chV.setAttribute('x1', p.x.toFixed(1));
          chV.setAttribute('x2', p.x.toFixed(1));
          chDot.setAttribute('cx', p.x.toFixed(1));
          chDot.setAttribute('cy', p.y.toFixed(1));
        }
      });

      worldSvg.addEventListener('pointerleave', () => {
        if (crosshairG) crosshairG.style.display = 'none';
      });

      if (task.kind === 'map-click' && !res) {
        worldSvg.addEventListener('click', (evt) => {
          const p = svgPointFromEvent(worldSvg, evt);
          if (!p || !isInsideR1Map(p)) return;
          const [clickLon, clickLat] = r1SvgToWorld(p.x, p.y, regionObj);
          recordResult(task.id, evaluateMapClick(task, clickLat, clickLon));
          render();
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // VIEW 2: RONDE 2 — SCHAAL, KAARTLEZEN & SCHAALNIVEAUS (12 opgaven)
  // --------------------------------------------------------------------------
  function renderRound2(root) {
    const st = getStats();
    root.innerHTML = `
      <div class="aus-container">
        <div class="aus-subtabs" role="tablist" aria-label="Onderdelen van Ronde 2">
          <button type="button" class="aus-subtab-btn ${state.r2Sub === '2a' ? 'is-active' : ''}" data-r2-sub="2a">
            2A. Liniaal &amp; Schaalstok <span class="aus-tab-count ${st.r2a.done === st.r2a.total ? 'is-done' : ''}">${st.r2a.done}/${st.r2a.total}</span>
          </button>
          <button type="button" class="aus-subtab-btn ${state.r2Sub === '2b' ? 'is-active' : ''}" data-r2-sub="2b">
            2B. Kaartonderdelen <span class="aus-tab-count ${st.r2b.done === st.r2b.total ? 'is-done' : ''}">${st.r2b.done}/${st.r2b.total}</span>
          </button>
          <button type="button" class="aus-subtab-btn ${state.r2Sub === '2c' ? 'is-active' : ''}" data-r2-sub="2c">
            2C. Schaalniveaus <span class="aus-tab-count ${st.r2c.done === st.r2c.total ? 'is-done' : ''}">${st.r2c.done}/${st.r2c.total}</span>
          </button>
        </div>
        <div id="aus-r2-body"></div>
      </div>
    `;

    root.querySelectorAll('[data-r2-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.r2Sub = btn.dataset.r2Sub;
        render();
      });
    });

    const body = root.querySelector('#aus-r2-body');
    if (state.r2Sub === '2a') renderR2A(body);
    else if (state.r2Sub === '2b') renderR2B(body);
    else renderR2C(body);
  }

  function getCityById(id) {
    return DATA.AUS_CITIES.find((c) => c.id === id);
  }

  function renderR2A(container) {
    const task = DATA.ROUND2_RULER[state.r2aIndex];
    const res = state.results[task.id] || null;
    const cityA = getCityById(task.fromCity);
    const cityB = getCityById(task.toCity);

    const [lonA, latA] = unprojAus(state.ruler.a[0], state.ruler.a[1]);
    const [lonB, latB] = unprojAus(state.ruler.b[0], state.ruler.b[1]);
    const distKm = haversineKm(lonA, latA, lonB, latB);
    const measuredCm = distKm / task.kmPerCm;

    let answerHtml = '';
    if (task.answerMode === 'input') {
      const val = res && res.meta && res.meta.typedKm !== undefined ? res.meta.typedKm : '';
      answerHtml = `
        <form id="r2a-km-form" class="aus-input-row">
          <input type="number" class="aus-text-input" id="r2a-km-input" placeholder="Aantal km (bijv. 2000)" value="${escHtml(val)}" min="1" max="50000" step="any" required ${res && res.correct ? 'disabled' : ''} />
          <button type="submit" class="aus-btn aus-btn-primary" ${res && res.correct ? 'disabled' : ''}>Controleer (km)</button>
        </form>
      `;
    } else {
      const opts = seededShuffle(task.id, task.options);
      const letters = ['A', 'B', 'C', 'D'];
      answerHtml = `
        <div class="aus-mc-grid">
          ${opts
            .map((opt, idx) => {
              let cls = '';
              if (res) {
                if (opt.correct) cls = 'is-correct';
                else if (res.meta && res.meta.chosenText === opt.text) cls = 'is-wrong';
              }
              return `
                <button type="button" class="aus-mc-btn ${cls}" data-r2a-text="${escHtml(opt.text)}" ${res && res.correct ? 'disabled' : ''}>
                  <span class="aus-mc-letter">${letters[idx]}</span>
                  <span>${escHtml(opt.text)}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      `;
    }

    const feedbackHtml = res
      ? `
        <div class="aus-feedback is-${res.status}">
          <strong>${escHtml(res.title)}</strong>
          <div>${res.message}</div>
          ${!res.correct ? `<div style="margin-top:10px"><button type="button" class="aus-btn aus-btn-secondary" id="r2a-retry-btn" style="padding:6px 12px;font-size:0.82rem">Opnieuw proberen</button></div>` : ''}
        </div>
      `
      : '';

    const hintHtml = state.r2aHintOpen ? `<div class="aus-hint-box"><strong>Hint:</strong> ${escHtml(task.hint)}</div>` : '';
    const pxPer1000Km = (1000 / 111.2) * (AUS_H / AUS_LAT_SPAN);

    container.innerHTML = `
      <div class="aus-r2-layout">
        <div class="aus-card aus-map-panel">
          <div class="aus-ruler-readout-bar">
            <div class="aus-readout-tile">
              <span>Gemeten op kaart</span>
              <strong id="r2a-cm-out">${measuredCm.toFixed(1).replace('.', ',')} cm</strong>
            </div>
            <div class="aus-readout-tile">
              <span>Kaartschaal</span>
              <strong>${task.scaleLabel}</strong>
            </div>
            <div class="aus-readout-tile">
              <span>1 cm op kaart =</span>
              <strong>${task.kmPerCm} km</strong>
            </div>
          </div>

          <div class="aus-svg-stage">
            <svg id="aus-ruler-svg" viewBox="0 0 ${AUS_W} ${AUS_H}" role="img" aria-label="Interactieve kaart van Australië met sleepbare liniaal">
              <defs>
                <clipPath id="r2a-aus-land-clip">${AUS_NEIGHBOR_BORDERS}</clipPath>
              </defs>
              <g transform="${AUS_WORLD_TRANSFORM}">
                <image href="assets/maps/world-ocean-osm.png" x="0" y="0" width="1000" height="500" preserveAspectRatio="none" />
                <image href="assets/maps/world-relief-osm.png" x="0" y="0" width="1000" height="500" preserveAspectRatio="none" clip-path="url(#r2a-aus-land-clip)" />
                <g fill="none" stroke="rgba(18,38,52,0.52)" stroke-width="0.22">${AUS_NEIGHBOR_BORDERS}</g>
              </g>
              ${AUS_STATE_BORDERS}

              <!-- Schaalstok onderaan links -->
              <g transform="translate(32, 768)">
                <rect x="-12" y="-26" width="${Math.max(pxPer1000Km + 70, 355).toFixed(1)}" height="54" rx="6" fill="rgba(13,28,39,0.9)" stroke="rgba(232,222,201,0.45)" stroke-width="1.2" />
                <text x="0" y="-8" fill="#E8DEC9" font-family="IBM Plex Mono, monospace" font-size="14" font-weight="600">Schaal ${task.scaleLabel} (1 cm = ${task.kmPerCm} km)</text>
                <rect x="0" y="2" width="${(pxPer1000Km / 2).toFixed(1)}" height="9" fill="#FAF9F5" stroke="#0D1C27" stroke-width="1" />
                <rect x="${(pxPer1000Km / 2).toFixed(1)}" y="2" width="${(pxPer1000Km / 2).toFixed(1)}" height="9" fill="#C9B28A" stroke="#0D1C27" stroke-width="1" />
                <text x="0" y="23" fill="#FAF9F5" font-family="IBM Plex Mono, monospace" font-size="12">0</text>
                <text x="${(pxPer1000Km / 2).toFixed(1)}" y="23" text-anchor="middle" fill="#FAF9F5" font-family="IBM Plex Mono, monospace" font-size="12">500</text>
                <text x="${pxPer1000Km.toFixed(1)}" y="23" text-anchor="middle" fill="#FAF9F5" font-family="IBM Plex Mono, monospace" font-size="12">1.000 km</text>
              </g>

              <!-- 8 klikbare Australische steden -->
              <g id="aus-ruler-cities">
                ${DATA.AUS_CITIES.map((c) => {
                  const [cx, cy] = projAus(c.lon, c.lat);
                  const isTarget = c.id === task.fromCity || c.id === task.toCity;
                  return `
                    <g data-aus-city="${c.id}" style="cursor:pointer">
                      ${isTarget ? `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="16" fill="rgba(217,107,89,0.28)" stroke="#E26D5A" stroke-width="2" />` : ''}
                      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${c.capital ? 7.5 : 6}" fill="${isTarget ? '#D96B59' : '#FAF9F5'}" stroke="#0D1C27" stroke-width="2.2" />
                      <text x="${(cx + c.labelDx * 1.4).toFixed(1)}" y="${(cy + c.labelDy * 1.4).toFixed(1)}" text-anchor="${c.align}" font-family="IBM Plex Sans, sans-serif" font-size="21" font-weight="${isTarget ? '700' : '600'}" fill="${isTarget ? '#FFF2E6' : '#FAF9F5'}" stroke="#0D1C27" stroke-width="4.5" paint-order="stroke">${c.capital ? '★ ' : ''}${c.name}</text>
                    </g>
                  `;
                }).join('')}
              </g>

              <g id="aus-ruler-group"></g>
            </svg>
          </div>

          <div class="aus-map-legend-bar">
            <span>Sleep <strong>A</strong> en <strong>B</strong>, of klik twee steden aan op de kaart.</span>
            <button type="button" class="aus-btn aus-btn-ghost" id="r2a-snap-btn" style="padding:6px 12px;font-size:0.8rem">
              Zet liniaal op ${escHtml(cityA.name)} &amp; ${escHtml(cityB.name)}
            </button>
          </div>
        </div>

        <aside class="aus-card aus-task-panel">
          <div class="aus-task-meta">
            <span class="aus-task-badge">2A · Liniaal &amp; Schaalstok (${state.r2aIndex + 1}/3)</span>
            <span class="aus-task-counter">Schaal ${task.scaleLabel}</span>
          </div>

          <h2 class="aus-task-prompt">${escHtml(task.prompt)}</h2>
          <p class="aus-task-subprompt">${escHtml(task.subprompt)}</p>

          ${answerHtml}
          ${feedbackHtml}
          ${hintHtml}

          <div class="aus-task-footer">
            <button type="button" class="aus-btn aus-btn-ghost" id="r2a-hint-btn" style="padding:7px 12px;font-size:0.84rem">
              ${state.r2aHintOpen ? 'Hint verbergen' : 'Hint tonen'}
            </button>
            <div style="display:flex;gap:8px">
              <button type="button" class="aus-btn aus-btn-secondary" id="r2a-prev-btn" ${state.r2aIndex === 0 ? 'disabled' : ''}>← Vorige</button>
              <button type="button" class="aus-btn aus-btn-primary" id="r2a-next-btn">
                ${state.r2aIndex === DATA.ROUND2_RULER.length - 1 ? 'Naar 2B: Kaartonderdelen →' : 'Volgende →'}
              </button>
            </div>
          </div>
        </aside>
      </div>
    `;

    const rulerSvg = container.querySelector('#aus-ruler-svg');
    const rulerGroup = container.querySelector('#aus-ruler-group');
    const cmOut = container.querySelector('#r2a-cm-out');

    function drawRuler() {
      const [ax, ay] = state.ruler.a;
      const [bx, by] = state.ruler.b;
      const dx = bx - ax;
      const dy = by - ay;
      const lenPx = Math.hypot(dx, dy);
      const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

      const [loA, laA] = unprojAus(ax, ay);
      const [loB, laB] = unprojAus(bx, by);
      const km = haversineKm(loA, laA, loB, laB);
      const cm = km / task.kmPerCm;
      if (cmOut) cmOut.textContent = `${cm.toFixed(1).replace('.', ',')} cm`;

      const pxPerCm = (task.kmPerCm / 111.2) * (AUS_H / AUS_LAT_SPAN);
      const ticks = [];
      const totalHalfCm = Math.floor(lenPx / (pxPerCm / 2));
      for (let i = 0; i <= totalHalfCm; i++) {
        const tx = i * (pxPerCm / 2);
        const isWhole = i % 2 === 0;
        const h = isWhole ? 14 : 8;
        ticks.push(`<line x1="${tx.toFixed(1)}" y1="0" x2="${tx.toFixed(1)}" y2="${h}" stroke="#122634" stroke-width="${isWhole ? 1.6 : 1}" />`);
        if (isWhole && i > 0 && tx < lenPx - 14) {
          ticks.push(`<text x="${tx.toFixed(1)}" y="27" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#122634">${i / 2}</text>`);
        }
      }

      const flipLabel = angleDeg > 90 || angleDeg < -90;
      rulerGroup.innerHTML = `
        <g transform="translate(${ax.toFixed(1)}, ${ay.toFixed(1)}) rotate(${angleDeg.toFixed(2)})">
          <rect x="0" y="0" width="${Math.max(10, lenPx).toFixed(1)}" height="34" rx="4" fill="rgba(250,244,225,0.92)" stroke="#122634" stroke-width="2" />
          ${ticks.join('')}
        </g>
        <line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="#D96B59" stroke-width="3" stroke-linecap="round" />
        <g transform="translate(${((ax + bx) / 2).toFixed(1)}, ${((ay + by) / 2 - (flipLabel ? -32 : 24)).toFixed(1)})">
          <rect x="-54" y="-17" width="108" height="28" rx="14" fill="#122634" stroke="#E8DEC9" stroke-width="1.5" />
          <text x="0" y="2" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="15" font-weight="600" fill="#FAF9F5">${cm.toFixed(1).replace('.', ',')} cm</text>
        </g>
        <g class="aus-ruler-handle" data-handle="a" transform="translate(${ax.toFixed(1)}, ${ay.toFixed(1)})">
          <circle cx="0" cy="0" r="22" fill="rgba(33,64,55,0.22)" />
          <circle cx="0" cy="0" r="14" fill="#214037" stroke="#FAF9F5" stroke-width="3" />
          <text x="0" y="5" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="14" font-weight="700" fill="#FAF9F5">A</text>
        </g>
        <g class="aus-ruler-handle" data-handle="b" transform="translate(${bx.toFixed(1)}, ${by.toFixed(1)})">
          <circle cx="0" cy="0" r="22" fill="rgba(217,107,89,0.22)" />
          <circle cx="0" cy="0" r="14" fill="#D96B59" stroke="#FAF9F5" stroke-width="3" />
          <text x="0" y="5" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="14" font-weight="700" fill="#FAF9F5">B</text>
        </g>
      `;
    }

    drawRuler();

    // Draggen met magnetisch snappen op steden
    let activeHandle = null;
    function getAusPt(evt) {
      const pt = rulerSvg.createSVGPoint();
      pt.x = evt.clientX;
      pt.y = evt.clientY;
      const ctm = rulerSvg.getScreenCTM();
      if (!ctm) return null;
      const t = pt.matrixTransform(ctm.inverse());
      return [Math.max(20, Math.min(AUS_W - 20, t.x)), Math.max(20, Math.min(AUS_H - 20, t.y))];
    }

    rulerSvg.addEventListener('pointerdown', (evt) => {
      const handleEl = evt.target.closest('[data-handle]');
      if (!handleEl) return;
      activeHandle = handleEl.dataset.handle;
      rulerSvg.setPointerCapture(evt.pointerId);
    });

    rulerSvg.addEventListener('pointermove', (evt) => {
      if (!activeHandle) return;
      const p = getAusPt(evt);
      if (!p) return;
      let snapped = p;
      for (let i = 0; i < DATA.AUS_CITIES.length; i++) {
        const c = DATA.AUS_CITIES[i];
        const cp = projAus(c.lon, c.lat);
        if (Math.hypot(cp[0] - p[0], cp[1] - p[1]) < 30) {
          snapped = cp;
          break;
        }
      }
      state.ruler[activeHandle] = snapped;
      drawRuler();
    });

    const endDrag = () => { activeHandle = null; };
    rulerSvg.addEventListener('pointerup', endDrag);
    rulerSvg.addEventListener('pointercancel', endDrag);

    // Klikken op steden zet A en B om en om
    container.querySelectorAll('[data-aus-city]').forEach((el) => {
      el.addEventListener('click', () => {
        const city = getCityById(el.dataset.ausCity);
        if (!city) return;
        const slot = state.ruler.nextClickSlot || 'a';
        state.ruler[slot] = projAus(city.lon, city.lat);
        state.ruler.nextClickSlot = slot === 'a' ? 'b' : 'a';
        drawRuler();
      });
    });

    container.querySelector('#r2a-snap-btn').addEventListener('click', () => {
      state.ruler.a = projAus(cityA.lon, cityA.lat);
      state.ruler.b = projAus(cityB.lon, cityB.lat);
      drawRuler();
    });

    const kmForm = container.querySelector('#r2a-km-form');
    if (kmForm) {
      kmForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const typedKm = Number(container.querySelector('#r2a-km-input').value);
        if (Number.isNaN(typedKm)) return;
        const ok = typedKm >= task.minKm && typedKm <= task.maxKm;
        let msg = task.explain;
        if (!ok) {
          if (typedKm >= 8 && typedKm <= 13) {
            msg = `Je hebt het aantal <strong>centimeters</strong> (${typedKm} cm) ingevuld! Vergeet niet om te rekenen naar kilometers: vermenigvuldig met ${task.kmPerCm} km per cm.`;
          } else if (typedKm >= 150 && typedKm <= 260) {
            msg = `Oeps, een nul te weinig! Bij schaal ${task.scaleLabel} is 1 cm = ${task.kmPerCm} km (niet 20 km). Probeer het nog eens!`;
          } else if (typedKm >= 15000 && typedKm <= 26000) {
            msg = `Oeps, een nul te veel! Haal bij cm → km altijd 5 nullen weg van 20.000.000 → 1 cm = ${task.kmPerCm} km.`;
          } else {
            msg = `Je vulde ${typedKm.toLocaleString('nl-NL')} km in. Meet de centimeters tussen ${cityA.name} en ${cityB.name} (≈ 10,1 cm) en vermenigvuldig met ${task.kmPerCm} km!`;
          }
        }
        recordResult(task.id, {
          correct: ok,
          partial: false,
          points: ok ? 100 : 0,
          status: ok ? 'good' : 'warn',
          title: ok ? 'Prima berekend! +100 pt' : 'Check je berekening nog even',
          message: msg,
          meta: { typedKm }
        });
        render();
      });
    }

    container.querySelectorAll('[data-r2a-text]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosenText = btn.dataset.r2aText;
        const opt = task.options.find((o) => o.text === chosenText);
        if (!opt) return;
        const ok = !!opt.correct;
        recordResult(task.id, {
          correct: ok,
          partial: false,
          points: ok ? 100 : 0,
          status: ok ? 'good' : 'err',
          title: ok ? 'Goed berekend! +100 pt' : 'Niet helemaal… (0 pt)',
          message: ok ? task.explain : escHtml(opt.why || 'Check de schaal nog eens goed.'),
          meta: { chosenText }
        });
        render();
      });
    });

    const retryBtn = container.querySelector('#r2a-retry-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        delete state.results[task.id];
        updateHeaderUI();
        render();
      });
    }

    container.querySelector('#r2a-hint-btn').addEventListener('click', () => {
      state.r2aHintOpen = !state.r2aHintOpen;
      render();
    });

    container.querySelector('#r2a-prev-btn').addEventListener('click', () => {
      if (state.r2aIndex > 0) {
        state.r2aIndex -= 1;
        state.r2aHintOpen = false;
        render();
      }
    });

    container.querySelector('#r2a-next-btn').addEventListener('click', () => {
      if (state.r2aIndex < DATA.ROUND2_RULER.length - 1) {
        state.r2aIndex += 1;
        state.r2aHintOpen = false;
        render();
      } else {
        state.r2Sub = '2b';
        render();
      }
    });
  }

  // --- 2B: Kaartonderdelen (niet-blokkerend bij fout; 100 pt 1e keer / 60 pt na fout) ---
  function renderR2B(container) {
    const task = DATA.ROUND2_PARTS[state.r2bIndex];
    const res = state.results[task.id] || null;
    const wrongInfo = state.r2bWrongClicks[task.id] || null;

    const foundSet = new Set();
    DATA.ROUND2_PARTS.forEach((p) => {
      if (state.results[p.id] && state.results[p.id].correct) foundSet.add(p.targetPart);
    });

    let feedbackHtml = '';
    if (res) {
      feedbackHtml = `
        <div class="aus-feedback is-${res.status}">
          <strong>${escHtml(res.title)}</strong>
          <div>${res.message}</div>
        </div>
      `;
    } else if (wrongInfo && wrongInfo.lastClickedLabel) {
      feedbackHtml = `
        <div class="aus-feedback is-warn">
          <strong>Dat is ${escHtml(wrongInfo.lastClickedLabel)}</strong>
          <div>Probeer het nog eens! Klik op het onderdeel dat gevraagd wordt.</div>
        </div>
      `;
    }

    const hintHtml = state.r2bHintOpen ? `<div class="aus-hint-box"><strong>Hint:</strong> ${escHtml(task.hint)}</div>` : '';

    container.innerHTML = `
      <div class="aus-r2-layout">
        <div class="aus-card aus-map-panel">
          <div class="aus-svg-stage">
            <svg id="aus-parts-svg" viewBox="0 0 ${AUS_W} ${AUS_H}" role="img" aria-label="Thematische kaart van Australië met aanklikbare kaartonderdelen">
              <defs>
                <clipPath id="r2b-aus-land-clip">${AUS_NEIGHBOR_BORDERS}</clipPath>
              </defs>
              <g transform="${AUS_WORLD_TRANSFORM}">
                <image href="assets/maps/world-ocean-osm.png" x="0" y="0" width="1000" height="500" preserveAspectRatio="none" />
                <image href="assets/maps/world-relief-osm.png" x="0" y="0" width="1000" height="500" preserveAspectRatio="none" clip-path="url(#r2b-aus-land-clip)" />
                <g fill="none" stroke="rgba(18,38,52,0.52)" stroke-width="0.22">${AUS_NEIGHBOR_BORDERS}</g>
              </g>
              ${AUS_STATE_BORDERS}

              <ellipse cx="455" cy="410" rx="185" ry="115" fill="rgba(218,154,82,0.34)" stroke="rgba(190,115,40,0.65)" stroke-width="2" stroke-dasharray="6 4" />
              <text x="455" y="416" text-anchor="middle" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="25" fill="#4A2B0E" stroke="rgba(255,250,240,0.75)" stroke-width="3" paint-order="stroke">Droge Outback</text>
              <path d="M845,195 Q888,285 910,365" fill="none" stroke="#5CE1E6" stroke-width="9" stroke-linecap="round" stroke-dasharray="12 10" opacity="0.82" />
              ${DATA.AUS_CITIES.filter((c) => ['sydney', 'canberra', 'melbourne', 'perth', 'darwin', 'brisbane'].includes(c.id))
                .map((c) => {
                  const [cx, cy] = projAus(c.lon, c.lat);
                  return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${c.capital ? 7 : 5}" fill="${c.capital ? '#D96B59' : '#122634'}" stroke="#FAF9F5" stroke-width="2" />`;
                })
                .join('')}

              <!-- TITEL -->
              <g class="aus-part-zone ${foundSet.has('titel') ? 'is-found' : ''}" data-part="titel" role="button" tabindex="0" aria-label="Kaartonderdeel bovenaan">
                <rect class="aus-part-outline" x="28" y="22" width="540" height="72" rx="8" fill="rgba(250,249,245,0.94)" stroke="#122634" stroke-width="2.2" stroke-dasharray="7 5" />
                <text x="48" y="54" font-family="Newsreader, Georgia, serif" font-size="26" font-weight="600" fill="#122634">Australië: grote steden en landschappen</text>
                <text x="48" y="78" font-family="IBM Plex Sans, sans-serif" font-size="15" fill="#5F666C">Overzichtskaart · De Geo Hoofdstuk 1</text>
              </g>

              <!-- NOORDPIJL -->
              <g class="aus-part-zone ${foundSet.has('noordpijl') ? 'is-found' : ''}" data-part="noordpijl" role="button" tabindex="0" aria-label="Kaartonderdeel rechtsboven">
                <rect class="aus-part-outline" x="866" y="22" width="106" height="114" rx="8" fill="rgba(250,249,245,0.94)" stroke="#122634" stroke-width="2.2" stroke-dasharray="7 5" />
                <text x="919" y="50" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="22" font-weight="700" fill="#122634">N</text>
                <polygon points="919,58 933,96 919,86 905,96" fill="#214037" />
                <line x1="919" y1="86" x2="919" y2="122" stroke="#122634" stroke-width="3" />
              </g>

              <!-- LEGENDA -->
              <g class="aus-part-zone ${foundSet.has('legenda') ? 'is-found' : ''}" data-part="legenda" role="button" tabindex="0" aria-label="Kaartonderdeel linksonder">
                <rect class="aus-part-outline" x="28" y="568" width="268" height="244" rx="8" fill="rgba(250,249,245,0.95)" stroke="#122634" stroke-width="2.2" stroke-dasharray="7 5" />
                <text x="46" y="600" font-family="IBM Plex Mono, monospace" font-size="16" font-weight="700" fill="#214037">VERKLARING</text>
                <circle cx="58" cy="632" r="7" fill="#D96B59" stroke="#122634" stroke-width="1.5" />
                <text x="78" y="638" font-family="IBM Plex Sans, sans-serif" font-size="16" fill="#122634">Hoofdstad (Canberra)</text>
                <circle cx="58" cy="670" r="6" fill="#122634" />
                <text x="78" y="676" font-family="IBM Plex Sans, sans-serif" font-size="16" fill="#122634">Grote kuststad</text>
                <rect x="46" y="700" width="24" height="16" rx="3" fill="rgba(218,154,82,0.55)" stroke="#BE7328" stroke-width="1.5" />
                <text x="78" y="714" font-family="IBM Plex Sans, sans-serif" font-size="16" fill="#122634">Woestijn / Outback</text>
                <line x1="46" y1="748" x2="70" y2="748" stroke="#28A9B0" stroke-width="6" stroke-dasharray="6 4" />
                <text x="78" y="754" font-family="IBM Plex Sans, sans-serif" font-size="16" fill="#122634">Tropisch rif / kust</text>
                <line x1="46" y1="784" x2="70" y2="784" stroke="#61686E" stroke-width="2" stroke-dasharray="4 3" />
                <text x="78" y="790" font-family="IBM Plex Sans, sans-serif" font-size="16" fill="#122634">Deelstaatgrens</text>
              </g>

              <!-- SCHAAL -->
              <g class="aus-part-zone ${foundSet.has('schaal') ? 'is-found' : ''}" data-part="schaal" role="button" tabindex="0" aria-label="Kaartonderdeel rechtsonder">
                <rect class="aus-part-outline" x="626" y="726" width="346" height="86" rx="8" fill="rgba(250,249,245,0.95)" stroke="#122634" stroke-width="2.2" stroke-dasharray="7 5" />
                <text x="646" y="756" font-family="IBM Plex Mono, monospace" font-size="17" font-weight="700" fill="#122634">1 : 20.000.000  (1 cm = 200 km)</text>
                <rect x="646" y="768" width="120" height="12" fill="#122634" />
                <rect x="766" y="768" width="120" height="12" fill="#C9B28A" stroke="#122634" stroke-width="1.2" />
                <text x="646" y="800" font-family="IBM Plex Mono, monospace" font-size="13" fill="#122634">0</text>
                <text x="766" y="800" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="13" fill="#122634">500</text>
                <text x="886" y="800" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="13" fill="#122634">1.000 km</text>
              </g>
            </svg>
          </div>
        </div>

        <aside class="aus-card aus-task-panel">
          <div class="aus-task-meta">
            <span class="aus-task-badge">2B · Kaartonderdelen (${state.r2bIndex + 1}/4)</span>
            <span class="aus-task-counter">${foundSet.size} / 4 gevonden</span>
          </div>

          <h2 class="aus-task-prompt">${escHtml(task.prompt)}</h2>

          <div class="aus-part-checklist">
            ${DATA.ROUND2_PARTS.map((p, idx) => {
              const done = state.results[p.id] && state.results[p.id].correct;
              const isCur = idx === state.r2bIndex;
              return `
                <button type="button" class="aus-part-item ${done ? 'is-done' : isCur ? 'is-active' : ''}" data-r2b-select="${idx}">
                  <span>${idx + 1}. ${done ? escHtml(p.label) : `Onderdeel ${idx + 1}`}</span>
                  <span class="mono-note">${done ? `✓ +${state.results[p.id].points} pt` : isCur ? 'Zoek op kaart' : 'Nog doen'}</span>
                </button>
              `;
            }).join('')}
          </div>

          ${feedbackHtml}
          ${hintHtml}

          <div class="aus-task-footer">
            <button type="button" class="aus-btn aus-btn-ghost" id="r2b-hint-btn" style="padding:7px 12px;font-size:0.84rem">
              ${state.r2bHintOpen ? 'Hint verbergen' : 'Hint tonen'}
            </button>
            <button type="button" class="aus-btn aus-btn-primary" id="r2b-next-btn">
              ${state.r2bIndex === DATA.ROUND2_PARTS.length - 1 ? 'Naar 2C: Schaalniveaus →' : 'Volgende →'}
            </button>
          </div>
        </aside>
      </div>
    `;

    const partNames = {
      titel: 'de titel',
      noordpijl: 'de noordpijl',
      legenda: 'de legenda',
      schaal: 'de schaal / schaalstok'
    };

    container.querySelectorAll('[data-part]').forEach((el) => {
      const handlePick = () => {
        if (state.results[task.id]) return;
        const picked = el.dataset.part;
        if (picked === task.targetPart) {
          const hadWrong = state.r2bWrongClicks[task.id] && state.r2bWrongClicks[task.id].count > 0;
          const pts = hadWrong ? 60 : 100;
          recordResult(task.id, {
            correct: true,
            partial: hadWrong,
            points: pts,
            status: 'good',
            title: `Goed aangewezen! +${pts} pt (${task.label})`,
            message: task.explain
          });
        } else {
          const prev = state.r2bWrongClicks[task.id] || { count: 0 };
          state.r2bWrongClicks[task.id] = {
            count: prev.count + 1,
            lastClickedLabel: partNames[picked] || picked
          };
        }
        render();
      };
      el.addEventListener('click', handlePick);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handlePick();
        }
      });
    });

    container.querySelectorAll('[data-r2b-select]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.r2bIndex = Number(btn.dataset.r2bSelect);
        state.r2bHintOpen = false;
        render();
      });
    });

    container.querySelector('#r2b-hint-btn').addEventListener('click', () => {
      state.r2bHintOpen = !state.r2bHintOpen;
      render();
    });

    container.querySelector('#r2b-next-btn').addEventListener('click', () => {
      if (state.r2bIndex < DATA.ROUND2_PARTS.length - 1) {
        state.r2bIndex += 1;
        state.r2bHintOpen = false;
        render();
      } else {
        state.r2Sub = '2c';
        render();
      }
    });
  }

  // --- 2C: Schaalniveaus ---
  function renderR2C(container) {
    const insight = DATA.ROUND2_LEVELS.insight;
    const insightRes = state.results[insight.id] || null;
    const insightOpts = seededShuffle(insight.id, insight.options);
    const letters = ['A', 'B', 'C', 'D'];

    container.innerHTML = `
      <div class="aus-levels-grid">
        ${DATA.ROUND2_LEVELS.cards
          .map((card, idx) => {
            const r = state.results[card.id] || null;
            return `
              <article class="aus-card aus-level-card">
                <div class="aus-task-meta">
                  <span class="aus-task-badge">Schaalniveau ${idx + 1} / 4</span>
                  ${r ? `<span class="mono-note" style="color:${r.correct ? 'var(--aus-good)' : 'var(--aus-err)'}">${r.correct ? '✓ +100 pt' : '0 pt'}</span>` : ''}
                </div>
                <p style="font-size:0.98rem;color:var(--ink-ocean);font-weight:500">${escHtml(card.text)}</p>
                <div class="aus-level-pills">
                  ${DATA.ROUND2_LEVELS.levels
                    .map((lvl) => {
                      let cls = '';
                      if (r) {
                        if (lvl === card.answer) cls = 'is-correct';
                        else if (r.meta && r.meta.chosen === lvl) cls = 'is-wrong';
                      }
                      return `<button type="button" class="aus-level-btn ${cls}" data-level-card="${card.id}" data-level-val="${lvl}" ${r ? 'disabled' : ''}>${lvl}</button>`;
                    })
                    .join('')}
                </div>
                ${r ? `<div class="aus-feedback is-${r.status}"><strong>${escHtml(r.title)}</strong><div>${r.message}</div></div>` : ''}
              </article>
            `;
          })
          .join('')}
      </div>

      <section class="aus-card aus-task-panel">
        <div class="aus-task-meta">
          <span class="aus-task-badge">2C · Bonus-inzichtvraag (5/5)</span>
          ${insightRes ? `<span class="mono-note" style="color:${insightRes.correct ? 'var(--aus-good)' : 'var(--aus-err)'}">${insightRes.correct ? '✓ +100 pt' : '0 pt'}</span>` : ''}
        </div>
        <h2 class="aus-task-prompt">${escHtml(insight.prompt)}</h2>
        <div class="aus-mc-grid">
          ${insightOpts
            .map((opt, idx) => {
              let cls = '';
              if (insightRes) {
                if (opt.correct) cls = 'is-correct';
                else if (insightRes.meta && insightRes.meta.chosenText === opt.text) cls = 'is-wrong';
              }
              return `
                <button type="button" class="aus-mc-btn ${cls}" data-r2c-insight="${escHtml(opt.text)}" ${insightRes ? 'disabled' : ''}>
                  <span class="aus-mc-letter">${letters[idx]}</span>
                  <span>${escHtml(opt.text)}</span>
                </button>
              `;
            })
            .join('')}
        </div>
        ${insightRes ? `<div class="aus-feedback is-${insightRes.status}"><strong>${escHtml(insightRes.title)}</strong><div>${insightRes.message}</div></div>` : ''}
        ${state.r2cInsightHint ? `<div class="aus-hint-box"><strong>Hint:</strong> ${escHtml(insight.hint)}</div>` : ''}
        <div class="aus-task-footer">
          <button type="button" class="aus-btn aus-btn-ghost" id="r2c-hint-btn" style="padding:7px 12px;font-size:0.84rem">
            ${state.r2cInsightHint ? 'Hint verbergen' : 'Hint tonen'}
          </button>
          <button type="button" class="aus-btn aus-btn-primary" id="r2c-goto-r3">Door naar Ronde 3: Landschap &amp; Bevolking →</button>
        </div>
      </section>
    `;

    container.querySelectorAll('[data-level-card]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = DATA.ROUND2_LEVELS.cards.find((c) => c.id === btn.dataset.levelCard);
        if (!card || state.results[card.id]) return;
        const chosen = btn.dataset.levelVal;
        const ok = chosen === card.answer;
        recordResult(card.id, {
          correct: ok,
          partial: false,
          points: ok ? 100 : 0,
          status: ok ? 'good' : 'err',
          title: ok ? `Klopt! ${card.answer} (+100 pt)` : `Niet ${chosen} (0 pt)`,
          message: ok ? card.explain : `${escHtml(card.hint)} ${card.explain}`,
          meta: { chosen }
        });
        render();
      });
    });

    container.querySelectorAll('[data-r2c-insight]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.results[insight.id]) return;
        const chosenText = btn.dataset.r2cInsight;
        const opt = insight.options.find((o) => o.text === chosenText);
        if (!opt) return;
        const ok = !!opt.correct;
        recordResult(insight.id, {
          correct: ok,
          partial: false,
          points: ok ? 100 : 0,
          status: ok ? 'good' : 'err',
          title: ok ? 'Uitstekend inzicht! +100 pt' : 'Helaas… (0 pt)',
          message: ok ? insight.explain : `${escHtml(opt.why || '')} ${insight.explain}`,
          meta: { chosenText }
        });
        render();
      });
    });

    container.querySelector('#r2c-hint-btn').addEventListener('click', () => {
      state.r2cInsightHint = !state.r2cInsightHint;
      render();
    });

    container.querySelector('#r2c-goto-r3').addEventListener('click', () => goToTab('ronde3', '3a'));
  }

  // --------------------------------------------------------------------------
  // VIEW 3: RONDE 3 — LANDSCHAP & BEVOLKING IN AUSTRALIË (8 opgaven)
  // --------------------------------------------------------------------------
  function getLandscapeArtSvg(key) {
    switch (key) {
      case 'uluru':
        return `
          <svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
            <defs><linearGradient id="sky-uluru" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#31587A" /><stop offset="65%" stop-color="#E79C63" /><stop offset="100%" stop-color="#F5C78E" /></linearGradient></defs>
            <rect width="320" height="180" fill="url(#sky-uluru)" />
            <circle cx="255" cy="48" r="22" fill="#FFF2CC" opacity="0.9" />
            <rect y="122" width="320" height="58" fill="#B55734" />
            <path d="M52,126 L74,78 Q125,68 186,74 L234,82 L254,126 Z" fill="#9E3B21" stroke="#6E2312" stroke-width="1.5" />
            <path d="M90,82 L94,124 M130,76 L133,124 M172,77 L170,124 M208,82 L212,124" stroke="#7A2916" stroke-width="2" opacity="0.65" />
            <ellipse cx="48" cy="148" rx="22" ry="7" fill="#5D6F3D" />
            <ellipse cx="272" cy="156" rx="28" ry="8" fill="#5D6F3D" />
          </svg>`;
      case 'sydney':
        return `
          <svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
            <rect width="320" height="180" fill="#7EB6D9" />
            <rect y="126" width="320" height="54" fill="#1E5278" />
            <g fill="#263B4D"><rect x="24" y="64" width="22" height="62" /><rect x="52" y="42" width="26" height="84" /><rect x="84" y="72" width="20" height="54" /><rect x="210" y="54" width="24" height="72" /><rect x="240" y="34" width="28" height="92" /><rect x="274" y="68" width="22" height="58" /></g>
            <path d="M98,118 Q160,36 222,118" fill="none" stroke="#182A38" stroke-width="6" />
            <path d="M108,118 Q160,54 212,118" fill="none" stroke="#182A38" stroke-width="2.5" />
            <line x1="88" y1="114" x2="232" y2="114" stroke="#182A38" stroke-width="5" />
            <path d="M168,128 Q182,92 204,128 Z" fill="#FAF9F5" stroke="#CBD6DF" stroke-width="1" />
            <path d="M192,128 Q208,98 224,128 Z" fill="#FAF9F5" stroke="#CBD6DF" stroke-width="1" />
          </svg>`;
      case 'rainforest':
        return `
          <svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
            <rect width="320" height="180" fill="#B5D8D2" />
            <path d="M0,120 Q80,68 160,96 T320,86 L320,180 L0,180 Z" fill="#2A5B47" />
            <path d="M148,92 C144,125 136,145 112,180 L166,180 C174,146 172,120 168,94 Z" fill="#6BB6C9" />
            <g fill="#1D4735"><circle cx="48" cy="108" r="34" /><circle cx="96" cy="96" r="36" /><circle cx="222" cy="98" r="38" /><circle cx="276" cy="104" r="36" /></g>
            <g fill="#3E7C59"><circle cx="30" cy="136" r="28" /><circle cx="82" cy="144" r="26" /><circle cx="242" cy="142" r="30" /><circle cx="294" cy="138" r="26" /></g>
          </svg>`;
      case 'mining':
        return `
          <svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
            <rect width="320" height="180" fill="#C9D8E0" />
            <rect y="64" width="320" height="116" fill="#A95C3A" />
            <ellipse cx="160" cy="118" rx="146" ry="52" fill="#92482B" stroke="#D59A73" stroke-width="4" />
            <ellipse cx="160" cy="126" rx="112" ry="38" fill="#7C3B22" stroke="#C8875E" stroke-width="3.5" />
            <ellipse cx="160" cy="134" rx="76" ry="24" fill="#632D19" stroke="#B6724A" stroke-width="3" />
            <ellipse cx="160" cy="140" rx="38" ry="12" fill="#472011" />
            <rect x="218" y="88" width="26" height="12" rx="2" fill="#E9B949" stroke="#122634" stroke-width="1.4" />
            <circle cx="224" cy="102" r="4" fill="#122634" /><circle cx="238" cy="102" r="4" fill="#122634" />
          </svg>`;
      case 'farm':
        return `
          <svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
            <rect width="320" height="180" fill="#A7D1E8" />
            <rect y="78" width="320" height="102" fill="#D9B65B" />
            <polygon points="0,180 120,78 210,78 320,180" fill="#89A85B" />
            <g stroke="#B8933C" stroke-width="2" opacity="0.7"><line x1="16" y1="180" x2="112" y2="78" /><line x1="64" y1="180" x2="132" y2="78" /><line x1="256" y1="180" x2="188" y2="78" /><line x1="304" y1="180" x2="208" y2="78" /></g>
            <rect x="138" y="64" width="24" height="16" fill="#FAF9F5" stroke="#3E4347" stroke-width="1.2" />
            <polygon points="134,64 150,53 166,64" fill="#B44332" />
            <rect x="166" y="56" width="10" height="24" rx="2" fill="#C4CCD2" stroke="#3E4347" stroke-width="1.2" />
            <g fill="#FAF9F5"><circle cx="142" cy="136" r="5" /><circle cx="158" cy="144" r="5" /><circle cx="176" cy="132" r="5" /><circle cx="192" cy="148" r="5" /></g>
          </svg>`;
      default:
        return `
          <svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
            <defs><linearGradient id="sea-reef" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0E4B68" /><stop offset="55%" stop-color="#1E8BA3" /><stop offset="100%" stop-color="#6CD4CE" /></linearGradient></defs>
            <rect width="320" height="180" fill="url(#sea-reef)" />
            <path d="M22,126 Q72,80 128,98 Q186,118 232,68 Q268,38 302,66 Q278,128 214,148 Q128,168 42,150 Z" fill="#9AE8D8" opacity="0.72" />
            <path d="M58,124 Q102,94 148,112 Q196,126 244,82" fill="none" stroke="#F0A57D" stroke-width="12" stroke-linecap="round" opacity="0.88" />
            <path d="M92,138 Q144,124 198,136" fill="none" stroke="#E47B6A" stroke-width="8" stroke-linecap="round" opacity="0.85" />
            <circle cx="248" cy="78" r="14" fill="#F2D794" opacity="0.9" />
          </svg>`;
    }
  }

  function renderRound3(root) {
    const st = getStats();
    root.innerHTML = `
      <div class="aus-container">
        <div class="aus-subtabs" role="tablist" aria-label="Onderdelen van Ronde 3">
          <button type="button" class="aus-subtab-btn ${state.r3Sub === '3a' ? 'is-active' : ''}" data-r3-sub="3a">
            3A. Natuur vs. Ingericht <span class="aus-tab-count ${st.r3a.done === st.r3a.total ? 'is-done' : ''}">${st.r3a.done}/${st.r3a.total}</span>
          </button>
          <button type="button" class="aus-subtab-btn ${state.r3Sub === '3b' ? 'is-active' : ''}" data-r3-sub="3b">
            3B. Bevolkingsdichtheid &amp; -spreiding <span class="aus-tab-count ${st.r3b.done === st.r3b.total ? 'is-done' : ''}">${st.r3b.done}/${st.r3b.total}</span>
          </button>
        </div>
        <div id="aus-r3-body"></div>
      </div>
    `;

    root.querySelectorAll('[data-r3-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.r3Sub = btn.dataset.r3Sub;
        render();
      });
    });

    const body = root.querySelector('#aus-r3-body');
    if (state.r3Sub === '3a') renderR3A(body);
    else renderR3B(body);
  }

  function renderR3A(container) {
    const unplaced = DATA.ROUND3_SORT.filter((c) => !state.sortPlaced[c.id]);
    const natuurPlaced = DATA.ROUND3_SORT.filter((c) => state.sortPlaced[c.id] && state.sortPlaced[c.id].bucket === 'natuur');
    const ingerichtPlaced = DATA.ROUND3_SORT.filter((c) => state.sortPlaced[c.id] && state.sortPlaced[c.id].bucket === 'ingericht');
    const placedCount = DATA.ROUND3_SORT.length - unplaced.length;

    container.innerHTML = `
      <div class="aus-sort-layout">
        <div class="aus-card">
          <div class="aus-task-meta" style="margin-bottom:8px">
            <span class="aus-task-badge">3A · Sorteerbord (${placedCount} / ${DATA.ROUND3_SORT.length} gesorteerd)</span>
            ${
              placedCount > 0
                ? `<button type="button" class="aus-btn aus-btn-ghost" id="r3a-reset-btn" style="padding:5px 11px;font-size:0.8rem">Opnieuw sorteren</button>`
                : `<span class="mono-note">Sleep een kaart naar het juiste vak of klik op de knop</span>`
            }
          </div>
          <h2 class="aus-task-prompt" style="margin-bottom:12px">Is dit in Australië een natuurlandschap of een ingericht landschap?</h2>

          ${
            state.sortFeedback
              ? `<div class="aus-feedback is-${state.sortFeedback.status}" style="margin-bottom:14px"><strong>${escHtml(state.sortFeedback.title)}</strong><div>${state.sortFeedback.message}</div></div>`
              : ''
          }

          ${
            unplaced.length > 0
              ? `
                <div class="aus-sort-deck">
                  ${unplaced
                    .map(
                      (card) => `
                      <article class="aus-sort-card" draggable="true" data-sort-card="${card.id}">
                        <div class="aus-sort-card-art">${getLandscapeArtSvg(card.svgKey)}</div>
                        <div class="aus-sort-card-body">
                          <h4>${escHtml(card.title)}</h4>
                          <p>${escHtml(card.desc)}</p>
                          <div class="aus-sort-actions">
                            <button type="button" class="aus-sort-quick-btn" data-quick-place="${card.id}" data-bucket="natuur">Natuurlandschap</button>
                            <button type="button" class="aus-sort-quick-btn" data-quick-place="${card.id}" data-bucket="ingericht">Ingericht</button>
                          </div>
                        </div>
                      </article>
                    `
                    )
                    .join('')}
                </div>
              `
              : `
                <div class="aus-feedback is-good" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
                  <div>
                    <strong>Alle 6 Australische landschappen zijn ingedeeld!</strong>
                    <div>Bekijk hieronder de uitleg per landschap of klik op “Opnieuw sorteren” om te herkansen.</div>
                  </div>
                  <button type="button" class="aus-btn aus-btn-primary" id="r3a-next-sub">Door naar 3B: Bevolking →</button>
                </div>
              `
          }
        </div>

        <div class="aus-buckets-grid">
          <section class="aus-bucket" data-drop-bucket="natuur" aria-label="Vak voor natuurlandschappen">
            <div class="aus-bucket-head">
              <h3 class="aus-bucket-title">Natuurlandschap</h3>
              <span class="aus-round-pill">${natuurPlaced.length} / 3</span>
            </div>
            <p class="aus-bucket-sub">Ontstaan door de natuur, nauwelijks door mensen veranderd.</p>
            <div class="aus-bucket-items">
              ${natuurPlaced
                .map((c) => {
                  const info = state.sortPlaced[c.id];
                  return `
                    <div class="aus-placed-card ${info.corrected ? 'is-corrected' : ''}">
                      <div class="aus-placed-card-thumb">${getLandscapeArtSvg(c.svgKey)}</div>
                      <div>
                        <h5>${info.corrected ? 'Oefenpunt · ' : '✓ '}${escHtml(c.title)}</h5>
                        <p>${c.explain}</p>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </section>

          <section class="aus-bucket" data-drop-bucket="ingericht" aria-label="Vak voor ingerichte landschappen">
            <div class="aus-bucket-head">
              <h3 class="aus-bucket-title">Ingericht landschap</h3>
              <span class="aus-round-pill">${ingerichtPlaced.length} / 3</span>
            </div>
            <p class="aus-bucket-sub">Door mensen aangepast voor wonen, landbouw, mijnbouw of verkeer.</p>
            <div class="aus-bucket-items">
              ${ingerichtPlaced
                .map((c) => {
                  const info = state.sortPlaced[c.id];
                  return `
                    <div class="aus-placed-card ${info.corrected ? 'is-corrected' : ''}">
                      <div class="aus-placed-card-thumb">${getLandscapeArtSvg(c.svgKey)}</div>
                      <div>
                        <h5>${info.corrected ? 'Oefenpunt · ' : '✓ '}${escHtml(c.title)}</h5>
                        <p>${c.explain}</p>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </section>
        </div>
      </div>
    `;

    function handlePlace(cardId, chosenBucket) {
      const card = DATA.ROUND3_SORT.find((c) => c.id === cardId);
      if (!card || state.sortPlaced[card.id]) return;
      const ok = card.category === chosenBucket;
      state.sortPlaced[card.id] = { bucket: card.category, corrected: !ok };
      recordResult(card.id, {
        correct: ok,
        partial: false,
        points: ok ? 100 : 0,
        status: ok ? 'good' : 'warn',
        title: ok ? `Goed! +100 pt — ${card.title}` : `Bijna! ${card.title} hoort in het andere vak (0 pt)`,
        message: card.explain
      });
      state.sortFeedback = {
        status: ok ? 'good' : 'warn',
        title: ok ? `Goed! +100 pt — ${card.title}` : `Bijna! ${card.title} hoort in het andere vak (Oefenpunt)`,
        message: card.explain
      };
      render();
    }

    container.querySelectorAll('[data-quick-place]').forEach((btn) => {
      btn.addEventListener('click', () => handlePlace(btn.dataset.quickPlace, btn.dataset.bucket));
    });

    container.querySelectorAll('[data-sort-card]').forEach((el) => {
      el.addEventListener('dragstart', (e) => {
        el.classList.add('is-dragging');
        e.dataTransfer.setData('text/plain', el.dataset.sortCard);
        e.dataTransfer.effectAllowed = 'move';
      });
      el.addEventListener('dragend', () => el.classList.remove('is-dragging'));
    });

    container.querySelectorAll('[data-drop-bucket]').forEach((zone) => {
      zone.addEventListener('dragover', (e) => {
        e.preventDefault();
        zone.classList.add('is-dragover');
      });
      zone.addEventListener('dragleave', () => zone.classList.remove('is-dragover'));
      zone.addEventListener('drop', (e) => {
        e.preventDefault();
        zone.classList.remove('is-dragover');
        const cardId = e.dataTransfer.getData('text/plain');
        if (cardId) handlePlace(cardId, zone.dataset.dropBucket);
      });
    });

    const resetBtn = container.querySelector('#r3a-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        DATA.ROUND3_SORT.forEach((c) => {
          delete state.results[c.id];
          delete state.sortPlaced[c.id];
        });
        state.sortFeedback = null;
        updateHeaderUI();
        render();
      });
    }

    const nextSubBtn = container.querySelector('#r3a-next-sub');
    if (nextSubBtn) {
      nextSubBtn.addEventListener('click', () => {
        state.r3Sub = '3b';
        render();
      });
    }
  }

  // --- 3B: Bevolkingsdichtheid & -spreiding ---
  function renderR3B(container) {
    const activeReg = DATA.ROUND3_POP.regions.find((r) => r.id === state.r3bRegion) || DATA.ROUND3_POP.regions[0];
    const letters = ['A', 'B', 'C', 'D'];

    container.innerHTML = `
      <div class="aus-pop-layout">
        <div class="aus-card aus-map-panel">
          <div class="aus-svg-stage">
            <svg viewBox="0 0 ${AUS_W} ${AUS_H}" role="img" aria-label="Kaart van de bevolkingsspreiding in Australië">
              <defs>
                <clipPath id="r3b-aus-land-clip">${AUS_NEIGHBOR_BORDERS}</clipPath>
              </defs>
              <g transform="${AUS_WORLD_TRANSFORM}">
                <image href="assets/maps/world-ocean-osm.png" x="0" y="0" width="1000" height="500" preserveAspectRatio="none" />
                <image href="assets/maps/world-relief-osm.png" x="0" y="0" width="1000" height="500" preserveAspectRatio="none" clip-path="url(#r3b-aus-land-clip)" />
                <g fill="none" stroke="rgba(18,38,52,0.52)" stroke-width="0.22">${AUS_NEIGHBOR_BORDERS}</g>
              </g>
              ${AUS_STATE_BORDERS}

              <!-- De Outback -->
              <g data-pop-reg="outback" style="cursor:pointer">
                <ellipse cx="465" cy="395" rx="225" ry="155" fill="rgba(201,155,88,${state.r3bRegion === 'outback' ? '0.58' : '0.32'})" stroke="#E8C27A" stroke-width="${state.r3bRegion === 'outback' ? '4.5' : '2'}" stroke-dasharray="8 5" />
                <text x="465" y="388" text-anchor="middle" font-family="Newsreader, Georgia, serif" font-size="26" font-weight="600" fill="#FAF9F5" stroke="#0D1C27" stroke-width="4.5" paint-order="stroke">De Outback</text>
                <text x="465" y="416" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="17" fill="#FDE6C4" stroke="#0D1C27" stroke-width="3.5" paint-order="stroke">&lt; 0,1 inw./km²</text>
              </g>

              <!-- Zuidoost- & Oostkust -->
              <g data-pop-reg="oostkust" style="cursor:pointer">
                <path d="M845,320 Q892,425 876,560 Q825,650 690,675 Q640,655 628,605 Q740,575 790,465 Q805,380 822,312 Z" fill="rgba(176,58,46,${state.r3bRegion === 'oostkust' ? '0.68' : '0.45'})" stroke="#FAD0C8" stroke-width="${state.r3bRegion === 'oostkust' ? '4.5' : '2'}" />
                <text x="772" y="558" text-anchor="middle" font-family="Newsreader, Georgia, serif" font-size="21" font-weight="600" fill="#FAF9F5" stroke="#0D1C27" stroke-width="4.5" paint-order="stroke">Zuidoost- &amp; Oostkust</text>
                <text x="772" y="584" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="15" fill="#FFE2DC" stroke="#0D1C27" stroke-width="3.5" paint-order="stroke">&gt; 400 inw./km² rond steden</text>
              </g>

              <!-- Zuidwestkust rond Perth -->
              <g data-pop-reg="zuidwest" style="cursor:pointer">
                <ellipse cx="168" cy="548" rx="68" ry="82" fill="rgba(47,111,94,${state.r3bRegion === 'zuidwest' ? '0.68' : '0.45'})" stroke="#B4E3D3" stroke-width="${state.r3bRegion === 'zuidwest' ? '4.5' : '2'}" />
                <text x="168" y="544" text-anchor="middle" font-family="Newsreader, Georgia, serif" font-size="22" font-weight="600" fill="#FAF9F5" stroke="#0D1C27" stroke-width="4.5" paint-order="stroke">Zuidwestkust</text>
                <text x="168" y="570" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="15" fill="#D5F5E9" stroke="#0D1C27" stroke-width="3.5" paint-order="stroke">rond Perth</text>
              </g>
            </svg>
          </div>
          <div class="aus-map-legend-bar">
            <span>Klik op een gebied op de kaart of kies hiernaast een regio om de oorzaken te ontdekken.</span>
          </div>
        </div>

        <aside class="aus-card">
          <span class="aus-kicker">BEVOLKING IN AUSTRALIË</span>
          <h2 class="aus-task-prompt" style="margin-bottom:12px">Waar wonen de Australiërs — en waarom?</h2>

          <div class="aus-region-tabs" role="tablist">
            ${DATA.ROUND3_POP.regions
              .map(
                (reg) =>
                  `<button type="button" class="aus-region-btn ${state.r3bRegion === reg.id ? 'is-active' : ''}" data-pop-reg="${reg.id}">${escHtml(reg.shortName)}</button>`
              )
              .join('')}
          </div>

          <div class="aus-region-detail-box">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
              <h3 style="font-family:var(--font-serif);font-size:1.2rem">${escHtml(activeReg.name)}</h3>
              <span class="aus-mini-tag" style="background:${activeReg.color};color:#FAF9F5;border-color:transparent">${escHtml(activeReg.tag)}</span>
            </div>

            <div class="aus-region-kpi" style="margin-bottom:12px">
              <span>Bevolkingsdichtheid</span>
              <strong>${escHtml(activeReg.density)}</strong>
            </div>

            <p style="font-size:0.84rem;font-weight:600;margin-bottom:4px">Waarom?</p>
            <p style="font-size:0.9rem;color:var(--slate-volcanic)">${escHtml(activeReg.why)}</p>
          </div>
        </aside>
      </div>

      <div class="aus-pop-questions-grid">
        ${DATA.ROUND3_POP.questions
          .map((q) => {
            const r = state.results[q.id] || null;
            const hintOpen = !!state.r3bHints[q.id];
            const opts = seededShuffle(q.id, q.options);
            return `
              <article class="aus-card aus-task-panel">
                <div class="aus-task-meta">
                  <span class="aus-task-badge">${escHtml(q.badge)}</span>
                  ${r ? `<span class="mono-note" style="color:${r.correct ? 'var(--aus-good)' : 'var(--aus-err)'}">${r.correct ? '✓ +100 pt' : '0 pt'}</span>` : ''}
                </div>
                <div class="aus-context-box">${escHtml(q.context)}</div>
                <h3 class="aus-task-prompt" style="font-size:1.15rem">${escHtml(q.prompt)}</h3>
                <div class="aus-mc-grid">
                  ${opts
                    .map((opt, idx) => {
                      let cls = '';
                      if (r) {
                        if (opt.correct) cls = 'is-correct';
                        else if (r.meta && r.meta.chosenText === opt.text) cls = 'is-wrong';
                      }
                      return `
                        <button type="button" class="aus-mc-btn ${cls}" data-r3b-q="${q.id}" data-r3b-text="${escHtml(opt.text)}" ${r ? 'disabled' : ''}>
                          <span class="aus-mc-letter">${letters[idx]}</span>
                          <span>${escHtml(opt.text)}</span>
                        </button>
                      `;
                    })
                    .join('')}
                </div>
                ${r ? `<div class="aus-feedback is-${r.status}"><strong>${escHtml(r.title)}</strong><div>${r.message}</div></div>` : ''}
                ${hintOpen ? `<div class="aus-hint-box"><strong>Hint:</strong> ${escHtml(q.hint)}</div>` : ''}
                <div class="aus-task-footer">
                  <button type="button" class="aus-btn aus-btn-ghost" data-r3b-hint="${q.id}" style="padding:6px 12px;font-size:0.82rem">
                    ${hintOpen ? 'Hint verbergen' : 'Hint tonen'}
                  </button>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>

      <div style="display:flex;justify-content:flex-end;margin-top:18px">
        <button type="button" class="aus-btn aus-btn-primary" id="r3b-goto-summary">Bekijk je eindoverzicht &amp; samenvatting →</button>
      </div>
    `;

    container.querySelectorAll('[data-pop-reg]').forEach((el) => {
      el.addEventListener('click', () => {
        state.r3bRegion = el.dataset.popReg;
        render();
      });
    });

    container.querySelectorAll('[data-r3b-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = DATA.ROUND3_POP.questions.find((x) => x.id === btn.dataset.r3bQ);
        if (!q || state.results[q.id]) return;
        const chosenText = btn.dataset.r3bText;
        const opt = q.options.find((o) => o.text === chosenText);
        if (!opt) return;
        const ok = !!opt.correct;
        recordResult(q.id, {
          correct: ok,
          partial: false,
          points: ok ? 100 : 0,
          status: ok ? 'good' : 'err',
          title: ok ? 'Precies! +100 pt' : 'Let goed op het verschil… (0 pt)',
          message: ok ? q.explain : `${opt.why || ''} ${q.explain}`,
          meta: { chosenText }
        });
        render();
      });
    });

    container.querySelectorAll('[data-r3b-hint]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.r3bHint;
        state.r3bHints[id] = !state.r3bHints[id];
        render();
      });
    });

    container.querySelector('#r3b-goto-summary').addEventListener('click', () => goToTab('samenvatting'));
  }

  // --------------------------------------------------------------------------
  // VIEW 4: SAMENVATTING & BRON W20 TABEL (16 steden)
  // --------------------------------------------------------------------------
  function renderSummary(root) {
    const st = getStats();
    const mastered = [];
    const practice = [];

    DATA.CONCEPTS.forEach((c) => {
      const prog = getConceptProgress(c.id);
      const item = Object.assign({}, c, prog);
      if (prog.pct >= 70 && prog.done > 0) mastered.push(item);
      else practice.push(item);
    });

    root.innerHTML = `
      <div class="aus-container">
        <section class="aus-card">
          <span class="aus-kicker">VOORTGANG &amp; SAMENVATTING · H1 AUSTRALIË</span>
          <h1 class="aus-hero-title" style="font-size:clamp(1.6rem,2.6vw,2.15rem)">Jouw resultaten voor Hoofdstuk 1</h1>
          <p class="aus-hero-lead" style="margin-bottom:0">
            Je hebt <strong>${st.attempted} van de ${st.total}</strong> opgaven gemaakt (${st.correct} goed) en <strong>${st.score} punten</strong> verzameld. Onderdelen met minstens 70% goed komen bij <em>“Dit beheers je al”</em>.
          </p>

          <div class="aus-summary-grid">
            <div class="aus-card" style="background:var(--bg-paper);box-shadow:none">
              <h2 style="font-family:var(--font-serif);font-size:1.25rem;color:var(--aus-good)">✓ Dit beheers je al (${mastered.length})</h2>
              <div class="aus-mastery-list">
                ${
                  mastered.length
                    ? mastered
                        .map(
                          (m) => `
                          <div class="aus-mastery-row is-mastered">
                            <div>
                              <div class="aus-mastery-title">${escHtml(m.label)}</div>
                              <div class="aus-mastery-sub">${escHtml(m.desc)}</div>
                            </div>
                            <span class="aus-mastery-score" style="color:var(--aus-good)">${m.done}/${m.total} (${m.pct}%)</span>
                          </div>
                        `
                        )
                        .join('')
                    : `<p class="mono-note">Maak eerst een paar opgaven in Ronde 1, 2 of 3. Zodra je ≥ 70% van een begrip goed hebt, verschijnt het hier in het groen!</p>`
                }
              </div>
            </div>

            <div class="aus-card" style="background:var(--bg-paper);box-shadow:none">
              <h2 style="font-family:var(--font-serif);font-size:1.25rem;color:var(--ink-ocean)">Oefen nog even met… (${practice.length})</h2>
              <div class="aus-mastery-list">
                ${
                  practice.length
                    ? practice
                        .map(
                          (p) => `
                          <div class="aus-mastery-row">
                            <div>
                              <div class="aus-mastery-title">${escHtml(p.label)}</div>
                              <div class="aus-mastery-sub">${p.done}/${p.total} goed (${p.pct}%)</div>
                            </div>
                            <button type="button" class="aus-btn aus-btn-primary" style="padding:6px 12px;font-size:0.8rem" data-jump-concept-round="${p.round}" data-jump-concept-sub="${p.subTab || ''}">
                              Start →
                            </button>
                          </div>
                        `
                        )
                        .join('')
                    : `<p class="mono-note" style="color:var(--aus-good)">Topwerk! Je beheerst alle 8 kernbegrippen van H1 Australië.</p>`
                }
              </div>
            </div>
          </div>

          <details class="aus-card aus-w20-details" style="background:var(--bg-paper);box-shadow:none">
            <summary>
              <span>Bron W20 — Alle 16 wereldsteden &amp; coördinaten (overzichtstabel)</span>
              <span class="mono-note">Klik om open/dicht te klappen ▾</span>
            </summary>
            <div class="aus-w20-table-wrap">
              <table class="aus-w20-table">
                <thead>
                  <tr>
                    <th>Nr.</th>
                    <th>Coördinaten</th>
                    <th>Land</th>
                    <th>Hoofdstad</th>
                  </tr>
                </thead>
                <tbody>
                  ${DATA.BRON_W20.map(
                    (row) => `
                    <tr>
                      <td class="mono-cell">${row.nr}</td>
                      <td class="mono-cell">${escHtml(row.coordText)}</td>
                      <td>${escHtml(row.land)}</td>
                      <td><strong>${escHtml(row.hoofdstad)}</strong></td>
                    </tr>
                  `
                  ).join('')}
                </tbody>
              </table>
            </div>
          </details>

          <div class="aus-summary-actions">
            <button type="button" class="aus-btn aus-btn-secondary" id="btn-sum-start">← Terug naar startscherm</button>
            <button type="button" class="aus-btn aus-btn-danger" id="btn-sum-reset">Alle antwoorden wissen &amp; opnieuw beginnen</button>
          </div>
        </section>
      </div>
    `;

    root.querySelectorAll('[data-jump-concept-round]').forEach((btn) => {
      btn.addEventListener('click', () => {
        goToTab(btn.dataset.jumpConceptRound, btn.dataset.jumpConceptSub || undefined);
      });
    });

    root.querySelector('#btn-sum-start').addEventListener('click', () => goToTab('start'));
    root.querySelector('#btn-sum-reset').addEventListener('click', () => {
      state.results = {};
      state.sortPlaced = {};
      state.sortFeedback = null;
      state.r1Index = 0;
      state.r1Region = 'world';
      state.r1Hints = {};
      state.r1Drafts = {};
      state.r2aIndex = 0;
      state.r2bIndex = 0;
      state.r2bWrongClicks = {};
      state.r2aHintOpen = false;
      state.r2bHintOpen = false;
      state.r2cInsightHint = false;
      state.r3bHints = {};
      goToTab('start');
    });
  }

  // --------------------------------------------------------------------------
  // Hoofdrender
  // --------------------------------------------------------------------------
  function render() {
    updateHeaderUI();
    const root = document.getElementById('aus-app-root');
    if (!root) return;
    if (state.tab === 'start') renderStart(root);
    else if (state.tab === 'ronde1') renderRound1(root);
    else if (state.tab === 'ronde2') renderRound2(root);
    else if (state.tab === 'ronde3') renderRound3(root);
    else renderSummary(root);
  }

  document.addEventListener('DOMContentLoaded', render);
})();
