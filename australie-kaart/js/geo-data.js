/**
 * ============================================================================
 * GEOJSON & THEMATISCHE DATA — Interactieve Kaart van Australië
 * 1 havo/vwo · Methode De Geo & De Bosatlas · Hoofdstuk 1: Australië
 * ============================================================================
 * Bevat echte WGS84 [lon, lat] GeoJSON-geometrie voor:
 *  - Australië (vasteland, Tasmanië, Kangaroo Island + noordelijke buureilanden)
 *  - Deelstaatgrenzen, rivieren (Murray, Darling, Fitzroy) & zoutmeren (Kati Thanda/Eyremeer)
 *  - 6 Thematische kaartlagen:
 *      1. Landschap & Reliëf (Outback met woestijnnamen, Scheidingsgebergte,
 *         Great Barrier Reef, natuurlandschap vs. ingericht landschap)
 *      2. Vegetatie & Natuurzones (7 Bosatlas-plantengroeizones)
 *      3. Neerslag (5 exacte De Geo-klassen in mm/jaar)
 *      4. Bevolkingsdichtheid & Steden (exacte De Geo-klassen & agglomeraties)
 *      5. Oorspronkelijke bevolking (beschermde gebieden van Aboriginals)
 *      6. Coördinatenraster (breedte-/lengtecirkels + Steenbokskeerkring 23,5° ZB)
 *  - 11 klikbare plekken & steden met eigen landschapsfoto
 *  - Oppervlaktegetrouwe GeoJSON-omtrekken van Nederland en West-Europa
 *  - 4 analysevragen voor het zijpaneel "Ontdek de kaart"
 */
