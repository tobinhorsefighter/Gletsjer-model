/* ==========================================================================
   GeoAtlas — Interactive Cartographic World Map (Continent Navigation)
   Real geographic [lon, lat] coastlines projected to 1000x500 equirectangular
   Includes realistic Köppen climate zones clipped to landmasses + interactive legend
   ========================================================================== */

window.GeoWorldMap = (function () {
  'use strict';

  function proj(lon, lat) {
    const x = ((lon + 180) / 360) * 1000;
    const y = ((90 - lat) / 180) * 500;
    return [x, y];
  }

  function polyToPath(coords) {
    return coords
      .map(([lon, lat], i) => {
        const [x, y] = proj(lon, lat);
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ') + ' Z';
  }

  function lineToPath(coords) {
    return coords
      .map(([lon, lat], i) => {
        const [x, y] = proj(lon, lat);
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }

  // Realistic geographic [lon, lat] continent & major island polygons
  const CONTINENT_GEO = {
    'noord-amerika': [
      [
        [-168, 65.5], [-164, 68.5], [-156, 71.2], [-141, 69.8], [-130, 69.5], [-122, 69.0],
        [-110, 68.2], [-96, 68.8], [-88, 66.5], [-92, 62.5], [-94, 59.0], [-88, 56.5],
        [-81, 55.2], [-79, 51.5], [-77, 56.0], [-78, 62.0], [-70, 60.5], [-64, 58.5],
        [-56, 52.5], [-60, 49.8], [-66, 49.0], [-64, 46.5], [-60, 45.8], [-66, 44.5],
        [-70, 42.0], [-74, 40.5], [-75.5, 37.0], [-76, 35.0], [-81, 31.2], [-80, 25.5],
        [-82, 26.5], [-83, 29.8], [-88, 30.2], [-90, 29.2], [-95, 29.5], [-97.2, 26.0],
        [-97.5, 22.0], [-95.5, 18.8], [-91.5, 18.6], [-90.2, 21.2], [-87, 21.4], [-88, 18.2],
        [-88.5, 15.8], [-84, 15.2], [-83.5, 11.2], [-80, 9.2], [-77.5, 8.2], [-78.5, 7.6],
        [-82.5, 8.4], [-85.5, 10.5], [-88, 13.2], [-92.2, 14.5], [-96.5, 15.8], [-102, 18.0],
        [-105.5, 20.5], [-107.5, 24.5], [-110.5, 27.5], [-114, 31.4], [-112.5, 27.5],
        [-110, 23.0], [-111.5, 24.5], [-114.5, 28.0], [-117, 32.5], [-120.5, 34.5],
        [-122.5, 38.0], [-124.4, 41.5], [-124.2, 46.2], [-124.6, 48.4], [-128, 51.5],
        [-132, 55.0], [-136, 58.2], [-141, 60.0], [-148, 60.8], [-152, 59.5], [-158, 56.2],
        [-163, 55.0], [-161, 58.5], [-166, 60.2], [-165, 62.8], [-162, 64.5]
      ],
      // Greenland
      [
        [-52, 60.0], [-44, 59.8], [-40, 64.5], [-34, 67.8], [-23, 70.5], [-18, 76.5],
        [-16, 81.2], [-30, 83.2], [-46, 82.4], [-60, 81.2], [-70, 77.5], [-62, 74.5],
        [-55, 71.0], [-53, 66.5]
      ],
      // Baffin Island
      [[-80, 72.5], [-72, 70.5], [-63, 66.5], [-65, 62.5], [-72, 63.5], [-76, 66.5], [-82, 70.0]],
      // Newfoundland
      [[-59, 47.6], [-55.5, 51.4], [-52.8, 47.2], [-56, 46.8]],
      // Cuba
      [[-84.8, 22.0], [-81, 23.1], [-77, 21.5], [-74.2, 20.1], [-77.5, 19.9], [-81.5, 22.2]]
    ],

    'zuid-amerika': [
      [
        [-78, 8.8], [-75.5, 10.8], [-72, 11.8], [-68, 10.6], [-62, 10.4], [-58, 6.8],
        [-52, 4.5], [-50, 1.5], [-48.5, -0.8], [-44, -2.5], [-38.5, -3.8], [-35, -6.0],
        [-34.8, -8.5], [-38.5, -13.0], [-39.5, -17.5], [-41, -22.5], [-44, -23.2],
        [-48.5, -26.5], [-50, -30.5], [-53.5, -34.2], [-57.5, -35.2], [-58, -38.5],
        [-62.5, -39.5], [-65, -42.5], [-67.5, -46.5], [-66.5, -49.5], [-68.5, -52.5],
        [-66, -54.8], [-69.5, -55.4], [-73.5, -52.5], [-75.2, -46.5], [-73.8, -41.5],
        [-72.8, -36.5], [-71.6, -30.0], [-70.5, -23.0], [-70.4, -18.4], [-74.5, -15.2],
        [-77.2, -12.0], [-81.2, -5.0], [-80, -2.2], [-80.5, 0.8], [-78.5, 3.8], [-77.8, 7.2]
      ]
    ],

    'europa': [
      [
        [-9.3, 38.8], [-9.2, 43.0], [-4.5, 43.4], [-1.8, 43.4], [-1.2, 46.2], [-4.6, 48.2],
        [-1.8, 49.4], [1.8, 51.0], [4.4, 52.2], [6.5, 53.5], [8.6, 54.0], [8.2, 57.0],
        [10.5, 57.6], [10.2, 54.6], [13.5, 54.2], [18.5, 54.6], [21.0, 56.5], [24.2, 57.8],
        [24.8, 59.5], [28.5, 60.2], [21.5, 61.5], [24.8, 65.5], [20.5, 63.8], [17.5, 60.5],
        [18.2, 59.0], [16.0, 56.2], [13.0, 55.4], [11.5, 58.6], [9.5, 59.0], [5.8, 58.6],
        [5.0, 61.5], [8.5, 63.5], [13.5, 66.5], [18.5, 69.5], [26.0, 71.0], [31.0, 70.0],
        [36.5, 68.5], [41.0, 66.5], [44.0, 67.5], [52.0, 68.2], [60.0, 68.5], [60.0, 56.0],
        [52.0, 48.5], [46.5, 46.0], [40.0, 45.2], [38.5, 47.0], [34.5, 46.2], [33.5, 44.6],
        [31.5, 46.4], [29.0, 45.0], [28.0, 42.0], [26.2, 40.6], [23.8, 38.0], [22.4, 36.6],
        [20.2, 39.5], [19.4, 41.8], [16.5, 43.5], [13.8, 45.6], [12.4, 44.5], [14.2, 42.4],
        [16.2, 41.8], [18.4, 40.2], [16.0, 38.0], [15.5, 39.8], [13.5, 41.2], [10.4, 43.8],
        [8.8, 44.4], [6.8, 43.2], [3.2, 42.4], [0.8, 40.8], [-0.4, 38.2], [-2.2, 36.8],
        [-5.6, 36.0], [-8.8, 37.0]
      ],
      [
        [-5.5, 50.1], [-3.0, 51.4], [-4.8, 52.0], [-3.2, 53.4], [-5.2, 55.8], [-5.8, 58.2],
        [-3.0, 58.6], [-2.0, 57.5], [-2.6, 56.0], [-0.8, 54.5], [1.6, 52.6], [1.3, 51.2],
        [-1.8, 50.6]
      ],
      [[-10.0, 51.8], [-9.8, 53.8], [-7.5, 55.2], [-5.6, 54.6], [-6.2, 52.2], [-8.4, 51.5]],
      [[-24.2, 65.5], [-21.5, 66.4], [-15.2, 66.2], [-13.6, 65.0], [-16.0, 63.6], [-22.6, 63.9]],
      [[12.5, 37.9], [15.6, 38.2], [15.1, 36.7], [13.2, 37.2]],
      [[8.2, 41.2], [9.7, 40.9], [9.5, 39.0], [8.4, 39.0]],
      [[8.6, 42.8], [9.5, 42.9], [9.3, 41.4], [8.7, 41.6]]
    ],

    'afrika': [
      [
        [-17.4, 14.7], [-16.2, 19.5], [-13.2, 27.6], [-9.6, 31.8], [-6.0, 35.8], [-1.0, 35.8],
        [3.2, 36.8], [10.4, 37.2], [11.2, 33.4], [15.5, 32.0], [20.2, 32.4], [25.2, 31.6],
        [32.4, 31.2], [34.2, 27.8], [37.2, 22.0], [39.5, 16.0], [43.2, 12.6], [45.0, 10.6],
        [51.2, 11.8], [48.8, 6.2], [44.2, 1.4], [40.8, -2.5], [39.6, -7.2], [40.6, -11.5],
        [40.4, -15.2], [35.2, -19.8], [35.4, -24.0], [32.8, -26.8], [30.8, -30.2], [27.5, -33.2],
        [22.4, -34.2], [18.4, -34.2], [17.4, -29.2], [14.5, -23.0], [12.0, -17.0], [13.2, -12.0],
        [12.2, -6.0], [9.2, -1.0], [9.5, 3.8], [6.2, 4.4], [2.4, 6.2], [-2.5, 4.9],
        [-7.6, 4.4], [-11.5, 6.8], [-14.0, 9.8], [-16.6, 12.5]
      ],
      [[49.3, -12.1], [50.4, -15.4], [49.2, -19.2], [47.0, -25.0], [44.2, -25.2], [43.6, -21.2], [46.2, -16.0]]
    ],

    'azie': [
      [
        [60.0, 68.5], [68.0, 72.5], [75.0, 72.0], [86.0, 73.5], [104.0, 77.4], [116.0, 73.5],
        [128.0, 73.0], [142.0, 72.4], [160.0, 69.8], [178.0, 66.2], [170.0, 60.5], [162.5, 56.5],
        [156.8, 51.0], [156.5, 57.5], [152.0, 60.5], [142.0, 59.2], [138.0, 55.2], [141.0, 51.5],
        [135.5, 44.5], [130.5, 42.2], [129.2, 35.2], [126.4, 34.8], [126.0, 38.0], [124.2, 39.8],
        [121.5, 39.0], [119.5, 40.5], [117.8, 38.8], [122.4, 37.2], [119.8, 35.2], [121.8, 31.2],
        [121.2, 28.0], [118.2, 24.4], [114.2, 22.3], [110.2, 20.4], [108.0, 21.4], [106.5, 19.2],
        [109.2, 12.8], [105.2, 8.8], [103.5, 11.2], [100.5, 13.4], [100.2, 9.2], [103.8, 1.4],
        [101.5, 3.2], [99.2, 7.8], [98.2, 13.5], [96.4, 16.5], [94.2, 16.2], [92.2, 21.5],
        [89.0, 22.0], [85.2, 19.6], [80.2, 13.0], [77.5, 8.1], [75.0, 12.5], [72.8, 19.0],
        [72.4, 21.8], [69.0, 22.4], [66.8, 24.8], [61.5, 25.2], [56.5, 27.0], [50.2, 29.8],
        [48.2, 29.4], [51.2, 25.6], [56.2, 26.0], [59.8, 22.4], [54.2, 17.0], [45.0, 12.8],
        [43.4, 12.8], [41.2, 17.5], [38.5, 22.5], [35.0, 28.8], [34.6, 31.2], [35.8, 36.2],
        [32.5, 36.2], [27.2, 37.2], [26.4, 40.2], [29.2, 41.2], [35.8, 42.0], [41.5, 41.6],
        [40.0, 45.2], [46.5, 46.0], [52.0, 48.5], [60.0, 56.0]
      ],
      [[141.0, 41.5], [145.2, 43.4], [143.2, 44.8], [141.4, 45.4], [140.2, 42.2]],
      [[130.6, 33.8], [134.8, 34.8], [138.2, 36.8], [140.8, 35.6], [141.8, 39.2], [140.4, 41.2], [139.0, 38.0], [135.4, 35.6], [131.0, 34.4]],
      [[129.8, 31.2], [131.6, 31.8], [131.2, 33.4], [129.6, 32.8]],
      [[79.8, 9.6], [81.8, 7.6], [80.6, 5.9], [79.8, 7.2]],
      [[120.2, 22.0], [121.6, 25.1], [121.9, 24.4], [120.8, 22.0]],
      [[120.0, 14.5], [121.0, 18.4], [122.4, 17.5], [123.5, 13.5], [121.0, 13.8]],
      [[122.0, 6.8], [125.5, 9.6], [126.4, 7.0], [124.2, 6.0]],
      [[95.4, 5.5], [99.6, 3.4], [104.5, -1.6], [105.8, -5.8], [103.6, -5.2], [99.0, 0.2], [95.6, 3.8]],
      [[105.6, -6.2], [110.8, -6.8], [114.4, -8.2], [113.8, -8.7], [107.2, -7.4]],
      [[109.2, 1.5], [115.2, 5.8], [118.8, 6.4], [118.4, 1.0], [116.2, -3.8], [111.5, -3.2], [109.6, -0.8]],
      [[119.2, -5.2], [121.4, -1.2], [125.0, 1.5], [122.2, -0.6], [122.8, -4.6], [120.2, -5.0]]
    ],

    'oceanie': [
      [
        [114.0, -22.2], [118.5, -20.2], [122.2, -17.8], [125.6, -14.2], [129.0, -14.8],
        [131.0, -12.0], [136.6, -12.4], [135.8, -15.2], [138.8, -17.0], [141.2, -15.2],
        [142.5, -10.8], [145.4, -15.4], [148.8, -20.2], [153.2, -26.5], [153.6, -28.8],
        [151.4, -33.8], [149.8, -37.5], [146.2, -38.8], [141.0, -38.0], [138.5, -35.2],
        [135.6, -34.8], [131.0, -31.8], [125.0, -33.4], [118.5, -35.0], [115.0, -34.2],
        [115.6, -31.8], [113.6, -25.8]
      ],
      [[144.8, -40.8], [148.2, -41.0], [147.6, -43.4], [145.6, -43.2]],
      [[131.0, -1.2], [136.5, -1.8], [141.0, -2.6], [147.5, -6.5], [150.6, -10.2], [147.2, -9.5], [142.8, -8.8], [138.2, -7.8], [133.5, -4.2]],
      [[172.8, -34.5], [175.6, -36.8], [178.4, -37.8], [176.8, -40.8], [175.0, -41.4], [173.8, -39.2], [174.6, -37.0]],
      [[172.8, -41.0], [174.0, -42.0], [171.2, -45.2], [168.4, -46.6], [166.6, -45.6], [169.8, -43.0]]
    ]
  };

  const ANTARCTICA_GEO = [
    [-180, -78], [-150, -77], [-120, -74], [-95, -73], [-75, -72], [-63, -64],
    [-58, -63.5], [-59, -68], [-42, -77], [-20, -74], [0, -70], [25, -70],
    [55, -67.5], [75, -69], [100, -66.5], [135, -66.5], [165, -71], [170, -77.5],
    [180, -78], [180, -90], [-180, -90]
  ];

  // ========================================================================
  // Realistic Köppen Climate Zones (clipped strictly to landmasses)
  // Ordered back-to-front so specific mountain/desert/Mediterranean zones overlay cleanly
  // ========================================================================
  const CLIMATE_ZONES = [
    {
      id: 'land',
      name: 'Landklimaat',
      code: 'D · Taiga & continentaal',
      color: '#438996',
      info: 'Koude winters (< −3 °C), warme tot milde zomers en grote temperatuurverschillen (Canada, Rusland, Scandinavië).',
      polys: [
        // Canada, Alaska & Northern USA
        [[-170, 66], [-50, 66], [-50, 41], [-72, 41], [-88, 39], [-104, 42], [-120, 48], [-132, 54], [-170, 56]],
        // Northern & Eastern Europe + Siberia + Manchuria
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
        // Western & Central Europe (incl. NL, UK, France, Germany, Poland, Balkans)
        [[-11, 60], [16, 60], [32, 52], [44, 48], [44, 41], [20, 41], [6, 44], [-11, 43]],
        // Eastern USA & Pacific Northwest
        [[-96, 41], [-68, 42], [-68, 24], [-96, 25]],
        [[-128, 52], [-119, 52], [-119, 39], [-128, 39]],
        // East China, Korea & Japan
        [[102, 39], [148, 44], [148, 21], [104, 21]],
        // SE South America (Uruguay / S-Brazil / Pampas)
        [[-64, -24], [-42, -22], [-42, -39], [-65, -39]],
        // SE Australia, Tasmania & New Zealand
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
        // Central & South America savannas
        [[-108, 24], [-72, 24], [-34, -2], [-34, -26], [-68, -26], [-78, -6], [-108, 12]],
        // Sub-Saharan Africa (Sahel south + East & Southern Africa) + Madagascar
        [[-18, 14], [46, 12], [52, -26], [30, -32], [12, -22], [-18, 4]],
        // India, Indochina & SE Asia monsoon/savanna
        [[68, 28], [112, 24], [112, 8], [72, 6]],
        // Northern & Eastern Australia savanna belt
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
        // Amazon Basin & Central America Caribbean coast
        [[-88, 16], [-76, 11], [-60, 8], [-46, 1], [-48, -9], [-64, -13], [-75, -10], [-80, 2], [-90, 12]],
        // Congo Basin & West African Guinea Coast
        [[-14, 9], [-2, 7], [10, 6], [29, 4], [30, -6], [16, -7], [8, 0], [-10, 4]],
        // East Madagascar
        [[47.5, -13], [51, -13], [50, -24], [46.5, -24]],
        // Malaysia, Indonesia, Philippines, Papua New Guinea, Sri Lanka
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
        // US Great Plains & Northern Mexico
        [[-116, 49], [-96, 49], [-95, 29], [-100, 19], [-112, 21], [-120, 38]],
        // Patagonia & NE Brazil Caatinga
        [[-74, -36], [-61, -37], [-64, -55], [-74, -54]],
        [[-44, -4], [-35, -4], [-37, -14], [-45, -12]],
        // Sahel Transition & Horn of Africa + Kalahari margin
        [[-18, 17.5], [52, 14], [52, 1], [36, 4], [20, 11], [-18, 12]],
        [[14, -18], [30, -18], [30, -33], [14, -33]],
        // Anatolia, Iran, Central Asian Steppe & Mongolia
        [[28, 49], [122, 48], [116, 36], [96, 32], [68, 25], [46, 31], [30, 36]],
        // Outback fringe Australia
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
        // Sahara & Arabian Desert & Thar
        [[-17.5, 31], [10, 33], [35, 32], [44, 34], [60, 26], [62, 16], [44, 12.5], [34, 15], [14, 15.5], [-17, 17]],
        [[60, 32], [74, 31], [73, 22], [60, 24]],
        // Central Asia (Kara-Kum / Taklamakan / Gobi)
        [[52, 44], [68, 44], [70, 36], [54, 36]],
        [[76, 43], [108, 44], [106, 37], [76, 37]],
        // SW USA & Baja / Sonora Desert
        [[-118, 37], [-104, 35], [-103, 24], [-114, 23], [-118, 31]],
        // Atacama & Peruvian Coastal Desert
        [[-81, -4], [-71, -15], [-68.5, -29], [-72, -30], [-76, -15], [-82, -5]],
        // Namib & Western Kalahari
        [[11.5, -17], [22, -21], [21, -31], [14, -31]],
        // Central & Western Australian Desert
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
        // Mediterranean Basin (Iberia, S-France, Italy, Greece, W-Turkey, Maghreb coast)
        [[-10, 42.5], [2, 43.5], [16, 43.5], [29, 41], [36, 37], [36, 32], [11, 32.5], [-10, 31]],
        // California Coast
        [[-125, 41], [-119, 40], [-116.5, 32], [-121, 32]],
        // Central Chile
        [[-74, -30], [-70.5, -30], [-71.5, -38], [-74.5, -38]],
        // South African Cape
        [[17.5, -31.5], [25, -32.5], [25, -35.5], [17.5, -35.5]],
        // SW & South Australia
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
        // Rocky Mountains spine
        [[-124, 56], [-116, 54], [-106, 40], [-109, 35], [-114, 42], [-122, 52]],
        // Andes spine
        [[-78, 5], [-74, -6], [-66.5, -18], [-67.5, -34], [-71.5, -49], [-74.5, -49], [-71.5, -33], [-71, -18], [-77, -6], [-79, 4]],
        // European Alps
        [[5.5, 46.8], [15.5, 47.6], [15.5, 45.6], [6.0, 44.6]],
        // Himalayas & Tibetan Plateau
        [[69, 38], [86, 37], [102, 34], [100, 27], [84, 27], [71, 33]],
        // Ethiopian Highlands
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
        // Arctic Alaska, Northern Canada, Baffin Island & Iceland
        [[-170, 74], [-60, 74], [-60, 62], [-96, 63], [-125, 67], [-170, 67]],
        [[-26, 68], [-12, 68], [-12, 62], [-26, 62]],
        // Coastal Greenland rim
        [[-72, 84], [-14, 84], [-14, 59], [-72, 59]],
        // Arctic Scandinavia & Northern Siberia coast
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
        // Interior Greenland ice sheet
        [[-52, 81.5], [-21, 80.5], [-26, 70], [-42, 62], [-49, 63], [-54, 72], [-61, 77]],
        // Antarctica
        [[-180, -62], [180, -62], [180, -90], [-180, -90]]
      ]
    }
  ];

  // Real-world geographic mountain chains (Reliëf layer)
  const RELIEF_LINES = [
    [[-148, 63], [-134, 59], [-124, 54], [-116, 49], [-111, 44], [-106, 39], [-105, 34]],
    [[-77, 4], [-78, -2], [-75, -10], [-69, -18], [-68, -27], [-70, -36], [-72, -46], [-71, -53]],
    [[6.5, 45.2], [10.5, 46.8], [15.5, 47.0], [22.0, 48.2], [25.5, 45.5]],
    [[73, 35], [78, 32], [84, 28.5], [91, 28], [97, 29.5]],
    [[40, 10], [36, 1], [35.5, -6], [34.5, -13]]
  ];

  // Real-world tectonic plate boundaries (Plaatgrenzen layer)
  const PLATE_BOUNDARIES = [
    {
      dashed: false,
      coords: [
        [-8, 78], [-18, 70], [-21, 64], [-28, 54], [-30, 42], [-42, 26], [-45, 14],
        [-32, 2], [-14, -4], [-13, -18], [-14, -34], [-8, -50], [2, -55]
      ]
    },
    {
      dashed: true,
      coords: [
        [-165, 54], [-148, 59], [-132, 54], [-125, 45], [-122, 37], [-115, 31],
        [-105, 20], [-92, 13], [-82, 6], [-81, -4], [-78, -12], [-72, -20],
        [-72, -32], [-75, -45]
      ]
    },
    {
      dashed: true,
      coords: [
        [163, 55], [150, 44], [142, 36], [136, 30], [126, 20], [126, 8],
        [120, -8], [105, -8], [95, 2]
      ]
    },
    {
      dashed: true,
      coords: [
        [128, -6], [145, -4], [160, -10], [176, -18], [178, -32], [173, -43], [165, -52]
      ]
    },
    {
      dashed: false,
      coords: [
        [-10, 36], [4, 37], [15, 39], [25, 36], [36, 37], [48, 35],
        [58, 28], [72, 34], [84, 28], [95, 26], [96, 12]
      ]
    }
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
    'klimaatzones': { lon: 18.0, lat: 0.5, dx: 7, dy: 3, anchor: 'start' }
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

    if (!container || !tabsEl || !drawerEl || !window.GEO_ATLAS_DATA) return;

    const { continents, models } = window.GEO_ATLAS_DATA;
    let activeContinentId = 'all';
    let currentViewBox = [0, 0, 1000, 500];
    let zoomRaf = null;
    let lockedClimateId = null;

    // Build continent tab strip
    tabsEl.innerHTML = continents.map((c) => `
      <button type="button" class="continent-tab ${c.id === 'all' ? 'is-active' : ''}"
              data-continent="${c.id}" role="tab" aria-selected="${c.id === 'all'}">
        ${c.id === 'all' ? 'Wereld' : c.name}
      </button>
    `).join('');

    // Graticule lines
    const graticuleLines = [];
    for (let lon = -150; lon <= 150; lon += 30) {
      const [x] = proj(lon, 0);
      graticuleLines.push(`<line x1="${x.toFixed(1)}" y1="0" x2="${x.toFixed(1)}" y2="500" />`);
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      const [, y] = proj(0, lat);
      const isEq = lat === 0;
      graticuleLines.push(
        `<line x1="0" y1="${y.toFixed(1)}" x2="1000" y2="${y.toFixed(1)}" ${isEq ? 'stroke="#C9B28A" opacity="0.48" stroke-dasharray="4 4"' : ''} />`
      );
    }

    // Collect all land paths for #land-clip AND crisp coastline outline above climate colors
    const allLandPathStrings = [];
    const continentGroups = Object.entries(CONTINENT_GEO).map(([id, polygons]) => {
      const meta = continents.find((c) => c.id === id);
      const label = meta ? meta.name : id;
      const dList = polygons.map((poly) => {
        const d = polyToPath(poly);
        allLandPathStrings.push(d);
        return d;
      });
      return `
        <g class="map-continent-group" data-continent="${id}" tabindex="0" role="button" aria-label="Zoom naar ${label}">
          ${dList.map((d) => `<path class="map-continent" data-continent="${id}" d="${d}" />`).join('')}
        </g>
      `;
    }).join('');

    const antarcticaPath = polyToPath(ANTARCTICA_GEO);
    allLandPathStrings.push(antarcticaPath);

    // Build land-clipped realistic climate zone SVG groups
    const climateLayerMarkup = CLIMATE_ZONES.map((z) => `
      <g class="climate-zone-group" data-climate-zone="${z.id}">
        ${z.polys.map((poly) => `<path d="${polyToPath(poly)}" fill="${z.color}" />`).join('')}
      </g>
    `).join('');

    const reliefPaths = RELIEF_LINES.map((line) => `<path d="${lineToPath(line)}" />`).join('');
    const platePaths = PLATE_BOUNDARIES.map(
      (b) => `<path d="${lineToPath(b.coords)}" ${b.dashed ? 'stroke-dasharray="4.5 2.8"' : ''} />`
    ).join('');

    const pinGroups = models.map((m) => {
      const pg = PIN_GEO[m.id] || { lon: 0, lat: 0, dx: 7, dy: 3, anchor: 'start' };
      const [px, py] = proj(pg.lon, pg.lat);
      const clusterClass = pg.hideWorldLabel ? 'is-cluster-label' : '';
      return `
        <g class="map-pin-group" data-model-id="${m.id}" tabindex="0" role="button" aria-label="Open 3D-model ${m.title}">
          <title>${m.title} (${m.region})</title>
          <circle class="map-pin-dot" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4.0" />
          <text class="map-pin-label ${clusterClass}" x="${(px + pg.dx).toFixed(1)}" y="${(py + pg.dy).toFixed(1)}" text-anchor="${pg.anchor}">${m.title}</text>
        </g>
      `;
    }).join('');

    container.innerHTML = `
      <svg class="world-svg" id="world-svg" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Interactieve wereldkaart per continent">
        <defs>
          <clipPath id="land-clip">
            ${allLandPathStrings.map((d) => `<path d="${d}" />`).join('')}
          </clipPath>
        </defs>

        <!-- Oceaan achtergrond -->
        <rect x="0" y="0" width="1000" height="500" fill="#132938" />

        <!-- Cartografisch graadnet -->
        <g stroke="#F6F4EE" stroke-width="0.55" opacity="0.12">
          ${graticuleLines.join('')}
        </g>

        <!-- Antarctica -->
        <path d="${antarcticaPath}" fill="#223B45" stroke="#8CA0A8" stroke-width="0.6" opacity="0.72" />

        <!-- Realistische klikbare continenten -->
        <g id="map-continents-layer">
          ${continentGroups}
        </g>

        <!-- Kaartlaag: Duidelijke Köppen-klimaatzones (strak geclipt op landmassa's) -->
        <g class="map-layer-group is-layer-hidden" data-layer-group="climate" pointer-events="none">
          <g clip-path="url(#land-clip)">
            <!-- Rustige basislaag (verdwijnt bij selectie van één klimaatzone zodat de wereldkaartkleur zichtbaar wordt) -->
            <rect class="climate-base-fill" x="0" y="0" width="1000" height="500" fill="#2A4C41" />
            ${climateLayerMarkup}
          </g>
          <!-- Subtiele kustlijn over de klimaatkleuren heen voor optimale scherpte -->
          <g fill="none" stroke="#122634" stroke-width="0.7" opacity="0.58">
            ${allLandPathStrings.map((d) => `<path d="${d}" />`).join('')}
          </g>
        </g>

        <!-- Kaartlaag: Topografische gebergteruggen / reliëf -->
        <g class="map-layer-group" data-layer-group="relief" fill="none" stroke="#E5D9C3" stroke-width="1.15" opacity="0.5" stroke-linecap="round" stroke-linejoin="round" pointer-events="none">
          ${reliefPaths}
        </g>

        <!-- Kaartlaag: Tektonische plaatgrenzen -->
        <g class="map-layer-group" data-layer-group="plates" fill="none" stroke="#C9B28A" stroke-width="1.25" opacity="0.78" stroke-linecap="round" stroke-linejoin="round" pointer-events="none">
          ${platePaths}
        </g>

        <!-- 3D-studielocaties -->
        <g id="map-pins-layer">
          ${pinGroups}
        </g>
      </svg>
    `;

    const svgEl = document.getElementById('world-svg');

    // Build interactive Climate Legend (shown when Klimaatzones layer is ON)
    const defaultLegendPrompt = 'Klik op een klimaatzone om alleen die zone op de wereldkaart te tonen.';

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
      // Display in logical geographic order from polar to tropical & mountain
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

      const matchingModels = continentId === 'all'
        ? models
        : models.filter((m) => m.continents.includes(continentId));

      svgEl.querySelectorAll('.map-pin-group').forEach((pin) => {
        const mId = pin.dataset.modelId;
        const match = matchingModels.some((m) => m.id === mId);
        pin.classList.toggle('is-highlighted', match && continentId !== 'all');
        pin.style.opacity = match ? '1' : '0.32';
      });

      drawerEl.innerHTML = `
        <div>
          <div class="drawer-region-kicker">${continentId === 'all' ? 'Wereldkaart · 8 modellen' : `${matchingModels.length} relevante 3D-modellen`}</div>
          <h3 class="drawer-region-title">${continent.name}</h3>
          <p class="drawer-region-desc">${continent.description}</p>
        </div>
        <div class="drawer-model-list">
          ${matchingModels.map((m) => `
            <button type="button" class="drawer-model-item" data-open-model="${m.id}">
              <img class="drawer-thumb" src="${m.previewImage}" alt="${m.title}" loading="lazy" />
              <div class="drawer-item-body">
                <div class="drawer-item-title">${m.title}</div>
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

    // Toggleable map layers (including dynamic Climate Legend visibility!)
    layerButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const layerName = btn.dataset.mapLayer;
        const nextActive = !btn.classList.contains('is-active');
        btn.classList.toggle('is-active', nextActive);
        btn.setAttribute('aria-pressed', String(nextActive));
        const group = svgEl.querySelector(`[data-layer-group="${layerName}"]`);
        if (group) group.classList.toggle('is-layer-hidden', !nextActive);

        if (layerName === 'climate' && climateLegendPanel) {
          climateLegendPanel.classList.toggle('is-hidden', !nextActive);
          if (!nextActive) {
            lockedClimateId = null;
            setClimateFocus(null);
            if (climateLegendGrid) {
              climateLegendGrid.querySelectorAll('.climate-legend-item').forEach((b) => b.classList.remove('is-active'));
            }
          }
        }
      });
    });

    selectContinent('all');
  }

  return { init };
})();
