/* ==========================================================================
   GeoAtlas — Bosatlas-Stijl Interactieve Wereldkaart (Natural Earth 110m)
   - Echte Natural Earth kustlijnen, landsgrenzen, meren en rivieren
   - Bosatlas-oceaan met continentaal plat (bathymetrie), graadnet & zeenamen
   - Vloeiende organische hoogtelijnen (reliëflijnen), bergkammen & bergtoppen ▲
   - Volledig interactieve kaartlagen: Reliëf, Plaatgrenzen & Klimaatzones
   ========================================================================== */

window.GeoWorldMap = (function () {
  'use strict';

  function proj(lon, lat) {
    const x = ((lon + 180) / 360) * 1000;
    const y = ((90 - lat) / 180) * 500;
    return [x, y];
  }

  // Smooth closed Catmull-Rom spline converted to cubic Bezier SVG path
  // Produces natural, organic cartographic contours instead of angular boxes
  function smoothClosedPath(coords, tension = 0.22) {
    const pts = coords.map(([lon, lat]) => proj(lon, lat));
    const n = pts.length;
    if (n < 3) return '';
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const p3 = pts[(i + 2) % n];

      const cp1x = p1[0] + (p2[0] - p0[0]) * tension;
      const cp1y = p1[1] + (p2[1] - p0[1]) * tension;
      const cp2x = p2[0] - (p3[0] - p1[0]) * tension;
      const cp2y = p2[1] - (p3[1] - p1[1]) * tension;

      d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d + ' Z';
  }

  // Smooth open spline for mountain ridges, rivers and plate boundaries
  function smoothOpenPath(coords, tension = 0.2) {
    const pts = coords.map(([lon, lat]) => proj(lon, lat));
    const n = pts.length;
    if (n < 2) return '';
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(n - 1, i + 2)];

      const cp1x = p1[0] + (p2[0] - p0[0]) * tension;
      const cp1y = p1[1] + (p2[1] - p0[1]) * tension;
      const cp2x = p2[0] - (p3[0] - p1[0]) * tension;
      const cp2y = p2[1] - (p3[1] - p1[1]) * tension;

      d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d;
  }

  // Generate topographic hachure relief strokes (korte dwarsstreepjes langs bergkammen)
  function buildMountainHachures(ridgeCoords, spacingPx = 5.5, lenPx = 3.2) {
    const pts = ridgeCoords.map(([lon, lat]) => proj(lon, lat));
    const lines = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[i + 1];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.hypot(dx, dy);
      if (dist < 1) continue;
      const nx = -dy / dist;
      const ny = dx / dist;
      const steps = Math.max(1, Math.floor(dist / spacingPx));
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const cx = x1 + dx * t;
        const cy = y1 + dy * t;
        const side = s % 2 === 0 ? 1 : -1;
        const hx = cx + nx * lenPx * side;
        const hy = cy + ny * lenPx * side;
        lines.push(`M${cx.toFixed(1)},${cy.toFixed(1)}L${hx.toFixed(1)},${hy.toFixed(1)}`);
      }
    }
    return lines.join(' ');
  }

  // ========================================================================
  // Bosatlas Physical Relief Zones (organic splines + crisp elevation contour strokes)
  // ========================================================================
  const RELIEF_ZONES = [
    {
      id: 'laagland',
      name: 'Laagland',
      code: '0 – 200 m',
      color: '#7AB856',
      contour: 'none',
      info: 'Vlakke kust- en riviergebieden onder 200 m: Nederland & Noord-Europees Laagland, Amazonebekken, West-Siberië en Mississippi-vallei.',
      polys: [
        [[-180, 85], [180, 85], [180, -61], [-180, -61]]
      ]
    },
    {
      id: 'heuvelland',
      name: 'Heuvelland',
      code: '200 – 500 m',
      color: '#C2D583',
      contour: '#8CA358',
      info: 'Zacht glooiende heuvels en lage plateaus: Canadees Schild, Midden-Europa, Sahara-laagvlakten, Midden-Rusland en binnenland Australië.',
      polys: [
        // North America interior & Canadian Shield
        [[-158, 67], [-134, 68], [-112, 65], [-96, 61], [-78, 57], [-62, 57], [-63, 47], [-76, 41], [-88, 37], [-95, 32], [-104, 24], [-112, 23], [-122, 36], [-128, 49], [-146, 61]],
        // South America upland borders
        [[-78, 9], [-66, 8], [-55, 4], [-46, -2], [-36, -6], [-38, -16], [-43, -24], [-54, -31], [-62, -40], [-66, -54], [-74, -52], [-76, -34], [-75, -14], [-80, -3]],
        // Central/Southern Europe, Scandinavia & European Russia hills
        [[-10, 44], [-2, 47], [8, 50], [20, 51], [34, 60], [50, 67], [65, 67], [62, 53], [48, 47], [34, 46], [22, 41], [12, 44], [2, 43], [-9, 37]],
        [[4, 60], [16, 69], [28, 70], [26, 61], [14, 57]],
        // Siberia, Central & East Asia hills
        [[80, 72], [116, 73], [156, 69], [174, 66], [164, 55], [140, 45], [122, 34], [114, 22], [96, 17], [78, 22], [66, 26], [54, 38], [68, 50], [78, 60]],
        // Africa vast continental plateau + Madagascar
        [[-16, 31], [-4, 35], [12, 35], [26, 30], [36, 26], [44, 15], [50, 10], [43, -4], [38, -18], [32, -32], [18, -34], [13, -20], [12, -6], [6, 5], [-8, 8], [-15, 19]],
        [[45, -14], [50, -14], [48, -25], [44, -24]],
        // Arabia & India
        [[35, 33], [48, 30], [59, 24], [55, 15], [43, 12], [38, 21]],
        [[72, 26], [84, 23], [82, 13], [77, 8], [74, 14]],
        // Australia interior plateau
        [[114, -20], [128, -15], [145, -16], [152, -26], [149, -37], [137, -36], [122, -34], [114, -29]]
      ]
    },
    {
      id: 'hoogvlakte',
      name: 'Hoogvlakte',
      code: '500 – 1.000 m',
      color: '#E6D084',
      contour: '#B79F56',
      info: 'Uitgestrekte hoogvlakten en middelgebergten: Great Plains, Braziliaans Hoogland, Zuidelijk Afrika, Deccan, Arabisch Plateau en Oeral.',
      polys: [
        // Western North America Great Plains & Rockies foothills
        [[-158, 65], [-136, 64], [-120, 56], [-105, 50], [-99, 41], [-99, 30], [-102, 19], [-111, 22], [-118, 33], [-125, 44], [-136, 56]],
        // Appalachians
        [[-84, 34], [-79, 39], [-72, 46], [-70, 44], [-77, 37], [-83, 33]],
        // Brazilian Highlands & Guiana Shield
        [[-67, 6], [-58, 4.5], [-59, 1.5], [-66, 2.5]],
        [[-54, -7], [-41, -6], [-39, -14], [-43, -23], [-52, -27], [-57, -19], [-56, -12]],
        // Andean Foreland
        [[-79, 7], [-72, 3], [-66, -12], [-64, -26], [-66, -42], [-69, -53], [-74, -52], [-74, -36], [-72, -20], [-78, -8]],
        // Scandinavia, Iberia, Alps-Carpathians-Balkans, Urals
        [[6, 60], [14, 66], [22, 69], [23, 66], [14, 61]],
        [[-8.5, 42.5], [-2, 42.8], [-1, 38], [-6.5, 37.5]],
        [[4.5, 46.5], [14, 48.2], [25, 48], [26, 41], [18, 40], [12, 43], [6, 44.5]],
        [[58, 66], [62, 65], [60, 53], [57, 53]],
        // Sahara massifs (Ahaggar, Tibesti) + East & Southern Africa Plateau
        [[2.5, 26.5], [10.5, 25.5], [9.5, 21], [3.5, 22]],
        [[14.5, 23.5], [21.5, 21.5], [19.5, 17], [14.5, 18.5]],
        [[14, -9], [26, -7], [36, 3], [44, 11], [41, -3], [37, -17], [31, -31], [21, -33], [15, -26], [13, -17]],
        [[46.5, -16], [49, -16], [48, -23], [46, -23]],
        // Arabian Plateau, Anatolia, Iran, Deccan, Central Asia & Siberia uplands
        [[36, 30], [48, 28], [55, 23], [51, 15], [42, 13], [37, 22]],
        [[28, 41], [44, 42], [62, 39], [65, 30], [56, 26], [43, 30], [29, 37]],
        [[73.5, 22.5], [82.5, 20.5], [79, 10.5], [74.5, 14]],
        [[68, 44], [92, 54], [124, 58], [160, 66], [157, 56], [138, 46], [120, 38], [112, 25], [98, 22], [82, 29], [72, 36]],
        // Australia Western Plateau & Great Dividing Range
        [[116, -22], [133, -21], [134, -30], [117, -30]],
        [[144, -18], [151.5, -26], [149.5, -37], [145, -36.5], [146, -26]]
      ]
    },
    {
      id: 'gebergte',
      name: 'Gebergte',
      code: '1.000 – 2.000 m',
      color: '#D29250',
      contour: '#9A622B',
      info: 'Belangrijke plooiings- en breukgebergten: Rocky Mountains, Sierra Madre, Andes, Atlas, Alpen, Kaukasus, Iran, Altaj en Ethiopië.',
      polys: [
        // Western North America Cordillera & Sierra Madre
        [[-153, 63], [-136, 61], [-122, 54], [-110, 47], [-104, 39], [-103, 30], [-97, 19], [-86, 11], [-90, 14], [-105, 22], [-115, 33], [-122, 44], [-132, 56]],
        // Full Andes Cordillera
        [[-77.5, 7], [-72, 5], [-68, -6], [-65, -17], [-66, -32], [-69.5, -49], [-73.5, -49], [-72, -32], [-71.5, -18], [-78, -6], [-78.5, 4]],
        // Atlas Mountains
        [[-9, 31.8], [0, 34.5], [8, 36.2], [8.5, 34.5], [0, 32.5], [-8, 30]],
        // Ethiopian Highlands, East African Rift & Drakensberg
        [[35.5, 14.5], [42.5, 11], [40.5, 5], [34.5, 5.5]],
        [[29, 0.5], [36.5, -2], [35, -13], [29, -10]],
        [[24, -24], [30.5, -24.5], [29, -31.5], [21, -32.5], [18, -27]],
        // Yemen & Hejaz Mountains
        [[39.5, 23.5], [45.5, 16.5], [48.5, 14.5], [43.5, 13], [38.5, 21.5]],
        // Pyrenees, Alps, Carpathians & Dinarides
        [[-2, 43.2], [2.8, 42.7], [2.4, 42.1], [-1.8, 42.4]],
        [[5.8, 46.6], [11.5, 47.4], [16, 47.2], [15.5, 45.6], [10.5, 45.6], [6.2, 44.6]],
        [[18.5, 49.0], [25.5, 47.5], [25, 44.9], [21.5, 46.2]],
        // Anatolia, Caucasus, Zagros & Iranian Plateau
        [[30, 40.2], [44, 42.2], [58, 37.5], [63, 34], [58, 27.5], [47, 31.5], [32, 37.2]],
        // Central Asian Mountains, Himalayas, Tibet, Yunnan, Altai & NE Siberia
        [[67, 41], [82, 48], [100, 51], [114, 50], [112, 38], [104, 26], [92, 26], [78, 30], [70, 35]],
        [[129, 68], [148, 67], [159, 64], [154, 58], [136, 59]],
        // Japan Alps, New Guinea & NZ Southern Alps
        [[137, 36.8], [139.2, 36.4], [138.2, 35.2], [136.8, 35.7]],
        [[135, -3.5], [145.5, -7.2], [144.5, -8.1], [134.5, -4.4]],
        [[168, -45.4], [172, -42.2], [171, -41.7], [167.3, -44.9]]
      ]
    },
    {
      id: 'hooggebergte',
      name: 'Hooggebergte',
      code: '2.000 – 4.000 m',
      color: '#A55C32',
      contour: '#6F3A1B',
      info: 'Steile bergketens boven 2.000 m: hoge Rocky Mountains, Andes, Alpen, Kaukasus, Hindoekoesj, Tiensjan en het Tibetaans Plateau.',
      polys: [
        // High Rockies & Mexican Highlands
        [[-121, 53], [-115, 50], [-106, 41], [-106.5, 35.5], [-111, 37.5], [-116, 46]],
        [[-106.5, 26.5], [-98.5, 19.2], [-101, 18.2], [-107.5, 24.8]],
        // High Andes Spine
        [[-77, 4], [-73, -4], [-67, -17], [-68.5, -33], [-71.5, -47], [-73.2, -47], [-71.4, -32], [-71, -18], [-77.2, -6], [-78.2, 3]],
        // High Alps & Caucasus
        [[6.6, 46.4], [10.5, 46.9], [13.4, 47.0], [13.0, 46.1], [7.0, 45.3]],
        [[40.6, 43.5], [48.2, 41.4], [47.3, 40.6], [40.1, 42.8]],
        // High Atlas & Ethiopian Peak Plateau
        [[-7.8, 31.6], [-3.8, 32.7], [-3.8, 31.8], [-7.6, 30.8]],
        [[37.2, 12.8], [40.2, 11], [39.2, 7.2], [36.8, 8.2]],
        // Zagros, Hindu Kush, Tian Shan, Pamir, Kunlun & Tibetan Plateau
        [[46.5, 34.8], [52.8, 30.2], [51.5, 29.2], [45.5, 34.0]],
        [[67, 36.5], [76, 42.5], [90, 43], [102, 35], [100, 27.5], [85, 27.5], [73, 33]],
        // New Guinea high crest
        [[137, -3.8], [143.2, -5.8], [142.8, -6.3], [136.6, -4.3]]
      ]
    },
    {
      id: 'extreem-hoog',
      name: 'Hoogste pieken',
      code: '> 4.000 m',
      color: '#703920',
      contour: '#432010',
      info: 'De hoogste gebergten en hoogvlakten op aarde boven 4.000 m: de Himalaya, Karakoram, Pamir, kern van Tibet en de centrale Andes.',
      polys: [
        [[73, 38.5], [82, 37.2], [97, 35], [96, 29.2], [86, 28.2], [76, 33.8]],
        [[-75, -10.5], [-68, -16], [-67.2, -24.5], [-69.5, -33.5], [-70.8, -33.5], [-69.4, -24], [-71, -16], [-76.2, -10.5]]
      ]
    },
    {
      id: 'landijs',
      name: 'Landijs & sneeuw',
      code: 'IJskappen',
      color: '#EFF4F7',
      contour: '#9BBCD0',
      info: 'Permanente continentale landijskappen van kilometers dik ijs op Groenland en Antarctica.',
      polys: [
        [[-52, 81.5], [-21, 80.5], [-26, 70], [-42, 62], [-49, 63], [-54, 72], [-61, 77]],
        [[-180, -61], [180, -61], [180, -90], [-180, -90]]
      ]
    }
  ];

  // Clear Bosatlas mountain crest ridges (reliëflijnen + hachures)
  const MOUNTAIN_RIDGES = [
    [[-150, 63], [-136, 60], [-123, 54], [-115, 48], [-108, 41], [-106, 35], [-102, 23]],
    [[-77, 5], [-76, -5], [-71, -15], [-68.5, -24], [-70, -35], [-72, -47]],
    [[6.5, 45.7], [9.5, 46.5], [13.5, 46.9], [16.0, 46.7]],
    [[-8, 31.3], [-2, 33.2], [6, 35.4]],
    [[41, 43.2], [47.5, 41.2]],
    [[72, 36.5], [78, 33], [84, 28.6], [91, 28.2], [97, 29.3]],
    [[73, 40.5], [82, 42.2], [90, 42.8]],
    [[84, 48.5], [94, 46.5], [102, 44.5]],
    [[59, 65], [59.5, 59], [58.5, 53.5]],
    [[8, 61.5], [14, 65.5], [20, 68.5]],
    [[149, -24], [149.5, -31], [147.5, -36.5]]
  ];

  // Iconic Bosatlas peak markers (▲)
  const BOSATLAS_PEAKS = [
    { name: 'Everest 8.849 m', lon: 86.9, lat: 28.0, dx: 4, dy: 2 },
    { name: 'Aconcagua 6.961 m', lon: -70.0, lat: -32.6, dx: 4, dy: 2 },
    { name: 'Denali 6.190 m', lon: -151.0, lat: 63.1, dx: 4, dy: 2 },
    { name: 'Kilimanjaro 5.895 m', lon: 37.3, lat: -3.1, dx: 4, dy: 2 },
    { name: 'Mont Blanc 4.808 m', lon: 6.86, lat: 45.8, dx: -4, dy: -3, anchor: 'end' }
  ];

  // ========================================================================
  // Realistic Köppen Climate Zones (smooth organic splines, clipped to landmasses)
  // ========================================================================
  const CLIMATE_ZONES = [
    {
      id: 'land',
      name: 'Landklimaat',
      code: 'D · Taiga & continentaal',
      color: '#438996',
      info: 'Koude winters (< −3 °C), warme tot milde zomers en grote temperatuurverschillen (Canada, Rusland, Scandinavië).',
      polys: [
        [[-170, 66], [-50, 66], [-50, 41], [-72, 41], [-88, 39], [-104, 42], [-120, 48], [-132, 54], [-170, 56]],
        [[4, 70], [180, 70], [180, 43], [136, 40], [122, 40], [110, 44], [80, 50], [45, 49], [25, 50], [15, 54], [6, 58]]
      ]
    },
    {
      id: 'zeeklimaat',
      name: 'Zeeklimaat',
      code: 'Cfb / Cfa · Gematigd',
      color: '#73BC4E',
      info: 'Milde winters, koele tot warme zomers en het hele jaar door neerslag (West-Europa, Oost-VS, Oost-China, Nieuw-Zeeland).',
      polys: [
        [[-11, 60], [16, 60], [32, 52], [44, 48], [44, 41], [20, 41], [6, 44], [-11, 43]],
        [[-96, 41], [-68, 42], [-68, 24], [-96, 25]],
        [[-128, 52], [-119, 52], [-119, 39], [-128, 39]],
        [[102, 39], [148, 44], [148, 21], [104, 21]],
        [[-64, -24], [-42, -22], [-42, -39], [-65, -39]],
        [[139, -24], [180, -24], [180, -49], [139, -49]]
      ]
    },
    {
      id: 'savanne',
      name: 'Savanneklimaat',
      code: 'Aw · Tropisch grasland',
      color: '#8DA93B',
      info: 'Het hele jaar warm (> 18 °C) met een duidelijke natte regentijd en droge tijd (Afrika, Brazilië, India, Noord-Australië).',
      polys: [
        [[-108, 24], [-72, 24], [-34, -2], [-34, -26], [-68, -26], [-78, -6], [-108, 12]],
        [[-18, 14], [46, 12], [52, -26], [30, -32], [12, -22], [-18, 4]],
        [[68, 28], [112, 24], [112, 8], [72, 6]],
        [[114, -10], [154, -10], [154, -24], [142, -25], [130, -18], [114, -18]]
      ]
    },
    {
      id: 'tropisch-regenwoud',
      name: 'Tropisch regenwoud',
      code: 'Af · Altijd nat & warm',
      color: '#135924',
      info: 'Constant warm (≈ 26 °C) en zeer veel neerslag in alle maanden rond de evenaar (Amazone, Congo, Indonesië).',
      polys: [
        [[-88, 16], [-76, 11], [-60, 8], [-46, 1], [-48, -9], [-64, -13], [-75, -10], [-80, 2], [-90, 12]],
        [[-14, 9], [-2, 7], [10, 6], [29, 4], [30, -6], [16, -7], [8, 0], [-10, 4]],
        [[47.5, -13], [51, -13], [50, -24], [46.5, -24]],
        [[94, 14], [154, 14], [154, -11], [94, -11]],
        [[79, 10], [82, 10], [82, 5.5], [79, 5.5]]
      ]
    },
    {
      id: 'steppe',
      name: 'Steppeklimaat',
      code: 'BS · Halfdroog grasland',
      color: '#D8AD42',
      info: 'Te weinig neerslag voor dichte bossen, maar voldoende voor steppegroei (Grote Vlakten, Sahel, Centraal-Azië, Patagonië).',
      polys: [
        [[-116, 49], [-96, 49], [-95, 29], [-100, 19], [-112, 21], [-120, 38]],
        [[-74, -36], [-61, -37], [-64, -55], [-74, -54]],
        [[-44, -4], [-35, -4], [-37, -14], [-45, -12]],
        [[-18, 17.5], [52, 14], [52, 1], [36, 4], [20, 11], [-18, 12]],
        [[14, -18], [30, -18], [30, -33], [14, -33]],
        [[28, 49], [122, 48], [116, 36], [96, 32], [68, 25], [46, 31], [30, 36]],
        [[113, -17], [148, -17], [148, -36], [113, -35]]
      ]
    },
    {
      id: 'woestijn',
      name: 'Woestijnklimaat',
      code: 'BW · Extreem droog',
      color: '#C74F62',
      info: 'Minder dan 250 mm neerslag per jaar en grote dag-nachtverschillen (Sahara, Arabië, Gobi, Sonora, Atacama, Australië).',
      polys: [
        [[-17.5, 31], [10, 33], [35, 32], [44, 34], [60, 26], [62, 16], [44, 12.5], [34, 15], [14, 15.5], [-17, 17]],
        [[60, 32], [74, 31], [73, 22], [60, 24]],
        [[52, 44], [68, 44], [70, 36], [54, 36]],
        [[76, 43], [108, 44], [106, 37], [76, 37]],
        [[-118, 37], [-104, 35], [-103, 24], [-114, 23], [-118, 31]],
        [[-81, -4], [-71, -15], [-68.5, -29], [-72, -30], [-76, -15], [-82, -5]],
        [[11.5, -17], [22, -21], [21, -31], [14, -31]],
        [[113, -20], [141, -21], [140, -32], [115, -31]]
      ]
    },
    {
      id: 'mediterraans',
      name: 'Middellandse Zeeklimaat',
      code: 'Cs · Droge zomers',
      color: '#9163A8',
      info: 'Warme, droge zomers en milde, natte winters langs westkusten rond 35° breedte (Zuid-Europa, Californië, Kaapstreek).',
      polys: [
        [[-10, 42.5], [2, 43.5], [16, 43.5], [29, 41], [36, 37], [36, 32], [11, 32.5], [-10, 31]],
        [[-125, 41], [-119, 40], [-116.5, 32], [-121, 32]],
        [[-74, -30], [-70.5, -30], [-71.5, -38], [-74.5, -38]],
        [[17.5, -31.5], [25, -32.5], [25, -35.5], [17.5, -35.5]],
        [[114, -31.5], [122, -32.5], [122, -36], [114, -36]],
        [[134, -33], [141, -33.5], [141, -38.5], [134, -37]]
      ]
    },
    {
      id: 'hooggebergte',
      name: 'Hooggebergteklimaat',
      code: 'EH · Koud door hoogte',
      color: '#5CC3D8',
      info: 'Temperatuur daalt gemiddeld 0,6 °C per 100 m stijging; eeuwige sneeuw op de toppen (Andes, Himalaya, Alpen, Rockies).',
      polys: [
        [[-124, 56], [-116, 54], [-106, 40], [-109, 35], [-114, 42], [-122, 52]],
        [[-78, 5], [-74, -6], [-66.5, -18], [-67.5, -34], [-71.5, -49], [-74.5, -49], [-71.5, -33], [-71, -18], [-77, -6], [-79, 4]],
        [[5.5, 46.8], [15.5, 47.6], [15.5, 45.6], [6.0, 44.6]],
        [[69, 38], [86, 37], [102, 34], [100, 27], [84, 27], [71, 33]],
        [[36.5, 13], [40.5, 12], [40, 6.5], [36, 7]]
      ]
    },
    {
      id: 'toendra',
      name: 'Toendraklimaat',
      code: 'ET · Koud & boomloos',
      color: '#7EC4D4',
      info: 'Warmste maand tussen 0 °C en 10 °C; permafrost met mossen, grassen en dwergstruiken (Arctische kusten, IJsland).',
      polys: [
        [[-170, 74], [-60, 74], [-60, 62], [-96, 63], [-125, 67], [-170, 67]],
        [[-26, 68], [-12, 68], [-12, 62], [-26, 62]],
        [[-72, 84], [-14, 84], [-14, 59], [-72, 59]],
        [[14, 78], [180, 78], [180, 65], [140, 69], [95, 69], [50, 67], [14, 68]]
      ]
    },
    {
      id: 'poolklimaat',
      name: 'Poolklimaat (IJskap)',
      code: 'EF · Altijd onder 0 °C',
      color: '#C9E1E8',
      info: 'Geen enkele maand gemiddeld boven het vriespunt; permanente landijskappen (binnenland Groenland en Antarctica).',
      polys: [
        [[-52, 81.5], [-21, 80.5], [-26, 70], [-42, 62], [-49, 63], [-54, 72], [-61, 77]],
        [[-180, -61], [180, -61], [180, -90], [-180, -90]]
      ]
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

  // Bosatlas Dutch ocean & sea labels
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
    'gletsjers': { lon: 8.1, lat: 46.4, dx: -7, dy: 8, anchor: 'end', hideWorldLabel: true },
    'karstlandschappen': { lon: 14.3, lat: 45.7, dx: 7, dy: 5, anchor: 'start', hideWorldLabel: true },
    'zuid-limburg': { lon: 5.8, lat: 50.8, dx: 7, dy: -4, anchor: 'start', hideWorldLabel: true },
    'klimaatzones': { lon: 18.0, lat: 0.5, dx: 7, dy: 3, anchor: 'start' },
    'kustvormen': { lon: 0.2, lat: 49.7, dx: -7, dy: 6, anchor: 'end', hideWorldLabel: true }
  };

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function init(onOpenModel) {
    const container = document.getElementById('world-map-container');
    const tabsEl = document.getElementById('continent-tabs');
    const drawerEl = document.getElementById('map-side-drawer');
    const resetBtn = document.getElementById('btn-map-reset');
    const layerButtons = document.querySelectorAll('[data-map-layer]');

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

    if (!container || !tabsEl || !drawerEl || !window.GEO_ATLAS_DATA || !window.GEO_WORLD_PATHS) return;

    const { continents, models } = window.GEO_ATLAS_DATA;
    const worldPaths = window.GEO_WORLD_PATHS;
    const worldHydro = window.GEO_WORLD_HYDRO || { lakes: [], rivers: [] };
    const worldPlates = window.GEO_WORLD_PLATES || [];

    let activeContinentId = 'all';
    let currentViewBox = [0, 0, 1000, 500];
    let zoomRaf = null;
    let lockedClimateId = null;
    let lockedReliefId = null;

    // Build continent tab strip
    tabsEl.innerHTML = continents.map((c) => `
      <button type="button" class="continent-tab ${c.id === 'all' ? 'is-active' : ''}"
              data-continent="${c.id}" role="tab" aria-selected="${c.id === 'all'}">
        ${c.id === 'all' ? 'Wereld' : c.name}
      </button>
    `).join('');

    // Bosatlas latitude / longitude graticules + Tropics & Polar circles
    const graticuleLines = [];
    for (let lon = -150; lon <= 150; lon += 30) {
      const [x] = proj(lon, 0);
      const isPrime = lon === 0;
      graticuleLines.push(
        `<line x1="${x.toFixed(1)}" y1="0" x2="${x.toFixed(1)}" y2="500" stroke="#5E95B5" stroke-width="${isPrime ? '0.75' : '0.45'}" opacity="${isPrime ? '0.45' : '0.32'}" />`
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
        `<line x1="0" y1="${y.toFixed(1)}" x2="1000" y2="${y.toFixed(1)}" stroke="#5E95B5" stroke-width="${l.bold ? '0.85' : '0.45'}" opacity="${l.bold ? '0.58' : '0.34'}" ${l.dashed ? 'stroke-dasharray="3.5 3"' : ''} />`
      );
      if (l.label) {
        degreeLabels.push(`<text class="bosatlas-degree-label" x="6" y="${(y - 2.5).toFixed(1)}">${l.label}</text>`);
        degreeLabels.push(`<text class="bosatlas-degree-label" x="994" y="${(y - 2.5).toFixed(1)}" text-anchor="end">${l.label}</text>`);
      }
    });

    // Collect all real Natural Earth land paths for #land-clip, continental shelf halo, country borders & click targets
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

    // Dimmer overlay per continent so non-selected continents dim cleanly even when Reliëf/Klimaatzones is active
    const continentDimOverlays = clickableContinentIds.map((cid) => {
      const paths = worldPaths[cid] || [];
      return `<g class="continent-focus-dim" data-dim-continent="${cid}">${paths.map((d) => `<path d="${d}" />`).join('')}</g>`;
    }).join('');

    // Build smooth organic Bosatlas Relief zones WITH clear topographic contour lines (reliëflijnen)
    const reliefLayerMarkup = RELIEF_ZONES.map((z) => `
      <g class="relief-zone-group" data-relief-zone="${z.id}">
        ${z.polys.map((poly) =>
          `<path d="${smoothClosedPath(poly, 0.22)}" fill="${z.color}" ` +
          `${z.contour !== 'none' ? `stroke="${z.contour}" stroke-width="0.65" stroke-opacity="0.72"` : ''} />`
        ).join('')}
      </g>
    `).join('');

    // Mountain crest ridge splines + cross-slope hachure ticks (duidelijke reliëflijnen!)
    const ridgeSplinesMarkup = MOUNTAIN_RIDGES.map((r) => `<path d="${smoothOpenPath(r, 0.22)}" />`).join('');
    const ridgeHachuresMarkup = MOUNTAIN_RIDGES.map((r) => `<path d="${buildMountainHachures(r, 5.2, 2.8)}" />`).join('');

    // Iconic mountain peaks ▲
    const peaksMarkup = BOSATLAS_PEAKS.map((p) => {
      const [px, py] = proj(p.lon, p.lat);
      const anchor = p.anchor || 'start';
      return `
        <g class="bosatlas-peak">
          <polygon points="${px.toFixed(1)},${(py - 2.6).toFixed(1)} ${(px - 2.2).toFixed(1)},${(py + 1.5).toFixed(1)} ${(px + 2.2).toFixed(1)},${(py + 1.5).toFixed(1)}" fill="#3A2012" stroke="#FAF9F5" stroke-width="0.45" />
          <text class="bosatlas-peak-label" x="${(px + (p.dx || 4)).toFixed(1)}" y="${(py + (p.dy || 2)).toFixed(1)}" text-anchor="${anchor}">${p.name}</text>
        </g>
      `;
    }).join('');

    // Smooth organic Köppen climate zones
    const climateLayerMarkup = CLIMATE_ZONES.map((z) => `
      <g class="climate-zone-group" data-climate-zone="${z.id}">
        ${z.polys.map((poly) => `<path d="${smoothClosedPath(poly, 0.22)}" fill="${z.color}" stroke="rgba(18,38,52,0.22)" stroke-width="0.4" />`).join('')}
      </g>
    `).join('');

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

    // Bosatlas ocean labels
    const oceanLabelsMarkup = OCEAN_LABELS.map((o) => {
      const [ox, oy] = proj(o.lon, o.lat);
      return `<text class="bosatlas-ocean-label" x="${ox.toFixed(1)}" y="${oy.toFixed(1)}" text-anchor="middle">${o.text}</text>`;
    }).join('');

    // 3D study location pins
    const pinGroups = models.map((m) => {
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
    }).join('');

    const allLandCombinedMarkup = allLandPaths.map((d) => `<path d="${d}" />`).join('');

    container.innerHTML = `
      <svg class="world-svg" id="world-svg" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Bosatlas-wereldkaart met reliëf, plaatgrenzen en klimaatzones">
        <defs>
          <clipPath id="land-clip">
            ${allLandCombinedMarkup}
          </clipPath>
        </defs>

        <!-- Bosatlas oceaan: diep lichtblauw -->
        <rect x="0" y="0" width="1000" height="500" fill="#B0D7EC" />

        <!-- Bosatlas bathymetrie: ondiepe kustzeeën / continentaal plat -->
        <g fill="none" stroke="#CBE8F7" stroke-width="11" stroke-linejoin="round" opacity="0.65">
          ${allLandCombinedMarkup}
        </g>
        <g fill="none" stroke="#DFF2FC" stroke-width="4.2" stroke-linejoin="round" opacity="0.78">
          ${allLandCombinedMarkup}
        </g>

        <!-- Cartografisch graadnet & keerkringen -->
        <g>${graticuleLines.join('')}</g>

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

        <!-- Kaartlaag 1: Bosatlas fysiek reliëf, hoogtelijnen & bergkammen (geclipt op echte kustlijnen) -->
        <g class="map-layer-group" data-layer-group="relief" pointer-events="none">
          <g clip-path="url(#land-clip)">
            <rect class="relief-base-fill" x="0" y="0" width="1000" height="500" fill="#7AB856" />
            ${reliefLayerMarkup}
            <!-- Duidelijke reliëflijnen: bergkammen + arceringen (hachures) -->
            <g class="relief-detail-accents" fill="none" stroke="#4F2813" stroke-linecap="round" stroke-linejoin="round">
              <g stroke-width="1.0" opacity="0.58">${ridgeSplinesMarkup}</g>
              <g stroke-width="0.55" opacity="0.46">${ridgeHachuresMarkup}</g>
            </g>
          </g>
          <!-- Bergtoppen ▲ met hoogten -->
          <g class="relief-detail-accents">${peaksMarkup}</g>
        </g>

        <!-- Kaartlaag 2: Köppen klimaatzones (geclipt op echte kustlijnen) -->
        <g class="map-layer-group is-layer-hidden" data-layer-group="climate" pointer-events="none">
          <g clip-path="url(#land-clip)">
            <rect class="climate-base-fill" x="0" y="0" width="1000" height="500" fill="#E4DFCF" />
            ${climateLayerMarkup}
          </g>
        </g>

        <!-- Bosatlas hydrografie: echte Natural Earth rivieren & meren + subtiele landsgrenzen & scherpe kustlijnen -->
        <g pointer-events="none">
          <g fill="none" stroke="#3F5247" stroke-width="0.34" opacity="0.42">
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

        <!-- Kaartlaag 3: Tektonische plaatgrenzen (PB2002 15 hoofdplaten + Nederlandse plaatnamen) -->
        <g class="map-layer-group" data-layer-group="plates" pointer-events="none">
          <!-- Subtiele lichte halo zodat plaatgrenzen op elke kaartlaag scherp leesbaar zijn -->
          <g fill="none" stroke="rgba(250, 249, 245, 0.65)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
            ${platePathsMarkup}
          </g>
          <g fill="none" stroke="#4A3C35" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
            ${platePathsMarkup}
          </g>
          <g>${plateLabelsMarkup}</g>
        </g>

        <!-- Graadaanduiding langs kaartrand -->
        <g>${degreeLabels.join('')}</g>

        <!-- 3D-studielocaties -->
        <g id="map-pins-layer">
          ${pinGroups}
        </g>
      </svg>
    `;

    const svgEl = document.getElementById('world-svg');

    // ========================================================================
    // Interactive Climate Legend (zero layout shift + pure isolation)
    // ========================================================================
    const defaultLegendPrompt = 'Klik op een klimaatzone om alleen die zone op de Bosatlas-kaart te tonen.';

    function setClimateFocus(zoneId) {
      if (!zoneId) {
        svgEl.classList.remove('has-climate-focus');
        svgEl.querySelectorAll('.climate-zone-group').forEach((g) => g.classList.remove('is-zone-focused'));
        if (climateLegendInfo) climateLegendInfo.textContent = defaultLegendPrompt;
        if (climateDetailSwatch) climateDetailSwatch.style.background = '#C9B28A';
        if (climateResetBtn) climateResetBtn.classList.add('is-hidden');
        return;
      }
      const zone = CLIMATE_ZONES.find((z) => z.id === zoneId);
      svgEl.classList.add('has-climate-focus');
      svgEl.querySelectorAll('.climate-zone-group').forEach((g) => {
        g.classList.toggle('is-zone-focused', g.dataset.climateZone === zoneId);
      });
      if (climateLegendInfo && zone) {
        climateLegendInfo.textContent = `${zone.name} (${zone.code}): ${zone.info}`;
      }
      if (climateDetailSwatch && zone) {
        climateDetailSwatch.style.background = zone.color;
      }
      if (climateResetBtn) {
        climateResetBtn.classList.toggle('is-hidden', !lockedClimateId);
      }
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
    // Interactive Relief Legend (zero layout shift + pure isolation)
    // ========================================================================
    const defaultReliefPrompt = 'Klik op een hoogteklasse om alleen die gebergten of laagvlakten op de Bosatlas-kaart uit te lichten.';

    function setReliefFocus(zoneId) {
      if (!zoneId) {
        svgEl.classList.remove('has-relief-focus');
        svgEl.querySelectorAll('.relief-zone-group').forEach((g) => g.classList.remove('is-zone-focused'));
        if (reliefLegendInfo) reliefLegendInfo.textContent = defaultReliefPrompt;
        if (reliefDetailSwatch) reliefDetailSwatch.style.background = '#D29250';
        if (reliefResetBtn) reliefResetBtn.classList.add('is-hidden');
        return;
      }
      const zone = RELIEF_ZONES.find((z) => z.id === zoneId);
      svgEl.classList.add('has-relief-focus');
      svgEl.querySelectorAll('.relief-zone-group').forEach((g) => {
        g.classList.toggle('is-zone-focused', g.dataset.reliefZone === zoneId);
      });
      if (reliefLegendInfo && zone) {
        reliefLegendInfo.textContent = `${zone.name} (${zone.code}): ${zone.info}`;
      }
      if (reliefDetailSwatch && zone) {
        reliefDetailSwatch.style.background = zone.color;
      }
      if (reliefResetBtn) {
        reliefResetBtn.classList.toggle('is-hidden', !lockedReliefId);
      }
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
      reliefLegendGrid.innerHTML = RELIEF_ZONES.map((z) => `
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
    // Smooth SVG ViewBox Zoom & Continent Selection
    // ========================================================================
    function animateViewBox(targetBox, duration = 640) {
      if (zoomRaf) cancelAnimationFrame(zoomRaf);
      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        currentViewBox = [...targetBox];
        svgEl.setAttribute('viewBox', currentViewBox.join(' '));
        return;
      }

      const startBox = [...currentViewBox];
      const startTime = performance.now();

      function tick(now) {
        const p = Math.min(1, (now - startTime) / duration);
        const k = easeOutCubic(p);
        currentViewBox = startBox.map((s, i) => s + (targetBox[i] - s) * k);
        svgEl.setAttribute('viewBox', currentViewBox.map((n) => n.toFixed(1)).join(' '));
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

      const matchingModels = continentId === 'all'
        ? models
        : models.filter((m) => m.continents.includes(continentId));

      svgEl.querySelectorAll('.map-pin-group').forEach((pin) => {
        const mId = pin.dataset.modelId;
        const match = matchingModels.some((m) => m.id === mId);
        pin.classList.toggle('is-highlighted', match && continentId !== 'all');
        pin.style.opacity = match ? '1' : '0.35';
      });

      drawerEl.innerHTML = `
        <div>
          <div class="drawer-region-kicker">${continentId === 'all' ? `Wereldkaart · ${models.length} modellen` : `${matchingModels.length} relevante 3D-modellen`}</div>
          <h3 class="drawer-region-title">${continent.name}</h3>
          <p class="drawer-region-desc">${continent.description}</p>
        </div>
        <div class="drawer-model-list">
          ${matchingModels.map((m) => `
            <button type="button" class="drawer-model-item" data-open-model="${m.id}">
              <img class="drawer-thumb" src="${m.previewImage}" alt="${m.title}" loading="lazy" />
              <div class="drawer-item-body">
                <div class="drawer-item-title">${m.title}${m.workInProgress ? ' <span class="drawer-wip-tag">Work in progress</span>' : ''}</div>
                <div class="drawer-item-meta">${m.theme} · ${m.difficulty}</div>
              </div>
              <span class="drawer-item-arrow" aria-hidden="true">→</span>
            </button>
          `).join('')}
        </div>
      `;

      drawerEl.querySelectorAll('[data-open-model]').forEach((btn) => {
        btn.addEventListener('click', () => onOpenModel(btn.dataset.openModel));
      });
    }

    tabsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-continent]');
      if (btn) selectContinent(btn.dataset.continent);
    });

    svgEl.querySelectorAll('.map-continent-group').forEach((g) => {
      const activate = () => {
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

    if (resetBtn) {
      resetBtn.addEventListener('click', () => selectContinent('all'));
    }

    // Toggleable map layers (Reliëf & Klimaatzones zijn onderling exclusief; Plaatgrenzen combineert met beide)
    function setLayerActive(layerName, active) {
      const btn = document.querySelector(`[data-map-layer="${layerName}"]`);
      if (btn) {
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      }
      const group = svgEl.querySelector(`[data-layer-group="${layerName}"]`);
      if (group) group.classList.toggle('is-layer-hidden', !active);

      if (layerName === 'climate' && climateLegendPanel) {
        climateLegendPanel.classList.toggle('is-hidden', !active);
        if (!active) {
          lockedClimateId = null;
          setClimateFocus(null);
          if (climateLegendGrid) {
            climateLegendGrid.querySelectorAll('.climate-legend-item').forEach((b) => b.classList.remove('is-active'));
          }
        }
      }

      if (layerName === 'plates') {
        svgEl.classList.toggle('has-plates-active', active);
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
    }

    layerButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const layerName = btn.dataset.mapLayer;
        const nextActive = !btn.classList.contains('is-active');
        if (nextActive && layerName === 'climate') {
          setLayerActive('relief', false);
        } else if (nextActive && layerName === 'relief') {
          setLayerActive('climate', false);
        }
        setLayerActive(layerName, nextActive);
      });
    });

    setLayerActive('relief', true);
    setLayerActive('plates', true);
    setLayerActive('climate', false);
    selectContinent('all');
  }

  return { init };
})();