window.AUS_THEMATIC_DATA = (function () {
  'use strict';

  // --------------------------------------------------------------------------
  // 1. KAARTPROJECTIE & KADER (ca. 10° ZB – 44° ZB en 113° OL – 154° OL)
  // --------------------------------------------------------------------------
  const MAP_BOUNDS = {
    lonMin: 110.0,
    lonMax: 157.5,
    latMax: -8.8,
    latMin: -45.0,
    refLat: -27.0,
    cosRef: Math.cos((27.0 * Math.PI) / 180),
    svgWidth: 1000,
    svgHeight: 856
  };

  // --------------------------------------------------------------------------
  // 2. GEOJSON: KUSTLIJN AUSTRALIË (WGS84 [lon, lat])
  // --------------------------------------------------------------------------
  const AUS_COASTLINE = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { id: 'mainland', name: 'Australië (vasteland)' },
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [152.90,-31.93],[151.65,-33.25],[151.49,-33.79],[151.12,-34.33],[150.95,-34.91],
            [150.65,-35.37],[150.43,-36.21],[150.12,-36.77],[150.02,-37.47],[149.84,-37.82],
            [149.40,-38.01],[147.83,-38.15],[147.38,-38.47],[146.67,-38.75],[146.27,-39.26],
            [146.07,-39.14],[145.78,-38.71],[145.50,-38.60],[144.52,-38.56],[143.87,-38.89],
            [143.66,-38.91],[143.02,-38.60],[142.11,-38.47],[141.54,-38.17],[140.22,-37.97],
            [139.60,-37.28],[139.37,-36.19],[138.78,-35.70],[138.21,-35.73],[138.38,-35.34],
            [138.33,-34.98],[138.19,-34.86],[137.78,-34.96],[137.52,-34.86],[137.27,-33.93],
            [137.10,-33.93],[136.83,-34.08],[135.96,-34.87],[135.63,-34.90],[135.08,-34.37],
            [134.79,-33.72],[134.16,-33.42],[133.78,-32.67],[133.36,-32.27],[133.13,-32.15],
            [132.29,-32.03],[131.77,-31.69],[131.41,-31.58],[129.12,-31.61],[127.17,-32.50],
            [125.39,-32.63],[124.84,-32.98],[124.21,-33.18],[123.61,-33.92],[123.23,-34.16],
            [120.16,-34.17],[119.64,-34.32],[118.93,-34.86],[118.55,-35.02],[117.77,-35.14],
            [116.30,-35.02],[115.22,-34.46],[114.99,-34.15],[115.03,-33.67],[115.47,-32.97],
            [115.47,-32.08],[115.37,-31.69],[114.98,-30.99],[114.89,-29.45],[114.01,-27.82],
            [113.84,-27.24],[113.22,-26.35],[113.23,-26.04],[113.70,-25.24],[113.46,-24.63],
            [113.47,-23.19],[113.57,-22.71],[114.12,-22.29],[114.12,-21.78],[114.21,-21.61],
            [115.17,-21.37],[115.49,-20.94],[116.23,-20.54],[117.55,-20.40],[118.35,-19.99],
            [120.32,-19.87],[120.78,-19.74],[121.25,-19.32],[121.50,-18.71],[121.87,-18.21],
            [121.97,-17.43],[122.16,-16.99],[123.25,-16.00],[124.29,-15.76],[124.77,-15.14],
            [125.14,-14.13],[125.64,-13.92],[126.13,-13.59],[126.61,-13.47],[127.21,-13.52],
            [128.67,-14.72],[128.91,-14.80],[129.22,-14.75],[129.60,-13.58],[130.63,-12.35],
            [130.60,-12.20],[130.15,-11.87],[130.11,-11.61],[130.50,-11.16],[130.97,-10.99],
            [132.64,-10.99],[133.18,-11.31],[134.58,-11.88],[136.12,-11.84],[136.33,-11.69],
            [136.60,-11.21],[136.75,-11.14],[136.88,-11.19],[137.03,-11.46],[137.08,-12.53],
            [136.84,-13.29],[137.08,-14.08],[136.82,-14.46],[136.30,-14.34],[136.09,-14.40],
            [135.85,-14.70],[135.93,-14.94],[136.37,-15.35],[137.87,-16.02],[138.62,-16.62],
            [138.83,-16.66],[139.34,-16.46],[139.82,-16.54],[139.95,-16.78],[139.91,-17.26],
            [140.21,-17.39],[140.60,-17.34],[140.82,-17.18],[141.39,-15.98],[141.44,-12.36],
            [141.84,-11.59],[141.99,-10.31],[142.10,-10.13],[142.29,-10.06],[142.49,-10.21],
            [142.71,-10.73],[143.07,-11.20],[143.18,-12.02],[143.65,-12.83],[143.71,-13.74],
            [145.24,-14.53],[145.49,-14.85],[145.59,-15.98],[146.10,-16.79],[146.13,-17.64],
            [146.47,-18.20],[146.51,-18.75],[147.82,-19.79],[148.69,-19.96],[149.13,-20.26],
            [149.52,-20.85],[149.71,-22.17],[149.91,-22.31],[150.79,-22.48],[150.99,-22.66],
            [151.27,-23.18],[151.82,-23.30],[152.21,-23.79],[152.21,-24.19],[152.34,-24.43],
            [153.09,-25.18],[153.11,-27.03],[153.55,-27.83],[153.64,-28.84],[153.23,-29.96],
            [153.06,-31.57],[152.90,-31.93]
          ]]
        }
      },
      {
        type: 'Feature',
        properties: { id: 'tasmania', name: 'Tasmanië' },
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [148.16,-39.97],[148.37,-40.08],[148.50,-40.29],[148.54,-41.61],[148.45,-41.92],
            [148.15,-42.38],[147.99,-42.83],[147.42,-43.44],[146.43,-43.76],[146.25,-43.77],
            [146.05,-43.62],[145.82,-43.21],[145.48,-42.86],[145.04,-42.20],[144.90,-41.82],
            [144.49,-41.17],[144.54,-40.70],[144.74,-40.51],[145.01,-40.46],[145.30,-40.54],
            [145.88,-40.89],[146.94,-40.93],[147.34,-40.77],[147.46,-40.59],[147.59,-40.20],
            [147.71,-40.06],[147.97,-39.96],[148.16,-39.97]
          ]]
        }
      },
      {
        type: 'Feature',
        properties: { id: 'kangaroo_island', name: 'Kangaroo Island' },
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [137.43,-35.65],[137.43,-35.81],[137.31,-35.91],[137.18,-35.91],
            [137.06,-35.81],[137.06,-35.65],[137.15,-35.59],[137.28,-35.57],[137.43,-35.65]
          ]]
        }
      }
    ]
  };

  const AUS_NEIGHBORS = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { name: 'Kleine Soenda-eilanden' },
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [122.92,-8.78],[122.45,-8.93],[120.33,-9.16],[120.29,-9.35],[120.73,-10.12],
            [120.68,-10.33],[120.40,-10.41],[119.24,-9.88],[118.78,-9.13],[116.55,-9.04],
            [116.02,-8.79],[122.92,-8.78]
          ]]
        }
      },
      {
        type: 'Feature',
        properties: { name: 'Timor' },
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [126.70,-8.77],[126.54,-8.95],[125.69,-9.18],[124.82,-9.96],[123.80,-10.43],
            [123.50,-10.39],[123.50,-9.77],[124.20,-8.98],[124.72,-8.75],[126.70,-8.77]
          ]]
        }
      },
      {
        type: 'Feature',
        properties: { name: 'Nieuw-Guinea (west)' },
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [143.93,-8.79],[143.68,-9.03],[142.71,-9.47],[142.05,-9.15],[140.79,-9.06],
            [140.39,-8.78],[143.93,-8.79]
          ]]
        }
      },
      {
        type: 'Feature',
        properties: { name: 'Papoea-Nieuw-Guinea' },
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [146.48,-8.77],[148.66,-8.76],[149.82,-9.26],[150.66,-8.77],[151.08,-8.76],
            [150.76,-9.40],[151.19,-10.78],[150.96,-10.91],[150.36,-10.91],[149.76,-10.60],
            [148.76,-10.40],[147.83,-10.02],[147.44,-9.79],[146.48,-8.77]
          ]]
        }
      }
    ]
  };

  // Deelstaatgrenzen van Australië
  const AUS_STATE_BORDERS = [
    [[129.0, -14.7], [129.0, -31.65]],
    [[129.0, -26.0], [141.0, -26.0]],
    [[138.0, -16.4], [138.0, -26.0]],
    [[141.0, -26.0], [141.0, -38.1]],
    [[141.0, -29.0], [149.0, -29.0], [151.5, -28.8], [153.55, -28.18]],
    [[141.0, -34.0], [142.3, -34.2], [144.8, -35.8], [146.9, -36.05], [148.2, -36.8], [149.98, -37.5]]
  ];

  const AUS_STATE_LABELS = [
    { abbr: 'WA',  name: 'West-Australië',   lon: 120.8, lat: -27.2 },
    { abbr: 'NT',  name: 'Noordelijk Terr.', lon: 133.4, lat: -19.2 },
    { abbr: 'SA',  name: 'Zuid-Australië',   lon: 134.8, lat: -30.1 },
    { abbr: 'QLD', name: 'Queensland',       lon: 143.8, lat: -22.2 },
    { abbr: 'NSW', name: 'New South Wales',  lon: 146.8, lat: -32.7 },
    { abbr: 'VIC', name: 'Victoria',         lon: 143.0, lat: -36.9 },
    { abbr: 'TAS', name: 'Tasmanië',         lon: 146.6, lat: -41.9 }
  ];

  // Grote rivieren & zoutmeren (zoals op de Bosatlas- en De Geo-kaarten)
  const AUS_WATERWAYS = {
    rivers: [
      {
        name: 'Murray',
        labelPos: [143.1, -35.2],
        coords: [
          [148.2, -36.45], [147.0, -36.05], [145.6, -35.85], [144.5, -35.65],
          [143.1, -34.85], [141.9, -34.12], [140.7, -34.15], [139.6, -34.05],
          [139.55, -34.95], [139.1, -35.55]
        ]
      },
      {
        name: 'Darling',
        labelPos: [145.0, -30.9],
        coords: [
          [151.4, -27.8], [149.8, -28.9], [148.4, -29.5], [146.9, -30.0],
          [145.5, -30.3], [144.1, -31.1], [142.8, -32.2], [142.1, -33.2],
          [141.9, -34.12]
        ]
      },
      {
        name: 'Fitzroy',
        labelPos: [124.8, -18.3],
        coords: [
          [126.7, -17.1], [125.9, -18.0], [124.8, -18.1], [123.6, -17.5]
        ]
      },
      {
        name: 'Ashburton',
        labelPos: null,
        coords: [
          [118.2, -23.4], [116.6, -22.8], [115.2, -21.9], [114.9, -21.7]
        ]
      }
    ],
    lakes: [
      {
        name: 'Kati Thanda / Eyremeer',
        shortLabel: 'Eyremeer',
        labelPos: [137.4, -27.5],
        coords: [
          [137.15, -27.95], [137.65, -28.05], [137.88, -28.65],
          [137.65, -29.25], [137.22, -29.45], [136.98, -29.10],
          [137.05, -28.45], [137.15, -27.95]
        ]
      },
      {
        name: 'Torrensmeer',
        shortLabel: null,
        labelPos: null,
        coords: [
          [137.55, -30.35], [137.85, -30.40], [138.02, -31.35],
          [137.88, -31.90], [137.60, -31.70], [137.50, -30.85], [137.55, -30.35]
        ]
      },
      {
        name: 'Gairdnermeer',
        shortLabel: null,
        labelPos: null,
        coords: [
          [135.45, -31.25], [136.15, -31.20], [136.35, -31.85],
          [135.95, -32.20], [135.40, -31.85], [135.45, -31.25]
        ]
      }
    ]
  };

  // --------------------------------------------------------------------------
  // 3. LAAG 1: LANDSCHAP & RELIËF (Outback met woestijnnamen, Scheidingsgebergte,
  //    Great Barrier Reef, natuurlandschap vs. ingericht landschap)
  // --------------------------------------------------------------------------
  const LANDSCAPE_ZONES = {
    savanne: {
      type: 'Polygon',
      coordinates: [[
        [119.5, -18.5], [122.0, -13.0], [131.0, -10.5], [138.0, -10.5],
        [143.5, -9.8],  [146.2, -16.0], [148.5, -20.5], [145.5, -21.8],
        [141.0, -20.5], [136.5, -19.2], [131.5, -18.8], [126.5, -19.2],
        [121.5, -19.6], [119.5, -18.5]
      ]]
    },
    regenwoud: {
      type: 'Polygon',
      coordinates: [[
        [144.3, -14.2], [146.6, -15.2], [147.8, -18.8], [149.4, -20.8],
        [148.2, -21.2], [146.1, -18.8], [145.0, -16.8], [144.0, -14.8],
        [144.3, -14.2]
      ]]
    },
    outback: {
      type: 'Polygon',
      coordinates: [[
        [113.0, -21.0], [120.5, -19.4], [127.0, -18.8], [133.5, -18.5],
        [140.5, -19.6], [145.2, -21.5], [145.8, -25.8], [144.8, -30.5],
        [142.2, -33.2], [138.8, -33.0], [135.2, -32.8], [131.0, -32.2],
        [125.0, -33.5], [120.5, -32.8], [118.2, -30.5], [115.6, -28.0],
        [113.0, -25.8], [113.0, -21.0]
      ]]
    },
    ingerichtPolygons: [
      {
        id: 'ingericht-oost-zuidoost',
        name: 'Ingericht landschap: kuststeden & Murray-Darling landbouw',
        coords: [
          [154.2, -23.5], [154.2, -33.8], [150.5, -39.6], [141.0, -39.2],
          [137.4, -36.6], [136.5, -34.2], [138.8, -32.8], [141.8, -33.4],
          [144.5, -31.8], [146.6, -29.2], [148.6, -26.2], [150.2, -23.8],
          [154.2, -23.5]
        ]
      },
      {
        id: 'ingericht-zuidwest',
        name: 'Ingericht landschap: Perth & Wheatbelt (graanakkers)',
        coords: [
          [114.2, -28.6], [117.2, -29.6], [120.8, -33.0], [122.4, -34.8],
          [114.5, -35.6], [114.2, -28.6]
        ]
      },
      {
        id: 'ingericht-tasmanie',
        name: 'Ingericht landschap: landbouw & steden (oostelijk Tasmanië)',
        coords: [
          [146.5, -40.2], [149.0, -40.2], [148.6, -43.6], [146.8, -43.5],
          [146.4, -41.7], [146.5, -40.2]
        ]
      },
      {
        id: 'ingericht-pilbara',
        name: 'Ingericht landschap: mijnbouwregio Pilbara (ijzererts)',
        coords: [
          [116.1, -20.2], [120.2, -20.2], [120.6, -22.6], [118.4, -23.6],
          [116.2, -22.8], [115.6, -21.2], [116.1, -20.2]
        ]
      }
    ],
    dividingRangePolygon: [
      [144.1, -14.8], [145.6, -15.4], [146.2, -17.6], [147.6, -19.9],
      [149.2, -21.8], [150.8, -24.0], [152.2, -26.8], [152.6, -29.6],
      [151.6, -32.4], [150.6, -35.0], [149.6, -37.2], [147.2, -37.8],
      [144.6, -37.5], [142.4, -37.4], [142.3, -36.7], [145.2, -36.4],
      [147.6, -35.8], [148.9, -34.2], [149.6, -31.8], [150.4, -29.2],
      [149.6, -26.5], [148.0, -24.2], [146.5, -21.5], [145.0, -18.5],
      [143.8, -16.0], [144.1, -14.8]
    ],
    dividingRangePeaks: [
      [145.1, -16.8], [146.3, -19.2], [148.0, -21.6], [149.6, -24.2],
      [151.2, -26.8], [151.6, -29.2], [150.7, -31.8], [149.9, -34.0],
      [148.3, -36.45], // Mount Kosciuszko (2.228 m)
      [146.2, -37.1], [143.6, -37.1]
    ],
    greatBarrierReef: {
      outerBand: [
        [143.1, -10.8], [144.0, -11.4], [144.7, -13.0], [145.9, -14.5],
        [146.6, -16.4], [147.5, -18.0], [149.4, -19.3], [151.2, -20.8],
        [152.8, -22.4], [153.2, -23.9], [152.5, -24.3], [151.6, -22.8],
        [150.0, -21.2], [148.5, -19.7], [146.7, -18.3], [145.9, -16.6],
        [145.2, -14.8], [143.9, -13.3], [143.3, -11.6], [142.8, -10.9],
        [143.1, -10.8]
      ],
      reefClusters: [
        [143.6, -11.5], [144.1, -12.6], [144.8, -13.8], [145.7, -15.1],
        [146.2, -16.3], [146.7, -17.3], [147.3, -18.3], [148.4, -19.1],
        [149.5, -19.9], [150.5, -20.8], [151.5, -21.7], [152.3, -22.7],
        [152.6, -23.6]
      ]
    }
  };

  // --------------------------------------------------------------------------
  // 4. LAAG 2 (NIEUW): VEGETATIE & NATUURZONES — Geïnspireerd op De Bosatlas
  //    7 herkenbare plantengroeizones met kleur én subtiele textuurpatronen
  // --------------------------------------------------------------------------
  const VEGETATION_CLASSES = [
    { id: 'tropisch-regenwoud', label: 'Tropisch regenwoud',          desc: 'Noordoostkust rond Cairns & Kaap York',   color: '#146B3A', swatchClass: '' },
    { id: 'gematigd-bos',       label: 'Gematigd loof- & gemengd bos',desc: 'Oost- & zuidoostkust, Tasmanië',          color: '#299E89', swatchClass: '' },
    { id: 'tropische-savanne',  label: 'Tropische savanne & grasland',desc: 'Kimberley, Arnhemland, Kaap York, N-QLD', color: '#E9BD44', swatchClass: 'legend-veg-savanne' },
    { id: 'gematigd-grasland',  label: 'Gematigd grasland & savanne', desc: 'Westelijke Mulga, Murray-Darling',        color: '#B576AD', swatchClass: 'legend-veg-mulga' },
    { id: 'mediterraan',        label: 'Mediterraan bosland & struiken', desc: 'Rond Perth, Adelaide & W-Victoria',    color: '#E08C4A', swatchClass: 'legend-veg-med' },
    { id: 'droge-struiken',     label: 'Droge struiken',              desc: 'Pilbara, Oostelijke Mulga, Nullarbor',    color: '#F3D792', swatchClass: 'legend-veg-shrub' },
    { id: 'halfwoestijn',       label: '(Half)woestijn',              desc: 'Grote Zand-, Gibson-, Victoria- & Simpsonwoestijn', color: '#FDF5D9', swatchClass: '' }
  ];

  // Basis = (Half)woestijn (#FDF5D9), daarop liggen de overige 6 vegetatiezones
  const VEGETATION_ZONES = [
    // Droge struiken: Pilbara, Oostelijke Mulga, Nullarborvlakte, MacDonnell/Alice Springs
    {
      id: 'droge-struiken',
      fill: '#F3D792',
      pattern: 'url(#vegShrubsPat)',
      polygons: [
        // Westelijke kust + Pilbara + Oostelijke Mulga + Nullarborvlakte
        [
          [112.5, -20.0], [120.6, -19.8], [120.2, -23.0], [118.4, -24.5],
          [121.8, -26.4], [122.4, -29.8], [126.2, -29.8], [131.5, -30.3],
          [134.8, -31.8], [132.0, -33.5], [123.5, -34.5], [118.5, -32.2],
          [114.2, -29.0], [112.5, -25.8], [112.5, -20.0]
        ],
        // Centraal-Australië (MacDonnell-gebergte / rond Alice Springs)
        [
          [128.4, -23.2], [131.8, -21.8], [135.8, -22.2], [136.4, -24.6],
          [133.6, -26.4], [129.6, -26.0], [127.8, -24.5], [128.4, -23.2]
        ]
      ]
    },
    // Tropische savanne & grasland (Kimberley, Arnhemland, Carpentaria, Kaap York, binnenland QLD)
    {
      id: 'tropische-savanne',
      fill: '#E9BD44',
      pattern: 'url(#vegSavannaPat)',
      polygons: [
        [
          [119.8, -19.8], [122.0, -13.0], [131.0, -10.2], [138.0, -10.2],
          [143.6, -9.6],  [146.4, -15.5], [150.2, -21.0], [153.2, -25.5],
          [149.8, -25.8], [145.4, -23.8], [141.6, -22.8], [139.0, -21.2],
          [136.6, -19.4], [131.8, -18.2], [126.8, -18.8], [122.0, -19.8],
          [119.8, -19.8]
        ]
      ]
    },
    // Gematigd grasland & savanne (Westelijke Mulga, Darling- & Murray-bekken — paars-lila op Bosatlas)
    {
      id: 'gematigd-grasland',
      fill: '#B576AD',
      pattern: 'url(#vegTempGrassPat)',
      polygons: [
        [
          [143.2, -23.8], [148.8, -24.5], [151.6, -27.2], [151.0, -30.5],
          [148.6, -33.2], [146.2, -35.8], [143.2, -36.8], [141.6, -34.2],
          [141.8, -30.8], [143.0, -28.8], [141.8, -26.0], [143.2, -23.8]
        ]
      ]
    },
    // Mediterraan bosland & struiken (ZW-Australië rond Perth, Spencergolf/Adelaide & West-Victoria)
    {
      id: 'mediterraan',
      fill: '#E08C4A',
      pattern: 'url(#vegMedPat)',
      polygons: [
        // Zuidwest-Australië (Perth & Wheatbelt)
        [
          [113.8, -28.2], [116.8, -29.0], [121.2, -31.8], [124.2, -33.5],
          [123.5, -34.8], [114.2, -35.6], [113.8, -28.2]
        ],
        // Zuid-Australië (Eyre Peninsula, Spencergolf, Adelaide) & West-Victoria
        [
          [134.0, -32.8], [137.4, -33.0], [140.4, -33.2], [142.8, -35.0],
          [143.8, -37.2], [141.8, -38.8], [138.2, -37.6], [134.8, -35.5],
          [134.0, -32.8]
        ]
      ]
    },
    // Gematigd loof- en gemengd bos (oost- & zuidoostkust van Brisbane via Sydney/Canberra tot Melbourne + Tasmanië)
    {
      id: 'gematigd-bos',
      fill: '#299E89',
      pattern: null,
      polygons: [
        // Oost- & zuidoostkust
        [
          [151.4, -24.6], [154.2, -25.0], [154.0, -34.0], [150.4, -39.5],
          [142.4, -39.4], [142.2, -37.6], [144.8, -37.2], [146.8, -35.6],
          [148.6, -33.0], [150.6, -30.0], [151.6, -27.2], [151.4, -24.6]
        ],
        // Heel Tasmanië
        [
          [144.0, -39.8], [149.0, -39.8], [149.0, -44.2], [144.0, -44.2], [144.0, -39.8]
        ]
      ]
    },
    // Tropisch regenwoud (smalle donkergroene strook langs NO-kust bij Cairns & noordpunt Kaap York)
    {
      id: 'tropisch-regenwoud',
      fill: '#146B3A',
      pattern: null,
      polygons: [
        [
          [144.8, -14.8], [146.5, -15.4], [147.2, -18.5], [146.2, -19.0],
          [145.3, -17.0], [144.6, -15.4], [144.8, -14.8]
        ],
        [
          [142.1, -10.0], [143.3, -10.8], [143.6, -13.2], [142.7, -13.0],
          [142.2, -11.4], [142.1, -10.0]
        ]
      ]
    }
  ];

  // Bosatlas-labels op de vegetatielaag
  const VEGETATION_LABELS = [
    { text: 'Grote Zandwoestijn',    lon: 123.6, lat: -20.8 },
    { text: 'Tanamiwoestijn',        lon: 130.6, lat: -19.8 },
    { text: 'Gibsonwoestijn',        lon: 125.2, lat: -24.6 },
    { text: 'Grote Victoriawoestijn',lon: 128.4, lat: -28.8 },
    { text: 'Simpsonwoestijn',       lon: 137.4, lat: -25.4 },
    { text: 'Nullarborvlakte',       lon: 128.5, lat: -31.2 },
    { text: 'Kimberley-plateau',     lon: 126.2, lat: -15.8 },
    { text: 'Arnhemland',            lon: 134.0, lat: -13.1 },
    { text: 'Kaap York',             lon: 142.6, lat: -13.4 },
    { text: 'Westelijke Mulga',      lon: 145.6, lat: -26.8 },
    { text: 'Oostelijke Mulga',      lon: 117.8, lat: -26.2 }
  ];

  // --------------------------------------------------------------------------
  // 5. LAAG 3: NEERSLAG (mm per jaar — exacte De Geo klassen & kaartbeeld!)
  //    Let op: < 250 mm (warm geel) ligt in de droge kern zuidelijk van de
  //    Steenbokskeerkring (Grote Victoriawoestijn -> Eyremeer), omringd door
  //    250–500 mm (roomgeel) en 3 steeds diepere blauwtinten!
  // --------------------------------------------------------------------------
  const RAINFALL_CLASSES = [
    { id: 'r1', label: 'minder dan 250 mm', desc: 'Zeer droog (woestijnkern)',   color: '#FCE97E' },
    { id: 'r2', label: '250 – 500 mm',      desc: 'Droog (steppe & randwoestijn)',color: '#FEF9D6' },
    { id: 'r3', label: '500 – 1.000 mm',    desc: 'Matig nat',                   color: '#C9E6F7' },
    { id: 'r4', label: '1.000 – 1.500 mm',  desc: 'Nat (moesson / kustregen)',   color: '#6FBCEB' },
    { id: 'r5', label: '1.500 mm of meer',  desc: 'Zeer nat (tropisch / west-Tasmanië)', color: '#1D7EC2' }
  ];

  // Basislaag = 250 – 500 mm (#FEF9D6), daarboven de kurkdroge <250 mm kern én de 3 natte kustklassen!
  const RAINFALL_POLYGONS = [
    // Zeer droge kern (< 250 mm): van midden-WA door Grote Victoriawoestijn tot Kati Thanda / Eyremeer
    {
      level: 'r1',
      color: '#FCE97E',
      polygons: [
        [
          [115.2, -24.4], [119.5, -24.8], [125.0, -24.8], [130.5, -24.4],
          [134.8, -23.4], [138.6, -24.0], [141.6, -26.2], [142.2, -29.2],
          [139.6, -31.2], [135.8, -31.0], [131.0, -30.5], [126.2, -31.4],
          [121.8, -30.6], [118.2, -29.2], [115.4, -27.2], [115.2, -24.4]
        ]
      ]
    },
    // 500 – 1.000 mm (noorden, brede oost-/zuidoostkust, Adelaide-heuvels, ZW-punt bij Perth, Tasmanië)
    {
      level: 'r3',
      color: '#C9E6F7',
      polygons: [
        // Noord + hele oostkust + Victoria + Adelaide + Tasmanië
        [
          [119.5, -18.5], [126.5, -18.2], [133.5, -18.0], [139.5, -18.8],
          [143.8, -20.5], [146.8, -23.2], [148.6, -26.8], [148.2, -31.2],
          [146.2, -34.2], [142.8, -35.8], [139.6, -36.2], [138.4, -34.5],
          [137.4, -36.5], [139.5, -39.5], [144.0, -44.6], [156.0, -44.6],
          [156.0, -9.0],  [119.5, -9.0],  [119.5, -18.5]
        ],
        // Zuidwestkust rond Perth
        [
          [114.2, -30.2], [116.8, -31.6], [119.4, -33.8], [121.0, -34.8],
          [114.2, -35.8], [114.2, -30.2]
        ]
      ]
    },
    // 1.000 – 1.500 mm (noordkust Darwin/Arnhem, Kaap York, smalle oostkust langs Cairns–Brisbane–Sydney, SW-punt, Tasmanië)
    {
      level: 'r4',
      color: '#6FBCEB',
      polygons: [
        // Noordkust (Kimberley-punt, Darwin/Arnhem)
        [
          [124.2, -15.2], [128.5, -14.8], [133.0, -14.0], [137.4, -14.2],
          [137.6, -9.5],  [124.2, -9.5],  [124.2, -15.2]
        ],
        // Kaap York + hele natte oostkust (Cairns -> Brisbane -> Sydney -> Gippsland)
        [
          [141.0, -15.6], [144.2, -16.0], [146.0, -18.8], [148.8, -21.2],
          [151.2, -24.4], [152.0, -27.6], [151.8, -31.4], [150.2, -34.6],
          [148.2, -37.2], [145.6, -38.4], [145.2, -39.6], [156.0, -39.6],
          [156.0, -9.5],  [141.0, -9.5],  [141.0, -15.6]
        ],
        // Uiterste zuidwestpunt onder Perth
        [
          [114.4, -33.2], [116.4, -34.0], [117.4, -35.4], [114.4, -35.6], [114.4, -33.2]
        ],
        // Westelijk & centraal Tasmanië
        [
          [144.0, -40.2], [147.2, -40.8], [146.9, -44.2], [144.0, -44.2], [144.0, -40.2]
        ]
      ]
    },
    // 1.500 mm of meer (noordpunt Kaap York, tropische regenwoudkust Cairns, Darwin/Tiwi, westkust Tasmanië)
    {
      level: 'r5',
      color: '#1D7EC2',
      polygons: [
        // Tiwi / noordpunt Darwin
        [
          [129.8, -12.8], [132.4, -12.1], [136.4, -12.2], [136.6, -10.4],
          [129.8, -10.4], [129.8, -12.8]
        ],
        // Noordpunt Kaap York + natte regenwoudkust bij Cairns
        [
          [141.6, -12.4], [143.6, -12.8], [145.8, -15.2], [146.8, -18.1],
          [145.6, -18.3], [144.9, -16.0], [142.8, -13.6], [141.6, -12.4]
        ],
        // Natte kuststrook Byron Bay / Sunshine Coast
        [
          [152.7, -26.8], [154.0, -26.8], [154.0, -30.2], [152.8, -30.1],
          [152.6, -28.4], [152.7, -26.8]
        ],
        // Ruige westkust van Tasmanië
        [
          [144.2, -41.0], [146.1, -41.4], [146.2, -43.8], [144.2, -43.8], [144.2, -41.0]
        ]
      ]
    }
  ];

  // --------------------------------------------------------------------------
  // 6. LAAG 4: BEVOLKINGSDICHTHEID & STEDEN — Exacte De Geo klassen & patroon!
  //    Hoog-contrast kleurenblindveilig magenta-paars zodat hij loepzuiver over
  //    Neerslag (geel-blauw) én Vegetatie heen te leggen is!
  // --------------------------------------------------------------------------
  const POPULATION_CLASSES = [
    { id: 'p1', label: 'minder dan 1 inw./km²', desc: 'Zeer dunbevolkt (Outback)',  color: '#F5F1F4', stroke: '#D5CBD2' },
    { id: 'p2', label: '1 – 10 inw./km²',       desc: 'Dunbevolkt (landbouw/kust)', color: '#DFB6CE', stroke: '#C68CB0' },
    { id: 'p3', label: '10 – 50 inw./km²',      desc: 'Matig bevolkt kustgebied',   color: '#B85590', stroke: '#973871' },
    { id: 'p4', label: '50 of meer inw./km²',   desc: 'Dichtbevolkt (agglomeraties)',color: '#6E144D', stroke: '#4E0B36' }
  ];

  const POPULATION_POLYGONS = [
    // 1 – 10 inw./km² (realistische uitlopers naar binnenland QLD, Murray-Darling, Adelaide, Wheatbelt, Darwin, Tasmanië)
    {
      level: 'p2',
      color: '#DFB6CE',
      polygons: [
        // Oost-, zuidoost- & zuidkust (van Cairns via binnenland QLD, Murray-Darling tot Adelaide/Eyre)
        [
          [144.2, -16.0], [147.8, -18.8], [151.6, -22.0], [154.4, -25.0],
          [154.4, -34.2], [150.6, -39.6], [140.6, -39.2], [137.0, -36.4],
          [135.2, -34.8], [136.4, -33.2], [139.2, -32.6], [141.4, -33.8],
          [143.8, -32.4], [145.6, -30.2], [147.0, -27.2], [145.4, -24.4],
          [142.8, -21.8], [141.0, -19.2], [143.6, -18.2], [144.2, -16.0]
        ],
        // Zuidwest-Australië (Perth & Wheatbelt uitlopers)
        [
          [114.2, -28.4], [116.8, -29.4], [119.8, -31.8], [122.0, -34.4],
          [114.2, -35.8], [114.2, -28.4]
        ],
        // Tasmanië (noord, oost & zuidoost)
        [
          [145.0, -40.4], [148.8, -40.4], [148.4, -43.7], [146.2, -43.5],
          [145.8, -41.5], [145.0, -40.4]
        ],
        // Rond Darwin (Top End)
        [
          [130.0, -11.8], [132.0, -12.0], [132.1, -13.6], [130.1, -13.4], [130.0, -11.8]
        ]
      ]
    },
    // 10 – 50 inw./km² (kustgordels Brisbane–Sydney–Canberra–Melbourne, Adelaide, Perth, N/ZO-Tasmanië)
    {
      level: 'p3',
      color: '#B85590',
      polygons: [
        [
          [151.9, -25.8], [154.0, -26.2], [154.0, -34.2], [150.8, -37.2],
          [148.8, -38.4], [145.4, -39.2], [142.6, -38.6], [142.8, -36.7],
          [145.6, -36.1], [147.8, -35.2], [149.0, -33.2], [150.9, -30.6],
          [151.4, -27.8], [151.9, -25.8]
        ],
        [
          [137.8, -34.0], [139.6, -34.2], [139.6, -36.0], [138.0, -35.9], [137.8, -34.0]
        ],
        [
          [114.8, -31.1], [116.8, -31.4], [116.7, -33.9], [114.8, -33.8], [114.8, -31.1]
        ],
        [
          [145.3, -16.4], [146.4, -16.8], [147.2, -19.3], [146.2, -19.5],
          [145.4, -17.8], [145.3, -16.4]
        ],
        [
          [146.6, -41.0], [147.9, -41.2], [147.9, -43.3], [146.8, -43.3], [146.6, -41.0]
        ]
      ]
    },
    // 50 of meer inw./km² (grootstedelijke agglomeraties)
    {
      level: 'p4',
      color: '#6E144D',
      polygons: [
        [[150.4, -32.7], [152.2, -32.7], [151.8, -34.8], [150.3, -34.7], [150.4, -32.7]],
        [[144.0, -37.2], [146.0, -37.3], [145.9, -38.6], [143.9, -38.5], [144.0, -37.2]],
        [[152.3, -26.5], [153.8, -26.6], [153.8, -28.4], [152.3, -28.3], [152.3, -26.5]],
        [[148.6, -34.9], [149.7, -34.9], [149.7, -35.7], [148.6, -35.7], [148.6, -34.9]],
        [[115.2, -31.5], [116.4, -31.5], [116.4, -32.6], [115.2, -32.6], [115.2, -31.5]],
        [[138.1, -34.5], [139.1, -34.5], [139.1, -35.4], [138.1, -35.4], [138.1, -34.5]]
      ]
    }
  ];

  // Steden voor de laag "Bevolkingsdichtheid & Steden" (alle 10 steden klikbaar!)
  const CITIES = [
    { id: 'sydney',        name: 'Sydney',        lon: 151.21, lat: -33.87, popM: 5.4,   popText: '5,4 mln', capital: false, r: 11.5, dx: 15,  dy: 4 },
    { id: 'melbourne',     name: 'Melbourne',     lon: 144.96, lat: -37.81, popM: 5.2,   popText: '5,2 mln', capital: false, r: 11.0, dx: -15, dy: 16, anchor: 'end' },
    { id: 'brisbane',      name: 'Brisbane',      lon: 153.03, lat: -27.47, popM: 2.7,   popText: '2,7 mln', capital: false, r: 9.2,  dx: -13, dy: 4,  anchor: 'end' },
    { id: 'perth',         name: 'Perth',         lon: 115.86, lat: -31.95, popM: 2.3,   popText: '2,3 mln', capital: false, r: 8.0,  dx: -13, dy: 4,  anchor: 'end' },
    { id: 'adelaide',      name: 'Adelaide',      lon: 138.60, lat: -34.93, popM: 1.4,   popText: '1,4 mln', capital: false, r: 6.8,  dx: -14, dy: 24, anchor: 'end' },
    { id: 'canberra',      name: 'Canberra',      lon: 149.13, lat: -35.28, popM: 0.47,  popText: '470.000', capital: true,  r: 6.0,  dx: -12, dy: -8, anchor: 'end' },
    { id: 'hobart',        name: 'Hobart',        lon: 147.33, lat: -42.88, popM: 0.25,  popText: '250.000', capital: false, r: 4.6,  dx: 10,  dy: 4 },
    { id: 'cairns',        name: 'Cairns',        lon: 145.77, lat: -16.92, popM: 0.16,  popText: '160.000', capital: false, r: 4.3,  dx: -10, dy: 4,  anchor: 'end' },
    { id: 'darwin',        name: 'Darwin',        lon: 130.84, lat: -12.46, popM: 0.15,  popText: '150.000', capital: false, r: 4.2,  dx: -9,  dy: -8, anchor: 'end' },
    { id: 'alice-springs', name: 'Alice Springs', lon: 133.88, lat: -23.70, popM: 0.026, popText: '26.000',  capital: false, r: 3.4,  dx: 10,  dy: 14 }
  ];

  // --------------------------------------------------------------------------
  // 7. LAAG 5 (NIEUW): OORSPRONKELIJKE BEVOLKING (ABORIGINALS)
  //    Beschermde gebieden & Native Title / Aboriginal Land Trusts (De Geo kaart 3)
  // --------------------------------------------------------------------------
  const ABORIGINAL_LANDS = [
    {
      id: 'arnhemland',
      name: 'Arnhemland & Tiwi',
      labelPos: [134.1, -13.2],
      coords: [
        [130.1, -11.3], [132.8, -10.9], [136.9, -11.1], [137.1, -14.5],
        [135.4, -14.8], [133.6, -14.5], [131.8, -13.9], [130.2, -13.5],
        [129.7, -12.2], [130.1, -11.3]
      ]
    },
    {
      id: 'central-apy',
      name: 'Centraal-Australië & APY',
      labelPos: [129.6, -26.1],
      coords: [
        [126.2, -21.2], [130.5, -19.8], [134.2, -20.4], [135.2, -22.2],
        [133.4, -22.8], [132.4, -24.6], [134.8, -26.0], [134.2, -28.0],
        [129.0, -28.4], [126.8, -27.2], [125.6, -24.4], [126.2, -21.2]
      ]
    },
    {
      id: 'kimberley',
      name: 'Kimberley & Grote Zandwoestijn',
      labelPos: [125.6, -17.0],
      coords: [
        [122.4, -16.8], [125.4, -13.8], [128.4, -14.4], [128.9, -17.8],
        [127.6, -20.2], [123.6, -20.4], [122.2, -18.5], [122.4, -16.8]
      ]
    },
    {
      id: 'cape-york',
      name: 'Kaap York',
      labelPos: [142.4, -13.1],
      coords: [
        [141.3, -12.2], [142.4, -10.0], [143.6, -12.4], [143.4, -15.4],
        [141.4, -15.8], [141.3, -12.2]
      ]
    },
    {
      id: 'maralinga-yalata',
      name: 'Maralinga / Yalata',
      labelPos: null,
      coords: [
        [129.0, -29.2], [132.6, -29.4], [132.8, -31.8], [129.0, -31.5], [129.0, -29.2]
      ]
    }
  ];

  // --------------------------------------------------------------------------
  // 8. 11 KLIKBARE PLEKKEN & STEDEN MET LANDSCHAPSFOTO EN UITGEBREIDE POP-UP
  // --------------------------------------------------------------------------
  const PLACE_MARKERS = [
    {
      id: 'sydney',
      isPrimary: true,
      name: 'Sydney',
      subtitle: 'Grootste stad van Australië (New South Wales)',
      badge: 'Miljoenenstad',
      lon: 151.21,
      lat: -33.87,
      coordText: '33,9° ZB · 151,2° OL',
      tropicNote: 'Ten zuiden van de Steenbokskeerkring (gematigd zeeklimaat)',
      population: 'ca. 5,4 miljoen inwoners',
      density: '± 440 inw./km² (binnenstad > 4.000 inw./km²)',
      landscapeType: 'ingericht',
      landscapeLabel: 'Vooral ingericht landschap',
      landscapeExplain: 'Dichtbebouwde havenstad met wolkenkrabbers, de Sydney Harbour Bridge, het Opera House, snelwegen en grote woonwijken. De mens heeft het kustlandschap hier sterk ingericht.',
      rainfallNote: '± 1.200 mm neerslag per jaar (natte oostkust door vochtige zeewind uit de Grote Oceaan).',
      extraFact: 'Ongeveer 1 op de 5 Australiërs woont in de regio Sydney!',
      photo: 'img/sydney.jpg',
      photoAlt: 'Luchtfoto van Sydney Harbour met de Sydney Harbour Bridge, het Opera House, wolkenkrabbers en havens',
      photoCaption: 'Sydney Harbour: brug, Opera House, hoogbouw en woonwijken langs de baai — duidelijk ingericht landschap.'
    },
    {
      id: 'canberra',
      isPrimary: true,
      name: 'Canberra',
      subtitle: 'Hoofdstad van Australië (Australian Capital Territory)',
      badge: 'Hoofdstad',
      lon: 149.13,
      lat: -35.28,
      coordText: '35,3° ZB · 149,1° OL',
      tropicNote: 'Ten zuiden van de Steenbokskeerkring (binnenlands, koelere winters)',
      population: 'ca. 470.000 inwoners',
      density: '± 580 inw./km² (stedelijk gebied)',
      landscapeType: 'ingericht',
      landscapeLabel: 'Vooral ingericht landschap',
      landscapeExplain: 'Speciaal op de tekentafel ontworpen regeringsstad met brede lanen, parken, overheidsgebouwen en het aangelegde Lake Burley Griffin.',
      rainfallNote: '± 630 mm neerslag per jaar (iets droger dan Sydney, omdat het achter de bergen ligt).',
      extraFact: 'Canberra werd in 1913 gekozen als compromis omdat Sydney en Melbourne ruzie hadden over wie hoofdstad mocht zijn.',
      photo: 'img/canberra.jpg',
      photoAlt: 'Overzichtsfoto van de geplande hoofdstad Canberra met rechte lanen, Lake Burley Griffin en het parlementsgebouw',
      photoCaption: 'Canberra vanuit de lucht: rechte lanen, het aangelegde Lake Burley Griffin en het parlementsgebouw — gepland ingericht landschap.'
    },
    {
      id: 'melbourne',
      isPrimary: true,
      name: 'Melbourne',
      subtitle: 'Tweede grootste stad van Australië (Victoria)',
      badge: 'Miljoenenstad',
      lon: 144.96,
      lat: -37.81,
      coordText: '37,8° ZB · 145,0° OL',
      tropicNote: 'Ten zuiden van de Steenbokskeerkring (gematigd zeeklimaat)',
      population: 'ca. 5,2 miljoen inwoners',
      density: '± 520 inw./km² (grootstedelijk gebied)',
      landscapeType: 'ingericht',
      landscapeLabel: 'Vooral ingericht landschap',
      landscapeExplain: 'Grote kustmetropool aan Port Phillip Bay met containerhavens, industrie, spoorwegen, uitgestrekte buitenwijken en omliggende landbouw.',
      rainfallNote: '± 650 mm neerslag per jaar, vrij gelijkmatig verdeeld over de seizoenen.',
      extraFact: 'Samen met Sydney en Brisbane woont meer dan de helft van heel Australië in de zuidoost- en oosthoek.',
      photo: 'img/melbourne.jpg',
      photoAlt: 'Skyline van Melbourne met moderne wolkenkrabbers, bruggen, trams en de Yarra-rivier richting Port Phillip Bay',
      photoCaption: 'Melbourne langs de Yarra-rivier: hoogbouw, bruggen, trambanen en druk stadsverkeer — sterk ingericht landschap.'
    },
    {
      id: 'perth',
      isPrimary: true,
      name: 'Perth',
      subtitle: 'Hoofdstad van West-Australië (Indische Oceaan)',
      badge: 'Zuidwestkust',
      lon: 115.86,
      lat: -31.95,
      coordText: '32,0° ZB · 115,9° OL',
      tropicNote: 'Ten zuiden van de Steenbokskeerkring (mediterraan klimaat)',
      population: 'ca. 2,3 miljoen inwoners',
      density: '± 360 inw./km² (stedelijk gebied)',
      landscapeType: 'ingericht',
      landscapeLabel: 'Vooral ingericht landschap',
      landscapeExplain: 'Moderne kuststad met havens, wegen en woonwijken, omringd door mediterraan bosland en de vruchtbare Wheatbelt (grote graanakkers en veehouderij).',
      rainfallNote: '± 730 mm neerslag per jaar (vooral in de zachte wintermaanden juni–augustus; droge zomers).',
      extraFact: 'Perth ligt bijna 3.300 km van Sydney — even ver als van Amsterdam naar Caïro!',
      photo: 'img/perth.jpg',
      photoAlt: 'Panoramisch uitzicht vanaf Kings Park over de skyline van Perth, snelwegen en de brede Swan River',
      photoCaption: 'Perth aan de Swan River: moderne skyline, snelwegen, parken en buitenwijken op de vlakke kustvlakte — ingericht landschap.'
    },
    {
      id: 'alice-springs',
      isPrimary: true,
      name: 'Alice Springs & Uluru',
      subtitle: 'Centraal-Australië · Hart van de Outback',
      badge: 'De Outback',
      lon: 133.88,
      lat: -23.70,
      uluruLon: 131.04,
      uluruLat: -25.34,
      coordText: '23,7° ZB · 133,9° OL (Uluru: 25,3° ZB · 131,0° OL)',
      tropicNote: 'Vlak onder de Steenbokskeerkring (23,5° ZB) · woestijnklimaat',
      population: 'ca. 26.000 inwoners (Alice Springs)',
      density: 'omgeving < 1 inw./km² (extreem dunbevolkt)',
      landscapeType: 'natuur',
      landscapeLabel: 'Vooral natuurlandschap',
      landscapeExplain: 'Uitgestrekte rode zand- en rotswoestijn (de Outback) met de beroemde rode zandsteenrots Uluru (Ayers Rock), een heilige plek voor de oorspronkelijke bevolking (Anangu Aboriginals).',
      rainfallNote: 'Slechts ± 280 mm neerslag per jaar en extreme hitte overdag (vaak > 35 °C in de zomer).',
      extraFact: 'De dichtstbijzijnde grote stad (Adelaide of Darwin) ligt ruim 1.300 km verderop!',
      photo: 'img/alice-springs-uluru.jpg',
      photoAlt: 'De grote rode zandsteenrots Uluru midden in de droge, vlakke rode woestijn van de Australische Outback',
      photoCaption: 'Uluru in de Outback: rode woestijnbodem, spaarzame droge begroeiing en zandsteenrots — puur natuurlandschap.'
    },
    {
      id: 'great-barrier-reef',
      isPrimary: true,
      name: 'Great Barrier Reef',
      subtitle: 'Koraalzee voor de noordoostkust van Queensland',
      badge: 'Werelderfgoed',
      lon: 147.70,
      lat: -18.28,
      coordText: '18,3° ZB · 147,7° OL (strekt zich uit van 10,5° tot 24° ZB)',
      tropicNote: 'Ten noorden van de Steenbokskeerkring (warm tropisch zeewater)',
      population: '0 permanente inwoners op het rif (nabije stad Cairns: ± 160.000)',
      density: '0 inw./km² (beschermd zeenatuurgebied)',
      landscapeType: 'natuur',
      landscapeLabel: 'Vooral natuurlandschap',
      landscapeExplain: 'Met ca. 2.300 km het grootste levende koraalrif op aarde, opgebouwd door miljarden koraaldiertjes. Een uniek natuurlandschap dat vanuit de ruimte te zien is.',
      rainfallNote: 'Nabije kust (Cairns) krijgt > 2.000 mm tropische regen per jaar; zeewater is het hele jaar 23–29 °C.',
      extraFact: 'Het rif is ongeveer 7 keer zo lang als Nederland van noord naar zuid (300 km)!',
      photo: 'img/great-barrier-reef.jpg',
      photoAlt: 'Luchtfoto van het Great Barrier Reef met turkooizen lagunes, levende koraalriffen en zandbanken in de Koraalzee',
      photoCaption: 'Great Barrier Reef vanuit de lucht: turkoois zeewater, zandbanken en levend koraal — beschermd natuurlandschap.'
    },
    {
      id: 'brisbane',
      isPrimary: false,
      name: 'Brisbane',
      subtitle: 'Hoofdstad van Queensland (subtropische oostkust)',
      badge: 'Miljoenenstad',
      lon: 153.03,
      lat: -27.47,
      coordText: '27,5° ZB · 153,0° OL',
      tropicNote: 'Net ten zuiden van de Steenbokskeerkring (warm subtropisch klimaat)',
      population: 'ca. 2,7 miljoen inwoners',
      density: '± 410 inw./km² (stedelijk gebied)',
      landscapeType: 'ingericht',
      landscapeLabel: 'Vooral ingericht landschap',
      landscapeExplain: 'Snelgroeiende rivier- en havenstad met wolkenkrabbers, bruggen (zoals de Story Bridge), veerboten, wegen en uitgestrekte woonwijken langs de Brisbane River.',
      rainfallNote: '± 1.150 mm neerslag per jaar, vooral warme, natte zomers (december–maart).',
      extraFact: 'Brisbane is de derde grootste stad van Australië en vormt samen met de Gold Coast een bijna aaneengesloten kustzone.',
      photo: 'img/brisbane.jpg',
      photoAlt: 'Panoramisch beeld van Brisbane met de kronkelende Brisbane River, de Story Bridge en de skyline',
      photoCaption: 'Brisbane aan de Brisbane River: de Story Bridge, wolkenkrabbers en woonwijken langs de oevers — ingericht landschap.'
    },
    {
      id: 'adelaide',
      isPrimary: false,
      name: 'Adelaide',
      subtitle: 'Hoofdstad van Zuid-Australië (zuidkust)',
      badge: 'Kuststad',
      lon: 138.60,
      lat: -34.93,
      coordText: '34,9° ZB · 138,6° OL',
      tropicNote: 'Ten zuiden van de Steenbokskeerkring (mediterraan klimaat)',
      population: 'ca. 1,4 miljoen inwoners',
      density: '± 430 inw./km² (stedelijk gebied)',
      landscapeType: 'ingericht',
      landscapeLabel: 'Vooral ingericht landschap',
      landscapeExplain: 'Gepland, kaarsrecht stratenpatroon omringd door een groene parkgordel, woonwijken en vruchtbare wijngaarden en akkers tegen de Adelaide Hills.',
      rainfallNote: '± 530 mm neerslag per jaar (droogste grote kuststad van Australië; warme zomers, milde natte winters).',
      extraFact: 'Rond Adelaide liggen wereldberoemde wijnstreken; iets verder noordelijk begint meteen de droge Outback met het Eyremeer.',
      photo: 'img/adelaide.jpg',
      photoAlt: 'Luchtfoto van het rechte stratenplan van Adelaide omringd door parken, woonwijken, wijngaarden en de Adelaide Hills',
      photoCaption: 'Adelaide vanuit de lucht: strak stratenraster, parkgordel, woonwijken en wijngaarden tegen de heuvels — ingericht landschap.'
    },
    {
      id: 'cairns',
      isPrimary: false,
      name: 'Cairns',
      subtitle: 'Tropisch Noord-Queensland (regenwoud & koraalkust)',
      badge: 'Tropische kuststad',
      lon: 145.77,
      lat: -16.92,
      coordText: '16,9° ZB · 145,8° OL',
      tropicNote: 'Ten noorden van de Steenbokskeerkring (tropisch moessonklimaat)',
      population: 'ca. 160.000 inwoners',
      density: '± 95 inw./km² (stedelijk); bergen erachter vrijwel onbewoond',
      landscapeType: 'natuur',
      landscapeLabel: 'Kuststadje tussen twee natuurlandschappen',
      landscapeExplain: 'Kleine haven- en toeristenstad ingeklemd tussen het steile tropisch regenwoud van het Groot Australisch Scheidingsgebergte (Daintree) en het Great Barrier Reef in zee.',
      rainfallNote: 'Ruim 2.000 mm neerslag per jaar! Een van de natste plekken van heel Australië.',
      extraFact: 'Cairns is de belangrijkste uitvalsbasis om zowel het tropisch regenwoud als het Great Barrier Reef te bezoeken.',
      photo: 'img/cairns.jpg',
      photoAlt: 'Uitzicht over Cairns tussen steile groene tropische regenwoudbergen en de turkooizen Koraalzee',
      photoCaption: 'Cairns aan de Koraalzee: klein kuststadje ingeklemd tussen donkergroen tropisch regenwoud en de tropische kustzee.'
    },
    {
      id: 'darwin',
      isPrimary: false,
      name: 'Darwin',
      subtitle: 'Hoofdstad van het Noordelijk Territorium (Timorzee)',
      badge: 'Tropische kuststad',
      lon: 130.84,
      lat: -12.46,
      coordText: '12,5° ZB · 130,8° OL',
      tropicNote: 'Ver ten noorden van de Steenbokskeerkring (tropisch savanneklimaat)',
      population: 'ca. 150.000 inwoners',
      density: '± 45 inw./km² (stad); omringend Arnhemland < 1 inw./km²',
      landscapeType: 'ingericht',
      landscapeLabel: 'Ingericht kuststadje aan tropische natuur',
      landscapeExplain: 'Kleine, ruim opgezette tropische havenstad met jachthavens, laagbouw en wegen, direct omringd door uitgestrekte mangroven, kustbos en tropische savanne (natuurlandschap).',
      rainfallNote: '± 1.730 mm neerslag per jaar — bijna alles valt in het natte moessonseizoen (november–april)!',
      extraFact: 'Darwin ligt dichter bij Indonesië (Timor) dan bij de meeste grote Australische steden zoals Sydney of Melbourne.',
      photo: 'img/darwin.jpg',
      photoAlt: 'Uitzicht over de tropische havenstad Darwin met jachthaven, palmbomen, turkooizen Timorzee en groene savannekust',
      photoCaption: 'Darwin aan de Timorzee: kleine havenstad met laagbouw te midden van palmbomen en uitgestrekte tropische kustnatuur.'
    },
    {
      id: 'hobart',
      isPrimary: false,
      name: 'Hobart',
      subtitle: 'Hoofdstad van het eiland Tasmanië',
      badge: 'Tasmanië',
      lon: 147.33,
      lat: -42.88,
      coordText: '42,9° ZB · 147,3° OL',
      tropicNote: 'Ver ten zuiden van de Steenbokskeerkring (koel gematigd zeeklimaat)',
      population: 'ca. 250.000 inwoners',
      density: '± 145 inw./km² (stedelijk gebied)',
      landscapeType: 'ingericht',
      landscapeLabel: 'Ingericht kustlandschap bij ruige natuur',
      landscapeExplain: 'Compacte havenstad met dokken, kades en woonwijken langs de Derwent-rivier, direct tegen de steile, beboste hellingen van Mount Wellington (1.271 m, natuurlandschap).',
      rainfallNote: '± 610 mm neerslag per jaar (aan de beschutte oostkant van Tasmanië; de westkant krijgt > 1.500 mm!).',
      extraFact: 'Hobart is de zuidelijkste hoofdstad van Australië en de uitvalsbasis voor onderzoeksschepen naar Antarctica.',
      photo: 'img/hobart.jpg',
      photoAlt: 'Panoramafoto van de haven van Hobart op Tasmanië met kades, boten en de steile beboste Mount Wellington erachter',
      photoCaption: 'Hobart op Tasmanië: havenkades en woonwijken aan het water (ingericht) met de ruige, beboste Mount Wellington (natuur) direct erachter.'
    }
  ];

  // --------------------------------------------------------------------------
  // 9. OPPERVLAKTEGETROUWE VERGELIJKING: NEDERLAND & WEST-EUROPA (WGS84)
  // --------------------------------------------------------------------------
  const NL_OUTLINE = {
    refLon: 5.3,
    refLat: 52.15,
    areaText: '41.543 km²',
    ratioText: 'Australië (7,69 mln km²) is ruim 185× zo groot als Nederland! Zelfs het eiland Tasmanië (68.401 km²) is al groter dan heel Nederland.',
    polygon: [
      [3.36,51.37],[3.68,51.45],[3.85,51.72],[4.05,51.98],[4.32,52.12],[4.58,52.46],
      [4.72,52.96],[5.08,52.93],[5.38,53.18],[5.85,53.36],[6.35,53.40],[6.86,53.43],
      [7.20,53.24],[7.08,52.98],[7.07,52.64],[6.72,52.62],[7.06,52.38],[6.82,52.00],
      [6.16,51.84],[5.95,51.72],[6.22,51.36],[6.08,51.06],[5.98,50.76],[5.68,50.78],
      [5.64,51.14],[5.12,51.28],[4.96,51.46],[4.46,51.45],[4.24,51.36],[3.98,51.22],
      [3.38,51.26],[3.36,51.37]
    ],
    ijsselmeer: [
      [5.05,52.46],[5.38,52.52],[5.58,52.78],[5.40,53.06],[5.05,52.90],[5.05,52.46]
    ]
  };

  const WEST_EUROPE_OUTLINE = {
    refLon: 4.5,
    refLat: 47.8,
    areaText: 'ca. 2,4 mln km² · 13 landen',
    ratioText: 'Australië (7,69 mln km²) is ruim 3× zo groot als heel West-Europa samen! Van Perth naar Sydney is even ver als van Lissabon naar Moskou.',
    countries: [
      {
        id: 'nl', name: 'NL', fullName: 'Nederland', highlight: true, labelPos: [5.4, 52.2],
        coords: [
          [3.36,51.37],[3.68,51.45],[3.85,51.72],[4.05,51.98],[4.32,52.12],[4.58,52.46],
          [4.72,52.96],[5.08,52.93],[5.38,53.18],[5.85,53.36],[6.35,53.40],[6.86,53.43],
          [7.20,53.24],[7.08,52.98],[7.07,52.64],[6.72,52.62],[7.06,52.38],[6.82,52.00],
          [6.16,51.84],[5.95,51.72],[6.22,51.36],[6.08,51.06],[5.98,50.76],[5.68,50.78],
          [5.64,51.14],[5.12,51.28],[4.96,51.46],[4.46,51.45],[4.24,51.36],[3.98,51.22],
          [3.38,51.26],[3.36,51.37]
        ]
      },
      {
        id: 'be', name: 'BE', fullName: 'België', labelPos: [4.5, 50.6],
        coords: [
          [2.55,51.09],[3.38,51.26],[3.98,51.22],[4.24,51.36],[4.46,51.45],[4.96,51.46],
          [5.12,51.28],[5.64,51.14],[5.68,50.78],[6.02,50.75],[6.40,50.32],[6.14,50.13],
          [5.82,49.55],[5.48,49.50],[4.86,49.79],[4.76,50.12],[4.16,49.98],[3.68,50.34],
          [3.12,50.76],[2.58,50.80],[2.55,51.09]
        ]
      },
      {
        id: 'lu', name: '', fullName: 'Luxemburg',
        coords: [
          [6.02,50.18],[6.14,50.13],[6.53,49.81],[6.36,49.47],[5.82,49.55],[5.74,49.88],[6.02,50.18]
        ]
      },
      {
        id: 'de', name: 'Duitsland', fullName: 'Duitsland', labelPos: [10.4, 51.2],
        coords: [
          [8.65,54.90],[9.50,54.82],[10.12,54.36],[11.05,54.15],[12.10,54.18],[13.45,54.45],
          [14.22,53.88],[14.68,52.88],[14.74,51.85],[14.98,50.87],[13.84,50.75],[12.18,50.25],
          [13.84,48.77],[13.00,47.55],[11.65,47.55],[10.18,47.27],[9.55,47.54],[8.55,47.69],
          [7.58,47.59],[7.62,48.35],[8.22,48.98],[7.10,49.18],[6.36,49.47],[6.53,49.81],
          [6.14,50.13],[6.40,50.32],[6.02,50.75],[6.08,51.06],[6.22,51.36],[5.95,51.72],
          [6.16,51.84],[6.82,52.00],[7.06,52.38],[6.72,52.62],[7.07,52.64],[7.20,53.24],
          [7.78,53.70],[8.60,53.88],[8.96,54.18],[8.65,54.90]
        ]
      },
      {
        id: 'fr', name: 'Frankrijk', fullName: 'Frankrijk', labelPos: [2.4, 46.7],
        coords: [
          [2.55,51.09],[1.60,50.88],[1.38,50.10],[0.10,49.48],[-1.82,49.68],[-1.70,48.62],
          [-4.72,48.46],[-4.35,47.78],[-2.30,47.25],[-1.25,46.15],[-1.18,45.55],[-1.40,44.45],
          [-1.78,43.38],[-0.70,42.90],[0.75,42.75],[2.10,42.45],[3.18,42.44],[3.05,43.25],
          [4.35,43.45],[5.40,43.22],[6.70,43.35],[7.50,43.78],[6.88,44.65],[6.82,45.85],
          [6.02,46.22],[6.85,47.05],[7.58,47.59],[7.62,48.35],[8.22,48.98],[7.10,49.18],
          [6.36,49.47],[5.82,49.55],[5.48,49.50],[4.86,49.79],[4.76,50.12],[4.16,49.98],
          [3.68,50.34],[3.12,50.76],[2.58,50.80],[2.55,51.09]
        ]
      },
      {
        id: 'uk', name: 'VK', fullName: 'Verenigd Koninkrijk', labelPos: [-2.0, 53.6],
        coords: [
          [-5.70,50.08],[-4.15,50.35],[-2.45,50.62],[-0.80,50.78],[1.40,51.15],[1.76,52.48],
          [0.95,52.95],[0.35,52.95],[0.10,53.58],[-0.75,54.58],[-1.55,55.45],[-2.05,55.82],
          [-3.15,56.02],[-1.78,57.68],[-3.95,57.62],[-3.08,58.64],[-5.00,58.58],[-5.82,57.65],
          [-5.60,56.35],[-5.05,55.15],[-3.55,54.95],[-3.05,53.42],[-4.65,53.30],[-4.08,52.52],
          [-5.25,51.85],[-3.15,51.45],[-4.55,51.18],[-5.70,50.08]
        ]
      },
      {
        id: 'ie', name: 'IE', fullName: 'Ierland', labelPos: [-8.0, 53.2],
        coords: [
          [-6.10,52.20],[-6.05,53.35],[-6.20,54.05],[-5.45,54.65],[-6.10,55.22],[-7.40,55.35],
          [-8.45,54.85],[-9.85,54.25],[-10.10,53.50],[-9.50,52.85],[-10.35,51.90],[-9.40,51.48],
          [-7.95,51.85],[-6.10,52.20]
        ]
      },
      {
        id: 'es', name: 'Spanje', fullName: 'Spanje', labelPos: [-3.6, 40.3],
        coords: [
          [-9.25,42.95],[-8.00,43.72],[-5.65,43.58],[-3.75,43.46],[-1.78,43.38],[-0.70,42.90],
          [0.75,42.75],[2.10,42.45],[3.18,42.44],[2.15,41.35],[0.78,40.70],[-0.30,39.45],
          [0.18,38.75],[-0.70,37.60],[-2.15,36.75],[-4.45,36.68],[-5.55,36.02],[-6.35,36.58],
          [-7.40,37.20],[-7.10,38.10],[-7.32,39.00],[-6.85,40.25],[-6.50,41.45],[-7.20,41.95],
          [-8.85,41.88],[-9.25,42.95]
        ]
      },
      {
        id: 'pt', name: 'PT', fullName: 'Portugal', labelPos: [-8.2, 39.5],
        coords: [
          [-8.85,41.88],[-7.20,41.95],[-6.50,41.45],[-6.85,40.25],[-7.32,39.00],[-7.10,38.10],
          [-7.40,37.20],[-8.98,37.02],[-8.82,38.05],[-9.45,38.78],[-9.00,39.85],[-8.75,41.15],
          [-8.85,41.88]
        ]
      },
      {
        id: 'ch', name: 'CH', fullName: 'Zwitserland', labelPos: [8.2, 46.8],
        coords: [
          [6.02,46.22],[6.85,47.05],[7.58,47.59],[8.55,47.69],[9.55,47.54],[10.45,46.85],
          [10.12,46.25],[9.02,45.84],[7.85,45.95],[6.82,45.85],[6.02,46.22]
        ]
      },
      {
        id: 'at', name: 'AT', fullName: 'Oostenrijk', labelPos: [13.9, 47.6],
        coords: [
          [9.55,47.54],[10.18,47.27],[11.65,47.55],[13.00,47.55],[13.84,48.77],[15.05,48.95],
          [16.95,48.62],[17.08,48.05],[16.45,47.02],[15.65,46.65],[13.72,46.52],[12.25,46.70],
          [10.45,46.85],[9.55,47.54]
        ]
      },
      {
        id: 'it', name: 'Italië', fullName: 'Italië', labelPos: [12.8, 42.6],
        coords: [
          [6.82,45.85],[7.85,45.95],[9.02,45.84],[10.12,46.25],[10.45,46.85],[12.25,46.70],
          [13.72,46.52],[13.80,45.65],[12.35,45.42],[12.45,44.40],[13.65,43.55],[14.80,42.05],
          [16.15,41.88],[17.25,41.05],[18.45,40.15],[18.10,39.85],[17.20,40.42],[16.65,39.85],
          [17.15,39.05],[16.10,38.00],[15.65,38.18],[15.90,39.20],[15.00,40.40],[13.85,41.20],
          [12.25,41.78],[10.55,42.90],[10.15,43.95],[8.92,44.40],[7.50,43.78],[6.88,44.65],
          [6.82,45.85]
        ]
      },
      {
        id: 'it-sicily', name: '', fullName: 'Sicilië',
        coords: [
          [12.45,37.85],[13.65,38.15],[15.65,38.25],[15.20,36.70],[13.60,37.25],[12.45,37.85]
        ]
      },
      {
        id: 'it-sardinia', name: '', fullName: 'Sardinië',
        coords: [
          [8.20,40.95],[9.55,41.15],[9.80,39.20],[8.45,38.95],[8.20,40.95]
        ]
      },
      {
        id: 'dk', name: 'DK', fullName: 'Denemarken', labelPos: [9.5, 56.1],
        coords: [
          [8.65,54.90],[8.12,55.55],[8.22,56.85],[10.58,57.73],[10.45,56.95],[10.85,56.30],
          [10.05,55.65],[12.60,55.70],[12.15,54.85],[9.50,54.82],[8.65,54.90]
        ]
      }
    ]
  };

  // --------------------------------------------------------------------------
  // 10. SLIMME LAAG-COMBINATIES (presets geïnspireerd op De Geo & Bosatlas)
  // --------------------------------------------------------------------------
  const LAYER_PRESETS = [
    {
      id: 'landschap',
      label: 'Landschap & reliëf',
      layers: { landscape: true, vegetation: false, rainfall: false, population: false, aboriginal: false, grid: true },
      opacities: { landscape: 0.92, vegetation: 0.92, rainfall: 0.85, population: 0.85, aboriginal: 0.88, grid: 0.85 },
      compare: 'none'
    },
    {
      id: 'vegetatie',
      label: 'Vegetatie (Bosatlas)',
      layers: { landscape: false, vegetation: true, rainfall: false, population: false, aboriginal: false, grid: true },
      opacities: { landscape: 0.85, vegetation: 0.94, rainfall: 0.85, population: 0.85, aboriginal: 0.88, grid: 0.80 },
      compare: 'none'
    },
    {
      id: 'neerslag-bevolking',
      label: 'Neerslag + Bevolking',
      layers: { landscape: false, vegetation: false, rainfall: true, population: true, aboriginal: false, grid: true },
      opacities: { landscape: 0.85, vegetation: 0.85, rainfall: 0.90, population: 0.82, aboriginal: 0.88, grid: 0.70 },
      compare: 'none'
    },
    {
      id: 'vegetatie-neerslag',
      label: 'Vegetatie + Neerslag',
      layers: { landscape: false, vegetation: true, rainfall: true, population: false, aboriginal: false, grid: true },
      opacities: { landscape: 0.85, vegetation: 0.56, rainfall: 0.90, population: 0.85, aboriginal: 0.88, grid: 0.72 },
      compare: 'none'
    },
    {
      id: 'bevolking-aboriginals',
      label: 'Bevolking + Aboriginals',
      layers: { landscape: false, vegetation: false, rainfall: false, population: true, aboriginal: true, grid: true },
      opacities: { landscape: 0.85, vegetation: 0.85, rainfall: 0.85, population: 0.88, aboriginal: 0.92, grid: 0.70 },
      compare: 'none'
    }
  ];

  // --------------------------------------------------------------------------
  // 11. ZIJPANEEL "ONTDEK DE KAART" — 4 KORTE ANALYSEVRAGEN (1 havo/vwo)
  // --------------------------------------------------------------------------
  const DISCOVERY_QUESTIONS = [
    {
      id: 'q1-neerslag-bevolking',
      nr: 1,
      badge: 'Neerslag + Bevolking',
      title: 'Waarom wonen bijna alle Australiërs aan de kust?',
      prompt: 'Zet Neerslag en Bevolkingsdichtheid & Steden tegelijk aan. Welk verband zie je tussen waar de meeste regen valt en waar de grote agglomeraties liggen?',
      preset: {
        layers: { landscape: false, vegetation: false, rainfall: true, population: true, aboriginal: false, grid: true },
        opacities: { landscape: 0.8, vegetation: 0.85, rainfall: 0.90, population: 0.84, aboriginal: 0.88, grid: 0.65 },
        compare: 'none'
      },
      hint: 'Vergelijk de blauwe kustgebieden (500 tot >1.500 mm) met de paarse bevolkingsconcentraties rond Sydney, Melbourne, Brisbane, Adelaide en Perth. Kijk daarna naar de gele droge kern (< 250 mm).',
      options: [
        {
          text: 'De meeste mensen wonen in de nattere kustgebieden (oost, zuidoost en zuidwest); de droge kern (< 250 mm) is vrijwel leeg (< 1 inw./km²).',
          correct: true
        },
        {
          text: 'Mensen wonen juist het liefst midden in de Grote Victoriawoestijn, omdat het daar bijna nooit regent.',
          correct: false,
          feedback: 'Kijk nog eens goed naar de paarse vlekken en grote stadscirkels: die liggen juist in de blauwe (nattere) kuststroken, niet in de gele woestijn!'
        },
        {
          text: 'Er is geen enkel verband: de bevolking is overal in Australië precies gelijk verdeeld.',
          correct: false,
          feedback: 'De bevolkingsspreiding in Australië is juist heel ongelijk: bijna 90% woont in een smalle strook langs de nattere kusten.'
        }
      ],
      explanation: 'Precies! Mensen hebben zoet water, vruchtbare grond en een leefbaar klimaat nodig. Daarom is de <strong>bevolkingsspreiding</strong> sterk geconcentreerd aan de nattere oost-, zuidoost- en zuidwestkust. <em>Extra inzicht:</em> het natte noorden (bij Darwin en Cairns) is tropisch heet en afgelegen, dus daar wonen toch veel minder mensen dan in het gematigde zuidoosten.'
    },
    {
      id: 'q2-vegetatie-neerslag',
      nr: 2,
      badge: 'Vegetatie + Neerslag',
      title: 'Hoe bepaalt neerslag welke planten er groeien?',
      prompt: 'Combineer Vegetatie & Natuurzones (Bosatlas) met Neerslag. Volg een lijn van de noordoostkust bij Cairns naar het Eyremeer en de Grote Victoriawoestijn. Wat zie je veranderen?',
      preset: {
        layers: { landscape: false, vegetation: true, rainfall: true, population: false, aboriginal: false, grid: true },
        opacities: { landscape: 0.8, vegetation: 0.58, rainfall: 0.90, population: 0.8, aboriginal: 0.88, grid: 0.72 },
        compare: 'none'
      },
      hint: 'Kijk rond Cairns (donkergroen, > 1.500 mm), daarna landinwaarts over Queensland (goudgeel/lila) en tenslotte in de gele droge kern (< 250 mm) rond het Eyremeer en de Grote Victoriawoestijn.',
      options: [
        {
          text: 'Waar meer dan 1.500 mm valt (bij Cairns) groeit tropisch regenwoud; hoe droger het landinwaarts wordt, hoe kariger de begroeiing: via savanne en droge struiken naar (half)woestijn.',
          correct: true
        },
        {
          text: 'In de droogste woestijn (< 250 mm) groeien de dichtste gematigde loofbossen van Australië.',
          correct: false,
          feedback: 'Gematigd loofbos heeft juist veel water nodig en groeit daarom aan de natte oost- en zuidoostkust (Sydney, Melbourne, Tasmanië), niet in de woestijn!'
        },
        {
          text: 'Overal in Australië groeit hetzelfde tropische regenwoud, los van de hoeveelheid neerslag.',
          correct: false,
          feedback: 'Kijk goed naar de Bosatlas-vegetatiekaart: alleen de natste tropische kuststrook bij Cairns en Kaap York heeft regenwoud!'
        }
      ],
      explanation: 'Uitstekend gezien! Plantengroei volgt de neerslag bijna één-op-één: <strong>tropisch regenwoud</strong> bij &gt; 1.500 mm (Cairns), <strong>gematigd bos</strong> aan de natte oostkust en Tasmanië, <strong>savanne &amp; grasland</strong> bij 500–1.000 mm, en <strong>droge struiken &amp; (half)woestijn</strong> waar minder dan 250–500 mm per jaar valt.'
    },
    {
      id: 'q3-relief-neerslag',
      nr: 3,
      badge: 'Landschap & Reliëf + Neerslag',
      title: 'Wat doet het Groot Australisch Scheidingsgebergte met de regen?',
      prompt: 'Combineer Landschap & Reliëf met Neerslag. Waarom is de smalle kuststrook ten oosten van het Scheidingsgebergte veel natter dan de Outback ten westen ervan?',
      preset: {
        layers: { landscape: true, vegetation: false, rainfall: true, population: false, aboriginal: false, grid: true },
        opacities: { landscape: 0.58, vegetation: 0.85, rainfall: 0.88, population: 0.8, aboriginal: 0.88, grid: 0.7 },
        compare: 'none'
      },
      hint: 'Volg de roodbruine bergketen (▲) langs de oostkust. Aan welke kant van de bergen zie je diepblauw (veel regen) en aan welke kant wordt het ineens lichtgeel (droog)?',
      options: [
        {
          text: 'Vochtige zeewind uit de Grote Oceaan botst tegen het Scheidingsgebergte en regent uit aan de oostkust; achter de bergen (in de Outback) valt veel minder neerslag.',
          correct: true
        },
        {
          text: 'Het gebergte ligt aan de westkust bij Perth en houdt daar alle regen uit de Indische Oceaan tegen.',
          correct: false,
          feedback: 'Kijk op de kaart waar de bruine bergketen met ▲-symbolen ligt: helemaal langs de oostkust, niet bij Perth!'
        },
        {
          text: 'De Outback ligt hoger dan het Scheidingsgebergte, waardoor wolken alleen over zee blijven hangen.',
          correct: false,
          feedback: 'Het Groot Australisch Scheidingsgebergte (tot 2.228 m hoog) vormt juist de hoge barrière tussen de oostkust en de droge Outback.'
        }
      ],
      explanation: 'Goed gecombineerd! Vochtige lucht vanaf de Grote Oceaan stijgt op tegen het <strong>Groot Australisch Scheidingsgebergte</strong> en geeft veel neerslag aan de oostkust (stuwingsneerslag). Achter de bergen daalt de lucht droger naar beneden (regenschaduw) — daar begint de droge <strong>Outback</strong>.'
    },
    {
      id: 'q4-aboriginals-schaal',
      nr: 4,
      badge: 'Aboriginals + Bevolking & Schaal',
      title: 'Waar liggen de beschermde gebieden voor Aboriginals?',
      prompt: 'Zet Bevolkingsdichtheid & Steden, Oorspronkelijke bevolking en Coördinatenraster aan (en klik eens op Nederland bij Vergelijk grootte). Waar liggen de grote beschermde gebieden van Aboriginals vooral?',
      preset: {
        layers: { landscape: false, vegetation: false, rainfall: false, population: true, aboriginal: true, grid: true },
        opacities: { landscape: 0.85, vegetation: 0.85, rainfall: 0.85, population: 0.86, aboriginal: 0.94, grid: 0.80 },
        compare: 'nl'
      },
      hint: 'Kijk waar de gestippelde gebieden liggen (Arnhemland, Centraal-Australië rond de Steenbokskeerkring 23,5° ZB, Kimberley, Kaap York) en vergelijk dat met de dichtbevolkte kuststeden.',
      options: [
        {
          text: 'Vooral in het dunbevolkte noorden (Arnhemland, Kimberley, Kaap York) en het droge binnenland rond de Steenbokskeerkring (23,5° ZB) — buiten de grote Europese kuststeden.',
          correct: true
        },
        {
          text: 'Vrijwel uitsluitend in het dichtbevolkte zuidoosten tussen Sydney, Canberra en Melbourne.',
          correct: false,
          feedback: 'Kijk goed naar de gestippelde vlakken: die liggen juist ver weg van het dichtbevolkte zuidoosten, in het noorden en midden van het continent!'
        },
        {
          text: 'Alleen op het kleine eiland Tasmanië, dat kleiner is dan Nederland.',
          correct: false,
          feedback: 'Sleep het oranje Nederland maar eens op Tasmanië: Tasmanië is zelfs groter dan Nederland! En de grote beschermde gebieden liggen op het vasteland in NT, WA, SA en Noord-QLD.'
        }
      ],
      explanation: 'Scherp opgemerkt! De grote <strong>beschermde gebieden voor de oorspronkelijke bevolking (Aboriginals)</strong> liggen vooral in het afgelegen noorden (Arnhemland, Kimberley, Kaap York) en de droge Outback rond de <strong>Steenbokskeerkring (23,5° ZB)</strong>, terwijl de dichtbevolkte steden langs de vruchtbare zuidoost- en zuidwestkust ontstonden. En door het enorme oppervlak (± 185× Nederland) zijn sommige reservaten alleen al groter dan heel Nederland!'
    }
  ];

  return {
    MAP_BOUNDS,
    AUS_COASTLINE,
    AUS_NEIGHBORS,
    AUS_STATE_BORDERS,
    AUS_STATE_LABELS,
    AUS_WATERWAYS,
    LANDSCAPE_ZONES,
    VEGETATION_CLASSES,
    VEGETATION_ZONES,
    VEGETATION_LABELS,
    RAINFALL_CLASSES,
    RAINFALL_POLYGONS,
    POPULATION_CLASSES,
    POPULATION_POLYGONS,
    CITIES,
    ABORIGINAL_LANDS,
    PLACE_MARKERS,
    NL_OUTLINE,
    WEST_EUROPE_OUTLINE,
    LAYER_PRESETS,
    DISCOVERY_QUESTIONS
  };
})();
