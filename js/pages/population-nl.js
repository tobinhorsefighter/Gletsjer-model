/* ==========================================================================
   GeoAtlas / Meneer Sijs — Bevolkingsdata Nederland in Detail
   Live gekoppeld aan:
   - CBS StatLine Open Data OData API (85496NED: Bevolking; kerncijfers, 1950–2026)
   - CBS StatLine Open Data OData API (85722ned: Geboorte; kerncijfers, 1950–2025)
   - UNDP Human Development Index via Our World in Data (1990–2025)
   ========================================================================== */

window.GeoPopulationNL = (function () {
  'use strict';

  const CBS_BEVOLKING_URL =
    'https://opendata.cbs.nl/ODataApi/odata/85496NED/TypedDataSet?$select=' +
    [
      'Perioden',
      'TotaleBevolking_1',
      'JongerDan20Jaar_15',
      'k_20Tot40Jaar_16',
      'k_40Tot65Jaar_17',
      'k_65Tot80Jaar_18',
      'k_80JaarOfOuder_19',
      'TotaleDruk_20',
      'GroeneDruk_21',
      'GrijzeDruk_22',
      'TotaleBevolking_23',
      'TotaalHuishoudens_60',
      'Eenpersoonshuishoudens_61',
      'GemiddeldeHuishoudensgrootte_63',
      'TotaleBevolkingsgroei_65',
      'LevendGeborenKinderen_67',
      'Overledenen_68',
      'Geboorteoverschot_69',
      'Immigratie_71',
      'EmigratieInclusiefAdministratieveC_72',
      'MigratiesaldoInclusiefAdministratie_73',
      'Bevolkingsdichtheid_76'
    ].join(',');

  const CBS_GEBOORTE_URL =
    'https://opendata.cbs.nl/ODataApi/odata/85722ned/TypedDataSet?$select=' +
    [
      'Perioden',
      'TotaalLevendGeborenKinderen_1',
      'LevendGeborenKinderenRelatief_2',
      'GemiddeldKindertalPerVrouw_43',
      'GemiddeldKindertalPerMan_48',
      'TotaalAlleKinderen_50',
      'Bij1eKind_51',
      'NettoVervangingsfactor_57'
    ].join(',');

  const OWID_HDI_URL =
    'https://ourworldindata.org/grapher/human-development-index.csv?v=1&csvType=full&useColumnShortNames=true';

  const REPLACEMENT_TFR = 2.1;
  const FETCH_TIMEOUT_MS = 14000;

  // UNDP HDR fallback snapshot (alleen gebruikt als OWID tijdelijk onbereikbaar is)
  const HDI_FALLBACK = {
    nld: [
      { year: 1990, value: 0.872 }, { year: 1995, value: 0.892 }, { year: 2000, value: 0.900 },
      { year: 2005, value: 0.914 }, { year: 2010, value: 0.925 }, { year: 2015, value: 0.940 },
      { year: 2018, value: 0.946 }, { year: 2019, value: 0.949 }, { year: 2020, value: 0.946 },
      { year: 2021, value: 0.951 }, { year: 2022, value: 0.955 }, { year: 2023, value: 0.957 },
      { year: 2024, value: 0.959 }, { year: 2025, value: 0.960 }
    ],
    wld: [
      { year: 1990, value: 0.607 }, { year: 1995, value: 0.625 }, { year: 2000, value: 0.648 },
      { year: 2005, value: 0.676 }, { year: 2010, value: 0.703 }, { year: 2015, value: 0.728 },
      { year: 2018, value: 0.741 }, { year: 2019, value: 0.745 }, { year: 2020, value: 0.741 },
      { year: 2021, value: 0.740 }, { year: 2022, value: 0.748 }, { year: 2023, value: 0.754 },
      { year: 2024, value: 0.759 }, { year: 2025, value: 0.764 }
    ],
    rank: 9,
    totalCountries: 193,
    isFallback: true
  };

  const state = {
    initialized: false,
    loaded: false,
    loadingPromise: null,
    activeChart: 'fertility',
    pinnedYear: null,
    byYear: {},        // year -> merged CBS + HDI record
    years: [],         // sorted annual years
    hdiNld: [],        // [{ year, value }]
    hdiWld: [],        // [{ year, value }]
    hdiRank: null,
    hdiTotalCountries: null,
    hdiIsFallback: false
  };

  function num(v) {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }

  function fmtNl(val, decimals = 1) {
    if (val === null || val === undefined || isNaN(val)) return '—';
    return val.toLocaleString('nl-NL', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function fmtInt(val) {
    if (val === null || val === undefined || isNaN(val)) return '—';
    return Math.round(val).toLocaleString('nl-NL');
  }

  function fmtSignedInt(val) {
    if (val === null || val === undefined || isNaN(val)) return '—';
    const r = Math.round(val);
    return `${r > 0 ? '+' : ''}${r.toLocaleString('nl-NL')}`;
  }

  function fmtPopCompact(val) {
    if (val === null || val === undefined || isNaN(val)) return '—';
    if (val >= 1e6) return `${(val / 1e6).toFixed(2).replace('.', ',')} mln`;
    return fmtInt(val);
  }

  async function fetchWithTimeout(url, asJson = true) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS) : null;
    try {
      const res = await fetch(url, controller ? { signal: controller.signal } : undefined);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return asJson ? await res.json() : await res.text();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function parsePeriodYear(perioden) {
    const m = String(perioden || '').trim().match(/^(\d{4})JJ00$/);
    return m ? parseInt(m[1], 10) : null;
  }

  function parseOwidHdiCsv(csvText) {
    const lines = csvText.split(/\r?\n/);
    const nld = [];
    const wld = [];
    const perYearCountries = new Map();

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      // Fast CSV split (entity may be quoted if it contains a comma)
      let parts;
      if (line.includes('"')) {
        parts = line.match(/(".*?"|[^,]+)(?=\s*,|\s*$)/g) || [];
      } else {
        parts = line.split(',');
      }
      if (parts.length < 4) continue;
      const code = (parts[1] || '').replace(/^"|"$/g, '').trim();
      const year = parseInt(parts[2], 10);
      const val = Number(parts[3]);
      if (!Number.isFinite(year) || !Number.isFinite(val)) continue;

      if (code === 'NLD') {
        nld.push({ year, value: val });
      } else if (code === 'OWID_WRL') {
        wld.push({ year, value: val });
      }

      if (/^[A-Z]{3}$/.test(code)) {
        if (!perYearCountries.has(year)) perYearCountries.set(year, []);
        perYearCountries.get(year).push({ code, value: val });
      }
    }

    nld.sort((a, b) => a.year - b.year);
    wld.sort((a, b) => a.year - b.year);

    let rank = null;
    let totalCountries = null;
    if (nld.length) {
      const latestYr = nld[nld.length - 1].year;
      const list = (perYearCountries.get(latestYr) || []).sort((a, b) => b.value - a.value);
      const idx = list.findIndex((c) => c.code === 'NLD');
      if (idx >= 0) {
        rank = idx + 1;
        totalCountries = list.length;
      }
    }

    return { nld, wld, rank, totalCountries, isFallback: false };
  }

  function ensureYear(yr) {
    if (!state.byYear[yr]) state.byYear[yr] = { year: yr };
    return state.byYear[yr];
  }

  function getLatestWith(field) {
    for (let i = state.years.length - 1; i >= 0; i--) {
      const rec = state.byYear[state.years[i]];
      if (rec && rec[field] !== null && rec[field] !== undefined) return rec;
    }
    return null;
  }

  function getSeries(field) {
    const out = [];
    for (const yr of state.years) {
      const rec = state.byYear[yr];
      if (rec && rec[field] !== null && rec[field] !== undefined) {
        out.push({ year: yr, value: rec[field] });
      }
    }
    return out;
  }

  async function loadAllData() {
    if (state.loaded) return;
    if (state.loadingPromise) return state.loadingPromise;

    const syncEl = document.getElementById('nl-cbs-sync-status');
    if (syncEl) syncEl.textContent = 'Live gegevens ophalen bij CBS StatLine & UNDP…';

    state.loadingPromise = (async () => {
      const [bevRes, gebRes, hdiRes] = await Promise.allSettled([
        fetchWithTimeout(CBS_BEVOLKING_URL, true),
        fetchWithTimeout(CBS_GEBOORTE_URL, true),
        fetchWithTimeout(OWID_HDI_URL, false)
      ]);

      if (bevRes.status !== 'fulfilled' && gebRes.status !== 'fulfilled') {
        throw new Error('CBS StatLine Open Data is tijdelijk niet bereikbaar');
      }

      // 1. Merge CBS 85496NED (Bevolking; kerncijfers, 1950–2026)
      if (bevRes.status === 'fulfilled' && Array.isArray(bevRes.value.value)) {
        bevRes.value.value.forEach((r) => {
          const yr = parsePeriodYear(r.Perioden);
          if (!yr) return;
          const rec = ensureYear(yr);
          rec.pop = num(r.TotaleBevolking_1);
          rec.pctUnder20 = num(r.JongerDan20Jaar_15);
          rec.pct20to40 = num(r.k_20Tot40Jaar_16);
          rec.pct40to65 = num(r.k_40Tot65Jaar_17);
          rec.pct65to80 = num(r.k_65Tot80Jaar_18);
          rec.pct80plus = num(r.k_80JaarOfOuder_19);
          rec.pct65plus =
            rec.pct65to80 !== null && rec.pct80plus !== null
              ? Number((rec.pct65to80 + rec.pct80plus).toFixed(1))
              : null;
          rec.totaleDruk = num(r.TotaleDruk_20);
          rec.groeneDruk = num(r.GroeneDruk_21);
          rec.grijzeDruk = num(r.GrijzeDruk_22);
          rec.meanAge = num(r.TotaleBevolking_23);
          rec.householdsTotalK = num(r.TotaalHuishoudens_60);
          rec.singleHouseholdsK = num(r.Eenpersoonshuishoudens_61);
          rec.singleHouseholdPct =
            rec.householdsTotalK && rec.singleHouseholdsK
              ? Number(((rec.singleHouseholdsK / rec.householdsTotalK) * 100).toFixed(1))
              : null;
          rec.householdSize = num(r.GemiddeldeHuishoudensgrootte_63);
          rec.totalGrowth = num(r.TotaleBevolkingsgroei_65);
          rec.births = num(r.LevendGeborenKinderen_67);
          rec.deaths = num(r.Overledenen_68);
          rec.naturalBalance = num(r.Geboorteoverschot_69);
          rec.immigration = num(r.Immigratie_71);
          rec.emigration = num(r.EmigratieInclusiefAdministratieveC_72);
          rec.migrationBalance = num(r.MigratiesaldoInclusiefAdministratie_73);
          rec.density = num(r.Bevolkingsdichtheid_76);
        });
      }

      // 2. Merge CBS 85722ned (Geboorte; kerncijfers, 1950–2025)
      if (gebRes.status === 'fulfilled' && Array.isArray(gebRes.value.value)) {
        gebRes.value.value.forEach((r) => {
          const yr = parsePeriodYear(r.Perioden);
          if (!yr) return;
          const rec = ensureYear(yr);
          rec.tfr = num(r.GemiddeldKindertalPerVrouw_43);
          rec.tfrMen = num(r.GemiddeldKindertalPerMan_48);
          rec.nvf = num(r.NettoVervangingsfactor_57);
          rec.motherAgeAll = num(r.TotaalAlleKinderen_50);
          rec.motherAgeFirst = num(r.Bij1eKind_51);
          rec.birthRatePer1000 = num(r.LevendGeborenKinderenRelatief_2);
        });
      }

      // 3. Merge UNDP / OWID HDI (1990–2025)
      let hdiParsed = null;
      if (hdiRes.status === 'fulfilled' && typeof hdiRes.value === 'string') {
        const parsed = parseOwidHdiCsv(hdiRes.value);
        if (parsed.nld.length >= 10) hdiParsed = parsed;
      }
      if (!hdiParsed) hdiParsed = HDI_FALLBACK;

      state.hdiNld = hdiParsed.nld;
      state.hdiWld = hdiParsed.wld;
      state.hdiRank = hdiParsed.rank;
      state.hdiTotalCountries = hdiParsed.totalCountries;
      state.hdiIsFallback = hdiParsed.isFallback;

      state.hdiNld.forEach((p) => {
        ensureYear(p.year).hdiNld = p.value;
      });
      state.hdiWld.forEach((p) => {
        ensureYear(p.year).hdiWld = p.value;
      });

      state.years = Object.keys(state.byYear)
        .map((k) => parseInt(k, 10))
        .sort((a, b) => a - b);

      state.loaded = true;

      renderKpiStrip();
      renderActiveView();
      renderMilestonesTable();

      if (syncEl) {
        const now = new Date();
        const tijd = now.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
        const lastPopYr = getLatestWith('pop');
        syncEl.textContent = `CBS live gesynchroniseerd t/m ${lastPopYr ? lastPopYr.year : 'heden'} (${tijd})`;
      }
    })();

    try {
      await state.loadingPromise;
    } catch (err) {
      state.loadingPromise = null;
      if (syncEl) syncEl.textContent = 'Geen verbinding met CBS StatLine Open Data';
      const stage = document.getElementById('nl-chart-stage');
      if (stage) {
        stage.innerHTML =
          '<div class="pop-loading-note">Kon de CBS-gegevens niet laden. Controleer de internetverbinding en probeer het opnieuw.</div>';
      }
      const explain = document.getElementById('nl-panel-explain-text');
      if (explain) {
        explain.textContent = 'De verbinding met opendata.cbs.nl is mislukt. Herlaad de pagina om het opnieuw te proberen.';
      }
      const tbody = document.getElementById('nl-milestones-body');
      if (tbody) {
        tbody.innerHTML =
          '<tr><td colspan="7" class="pop-table-loading">Kon geen verbinding maken met CBS StatLine Open Data.</td></tr>';
      }
    }
  }

  /* ========================================================================
     1. Top 6 KPI Cards (Nederland)
     ======================================================================== */
  function renderKpiStrip() {
    const rPop = getLatestWith('pop');
    const rTfr = getLatestWith('tfr');
    const rNvf = getLatestWith('nvf');
    const rAge65 = getLatestWith('pct65plus');
    const rMean = getLatestWith('meanAge');
    const rHdi = state.hdiNld.length ? state.hdiNld[state.hdiNld.length - 1] : null;
    const rHdiWld = state.hdiWld.length ? state.hdiWld[state.hdiWld.length - 1] : null;

    if (rPop) {
      document.getElementById('nl-kpi-pop').textContent = fmtPopCompact(rPop.pop);
      document.getElementById('nl-kpi-pop-sub').textContent =
        `${fmtInt(rPop.pop)} inwoners (1 jan ${rPop.year})`;
    }
    if (rTfr) {
      const diff = rTfr.tfr - REPLACEMENT_TFR;
      document.getElementById('nl-kpi-tfr').textContent = `${fmtNl(rTfr.tfr, 2)} kind/vr`;
      document.getElementById('nl-kpi-tfr-sub').textContent =
        `${rTfr.year} · ${diff >= 0 ? '+' : ''}${fmtNl(diff, 2)} t.o.v. vervangingsgetal 2,10`;
    }
    if (rNvf) {
      document.getElementById('nl-kpi-nvf').textContent = fmtNl(rNvf.nvf, 2);
      document.getElementById('nl-kpi-nvf-sub').textContent =
        `${rNvf.year} · 1,00 = exacte generatievervanging`;
    }
    if (rAge65) {
      document.getElementById('nl-kpi-age65').textContent = `${fmtNl(rAge65.pct65plus, 1)}% 65+`;
      document.getElementById('nl-kpi-age65-sub').textContent =
        `Grijze druk ${fmtNl(rAge65.grijzeDruk, 1)}% · 80+: ${fmtNl(rAge65.pct80plus, 1)}% (${rAge65.year})`;
    }
    if (rMean) {
      const y1950 = state.byYear[1950];
      const deltaStr = y1950 && y1950.meanAge
        ? `was ${fmtNl(y1950.meanAge, 1)} jr in 1950`
        : `CBS ${rMean.year}`;
      document.getElementById('nl-kpi-mean-age').textContent = `${fmtNl(rMean.meanAge, 1)} jaar`;
      document.getElementById('nl-kpi-mean-age-sub').textContent = `${rMean.year} · ${deltaStr}`;
    }
    if (rHdi) {
      document.getElementById('nl-kpi-hdi').textContent = fmtNl(rHdi.value, 3);
      const rankTxt = state.hdiRank && state.hdiTotalCountries
        ? `#${state.hdiRank} van ${state.hdiTotalCountries}`
        : 'Zeer hoog';
      const wldTxt = rHdiWld ? ` · wereld ${fmtNl(rHdiWld.value, 3)}` : '';
      document.getElementById('nl-kpi-hdi-sub').textContent = `${rankTxt} (${rHdi.year})${wldTxt}`;
    }
  }

  /* ========================================================================
     2. Left Educational Context Panel + Chart Rendering per Tab
     ======================================================================== */
  function setLeftPanel({ kicker, title, metrics, explainLabel, explainText, terms }) {
    document.getElementById('nl-panel-kicker').textContent = kicker;
    document.getElementById('nl-panel-title').textContent = title;
    document.getElementById('nl-panel-explain-label').textContent = explainLabel;
    document.getElementById('nl-panel-explain-text').textContent = explainText;

    document.getElementById('nl-panel-metrics').innerHTML = metrics
      .map(
        (m) => `
      <div class="pop-metric-tile">
        <span class="pop-metric-tile-label">${m.label}</span>
        <span class="pop-metric-tile-val">${m.val}</span>
        <span class="pop-metric-tile-year">${m.sub || '—'}</span>
      </div>
    `
      )
      .join('');

    document.getElementById('nl-panel-terms').innerHTML = (terms || [])
      .map((t) => `<span class="nl-term-pill">${t}</span>`)
      .join('');
  }

  function renderActiveView() {
    if (!state.loaded) return;

    const mode = state.activeChart;
    const stageEl = document.getElementById('nl-chart-stage');
    const legendEl = document.getElementById('nl-chart-legend');
    const sourceEl = document.getElementById('nl-chart-source');
    const hoverEl = document.getElementById('nl-chart-hover-readout');

    // Sync active tab pills
    document.querySelectorAll('#nl-chart-tabs [data-nl-chart]').forEach((btn) => {
      const active = btn.dataset.nlChart === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    if (mode === 'fertility') {
      const tfrSeries = getSeries('tfr');
      const rLatest = getLatestWith('tfr');
      const rNvf = getLatestWith('nvf');
      const rFirst = getLatestWith('motherAgeFirst');
      const peak = tfrSeries.reduce((best, p) => (!best || p.value > best.value ? p : best), null);
      const firstBelow = tfrSeries.find((p) => p.year >= 1965 && p.value < REPLACEMENT_TFR);
      const diff = rLatest ? rLatest.tfr - REPLACEMENT_TFR : null;

      setLeftPanel({
        kicker: 'CBS Geboorte; kerncijfers (85722ned)',
        title: 'Vruchtbaarheid & vervangingsgetal',
        metrics: [
          {
            label: 'Vruchtbaarheidscijfer',
            val: rLatest ? `${fmtNl(rLatest.tfr, 2)}` : '—',
            sub: rLatest ? `${rLatest.year} · kinderen per vrouw` : ''
          },
          {
            label: 'Vervangingsgetal',
            val: '2,10',
            sub: diff !== null ? `verschil: ${fmtNl(diff, 2)} kind/vr` : 'stabiele generatie'
          },
          {
            label: 'Netto vervangingsfactor',
            val: rNvf ? fmtNl(rNvf.nvf, 2) : '—',
            sub: rNvf ? `${rNvf.year} (1,00 = vervanging)` : ''
          },
          {
            label: 'Piek babyboom',
            val: peak ? fmtNl(peak.value, 2) : '—',
            sub: peak ? `in ${peak.year}` : ''
          },
          {
            label: 'Onder 2,10 sinds',
            val: firstBelow ? String(firstBelow.year) : '1973',
            sub: 'al ruim 50 jaar lager'
          },
          {
            label: 'Leeftijd moeder 1e kind',
            val: rFirst ? `${fmtNl(rFirst.motherAgeFirst, 1)} jr` : '—',
            sub: rFirst ? `${rFirst.year} (1950: ${fmtNl(state.byYear[1950]?.motherAgeFirst, 1)} jr)` : ''
          }
        ],
        explainLabel: 'Waarom is 2,10 het vervangingsgetal?',
        explainText:
          'Om een bevolking zonder migratie op lange termijn precies even groot te houden, zijn gemiddeld 2,10 kinderen per vrouw nodig (twee om beide ouders te vervangen, plus 0,1 voor vroege sterfte en iets meer jongensgeboortes). Sinds 1973 ligt Nederland onder dit vervangingsniveau. De CBS netto vervangingsfactor (nu 0,69 tegenover 1,00) laat zien dat elke nieuwe generatie zonder migratie ruim 30% kleiner wordt.',
        terms: ['Vruchtbaarheidscijfer (TFR)', 'Vervangingsgetal (2,1)', 'Netto vervangingsfactor', 'Babyboom', 'Ontgroening']
      });

      const datasets = [
        { label: 'Gemiddeld kindertal per vrouw (CBS)', color: '#122634', data: tfrSeries }
      ];
      legendEl.innerHTML =
        datasets
          .map(
            (ds) =>
              `<span class="chart-legend-item"><span class="chart-legend-line" style="background:${ds.color};"></span><span>${ds.label}</span></span>`
          )
          .join('') +
        `<span class="chart-legend-item"><span class="chart-legend-line" style="background:#9A3426; height:0; border-top:2px dashed #9A3426;"></span><span>Vervangingsgetal (2,10)</span></span>`;

      sourceEl.textContent = 'Bron: CBS StatLine (85722ned · Geboorte; kerncijfers)';

      drawLineChart(stageEl, {
        datasets,
        yMin: 0,
        yMax: 3.5,
        yFormatter: (v) => fmtNl(v, 2),
        unitLabel: 'kinderen per vrouw',
        refLines: [
          { value: REPLACEMENT_TFR, color: '#9A3426', label: 'Vervangingsgetal 2,10' }
        ],
        fillBelowRef: { value: REPLACEMENT_TFR, color: 'rgba(154, 52, 38, 0.08)' },
        hoverEl,
        extraReadout: (yr) => {
          const rec = state.byYear[yr];
          if (!rec) return '';
          const parts = [];
          if (rec.tfr !== null && rec.tfr !== undefined) {
            const d = rec.tfr - REPLACEMENT_TFR;
            parts.push(`<span class="nl-chart-note-badge">${d >= 0 ? '+' : ''}${fmtNl(d, 2)} t.o.v. 2,10</span>`);
          }
          if (rec.nvf !== null && rec.nvf !== undefined) {
            parts.push(`<span class="nl-chart-note-badge">Netto vervanging: ${fmtNl(rec.nvf, 2)}</span>`);
          }
          if (rec.motherAgeFirst !== null && rec.motherAgeFirst !== undefined) {
            parts.push(`<span class="nl-chart-note-badge">1e kind: ${fmtNl(rec.motherAgeFirst, 1)} jr</span>`);
          }
          return parts.join('');
        }
      });
      return;
    }

    if (mode === 'ageing') {
      const sGrijze = getSeries('grijzeDruk');
      const sGroene = getSeries('groeneDruk');
      const s65 = getSeries('pct65plus');
      const rLatest = getLatestWith('grijzeDruk');
      const r1950 = state.byYear[1950];

      setLeftPanel({
        kicker: 'CBS Bevolking; kerncijfers (85496NED)',
        title: 'Vergrijzing & grijze druk',
        metrics: [
          {
            label: 'Grijze druk (65+ / 20–65)',
            val: rLatest ? `${fmtNl(rLatest.grijzeDruk, 1)}%` : '—',
            sub: rLatest && r1950 ? `${rLatest.year} (1950: ${fmtNl(r1950.grijzeDruk, 1)}%)` : ''
          },
          {
            label: 'Groene druk (<20 / 20–65)',
            val: rLatest ? `${fmtNl(rLatest.groeneDruk, 1)}%` : '—',
            sub: rLatest && r1950 ? `${rLatest.year} (1950: ${fmtNl(r1950.groeneDruk, 1)}%)` : ''
          },
          {
            label: 'Totale demografische druk',
            val: rLatest ? `${fmtNl(rLatest.totaleDruk, 1)}%` : '—',
            sub: 'groene + grijze druk'
          },
          {
            label: 'Aandeel 65+ in bevolking',
            val: rLatest ? `${fmtNl(rLatest.pct65plus, 1)}%` : '—',
            sub: r1950 ? `was ${fmtNl(r1950.pct65plus, 1)}% in 1950` : ''
          },
          {
            label: 'Dubbele vergrijzing (80+)',
            val: rLatest ? `${fmtNl(rLatest.pct80plus, 1)}%` : '—',
            sub: r1950 ? `was ${fmtNl(r1950.pct80plus, 1)}% in 1950` : ''
          },
          {
            label: 'Gemiddelde leeftijd',
            val: rLatest ? `${fmtNl(rLatest.meanAge, 1)} jr` : '—',
            sub: r1950 ? `stijging +${fmtNl(rLatest.meanAge - r1950.meanAge, 1)} jr` : ''
          }
        ],
        explainLabel: 'Kanteljaar: grijze druk haalt groene druk in',
        explainText:
          'De grijze druk is de verhouding tussen 65-plussers en de potentiële beroepsbevolking (20–65 jaar). Door een hogere levensverwachting én het lage geboortecijfer na de babyboom is de grijze druk gestegen van 14% (1950) naar ruim 36% (2026) — voor het eerst hoger dan de groene druk (jeugd). Dat zet druk op pensioenen, zorg en de arbeidsmarkt.',
        terms: ['Vergrijzing', 'Dubbele vergrijzing (80+)', 'Grijze druk', 'Groene druk', 'Demografische druk']
      });

      const datasets = [
        { label: 'Grijze druk (%)', color: '#9A3426', data: sGrijze },
        { label: 'Groene druk (%)', color: '#214037', data: sGroene },
        { label: 'Aandeel 65+ (%)', color: '#B5894B', data: s65 }
      ];
      legendEl.innerHTML = datasets
        .map(
          (ds) =>
            `<span class="chart-legend-item"><span class="chart-legend-line" style="background:${ds.color};"></span><span>${ds.label}</span></span>`
        )
        .join('');

      sourceEl.textContent = 'Bron: CBS StatLine (85496NED · Bevolking; kerncijfers)';

      drawLineChart(stageEl, {
        datasets,
        yMin: 0,
        yFormatter: (v) => `${fmtNl(v, 0)}%`,
        unitLabel: '%',
        hoverEl,
        extraReadout: (yr) => {
          const rec = state.byYear[yr];
          if (!rec) return '';
          const parts = [];
          if (rec.pct80plus !== null && rec.pct80plus !== undefined) {
            parts.push(`<span class="nl-chart-note-badge">80+: ${fmtNl(rec.pct80plus, 1)}%</span>`);
          }
          if (rec.meanAge !== null && rec.meanAge !== undefined) {
            parts.push(`<span class="nl-chart-note-badge">Gem. leeftijd: ${fmtNl(rec.meanAge, 1)} jr</span>`);
          }
          return parts.join('');
        }
      });
      return;
    }

    if (mode === 'structure') {
      const rLatest = getLatestWith('pctUnder20');
      const r1950 = state.byYear[1950];
      const workingPct =
        rLatest && rLatest.pct20to40 !== null && rLatest.pct40to65 !== null
          ? rLatest.pct20to40 + rLatest.pct40to65
          : null;

      setLeftPanel({
        kicker: 'CBS Bevolking; kerncijfers (85496NED)',
        title: 'Leeftijdsopbouw (1950 – 2026)',
        metrics: [
          {
            label: 'Jonger dan 20 jaar',
            val: rLatest ? `${fmtNl(rLatest.pctUnder20, 1)}%` : '—',
            sub: r1950 ? `1950: ${fmtNl(r1950.pctUnder20, 1)}% (ontgroening)` : ''
          },
          {
            label: 'Beroepsleeftijd (20–65)',
            val: workingPct !== null ? `${fmtNl(workingPct, 1)}%` : '—',
            sub: rLatest ? `20–40: ${fmtNl(rLatest.pct20to40, 1)}% · 40–65: ${fmtNl(rLatest.pct40to65, 1)}%` : ''
          },
          {
            label: '65 tot 80 jaar',
            val: rLatest ? `${fmtNl(rLatest.pct65to80, 1)}%` : '—',
            sub: r1950 ? `1950: ${fmtNl(r1950.pct65to80, 1)}%` : ''
          },
          {
            label: '80 jaar en ouder',
            val: rLatest ? `${fmtNl(rLatest.pct80plus, 1)}%` : '—',
            sub: r1950 ? `1950: ${fmtNl(r1950.pct80plus, 1)}% (×5)` : ''
          }
        ],
        explainLabel: 'Van jonge piramide naar vergrijzende samenleving',
        explainText:
          'In 1950 was ruim 37% van Nederland jonger dan 20 jaar en slechts 7,7% ouder dan 65. Vandaag zijn jongeren (<20) en ouderen (65+) vrijwel even groot (~21%). Binnen de groep 65+ groeit vooral de groep 80-plussers snel: dat heet dubbele vergrijzing.',
        terms: ['Leeftijdsopbouw', 'Ontgroening', 'Vergrijzing', 'Dubbele vergrijzing', 'Beroepsbevolking (20–65)']
      });

      const bands = [
        { key: 'pctUnder20', label: '< 20 jaar', color: '#4D7E68' },
        { key: 'pct20to40', label: '20–40 jaar', color: '#98AD8E' },
        { key: 'pct40to65', label: '40–65 jaar', color: '#D2C098' },
        { key: 'pct65to80', label: '65–80 jaar', color: '#C8844C' },
        { key: 'pct80plus', label: '80+ jaar', color: '#8C3B28' }
      ];

      legendEl.innerHTML = bands
        .map(
          (b) =>
            `<span class="chart-legend-item"><span class="choro-swatch" style="background:${b.color};"></span><span>${b.label}</span></span>`
        )
        .join('');

      sourceEl.textContent = 'Bron: CBS StatLine (85496NED · Leeftijdsgroepen in %)';

      drawStackedAgeChart(stageEl, bands, hoverEl);
      return;
    }

    if (mode === 'growth') {
      const sNat = getSeries('naturalBalance');
      const sMig = getSeries('migrationBalance');
      const sTot = getSeries('totalGrowth');
      const rLatest = getLatestWith('naturalBalance');

      setLeftPanel({
        kicker: 'CBS Bevolking; kerncijfers (85496NED)',
        title: 'Geboorteoverschot vs. migratiesaldo',
        metrics: [
          {
            label: 'Geboorteoverschot',
            val: rLatest ? fmtSignedInt(rLatest.naturalBalance) : '—',
            sub: rLatest ? `${rLatest.year} (geboren − overleden)` : ''
          },
          {
            label: 'Migratiesaldo',
            val: rLatest ? fmtSignedInt(rLatest.migrationBalance) : '—',
            sub: rLatest ? `${rLatest.year} (immigratie − emigratie)` : ''
          },
          {
            label: 'Totale groei',
            val: rLatest ? fmtSignedInt(rLatest.totalGrowth) : '—',
            sub: rLatest ? `inwoners erbij in ${rLatest.year}` : ''
          },
          {
            label: 'Geboren / Overleden',
            val: rLatest && rLatest.births && rLatest.deaths
              ? `${Math.round(rLatest.births / 1000)}k / ${Math.round(rLatest.deaths / 1000)}k`
              : '—',
            sub: rLatest ? `${fmtInt(rLatest.births)} vs. ${fmtInt(rLatest.deaths)}` : ''
          }
        ],
        explainLabel: 'Groei door migratie, niet meer door geboortes',
        explainText:
          'Tot eind jaren 60 groeide Nederland sterk door een groot geboorteoverschot (ruim +150.000 per jaar). Inmiddels overlijden er in Nederland meer mensen dan er geboren worden (natuurlijke krimp). De Nederlandse bevolking groeit de laatste jaren dus volledig door een positief buitenlands migratiesaldo (arbeids-, studie-, gezins- en asielmigratie).',
        terms: ['Geboorteoverschot', 'Sterfteoverschot', 'Migratiesaldo', 'Natuurlijke groei', 'Buitenlandse migratie']
      });

      const datasets = [
        { label: 'Geboorteoverschot', color: '#214037', data: sNat },
        { label: 'Migratiesaldo', color: '#1E5372', data: sMig },
        { label: 'Totale groei', color: '#967D54', dashed: true, data: sTot }
      ];
      legendEl.innerHTML = datasets
        .map((ds) => {
          const style = ds.dashed
            ? `background:none; height:0; border-top:2px dashed ${ds.color};`
            : `background:${ds.color};`;
          return `<span class="chart-legend-item"><span class="chart-legend-line" style="${style}"></span><span>${ds.label}</span></span>`;
        })
        .join('');

      sourceEl.textContent = 'Bron: CBS StatLine (85496NED · Bevolkingsgroei)';

      drawLineChart(stageEl, {
        datasets,
        yFormatter: (v) => {
          if (Math.abs(v) >= 1000) return `${v > 0 ? '+' : ''}${Math.round(v / 1000)}k`;
          return String(Math.round(v));
        },
        valueFormatter: (v) => fmtSignedInt(v),
        unitLabel: 'personen per jaar',
        refLines: [{ value: 0, color: 'rgba(18,38,52,0.45)', label: '0 (geen groei)' }],
        hoverEl
      });
      return;
    }

    if (mode === 'hdi') {
      const nldLatest = state.hdiNld[state.hdiNld.length - 1];
      const nldFirst = state.hdiNld[0];
      const wldLatest = state.hdiWld[state.hdiWld.length - 1];
      const gain = nldLatest && nldFirst ? nldLatest.value - nldFirst.value : null;

      setLeftPanel({
        kicker: state.hdiIsFallback
          ? 'UNDP Human Development Report (offline snapshot)'
          : 'UNDP Human Development Report · Live via OWID',
        title: 'Human Development Index (HDI)',
        metrics: [
          {
            label: 'HDI Nederland',
            val: nldLatest ? fmtNl(nldLatest.value, 3) : '—',
            sub: nldLatest ? `${nldLatest.year} · Zeer hoge ontwikkeling` : ''
          },
          {
            label: 'Wereldranglijst',
            val: state.hdiRank ? `#${state.hdiRank}` : '#9',
            sub: state.hdiTotalCountries ? `van ${state.hdiTotalCountries} landen` : 'top 10 wereldwijd'
          },
          {
            label: 'Wereldgemiddelde',
            val: wldLatest ? fmtNl(wldLatest.value, 3) : '—',
            sub: wldLatest ? `${wldLatest.year} · verschil +${fmtNl(nldLatest.value - wldLatest.value, 3)}` : ''
          },
          {
            label: 'Stijging sinds 1990',
            val: gain !== null ? `+${fmtNl(gain, 3)}` : '—',
            sub: nldFirst ? `van ${fmtNl(nldFirst.value, 3)} naar ${fmtNl(nldLatest.value, 3)}` : ''
          }
        ],
        explainLabel: 'Wat meet de HDI (en waarom niet uit het CBS)?',
        explainText:
          'De Human Development Index (0 tot 1) van de Verenigde Naties (UNDP) meet welzijn op basis van drie gelijkwaardige pijlers: (1) levensverwachting bij geboorte, (2) gemiddelde en verwachte opleidingsduur, en (3) bruto nationaal inkomen (BNI) per inwoner in koopkracht. Het CBS berekent deze VN-index niet zelf (wel de nationale Monitor Brede Welvaart); daarom wordt de HDI hier live aangevuld vanuit het UNDP-rapport.',
        terms: ['Human Development Index (HDI)', 'Levensverwachting', 'Onderwijs', 'BNI per inwoner (PPP)', 'Welzijn vs. welvaart']
      });

      const datasets = [
        { label: 'Nederland (HDI)', color: '#214037', data: state.hdiNld },
        { label: 'Wereldgemiddelde (HDI)', color: '#967D54', data: state.hdiWld }
      ];
      legendEl.innerHTML =
        datasets
          .map(
            (ds) =>
              `<span class="chart-legend-item"><span class="chart-legend-line" style="background:${ds.color};"></span><span>${ds.label}</span></span>`
          )
          .join('') +
        `<span class="chart-legend-item"><span class="chart-legend-line" style="background:#1E5372; height:0; border-top:2px dashed #1E5372;"></span><span>Grens zeer hoog (0,800)</span></span>`;

      sourceEl.textContent = 'Bron: UNDP Human Development Report (via Our World in Data)';

      drawLineChart(stageEl, {
        datasets,
        yMin: 0.5,
        yMax: 1.0,
        yFormatter: (v) => fmtNl(v, 2),
        valueFormatter: (v) => fmtNl(v, 3),
        unitLabel: 'HDI-score (0 – 1)',
        refLines: [{ value: 0.8, color: '#1E5372', label: 'Zeer hoog (0,800)' }],
        hoverEl,
        extraReadout: (yr) => {
          const rec = state.byYear[yr];
          if (!rec || rec.hdiNld == null || rec.hdiWld == null) return '';
          return `<span class="nl-chart-note-badge">Voorsprong op wereld: +${fmtNl(rec.hdiNld - rec.hdiWld, 3)}</span>`;
        }
      });
      return;
    }

    if (mode === 'social') {
      const sFirst = getSeries('motherAgeFirst');
      const sAll = getSeries('motherAgeAll');
      const rFirst = getLatestWith('motherAgeFirst');
      const rHH = getLatestWith('householdSize');
      const rDens = getLatestWith('density');

      setLeftPanel({
        kicker: 'CBS 85722ned & 85496NED (Maatschappelijke trends)',
        title: 'Moederleeftijd & huishoudensverdunning',
        metrics: [
          {
            label: 'Leeftijd moeder 1e kind',
            val: rFirst ? `${fmtNl(rFirst.motherAgeFirst, 1)} jr` : '—',
            sub: rFirst ? `${rFirst.year} (1970: ${fmtNl(state.byYear[1970]?.motherAgeFirst, 1)} jr)` : ''
          },
          {
            label: 'Gem. leeftijd alle geboortes',
            val: rFirst ? `${fmtNl(rFirst.motherAgeAll, 1)} jr` : '—',
            sub: rFirst ? `CBS ${rFirst.year}` : ''
          },
          {
            label: 'Huishoudensgrootte',
            val: rHH ? `${fmtNl(rHH.householdSize, 2)} pers.` : '—',
            sub: rHH ? `${rHH.year} · huishoudensverdunning` : ''
          },
          {
            label: 'Eenpersoonshuishoudens',
            val: rHH && rHH.singleHouseholdPct ? `${fmtNl(rHH.singleHouseholdPct, 1)}%` : '—',
            sub: rHH && rHH.singleHouseholdsK ? `${fmtInt(rHH.singleHouseholdsK * 1000)} huishoudens` : ''
          },
          {
            label: 'Bevolkingsdichtheid',
            val: rDens ? `${fmtInt(rDens.density)} /km²` : '—',
            sub: rDens ? `${rDens.year} (1950: ${fmtInt(state.byYear[1950]?.density)} /km²)` : ''
          },
          {
            label: 'Totaal huishoudens',
            val: rHH && rHH.householdsTotalK ? `${fmtNl(rHH.householdsTotalK / 1000, 2)} mln` : '—',
            sub: rHH ? `CBS ${rHH.year}` : ''
          }
        ],
        explainLabel: 'Uitstel van ouderschap & woningvraag',
        explainText:
          'Sinds 1970 steeg de gemiddelde leeftijd waarop Nederlandse vrouwen hun eerste kind krijgen van 24,3 naar 30,5 jaar (langer studeren, arbeidsparticipatie, woningmarkt). Dat verklaart mede het lage vruchtbaarheidscijfer. Tegelijk krimpt de gemiddelde huishoudensgrootte (huishoudensverdunning): steeds meer mensen wonen alleen, waardoor er per miljoen inwoners veel meer woningen nodig zijn.',
        terms: ['Uitstel ouderschap', 'Huishoudensverdunning', 'Eenpersoonshuishoudens', 'Bevolkingsdichtheid', 'Woningmarkt']
      });

      const datasets = [
        { label: 'Gem. leeftijd moeder (alle kinderen)', color: '#122634', data: sAll },
        { label: 'Leeftijd moeder bij 1e kind', color: '#B5894B', data: sFirst }
      ];
      legendEl.innerHTML = datasets
        .map(
          (ds) =>
            `<span class="chart-legend-item"><span class="chart-legend-line" style="background:${ds.color};"></span><span>${ds.label}</span></span>`
        )
        .join('');

      sourceEl.textContent = 'Bron: CBS StatLine (85722ned & 85496NED)';

      drawLineChart(stageEl, {
        datasets,
        yMin: 22,
        yMax: 34,
        yFormatter: (v) => `${fmtNl(v, 0)} jr`,
        valueFormatter: (v) => `${fmtNl(v, 1)} jaar`,
        unitLabel: 'leeftijd in jaren',
        hoverEl,
        extraReadout: (yr) => {
          const rec = state.byYear[yr];
          if (!rec) return '';
          const parts = [];
          if (rec.householdSize !== null && rec.householdSize !== undefined) {
            parts.push(`<span class="nl-chart-note-badge">Huishouden: ${fmtNl(rec.householdSize, 2)} pers.</span>`);
          }
          if (rec.density !== null && rec.density !== undefined) {
            parts.push(`<span class="nl-chart-note-badge">Dichtheid: ${fmtInt(rec.density)} /km²</span>`);
          }
          return parts.join('');
        }
      });
    }
  }

  /* ========================================================================
     3. Reusable Interactive SVG Line Chart (with reference lines & pin year)
     ======================================================================== */
  function drawLineChart(container, opts) {
    const {
      datasets,
      yMin: forceMin,
      yMax: forceMax,
      yFormatter,
      valueFormatter,
      unitLabel,
      refLines = [],
      fillBelowRef = null,
      hoverEl,
      extraReadout
    } = opts;

    const valFmt = valueFormatter || yFormatter;
    const allPts = datasets.flatMap((d) => d.data);
    if (allPts.length === 0) {
      container.innerHTML = '<div class="pop-loading-note">Geen CBS-gegevens beschikbaar voor deze reeks.</div>';
      return;
    }

    const W = 680;
    const H = 315;
    const pad = { top: 20, right: 24, bottom: 34, left: 66 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const minYear = Math.min(...allPts.map((p) => p.year));
    const maxYear = Math.max(...allPts.map((p) => p.year));
    const refVals = refLines.map((r) => r.value);
    let minVal = forceMin !== undefined ? forceMin : Math.min(...allPts.map((p) => p.value), ...refVals);
    let maxVal = forceMax !== undefined ? forceMax : Math.max(...allPts.map((p) => p.value), ...refVals);

    if (forceMin === undefined && minVal < 0) {
      minVal = minVal * 1.12;
    }
    if (forceMax === undefined) {
      maxVal = maxVal > 0 ? maxVal * 1.08 : maxVal + 10;
    }
    if (maxVal <= minVal) maxVal = minVal + 10;

    const xScale = (yr) => pad.left + ((yr - minYear) / Math.max(1, maxYear - minYear)) * plotW;
    const yScale = (val) => pad.top + plotH - ((val - minVal) / (maxVal - minVal)) * plotH;

    // Y grid ticks
    const yTicks = [];
    for (let i = 0; i <= 4; i++) {
      const v = minVal + ((maxVal - minVal) * i) / 4;
      const y = yScale(v);
      yTicks.push(`
        <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" stroke="rgba(18,38,52,0.1)" stroke-width="1" />
        <text x="${pad.left - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10" fill="#5F666C">${yFormatter(v)}</text>
      `);
    }

    // X year ticks
    const span = maxYear - minYear;
    const step = span <= 40 ? 5 : 10;
    const firstTick = Math.ceil(minYear / step) * step;
    const xTicks = [];
    for (let yr = firstTick; yr <= maxYear; yr += step) {
      const x = xScale(yr);
      xTicks.push(`
        <line x1="${x.toFixed(1)}" y1="${pad.top + plotH}" x2="${x.toFixed(1)}" y2="${pad.top + plotH + 5}" stroke="rgba(18,38,52,0.28)" />
        <text x="${x.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10" fill="#5F666C">${yr}</text>
      `);
    }

    // Optional shaded area below reference line (e.g. under replacement level 2.10)
    let belowRefMarkup = '';
    if (fillBelowRef && fillBelowRef.value >= minVal && fillBelowRef.value <= maxVal) {
      const refY = yScale(fillBelowRef.value);
      const h = pad.top + plotH - refY;
      belowRefMarkup = `<rect x="${pad.left}" y="${refY.toFixed(1)}" width="${plotW}" height="${h.toFixed(1)}" fill="${fillBelowRef.color}" />`;
    }

    // Reference lines
    const refMarkup = refLines
      .filter((r) => r.value >= minVal && r.value <= maxVal)
      .map((r) => {
        const y = yScale(r.value);
        return `
          <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" stroke="${r.color}" stroke-width="1.35" stroke-dasharray="5 4" />
          <text x="${W - pad.right - 4}" y="${(y - 5).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="9.5" font-weight="500" fill="${r.color}">${r.label}</text>
        `;
      })
      .join('');

    // Data lines
    const linesMarkup = datasets
      .map((ds) => {
        if (!ds.data.length) return '';
        const dStr = ds.data
          .map((p, i) => `${i === 0 ? 'M' : 'L'}${xScale(p.year).toFixed(1)},${yScale(p.value).toFixed(1)}`)
          .join(' ');
        const last = ds.data[ds.data.length - 1];
        const dashAttr = ds.dashed ? 'stroke-dasharray="4 3"' : '';
        return `
          <path d="${dStr}" fill="none" stroke="${ds.color}" stroke-width="${ds.dashed ? '1.8' : '2.3'}" ${dashAttr} stroke-linejoin="round" stroke-linecap="round" />
          <circle cx="${xScale(last.year).toFixed(1)}" cy="${yScale(last.value).toFixed(1)}" r="3.4" fill="${ds.color}" />
        `;
      })
      .join('');

    container.innerHTML = `
      <svg class="pop-chart-svg" id="nl-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="CBS tijdreeksgrafiek Nederland ${minYear} tot ${maxYear}">
        ${belowRefMarkup}
        ${yTicks.join('')}
        ${xTicks.join('')}
        <line x1="${pad.left}" y1="${pad.top + plotH}" x2="${W - pad.right}" y2="${pad.top + plotH}" stroke="rgba(18,38,52,0.3)" />
        ${refMarkup}
        ${linesMarkup}
        <line id="nl-crosshair" x1="0" y1="${pad.top}" x2="0" y2="${pad.top + plotH}" stroke="rgba(18,38,52,0.45)" stroke-dasharray="3 3" opacity="0" />
        <g id="nl-year-tag" opacity="0">
          <rect id="nl-year-tag-bg" x="0" y="${pad.top - 16}" width="42" height="17" rx="2" fill="#122634" />
          <text id="nl-year-tag-txt" x="0" y="${pad.top - 4}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#FAF9F5"></text>
        </g>
        <g id="nl-hover-dots"></g>
        <rect id="nl-hit-rect" x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}" fill="transparent" />
      </svg>
    `;

    bindChartInteractions({
      W,
      pad,
      plotW,
      minYear,
      maxYear,
      xScale,
      hoverEl,
      unitLabel,
      renderYearDetails: (yr, isPinned) => {
        const cx = xScale(yr);
        const itemsHtml = [];
        const dots = [];
        datasets.forEach((ds) => {
          const pt = ds.data.find((p) => p.year === yr);
          if (!pt) return;
          const cy = yScale(pt.value);
          itemsHtml.push(
            `<span class="readout-series-val"><span class="readout-dot" style="background:${ds.color};"></span>${ds.label}: <strong>${valFmt(pt.value)}</strong></span>`
          );
          if (isPinned) {
            dots.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="7" fill="none" stroke="${ds.color}" stroke-width="1.5" opacity="0.45" />`);
          }
          dots.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${isPinned ? '4.8' : '4.2'}" fill="${ds.color}" stroke="#FAF9F5" stroke-width="1.6" />`);
        });
        const extra = extraReadout ? extraReadout(yr) : '';
        return {
          dotsHtml: dots.join(''),
          readoutHtml: itemsHtml.length
            ? `<span class="readout-year-badge">${yr}</span>${itemsHtml.join('')}${extra}`
            : ''
        };
      }
    });
  }

  /* ========================================================================
     4. 100% Stacked Area Chart for Age Structure (Ontgroening & Vergrijzing)
     ======================================================================== */
  function drawStackedAgeChart(container, bands, hoverEl) {
    const validYears = state.years.filter((yr) => {
      const r = state.byYear[yr];
      return r && bands.every((b) => r[b.key] !== null && r[b.key] !== undefined);
    });

    if (validYears.length < 2) {
      container.innerHTML = '<div class="pop-loading-note">Geen leeftijdsopbouw beschikbaar.</div>';
      return;
    }

    const W = 680;
    const H = 315;
    const pad = { top: 20, right: 24, bottom: 34, left: 56 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const minYear = validYears[0];
    const maxYear = validYears[validYears.length - 1];
    const xScale = (yr) => pad.left + ((yr - minYear) / Math.max(1, maxYear - minYear)) * plotW;
    const yScale = (pct) => pad.top + plotH - (pct / 100) * plotH;

    // Cumulative stack per year (normalized to 100% to avoid 0.1% CBS rounding drift)
    const cumBottom = validYears.map(() => 0);
    const areaPaths = bands.map((band) => {
      const topPts = [];
      const botPts = [];
      validYears.forEach((yr, idx) => {
        const rec = state.byYear[yr];
        const sum = bands.reduce((acc, b) => acc + rec[b.key], 0) || 100;
        const pct = (rec[band.key] / sum) * 100;
        const y0 = cumBottom[idx];
        const y1 = Math.min(100, y0 + pct);
        cumBottom[idx] = y1;
        const x = xScale(yr).toFixed(1);
        botPts.push(`${x},${yScale(y0).toFixed(1)}`);
        topPts.push(`${x},${yScale(y1).toFixed(1)}`);
      });
      const d = `M${topPts.join(' L')} L${botPts.reverse().join(' L')} Z`;
      return `<path d="${d}" fill="${band.color}" fill-opacity="0.88" stroke="#FAF9F5" stroke-width="0.6" />`;
    });

    const yTicks = [0, 25, 50, 75, 100].map((v) => {
      const y = yScale(v);
      return `
        <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" stroke="rgba(250,249,245,0.45)" stroke-width="0.9" />
        <text x="${pad.left - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10" fill="#5F666C">${v}%</text>
      `;
    });

    const firstTick = Math.ceil(minYear / 10) * 10;
    const xTicks = [];
    for (let yr = firstTick; yr <= maxYear; yr += 10) {
      const x = xScale(yr);
      xTicks.push(`
        <line x1="${x.toFixed(1)}" y1="${pad.top + plotH}" x2="${x.toFixed(1)}" y2="${pad.top + plotH + 5}" stroke="rgba(18,38,52,0.28)" />
        <text x="${x.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10" fill="#5F666C">${yr}</text>
      `);
    }

    container.innerHTML = `
      <svg class="pop-chart-svg" id="nl-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Leeftijdsopbouw Nederland ${minYear} tot ${maxYear}">
        ${areaPaths.join('')}
        ${yTicks.join('')}
        ${xTicks.join('')}
        <line id="nl-crosshair" x1="0" y1="${pad.top}" x2="0" y2="${pad.top + plotH}" stroke="#122634" stroke-dasharray="3 3" opacity="0" />
        <g id="nl-year-tag" opacity="0">
          <rect id="nl-year-tag-bg" x="0" y="${pad.top - 16}" width="42" height="17" rx="2" fill="#122634" />
          <text id="nl-year-tag-txt" x="0" y="${pad.top - 4}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#FAF9F5"></text>
        </g>
        <g id="nl-hover-dots"></g>
        <rect id="nl-hit-rect" x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}" fill="transparent" />
      </svg>
    `;

    bindChartInteractions({
      W,
      pad,
      plotW,
      minYear,
      maxYear,
      xScale,
      hoverEl,
      unitLabel: '% per leeftijdsgroep',
      renderYearDetails: (yr) => {
        const rec = state.byYear[yr];
        if (!rec) return { dotsHtml: '', readoutHtml: '' };
        const parts = bands.map(
          (b) =>
            `<span class="readout-series-val"><span class="readout-dot" style="background:${b.color};"></span>${b.label}: <strong>${fmtNl(rec[b.key], 1)}%</strong></span>`
        );
        const badge65 = rec.pct65plus !== null
          ? `<span class="nl-chart-note-badge">Totaal 65+: ${fmtNl(rec.pct65plus, 1)}%</span>`
          : '';
        return {
          dotsHtml: '',
          readoutHtml: `<span class="readout-year-badge">${yr}</span>${parts.join('')}${badge65}`
        };
      }
    });
  }

  function bindChartInteractions({ W, pad, plotW, minYear, maxYear, xScale, hoverEl, unitLabel, renderYearDetails }) {
    const svgEl = document.getElementById('nl-chart-svg');
    const hitRect = document.getElementById('nl-hit-rect');
    const crosshair = document.getElementById('nl-crosshair');
    const yearTag = document.getElementById('nl-year-tag');
    const yearTagBg = document.getElementById('nl-year-tag-bg');
    const yearTagTxt = document.getElementById('nl-year-tag-txt');
    const dotsGroup = document.getElementById('nl-hover-dots');
    const readoutBar = document.getElementById('nl-chart-readout-bar');
    const unpinBtn = document.getElementById('btn-nl-chart-unpin');

    if (!svgEl || !hitRect) return;

    function getYearFromEvent(e) {
      const rect = svgEl.getBoundingClientRect();
      const relX = ((e.clientX - rect.left) / rect.width) * W;
      const yearRaw = minYear + ((relX - pad.left) / plotW) * (maxYear - minYear);
      return Math.round(Math.max(minYear, Math.min(maxYear, yearRaw)));
    }

    function showYear(yr, isPinned) {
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
        crosshair.setAttribute('stroke', 'rgba(18,38,52,0.55)');
        crosshair.setAttribute('stroke-width', '1');
      }

      const clampedTagX = Math.max(pad.left + 22, Math.min(W - pad.right - 22, cx));
      yearTagBg.setAttribute('x', (clampedTagX - 21).toFixed(1));
      yearTagTxt.setAttribute('x', clampedTagX.toFixed(1));
      yearTagTxt.textContent = String(yr);
      yearTag.setAttribute('opacity', '1');

      const { dotsHtml, readoutHtml } = renderYearDetails(yr, isPinned);
      dotsGroup.innerHTML = dotsHtml;
      if (readoutHtml) hoverEl.innerHTML = readoutHtml;
      if (readoutBar) readoutBar.classList.toggle('is-pinned', isPinned);
      if (unpinBtn) unpinBtn.classList.toggle('is-hidden', !isPinned);
    }

    function clearYear() {
      crosshair.setAttribute('opacity', '0');
      yearTag.setAttribute('opacity', '0');
      dotsGroup.innerHTML = '';
      hoverEl.textContent = `Beweeg over de grafiek of klik op een jaar om vast te zetten (${unitLabel})`;
      if (readoutBar) readoutBar.classList.remove('is-pinned');
      if (unpinBtn) unpinBtn.classList.add('is-hidden');
    }

    if (state.pinnedYear !== null && state.pinnedYear >= minYear && state.pinnedYear <= maxYear) {
      showYear(state.pinnedYear, true);
    } else {
      clearYear();
    }

    hitRect.addEventListener('pointermove', (e) => {
      if (state.pinnedYear !== null) return;
      showYear(getYearFromEvent(e), false);
    });

    hitRect.addEventListener('pointerleave', () => {
      if (state.pinnedYear !== null) return;
      clearYear();
    });

    hitRect.addEventListener('click', (e) => {
      const yr = getYearFromEvent(e);
      if (state.pinnedYear === yr) {
        state.pinnedYear = null;
        showYear(yr, false);
      } else {
        state.pinnedYear = yr;
        showYear(yr, true);
      }
    });

    if (unpinBtn) {
      unpinBtn.onclick = () => {
        state.pinnedYear = null;
        clearYear();
      };
    }
  }

  /* ========================================================================
     5. Historical Milestones Table (1950 · 1970 · 1990 · 2010 · Meest recent)
     ======================================================================== */
  function renderMilestonesTable() {
    const tbody = document.getElementById('nl-milestones-body');
    const latestCol = document.getElementById('nl-col-latest');
    if (!tbody) return;

    const latestPop = getLatestWith('pop');
    if (latestCol && latestPop) {
      latestCol.textContent = `Recent (${latestPop.year}/25)`;
    }

    const cols = [1950, 1970, 1990, 2010];
    const rowsDef = [
      {
        label: 'Totale bevolking (1 januari)',
        field: 'pop',
        fmt: (v) => fmtInt(v),
        source: 'CBS 85496NED'
      },
      {
        label: 'Bevolkingsdichtheid (inw/km² land)',
        field: 'density',
        fmt: (v) => `${fmtInt(v)} /km²`,
        source: 'CBS 85496NED'
      },
      {
        label: 'Vruchtbaarheidscijfer (vervangingsgetal = 2,10)',
        field: 'tfr',
        fmt: (v) => `${fmtNl(v, 2)}`,
        source: 'CBS 85722ned'
      },
      {
        label: 'Netto vervangingsfactor (1,00 = stabiel)',
        field: 'nvf',
        fmt: (v) => fmtNl(v, 2),
        source: 'CBS 85722ned'
      },
      {
        label: 'Aandeel 65+ (vergrijzing)',
        field: 'pct65plus',
        fmt: (v) => `${fmtNl(v, 1)}%`,
        source: 'CBS 85496NED'
      },
      {
        label: 'Aandeel 80+ (dubbele vergrijzing)',
        field: 'pct80plus',
        fmt: (v) => `${fmtNl(v, 1)}%`,
        source: 'CBS 85496NED'
      },
      {
        label: 'Grijze druk (65+ per 100 van 20–65 jr)',
        field: 'grijzeDruk',
        fmt: (v) => `${fmtNl(v, 1)}%`,
        source: 'CBS 85496NED'
      },
      {
        label: 'Groene druk (<20 per 100 van 20–65 jr)',
        field: 'groeneDruk',
        fmt: (v) => `${fmtNl(v, 1)}%`,
        source: 'CBS 85496NED'
      },
      {
        label: 'Gemiddelde leeftijd bevolking',
        field: 'meanAge',
        fmt: (v) => `${fmtNl(v, 1)} jr`,
        source: 'CBS 85496NED'
      },
      {
        label: 'Leeftijd moeder bij 1e kind',
        field: 'motherAgeFirst',
        fmt: (v) => `${fmtNl(v, 1)} jr`,
        source: 'CBS 85722ned'
      },
      {
        label: 'Geboorteoverschot (per jaar)',
        field: 'naturalBalance',
        fmt: (v) => fmtSignedInt(v),
        source: 'CBS 85496NED'
      },
      {
        label: 'Migratiesaldo (per jaar)',
        field: 'migrationBalance',
        fmt: (v) => fmtSignedInt(v),
        source: 'CBS 85496NED'
      },
      {
        label: 'Gemiddelde huishoudensgrootte',
        field: 'householdSize',
        fmt: (v) => `${fmtNl(v, 2)} pers.`,
        source: 'CBS 85496NED'
      },
      {
        label: 'Human Development Index (0–1)',
        field: 'hdiNld',
        fmt: (v) => fmtNl(v, 3),
        source: 'UNDP / OWID'
      }
    ];

    tbody.innerHTML = rowsDef
      .map((def) => {
        const latestRec = getLatestWith(def.field);
        const cells = cols.map((yr) => {
          const rec = state.byYear[yr];
          const val = rec ? rec[def.field] : null;
          return `<td class="num">${val !== null && val !== undefined ? def.fmt(val) : '—'}</td>`;
        });
        const latestVal = latestRec ? `${def.fmt(latestRec[def.field])} <span class="nl-table-source">(${latestRec.year})</span>` : '—';
        return `
          <tr>
            <td class="pop-table-country-name">${def.label}</td>
            ${cells.join('')}
            <td class="num"><strong>${latestVal}</strong></td>
            <td class="nl-table-source">${def.source}</td>
          </tr>
        `;
      })
      .join('');
  }

  function bindEvents() {
    const tabs = document.getElementById('nl-chart-tabs');
    if (tabs) {
      tabs.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-nl-chart]');
        if (!btn) return;
        state.activeChart = btn.dataset.nlChart;
        renderActiveView();
      });
    }
  }

  function init() {
    if (state.initialized) return;
    state.initialized = true;
    bindEvents();
  }

  function activate() {
    init();
    return loadAllData();
  }

  return {
    init,
    activate
  };
})();
