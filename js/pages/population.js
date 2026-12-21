/* ==========================================================================
   GeoAtlas / Meneer Sijs — Live Wereldbevolkingsdata (World Bank API v2)
   Rechtstreeks verbonden met https://api.worldbank.org/v2/
   ========================================================================== */

(function () {
  'use strict';

  const DATA360_BASE = 'https://data360api.worldbank.org/data360/data';
  const WB_BASE = 'https://api.worldbank.org/v2';
  const IS_LOCALHOST = /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
  const FETCH_TIMEOUT_MS = 12000;

  const REGION_NL = {
    ECS: 'Europa & Centraal-Azië',
    SSF: 'Sub-Sahara Afrika',
    EAS: 'Oost-Azië & Pacific',
    SAS: 'Zuid-Azië',
    LCN: 'Latijns-Amerika',
    MEA: 'Midden-Oosten & N-Afrika',
    NAC: 'Noord-Amerika'
  };

  // Indicators for Choropleth Map (with scientific 5-step cartographic color ramps)
  const INDICATORS = {
    'SP.POP.TOTL': {
      label: 'Bevolkingsaantal',
      unit: 'inwoners',
      format: (v) => formatPopulationCompact(v),
      formatFull: (v) => `${Math.round(v).toLocaleString('nl-NL')} inwoners`,
      breaks: [5e6, 20e6, 60e6, 150e6],
      labels: ['< 5 mln', '5 – 20 mln', '20 – 60 mln', '60 – 150 mln', '> 150 mln'],
      colors: ['#E8E1CE', '#D2C098', '#98AD8E', '#3A6B5B', '#122634']
    },
    'SP.POP.GROW': {
      label: 'Bevolkingsgroei (% per jaar)',
      unit: '%',
      format: (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2).replace('.', ',')}%`,
      formatFull: (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2).replace('.', ',')}% per jaar`,
      breaks: [0, 0.7, 1.5, 2.4],
      labels: ['< 0% (krimp)', '0 – 0,7%', '0,7 – 1,5%', '1,5 – 2,4%', '> 2,4% (sterk)'],
      colors: ['#B86B5E', '#E3D5B8', '#B8C99A', '#4D7E68', '#1A3B32']
    },
    'SP.DYN.LE00.IN': {
      label: 'Levensverwachting bij geboorte',
      unit: 'jaar',
      format: (v) => `${v.toFixed(1).replace('.', ',')} jr`,
      formatFull: (v) => `${v.toFixed(1).replace('.', ',')} jaar`,
      breaks: [62, 69, 75, 80],
      labels: ['< 62 jr', '62 – 69 jr', '69 – 75 jr', '75 – 80 jr', '> 80 jr'],
      colors: ['#D6A684', '#E5D1A4', '#B7C794', '#4B7D68', '#153442']
    },
    'SP.DYN.TFRT.IN': {
      label: 'Vruchtbaarheidscijfer (kinderen per vrouw)',
      unit: 'kinderen/vrouw',
      format: (v) => `${v.toFixed(2).replace('.', ',')}`,
      formatFull: (v) => `${v.toFixed(2).replace('.', ',')} kinderen per vrouw`,
      breaks: [1.6, 2.1, 3.0, 4.2],
      labels: ['< 1,6', '1,6 – 2,1', '2,1 – 3,0', '3,0 – 4,2', '> 4,2'],
      colors: ['#DCE6E8', '#C6D4B8', '#DFC785', '#C8844C', '#8C3B28']
    },
    'SP.URB.TOTL.IN.ZS': {
      label: 'Verstedelijkingsgraad (%)',
      unit: '%',
      format: (v) => `${v.toFixed(1).replace('.', ',')}%`,
      formatFull: (v) => `${v.toFixed(1).replace('.', ',')}% woont in steden`,
      breaks: [30, 50, 68, 82],
      labels: ['< 30%', '30 – 50%', '50 – 68%', '68 – 82%', '> 82%'],
      colors: ['#E6DFCE', '#CBB993', '#8CA69A', '#346373', '#122634']
    },
    'EN.POP.DNST': {
      label: 'Bevolkingsdichtheid (inwoners per km²)',
      unit: 'inw/km²',
      format: (v) => `${Math.round(v).toLocaleString('nl-NL')} /km²`,
      formatFull: (v) => `${Math.round(v).toLocaleString('nl-NL')} inwoners per km²`,
      breaks: [25, 80, 200, 450],
      labels: ['< 25', '25 – 80', '80 – 200', '200 – 450', '> 450 /km²'],
      colors: ['#EAE4D3', '#D4C095', '#A9A978', '#4E6E58', '#152E3C']
    }
  };

  // In-memory cache for fast switching
  const state = {
    countriesMap: {},        // iso3 -> { iso3, name, regionId, regionName }
    isoNlNames: {},          // iso3 -> Dutch name from Natural Earth
    indicatorLatest: {},     // indicatorId -> { iso3: { value, year } }
    seriesCache: {},         // `${iso3}_${indicatorId}` -> [{ year, value }]
    inFlightLatest: {},      // indicatorId -> Promise
    inFlightSeries: {},      // `${iso3}_${indicatorId}` -> Promise
    profileSeq: 0,
    chartSeq: 0,
    activeMapIndicator: 'SP.POP.TOTL',
    primaryIso: 'WLD',
    compareIso: '',
    chartMode: 'population',
    pinnedChartYear: null,
    regionFilter: 'all',
    searchQuery: '',
    sortBy: 'pop',
    sortDir: 'desc'
  };

  function formatPopulationCompact(val) {
    if (val == null || isNaN(val)) return '—';
    if (val >= 1e9) return `${(val / 1e9).toFixed(2).replace('.', ',')} mld`;
    if (val >= 1e6) return `${(val / 1e6).toFixed(1).replace('.', ',')} mln`;
    if (val >= 1e3) return `${Math.round(val / 1e3).toLocaleString('nl-NL')} duizend`;
    return Math.round(val).toLocaleString('nl-NL');
  }

  function formatNumberNl(val, decimals = 1) {
    if (val == null || isNaN(val)) return '—';
    return val.toLocaleString('nl-NL', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  async function fetchJsonWithTimeout(url, timeoutMs = FETCH_TIMEOUT_MS) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const res = await fetch(url, controller ? { signal: controller.signal } : undefined);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function toData360Indicator(indicatorId) {
    return `WB_WDI_${indicatorId.replace(/\./g, '_')}`;
  }

  async function fetchData360Page(queryString) {
    // Data360 API serves Access-Control-Allow-Origin: * directly; fall back to local proxy only if direct fails
    const urls = IS_LOCALHOST
      ? [`${DATA360_BASE}?${queryString}`, `/api/data360/data?${queryString}`]
      : [`${DATA360_BASE}?${queryString}`];

    let lastErr = null;
    for (const url of urls) {
      try {
        const json = await fetchJsonWithTimeout(url, FETCH_TIMEOUT_MS);
        if (json && Array.isArray(json.value)) return json;
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error('World Bank Data360 API request failed');
  }

  async function fetchData360Rows(baseQuery, maxPages = 3) {
    const allRows = [];
    let skip = 0;
    for (let page = 0; page < maxPages; page++) {
      const qs = skip > 0 ? `${baseQuery}&skip=${skip}` : baseQuery;
      const json = await fetchData360Page(qs);
      const batch = json.value || [];
      allRows.push(...batch);
      const total = Number(json.count || 0);
      if (batch.length === 0 || allRows.length >= total) break;
      skip += batch.length;
    }
    return allRows;
  }

  async function wbFetch(endpoint) {
    // Secondary fallback to classic World Bank API v2 (direct CORS first, local proxy fallback)
    const urls = IS_LOCALHOST
      ? [`${WB_BASE}${endpoint}`, `/api/worldbank${endpoint}`]
      : [`${WB_BASE}${endpoint}`];

    let lastErr = null;
    for (const url of urls) {
      try {
        const json = await fetchJsonWithTimeout(url, 9000);
        if (Array.isArray(json) && json.length > 1) return json[1] || [];
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error('World Bank API request failed');
  }

  function getRecentYearsParam() {
    const cur = new Date().getFullYear();
    return [cur - 3, cur - 2, cur - 1, cur].join(',');
  }

  async function fetchIndicatorLatestAll(indicatorId) {
    if (state.indicatorLatest[indicatorId]) return state.indicatorLatest[indicatorId];
    if (state.inFlightLatest[indicatorId]) return state.inFlightLatest[indicatorId];

    const promise = (async () => {
      const map = {};

      // Primary: World Bank Data360 API (fast, live, CORS-enabled)
      try {
        const indCode = toData360Indicator(indicatorId);
        const yearsParam = getRecentYearsParam();
        const rows = await fetchData360Rows(
          `DATABASE_ID=WB_WDI&INDICATOR=${encodeURIComponent(indCode)}&TIME_PERIOD=${yearsParam}`,
          3
        );
        rows.forEach((r) => {
          if (r.SEX && r.SEX !== '_T') return;
          const iso = r.REF_AREA;
          if (!iso || r.OBS_VALUE === null || r.OBS_VALUE === undefined || r.OBS_VALUE === '') return;
          const val = Number(r.OBS_VALUE);
          const yr = String(r.TIME_PERIOD || '');
          if (!Number.isFinite(val) || !yr) return;
          if (!map[iso] || Number(yr) > Number(map[iso].year)) {
            map[iso] = { value: val, year: yr };
          }
        });
      } catch (_) {
        // Fall through to classic API v2 fallback
      }

      // Fallback: Classic World Bank API v2
      if (Object.keys(map).length === 0) {
        const rows = await wbFetch(`/country/all/indicator/${indicatorId}?format=json&mrnev=1&per_page=350`);
        rows.forEach((r) => {
          const iso = r.countryiso3code;
          if (iso && r.value !== null && r.value !== undefined) {
            const val = Number(r.value);
            if (Number.isFinite(val)) {
              map[iso] = { value: val, year: String(r.date) };
            }
          }
        });
      }

      if (Object.keys(map).length === 0) {
        throw new Error(`No data returned for ${indicatorId}`);
      }

      state.indicatorLatest[indicatorId] = map;
      return map;
    })();

    state.inFlightLatest[indicatorId] = promise;
    try {
      return await promise;
    } finally {
      delete state.inFlightLatest[indicatorId];
    }
  }

  async function fetchCountrySeries(iso3, indicatorId) {
    const key = `${iso3}_${indicatorId}`;
    if (state.seriesCache[key]) return state.seriesCache[key];
    if (state.inFlightSeries[key]) return state.inFlightSeries[key];

    const promise = (async () => {
      const byYear = new Map();

      // Primary: World Bank Data360 API
      try {
        const indCode = toData360Indicator(indicatorId);
        const rows = await fetchData360Rows(
          `DATABASE_ID=WB_WDI&INDICATOR=${encodeURIComponent(indCode)}&REF_AREA=${encodeURIComponent(iso3)}`,
          2
        );
        rows.forEach((r) => {
          if (r.SEX && r.SEX !== '_T') return;
          if (r.OBS_VALUE === null || r.OBS_VALUE === undefined || r.OBS_VALUE === '') return;
          const yr = parseInt(r.TIME_PERIOD, 10);
          const val = Number(r.OBS_VALUE);
          if (Number.isFinite(yr) && yr >= 1960 && Number.isFinite(val)) {
            byYear.set(yr, val);
          }
        });
      } catch (_) {
        // Fall through to classic API v2 fallback
      }

      // Fallback: Classic World Bank API v2 (without brittle date range filter)
      if (byYear.size === 0) {
        const rows = await wbFetch(`/country/${encodeURIComponent(iso3)}/indicator/${indicatorId}?format=json&per_page=100`);
        rows.forEach((r) => {
          if (r.value === null || r.value === undefined) return;
          const yr = parseInt(r.date, 10);
          const val = Number(r.value);
          if (Number.isFinite(yr) && yr >= 1960 && Number.isFinite(val)) {
            byYear.set(yr, val);
          }
        });
      }

      const series = Array.from(byYear.entries())
        .map(([year, value]) => ({ year, value }))
        .sort((a, b) => a.year - b.year);

      if (series.length > 0) {
        state.seriesCache[key] = series;
      }
      return series;
    })();

    state.inFlightSeries[key] = promise;
    try {
      return await promise;
    } finally {
      delete state.inFlightSeries[key];
    }
  }

  function getCountryName(iso3) {
    if (iso3 === 'WLD') return 'Wereld';
    if (state.isoNlNames[iso3]) return state.isoNlNames[iso3];
    if (state.countriesMap[iso3]) return state.countriesMap[iso3].name;
    return iso3;
  }

  function getColorForValue(indCfg, value) {
    if (value == null || isNaN(value)) return '#D9D5C7';
    const { breaks, colors } = indCfg;
    for (let i = 0; i < breaks.length; i++) {
      if (value < breaks[i]) return colors[i];
    }
    return colors[colors.length - 1];
  }

  /* ========================================================================
     1. Build & Color Choropleth World Map
     ======================================================================== */
  function buildChoroplethSvg() {
    const container = document.getElementById('choropleth-container');
    const geoCountries = window.GEO_COUNTRIES_ISO || [];
    if (!container || geoCountries.length === 0) return;

    geoCountries.forEach((c) => {
      if (c.iso3 && c.name) state.isoNlNames[c.iso3] = c.name;
    });

    const graticule = [];
    for (let x = 100; x < 1000; x += 100) {
      graticule.push(`<line x1="${x}" y1="0" x2="${x}" y2="465" stroke="#5E95B5" stroke-width="0.45" opacity="0.3" />`);
    }
    for (let y = 80; y < 465; y += 85) {
      graticule.push(`<line x1="0" y1="${y}" x2="1000" y2="${y}" stroke="#5E95B5" stroke-width="0.45" opacity="0.3" />`);
    }

    const pathsMarkup = geoCountries.map((c) =>
      `<path class="choro-country" data-iso="${c.iso3}" d="${c.d}" fill="#DDD8CA"><title>${c.name}</title></path>`
    ).join('');

    container.innerHTML = `
      <svg class="world-svg" id="choro-svg" viewBox="0 15 1000 445" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Thematische wereldkaart op basis van World Bank-data">
        <rect x="0" y="0" width="1000" height="475" fill="#B0D7EC" />
        <g pointer-events="none">${graticule.join('')}</g>
        <g id="choro-countries-layer">${pathsMarkup}</g>
      </svg>
    `;

    const svgEl = document.getElementById('choro-svg');
    const readoutCountry = document.getElementById('readout-country');
    const readoutValue = document.getElementById('readout-value');

    svgEl.addEventListener('pointerover', (e) => {
      const path = e.target.closest('.choro-country');
      if (!path) return;
      const iso = path.dataset.iso;
      const indId = state.activeMapIndicator;
      const cfg = INDICATORS[indId];
      const latestMap = state.indicatorLatest[indId] || {};
      const entry = latestMap[iso];
      const cName = getCountryName(iso);
      const region = state.countriesMap[iso] ? state.countriesMap[iso].regionName : '';

      readoutCountry.textContent = region ? `${cName} · ${region}` : cName;
      readoutValue.textContent = entry
        ? `${cfg.formatFull(entry.value)} (${entry.year})`
        : 'Geen recente World Bank-meting beschikbaar';
    });

    svgEl.addEventListener('pointerleave', () => {
      readoutCountry.textContent = 'Beweeg over een land op de kaart';
      readoutValue.textContent = 'Klik op een land voor het volledige demografische profiel';
    });

    svgEl.addEventListener('click', (e) => {
      const path = e.target.closest('.choro-country');
      if (!path) return;
      const iso = path.dataset.iso;
      if (iso) {
        selectPrimaryCountry(iso, true);
      }
    });
  }

  async function updateChoroplethIndicator(indicatorId) {
    state.activeMapIndicator = indicatorId;
    const cfg = INDICATORS[indicatorId];
    const codeLabel = document.getElementById('choropleth-indicator-code');
    const legendBar = document.getElementById('choropleth-legend');

    if (codeLabel) codeLabel.textContent = `Indicator: ${indicatorId} · Laden…`;

    // Update tab UI
    document.querySelectorAll('#choropleth-tabs [data-indicator]').forEach((btn) => {
      const active = btn.dataset.indicator === indicatorId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    // Render legend scale immediately
    if (legendBar && cfg) {
      legendBar.innerHTML = `
        <div class="choro-scale">
          ${cfg.colors.map((col, idx) => `
            <span class="choro-scale-item">
              <span class="choro-swatch" style="background:${col};"></span>
              <span>${cfg.labels[idx]}</span>
            </span>
          `).join('')}
          <span class="choro-scale-item">
            <span class="choro-swatch" style="background:#D9D5C7;"></span>
            <span>Geen data</span>
          </span>
        </div>
        <span class="mono-note">Bron: World Bank (${indicatorId})</span>
      `;
    }

    try {
      const latestMap = await fetchIndicatorLatestAll(indicatorId);
      const svgEl = document.getElementById('choro-svg');
      if (svgEl) {
        let latestYear = '';
        svgEl.querySelectorAll('.choro-country').forEach((path) => {
          const iso = path.dataset.iso;
          const entry = latestMap[iso];
          path.setAttribute('fill', getColorForValue(cfg, entry ? entry.value : null));
          if (entry && entry.year > latestYear) latestYear = entry.year;
        });
        if (codeLabel) {
          codeLabel.textContent = `Indicator: ${indicatorId} · Meest recente data t/m ${latestYear || 'heden'}`;
        }
      }
    } catch (err) {
      if (codeLabel) codeLabel.textContent = `Fout bij ophalen ${indicatorId}`;
    }
  }

  /* ========================================================================
     2. Country Profile & Interactive SVG Time-Series Chart (1960–heden)
     ======================================================================== */
  async function selectPrimaryCountry(iso3, scrollToAnalysis = false) {
    state.primaryIso = iso3;

    // Sync dropdowns & quick chips & map selection & table row
    const selPrimary = document.getElementById('select-primary-country');
    if (selPrimary && selPrimary.value !== iso3) selPrimary.value = iso3;

    document.querySelectorAll('#quick-country-picks [data-pick-country]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.pickCountry === iso3);
    });

    document.querySelectorAll('#choro-svg .choro-country').forEach((p) => {
      p.classList.toggle('is-selected', p.dataset.iso === iso3);
    });

    document.querySelectorAll('#countries-table-body tr').forEach((tr) => {
      tr.classList.toggle('is-active-row', tr.dataset.iso === iso3);
    });

    if (scrollToAnalysis) {
      const sec = document.getElementById('landenanalyse');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    await Promise.all([renderCountryProfile(iso3), renderActiveChart()]);
  }

  async function renderCountryProfile(iso3) {
    const seq = ++state.profileSeq;
    const nameEl = document.getElementById('profile-name');
    const regEl = document.getElementById('profile-region');
    const gridEl = document.getElementById('profile-metrics-grid');
    const dtmTextEl = document.getElementById('profile-dtm-text');

    const cName = getCountryName(iso3);
    const region = iso3 === 'WLD'
      ? 'Mondiaal totaal / gemiddelde'
      : (state.countriesMap[iso3] ? state.countriesMap[iso3].regionName : 'Landprofiel');

    nameEl.textContent = cName;
    regEl.textContent = `${region} · ISO ${iso3}`;
    gridEl.innerHTML = '<div class="pop-loading-note">Indicatieve kerncijfers laden…</div>';

    // Ensure key latest indicators are available
    const needed = ['SP.POP.TOTL', 'SP.POP.GROW', 'SP.DYN.LE00.IN', 'SP.DYN.TFRT.IN', 'SP.URB.TOTL.IN.ZS', 'EN.POP.DNST'];
    await Promise.all(needed.map((id) => fetchIndicatorLatestAll(id).catch(() => ({}))));

    // Also fetch latest birth & death rate for demographic transition interpretation
    const [birthSeries, deathSeries] = await Promise.all([
      fetchCountrySeries(iso3, 'SP.DYN.CBRT.IN').catch(() => []),
      fetchCountrySeries(iso3, 'SP.DYN.CDRT.IN').catch(() => [])
    ]);
    if (seq !== state.profileSeq) return;
    const latestBirth = birthSeries.length ? birthSeries[birthSeries.length - 1] : null;
    const latestDeath = deathSeries.length ? deathSeries[deathSeries.length - 1] : null;

    const getVal = (id) => (state.indicatorLatest[id] && state.indicatorLatest[id][iso3]) || null;

    const pop = getVal('SP.POP.TOTL');
    const grow = getVal('SP.POP.GROW');
    const life = getVal('SP.DYN.LE00.IN');
    const fert = getVal('SP.DYN.TFRT.IN');
    const urb = getVal('SP.URB.TOTL.IN.ZS');
    const dens = getVal('EN.POP.DNST');

    const tiles = [
      { label: 'Bevolking', val: pop ? formatPopulationCompact(pop.value) : '—', year: pop ? pop.year : '' },
      { label: 'Groei per jaar', val: grow ? `${grow.value >= 0 ? '+' : ''}${formatNumberNl(grow.value, 2)}%` : '—', year: grow ? grow.year : '' },
      { label: 'Geboortecijfer', val: latestBirth ? `${formatNumberNl(latestBirth.value, 1)} ‰` : '—', year: latestBirth ? `${latestBirth.year} (per 1.000)` : '' },
      { label: 'Sterftecijfer', val: latestDeath ? `${formatNumberNl(latestDeath.value, 1)} ‰` : '—', year: latestDeath ? `${latestDeath.year} (per 1.000)` : '' },
      { label: 'Levensverwachting', val: life ? `${formatNumberNl(life.value, 1)} jaar` : '—', year: life ? life.year : '' },
      { label: 'Vruchtbaarheid', val: fert ? `${formatNumberNl(fert.value, 2)} kind/vr` : '—', year: fert ? fert.year : '' },
      { label: 'Verstedelijking', val: urb ? `${formatNumberNl(urb.value, 1)}%` : '—', year: urb ? urb.year : '' },
      { label: 'Dichtheid', val: dens ? `${Math.round(dens.value).toLocaleString('nl-NL')} /km²` : '—', year: dens ? dens.year : '' }
    ];

    gridEl.innerHTML = tiles.map((t) => `
      <div class="pop-metric-tile">
        <span class="pop-metric-tile-label">${t.label}</span>
        <span class="pop-metric-tile-val">${t.val}</span>
        <span class="pop-metric-tile-year">${t.year || '—'}</span>
      </div>
    `).join('');

    // Educational Demographic Transition Model interpretation
    if (latestBirth && latestDeath) {
      const b = latestBirth.value;
      const d = latestDeath.value;
      const natural = b - d;
      let phaseDesc = '';
      if (b > 28 && d < 14) {
        phaseDesc = `Fase 2 (sterke bevolkingsgroei): hoog geboortecijfer (${formatNumberNl(b, 1)}‰) en sterk gedaald sterftecijfer (${formatNumberNl(d, 1)}‰) zorgen voor een groot geboorteoverschot (+${formatNumberNl(natural, 1)}‰).`;
      } else if (b > 16 && natural > 5) {
        phaseDesc = `Fase 3 (afnemende groei): het geboortecijfer (${formatNumberNl(b, 1)}‰) daalt richting het lage sterftecijfer (${formatNumberNl(d, 1)}‰), maar de bevolking groeit nog gestaag.`;
      } else if (natural >= 0) {
        phaseDesc = `Fase 4 (laag evenwicht): zowel geboorte (${formatNumberNl(b, 1)}‰) als sterfte (${formatNumberNl(d, 1)}‰) zijn laag; de natuurlijke bevolkingsgroei is gering.`;
      } else {
        phaseDesc = `Fase 5 (vergrijzing & krimp): het sterftecijfer (${formatNumberNl(d, 1)}‰) ligt hoger dan het geboortecijfer (${formatNumberNl(b, 1)}‰), wat wijst op natuurlijke bevolkingskrimp (${formatNumberNl(natural, 1)}‰).`;
      }
      dtmTextEl.textContent = phaseDesc;
    } else {
      dtmTextEl.textContent = 'Selecteer het tabblad Geboorte- & sterftecijfer om het verloop sinds 1960 in beeld te brengen.';
    }
  }

  async function renderActiveChart() {
    const seq = ++state.chartSeq;
    const stageEl = document.getElementById('chart-stage');
    const legendEl = document.getElementById('chart-series-legend');
    const sourceEl = document.getElementById('chart-source-code');
    const hoverReadout = document.getElementById('chart-hover-readout');

    stageEl.innerHTML = '<div class="pop-loading-note">Tijdreeks ophalen bij World Bank…</div>';
    hoverReadout.textContent = 'Beweeg over de grafiek voor exacte jaarcijfers';

    const iso1 = state.primaryIso;
    const iso2 = state.compareIso && state.compareIso !== iso1 ? state.compareIso : '';
    const name1 = getCountryName(iso1);
    const name2 = iso2 ? getCountryName(iso2) : '';

    try {
      let datasets = [];
      let yFormatter = (v) => formatNumberNl(v, 1);
      let unitLabel = '';

      if (state.chartMode === 'dtm') {
        const [birth, death] = await Promise.all([
          fetchCountrySeries(iso1, 'SP.DYN.CBRT.IN'),
          fetchCountrySeries(iso1, 'SP.DYN.CDRT.IN')
        ]);
        if (seq !== state.chartSeq) return;
        datasets = [
          { label: `${name1} · Geboortecijfer (‰)`, color: '#214037', data: birth },
          { label: `${name1} · Sterftecijfer (‰)`, color: '#A84232', data: death }
        ];
        yFormatter = (v) => `${formatNumberNl(v, 1)}‰`;
        unitLabel = 'per 1.000 inw.';
        sourceEl.textContent = 'World Bank: SP.DYN.CBRT.IN & SP.DYN.CDRT.IN';
      } else {
        const modeMap = {
          population: { code: 'SP.POP.TOTL', fmt: (v) => formatPopulationCompact(v), unit: 'inwoners' },
          life: { code: 'SP.DYN.LE00.IN', fmt: (v) => `${formatNumberNl(v, 1)} jr`, unit: 'jaar' },
          urban: { code: 'SP.URB.TOTL.IN.ZS', fmt: (v) => `${formatNumberNl(v, 1)}%`, unit: '% stedelijk' }
        };
        const cfg = modeMap[state.chartMode] || modeMap.population;
        const [s1, s2] = await Promise.all([
          fetchCountrySeries(iso1, cfg.code),
          iso2 ? fetchCountrySeries(iso2, cfg.code) : Promise.resolve(null)
        ]);
        if (seq !== state.chartSeq) return;
        datasets.push({ label: name1, color: '#122634', data: s1 });
        if (iso2 && s2) {
          datasets.push({ label: name2, color: '#B5894B', data: s2 });
        }
        yFormatter = cfg.fmt;
        unitLabel = cfg.unit;
        sourceEl.textContent = `World Bank: ${cfg.code}`;
      }

      // Render chart legend
      legendEl.innerHTML = datasets.map((ds) => `
        <span class="chart-legend-item">
          <span class="chart-legend-line" style="background:${ds.color};"></span>
          <span>${ds.label}</span>
        </span>
      `).join('');

      drawSvgLineChart(stageEl, datasets, yFormatter, unitLabel, hoverReadout);
    } catch (err) {
      if (seq !== state.chartSeq) return;
      stageEl.innerHTML = '<div class="pop-loading-note">Kon de tijdreeks niet laden van World Bank. Probeer een ander land of ververs de pagina.</div>';
    }
  }

  function drawSvgLineChart(container, datasets, yFormatter, unitLabel, hoverReadout) {
    const allPts = datasets.flatMap((d) => d.data);
    if (allPts.length === 0) {
      container.innerHTML = '<div class="pop-loading-note">Geen historische gegevens beschikbaar voor deze selectie.</div>';
      return;
    }

    const W = 680;
    const H = 310;
    const pad = { top: 18, right: 20, bottom: 34, left: 66 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const minYear = Math.min(...allPts.map((p) => p.year));
    const maxYear = Math.max(...allPts.map((p) => p.year));
    let minVal = Math.min(...allPts.map((p) => p.value));
    let maxVal = Math.max(...allPts.map((p) => p.value));

    if (state.chartMode === 'population' || state.chartMode === 'dtm' || state.chartMode === 'urban') {
      minVal = Math.min(0, minVal);
    } else {
      minVal = Math.max(0, Math.floor(minVal / 5) * 5 - 5);
    }
    if (maxVal <= minVal) maxVal = minVal + 10;
    maxVal = maxVal * 1.06;

    const xScale = (yr) => pad.left + ((yr - minYear) / Math.max(1, maxYear - minYear)) * plotW;
    const yScale = (val) => pad.top + plotH - ((val - minVal) / (maxVal - minVal)) * plotH;

    // Horizontal grid ticks (5 levels)
    const yTicks = [];
    for (let i = 0; i <= 4; i++) {
      const v = minVal + ((maxVal - minVal) * i) / 4;
      const y = yScale(v);
      yTicks.push(`
        <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" stroke="rgba(18,38,52,0.1)" stroke-width="1" />
        <text x="${pad.left - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10" fill="#5F666C">${yFormatter(v)}</text>
      `);
    }

    // X-axis year ticks (every 10 years)
    const xTicks = [];
    const firstDecade = Math.ceil(minYear / 10) * 10;
    for (let yr = firstDecade; yr <= maxYear; yr += 10) {
      const x = xScale(yr);
      xTicks.push(`
        <line x1="${x.toFixed(1)}" y1="${pad.top + plotH}" x2="${x.toFixed(1)}" y2="${pad.top + plotH + 5}" stroke="rgba(18,38,52,0.28)" />
        <text x="${x.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10" fill="#5F666C">${yr}</text>
      `);
    }

    // Series paths (and subtle shaded gap between birth & death rate in DTM mode!)
    let dtmGapMarkup = '';
    if (state.chartMode === 'dtm' && datasets.length === 2 && datasets[0].data.length && datasets[1].data.length) {
      const dMap = new Map(datasets[1].data.map((p) => [p.year, p.value]));
      const shared = datasets[0].data.filter((p) => dMap.has(p.year));
      if (shared.length > 2) {
        const upper = shared.map((p) => `${xScale(p.year).toFixed(1)},${yScale(p.value).toFixed(1)}`).join(' L');
        const lower = [...shared].reverse().map((p) => `${xScale(p.year).toFixed(1)},${yScale(dMap.get(p.year)).toFixed(1)}`).join(' L');
        dtmGapMarkup = `<path d="M${upper} L${lower} Z" fill="rgba(33, 64, 55, 0.1)" />`;
      }
    }

    const linesMarkup = datasets.map((ds) => {
      if (ds.data.length === 0) return '';
      const dStr = ds.data
        .map((p, i) => `${i === 0 ? 'M' : 'L'}${xScale(p.year).toFixed(1)},${yScale(p.value).toFixed(1)}`)
        .join(' ');
      const last = ds.data[ds.data.length - 1];
      return `
        <path d="${dStr}" fill="none" stroke="${ds.color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" />
        <circle cx="${xScale(last.year).toFixed(1)}" cy="${yScale(last.value).toFixed(1)}" r="3.4" fill="${ds.color}" />
      `;
    }).join('');

    container.innerHTML = `
      <svg class="pop-chart-svg" id="pop-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Historische bevolkingsgrafiek ${minYear} tot ${maxYear}">
        ${yTicks.join('')}
        ${xTicks.join('')}
        <line x1="${pad.left}" y1="${pad.top + plotH}" x2="${W - pad.right}" y2="${pad.top + plotH}" stroke="rgba(18,38,52,0.3)" />
        ${dtmGapMarkup}
        ${linesMarkup}
        <line id="chart-crosshair" x1="0" y1="${pad.top}" x2="0" y2="${pad.top + plotH}" stroke="rgba(18,38,52,0.45)" stroke-dasharray="3 3" opacity="0" />
        <g id="chart-year-tag" opacity="0">
          <rect id="chart-year-tag-bg" x="0" y="${pad.top - 15}" width="42" height="17" rx="2" fill="#122634" />
          <text id="chart-year-tag-txt" x="0" y="${pad.top - 3}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#FAF9F5"></text>
        </g>
        <g id="chart-hover-dots"></g>
        <rect id="chart-hit-rect" x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}" fill="transparent" />
      </svg>
    `;

    // Interactive hover + click-to-pin year selection
    const svgEl = document.getElementById('pop-chart-svg');
    const hitRect = document.getElementById('chart-hit-rect');
    const crosshair = document.getElementById('chart-crosshair');
    const yearTag = document.getElementById('chart-year-tag');
    const yearTagBg = document.getElementById('chart-year-tag-bg');
    const yearTagTxt = document.getElementById('chart-year-tag-txt');
    const dotsGroup = document.getElementById('chart-hover-dots');
    const readoutBar = document.getElementById('chart-readout-bar');
    const unpinBtn = document.getElementById('btn-chart-unpin');

    function getYearFromEvent(e) {
      const rect = svgEl.getBoundingClientRect();
      const relX = ((e.clientX - rect.left) / rect.width) * W;
      const yearRaw = minYear + ((relX - pad.left) / plotW) * (maxYear - minYear);
      return Math.round(Math.max(minYear, Math.min(maxYear, yearRaw)));
    }

    function showYearState(yr, isPinned) {
      const cx = xScale(yr);
      crosshair.setAttribute('x1', cx.toFixed(1));
      crosshair.setAttribute('x2', cx.toFixed(1));
      crosshair.setAttribute('opacity', '1');
      if (isPinned) {
        crosshair.removeAttribute('stroke-dasharray');
        crosshair.setAttribute('stroke', '#122634');
        crosshair.setAttribute('stroke-width', '1.4');
      } else {
        crosshair.setAttribute('stroke-dasharray', '3 3');
        crosshair.setAttribute('stroke', 'rgba(18,38,52,0.45)');
        crosshair.setAttribute('stroke-width', '1');
      }

      // Crisp SVG year pill at top of crosshair
      const clampedTagX = Math.max(pad.left + 22, Math.min(W - pad.right - 22, cx));
      yearTagBg.setAttribute('x', (clampedTagX - 21).toFixed(1));
      yearTagTxt.setAttribute('x', clampedTagX.toFixed(1));
      yearTagTxt.textContent = String(yr);
      yearTag.setAttribute('opacity', '1');

      const itemsHtml = [];
      const dots = [];
      datasets.forEach((ds) => {
        const pt = ds.data.find((p) => p.year === yr);
        if (pt) {
          const cy = yScale(pt.value);
          itemsHtml.push(
            `<span class="readout-series-val"><span class="readout-dot" style="background:${ds.color};"></span>${ds.label}: <strong>${yFormatter(pt.value)}</strong></span>`
          );
          if (isPinned) {
            dots.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="7" fill="none" stroke="${ds.color}" stroke-width="1.5" opacity="0.45" />`);
          }
          dots.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${isPinned ? '4.8' : '4.2'}" fill="${ds.color}" stroke="#FAF9F5" stroke-width="1.6" />`);
        }
      });
      dotsGroup.innerHTML = dots.join('');

      if (itemsHtml.length) {
        hoverReadout.innerHTML = `<span class="readout-year-badge">${yr}</span>${itemsHtml.join('')}`;
      }
      if (readoutBar) readoutBar.classList.toggle('is-pinned', isPinned);
      if (unpinBtn) unpinBtn.classList.toggle('is-hidden', !isPinned);
    }

    function clearYearState() {
      crosshair.setAttribute('opacity', '0');
      yearTag.setAttribute('opacity', '0');
      dotsGroup.innerHTML = '';
      hoverReadout.textContent = `Beweeg over de grafiek of klik op een jaar om vast te zetten (${unitLabel})`;
      if (readoutBar) readoutBar.classList.remove('is-pinned');
      if (unpinBtn) unpinBtn.classList.add('is-hidden');
    }

    // Restore previously pinned year when switching chart tabs if still in range
    if (state.pinnedChartYear !== null && state.pinnedChartYear >= minYear && state.pinnedChartYear <= maxYear) {
      showYearState(state.pinnedChartYear, true);
    } else {
      state.pinnedChartYear = null;
      clearYearState();
    }

    hitRect.addEventListener('pointermove', (e) => {
      if (state.pinnedChartYear !== null) return;
      showYearState(getYearFromEvent(e), false);
    });

    hitRect.addEventListener('pointerleave', () => {
      if (state.pinnedChartYear !== null) return;
      clearYearState();
    });

    hitRect.addEventListener('click', (e) => {
      const yr = getYearFromEvent(e);
      if (state.pinnedChartYear === yr) {
        state.pinnedChartYear = null;
        showYearState(yr, false);
      } else {
        state.pinnedChartYear = yr;
        showYearState(yr, true);
      }
    });

    if (unpinBtn) {
      unpinBtn.onclick = () => {
        state.pinnedChartYear = null;
        clearYearState();
      };
    }
  }

  /* ========================================================================
     3. Searchable & Sortable Countries Table
     ======================================================================== */
  function renderCountriesTable() {
    const tbody = document.getElementById('countries-table-body');
    const countLabel = document.getElementById('table-count-label');
    if (!tbody) return;

    const popMap = state.indicatorLatest['SP.POP.TOTL'] || {};
    const growMap = state.indicatorLatest['SP.POP.GROW'] || {};
    const densMap = state.indicatorLatest['EN.POP.DNST'] || {};
    const lifeMap = state.indicatorLatest['SP.DYN.LE00.IN'] || {};
    const urbMap = state.indicatorLatest['SP.URB.TOTL.IN.ZS'] || {};

    const q = state.searchQuery.trim().toLowerCase();
    const rows = Object.values(state.countriesMap)
      .filter((c) => {
        if (state.regionFilter !== 'all' && c.regionId !== state.regionFilter) return false;
        const popEntry = popMap[c.iso3];
        if (!popEntry) return false;
        if (q) {
          const nl = getCountryName(c.iso3).toLowerCase();
          return nl.includes(q) || c.name.toLowerCase().includes(q) || c.iso3.toLowerCase().includes(q);
        }
        return true;
      })
      .map((c) => ({
        iso3: c.iso3,
        name: getCountryName(c.iso3),
        regionName: c.regionName,
        pop: popMap[c.iso3] ? popMap[c.iso3].value : null,
        growth: growMap[c.iso3] ? growMap[c.iso3].value : null,
        density: densMap[c.iso3] ? densMap[c.iso3].value : null,
        life: lifeMap[c.iso3] ? lifeMap[c.iso3].value : null,
        urban: urbMap[c.iso3] ? urbMap[c.iso3].value : null
      }));

    // Sort rows
    const dir = state.sortDir === 'asc' ? 1 : -1;
    rows.sort((a, b) => {
      if (state.sortBy === 'name') return a.name.localeCompare(b.name, 'nl') * dir;
      const va = a[state.sortBy];
      const vb = b[state.sortBy];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      return (va - vb) * dir;
    });

    if (countLabel) {
      countLabel.textContent = `${rows.length} landen met live World Bank-data`;
    }

    if (rows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="pop-table-loading">Geen landen gevonden voor deze zoekopdracht.</td></tr>';
      return;
    }

    // Display top 40 (or all matching when searching/filtering) for fast, crisp scrolling
    const visibleRows = q || state.regionFilter !== 'all' ? rows : rows.slice(0, 40);

    tbody.innerHTML = visibleRows.map((r, idx) => {
      const growCls = r.growth != null ? (r.growth >= 0 ? 'growth-pos' : 'growth-neg') : '';
      const growTxt = r.growth != null ? `${r.growth >= 0 ? '+' : ''}${formatNumberNl(r.growth, 2)}%` : '—';
      return `
        <tr data-iso="${r.iso3}" class="${r.iso3 === state.primaryIso ? 'is-active-row' : ''}">
          <td class="col-rank">${idx + 1}</td>
          <td class="pop-table-country-name">${r.name}</td>
          <td class="pop-table-region">${r.regionName}</td>
          <td class="num">${r.pop != null ? Math.round(r.pop).toLocaleString('nl-NL') : '—'}</td>
          <td class="num ${growCls}">${growTxt}</td>
          <td class="num">${r.density != null ? `${Math.round(r.density).toLocaleString('nl-NL')} /km²` : '—'}</td>
          <td class="num">${r.life != null ? `${formatNumberNl(r.life, 1)} jr` : '—'}</td>
          <td class="num">${r.urban != null ? `${formatNumberNl(r.urban, 1)}%` : '—'}</td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('tr[data-iso]').forEach((tr) => {
      tr.addEventListener('click', () => selectPrimaryCountry(tr.dataset.iso, true));
    });
  }

  /* ========================================================================
     4. Populate Country Selectors & Global Hero KPIs
     ======================================================================== */
  function populateCountrySelects() {
    const sel1 = document.getElementById('select-primary-country');
    const sel2 = document.getElementById('select-compare-country');
    if (!sel1 || !sel2) return;

    const sorted = Object.values(state.countriesMap)
      .map((c) => ({ iso3: c.iso3, name: getCountryName(c.iso3) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'nl'));

    sel1.innerHTML = `<option value="WLD">Wereld (totaal)</option>` +
      sorted.map((c) => `<option value="${c.iso3}">${c.name}</option>`).join('');
    sel1.value = state.primaryIso;

    sel2.innerHTML = `<option value="">Geen vergelijking</option><option value="WLD">Wereld (totaal)</option>` +
      sorted.map((c) => `<option value="${c.iso3}">${c.name}</option>`).join('');
  }

  function updateGlobalKpis() {
    const wPop = state.indicatorLatest['SP.POP.TOTL'] && state.indicatorLatest['SP.POP.TOTL']['WLD'];
    const wGrow = state.indicatorLatest['SP.POP.GROW'] && state.indicatorLatest['SP.POP.GROW']['WLD'];
    const wLife = state.indicatorLatest['SP.DYN.LE00.IN'] && state.indicatorLatest['SP.DYN.LE00.IN']['WLD'];
    const wUrb = state.indicatorLatest['SP.URB.TOTL.IN.ZS'] && state.indicatorLatest['SP.URB.TOTL.IN.ZS']['WLD'];

    if (wPop) {
      document.getElementById('kpi-world-pop').textContent = formatPopulationCompact(wPop.value);
      document.getElementById('kpi-world-pop-sub').textContent = `${Math.round(wPop.value).toLocaleString('nl-NL')} (${wPop.year})`;
    }
    if (wGrow) {
      document.getElementById('kpi-world-growth').textContent = `${wGrow.value >= 0 ? '+' : ''}${formatNumberNl(wGrow.value, 2)}%`;
      document.getElementById('kpi-world-growth-sub').textContent = `Jaargroei (${wGrow.year})`;
    }
    if (wLife) {
      document.getElementById('kpi-world-life').textContent = `${formatNumberNl(wLife.value, 1)} jaar`;
      document.getElementById('kpi-world-life-sub').textContent = `Mondiaal gemiddelde (${wLife.year})`;
    }
    if (wUrb) {
      document.getElementById('kpi-world-urban').textContent = `${formatNumberNl(wUrb.value, 1)}%`;
      document.getElementById('kpi-world-urban-sub').textContent = `Stedelijke bevolking (${wUrb.year})`;
    }
  }

  function setActivePopView(view, opts = {}) {
    const isNl = view === 'netherlands';
    const worldPane = document.getElementById('pop-view-world');
    const nlPane = document.getElementById('pop-view-netherlands');
    const worldHeroKpis = document.getElementById('world-hero-kpis');

    if (worldPane) worldPane.classList.toggle('is-hidden', isNl);
    if (nlPane) nlPane.classList.toggle('is-hidden', !isNl);
    if (worldHeroKpis) worldHeroKpis.classList.toggle('is-hidden', isNl);

    document.querySelectorAll('#pop-view-switcher [data-pop-view]').forEach((btn) => {
      const active = btn.dataset.popView === (isNl ? 'netherlands' : 'world');
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    if (opts.updateHash !== false) {
      const targetHash = isNl ? '#nederland' : '';
      if (window.location.hash !== targetHash) {
        history.replaceState(null, '', targetHash || window.location.pathname + window.location.search);
      }
    }

    if (isNl && window.GeoPopulationNL) {
      window.GeoPopulationNL.activate();
    }

    if (opts.scroll && isNl) {
      const sec = document.getElementById('nederland-cbs');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /* ========================================================================
     5. Bind UI Controls & Bootstrap Live Data
     ======================================================================== */
  function bindEvents() {
    // View switcher: Wereldwijd (World Bank) vs. Nederland in detail (CBS)
    const viewSwitcher = document.getElementById('pop-view-switcher');
    if (viewSwitcher) {
      viewSwitcher.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-pop-view]');
        if (btn) setActivePopView(btn.dataset.popView, { scroll: false });
      });
    }

    ['btn-hero-world-map', 'btn-hero-country'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('click', () => {
          setActivePopView('world', { scroll: false, updateHash: false });
        });
      }
    });

    window.addEventListener('hashchange', () => {
      const h = (window.location.hash || '').toLowerCase();
      if (h === '#nederland' || h === '#nederland-cbs') {
        setActivePopView('netherlands', { scroll: false, updateHash: false });
      }
    });

    // Choropleth indicator tabs
    document.getElementById('choropleth-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-indicator]');
      if (btn) updateChoroplethIndicator(btn.dataset.indicator);
    });

    // Quick-pick country chips
    document.getElementById('quick-country-picks').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-country]');
      if (btn) selectPrimaryCountry(btn.dataset.pickCountry, false);
    });

    // Primary & comparison selects
    document.getElementById('select-primary-country').addEventListener('change', (e) => {
      selectPrimaryCountry(e.target.value, false);
    });
    document.getElementById('select-compare-country').addEventListener('change', (e) => {
      state.compareIso = e.target.value;
      renderActiveChart();
    });

    // Chart mode tabs
    document.getElementById('chart-mode-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-chart-mode]');
      if (!btn) return;
      state.chartMode = btn.dataset.chartMode;
      document.querySelectorAll('#chart-mode-tabs [data-chart-mode]').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderActiveChart();
    });

    // Table search
    document.getElementById('table-search').addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderCountriesTable();
    });

    // Region filters
    document.getElementById('region-filter-group').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-region]');
      if (!btn) return;
      state.regionFilter = btn.dataset.region;
      document.querySelectorAll('#region-filter-group [data-region]').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      renderCountriesTable();
    });

    // Table column sorting
    document.querySelectorAll('#countries-table [data-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const col = btn.dataset.sort;
        if (state.sortBy === col) {
          state.sortDir = state.sortDir === 'desc' ? 'asc' : 'desc';
        } else {
          state.sortBy = col;
          state.sortDir = col === 'name' ? 'asc' : 'desc';
        }
        document.querySelectorAll('#countries-table [data-sort]').forEach((b) => {
          const isCur = b.dataset.sort === state.sortBy;
          b.classList.toggle('is-active', isCur);
          const base = b.textContent.replace(/\s*[↑↓]$/, '');
          b.textContent = isCur ? `${base} ${state.sortDir === 'desc' ? '↓' : '↑'}` : base;
        });
        renderCountriesTable();
      });
    });
  }

  async function loadCountriesDirectory() {
    const bundled = window.WB_COUNTRIES_DIRECTORY;
    if (bundled && typeof bundled === 'object') {
      Object.entries(bundled).forEach(([iso3, tuple]) => {
        if (!Array.isArray(tuple) || tuple.length < 2) return;
        const [name, regionId] = tuple;
        state.countriesMap[iso3] = {
          iso3,
          name,
          regionId,
          regionName: REGION_NL[regionId] || regionId
        };
      });
      return;
    }

    // Fallback to live API v2 country directory if local directory script is unavailable
    const countriesRaw = await wbFetch('/country?format=json&per_page=400');
    countriesRaw.forEach((c) => {
      if (!c.id || !c.region || c.region.id === 'NA') return;
      state.countriesMap[c.id] = {
        iso3: c.id,
        name: c.name,
        regionId: c.region.id,
        regionName: REGION_NL[c.region.id] || c.region.value
      };
    });
  }

  async function init() {
    if (window.GeoHeroRelief) window.GeoHeroRelief.init();
    if (window.GeoPopulationNL) window.GeoPopulationNL.init();
    buildChoroplethSvg();
    bindEvents();

    const initHash = (window.location.hash || '').toLowerCase();
    if (initHash === '#nederland' || initHash === '#nederland-cbs') {
      setActivePopView('netherlands', { scroll: false, updateHash: false });
    }

    const syncEl = document.getElementById('wb-sync-status');

    try {
      // Load countries directory immediately so dropdowns & names are ready right away
      await loadCountriesDirectory();
      populateCountrySelects();

      // Phase 1: Load Total Population + default World chart & profile in parallel!
      const popPromise = fetchIndicatorLatestAll('SP.POP.TOTL').then(async () => {
        updateGlobalKpis();
        await updateChoroplethIndicator('SP.POP.TOTL');
        renderCountriesTable();
      });

      const secondaryIds = ['SP.POP.GROW', 'SP.DYN.LE00.IN', 'SP.URB.TOTL.IN.ZS', 'EN.POP.DNST', 'SP.DYN.TFRT.IN'];
      const secondaryPromises = secondaryIds.map((id) =>
        fetchIndicatorLatestAll(id)
          .then(() => {
            updateGlobalKpis();
            renderCountriesTable();
          })
          .catch(() => {})
      );

      // Start chart & profile immediately instead of waiting behind all table indicators
      const profilePromise = selectPrimaryCountry('WLD', false);

      await Promise.all([popPromise, profilePromise, ...secondaryPromises]);

      if (syncEl) {
        const now = new Date();
        const tijd = now.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
        syncEl.textContent = `Live gesynchroniseerd (${tijd})`;
      }
    } catch (err) {
      if (syncEl) syncEl.textContent = 'Geen verbinding met World Bank API';
      const tbody = document.getElementById('countries-table-body');
      if (tbody) {
        tbody.innerHTML = '<tr><td colspan="8" class="pop-table-loading">Kon geen verbinding maken met de World Bank API. Controleer de internetverbinding en herlaad de pagina.</td></tr>';
      }
      const dtmTextEl = document.getElementById('profile-dtm-text');
      if (dtmTextEl) {
        dtmTextEl.textContent = 'Geen verbinding met World Bank Open Data. Herlaad de pagina om het opnieuw te proberen.';
      }
      const gridEl = document.getElementById('profile-metrics-grid');
      if (gridEl && !gridEl.querySelector('.pop-metric-tile')) {
        gridEl.innerHTML = '<div class="pop-loading-note">Kon kerncijfers niet laden.</div>';
      }
      const stageEl = document.getElementById('chart-stage');
      if (stageEl && !stageEl.querySelector('svg')) {
        stageEl.innerHTML = '<div class="pop-loading-note">Kon de tijdreeks niet laden van World Bank. Controleer de internetverbinding en herlaad de pagina.</div>';
      }
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
