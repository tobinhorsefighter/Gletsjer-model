/* ==========================================================================
   GeoAtlas — Bosatlas-Stijl Interactieve Wereldkaart (OSM / Terrarium DEM + Natural Earth)
   - Echt hoogteprofiel & schaduwreliëf uit OpenStreetMap / Terrarium DEM (SRTM & ETOPO)
   - Echte oceaanbathymetrie (Mid-Atlantische Rug, diepzeetroggen, continentaal plat)
   - Live hoogte-aflezing in meters bij hover + Interactief Hoogteprofiel (doorsnede A -> B)
   - Echte Natural Earth kustlijnen, landsgrenzen, meren, rivieren & PB2002-plaatgrenzen
   - Volledig interactieve kaartlagen: Reliëf, Plaatgrenzen, Klimaatzones & Hoogteprofiel
   ========================================================================== */

window.GeoWorldMap = (function () {
  'use strict';

  function proj(lon, lat) {
    const x = ((lon + 180) / 360) * 1000;
    const y = ((90 - lat) / 180) * 500;
    return [x, y];
  }

  function unproj(x, y) {
    const lon = (x / 1000) * 360 - 180;
    const lat = 90 - (y / 500) * 180;
    return [lon, lat];
  }

  // Haversine great-circle distance in km between two [lon, lat] points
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

  function formatCoordNl(lon, lat) {
    const latStr = `${Math.abs(lat).toFixed(1).replace('.', ',')}°${lat >= 0 ? 'N' : 'Z'}`;
    const lonStr = `${Math.abs(lon).toFixed(1).replace('.', ',')}°${lon >= 0 ? 'O' : 'W'}`;
    return `${latStr} ${lonStr}`;
  }

  // ========================================================================
  // Bosatlas Elevation Legend Metadata (matches world-relief-osm.png & world-dem-grid.png bands 0..6)
  // ========================================================================
  const RELIEF_BANDS = [
    {
      id: 'laagland',
      bandIdx: 0,
      name: 'Laagland',
      code: '0 – 200 m',
      color: '#7AB856',
      rgb: [122, 184, 86],
      info: 'Vlakke kust- en riviergebieden onder 200 m: Nederland & Noord-Europees Laagland, Amazonebekken, West-Siberië en Mississippi-vallei.'
    },
    {
      id: 'heuvelland',
      bandIdx: 1,
      name: 'Heuvelland',
      code: '200 – 500 m',
      color: '#C2D583',
      rgb: [194, 213, 131],
      info: 'Zacht glooiende heuvels en lage plateaus: Canadees Schild, Midden-Europa, Sahara-laagvlakten, Midden-Rusland en binnenland Australië.'
    },
    {
      id: 'hoogvlakte',
      bandIdx: 2,
      name: 'Hoogvlakte',
      code: '500 – 1.000 m',
      color: '#E6D084',
      rgb: [230, 208, 132],
      info: 'Uitgestrekte hoogvlakten en middelgebergten: Great Plains, Braziliaans Hoogland, Zuidelijk Afrika, Deccan, Arabisch Plateau en Oeral.'
    },
    {
      id: 'gebergte',
      bandIdx: 3,
      name: 'Gebergte',
      code: '1.000 – 2.000 m',
      color: '#D29250',
      rgb: [210, 146, 80],
      info: 'Belangrijke plooiings- en breukgebergten: Rocky Mountains, Sierra Madre, Andes, Atlas, Alpen, Kaukasus, Iran, Altaj en Ethiopië.'
    },
    {
      id: 'hooggebergte',
      bandIdx: 4,
      name: 'Hooggebergte',
      code: '2.000 – 4.000 m',
      color: '#A55C32',
      rgb: [165, 92, 50],
      info: 'Steile bergketens boven 2.000 m: hoge Rocky Mountains, Andes, Alpen, Kaukasus, Hindoekoesj, Tiensjan en het Tibetaans Plateau.'
    },
    {
      id: 'extreem-hoog',
      bandIdx: 5,
      name: 'Hoogste pieken',
      code: '> 4.000 m',
      color: '#703920',
      rgb: [112, 57, 32],
      info: 'De hoogste gebergten en hoogvlakten op aarde boven 4.000 m: de Himalaya, Karakoram, Pamir, kern van Tibet en de centrale Andes.'
    },
    {
      id: 'landijs',
      bandIdx: 6,
      name: 'Landijs & sneeuw',
      code: 'IJskappen',
      color: '#EFF4F7',
      rgb: [239, 244, 247],
      info: 'Permanente continentale landijskappen van kilometers dik ijs op Groenland en Antarctica.'
    }
  ];

  // Classic geography cross-section presets for the interactive Hoogteprofiel tool
  const PROFILE_PRESETS = {
    alpen: {
      title: 'Nederland → Alpen → Italië',
      a: [4.9, 52.3],
      b: [11.5, 43.8]
    },
    andes: {
      title: 'Peru-Chilitrog → Andes → Amazone',
      a: [-76.5, -16.5],
      b: [-60.5, -16.5]
    },
    himalaya: {
      title: 'Gangesvlakte → Himalaya → Tibetaans Plateau',
      a: [85.5, 24.5],
      b: [85.5, 38.5]
    },
    atlantic: {
      title: 'Noord-Amerika → Mid-Atlantische Rug → Afrika',
      a: [-76.0, 26.0],
      b: [-10.0, 26.0]
    }
  };

  // Iconic mountain peaks (exact OpenStreetMap coordinates & ele=* values)
  const OSM_PEAKS = [
    { name: 'Mount Everest 8.849 m', lon: 86.925, lat: 27.988, pos: 'top-right' },
    { name: 'Aconcagua 6.961 m', lon: -70.011, lat: -32.653, pos: 'top-right' },
    { name: 'Denali 6.190 m', lon: -151.007, lat: 63.069, pos: 'right' },
    { name: 'Kilimanjaro 5.895 m', lon: 37.355, lat: -3.067, pos: 'bottom-right' },
    { name: 'Elbroes 5.642 m', lon: 42.445, lat: 43.35, pos: 'top-right' },
    { name: 'Mont Blanc 4.808 m', lon: 6.865, lat: 45.832, pos: 'bottom-right' }
  ];

  // Exact 30 Köppen-Geiger class codes from GloH2O – Beck et al. (2023) legend.txt
  const BECK_KG_CODES = [
    '', 'Af', 'Am', 'Aw', 'BWh', 'BWk', 'BSh', 'BSk',
    'Csa', 'Csb', 'Csc', 'Cwa', 'Cwb', 'Cwc', 'Cfa', 'Cfb', 'Cfc',
    'Dsa', 'Dsb', 'Dsc', 'Dsd', 'Dwa', 'Dwb', 'Dwc', 'Dwd', 'Dfa', 'Dfb', 'Dfc', 'Dfd',
    'ET', 'EF'
  ];

  // ========================================================================
  // Real GloH2O – Beck et al. (2023) Köppen-Geiger (1991–2020) Climate Zones
  // Matches world-climate-beck2023.png & world-climate-grid.png (zoneIdx 1..10, ZERO overlap)
  // ========================================================================
  const CLIMATE_ZONES = [
    {
      id: 'tropisch-regenwoud',
      zoneIdx: 1,
      name: 'Tropisch regenwoud',
      code: 'Af / Am · Altijd nat & warm',
      color: '#135924',
      rgb: [19, 89, 36],
      info: 'Constant warm (> 18 °C) met hoge neerslag het hele jaar of sterke moesson (Amazone, Congo, Indonesië, West-India).'
    },
    {
      id: 'savanne',
      zoneIdx: 2,
      name: 'Savanneklimaat',
      code: 'Aw · Tropisch grasland',
      color: '#8DA93B',
      rgb: [141, 169, 59],
      info: 'Het hele jaar warm (> 18 °C) met een duidelijke natte regentijd en droge winter (Afrika, Brazilië, India, Noord-Australië).'
    },
    {
      id: 'woestijn',
      zoneIdx: 3,
      name: 'Woestijnklimaat',
      code: 'BWh / BWk · Extreem droog',
      color: '#C74F62',
      rgb: [199, 79, 98],
      info: 'Zeer weinig neerslag en grote dag-nachtverschillen in hete en koude woestijnen (Sahara, Arabië, Atacama, Gobi, Australië).'
    },
    {
      id: 'steppe',
      zoneIdx: 4,
      name: 'Steppeklimaat',
      code: 'BSh / BSk · Halfdroog grasland',
      color: '#D8AD42',
      rgb: [216, 173, 66],
      info: 'Halfdroog overgangsklimaat met te weinig neerslag voor dichte bossen (Sahel, Great Plains, Centraal-Azië, Patagonië).'
    },
    {
      id: 'mediterraans',
      zoneIdx: 5,
      name: 'Middellandse Zeeklimaat',
      code: 'Csa / Csb · Droge zomers',
      color: '#9263A3',
      rgb: [146, 99, 163],
      info: 'Warme, droge zomers en milde, natte winters rond 35° breedte (Middellandse Zeegebied, Californië, Chili, Kaapstreek, ZW-Australië).'
    },
    {
      id: 'zeeklimaat',
      zoneIdx: 6,
      name: 'Zeeklimaat',
      code: 'Cf / Cw · Gematigd',
      color: '#73BC4E',
      rgb: [115, 188, 78],
      info: 'Milde winters, koele tot warme zomers en voldoende neerslag (West-Europa, Oost-VS, Oost-China, Zuid-Brazilië, Nieuw-Zeeland).'
    },
    {
      id: 'land',
      zoneIdx: 7,
      name: 'Landklimaat',
      code: 'D · Taiga & continentaal',
      color: '#438996',
      rgb: [67, 137, 150],
      info: 'Koude winters (< 0 °C), warme tot koele zomers en grote jaarlijkse temperatuurverschillen (Canada, Rusland, Scandinavië).'
    },
    {
      id: 'toendra',
      zoneIdx: 8,
      name: 'Toendraklimaat',
      code: 'ET · Koud & boomloos',
      color: '#8CC3D9',
      rgb: [140, 195, 217],
      info: 'Warmste maand tussen 0 °C en 10 °C; permafrost met mossen, grassen en dwergstruiken (Arctische kusten, Noord-Canada, Siberië).'
    },
    {
      id: 'poolklimaat',
      zoneIdx: 9,
      name: 'Poolklimaat (IJskap)',
      code: 'EF · Altijd onder 0 °C',
      color: '#DCE8EE',
      rgb: [220, 232, 238],
      info: 'Geen enkele maand gemiddeld boven het vriespunt; permanente landijskappen op Groenland en Antarctica.'
    },
    {
      id: 'hooggebergte',
      zoneIdx: 10,
      name: 'Hooggebergteklimaat',
      code: 'EH · Koud door hoogte',
      color: '#53B7D9',
      rgb: [83, 183, 217],
      info: 'Alpien ET/EF-klimaat op grote hoogte (> 1.800 m) waar de temperatuur sterk daalt met de hoogte (Tibetaans Plateau, Himalaya, Andes, Alpen).'
    }
  ];

  // All 15 Dutch tectonic plate names matching the curriculum reference diagram
  const TECTONIC_PLATE_LABELS = [
    { lines: ['Noord-Amerikaanse', 'plaat'], lon: -102, lat: 46, size: 'lg' },
    { lines: ['Juan de', 'Fucaplaat'], lon: -137, lat: 44, size: 'sm', leaderTo: [-126.5, 45.5] },
    { lines: ['Pacifische', 'plaat'], lon: -148, lat: -6, size: 'lg' },
    { lines: ['Pacifische', 'plaat'], lon: 162, lat: 26, size: 'md' },
    { lines: ['Cocos-', 'plaat'], lon: -96, lat: 8, size: 'sm' },
    { lines: ['Caribische', 'plaat'], lon: -74, lat: 16, size: 'sm' },
    { lines: ['Nazca-', 'plaat'], lon: -91, lat: -20, size: 'md' },
    { lines: ['Zuid-Amerikaanse', 'plaat'], lon: -47, lat: -14, size: 'lg' },
    { lines: ['Scotiaplaat'], lon: -48, lat: -57.5, size: 'sm' },
    { lines: ['Euraziatische plaat'], lon: 68, lat: 54, size: 'lg' },
    { lines: ['Afrikaanse', 'plaat'], lon: 15, lat: 10, size: 'lg' },
    { lines: ['Arabische', 'plaat'], lon: 46, lat: 23, size: 'sm' },
    { lines: ['Indische', 'plaat'], lon: 77, lat: 14, size: 'sm' },
    { lines: ['Australische plaat'], lon: 132, lat: -26, size: 'md' },
    { lines: ['Filipijnse', 'plaat'], lon: 133, lat: 18, size: 'sm' },
    { lines: ['Antarctische plaat'], lon: 10, lat: -72, size: 'lg' }
  ];

  // Bewegingrichtingen langs de belangrijkste plaatgrenzen (convergent, divergent, transform)
  // angle: voor convergent/divergent = loodlijn op plaatgrens (graden met de klok mee vanaf Oost)
  //        voor transform = richting van bovenste pijl langs breuklijn (onderste wijst tegengesteld)
  const PLATE_MOTION_ARROWS = [
    // CONVERGENT (naar elkaar toe: subductie & botsing)
    { type: 'convergent', lon: -76.5, lat: -15.5, angle: 26 },   // Peru-Chilitrog (noord)
    { type: 'convergent', lon: -73.8, lat: -33.0, angle: 4 },    // Peru-Chilitrog / Andes (zuid)
    { type: 'convergent', lon: -95.0, lat: 14.0, angle: 60 },    // Midden-Amerika (Cocos)
    { type: 'convergent', lon: -126.2, lat: 45.2, angle: 12 },   // Cascadia (Juan de Fuca)
    { type: 'convergent', lon: -162.0, lat: 53.0, angle: 76 },   // Aloeten / Alaska
    { type: 'convergent', lon: 156.0, lat: 48.0, angle: -34 },   // Koerilen / Kamtsjatka
    { type: 'convergent', lon: 143.5, lat: 36.5, angle: -22 },   // Japantrog
    { type: 'convergent', lon: 145.5, lat: 18.0, angle: -8 },    // Marianentrog
    { type: 'convergent', lon: 126.5, lat: 12.0, angle: 10 },    // Filipijnentrog
    { type: 'convergent', lon: 102.0, lat: -6.5, angle: 46 },    // Soendatrog (Sumatra)
    { type: 'convergent', lon: 115.0, lat: -10.8, angle: 82 },   // Soendatrog (Java/Kleine Soenda)
    { type: 'convergent', lon: -175.5, lat: -22.0, angle: -18 }, // Tongatrog
    { type: 'convergent', lon: 174.0, lat: -41.5, angle: -36 },  // Nieuw-Zeeland
    { type: 'convergent', lon: 83.0, lat: 28.8, angle: 68 },     // Himalaya (botsing India–Eurazië)
    { type: 'convergent', lon: 50.5, lat: 32.0, angle: 46 },     // Zagros (Arabië–Eurazië)
    { type: 'convergent', lon: 22.0, lat: 35.2, angle: 72 },     // Middellandse Zee / Kreta (Afrika–Eurazië)

    // DIVERGENT (uit elkaar: mid-oceanische ruggen & slenken)
    { type: 'divergent', lon: -24.0, lat: 61.5, angle: -22 },    // Reykjanesrug / IJsland
    { type: 'divergent', lon: -32.5, lat: 42.0, angle: -10 },    // Noord-Atlantische Rug
    { type: 'divergent', lon: -44.5, lat: 22.0, angle: 15 },     // Midden-Atlantische Rug
    { type: 'divergent', lon: -14.2, lat: -14.0, angle: -6 },    // Zuid-Atlantische Rug (noord)
    { type: 'divergent', lon: -14.5, lat: -38.0, angle: -4 },    // Zuid-Atlantische Rug (zuid)
    { type: 'divergent', lon: 39.2, lat: 19.5, angle: 32 },      // Rode Zee
    { type: 'divergent', lon: 48.0, lat: 13.0, angle: -72 },     // Golf van Aden
    { type: 'divergent', lon: 36.2, lat: -2.0, angle: -8 },      // Oost-Afrikaanse Slenk
    { type: 'divergent', lon: 66.5, lat: -15.5, angle: 16 },     // Centraal-Indische Rug
    { type: 'divergent', lon: 44.0, lat: -41.5, angle: -62 },    // Zuidwest-Indische Rug
    { type: 'divergent', lon: 112.0, lat: -49.0, angle: 76 },    // Zuidoost-Indische Rug
    { type: 'divergent', lon: -104.5, lat: 9.0, angle: 12 },     // Oost-Pacifische Rug (noord)
    { type: 'divergent', lon: -112.5, lat: -18.0, angle: 14 },   // Oost-Pacifische Rug (midden)
    { type: 'divergent', lon: -113.5, lat: -42.0, angle: 10 },   // Oost-Pacifische Rug (zuid)
    { type: 'divergent', lon: -148.0, lat: -58.5, angle: -52 },  // Pacifisch-Antarctische Rug

    // TRANSFORM (langs elkaar: horizontale schuifbreuken)
    { type: 'transform', lon: -120.2, lat: 35.6, angle: 44 },    // San Andreasbreuk (rechts-lateraal)
    { type: 'transform', lon: 35.0, lat: 40.8, angle: 0 },       // Noord-Anatolische breuk (Turkije)
    { type: 'transform', lon: -79.5, lat: 18.8, angle: 180 },    // Caribische noordrand (Cayman-trog)
    { type: 'transform', lon: -46.0, lat: -53.5, angle: 180 }    // Scotiaplaat noordrand
  ];

  const OCEAN_LABELS = [
    { text: 'NOORDELIJKE IJSZEE', lon: 35, lat: 81 },
    { text: 'NOORD-ATLANTISCHE OCEAAN', lon: -40, lat: 33 },
    { text: 'ZUID-ATLANTISCHE OCEAAN', lon: -16, lat: -26 },
    { text: 'GROTE OCEAAN', lon: -145, lat: 12 },
    { text: 'GROTE OCEAAN', lon: 158, lat: 18 },
    { text: 'INDISCHE OCEAAN', lon: 78, lat: -22 },
    { text: 'ZUIDELIJKE OCEAAN', lon: 15, lat: -57 }
  ];

  const REAL_VIEWBOXES = {
    'all': [0, 0, 1000, 500],
    'europa': [442, 46, 178, 122],
    'zuid-amerika': [225, 210, 185, 220],
    'noord-amerika': [25, 28, 375, 218],
    'afrika': [420, 135, 240, 230],
    'azie': [580, 30, 395, 255],
    'oceanie': [770, 238, 225, 162]
  };

  const PIN_GEO = {
    'subductiezones': { lon: -71.0, lat: -19.0, dx: 7, dy: 3, anchor: 'start' },
    'vulkanen': { lon: 138.7, lat: 35.4, dx: 7, dy: 3, anchor: 'start' },
    'platentektoniek': { lon: -21.0, lat: 64.1, dx: 6, dy: 3, anchor: 'start' },
    'riviersystemen': { lon: 4.5, lat: 52.0, dx: -7, dy: -4, anchor: 'end', hideWorldLabel: false },
    'gletsjers': { lon: 8.1, lat: 46.4, dx: 6, dy: -3, anchor: 'start', hideWorldLabel: true },
    'karstlandschappen': { lon: 14.3, lat: 45.7, dx: 7, dy: 5, anchor: 'start', hideWorldLabel: true },
    'zuid-limburg': { lon: 5.8, lat: 50.8, dx: 7, dy: -4, anchor: 'start', hideWorldLabel: true },
    'klimaatzones': { lon: 18.0, lat: 0.5, dx: 7, dy: 3, anchor: 'start' },
    'kustvormen': { lon: 0.2, lat: 49.7, dx: -7, dy: 2, anchor: 'end', hideWorldLabel: true },
    'aanslibbingskust': { lon: -1.21, lat: 44.59, dx: -7, dy: 4, anchor: 'end', hideWorldLabel: true },
    'moesson-itcz': { lon: 77.2, lat: 19.1, dx: 7, dy: 3, anchor: 'start' },
    'seizoenen': { lon: 15.0, lat: 66.5, dx: 7, dy: 2, anchor: 'start' }
  };

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  // Compute bounding box & center of the largest ring in a Natural Earth SVG path
  function computeMainlandStats(d) {
    if (!d) return { cx: 500, cy: 250, area: 0, minX: 0, maxX: 0, minY: 0, maxY: 0 };
    const subpaths = d.split('M').filter(Boolean);
    let best = null;
    let allMinX = Infinity, allMaxX = -Infinity, allMinY = Infinity, allMaxY = -Infinity;

    for (let s = 0; s < subpaths.length; s++) {
      const nums = subpaths[s].match(/-?\d+(?:\.\d+)?/g);
      if (!nums || nums.length < 4) continue;
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      let sumX = 0, sumY = 0, count = 0;
      for (let i = 0; i + 1 < nums.length; i += 2) {
        const x = parseFloat(nums[i]);
        const y = parseFloat(nums[i + 1]);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (x < allMinX) allMinX = x;
        if (x > allMaxX) allMaxX = x;
        if (y < allMinY) allMinY = y;
        if (y > allMaxY) allMaxY = y;
        sumX += x;
        sumY += y;
        count++;
      }
      const area = (maxX - minX) * (maxY - minY);
      if (!best || area > best.area) {
        best = {
          cx: count > 0 ? (sumX / count) * 0.4 + ((minX + maxX) / 2) * 0.6 : (minX + maxX) / 2,
          cy: count > 0 ? (sumY / count) * 0.4 + ((minY + maxY) / 2) * 0.6 : (minY + maxY) / 2,
          area
        };
      }
    }

    if (!best) return { cx: 500, cy: 250, area: 0, minX: 0, maxX: 0, minY: 0, maxY: 0 };
    return {
      cx: best.cx,
      cy: best.cy,
      area: best.area,
      minX: allMinX,
      maxX: allMaxX,
      minY: allMinY,
      maxY: allMaxY
    };
  }

  // Build a seamless, tapered Bosatlas ribbon arrow polygon + interior flow path from dense [x, y] samples
  function buildTaperedRibbonArrow(samples, opts = {}) {
    const n = samples.length;
    if (n < 2) return { ribbonD: '', flowD: '', midChevron: null };

    const tailHalfW = opts.tailHalfW != null ? opts.tailHalfW : 0.42;
    const neckHalfW = opts.neckHalfW != null ? opts.neckHalfW : 1.08;
    const barbHalfW = opts.barbHalfW != null ? opts.barbHalfW : 2.75;
    const headLen = opts.headLen != null ? opts.headLen : 4.8;
    const barbBack = opts.barbBack != null ? opts.barbBack : 1.35;

    const cumDist = [0];
    for (let i = 1; i < n; i++) {
      cumDist.push(cumDist[i - 1] + Math.hypot(samples[i][0] - samples[i - 1][0], samples[i][1] - samples[i - 1][1]));
    }
    const totalLen = cumDist[n - 1];
    if (totalLen < 2) return { ribbonD: '', flowD: '', midChevron: null };

    const effHeadLen = Math.min(headLen, totalLen * 0.34);
    const effBarbBack = Math.min(barbBack, effHeadLen * 0.35);
    const shaftEndDist = Math.max(totalLen * 0.45, totalLen - effHeadLen * 0.72);

    // Helper: interpolate point & unit tangent at exact arc distance d
    function sampleAtDist(targetD) {
      const d = Math.max(0, Math.min(totalLen, targetD));
      let idx = 0;
      while (idx < n - 2 && cumDist[idx + 1] < d) idx++;
      const segLen = Math.max(1e-6, cumDist[idx + 1] - cumDist[idx]);
      const frac = (d - cumDist[idx]) / segLen;
      const x = samples[idx][0] + (samples[idx + 1][0] - samples[idx][0]) * frac;
      const y = samples[idx][1] + (samples[idx + 1][1] - samples[idx][1]) * frac;
      const prevIdx = Math.max(0, idx - 1);
      const nextIdx = Math.min(n - 1, idx + 2);
      let tx = samples[nextIdx][0] - samples[prevIdx][0];
      let ty = samples[nextIdx][1] - samples[prevIdx][1];
      const tLen = Math.hypot(tx, ty) || 1;
      tx /= tLen;
      ty /= tLen;
      return { x, y, tx, ty };
    }

    // Collect shaft centerline points from 0 to shaftEndDist
    const shaftPts = [];
    for (let i = 0; i < n; i++) {
      if (cumDist[i] < shaftEndDist) {
        shaftPts.push({ x: samples[i][0], y: samples[i][1], d: cumDist[i] });
      }
    }
    const neckSample = sampleAtDist(shaftEndDist);
    shaftPts.push({ x: neckSample.x, y: neckSample.y, d: shaftEndDist });

    const m = shaftPts.length;
    const leftEdge = [];
    const rightEdge = [];
    let tailTangent = [1, 0];

    for (let i = 0; i < m; i++) {
      const pPrev = shaftPts[Math.max(0, i - 1)];
      const pNext = shaftPts[Math.min(m - 1, i + 1)];
      let tx = pNext.x - pPrev.x;
      let ty = pNext.y - pPrev.y;
      const len = Math.hypot(tx, ty) || 1;
      tx /= len;
      ty /= len;
      if (i === 0) tailTangent = [tx, ty];
      const nx = -ty;
      const ny = tx;
      const u = shaftEndDist > 0 ? shaftPts[i].d / shaftEndDist : 1;
      const hw = tailHalfW + (neckHalfW - tailHalfW) * Math.pow(u, 0.72);
      leftEdge.push([shaftPts[i].x + nx * hw, shaftPts[i].y + ny * hw]);
      rightEdge.push([shaftPts[i].x - nx * hw, shaftPts[i].y - ny * hw]);
    }

    // Sculpted curved arrowhead anchored at neckSample, pointing along final curve tangent
    const endSample = sampleAtDist(totalLen);
    const tx = endSample.tx;
    const ty = endSample.ty;
    const nx = -ty;
    const ny = tx;
    const cx = neckSample.x;
    const cy = neckSample.y;
    const toWorld = (along, across) => [
      cx + tx * along + nx * across,
      cy + ty * along + ny * across
    ];

    const leftBarb = toWorld(-effBarbBack, barbHalfW);
    const leftNeckCtrl = toWorld(-effBarbBack * 0.28, barbHalfW * 0.56);
    const leftBladeCtrl = toWorld(effHeadLen * 0.36, barbHalfW * 0.46);
    const noseTip = toWorld(effHeadLen, 0);
    const rightBladeCtrl = toWorld(effHeadLen * 0.36, -barbHalfW * 0.46);
    const rightBarb = toWorld(-effBarbBack, -barbHalfW);
    const rightNeckCtrl = toWorld(-effBarbBack * 0.28, -barbHalfW * 0.56);
    const tailTip = [
      shaftPts[0].x - tailTangent[0] * (tailHalfW * 1.15),
      shaftPts[0].y - tailTangent[1] * (tailHalfW * 1.15)
    ];

    const fmt = (pt) => `${pt[0].toFixed(2)},${pt[1].toFixed(2)}`;
    let ribbonD = `M${fmt(leftEdge[0])}`;
    for (let i = 1; i < leftEdge.length; i++) {
      ribbonD += ` L${fmt(leftEdge[i])}`;
    }
    ribbonD += ` Q${fmt(leftNeckCtrl)} ${fmt(leftBarb)}`;
    ribbonD += ` Q${fmt(leftBladeCtrl)} ${fmt(noseTip)}`;
    ribbonD += ` Q${fmt(rightBladeCtrl)} ${fmt(rightBarb)}`;
    ribbonD += ` Q${fmt(rightNeckCtrl)} ${fmt(rightEdge[rightEdge.length - 1])}`;
    for (let i = rightEdge.length - 2; i >= 0; i--) {
      ribbonD += ` L${fmt(rightEdge[i])}`;
    }
    ribbonD += ` Q${fmt(tailTip)} ${fmt(leftEdge[0])} Z`;

    // Interior animated flow centerline (stops cleanly inside the ribbon before the arrowhead)
    const flowStart = totalLen * 0.07;
    const flowEnd = shaftEndDist * 0.94;
    const flowSamples = [];
    const flowSteps = Math.max(6, Math.round((flowEnd - flowStart) / 6));
    for (let i = 0; i <= flowSteps; i++) {
      const d = flowStart + ((flowEnd - flowStart) * i) / flowSteps;
      const sp = sampleAtDist(d);
      flowSamples.push([sp.x, sp.y]);
    }
    const flowD = flowSamples.length >= 2
      ? `M${flowSamples.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L')}`
      : '';

    // Subtle mid-stream directional chevron for long currents
    let midChevron = null;
    if (opts.includeMidChevron && totalLen > 72) {
      const mid = sampleAtDist(shaftEndDist * 0.48);
      midChevron = {
        x: mid.x,
        y: mid.y,
        angle: (Math.atan2(mid.ty, mid.tx) * 180) / Math.PI
      };
    }

    return { ribbonD, flowD, midChevron };
  }

  // Smooth Catmull-Rom to Cubic Bezier sampler -> tapered Bosatlas ocean current ribbon
  function buildSmoothCurrentPath(lonLatPts) {
    const pts = lonLatPts.map(([lon, lat]) => proj(lon, lat));
    const n = pts.length;
    if (n < 2) return { ribbonD: '', flowD: '', midChevron: null };

    const tension = 0.22;
    const samples = [];
    const stepsPerSeg = 12;

    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(n - 1, i + 2)];

      const cp1x = p1[0] + (p2[0] - p0[0]) * tension;
      const cp1y = p1[1] + (p2[1] - p0[1]) * tension;
      const cp2x = p2[0] - (p3[0] - p1[0]) * tension;
      const cp2y = p2[1] - (p3[1] - p1[1]) * tension;

      const startStep = i === 0 ? 0 : 1;
      for (let s = startStep; s <= stepsPerSeg; s++) {
        const t = s / stepsPerSeg;
        const mt = 1 - t;
        const x = mt * mt * mt * p1[0] + 3 * mt * mt * t * cp1x + 3 * mt * t * t * cp2x + t * t * t * p2[0];
        const y = mt * mt * mt * p1[1] + 3 * mt * mt * t * cp1y + 3 * mt * t * t * cp2y + t * t * t * p2[1];
        samples.push([x, y]);
      }
    }

    return buildTaperedRibbonArrow(samples, {
      tailHalfW: 0.42,
      neckHalfW: 1.08,
      barbHalfW: 2.75,
      headLen: 5.0,
      barbBack: 1.4,
      includeMidChevron: true
    });
  }

  // Build 4 graceful tapered orbital swirl arrows around a subtropical gyre ellipse
  function buildGyreOrbitalArrows(rx, ry, isCw) {
    const arcs = [
      [-132, -48], // boven (poolwaarts)
      [-24, 24],   // oostkant
      [48, 132],   // onder (equatoriaal)
      [156, 204]   // westkant
    ];

    return arcs.map(([degA, degB]) => {
      const startDeg = isCw ? degA : degB;
      const endDeg = isCw ? degB : degA;
      const steps = 16;
      const samples = [];
      for (let i = 0; i <= steps; i++) {
        const deg = startDeg + ((endDeg - startDeg) * i) / steps;
        const rad = (deg * Math.PI) / 180;
        samples.push([rx * Math.cos(rad), ry * Math.sin(rad)]);
      }
      return buildTaperedRibbonArrow(samples, {
        tailHalfW: 0.28,
        neckHalfW: 0.82,
        barbHalfW: 2.15,
        headLen: 3.9,
        barbBack: 1.05,
        includeMidChevron: false
      });
    });
  }

  function init(onOpenModel, options = {}) {
    const container = document.getElementById('world-map-container');
    const tabsEl = document.getElementById('continent-tabs');
    const drawerEl = document.getElementById('map-side-drawer');
    const resetBtn = document.getElementById('btn-map-reset');
    const zoomInBtn = document.getElementById('btn-map-zoom-in');
    const zoomOutBtn = document.getElementById('btn-map-zoom-out');
    const layerButtons = document.querySelectorAll('[data-map-layer]');
    const projectionNoteEl = document.getElementById('map-projection-note');

    const climateLegendPanel = document.getElementById('climate-legend-panel');
    const climateLegendGrid = document.getElementById('climate-legend-grid');
    const climateLegendInfo = document.getElementById('climate-legend-info');
    const climateDetailSwatch = document.getElementById('climate-detail-swatch');
    const climateResetBtn = document.getElementById('btn-climate-reset');

    const reliefLegendPanel = document.getElementById('relief-legend-panel');
    const reliefLegendGrid = document.getElementById('relief-legend-grid');
    const reliefLegendInfo = document.getElementById('relief-legend-info');
    const reliefDetailSwatch = document.getElementById('relief-detail-swatch');
    const reliefResetBtn = document.getElementById('btn-relief-reset');

    const densityLegendPanel = document.getElementById('density-legend-panel');
    const densityLegendGrid = document.getElementById('density-legend-grid');
    const densityLegendInfo = document.getElementById('density-legend-info');
    const densityDetailSwatch = document.getElementById('density-detail-swatch');
    const densityResetBtn = document.getElementById('btn-density-reset');
    const platesLegendPanel = document.getElementById('plates-legend-panel');

    const currentsLegendPanel = document.getElementById('currents-legend-panel');
    const currentsLegendGrid = document.getElementById('currents-legend-grid');
    const currentsLegendInfo = document.getElementById('currents-legend-info');
    const currentsDetailSwatch = document.getElementById('currents-detail-swatch');
    const currentsResetBtn = document.getElementById('btn-currents-reset');

    const profileToggleBtn = document.getElementById('btn-toggle-profile');
    const profilePanel = document.getElementById('elevation-profile-panel');
    const profilePresetsWrap = document.getElementById('profile-presets');
    const profileChartWrap = document.getElementById('profile-chart-wrap');
    const profileHoverInfo = document.getElementById('profile-hover-info');
    const profileStatsInfo = document.getElementById('profile-stats-info');
    const profileInstruction = document.getElementById('profile-instruction');

    const showPins = options.showPins !== false;
    const showModelsDrawer = options.showModelsDrawer !== false;
    const onStateChange = typeof options.onStateChange === 'function' ? options.onStateChange : null;

    if (!container || !tabsEl || (showModelsDrawer && !drawerEl) || !window.GEO_ATLAS_DATA || !window.GEO_WORLD_PATHS) return;

    const { continents, models } = window.GEO_ATLAS_DATA;
    const worldPaths = window.GEO_WORLD_PATHS;
    const worldHydro = window.GEO_WORLD_HYDRO || { lakes: [], rivers: [] };
    const worldPlates = window.GEO_WORLD_PLATES || [];
    const countriesIso = window.GEO_COUNTRIES_ISO || [];
    const atlasLayers = window.GEO_ATLAS_LAYERS || null;

    let activeContinentId = 'all';
    let currentViewBox = [0, 0, 1000, 500];
    let zoomRaf = null;
    let lockedClimateId = null;
    let lockedReliefId = null;
    let lockedDensityId = null;
    let lockedCurrentsId = null;
    let currentClimateFocusId = null;
    let currentReliefFocusId = null;
    let currentDensityFocusId = null;
    let currentCurrentsFocusId = null;
    let suppressNextClick = false;
    const activeLayers = {
      relief: true,
      climate: false,
      density: false,
      plates: false,
      currents: false,
      rivers: false,
      mountains: false,
      latitudes: false,
      countries: false,
      capitals: false
    };

    // DEM & Beck 2023 Climate pixel lookup states (loaded asynchronously from assets/maps/)
    const dem = {
      ready: false,
      w: 720,
      h: 360,
      pixels: null,
      bandUrlCache: {}
    };

    const climateGrid = {
      ready: false,
      w: 720,
      h: 360,
      pixels: null,
      zoneUrlCache: {}
    };

    let isClimateLayerActive = false;

    // Interactive Hoogteprofiel state
    const profileState = {
      active: false,
      presetKey: 'alpen',
      pointA: PROFILE_PRESETS.alpen.a,
      pointB: PROFILE_PRESETS.alpen.b,
      label: PROFILE_PRESETS.alpen.title,
      pendingFirstClick: null
    };

    function getStateSnapshot(trigger = 'update', lastLayer = null) {
      return {
        trigger,
        lastLayer,
        continentId: activeContinentId,
        layers: {
          relief: activeLayers.relief,
          climate: activeLayers.climate,
          density: activeLayers.density,
          plates: activeLayers.plates,
          currents: activeLayers.currents,
          rivers: activeLayers.rivers,
          mountains: activeLayers.mountains,
          latitudes: activeLayers.latitudes,
          countries: activeLayers.countries,
          capitals: activeLayers.capitals,
          profile: profileState.active
        },
        profilePreset: profileState.presetKey,
        profileLabel: profileState.label,
        focusedReliefId: currentReliefFocusId,
        focusedClimateId: currentClimateFocusId,
        focusedDensityId: currentDensityFocusId,
        focusedCurrentsId: currentCurrentsFocusId
      };
    }

    function emitStateChange(trigger, lastLayer = null) {
      if (onStateChange) {
        onStateChange(getStateSnapshot(trigger, lastLayer));
      }
    }

    // Build continent tab strip
    tabsEl.innerHTML = continents.map((c) => `
      <button type="button" class="continent-tab ${c.id === 'all' ? 'is-active' : ''}"
              data-continent="${c.id}" role="tab" aria-selected="${c.id === 'all'}">
        ${c.id === 'all' ? 'Wereld' : c.name}
      </button>
    `).join('');

    // Graticule lines & degree border ticks
    const graticuleLines = [];
    for (let lon = -150; lon <= 150; lon += 30) {
      const [x] = proj(lon, 0);
      const isPrime = lon === 0;
      graticuleLines.push(
        `<line x1="${x.toFixed(1)}" y1="0" x2="${x.toFixed(1)}" y2="500" stroke="#4D86A8" stroke-width="${isPrime ? '0.75' : '0.45'}" opacity="${isPrime ? '0.42' : '0.28'}" />`
      );
    }
    const latLines = [
      { lat: 66.5, dashed: true, label: '' },
      { lat: 60, dashed: false, label: '60°N' },
      { lat: 30, dashed: false, label: '30°N' },
      { lat: 23.5, dashed: true, label: '' },
      { lat: 0, dashed: false, label: '0°', bold: true },
      { lat: -23.5, dashed: true, label: '' },
      { lat: -30, dashed: false, label: '30°Z' },
      { lat: -60, dashed: false, label: '60°Z' },
      { lat: -66.5, dashed: true, label: '' }
    ];
    const degreeLabels = [];
    latLines.forEach((l) => {
      const [, y] = proj(0, l.lat);
      graticuleLines.push(
        `<line x1="0" y1="${y.toFixed(1)}" x2="1000" y2="${y.toFixed(1)}" stroke="#4D86A8" stroke-width="${l.bold ? '0.85' : '0.45'}" opacity="${l.bold ? '0.52' : '0.3'}" ${l.dashed ? 'stroke-dasharray="3.5 3"' : ''} />`
      );
      if (l.label) {
        degreeLabels.push(`<text class="bosatlas-degree-label" x="6" y="${(y - 2.5).toFixed(1)}">${l.label}</text>`);
        degreeLabels.push(`<text class="bosatlas-degree-label" x="994" y="${(y - 2.5).toFixed(1)}" text-anchor="end">${l.label}</text>`);
      }
    });

    // Benadrukte breedtegraden-laag (Evenaar, Keerkringen, Poolcirkels & 30°/60°-parallellen over land en zee)
    const emphasisLatitudes = [
      { lat: 66.5, kind: 'polar', deg: '66,5° NB', name: 'Noordpoolcirkel', nameX: 472 },
      { lat: 60, kind: 'major', deg: '60° NB' },
      { lat: 30, kind: 'major', deg: '30° NB' },
      { lat: 23.5, kind: 'tropic', deg: '23,5° NB', name: 'Kreeftskeerkring', nameX: 404 },
      { lat: 0, kind: 'equator', deg: '0°', name: 'Evenaar', nameX: 432 },
      { lat: -23.5, kind: 'tropic', deg: '23,5° ZB', name: 'Steenbokskeerkring', nameX: 444 },
      { lat: -30, kind: 'major', deg: '30° ZB' },
      { lat: -60, kind: 'major', deg: '60° ZB' },
      { lat: -66.5, kind: 'polar', deg: '66,5° ZB', name: 'Zuidpoolcirkel', nameX: 444 }
    ];
    const latitudesEmphasisMarkup = emphasisLatitudes.map((l) => {
      const [, y] = proj(0, l.lat);
      const yStr = y.toFixed(1);
      const isSpecial = l.kind === 'equator' || l.kind === 'tropic' || l.kind === 'polar';
      const labelOffsetY = l.lat === 66.5 || l.lat === 23.5 ? -3.4 : (l.lat === -23.5 || l.lat === -66.5 ? 8.2 : -3.2);
      const edgeOffsetY = l.lat === 66.5 ? -3.2 : (l.lat === 60 ? 7.8 : (l.lat === 23.5 ? 7.8 : (l.lat === -23.5 ? -3.2 : (l.lat === -60 ? -3.2 : (l.lat === -66.5 ? 7.8 : -3.2)))));
      const nameLabel = l.name
        ? `<text class="lat-name-label kind-${l.kind}" x="${l.nameX}" y="${(y + labelOffsetY).toFixed(1)}" text-anchor="middle">${l.name} (${l.deg})</text>`
        : '';
      return `
        <g class="lat-parallel kind-${l.kind}">
          <line class="lat-line-halo kind-${l.kind}" x1="0" y1="${yStr}" x2="1000" y2="${yStr}" />
          <line class="lat-line kind-${l.kind}" x1="0" y1="${yStr}" x2="1000" y2="${yStr}" />
          <text class="lat-edge-label ${isSpecial ? 'is-special' : ''} kind-${l.kind}" x="7" y="${(y + edgeOffsetY).toFixed(1)}">${l.deg}</text>
          <text class="lat-edge-label ${isSpecial ? 'is-special' : ''} kind-${l.kind}" x="993" y="${(y + edgeOffsetY).toFixed(1)}" text-anchor="end">${l.deg}</text>
          ${nameLabel}
        </g>
      `;
    }).join('');

    // Collect real Natural Earth land paths
    const allLandPaths = [];
    const clickableContinentIds = ['noord-amerika', 'zuid-amerika', 'europa', 'afrika', 'azie', 'oceanie'];
    const continentGroupsMarkup = clickableContinentIds.map((cid) => {
      const meta = continents.find((c) => c.id === cid);
      const label = meta ? meta.name : cid;
      const paths = worldPaths[cid] || [];
      paths.forEach((d) => allLandPaths.push(d));
      return `
        <g class="map-continent-group" data-continent="${cid}" tabindex="0" role="button" aria-label="Zoom naar ${label}">
          ${paths.map((d) => `<path class="map-continent" data-continent="${cid}" d="${d}" />`).join('')}
        </g>
      `;
    }).join('');

    const antarcticaPaths = worldPaths['antarctica'] || [];
    antarcticaPaths.forEach((d) => allLandPaths.push(d));

    const continentDimOverlays = clickableContinentIds.map((cid) => {
      const paths = worldPaths[cid] || [];
      return `<g class="continent-focus-dim" data-dim-continent="${cid}">${paths.map((d) => `<path d="${d}" />`).join('')}</g>`;
    }).join('');

    // Iconic mountain peaks ▲ (OSM elevations)
    const peaksMarkup = OSM_PEAKS.map((p) => {
      const [px, py] = proj(p.lon, p.lat);
      let dx = '0.72em';
      let dy = '0.32em';
      let anchor = 'start';
      if (p.pos === 'top-right') { dx = '0.68em'; dy = '-0.35em'; }
      else if (p.pos === 'bottom-right') { dx = '0.68em'; dy = '0.95em'; }
      else if (p.pos === 'left') { dx = '-0.72em'; dy = '0.32em'; anchor = 'end'; }
      return `
        <g class="bosatlas-peak" transform="translate(${px.toFixed(1)}, ${py.toFixed(1)})">
          <polygon class="bosatlas-peak-tri" points="0,-2.4 -2.0,1.4 2.0,1.4" fill="#3A2012" stroke="#FAF9F5" stroke-width="0.45" />
          <text class="bosatlas-peak-label" x="0" y="0" dx="${dx}" dy="${dy}" text-anchor="${anchor}">${p.name}</text>
        </g>
      `;
    }).join('');

    // Real PB2002 tectonic plate boundaries + 15 Dutch plate labels
    const platePathsMarkup = worldPlates.map((d) => `<path d="${d}" />`).join('');
    const plateLabelsMarkup = TECTONIC_PLATE_LABELS.map((p) => {
      const [px, py] = proj(p.lon, p.lat);
      const lineStep = p.size === 'sm' ? 6.8 : (p.size === 'md' ? 8.2 : 9.4);
      const startY = py - ((p.lines.length - 1) * lineStep) / 2;
      let leader = '';
      if (p.leaderTo) {
        const [tx, ty] = proj(p.leaderTo[0], p.leaderTo[1]);
        leader = `<line x1="${(px + 12).toFixed(1)}" y1="${py.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="#3E322C" stroke-width="0.7" />`;
      }
      const tspans = p.lines.map((txt, idx) =>
        `<tspan x="${px.toFixed(1)}" y="${(startY + idx * lineStep).toFixed(1)}">${txt}</tspan>`
      ).join('');
      return `${leader}<text class="bosatlas-plate-label size-${p.size}" text-anchor="middle">${tspans}</text>`;
    }).join('');

    const plateArrowsMarkup = PLATE_MOTION_ARROWS.map((a) => {
      const [ax, ay] = proj(a.lon, a.lat);
      let dPath = '';
      if (a.type === 'convergent') {
        // Twee strakke gevulde Bosatlas-pijlen naar elkaar toe (→ ←) gericht op de plaatgrens
        dPath = 'M-12.2,-0.55 L-5.8,-0.95 L-6.8,-2.75 Q-4.0,-1.4 -1.6,0 Q-4.0,1.4 -6.8,2.75 L-5.8,0.95 L-12.2,0.55 Z M12.2,-0.55 L5.8,-0.95 L6.8,-2.75 Q4.0,-1.4 1.6,0 Q4.0,1.4 6.8,2.75 L5.8,0.95 L12.2,0.55 Z';
      } else if (a.type === 'divergent') {
        // Twee strakke gevulde Bosatlas-pijlen van elkaar af (← →) weg van de plaatgrens
        dPath = 'M-1.7,-0.55 L-7.8,-0.95 L-6.8,-2.75 Q-9.6,-1.4 -12.2,0 Q-9.6,1.4 -6.8,2.75 L-7.8,0.95 L-1.7,0.55 Z M1.7,-0.55 L7.8,-0.95 L6.8,-2.75 Q9.6,-1.4 12.2,0 Q9.6,1.4 6.8,2.75 L7.8,0.95 L1.7,0.55 Z';
      } else {
        // Transform: twee gestroomlijnde gevulde schuifpijlen langs de breuklijn
        dPath = 'M-6.4,-3.1 L1.6,-3.35 L0.7,-4.85 Q3.4,-3.7 6.0,-2.65 Q3.4,-1.6 0.7,-0.45 L1.6,-1.95 L-6.4,-2.2 Z M6.4,2.2 L-1.6,1.95 L-0.7,0.45 Q-3.4,1.6 -6.0,2.65 Q-3.4,3.7 -0.7,4.85 L-1.6,3.35 L6.4,3.1 Z';
      }
      return `
        <g class="plate-arrow-pair type-${a.type}" transform="translate(${ax.toFixed(1)}, ${ay.toFixed(1)}) rotate(${a.angle})">
          <g class="plate-arrow-scale">
            <path class="plate-arrow-filled" d="${dPath}" />
          </g>
        </g>
      `;
    }).join('');

    const oceanLabelsMarkup = OCEAN_LABELS.map((o) => {
      const [ox, oy] = proj(o.lon, o.lat);
      return `<text class="bosatlas-ocean-label" x="${ox.toFixed(1)}" y="${oy.toFixed(1)}" text-anchor="middle">${o.text}</text>`;
    }).join('');

    const pinGroups = showPins ? models.map((m) => {
      const pg = PIN_GEO[m.id] || { lon: 0, lat: 0, dx: 7, dy: 3, anchor: 'start' };
      const [px, py] = proj(pg.lon, pg.lat);
      const clusterClass = pg.hideWorldLabel ? 'is-cluster-label' : '';
      return `
        <g class="map-pin-group" data-model-id="${m.id}" tabindex="0" role="button" aria-label="Open 3D-model ${m.title}">
          <title>${m.title} (${m.region})</title>
          <circle class="map-pin-hit" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="7.5" fill="transparent" />
          <circle class="map-pin-dot" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.9" />
          <text class="map-pin-label ${clusterClass}" x="${(px + pg.dx).toFixed(1)}" y="${(py + pg.dy).toFixed(1)}" text-anchor="${pg.anchor}">${m.title}</text>
        </g>
      `;
    }).join('') : '';

    const allLandCombinedMarkup = allLandPaths.map((d) => `<path d="${d}" />`).join('');

    // ========================================================================
    // Extra kaartlagen (alleen opgebouwd wanneer world-atlas-layers.js geladen is)
    // ========================================================================
    let densityPathsMarkup = '';
    let countryLabelsMarkup = '';
    let capitalsMarkup = '';
    let majorRiversMarkup = '';
    let mountainRangesMarkup = '';
    let oceanCurrentsMarkup = '';
    const countryHitList = [];

    if (atlasLayers && countriesIso.length > 0) {
      const overrides = atlasLayers.COUNTRY_OVERRIDES || {};
      const densityByIso = atlasLayers.DENSITY_BY_ISO3 || {};

      const densityParts = [];
      const labelParts = [];

      countriesIso.forEach((c) => {
        const stats = computeMainlandStats(c.d);
        const ov = overrides[c.iso3] || null;
        const val = Object.prototype.hasOwnProperty.call(densityByIso, c.iso3) ? densityByIso[c.iso3] : null;
        const dClass = atlasLayers.getDensityClass(val);
        const fillColor = dClass ? dClass.color : '#DFD9C9';
        const classId = dClass ? dClass.id : 'none';
        const displayName = (ov && ov.label) ? ov.label : c.name;

        densityParts.push(
          `<path class="density-country" data-iso3="${c.iso3}" data-density-class="${classId}" d="${c.d}" fill="${fillColor}" />`
        );

        let lx = stats.cx;
        let ly = stats.cy;
        if (ov && typeof ov.lon === 'number' && typeof ov.lat === 'number') {
          const pt = proj(ov.lon, ov.lat);
          lx = pt[0];
          ly = pt[1];
        }
        const tier = ov && ov.tier ? ov.tier : (stats.area > 340 ? 2 : 3);
        labelParts.push(
          `<text class="country-name-label tier-${tier}" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle">${displayName}</text>`
        );

        countryHitList.push({
          iso3: c.iso3,
          name: displayName,
          fullName: c.name,
          density: val,
          densityClass: dClass,
          minX: stats.minX,
          maxX: stats.maxX,
          minY: stats.minY,
          maxY: stats.maxY,
          d: c.d,
          path2d: null
        });
      });

      densityPathsMarkup = densityParts.join('');
      countryLabelsMarkup = labelParts.join('');
    }

    if (atlasLayers && Array.isArray(atlasLayers.CAPITALS)) {
      capitalsMarkup = atlasLayers.CAPITALS.map((cap) => {
        const [cx, cy] = proj(cap.lon, cap.lat);
        let dx = '0.65em';
        let dy = '0.32em';
        let anchor = 'start';
        if (cap.pos === 'left') {
          dx = '-0.65em';
          dy = '0.32em';
          anchor = 'end';
        } else if (cap.pos === 'top') {
          dx = '0';
          dy = '-0.78em';
          anchor = 'middle';
        } else if (cap.pos === 'bottom') {
          dx = '0';
          dy = '1.35em';
          anchor = 'middle';
        }
        return `
          <g class="capital-item tier-${cap.tier}" data-capital="${cap.name}" data-country="${cap.country}">
            <circle class="capital-halo" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="2.6" />
            <circle class="capital-dot" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="1.75" />
            <circle class="capital-core" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="0.65" />
            <text class="capital-label" x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" dx="${dx}" dy="${dy}" text-anchor="${anchor}">${cap.name}</text>
          </g>
        `;
      }).join('');
    }

    if (atlasLayers && Array.isArray(atlasLayers.MAJOR_RIVERS)) {
      majorRiversMarkup = atlasLayers.MAJOR_RIVERS.map((rv) => {
        const [rx, ry] = proj(rv.lon, rv.lat);
        const transform = rv.rot ? ` transform="rotate(${rv.rot} ${rx.toFixed(1)} ${ry.toFixed(1)})"` : '';
        return `<text class="river-name-label tier-${rv.tier}" x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" text-anchor="middle"${transform}>${rv.name}</text>`;
      }).join('');
    }

    if (atlasLayers && Array.isArray(atlasLayers.MOUNTAIN_RANGES)) {
      mountainRangesMarkup = atlasLayers.MOUNTAIN_RANGES.map((mr) => {
        const [mx, my] = proj(mr.lon, mr.lat);
        const transform = mr.rot ? ` transform="rotate(${mr.rot} ${mx.toFixed(1)} ${my.toFixed(1)})"` : '';
        return `<text class="mountain-range-label tier-${mr.tier}" x="${mx.toFixed(1)}" y="${my.toFixed(1)}" text-anchor="middle"${transform}>${mr.name}</text>`;
      }).join('');
    }

    if (atlasLayers && Array.isArray(atlasLayers.OCEAN_CURRENTS)) {
      const gyres = Array.isArray(atlasLayers.OCEAN_GYRES) ? atlasLayers.OCEAN_GYRES : [];
      const gyresMarkup = gyres.map((g) => {
        const [gx, gy] = proj(g.lon, g.lat);
        const isCw = g.dir === 'cw';
        // 4 elegante gebogen gyre-boogpijlen die de kringstroom (↻ NH / ↺ ZH) vormen
        const orbitalArcs = buildGyreOrbitalArrows(g.rx, g.ry, isCw).map((arc) => `
          <path class="gyre-arc-ribbon" d="${arc.ribbonD}" />
          ${arc.flowD ? `<path class="gyre-arc-flow" d="${arc.flowD}" />` : ''}
        `).join('');

        const titleLines = g.lines.map((line, idx) =>
          `<tspan x="0" dy="${idx === 0 ? '0' : '1.15em'}">${line}</tspan>`
        ).join('');
        const titleStartY = g.lines.length > 1 ? -4.2 : -0.5;

        return `
          <g class="gyre-group dir-${g.dir}" data-gyre-id="${g.id}" transform="translate(${gx.toFixed(1)}, ${gy.toFixed(1)})">
            <ellipse class="gyre-halo-fill" cx="0" cy="0" rx="${g.rx}" ry="${g.ry}" fill="url(#gyre-core-grad)" />
            <ellipse class="gyre-inner-ring" cx="0" cy="0" rx="${(g.rx * 0.56).toFixed(1)}" ry="${(g.ry * 0.56).toFixed(1)}" />
            <g class="gyre-orbital-arrows">${orbitalArcs}</g>
            <g class="gyre-label-wrap">
              <text class="gyre-title" x="0" y="${titleStartY}" text-anchor="middle">${titleLines}</text>
              <text class="gyre-dir-label" x="0" y="9.8" text-anchor="middle">${g.dirLabel}</text>
            </g>
          </g>
        `;
      }).join('');

      const streamsMarkup = atlasLayers.OCEAN_CURRENTS.map((c) => {
        const built = buildSmoothCurrentPath(c.pts);
        if (!built.ribbonD) return '';

        const midChevronSvg = built.midChevron
          ? `<g transform="translate(${built.midChevron.x.toFixed(1)}, ${built.midChevron.y.toFixed(1)}) rotate(${built.midChevron.angle.toFixed(1)})">
               <path class="current-mid-chevron" d="M-1.5,-1.15 L1.35,0 L-1.5,1.15" />
             </g>`
          : '';

        let labelSvg = '';
        if (c.label) {
          const [lx, ly] = proj(c.label.lon, c.label.lat);
          const rotAttr = c.label.rot ? ` transform="rotate(${c.label.rot} ${lx.toFixed(1)} ${ly.toFixed(1)})"` : '';
          labelSvg = `<text class="current-label temp-${c.temp} tier-${c.label.tier}" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle"${rotAttr}>${c.name}</text>`;
        }

        const gyreClass = c.gyre ? ' is-gyre-member' : ' is-non-gyre';
        return `
          <g class="ocean-current-item temp-${c.temp}${gyreClass}" data-current-id="${c.id}" data-current-temp="${c.temp}" data-current-gyre="${c.gyre || ''}">
            <path class="current-ribbon" d="${built.ribbonD}" />
            ${built.flowD ? `<path class="current-flow" d="${built.flowD}" />` : ''}
            ${midChevronSvg}
            ${labelSvg}
          </g>
        `;
      }).join('');

      oceanCurrentsMarkup = `
        <g class="ocean-gyres-group">${gyresMarkup}</g>
        <g class="ocean-currents-group">${streamsMarkup}</g>
      `;
    }

    container.innerHTML = `
      <svg class="world-svg" id="world-svg" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Bosatlas-wereldkaart met echt OSM/DEM-hoogteprofiel, plaatgrenzen en klimaatzones">
        <defs>
          <clipPath id="land-clip">
            ${allLandCombinedMarkup}
          </clipPath>
          <radialGradient id="gyre-core-grad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#D9A036" stop-opacity="0.28" />
            <stop offset="68%" stop-color="#C68B2C" stop-opacity="0.14" />
            <stop offset="100%" stop-color="#C68B2C" stop-opacity="0.02" />
          </radialGradient>
        </defs>

        <!-- Echte bathymetrische Bosatlas-oceaan uit OSM / Terrarium DEM (troggen, Mid-Atlantische Rug, continentaal plat) -->
        <rect x="0" y="0" width="1000" height="500" fill="#B0D7EC" />
        <image href="assets/maps/world-ocean-osm.png" x="0" y="0" width="1000" height="500" preserveAspectRatio="none" />

        <!-- Cartografisch graadnet & keerkringen -->
        <g pointer-events="none">${graticuleLines.join('')}</g>

        <!-- Bosatlas zeenamen -->
        <g>${oceanLabelsMarkup}</g>

        <!-- Antarctica basislaag -->
        <g fill="#E6ECF0" stroke="#7A9CB2" stroke-width="0.55">
          ${antarcticaPaths.map((d) => `<path d="${d}" />`).join('')}
        </g>

        <!-- Echte Natural Earth klikbare continenten (perkament basislaag) -->
        <g id="map-continents-layer">
          ${continentGroupsMarkup}
        </g>

        <!-- Kaartlaag 1: Echt OSM / Terrarium DEM schaduwreliëf & hoogtelijnen (strak geclipt op echte kustlijnen) -->
        <g class="map-layer-group" data-layer-group="relief" pointer-events="none">
          <g clip-path="url(#land-clip)">
            <image class="relief-raster-full" href="assets/maps/world-relief-osm.png" x="0" y="0" width="1000" height="500" preserveAspectRatio="none" />
            <image class="relief-raster-isolated" id="relief-isolated-img" href="" x="0" y="0" width="1000" height="500" preserveAspectRatio="none" />
          </g>
          ${!atlasLayers ? `<!-- Bergtoppen ▲ (op hoofdpagina zonder aparte bergtoppen-laag) --><g class="relief-detail-accents">${peaksMarkup}</g>` : ''}
        </g>

        <!-- Kaartlaag 2: Echte GloH2O – Beck et al. (2023) Köppen-Geiger klimaatzones (niet-overlappend, strak geclipt op kustlijnen) -->
        <g class="map-layer-group is-layer-hidden" data-layer-group="climate" pointer-events="none">
          <g clip-path="url(#land-clip)">
            <rect class="climate-base-fill" x="0" y="0" width="1000" height="500" fill="#E4DFCF" />
            <image class="climate-raster-full" href="assets/maps/world-climate-beck2023.png" x="0" y="0" width="1000" height="500" preserveAspectRatio="none" />
            <image class="climate-raster-isolated" id="climate-isolated-img" href="" x="0" y="0" width="1000" height="500" preserveAspectRatio="none" />
          </g>
        </g>

        <!-- Kaartlaag 3: Bevolkingsdichtheid choropleet (inwoners per km² per land) -->
        ${densityPathsMarkup ? `
        <g class="map-layer-group is-layer-hidden" data-layer-group="density" id="density-layer-group" pointer-events="none">
          ${densityPathsMarkup}
        </g>` : ''}

        <!-- Bosatlas hydrografie: echte Natural Earth rivieren & meren + subtiele landsgrenzen & scherpe kustlijnen -->
        <g pointer-events="none">
          <g class="base-country-borders" fill="none" stroke="#3F5247" stroke-width="0.34" opacity="0.42">
            ${allLandCombinedMarkup}
          </g>
          <g fill="none" stroke="#3A83AE" stroke-width="0.65" stroke-linecap="round" stroke-linejoin="round" opacity="0.82">
            ${worldHydro.rivers.map((d) => `<path d="${d}" />`).join('')}
          </g>
          <g fill="#8BC7E6" stroke="#3A83AE" stroke-width="0.45">
            ${worldHydro.lakes.map((d) => `<path d="${d}" />`).join('')}
          </g>
          <g fill="none" stroke="#2D6282" stroke-width="0.55" opacity="0.72">
            ${allLandCombinedMarkup}
          </g>
        </g>

        <!-- Continent-focus overlay bij inzoomen -->
        <g pointer-events="none">${continentDimOverlays}</g>

        <!-- Kaartlaag: Zeestromen op aarde & 5 subtropische gyres -->
        ${oceanCurrentsMarkup ? `
        <g class="map-layer-group is-layer-hidden" data-layer-group="currents" id="currents-layer-group" pointer-events="none">
          ${oceanCurrentsMarkup}
        </g>` : ''}

        <!-- Kaartlaag: Belangrijke rivieren (benadrukte hydrografie + Nederlandse riviernamen) -->
        ${majorRiversMarkup ? `
        <g class="map-layer-group is-layer-hidden" data-layer-group="rivers" pointer-events="none">
          <g fill="none" stroke="rgba(250, 249, 245, 0.72)" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
            ${worldHydro.rivers.map((d) => `<path d="${d}" />`).join('')}
          </g>
          <g fill="none" stroke="#1564A3" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">
            ${worldHydro.rivers.map((d) => `<path d="${d}" />`).join('')}
          </g>
          <g fill="#6DB8E3" stroke="#1564A3" stroke-width="0.65">
            ${worldHydro.lakes.map((d) => `<path d="${d}" />`).join('')}
          </g>
          <g>${majorRiversMarkup}</g>
        </g>` : ''}

        <!-- Kaartlaag: Gebergten & toppen -->
        ${mountainRangesMarkup ? `
        <g class="map-layer-group is-layer-hidden" data-layer-group="mountains" pointer-events="none">
          <g>${mountainRangesMarkup}</g>
          <g>${peaksMarkup}</g>
        </g>` : ''}

        <!-- Kaartlaag: Tektonische plaatgrenzen (PB2002 15 hoofdplaten + bewegingspijlen + Nederlandse plaatnamen) -->
        <g class="map-layer-group is-layer-hidden" data-layer-group="plates" pointer-events="none">
          <g fill="none" stroke="rgba(250, 249, 245, 0.65)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
            ${platePathsMarkup}
          </g>
          <g fill="none" stroke="#4A3C35" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
            ${platePathsMarkup}
          </g>
          <g class="plate-arrows-group">${plateArrowsMarkup}</g>
          <g>${plateLabelsMarkup}</g>
        </g>

        <!-- Kaartlaag: Benadrukte breedtegraden (Evenaar, Keerkringen, Poolcirkels & 30°/60°) -->
        <g class="map-layer-group is-layer-hidden" data-layer-group="latitudes" pointer-events="none">
          ${latitudesEmphasisMarkup}
        </g>

        <!-- Kaartlaag: Landennamen (zoom-afhankelijke Nederlandse landennamen) -->
        ${countryLabelsMarkup ? `
        <g class="map-layer-group is-layer-hidden" data-layer-group="countries" pointer-events="none">
          <g fill="none" stroke="#253844" stroke-width="0.52" opacity="0.62">
            ${allLandCombinedMarkup}
          </g>
          <g>${countryLabelsMarkup}</g>
        </g>` : ''}

        <!-- Kaartlaag: Hoofdsteden van landen -->
        ${capitalsMarkup ? `
        <g class="map-layer-group is-layer-hidden" data-layer-group="capitals" pointer-events="none">
          ${capitalsMarkup}
        </g>` : ''}

        <!-- Hoogteprofiel doorsnedelijn A -> B op de wereldkaart -->
        <g id="map-profile-overlay" class="is-hidden" pointer-events="none">
          <line id="profile-line-halo" x1="0" y1="0" x2="0" y2="0" stroke="#FAF9F5" stroke-width="3.6" stroke-linecap="round" opacity="0.9" />
          <line id="profile-line-main" x1="0" y1="0" x2="0" y2="0" stroke="#A12F22" stroke-width="1.8" stroke-dasharray="4 2.5" stroke-linecap="round" />
          <g id="profile-marker-a">
            <circle cx="0" cy="0" r="5" fill="#122634" stroke="#FAF9F5" stroke-width="1.4" />
            <text x="0" y="2.2" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="6.5" font-weight="600" fill="#FAF9F5">A</text>
          </g>
          <g id="profile-marker-b">
            <circle cx="0" cy="0" r="5" fill="#122634" stroke="#FAF9F5" stroke-width="1.4" />
            <text x="0" y="2.2" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="6.5" font-weight="600" fill="#FAF9F5">B</text>
          </g>
          <circle id="profile-cursor-dot" cx="0" cy="0" r="4.2" fill="#C9B28A" stroke="#122634" stroke-width="1.4" opacity="0" />
        </g>

        <!-- Graadaanduiding langs kaartrand -->
        <g pointer-events="none">${degreeLabels.join('')}</g>

        <!-- 3D-studielocaties -->
        ${showPins ? `<g id="map-pins-layer" class="map-layer-group" data-layer-group="pins">${pinGroups}</g>` : ''}
      </svg>
    `;

    const svgEl = document.getElementById('world-svg');
    const reliefIsolatedImg = document.getElementById('relief-isolated-img');
    const climateIsolatedImg = document.getElementById('climate-isolated-img');
    const profileOverlay = document.getElementById('map-profile-overlay');
    const profileLineHalo = document.getElementById('profile-line-halo');
    const profileLineMain = document.getElementById('profile-line-main');
    const profileMarkerA = document.getElementById('profile-marker-a');
    const profileMarkerB = document.getElementById('profile-marker-b');
    const profileCursorDot = document.getElementById('profile-cursor-dot');

    // ========================================================================
    // Load 720x360 DEM elevation grid into offscreen canvas for O(1) lookups
    // ========================================================================
    function loadDemGrid() {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = dem.w;
        c.height = dem.h;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, dem.w, dem.h);
        dem.pixels = ctx.getImageData(0, 0, dem.w, dem.h).data;
        dem.ready = true;
        if (profileState.active) renderElevationProfile();
      };
      img.src = 'assets/maps/world-dem-grid.png';
    }
    loadDemGrid();

    function getDemSample(lon, lat) {
      if (!dem.ready || !dem.pixels) return null;
      const gx = Math.max(0, Math.min(dem.w - 1, Math.floor(((lon + 180) / 360) * dem.w)));
      const gy = Math.max(0, Math.min(dem.h - 1, Math.floor(((90 - lat) / 180) * dem.h)));
      const off = (gy * dem.w + gx) * 4;
      const hi = dem.pixels[off];
      const lo = dem.pixels[off + 1];
      const bandIdx = dem.pixels[off + 2];
      const elev = (hi * 256 + lo) - 12000;
      return { elev, bandIdx };
    }

    function getIsolatedBandUrl(bandObj) {
      if (!dem.ready || !dem.pixels) return '';
      if (dem.bandUrlCache[bandObj.id]) return dem.bandUrlCache[bandObj.id];

      const c = document.createElement('canvas');
      c.width = dem.w;
      c.height = dem.h;
      const ctx = c.getContext('2d');
      const out = ctx.createImageData(dem.w, dem.h);
      const dst = out.data;
      const src = dem.pixels;
      const targetIdx = bandObj.bandIdx;
      const [r, g, b] = bandObj.rgb;

      for (let i = 0; i < src.length; i += 4) {
        if (src[i + 2] === targetIdx) {
          dst[i] = r;
          dst[i + 1] = g;
          dst[i + 2] = b;
          dst[i + 3] = 255;
        }
      }
      ctx.putImageData(out, 0, 0);
      const url = c.toDataURL('image/png');
      dem.bandUrlCache[bandObj.id] = url;
      return url;
    }

    function loadClimateGrid() {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = climateGrid.w;
        c.height = climateGrid.h;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, climateGrid.w, climateGrid.h);
        climateGrid.pixels = ctx.getImageData(0, 0, climateGrid.w, climateGrid.h).data;
        climateGrid.ready = true;
      };
      img.src = 'assets/maps/world-climate-grid.png';
    }
    loadClimateGrid();

    function getClimateSample(lon, lat) {
      if (!climateGrid.ready || !climateGrid.pixels) return null;
      const gx = Math.max(0, Math.min(climateGrid.w - 1, Math.floor(((lon + 180) / 360) * climateGrid.w)));
      const gy = Math.max(0, Math.min(climateGrid.h - 1, Math.floor(((90 - lat) / 180) * climateGrid.h)));
      const off = (gy * climateGrid.w + gx) * 4;
      const zoneIdx = climateGrid.pixels[off];
      const kgClass = climateGrid.pixels[off + 1];
      const isRealLand = climateGrid.pixels[off + 2] > 128;
      return { zoneIdx, kgClass, isRealLand };
    }

    function getIsolatedClimateUrl(zoneObj) {
      if (!climateGrid.ready || !climateGrid.pixels) return '';
      if (climateGrid.zoneUrlCache[zoneObj.id]) return climateGrid.zoneUrlCache[zoneObj.id];

      const c = document.createElement('canvas');
      c.width = climateGrid.w;
      c.height = climateGrid.h;
      const ctx = c.getContext('2d');
      const out = ctx.createImageData(climateGrid.w, climateGrid.h);
      const dst = out.data;
      const src = climateGrid.pixels;
      const targetIdx = zoneObj.zoneIdx;
      const [r, g, b] = zoneObj.rgb;

      for (let i = 0; i < src.length; i += 4) {
        if (src[i] === targetIdx) {
          dst[i] = r;
          dst[i + 1] = g;
          dst[i + 2] = b;
          dst[i + 3] = 255;
        }
      }
      ctx.putImageData(out, 0, 0);
      const url = c.toDataURL('image/png');
      climateGrid.zoneUrlCache[zoneObj.id] = url;
      return url;
    }

    // Fast offscreen Path2D hit-testing for countries (live hover readout without blocking continent clicks/drag)
    let hitCtx = null;
    function findCountryAtMapXY(mx, my) {
      if (countryHitList.length === 0 || typeof Path2D === 'undefined') return null;
      if (!hitCtx) {
        const c = document.createElement('canvas');
        c.width = 1;
        c.height = 1;
        hitCtx = c.getContext('2d');
      }
      for (let i = 0; i < countryHitList.length; i++) {
        const item = countryHitList[i];
        if (mx < item.minX || mx > item.maxX || my < item.minY || my > item.maxY) continue;
        if (!item.path2d) item.path2d = new Path2D(item.d);
        if (hitCtx.isPointInPath(item.path2d, mx, my)) return item;
      }
      return null;
    }

    // Live elevation / climate / density hover readout in the map footer bar
    const reliefFooterText = 'Hoogtedata: OpenStreetMap / Terrarium DEM · Beweeg over de kaart voor hoogte in meters';
    const climateFooterText = 'Klimaatdata: GloH2O – Beck et al. (2023) (Köppen-Geiger 1991–2020) · Beweeg over land voor klimaatzone';
    const densityFooterText = 'Bevolkingsdichtheid: UN / World Bank · Beweeg over een land voor inwoners per km²';
    const currentsFooterText = 'Zeestromen & 5 subtropische gyres (NH ↻ · ZH ↺) · Beweeg over de kaart voor coördinaten';
    const baseFooterText = 'Basiskaart: Natural Earth & OSM · Beweeg over de kaart voor coördinaten en landinfo';
    function getDefaultFooterText() {
      if (activeLayers.density) return densityFooterText;
      if (isClimateLayerActive) return climateFooterText;
      if (activeLayers.relief) return reliefFooterText;
      if (activeLayers.currents) return currentsFooterText;
      return baseFooterText;
    }

    function svgClientToMapXY(clientX, clientY) {
      const rect = svgEl.getBoundingClientRect();
      const vb = currentViewBox;
      const scaleX = vb[2] / rect.width;
      const scaleY = vb[3] / rect.height;
      // preserveAspectRatio="xMidYMid meet"
      const scale = Math.max(scaleX, scaleY);
      const renderW = vb[2] / scale;
      const renderH = vb[3] / scale;
      const offX = (rect.width - renderW) / 2;
      const offY = (rect.height - renderH) / 2;
      const mx = vb[0] + (clientX - rect.left - offX) * scale;
      const my = vb[1] + (clientY - rect.top - offY) * scale;
      return [Math.max(0, Math.min(1000, mx)), Math.max(0, Math.min(500, my))];
    }

    svgEl.addEventListener('pointermove', (e) => {
      if (!projectionNoteEl) return;
      const [mx, my] = svgClientToMapXY(e.clientX, e.clientY);
      const [lon, lat] = unproj(mx, my);
      const coordTxt = formatCoordNl(lon, lat);

      if (activeLayers.density && countryHitList.length > 0) {
        const hit = findCountryAtMapXY(mx, my);
        if (hit && hit.density != null) {
          const dFmt = hit.density < 10
            ? hit.density.toFixed(1).replace('.', ',')
            : Math.round(hit.density).toLocaleString('nl-NL');
          const cls = hit.densityClass ? ` (${hit.densityClass.name})` : '';
          projectionNoteEl.textContent = `${coordTxt} · ${hit.name} · Bevolkingsdichtheid: ${dFmt} inw./km²${cls}`;
          return;
        }
        projectionNoteEl.textContent = `${coordTxt} · Oceaan · Bevolkingsdichtheid (UN / World Bank)`;
        return;
      }

      const hoveredCountry = (activeLayers.countries || activeLayers.capitals) && countryHitList.length > 0
        ? findCountryAtMapXY(mx, my)
        : null;
      const countryPrefix = hoveredCountry ? ` · ${hoveredCountry.name}` : '';

      if (isClimateLayerActive && climateGrid.ready) {
        const cs = getClimateSample(lon, lat);
        if (cs && cs.isRealLand && cs.zoneIdx > 0) {
          const z = CLIMATE_ZONES.find((item) => item.zoneIdx === cs.zoneIdx);
          const kgCode = BECK_KG_CODES[cs.kgClass] || '';
          if (z) {
            const codeSuffix = kgCode ? ` (${kgCode})` : '';
            projectionNoteEl.textContent = `${coordTxt}${countryPrefix} · Klimaat: ${z.name}${codeSuffix} · GloH2O – Beck et al. (2023)`;
            return;
          }
        }
        if (dem.ready) {
          const s = getDemSample(lon, lat);
          if (s && s.elev < 0) {
            projectionNoteEl.textContent = `${coordTxt} · Oceaan (zeediepte: ${Math.round(s.elev).toLocaleString('nl-NL')} m) · GloH2O / DEM`;
            return;
          }
        }
        projectionNoteEl.textContent = `${coordTxt} · Oceaan · GloH2O – Beck et al. (2023)`;
        return;
      }

      if (!dem.ready) {
        if (hoveredCountry) projectionNoteEl.textContent = `${coordTxt} · ${hoveredCountry.name}`;
        return;
      }
      const sample = getDemSample(lon, lat);
      if (!sample) return;
      if (sample.elev >= 0) {
        const band = RELIEF_BANDS[sample.bandIdx] || RELIEF_BANDS[0];
        projectionNoteEl.textContent = `${coordTxt}${countryPrefix} · Hoogte: +${Math.round(sample.elev).toLocaleString('nl-NL')} m (${band.name}) · OSM / DEM`;
      } else {
        projectionNoteEl.textContent = `${coordTxt} · Zeediepte: ${Math.round(sample.elev).toLocaleString('nl-NL')} m · OSM / DEM`;
      }
    });

    svgEl.addEventListener('pointerleave', () => {
      if (projectionNoteEl) projectionNoteEl.textContent = getDefaultFooterText();
    });

    // ========================================================================
    // Interactive Elevation Cross-Section Profile (Hoogteprofiel A -> B)
    // ========================================================================
    function updateProfileMapLine() {
      if (!profileOverlay) return;
      profileOverlay.classList.toggle('is-hidden', !profileState.active);
      if (!profileState.active) return;
      const [ax, ay] = proj(profileState.pointA[0], profileState.pointA[1]);
      const [bx, by] = proj(profileState.pointB[0], profileState.pointB[1]);

      [profileLineHalo, profileLineMain].forEach((ln) => {
        ln.setAttribute('x1', ax.toFixed(1));
        ln.setAttribute('y1', ay.toFixed(1));
        ln.setAttribute('x2', bx.toFixed(1));
        ln.setAttribute('y2', by.toFixed(1));
      });
      profileMarkerA.setAttribute('transform', `translate(${ax.toFixed(1)}, ${ay.toFixed(1)})`);
      profileMarkerB.setAttribute('transform', `translate(${bx.toFixed(1)}, ${by.toFixed(1)})`);
    }

    function renderElevationProfile() {
      if (!profileChartWrap) return;
      updateProfileMapLine();
      if (!dem.ready) {
        profileChartWrap.innerHTML = '<div class="mono-note" style="padding:18px;text-align:center;">Hoogtedata laden…</div>';
        return;
      }

      const [lonA, latA] = profileState.pointA;
      const [lonB, latB] = profileState.pointB;
      const totalKm = Math.max(10, Math.round(haversineKm(lonA, latA, lonB, latB)));
      const samplesCount = 120;
      const samples = [];
      for (let i = 0; i <= samplesCount; i++) {
        const t = i / samplesCount;
        const lon = lonA + (lonB - lonA) * t;
        const lat = latA + (latB - latA) * t;
        const s = getDemSample(lon, lat) || { elev: 0, bandIdx: 0 };
        samples.push({ t, km: t * totalKm, lon, lat, elev: s.elev, bandIdx: s.bandIdx });
      }

      const minElevRaw = Math.min(...samples.map((s) => s.elev));
      const maxElevRaw = Math.max(...samples.map((s) => s.elev));
      const minY = Math.min(-200, Math.floor(minElevRaw / 1000) * 1000 - 400);
      const maxY = Math.max(800, Math.ceil(maxElevRaw / 1000) * 1000 + 400);

      const W = 760;
      const H = 165;
      const pad = { top: 14, right: 18, bottom: 24, left: 54 };
      const plotW = W - pad.left - pad.right;
      const plotH = H - pad.top - pad.bottom;

      const xScale = (t) => pad.left + t * plotW;
      const yScale = (e) => pad.top + plotH - ((e - minY) / (maxY - minY)) * plotH;
      const seaY = yScale(0);

      // Build terrain silhouette path & sea-water fill below 0 m
      const topPts = samples.map((s) => `${xScale(s.t).toFixed(1)},${yScale(s.elev).toFixed(1)}`).join(' L');
      const terrainArea = `M${xScale(0).toFixed(1)},${(pad.top + plotH).toFixed(1)} L${topPts} L${xScale(1).toFixed(1)},${(pad.top + plotH).toFixed(1)} Z`;

      // Horizontal elevation gridlines
      const yGrid = [];
      const steps = 4;
      for (let i = 0; i <= steps; i++) {
        const val = minY + ((maxY - minY) * i) / steps;
        const yy = yScale(val);
        yGrid.push(`
          <line x1="${pad.left}" y1="${yy.toFixed(1)}" x2="${W - pad.right}" y2="${yy.toFixed(1)}" stroke="rgba(18,38,52,0.1)" />
          <text x="${pad.left - 6}" y="${(yy + 3).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="9" fill="#5F666C">${Math.round(val).toLocaleString('nl-NL')} m</text>
        `);
      }

      // Distance x-axis ticks
      const xGrid = [];
      for (let i = 0; i <= 4; i++) {
        const t = i / 4;
        const xx = xScale(t);
        const kmVal = Math.round(totalKm * t);
        const lbl = i === 0 ? 'A (0 km)' : (i === 4 ? `B (${kmVal.toLocaleString('nl-NL')} km)` : `${kmVal.toLocaleString('nl-NL')} km`);
        xGrid.push(`
          <text x="${xx.toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : (i === 4 ? 'end' : 'middle')}" font-family="IBM Plex Mono, monospace" font-size="9" fill="#5F666C">${lbl}</text>
        `);
      }

      // Elevation-anchored gradient stops so colors match true Bosatlas meters & seafloor below 0 m
      const elevToPct = (e) => Math.max(0, Math.min(100, ((maxY - e) / (maxY - minY)) * 100)).toFixed(2);
      const gradientStops = [
        { elev: 5000, color: '#703920' },
        { elev: 2400, color: '#A55C32' },
        { elev: 1100, color: '#D29250' },
        { elev: 450, color: '#DFCC83' },
        { elev: 0, color: '#76B254' },
        { elev: -1, color: '#7B9CB0' },
        { elev: -2500, color: '#537B94' },
        { elev: -6500, color: '#35566E' }
      ].map((st) => `<stop offset="${elevToPct(st.elev)}%" stop-color="${st.color}" />`).join('');

      profileChartWrap.innerHTML = `
        <svg class="profile-svg" id="elevation-profile-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Hoogteprofiel ${profileState.label}">
          <defs>
            <linearGradient id="bosatlas-profile-fill" gradientUnits="userSpaceOnUse" x1="0" y1="${pad.top}" x2="0" y2="${pad.top + plotH}">
              ${gradientStops}
            </linearGradient>
          </defs>
          <!-- Zeewater onder 0 m NAP -->
          <rect x="${pad.left}" y="${seaY.toFixed(1)}" width="${plotW}" height="${Math.max(0, pad.top + plotH - seaY).toFixed(1)}" fill="#CBE6F5" opacity="0.82" />
          ${yGrid.join('')}
          ${xGrid.join('')}
          <!-- Terrein- & zeebodemprofiel (gekleurd op werkelijke hoogtemeters) -->
          <path d="${terrainArea}" fill="url(#bosatlas-profile-fill)" opacity="0.94" />
          <path d="M${topPts}" fill="none" stroke="#2D231D" stroke-width="1.65" stroke-linejoin="round" />
          <!-- Zeeniveau (0 m) referentielijn -->
          <line x1="${pad.left}" y1="${seaY.toFixed(1)}" x2="${W - pad.right}" y2="${seaY.toFixed(1)}" stroke="#2B678C" stroke-width="1.15" stroke-dasharray="4 3" />
          <!-- Hover crosshair -->
          <line id="prof-crosshair" x1="0" y1="${pad.top}" x2="0" y2="${pad.top + plotH}" stroke="#122634" stroke-width="1" stroke-dasharray="3 2" opacity="0" />
          <circle id="prof-dot" cx="0" cy="0" r="4" fill="#A12F22" stroke="#FAF9F5" stroke-width="1.4" opacity="0" />
          <rect id="prof-hit" x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}" fill="transparent" />
        </svg>
      `;

      if (profileStatsInfo) {
        profileStatsInfo.textContent = `${profileState.label} · Afstand ${totalKm.toLocaleString('nl-NL')} km · Hoogste punt ${Math.round(maxElevRaw).toLocaleString('nl-NL')} m · Laagste ${Math.round(minElevRaw).toLocaleString('nl-NL')} m`;
      }

      const profSvg = document.getElementById('elevation-profile-svg');
      const profHit = document.getElementById('prof-hit');
      const profCross = document.getElementById('prof-crosshair');
      const profDot = document.getElementById('prof-dot');

      profHit.addEventListener('pointermove', (e) => {
        const rect = profSvg.getBoundingClientRect();
        const relX = ((e.clientX - rect.left) / rect.width) * W;
        const t = Math.max(0, Math.min(1, (relX - pad.left) / plotW));
        const idx = Math.round(t * samplesCount);
        const pt = samples[idx];
        if (!pt) return;

        const cx = xScale(pt.t);
        const cy = yScale(pt.elev);
        profCross.setAttribute('x1', cx.toFixed(1));
        profCross.setAttribute('x2', cx.toFixed(1));
        profCross.setAttribute('opacity', '1');
        profDot.setAttribute('cx', cx.toFixed(1));
        profDot.setAttribute('cy', cy.toFixed(1));
        profDot.setAttribute('opacity', '1');

        // Sync moving cursor dot on the Bosatlas world map!
        const [mx, my] = proj(pt.lon, pt.lat);
        profileCursorDot.setAttribute('cx', mx.toFixed(1));
        profileCursorDot.setAttribute('cy', my.toFixed(1));
        profileCursorDot.setAttribute('opacity', '1');

        if (profileHoverInfo) {
          const elevLabel = pt.elev >= 0
            ? `+${Math.round(pt.elev).toLocaleString('nl-NL')} m`
            : `${Math.round(pt.elev).toLocaleString('nl-NL')} m (onder zeeniveau)`;
          profileHoverInfo.textContent = `${Math.round(pt.km).toLocaleString('nl-NL')} km · ${formatCoordNl(pt.lon, pt.lat)} · Hoogte: ${elevLabel}`;
        }
      });

      profHit.addEventListener('pointerleave', () => {
        profCross.setAttribute('opacity', '0');
        profDot.setAttribute('opacity', '0');
        profileCursorDot.setAttribute('opacity', '0');
        if (profileHoverInfo) {
          profileHoverInfo.textContent = 'Beweeg over het hoogteprofiel om de hoogte in meters en positie op de kaart te zien.';
        }
      });
    }

    // Bind Hoogteprofiel toggle & presets
    function setProfileActive(nextActive) {
      profileState.active = Boolean(nextActive);
      profileState.pendingFirstClick = null;
      if (profileToggleBtn) {
        profileToggleBtn.classList.toggle('is-active', profileState.active);
        profileToggleBtn.setAttribute('aria-pressed', String(profileState.active));
      }
      if (profilePanel) {
        profilePanel.classList.toggle('is-hidden', !profileState.active);
      }
      svgEl.classList.toggle('is-profile-picking', profileState.active);
      if (profileState.active) {
        renderElevationProfile();
      } else {
        updateProfileMapLine();
      }
      emitStateChange('profile', profileState.active ? 'profile' : null);
    }

    function selectProfilePreset(presetKey) {
      const p = PROFILE_PRESETS[presetKey];
      if (!p) return;
      profileState.presetKey = presetKey;
      profileState.pointA = p.a;
      profileState.pointB = p.b;
      profileState.label = p.title;
      profileState.pendingFirstClick = null;
      if (profilePresetsWrap) {
        profilePresetsWrap.querySelectorAll('[data-profile-preset]').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.profilePreset === presetKey);
        });
      }
      if (profileInstruction) {
        profileInstruction.textContent = 'Klik op 2 punten op de kaart voor een eigen doorsnede, of kies een voorbeeldtraject.';
      }
      if (profileState.active) renderElevationProfile();
      emitStateChange('profilePreset', 'profile');
    }

    if (profileToggleBtn && profilePanel) {
      profileToggleBtn.addEventListener('click', () => {
        setProfileActive(!profileState.active);
      });
    }

    if (profilePresetsWrap) {
      profilePresetsWrap.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-profile-preset]');
        if (!btn) return;
        selectProfilePreset(btn.dataset.profilePreset);
      });
    }

    // Allow clicking 2 points anywhere on the map when Hoogteprofiel is active!
    svgEl.addEventListener('click', (e) => {
      if (suppressNextClick) return;
      if (!profileState.active) return;
      if (e.target.closest('.map-pin-group')) return; // let 3D model pins work normally
      const [mx, my] = svgClientToMapXY(e.clientX, e.clientY);
      const [lon, lat] = unproj(mx, my);

      if (!profileState.pendingFirstClick) {
        profileState.pendingFirstClick = [lon, lat];
        profileState.pointA = [lon, lat];
        profileState.pointB = [lon, lat];
        updateProfileMapLine();
        if (profileInstruction) {
          profileInstruction.textContent = `Punt A geplaatst (${formatCoordNl(lon, lat)}). Klik nu op punt B op de kaart.`;
        }
      } else {
        profileState.pointA = profileState.pendingFirstClick;
        profileState.pointB = [lon, lat];
        profileState.pendingFirstClick = null;
        profileState.presetKey = 'custom';
        profileState.label = `Eigen doorsnede (${formatCoordNl(profileState.pointA[0], profileState.pointA[1])} → ${formatCoordNl(lon, lat)})`;
        if (profilePresetsWrap) {
          profilePresetsWrap.querySelectorAll('[data-profile-preset]').forEach((b) => b.classList.remove('is-active'));
        }
        if (profileInstruction) {
          profileInstruction.textContent = 'Eigen doorsnede getekend. Klik opnieuw op 2 punten voor een nieuw traject.';
        }
        renderElevationProfile();
        emitStateChange('profilePreset', 'profile');
      }
    });

    // ========================================================================
    // Interactive Climate Legend (zero layout shift + pure isolation)
    // ========================================================================
    const defaultLegendPrompt = 'Klik op een klimaatzone om alleen die zone op de Bosatlas-kaart te tonen.';

    function setClimateFocus(zoneId) {
      currentClimateFocusId = zoneId || null;
      if (!zoneId) {
        svgEl.classList.remove('has-climate-focus');
        if (climateLegendInfo) climateLegendInfo.textContent = defaultLegendPrompt;
        if (climateDetailSwatch) climateDetailSwatch.style.background = '#C9B28A';
        if (climateResetBtn) climateResetBtn.classList.add('is-hidden');
        emitStateChange('climateFocus', 'climate');
        return;
      }
      const zone = CLIMATE_ZONES.find((z) => z.id === zoneId);
      if (zone && climateIsolatedImg && climateGrid.ready) {
        const dataUrl = getIsolatedClimateUrl(zone);
        if (dataUrl) climateIsolatedImg.setAttribute('href', dataUrl);
      }
      svgEl.classList.add('has-climate-focus');
      if (climateLegendInfo && zone) {
        climateLegendInfo.textContent = `${zone.name} (${zone.code}): ${zone.info}`;
      }
      if (climateDetailSwatch && zone) {
        climateDetailSwatch.style.background = zone.color;
      }
      if (climateResetBtn) {
        climateResetBtn.classList.toggle('is-hidden', !lockedClimateId);
      }
      emitStateChange('climateFocus', 'climate');
    }

    if (climateResetBtn) {
      climateResetBtn.addEventListener('click', () => {
        lockedClimateId = null;
        if (climateLegendGrid) {
          climateLegendGrid.querySelectorAll('.climate-legend-item').forEach((b) => b.classList.remove('is-active'));
        }
        setClimateFocus(null);
      });
    }

    if (climateLegendGrid) {
      const legendOrder = [
        'poolklimaat', 'toendra', 'land', 'zeeklimaat', 'mediterraans',
        'steppe', 'woestijn', 'savanne', 'tropisch-regenwoud', 'hooggebergte'
      ];
      const orderedZones = legendOrder
        .map((id) => CLIMATE_ZONES.find((z) => z.id === id))
        .filter(Boolean);

      climateLegendGrid.innerHTML = orderedZones.map((z) => `
        <button type="button" class="climate-legend-item" data-legend-climate="${z.id}">
          <span class="climate-swatch" style="background:${z.color};"></span>
          <span class="climate-legend-text">
            <span class="climate-legend-name">${z.name}</span>
            <span class="climate-legend-code">${z.code.split(' · ')[0]}</span>
          </span>
        </button>
      `).join('');

      climateLegendGrid.querySelectorAll('[data-legend-climate]').forEach((btn) => {
        const zId = btn.dataset.legendClimate;
        btn.addEventListener('pointerenter', () => {
          if (!lockedClimateId) setClimateFocus(zId);
        });
        btn.addEventListener('pointerleave', () => {
          if (!lockedClimateId) setClimateFocus(null);
        });
        btn.addEventListener('click', () => {
          lockedClimateId = lockedClimateId === zId ? null : zId;
          climateLegendGrid.querySelectorAll('[data-legend-climate]').forEach((b) => {
            b.classList.toggle('is-active', b.dataset.legendClimate === lockedClimateId);
          });
          setClimateFocus(lockedClimateId);
        });
      });
    }

    // ========================================================================
    // Interactive Relief Legend (real pixel-accurate DEM band isolation!)
    // ========================================================================
    const defaultReliefPrompt = 'Klik op een hoogteklasse om alleen die gebergten of laagvlakten op de Bosatlas-kaart uit te lichten.';

    function setReliefFocus(zoneId) {
      currentReliefFocusId = zoneId || null;
      if (!zoneId) {
        svgEl.classList.remove('has-relief-focus');
        if (reliefLegendInfo) reliefLegendInfo.textContent = defaultReliefPrompt;
        if (reliefDetailSwatch) reliefDetailSwatch.style.background = '#D29250';
        if (reliefResetBtn) reliefResetBtn.classList.add('is-hidden');
        emitStateChange('reliefFocus', 'relief');
        return;
      }
      const bandObj = RELIEF_BANDS.find((z) => z.id === zoneId);
      if (bandObj && reliefIsolatedImg && dem.ready) {
        const dataUrl = getIsolatedBandUrl(bandObj);
        if (dataUrl) reliefIsolatedImg.setAttribute('href', dataUrl);
      }
      svgEl.classList.add('has-relief-focus');
      if (reliefLegendInfo && bandObj) {
        reliefLegendInfo.textContent = `${bandObj.name} (${bandObj.code}): ${bandObj.info}`;
      }
      if (reliefDetailSwatch && bandObj) {
        reliefDetailSwatch.style.background = bandObj.color;
      }
      if (reliefResetBtn) {
        reliefResetBtn.classList.toggle('is-hidden', !lockedReliefId);
      }
      emitStateChange('reliefFocus', 'relief');
    }

    if (reliefResetBtn) {
      reliefResetBtn.addEventListener('click', () => {
        lockedReliefId = null;
        if (reliefLegendGrid) {
          reliefLegendGrid.querySelectorAll('.climate-legend-item').forEach((b) => b.classList.remove('is-active'));
        }
        setReliefFocus(null);
      });
    }

    if (reliefLegendGrid) {
      reliefLegendGrid.innerHTML = RELIEF_BANDS.map((z) => `
        <button type="button" class="climate-legend-item" data-legend-relief="${z.id}">
          <span class="climate-swatch" style="background:${z.color};"></span>
          <span class="climate-legend-text">
            <span class="climate-legend-name">${z.name}</span>
            <span class="climate-legend-code">${z.code}</span>
          </span>
        </button>
      `).join('');

      reliefLegendGrid.querySelectorAll('[data-legend-relief]').forEach((btn) => {
        const zId = btn.dataset.legendRelief;
        btn.addEventListener('pointerenter', () => {
          if (!lockedReliefId) setReliefFocus(zId);
        });
        btn.addEventListener('pointerleave', () => {
          if (!lockedReliefId) setReliefFocus(null);
        });
        btn.addEventListener('click', () => {
          lockedReliefId = lockedReliefId === zId ? null : zId;
          reliefLegendGrid.querySelectorAll('[data-legend-relief]').forEach((b) => {
            b.classList.toggle('is-active', b.dataset.legendRelief === lockedReliefId);
          });
          setReliefFocus(lockedReliefId);
        });
      });
    }

    // ========================================================================
    // Interactive Population Density Legend (6 classes + country isolation)
    // ========================================================================
    const defaultDensityPrompt = 'Klik op een dichtheidsklasse om alleen landen in die categorie op de wereldkaart uit te lichten.';

    function setDensityFocus(classId) {
      currentDensityFocusId = classId || null;
      const densityGroup = document.getElementById('density-layer-group');
      if (!classId || !atlasLayers) {
        svgEl.classList.remove('has-density-focus');
        if (densityGroup) {
          densityGroup.querySelectorAll('.density-country').forEach((p) => p.classList.remove('is-focus-match'));
        }
        if (densityLegendInfo) densityLegendInfo.textContent = defaultDensityPrompt;
        if (densityDetailSwatch) densityDetailSwatch.style.background = '#C2673E';
        if (densityResetBtn) densityResetBtn.classList.add('is-hidden');
        emitStateChange('densityFocus', 'density');
        return;
      }
      const clsObj = atlasLayers.DENSITY_CLASSES.find((c) => c.id === classId);
      svgEl.classList.add('has-density-focus');
      if (densityGroup) {
        densityGroup.querySelectorAll('.density-country').forEach((p) => {
          p.classList.toggle('is-focus-match', p.dataset.densityClass === classId);
        });
      }
      if (densityLegendInfo && clsObj) {
        densityLegendInfo.textContent = `${clsObj.name} (${clsObj.code}): ${clsObj.info}`;
      }
      if (densityDetailSwatch && clsObj) {
        densityDetailSwatch.style.background = clsObj.color;
      }
      if (densityResetBtn) {
        densityResetBtn.classList.toggle('is-hidden', !lockedDensityId);
      }
      emitStateChange('densityFocus', 'density');
    }

    if (densityResetBtn) {
      densityResetBtn.addEventListener('click', () => {
        lockedDensityId = null;
        if (densityLegendGrid) {
          densityLegendGrid.querySelectorAll('.climate-legend-item').forEach((b) => b.classList.remove('is-active'));
        }
        setDensityFocus(null);
      });
    }

    if (densityLegendGrid && atlasLayers) {
      densityLegendGrid.innerHTML = atlasLayers.DENSITY_CLASSES.map((c) => `
        <button type="button" class="climate-legend-item" data-legend-density="${c.id}">
          <span class="climate-swatch" style="background:${c.color};"></span>
          <span class="climate-legend-text">
            <span class="climate-legend-name">${c.name}</span>
            <span class="climate-legend-code">${c.code}</span>
          </span>
        </button>
      `).join('');

      densityLegendGrid.querySelectorAll('[data-legend-density]').forEach((btn) => {
        const cId = btn.dataset.legendDensity;
        btn.addEventListener('pointerenter', () => {
          if (!lockedDensityId) setDensityFocus(cId);
        });
        btn.addEventListener('pointerleave', () => {
          if (!lockedDensityId) setDensityFocus(null);
        });
        btn.addEventListener('click', () => {
          lockedDensityId = lockedDensityId === cId ? null : cId;
          densityLegendGrid.querySelectorAll('[data-legend-density]').forEach((b) => {
            b.classList.toggle('is-active', b.dataset.legendDensity === lockedDensityId);
          });
          setDensityFocus(lockedDensityId);
        });
      });
    }

    // ========================================================================
    // Interactive Ocean Currents & Gyres Legend (warm / cold / 5 subtropical gyres)
    // ========================================================================
    const defaultCurrentsPrompt = 'Klik op Warme zeestroom, Koude zeestroom of Subtropische gyre (5×) om ze op de kaart uit te lichten.';

    function setCurrentsFocus(focusId) {
      currentCurrentsFocusId = focusId || null;
      svgEl.classList.remove('has-currents-focus-warm', 'has-currents-focus-cold', 'has-currents-focus-gyre');
      if (!focusId || !atlasLayers || !Array.isArray(atlasLayers.CURRENT_LEGEND_ITEMS)) {
        if (currentsLegendInfo) currentsLegendInfo.textContent = defaultCurrentsPrompt;
        if (currentsDetailSwatch) currentsDetailSwatch.style.background = '#C68B2C';
        if (currentsResetBtn) currentsResetBtn.classList.add('is-hidden');
        emitStateChange('currentsFocus', 'currents');
        return;
      }
      const item = atlasLayers.CURRENT_LEGEND_ITEMS.find((it) => it.id === focusId);
      svgEl.classList.add(`has-currents-focus-${focusId}`);
      if (currentsLegendInfo && item) {
        currentsLegendInfo.textContent = `${item.name} (${item.code}): ${item.info}`;
      }
      if (currentsDetailSwatch && item) {
        currentsDetailSwatch.style.background = item.color;
      }
      if (currentsResetBtn) {
        currentsResetBtn.classList.toggle('is-hidden', !lockedCurrentsId);
      }
      emitStateChange('currentsFocus', 'currents');
    }

    if (currentsResetBtn) {
      currentsResetBtn.addEventListener('click', () => {
        lockedCurrentsId = null;
        if (currentsLegendGrid) {
          currentsLegendGrid.querySelectorAll('.climate-legend-item').forEach((b) => b.classList.remove('is-active'));
        }
        setCurrentsFocus(null);
      });
    }

    if (currentsLegendGrid && atlasLayers && Array.isArray(atlasLayers.CURRENT_LEGEND_ITEMS)) {
      currentsLegendGrid.innerHTML = atlasLayers.CURRENT_LEGEND_ITEMS.map((item) => `
        <button type="button" class="climate-legend-item" data-legend-current="${item.id}">
          <span class="climate-swatch currents-swatch type-${item.id}" style="background:${item.color};"></span>
          <span class="climate-legend-text">
            <span class="climate-legend-name">${item.name}</span>
            <span class="climate-legend-code">${item.code}</span>
          </span>
        </button>
      `).join('');

      currentsLegendGrid.querySelectorAll('[data-legend-current]').forEach((btn) => {
        const fId = btn.dataset.legendCurrent;
        btn.addEventListener('pointerenter', () => {
          if (!lockedCurrentsId) setCurrentsFocus(fId);
        });
        btn.addEventListener('pointerleave', () => {
          if (!lockedCurrentsId) setCurrentsFocus(null);
        });
        btn.addEventListener('click', () => {
          lockedCurrentsId = lockedCurrentsId === fId ? null : fId;
          currentsLegendGrid.querySelectorAll('[data-legend-current]').forEach((b) => {
            b.classList.toggle('is-active', b.dataset.legendCurrent === lockedCurrentsId);
          });
          setCurrentsFocus(lockedCurrentsId);
        });
      });
    }

    // ========================================================================
    // Smooth SVG ViewBox Zoom & Continent Selection
    // ========================================================================
    function syncZoomClasses() {
      const w = currentViewBox[2];
      const h = currentViewBox[3];
      const effW = Math.min(1000, Math.max(w, h * 2));
      svgEl.classList.toggle('is-zoomed', effW < 850);
      svgEl.classList.toggle('zoom-tier-2', effW < 620);
      svgEl.classList.toggle('zoom-tier-3', effW < 300);
      const scale = Math.max(0.28, Math.min(1, Math.pow(effW / 1000, 0.72)));
      svgEl.style.setProperty('--map-zoom-scale', scale.toFixed(3));
    }

    function animateViewBox(targetBox, duration = 640) {
      if (zoomRaf) cancelAnimationFrame(zoomRaf);
      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        currentViewBox = [...targetBox];
        svgEl.setAttribute('viewBox', currentViewBox.join(' '));
        syncZoomClasses();
        return;
      }

      const startBox = [...currentViewBox];
      const startTime = performance.now();

      function tick(now) {
        const p = Math.min(1, (now - startTime) / duration);
        const k = easeOutCubic(p);
        currentViewBox = startBox.map((s, i) => s + (targetBox[i] - s) * k);
        svgEl.setAttribute('viewBox', currentViewBox.map((n) => n.toFixed(1)).join(' '));
        syncZoomClasses();
        if (p < 1) {
          zoomRaf = requestAnimationFrame(tick);
        } else {
          zoomRaf = null;
        }
      }
      zoomRaf = requestAnimationFrame(tick);
    }

    function selectContinent(continentId) {
      activeContinentId = continentId;
      const continent = continents.find((c) => c.id === continentId) || continents[0];
      const targetBox = REAL_VIEWBOXES[continentId] || continent.viewBox || [0, 0, 1000, 500];

      animateViewBox(targetBox);
      svgEl.classList.toggle('is-zoomed', continentId !== 'all');

      tabsEl.querySelectorAll('.continent-tab').forEach((btn) => {
        const active = btn.dataset.continent === continentId;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });

      svgEl.querySelectorAll('.map-continent').forEach((path) => {
        const id = path.dataset.continent;
        path.classList.toggle('is-selected', continentId !== 'all' && id === continentId);
        path.classList.toggle('is-dimmed', continentId !== 'all' && id !== continentId);
      });

      svgEl.querySelectorAll('.continent-focus-dim').forEach((g) => {
        const id = g.dataset.dimContinent;
        g.classList.toggle('is-dimmed', continentId !== 'all' && id !== continentId);
      });

      if (showPins) {
        const matchingModels = continentId === 'all'
          ? models
          : models.filter((m) => m.continents.includes(continentId));

        svgEl.querySelectorAll('.map-pin-group').forEach((pin) => {
          const mId = pin.dataset.modelId;
          const match = matchingModels.some((m) => m.id === mId);
          pin.classList.toggle('is-highlighted', match && continentId !== 'all');
          pin.style.opacity = match ? '1' : '0.35';
        });
      }

      if (showModelsDrawer && drawerEl) {
        const matchingModels = continentId === 'all'
          ? models
          : models.filter((m) => m.continents.includes(continentId));

        drawerEl.innerHTML = `
          <div>
            <div class="drawer-region-kicker">${continentId === 'all' ? `Wereldkaart · ${models.length} modellen` : `${matchingModels.length} relevante 3D-modellen`}</div>
            <h3 class="drawer-region-title">${continent.name}</h3>
            <p class="drawer-region-desc">${continent.description}</p>
          </div>
          <div class="drawer-model-list">
            ${matchingModels.map((m) => {
              const deGeoTag = window.DE_GEO_CURRICULUM ? window.DE_GEO_CURRICULUM.getCurriculumTag(m.id) : '';
              const metaLine = deGeoTag ? `${deGeoTag} · ${m.theme}` : `${m.theme} · ${m.difficulty}`;
              return `
              <button type="button" class="drawer-model-item" data-open-model="${m.id}">
                <img class="drawer-thumb" src="${m.previewImage}" alt="${m.title}" loading="lazy" />
                <div class="drawer-item-body">
                  <div class="drawer-item-title">${m.title}${m.workInProgress ? ' <span class="drawer-wip-tag">Work in progress</span>' : ''}</div>
                  <div class="drawer-item-meta">${metaLine}</div>
                </div>
                <span class="drawer-item-arrow" aria-hidden="true">→</span>
              </button>
            `;
            }).join('')}
          </div>
        `;

        drawerEl.querySelectorAll('[data-open-model]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (onOpenModel) onOpenModel(btn.dataset.openModel);
          });
        });
      }

      emitStateChange('continent');
    }

    tabsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-continent]');
      if (btn) selectContinent(btn.dataset.continent);
    });

    svgEl.querySelectorAll('.map-continent-group').forEach((g) => {
      const activate = () => {
        if (suppressNextClick) return;
        if (profileState.active) return; // when drawing a Hoogteprofiel, clicks pick A & B instead of zooming
        const targetId = g.dataset.continent;
        selectContinent(targetId === activeContinentId ? 'all' : targetId);
      };
      g.addEventListener('click', activate);
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate();
        }
      });
    });

    svgEl.querySelectorAll('.map-pin-group').forEach((pin) => {
      const open = (e) => {
        e.stopPropagation();
        onOpenModel(pin.dataset.modelId);
      };
      pin.addEventListener('click', open);
      pin.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open(e);
        }
      });
    });

    function clampViewBox(vb) {
      const w = Math.max(90, Math.min(1000, vb[2]));
      const h = Math.max(45, Math.min(500, vb[3]));
      const x = Math.max(0, Math.min(1000 - w, vb[0]));
      const y = Math.max(0, Math.min(500 - h, vb[1]));
      return [x, y, w, h];
    }

    function applyCurrentViewBox() {
      currentViewBox = clampViewBox(currentViewBox);
      svgEl.setAttribute('viewBox', currentViewBox.map((n) => n.toFixed(1)).join(' '));
      syncZoomClasses();
    }

    function getEffectiveViewBox() {
      const rect = svgEl.getBoundingClientRect();
      const aspect = (rect.width > 0 && rect.height > 0) ? (rect.width / rect.height) : 2;
      const [x, y, w, h] = currentViewBox;
      if (w / h < aspect) {
        const visW = Math.min(1000, h * aspect);
        const visH = visW / aspect;
        return clampViewBox([x + (w - visW) / 2, y + (h - visH) / 2, visW, visH]);
      }
      const visH = Math.min(500, w / aspect);
      const visW = visH * aspect;
      return clampViewBox([x + (w - visW) / 2, y + (h - visH) / 2, visW, visH]);
    }

    function zoomBy(factor, clientX = null, clientY = null) {
      if (zoomRaf) {
        cancelAnimationFrame(zoomRaf);
        zoomRaf = null;
      }
      const rect = svgEl.getBoundingClientRect();
      const aspect = (rect.width > 0 && rect.height > 0) ? (rect.width / rect.height) : 2;
      const rx = clientX != null && rect.width > 0 ? Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) : 0.5;
      const ry = clientY != null && rect.height > 0 ? Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)) : 0.5;

      const [oldX, oldY, oldW, oldH] = getEffectiveViewBox();
      let newW = Math.max(90, Math.min(1000, oldW * factor));
      let newH = newW / aspect;
      if (newH > 500) {
        newH = 500;
        newW = Math.min(1000, newH * aspect);
      }
      const newX = oldX + (oldW - newW) * rx;
      const newY = oldY + (oldH - newH) * ry;
      currentViewBox = clampViewBox([newX, newY, newW, newH]);
      applyCurrentViewBox();
    }

    if (zoomInBtn) {
      zoomInBtn.addEventListener('click', () => zoomBy(0.74));
    }
    if (zoomOutBtn) {
      zoomOutBtn.addEventListener('click', () => zoomBy(1.35));
    }

    if (options.enablePanZoom) {
      svgEl.classList.add('is-pannable');
      let dragging = false;
      let dragMoved = false;
      let dragStart = { cx: 0, cy: 0, vbx: 0, vby: 0, vbw: 1000, vbh: 500 };

      svgEl.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        if (e.target.closest('.map-pin-group')) return;
        dragging = true;
        dragMoved = false;
        const eff = getEffectiveViewBox();
        dragStart = {
          cx: e.clientX,
          cy: e.clientY,
          vbx: eff[0],
          vby: eff[1],
          vbw: eff[2],
          vbh: eff[3]
        };
      });

      svgEl.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dist = Math.hypot(e.clientX - dragStart.cx, e.clientY - dragStart.cy);
        if (!dragMoved && dist > 5) {
          dragMoved = true;
          svgEl.classList.add('is-dragging');
          if (zoomRaf) {
            cancelAnimationFrame(zoomRaf);
            zoomRaf = null;
          }
          try { svgEl.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        }
        if (!dragMoved) return;
        const rect = svgEl.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const scale = Math.max(dragStart.vbw / rect.width, dragStart.vbh / rect.height);
        const dx = (e.clientX - dragStart.cx) * scale;
        const dy = (e.clientY - dragStart.cy) * scale;
        currentViewBox = clampViewBox([
          dragStart.vbx - dx,
          dragStart.vby - dy,
          dragStart.vbw,
          dragStart.vbh
        ]);
        applyCurrentViewBox();
      });

      const endDrag = (e) => {
        if (!dragging) return;
        dragging = false;
        svgEl.classList.remove('is-dragging');
        if (dragMoved) {
          suppressNextClick = true;
          setTimeout(() => { suppressNextClick = false; }, 40);
          try { svgEl.releasePointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        }
      };

      svgEl.addEventListener('pointerup', endDrag);
      svgEl.addEventListener('pointercancel', endDrag);

      svgEl.addEventListener('wheel', (e) => {
        e.preventDefault();
        zoomBy(e.deltaY < 0 ? 0.84 : 1.18, e.clientX, e.clientY);
      }, { passive: false });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => selectContinent('all'));
    }

    // Toggleable map layers (Reliëf, Klimaatzones & Bevolkingsdichtheid zijn onderling exclusief; overige lagen combineren vrij)
    const BASE_THEMATIC_LAYERS = ['relief', 'climate', 'density'];

    function setLayerActive(layerName, active) {
      if (Object.prototype.hasOwnProperty.call(activeLayers, layerName)) {
        activeLayers[layerName] = Boolean(active);
      }
      document.querySelectorAll(`[data-map-layer="${layerName}"]`).forEach((btn) => {
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      const group = svgEl.querySelector(`[data-layer-group="${layerName}"]`);
      if (group) group.classList.toggle('is-layer-hidden', !active);

      if (layerName === 'climate') {
        isClimateLayerActive = active;
        if (climateLegendPanel) climateLegendPanel.classList.toggle('is-hidden', !active);
        if (!active) {
          lockedClimateId = null;
          setClimateFocus(null);
          if (climateLegendGrid) {
            climateLegendGrid.querySelectorAll('.climate-legend-item').forEach((b) => b.classList.remove('is-active'));
          }
        }
      }

      if (layerName === 'density') {
        svgEl.classList.toggle('has-density-active', active);
        if (densityLegendPanel) densityLegendPanel.classList.toggle('is-hidden', !active);
        if (!active) {
          lockedDensityId = null;
          setDensityFocus(null);
          if (densityLegendGrid) {
            densityLegendGrid.querySelectorAll('.climate-legend-item').forEach((b) => b.classList.remove('is-active'));
          }
        }
      }

      if (layerName === 'plates') {
        svgEl.classList.toggle('has-plates-active', active);
        if (platesLegendPanel) platesLegendPanel.classList.toggle('is-hidden', !active);
      }

      if (layerName === 'currents') {
        svgEl.classList.toggle('has-currents-active', active);
        if (currentsLegendPanel) currentsLegendPanel.classList.toggle('is-hidden', !active);
        if (!active) {
          lockedCurrentsId = null;
          setCurrentsFocus(null);
          if (currentsLegendGrid) {
            currentsLegendGrid.querySelectorAll('.climate-legend-item').forEach((b) => b.classList.remove('is-active'));
          }
        }
      }

      if (layerName === 'latitudes') {
        svgEl.classList.toggle('has-latitudes-active', active);
      }

      if (layerName === 'relief' && reliefLegendPanel) {
        reliefLegendPanel.classList.toggle('is-hidden', !active);
        if (!active) {
          lockedReliefId = null;
          setReliefFocus(null);
          if (reliefLegendGrid) {
            reliefLegendGrid.querySelectorAll('.climate-legend-item').forEach((b) => b.classList.remove('is-active'));
          }
        }
      }

      if (projectionNoteEl && (BASE_THEMATIC_LAYERS.includes(layerName) || layerName === 'currents')) {
        projectionNoteEl.textContent = getDefaultFooterText();
      }

      emitStateChange('layer', active ? layerName : null);
    }

    function toggleLayer(layerName) {
      if (layerName === 'profile') {
        setProfileActive(!profileState.active);
        return;
      }
      const currentlyActive = Object.prototype.hasOwnProperty.call(activeLayers, layerName)
        ? activeLayers[layerName]
        : Boolean(document.querySelector(`[data-map-layer="${layerName}"].is-active`));
      const nextActive = !currentlyActive;
      if (nextActive && BASE_THEMATIC_LAYERS.includes(layerName)) {
        BASE_THEMATIC_LAYERS.forEach((other) => {
          if (other !== layerName && activeLayers[other]) {
            setLayerActive(other, false);
          }
        });
      }
      setLayerActive(layerName, nextActive);
    }

    layerButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        toggleLayer(btn.dataset.mapLayer);
      });
    });

    setLayerActive('relief', true);
    setLayerActive('plates', false);
    setLayerActive('currents', false);
    setLayerActive('climate', false);
    setLayerActive('density', false);
    setLayerActive('rivers', false);
    setLayerActive('mountains', false);
    setLayerActive('latitudes', false);
    setLayerActive('countries', false);
    setLayerActive('capitals', false);
    if (showPins && document.querySelector('[data-map-layer="pins"]')) {
      setLayerActive('pins', true);
    }
    selectContinent('all');
    syncZoomClasses();
    emitStateChange('init', 'relief');

    return {
      selectContinent,
      setLayerActive,
      toggleLayer,
      setProfileActive,
      selectProfilePreset,
      zoomBy,
      resetView: () => selectContinent('all'),
      getState: () => getStateSnapshot('read'),
      RELIEF_BANDS,
      CLIMATE_ZONES
    };
  }

  return { init };
})();
