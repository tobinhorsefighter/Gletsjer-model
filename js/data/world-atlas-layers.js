/* ==========================================================================
   GeoAtlas — Uitgebreide Kaartlagen-data voor de Interactieve Wereldkaart
   - Bevolkingsdichtheid (inw./km²) voor alle 176 landen in GEO_COUNTRIES_ISO
   - Wereldhoofdsteden (Nederlandse namen, coördinaten & zoom-niveaus 1–3)
   - Landennamen (korte Nederlandse namen, ankerpunten & zoom-niveaus 1–3)
   - Belangrijke wereldrivieren (Nederlandse namen, lengte & zoom-niveaus)
   - Grote gebergten (Nederlandse namen & oriëntatie)
   ========================================================================== */

window.GEO_ATLAS_LAYERS = (function () {
  'use strict';

  // 6-staps Bosatlas-kleurenschaal voor Bevolkingsdichtheid (inwoners per km²)
  const DENSITY_CLASSES = [
    {
      id: 'zeer-dun',
      min: 0,
      max: 10,
      name: 'Zeer dunbevolkt',
      code: '< 10 /km²',
      color: '#F3EEDB',
      info: 'Minder dan 10 inwoners per km²: uitgestrekte pool-, toendra-, woestijn- en taigagebieden zoals Groenland, Mongolië, Namibië, Australië, Canada, IJsland en Rusland.'
    },
    {
      id: 'dun',
      min: 10,
      max: 50,
      name: 'Dunbevolkt',
      code: '10 – 50 /km²',
      color: '#E6CE97',
      info: '10 tot 50 inwoners per km²: grote landen met uitgestrekte natuur- of landbouwgebieden zoals de Verenigde Staten, Brazilië, Argentinië, Zweden, Noorwegen en Zuid-Afrika.'
    },
    {
      id: 'matig',
      min: 50,
      max: 150,
      name: 'Matig bevolkt',
      code: '50 – 150 /km²',
      color: '#D89F62',
      info: '50 tot 150 inwoners per km²: landen met zowel drukbevolkte regio’s als grote dunner bevolkte gebieden zoals Frankrijk, Spanje, Polen, Turkije, Egypte, China en Indonesië.'
    },
    {
      id: 'dicht',
      min: 150,
      max: 300,
      name: 'Dichtbevolkt',
      code: '150 – 300 /km²',
      color: '#C2673E',
      info: '150 tot 300 inwoners per km²: dichtbevolkte landen met veel steden en intensief ruimtegebruik zoals Duitsland, Verenigd Koninkrijk, Italië, Nigeria, Pakistan en Vietnam.'
    },
    {
      id: 'zeer-dicht',
      min: 300,
      max: 600,
      name: 'Zeer dichtbevolkt',
      code: '300 – 600 /km²',
      color: '#8E3828',
      info: '300 tot 600 inwoners per km²: sterk verstedelijkte of vruchtbare deltagebieden zoals Nederland, België, India, Japan, Filipijnen, Zuid-Korea en Israël.'
    },
    {
      id: 'extreem-dicht',
      min: 600,
      max: Infinity,
      name: 'Extreem dicht',
      code: '> 600 /km²',
      color: '#4E1B24',
      info: 'Meer dan 600 inwoners per km²: uitzonderlijk dichtbevolkte gebieden en rivierdelta’s zoals Bangladesh, Taiwan, Libanon, Palestina en Rwanda.'
    }
  ];

  // Bevolkingsdichtheid (inwoners per km², UN/World Bank ~2024) per ISO-A3
  const DENSITY_BY_ISO3 = {
    AFG: 65, AGO: 30, ALB: 103, ARE: 138, ARG: 17, ARM: 98, ATF: 0.1, AUS: 3,
    AUT: 111, AZE: 123, BDI: 530, BEL: 388, BEN: 125, BFA: 86, BGD: 1329, BGR: 60,
    BHS: 41, BIH: 63, BLR: 45, BLZ: 18, BOL: 11, BRA: 26, BRN: 86, BTN: 21,
    BWA: 4, CAF: 9, CAN: 4, CHE: 226, CHL: 26, CHN: 150, CIV: 96, CMR: 62,
    COD: 46, COG: 18, COL: 47, CRI: 101, CUB: 106, CYN: 115, CYP: 138, CZE: 141,
    DEU: 241, DJI: 50, DNK: 148, DOM: 235, DZA: 19, ECU: 73, EGY: 114, ERI: 36,
    ESH: 2, ESP: 97, EST: 32, ETH: 115, FIN: 18, FJI: 51, FLK: 0.3, FRA: 124,
    GAB: 10, GBR: 282, GEO: 53, GHA: 151, GIN: 58, GMB: 274, GNB: 77, GNQ: 62,
    GRC: 81, GRL: 0.1, GTM: 171, GUY: 4, HND: 96, HRV: 69, HTI: 425, HUN: 106,
    IDN: 151, IND: 484, IRL: 77, IRN: 55, IRQ: 105, ISL: 4, ISR: 455, ITA: 200,
    JAM: 262, JOR: 129, JPN: 340, KAZ: 7, KEN: 97, KGZ: 37, KHM: 97, KOR: 531,
    KOS: 162, KWT: 246, LAO: 33, LBN: 562, LBR: 57, LBY: 4, LKA: 356, LSO: 77,
    LTU: 46, LUX: 260, LVA: 30, MAR: 84, MDA: 95, MDG: 53, MEX: 67, MKD: 73,
    MLI: 19, MMR: 83, MNE: 46, MNG: 2, MOZ: 44, MRT: 5, MWI: 224, MYS: 106,
    NAM: 3, NCL: 16, NER: 21, NGA: 250, NIC: 59, NLD: 532, NOR: 15, NPL: 215,
    NZL: 20, OMN: 15, PAK: 318, PAN: 60, PER: 27, PHL: 394, PNG: 23, POL: 123,
    PRI: 362, PRK: 218, PRT: 115, PRY: 17, PSE: 890, QAT: 248, ROU: 83, RUS: 9,
    RWA: 572, SAU: 17, SDN: 27, SEN: 95, SLB: 27, SLE: 122, SLV: 307, SOL: 25,
    SOM: 29, SRB: 77, SSD: 18, SUR: 4, SVK: 113, SVN: 105, SWE: 26, SWZ: 71,
    SYR: 128, TCD: 15, TGO: 170, THA: 140, TJK: 74, TKM: 14, TLS: 92, TTO: 298,
    TUN: 80, TUR: 111, TWN: 652, TZA: 76, UGA: 247, UKR: 65, URY: 20, USA: 37,
    UZB: 83, VEN: 32, VNM: 322, VUT: 28, YEM: 66, ZAF: 51, ZMB: 28, ZWE: 43
  };

  // Korte Nederlandse kaartnamen, nauwkeurige hoofdmassa-ankerpunten [lon, lat] & zoom-niveaus
  // tier: 1 = wereldbeeld, 2 = continent-/regiozoom, 3 = detailzoom
  const COUNTRY_OVERRIDES = {
    RUS: { label: 'Rusland', lon: 94, lat: 62, tier: 1 },
    CAN: { label: 'Canada', lon: -104, lat: 57, tier: 1 },
    USA: { label: 'Verenigde Staten', lon: -99, lat: 39.5, tier: 1 },
    MEX: { label: 'Mexico', lon: -102, lat: 23.5, tier: 1 },
    GRL: { label: 'Groenland', lon: -42, lat: 72.5, tier: 1 },
    BRA: { label: 'Brazilië', lon: -53, lat: -10.5, tier: 1 },
    ARG: { label: 'Argentinië', lon: -64.5, lat: -38.8, tier: 1 },
    CHL: { label: 'Chili', lon: -71.2, lat: -26.8, tier: 1 },
    PER: { label: 'Peru', lon: -75.5, lat: -9.5, tier: 1 },
    COL: { label: 'Colombia', lon: -73, lat: 4, tier: 1 },
    VEN: { label: 'Venezuela', lon: -66.5, lat: 7.5, tier: 1 },
    BOL: { label: 'Bolivia', lon: -64.5, lat: -16.8, tier: 1 },
    ECU: { label: 'Ecuador', lon: -78.5, lat: -1.5, tier: 2 },
    PRY: { label: 'Paraguay', lon: -58, lat: -23.5, tier: 2 },
    URY: { label: 'Uruguay', lon: -56, lat: -32.8, tier: 2 },
    GUY: { label: 'Guyana', lon: -59, lat: 4.8, tier: 2 },
    SUR: { label: 'Suriname', lon: -55.8, lat: 4, tier: 2 },
    CUB: { label: 'Cuba', lon: -79.2, lat: 21.8, tier: 2 },
    CHN: { label: 'China', lon: 103.5, lat: 35.5, tier: 1 },
    IND: { label: 'India', lon: 79, lat: 22, tier: 1 },
    KAZ: { label: 'Kazachstan', lon: 67.5, lat: 48, tier: 1 },
    MNG: { label: 'Mongolië', lon: 103, lat: 46.8, tier: 1 },
    IDN: { label: 'Indonesië', lon: 114, lat: -2.2, tier: 1 },
    AUS: { label: 'Australië', lon: 134, lat: -25.5, tier: 1 },
    NZL: { label: 'Nieuw-Zeeland', lon: 172.5, lat: -42, tier: 1 },
    PNG: { label: 'Papoea-Nieuw-Guinea', lon: 145, lat: -6.5, tier: 2 },
    JPN: { label: 'Japan', lon: 138.5, lat: 36.2, tier: 1 },
    KOR: { label: 'Zuid-Korea', lon: 127.8, lat: 36.4, tier: 2 },
    PRK: { label: 'Noord-Korea', lon: 127, lat: 40.2, tier: 2 },
    PHL: { label: 'Filipijnen', lon: 122.5, lat: 12.8, tier: 1 },
    VNM: { label: 'Vietnam', lon: 106.8, lat: 15.8, tier: 2 },
    THA: { label: 'Thailand', lon: 101, lat: 15.2, tier: 1 },
    MMR: { label: 'Myanmar', lon: 96.5, lat: 21, tier: 1 },
    MYS: { label: 'Maleisië', lon: 102, lat: 4.2, tier: 2 },
    PAK: { label: 'Pakistan', lon: 69.5, lat: 30, tier: 1 },
    AFG: { label: 'Afghanistan', lon: 66, lat: 33.8, tier: 1 },
    IRN: { label: 'Iran', lon: 53.5, lat: 32.5, tier: 1 },
    IRQ: { label: 'Irak', lon: 43.8, lat: 33, tier: 2 },
    SAU: { label: 'Saoedi-Arabië', lon: 44.5, lat: 24, tier: 1 },
    YEM: { label: 'Jemen', lon: 47.5, lat: 15.8, tier: 2 },
    OMN: { label: 'Oman', lon: 56.5, lat: 21, tier: 2 },
    ARE: { label: 'V.A.E.', lon: 54.3, lat: 23.9, tier: 3 },
    TUR: { label: 'Turkije', lon: 35, lat: 39, tier: 1 },
    SYR: { label: 'Syrië', lon: 38.5, lat: 35, tier: 2 },
    UZB: { label: 'Oezbekistan', lon: 63.5, lat: 41.5, tier: 2 },
    TKM: { label: 'Turkmenistan', lon: 59, lat: 39, tier: 2 },
    BGD: { label: 'Bangladesh', lon: 90.2, lat: 24, tier: 2 },
    NPL: { label: 'Nepal', lon: 82.8, lat: 29.0, tier: 2 },
    LKA: { label: 'Sri Lanka', lon: 80.7, lat: 7.7, tier: 2 },
    TWN: { label: 'Taiwan', lon: 121, lat: 23.7, tier: 2 },
    DZA: { label: 'Algerije', lon: 2.5, lat: 28, tier: 1 },
    LBY: { label: 'Libië', lon: 17.5, lat: 27, tier: 1 },
    EGY: { label: 'Egypte', lon: 30, lat: 26.8, tier: 1 },
    MAR: { label: 'Marokko', lon: -6.5, lat: 32, tier: 1 },
    TUN: { label: 'Tunesië', lon: 9.5, lat: 34, tier: 2 },
    MRT: { label: 'Mauritanië', lon: -10.5, lat: 20.2, tier: 1 },
    MLI: { label: 'Mali', lon: -3.5, lat: 17.5, tier: 1 },
    NER: { label: 'Niger', lon: 9, lat: 17.5, tier: 1 },
    TCD: { label: 'Tsjaad', lon: 18.8, lat: 15.2, tier: 1 },
    SDN: { label: 'Soedan', lon: 30, lat: 15.8, tier: 1 },
    SSD: { label: 'Zuid-Soedan', lon: 30.2, lat: 7.4, tier: 2 },
    ETH: { label: 'Ethiopië', lon: 39.5, lat: 8.8, tier: 1 },
    SOM: { label: 'Somalië', lon: 46, lat: 5.5, tier: 1 },
    KEN: { label: 'Kenia', lon: 37.8, lat: 0.5, tier: 1 },
    TZA: { label: 'Tanzania', lon: 34.8, lat: -6.3, tier: 1 },
    NGA: { label: 'Nigeria', lon: 8, lat: 9.5, tier: 1 },
    CMR: { label: 'Kameroen', lon: 12.5, lat: 5.8, tier: 2 },
    CAF: { label: 'Centr.-Afr. Rep.', lon: 20.5, lat: 6.7, tier: 2 },
    COD: { label: 'Congo-Kinshasa', lon: 23.5, lat: -2.8, tier: 1 },
    COG: { label: 'Congo', lon: 15.4, lat: -0.7, tier: 2 },
    AGO: { label: 'Angola', lon: 17.5, lat: -12.3, tier: 1 },
    ZMB: { label: 'Zambia', lon: 27.8, lat: -13.5, tier: 1 },
    MOZ: { label: 'Mozambique', lon: 35.5, lat: -18, tier: 1 },
    NAM: { label: 'Namibië', lon: 17.2, lat: -22.2, tier: 1 },
    BWA: { label: 'Botswana', lon: 24, lat: -22.2, tier: 2 },
    ZWE: { label: 'Zimbabwe', lon: 29.8, lat: -19, tier: 2 },
    ZAF: { label: 'Zuid-Afrika', lon: 24.5, lat: -29, tier: 1 },
    MDG: { label: 'Madagaskar', lon: 46.8, lat: -19.2, tier: 1 },
    GHA: { label: 'Ghana', lon: -1.2, lat: 7.9, tier: 2 },
    CIV: { label: 'Ivoorkust', lon: -5.5, lat: 7.5, tier: 2 },
    SEN: { label: 'Senegal', lon: -14.5, lat: 14.5, tier: 2 },
    UGA: { label: 'Oeganda', lon: 32.3, lat: 1.3, tier: 2 },
    SWZ: { label: 'Eswatini', lon: 31.5, lat: -26.5, tier: 3 },
    FRA: { label: 'Frankrijk', lon: 2.3, lat: 46.6, tier: 1 },
    ESP: { label: 'Spanje', lon: -3.7, lat: 40.3, tier: 1 },
    PRT: { label: 'Portugal', lon: -8.1, lat: 39.6, tier: 2 },
    DEU: { label: 'Duitsland', lon: 10.4, lat: 51.2, tier: 1 },
    GBR: { label: 'Ver. Koninkrijk', lon: -2.2, lat: 54.4, tier: 1 },
    IRL: { label: 'Ierland', lon: -8, lat: 53.3, tier: 2 },
    NLD: { label: 'Nederland', lon: 5.4, lat: 52.3, tier: 2 },
    BEL: { label: 'België', lon: 4.6, lat: 50.6, tier: 2 },
    ITA: { label: 'Italië', lon: 12.6, lat: 42.6, tier: 1 },
    POL: { label: 'Polen', lon: 19.3, lat: 52.1, tier: 1 },
    UKR: { label: 'Oekraïne', lon: 31.4, lat: 49, tier: 1 },
    ROU: { label: 'Roemenië', lon: 25, lat: 45.9, tier: 2 },
    SWE: { label: 'Zweden', lon: 16, lat: 62.5, tier: 1 },
    NOR: { label: 'Noorwegen', lon: 9.5, lat: 61.8, tier: 1 },
    FIN: { label: 'Finland', lon: 26, lat: 64.5, tier: 1 },
    ISL: { label: 'IJsland', lon: -18.8, lat: 64.9, tier: 2 },
    BLR: { label: 'Wit-Rusland', lon: 28, lat: 53.7, tier: 2 },
    GRC: { label: 'Griekenland', lon: 22.3, lat: 39.2, tier: 2 },
    BGR: { label: 'Bulgarije', lon: 25.3, lat: 42.7, tier: 2 },
    HUN: { label: 'Hongarije', lon: 19.5, lat: 47.2, tier: 2 },
    AUT: { label: 'Oostenrijk', lon: 14.3, lat: 47.6, tier: 2 },
    CHE: { label: 'Zwitserland', lon: 8.2, lat: 46.8, tier: 2 },
    CZE: { label: 'Tsjechië', lon: 15.5, lat: 49.8, tier: 2 },
    DNK: { label: 'Denemarken', lon: 9.6, lat: 56.1, tier: 2 },
    SRB: { label: 'Servië', lon: 20.9, lat: 44.1, tier: 2 },
    BIH: { label: 'Bosnië-Herz.', lon: 17.7, lat: 44.1, tier: 3 },
    DOM: { label: 'Dom. Rep.', lon: -70.2, lat: 18.9, tier: 3 }
  };

  // Wereldhoofdsteden in het Nederlands (tier 1 = wereldbeeld, 2 = continentzoom, 3 = detailzoom)
  const CAPITALS = [
    // Europa
    { name: 'Amsterdam', country: 'Nederland', lon: 4.90, lat: 52.37, tier: 1, pos: 'top' },
    { name: 'Brussel', country: 'België', lon: 4.35, lat: 50.85, tier: 2, pos: 'left' },
    { name: 'Luxemburg', country: 'Luxemburg', lon: 6.13, lat: 49.61, tier: 3, pos: 'right' },
    { name: 'Londen', country: 'Verenigd Koninkrijk', lon: -0.13, lat: 51.51, tier: 1, pos: 'left' },
    { name: 'Dublin', country: 'Ierland', lon: -6.26, lat: 53.35, tier: 2, pos: 'left' },
    { name: 'Parijs', country: 'Frankrijk', lon: 2.35, lat: 48.86, tier: 1, pos: 'bottom' },
    { name: 'Madrid', country: 'Spanje', lon: -3.70, lat: 40.42, tier: 1 },
    { name: 'Lissabon', country: 'Portugal', lon: -9.14, lat: 38.72, tier: 2, pos: 'left' },
    { name: 'Berlijn', country: 'Duitsland', lon: 13.40, lat: 52.52, tier: 2 },
    { name: 'Bern', country: 'Zwitserland', lon: 7.45, lat: 46.95, tier: 3, pos: 'top' },
    { name: 'Wenen', country: 'Oostenrijk', lon: 16.37, lat: 48.21, tier: 2, pos: 'left' },
    { name: 'Rome', country: 'Italië', lon: 12.50, lat: 41.90, tier: 1 },
    { name: 'Praag', country: 'Tsjechië', lon: 14.44, lat: 50.08, tier: 3, pos: 'top' },
    { name: 'Bratislava', country: 'Slowakije', lon: 17.11, lat: 48.15, tier: 3, pos: 'right' },
    { name: 'Boedapest', country: 'Hongarije', lon: 19.04, lat: 47.50, tier: 2, pos: 'bottom' },
    { name: 'Warschau', country: 'Polen', lon: 21.01, lat: 52.23, tier: 2 },
    { name: 'Kopenhagen', country: 'Denemarken', lon: 12.57, lat: 55.68, tier: 2 },
    { name: 'Oslo', country: 'Noorwegen', lon: 10.75, lat: 59.91, tier: 2, pos: 'left' },
    { name: 'Stockholm', country: 'Zweden', lon: 18.07, lat: 59.33, tier: 1 },
    { name: 'Helsinki', country: 'Finland', lon: 24.94, lat: 60.17, tier: 2, pos: 'top' },
    { name: 'Reykjavik', country: 'IJsland', lon: -21.90, lat: 64.15, tier: 1, pos: 'left' },
    { name: 'Tallinn', country: 'Estland', lon: 24.75, lat: 59.44, tier: 3, pos: 'bottom' },
    { name: 'Riga', country: 'Letland', lon: 24.11, lat: 56.95, tier: 3 },
    { name: 'Vilnius', country: 'Litouwen', lon: 25.28, lat: 54.69, tier: 3 },
    { name: 'Minsk', country: 'Wit-Rusland', lon: 27.57, lat: 53.90, tier: 2 },
    { name: 'Kiev', country: 'Oekraïne', lon: 30.52, lat: 50.45, tier: 2 },
    { name: 'Moskou', country: 'Rusland', lon: 37.62, lat: 55.76, tier: 1 },
    { name: 'Chisinau', country: 'Moldavië', lon: 28.86, lat: 47.01, tier: 3 },
    { name: 'Boekarest', country: 'Roemenië', lon: 26.10, lat: 44.43, tier: 2 },
    { name: 'Sofia', country: 'Bulgarije', lon: 23.32, lat: 42.70, tier: 3 },
    { name: 'Athene', country: 'Griekenland', lon: 23.73, lat: 37.98, tier: 2 },
    { name: 'Ljubljana', country: 'Slovenië', lon: 14.51, lat: 46.06, tier: 3 },
    { name: 'Zagreb', country: 'Kroatië', lon: 15.98, lat: 45.81, tier: 3 },
    { name: 'Sarajevo', country: 'Bosnië en Herzegovina', lon: 18.41, lat: 43.86, tier: 3 },
    { name: 'Belgrado', country: 'Servië', lon: 20.45, lat: 44.79, tier: 3 },
    { name: 'Podgorica', country: 'Montenegro', lon: 19.26, lat: 42.44, tier: 3 },
    { name: 'Pristina', country: 'Kosovo', lon: 21.17, lat: 42.66, tier: 3 },
    { name: 'Skopje', country: 'Noord-Macedonië', lon: 21.43, lat: 42.00, tier: 3 },
    { name: 'Tirana', country: 'Albanië', lon: 19.82, lat: 41.33, tier: 3 },
    { name: 'Nicosia', country: 'Cyprus', lon: 33.38, lat: 35.19, tier: 3 },

    // Noord- & Midden-Amerika
    { name: 'Ottawa', country: 'Canada', lon: -75.70, lat: 45.42, tier: 1, pos: 'top' },
    { name: 'Washington D.C.', country: 'Verenigde Staten', lon: -77.04, lat: 38.91, tier: 1 },
    { name: 'Mexico-Stad', country: 'Mexico', lon: -99.13, lat: 19.43, tier: 1, pos: 'left' },
    { name: 'Nuuk', country: 'Groenland', lon: -51.72, lat: 64.18, tier: 2, pos: 'left' },
    { name: 'Havana', country: 'Cuba', lon: -82.37, lat: 23.11, tier: 1, pos: 'left' },
    { name: 'Nassau', country: 'Bahama’s', lon: -77.35, lat: 25.05, tier: 3 },
    { name: 'Kingston', country: 'Jamaica', lon: -76.79, lat: 18.00, tier: 3 },
    { name: 'Port-au-Prince', country: 'Haïti', lon: -72.34, lat: 18.54, tier: 3 },
    { name: 'Santo Domingo', country: 'Dominicaanse Republiek', lon: -69.93, lat: 18.49, tier: 2 },
    { name: 'Guatemala-Stad', country: 'Guatemala', lon: -90.51, lat: 14.63, tier: 2 },
    { name: 'Belmopan', country: 'Belize', lon: -88.77, lat: 17.25, tier: 3 },
    { name: 'San Salvador', country: 'El Salvador', lon: -89.22, lat: 13.69, tier: 3 },
    { name: 'Tegucigalpa', country: 'Honduras', lon: -87.21, lat: 14.07, tier: 3 },
    { name: 'Managua', country: 'Nicaragua', lon: -86.25, lat: 12.14, tier: 3 },
    { name: 'San José', country: 'Costa Rica', lon: -84.09, lat: 9.93, tier: 2 },
    { name: 'Panama-Stad', country: 'Panama', lon: -79.52, lat: 8.98, tier: 2 },
    { name: 'Port of Spain', country: 'Trinidad en Tobago', lon: -61.51, lat: 10.66, tier: 3 },

    // Zuid-Amerika
    { name: 'Bogotá', country: 'Colombia', lon: -74.07, lat: 4.71, tier: 1, pos: 'left' },
    { name: 'Caracas', country: 'Venezuela', lon: -66.90, lat: 10.48, tier: 2, pos: 'top' },
    { name: 'Georgetown', country: 'Guyana', lon: -58.16, lat: 6.80, tier: 3, pos: 'top' },
    { name: 'Paramaribo', country: 'Suriname', lon: -55.20, lat: 5.85, tier: 2, pos: 'right' },
    { name: 'Quito', country: 'Ecuador', lon: -78.47, lat: -0.18, tier: 2, pos: 'left' },
    { name: 'Lima', country: 'Peru', lon: -77.04, lat: -12.05, tier: 1, pos: 'left' },
    { name: 'Brasília', country: 'Brazilië', lon: -47.88, lat: -15.79, tier: 1 },
    { name: 'La Paz', country: 'Bolivia', lon: -68.15, lat: -16.50, tier: 2, pos: 'left' },
    { name: 'Asunción', country: 'Paraguay', lon: -57.58, lat: -25.26, tier: 2 },
    { name: 'Santiago', country: 'Chili', lon: -70.67, lat: -33.45, tier: 1, pos: 'left' },
    { name: 'Buenos Aires', country: 'Argentinië', lon: -58.38, lat: -34.60, tier: 1, pos: 'left' },
    { name: 'Montevideo', country: 'Uruguay', lon: -56.16, lat: -34.90, tier: 2, pos: 'right' },

    // Afrika
    { name: 'Rabat', country: 'Marokko', lon: -6.85, lat: 34.02, tier: 2, pos: 'left' },
    { name: 'Algiers', country: 'Algerije', lon: 3.06, lat: 36.75, tier: 1, pos: 'top' },
    { name: 'Tunis', country: 'Tunesië', lon: 10.18, lat: 36.81, tier: 2 },
    { name: 'Tripoli', country: 'Libië', lon: 13.19, lat: 32.89, tier: 2 },
    { name: 'Caïro', country: 'Egypte', lon: 31.24, lat: 30.04, tier: 1 },
    { name: 'Nouakchott', country: 'Mauritanië', lon: -15.96, lat: 18.08, tier: 2, pos: 'left' },
    { name: 'Dakar', country: 'Senegal', lon: -17.45, lat: 14.72, tier: 1, pos: 'left' },
    { name: 'Banjul', country: 'Gambia', lon: -16.58, lat: 13.45, tier: 3 },
    { name: 'Bissau', country: 'Guinee-Bissau', lon: -15.60, lat: 11.86, tier: 3 },
    { name: 'Conakry', country: 'Guinee', lon: -13.71, lat: 9.51, tier: 3 },
    { name: 'Freetown', country: 'Sierra Leone', lon: -13.23, lat: 8.48, tier: 3 },
    { name: 'Monrovia', country: 'Liberia', lon: -10.80, lat: 6.31, tier: 3 },
    { name: 'Bamako', country: 'Mali', lon: -8.00, lat: 12.64, tier: 2 },
    { name: 'Ouagadougou', country: 'Burkina Faso', lon: -1.52, lat: 12.37, tier: 3 },
    { name: 'Yamoussoukro', country: 'Ivoorkust', lon: -5.28, lat: 6.83, tier: 3 },
    { name: 'Accra', country: 'Ghana', lon: -0.19, lat: 5.56, tier: 2 },
    { name: 'Lomé', country: 'Togo', lon: 1.22, lat: 6.14, tier: 3 },
    { name: 'Porto-Novo', country: 'Benin', lon: 2.63, lat: 6.50, tier: 3 },
    { name: 'Niamey', country: 'Niger', lon: 2.11, lat: 13.51, tier: 2 },
    { name: 'Abuja', country: 'Nigeria', lon: 7.49, lat: 9.06, tier: 1 },
    { name: 'Ndjamena', country: 'Tsjaad', lon: 15.04, lat: 12.13, tier: 2 },
    { name: 'Yaoundé', country: 'Kameroen', lon: 11.52, lat: 3.85, tier: 2 },
    { name: 'Bangui', country: 'Centraal-Afrikaanse Republiek', lon: 18.56, lat: 4.39, tier: 3 },
    { name: 'Malabo', country: 'Equatoriaal-Guinea', lon: 8.78, lat: 3.75, tier: 3 },
    { name: 'Libreville', country: 'Gabon', lon: 9.45, lat: 0.39, tier: 3 },
    { name: 'Brazzaville', country: 'Congo-Brazzaville', lon: 15.28, lat: -4.27, tier: 3, pos: 'left' },
    { name: 'Kinshasa', country: 'Congo-Kinshasa', lon: 15.31, lat: -4.33, tier: 1, pos: 'right' },
    { name: 'Khartoem', country: 'Soedan', lon: 32.56, lat: 15.50, tier: 1 },
    { name: 'Juba', country: 'Zuid-Soedan', lon: 31.58, lat: 4.86, tier: 2 },
    { name: 'Asmara', country: 'Eritrea', lon: 38.93, lat: 15.33, tier: 3 },
    { name: 'Djibouti', country: 'Djibouti', lon: 43.15, lat: 11.59, tier: 3 },
    { name: 'Addis Abeba', country: 'Ethiopië', lon: 38.74, lat: 9.03, tier: 1 },
    { name: 'Mogadishu', country: 'Somalië', lon: 45.34, lat: 2.05, tier: 2 },
    { name: 'Nairobi', country: 'Kenia', lon: 36.82, lat: -1.29, tier: 1, pos: 'top' },
    { name: 'Kampala', country: 'Oeganda', lon: 32.58, lat: 0.35, tier: 2, pos: 'left' },
    { name: 'Kigali', country: 'Rwanda', lon: 30.06, lat: -1.94, tier: 3, pos: 'left' },
    { name: 'Gitega', country: 'Burundi', lon: 29.92, lat: -3.43, tier: 3, pos: 'bottom' },
    { name: 'Dodoma', country: 'Tanzania', lon: 35.75, lat: -6.16, tier: 2, pos: 'bottom' },
    { name: 'Luanda', country: 'Angola', lon: 13.23, lat: -8.84, tier: 2, pos: 'left' },
    { name: 'Lusaka', country: 'Zambia', lon: 28.28, lat: -15.42, tier: 2 },
    { name: 'Lilongwe', country: 'Malawi', lon: 33.79, lat: -13.96, tier: 3 },
    { name: 'Maputo', country: 'Mozambique', lon: 32.59, lat: -25.97, tier: 2 },
    { name: 'Harare', country: 'Zimbabwe', lon: 31.05, lat: -17.83, tier: 2 },
    { name: 'Gaborone', country: 'Botswana', lon: 25.92, lat: -24.63, tier: 3 },
    { name: 'Windhoek', country: 'Namibië', lon: 17.08, lat: -22.56, tier: 2, pos: 'left' },
    { name: 'Pretoria', country: 'Zuid-Afrika', lon: 28.19, lat: -25.75, tier: 1, pos: 'left' },
    { name: 'Maseru', country: 'Lesotho', lon: 27.48, lat: -29.32, tier: 3, pos: 'bottom' },
    { name: 'Mbabane', country: 'Eswatini', lon: 31.14, lat: -26.31, tier: 3, pos: 'bottom' },
    { name: 'Antananarivo', country: 'Madagaskar', lon: 47.52, lat: -18.88, tier: 2 },

    // Azië & Midden-Oosten
    { name: 'Ankara', country: 'Turkije', lon: 32.86, lat: 39.93, tier: 1 },
    { name: 'Tbilisi', country: 'Georgië', lon: 44.78, lat: 41.72, tier: 3 },
    { name: 'Jerevan', country: 'Armenië', lon: 44.51, lat: 40.18, tier: 3 },
    { name: 'Bakoe', country: 'Azerbeidzjan', lon: 49.87, lat: 40.41, tier: 2 },
    { name: 'Damascus', country: 'Syrië', lon: 36.29, lat: 33.51, tier: 2, pos: 'right' },
    { name: 'Beiroet', country: 'Libanon', lon: 35.50, lat: 33.89, tier: 3, pos: 'left' },
    { name: 'Jeruzalem', country: 'Israël', lon: 35.22, lat: 31.77, tier: 2, pos: 'left' },
    { name: 'Amman', country: 'Jordanië', lon: 35.93, lat: 31.95, tier: 3, pos: 'right' },
    { name: 'Bagdad', country: 'Irak', lon: 44.37, lat: 33.31, tier: 2 },
    { name: 'Koeweit-Stad', country: 'Koeweit', lon: 47.98, lat: 29.38, tier: 3 },
    { name: 'Riyad', country: 'Saoedi-Arabië', lon: 46.72, lat: 24.71, tier: 1 },
    { name: 'Doha', country: 'Qatar', lon: 51.53, lat: 25.29, tier: 3 },
    { name: 'Abu Dhabi', country: 'Verenigde Arabische Emiraten', lon: 54.37, lat: 24.45, tier: 2 },
    { name: 'Masqat', country: 'Oman', lon: 58.54, lat: 23.59, tier: 2 },
    { name: 'Sanaa', country: 'Jemen', lon: 44.21, lat: 15.37, tier: 2 },
    { name: 'Teheran', country: 'Iran', lon: 51.39, lat: 35.69, tier: 1 },
    { name: 'Asjchabad', country: 'Turkmenistan', lon: 58.38, lat: 37.96, tier: 3 },
    { name: 'Tasjkent', country: 'Oezbekistan', lon: 69.24, lat: 41.30, tier: 2 },
    { name: 'Astana', country: 'Kazachstan', lon: 71.45, lat: 51.17, tier: 1 },
    { name: 'Bisjkek', country: 'Kirgizië', lon: 74.59, lat: 42.87, tier: 3 },
    { name: 'Doesjanbe', country: 'Tadzjikistan', lon: 68.78, lat: 38.56, tier: 3 },
    { name: 'Kaboel', country: 'Afghanistan', lon: 69.18, lat: 34.53, tier: 2 },
    { name: 'Islamabad', country: 'Pakistan', lon: 73.06, lat: 33.69, tier: 2 },
    { name: 'New Delhi', country: 'India', lon: 77.21, lat: 28.61, tier: 1, pos: 'left' },
    { name: 'Kathmandu', country: 'Nepal', lon: 85.32, lat: 27.72, tier: 2, pos: 'left' },
    { name: 'Thimphu', country: 'Bhutan', lon: 89.64, lat: 27.47, tier: 3, pos: 'bottom' },
    { name: 'Dhaka', country: 'Bangladesh', lon: 90.41, lat: 23.81, tier: 2, pos: 'bottom' },
    { name: 'Colombo', country: 'Sri Lanka', lon: 79.86, lat: 6.93, tier: 2 },
    { name: 'Ulaanbaatar', country: 'Mongolië', lon: 106.92, lat: 47.92, tier: 2 },
    { name: 'Peking', country: 'China', lon: 116.41, lat: 39.90, tier: 1 },
    { name: 'Taipei', country: 'Taiwan', lon: 121.57, lat: 25.03, tier: 2 },
    { name: 'Pyongyang', country: 'Noord-Korea', lon: 125.76, lat: 39.04, tier: 2, pos: 'left' },
    { name: 'Seoel', country: 'Zuid-Korea', lon: 126.98, lat: 37.57, tier: 1, pos: 'right' },
    { name: 'Tokio', country: 'Japan', lon: 139.69, lat: 35.69, tier: 1 },
    { name: 'Naypyidaw', country: 'Myanmar', lon: 96.13, lat: 19.76, tier: 2 },
    { name: 'Bangkok', country: 'Thailand', lon: 100.50, lat: 13.76, tier: 1 },
    { name: 'Vientiane', country: 'Laos', lon: 102.63, lat: 17.97, tier: 3 },
    { name: 'Phnom Penh', country: 'Cambodja', lon: 104.92, lat: 11.56, tier: 3 },
    { name: 'Hanoi', country: 'Vietnam', lon: 105.85, lat: 21.03, tier: 2 },
    { name: 'Kuala Lumpur', country: 'Maleisië', lon: 101.69, lat: 3.14, tier: 2 },
    { name: 'Bandar Seri Begawan', country: 'Brunei', lon: 114.95, lat: 4.90, tier: 3 },
    { name: 'Manilla', country: 'Filipijnen', lon: 120.98, lat: 14.60, tier: 1 },
    { name: 'Jakarta', country: 'Indonesië', lon: 106.85, lat: -6.21, tier: 1 },
    { name: 'Dili', country: 'Oost-Timor', lon: 125.57, lat: -8.56, tier: 3 },

    // Oceanië
    { name: 'Canberra', country: 'Australië', lon: 149.13, lat: -35.28, tier: 1 },
    { name: 'Wellington', country: 'Nieuw-Zeeland', lon: 174.78, lat: -41.29, tier: 1 },
    { name: 'Port Moresby', country: 'Papoea-Nieuw-Guinea', lon: 147.18, lat: -9.44, tier: 2 },
    { name: 'Suva', country: 'Fiji', lon: 178.44, lat: -18.14, tier: 2 },
    { name: 'Honiara', country: 'Salomonseilanden', lon: 159.95, lat: -9.43, tier: 3 },
    { name: 'Port Vila', country: 'Vanuatu', lon: 168.32, lat: -17.73, tier: 3 }
  ];

  // Belangrijke wereldrivieren (Nederlandse namen, lengte in km, positie & schuine hoek langs rivier)
  const MAJOR_RIVERS = [
    // Europa
    { name: 'Rijn', km: 1230, lon: 6.7, lat: 50.8, rot: -55, tier: 2 },
    { name: 'Donau', km: 2850, lon: 21.5, lat: 44.9, rot: 14, tier: 1 },
    { name: 'Wolga', km: 3530, lon: 46.8, lat: 51.8, rot: -58, tier: 1 },
    { name: 'Dnjepr', km: 2200, lon: 33.4, lat: 49.0, rot: 35, tier: 2 },
    { name: 'Elbe', km: 1094, lon: 11.6, lat: 52.7, rot: -38, tier: 2 },
    { name: 'Loire', km: 1006, lon: 0.7, lat: 47.4, rot: -8, tier: 2 },
    { name: 'Rhône', km: 813, lon: 4.8, lat: 44.9, rot: -82, tier: 2 },
    { name: 'Po', km: 652, lon: 10.6, lat: 45.0, rot: 6, tier: 2 },
    { name: 'Taag', km: 1007, lon: -5.8, lat: 39.7, rot: -12, tier: 2 },

    // Afrika
    { name: 'Nijl', km: 6650, lon: 31.8, lat: 21.5, rot: -80, tier: 1 },
    { name: 'Congo', km: 4700, lon: 21.5, lat: 1.5, rot: -20, tier: 1 },
    { name: 'Niger', km: 4180, lon: -0.8, lat: 15.8, rot: 22, tier: 1 },
    { name: 'Zambezi', km: 2574, lon: 29.0, lat: -16.1, rot: 12, tier: 1 },
    { name: 'Oranjerivier', km: 2200, lon: 20.8, lat: -28.6, rot: 8, tier: 2 },

    // Azië
    { name: 'Jangtsekiang', km: 6300, lon: 111.5, lat: 30.2, rot: -8, tier: 1 },
    { name: 'Gele Rivier', km: 5464, lon: 111.2, lat: 36.2, rot: -6, tier: 1 },
    { name: 'Ganges', km: 2525, lon: 83.2, lat: 25.5, rot: 16, tier: 1 },
    { name: 'Indus', km: 3180, lon: 70.6, lat: 28.8, rot: -48, tier: 1 },
    { name: 'Mekong', km: 4350, lon: 104.6, lat: 15.6, rot: 65, tier: 1 },
    { name: 'Brahmaputra', km: 2900, lon: 92.8, lat: 26.8, rot: -14, tier: 2 },
    { name: 'Eufraat & Tigris', km: 2800, lon: 43.2, lat: 33.4, rot: 36, tier: 1 },
    { name: 'Ob', km: 3650, lon: 70.5, lat: 61.5, rot: -62, tier: 1 },
    { name: 'Jenisej', km: 4090, lon: 89.2, lat: 62.5, rot: -78, tier: 1 },
    { name: 'Lena', km: 4400, lon: 127.8, lat: 63.8, rot: -74, tier: 1 },
    { name: 'Amoer', km: 2824, lon: 129.0, lat: 49.0, rot: 16, tier: 2 },

    // Noord-Amerika
    { name: 'Mississippi', km: 3730, lon: -90.6, lat: 34.5, rot: -78, tier: 1 },
    { name: 'Missouri', km: 3767, lon: -101.2, lat: 45.4, rot: 26, tier: 2 },
    { name: 'Rio Grande', km: 3051, lon: -103.5, lat: 29.2, rot: 38, tier: 2 },
    { name: 'Colorado', km: 2330, lon: -112.5, lat: 35.8, rot: -42, tier: 2 },
    { name: 'St. Lawrence', km: 1197, lon: -71.5, lat: 47.0, rot: -32, tier: 2 },
    { name: 'Mackenzie', km: 1738, lon: -124.8, lat: 63.5, rot: -55, tier: 1 },
    { name: 'Yukon', km: 3190, lon: -152.0, lat: 65.2, rot: -10, tier: 2 },

    // Zuid-Amerika
    { name: 'Amazone', km: 6400, lon: -62.5, lat: -3.2, rot: -5, tier: 1 },
    { name: 'Paraná', km: 4880, lon: -58.8, lat: -29.2, rot: -66, tier: 1 },
    { name: 'Orinoco', km: 2140, lon: -65.2, lat: 7.7, rot: -14, tier: 2 },
    { name: 'São Francisco', km: 2914, lon: -42.5, lat: -11.5, rot: -56, tier: 2 },

    // Oceanië
    { name: 'Murray-Darling', km: 2508, lon: 143.5, lat: -34.2, rot: -12, tier: 1 }
  ];

  // Grote gebergten (Nederlandse namen & oriëntatie voor de Gebergten-kaartlaag)
  const MOUNTAIN_RANGES = [
    { name: 'ALPEN', lon: 10.5, lat: 46.8, rot: -10, tier: 1 },
    { name: 'PYRENEEËN', lon: 0.5, lat: 42.7, rot: 12, tier: 2 },
    { name: 'SCANDINAVISCH HOOGLAND', lon: 12.2, lat: 64.5, rot: -58, tier: 2 },
    { name: 'KARPATEN', lon: 23.8, lat: 47.6, rot: 35, tier: 2 },
    { name: 'KAUKASUS', lon: 43.2, lat: 42.6, rot: 20, tier: 1 },
    { name: 'OERAL', lon: 59.8, lat: 59.5, rot: -84, tier: 1 },
    { name: 'HIMALAYA', lon: 84.8, lat: 28.6, rot: 20, tier: 1 },
    { name: 'TIBETAANS PLATEAU', lon: 88.5, lat: 33.4, rot: 0, tier: 1 },
    { name: 'TIENSJAN', lon: 78.5, lat: 42.2, rot: -10, tier: 2 },
    { name: 'ALTAJ', lon: 89.0, lat: 48.2, rot: 25, tier: 2 },
    { name: 'ZAGROS', lon: 49.0, lat: 32.2, rot: 42, tier: 2 },
    { name: 'ANDES', lon: -69.5, lat: -22.0, rot: -80, tier: 1 },
    { name: 'ROCKY MOUNTAINS', lon: -112.5, lat: 45.5, rot: 60, tier: 1 },
    { name: 'APPALACHEN', lon: -80.2, lat: 37.8, rot: -46, tier: 1 },
    { name: 'SIERRA MADRE', lon: -104.5, lat: 24.5, rot: 56, tier: 2 },
    { name: 'ATLASGEBERGTE', lon: -3.5, lat: 32.8, rot: -16, tier: 1 },
    { name: 'ETHIOPISCH HOOGLAND', lon: 38.8, lat: 9.8, rot: 0, tier: 2 },
    { name: 'DRAKENSBERGEN', lon: 29.0, lat: -29.2, rot: -35, tier: 2 },
    { name: 'GREAT DIVIDING RANGE', lon: 147.8, lat: -27.5, rot: -74, tier: 1 }
  ];

  // ========================================================================
  // Zeestromen op aarde & de 5 grote subtropische gyres (kringstromen)
  // ========================================================================
  const CURRENT_LEGEND_ITEMS = [
    {
      id: 'warm',
      name: 'Warme zeestroom',
      code: 'Evenaar → polen',
      color: '#C8432E',
      info: 'Warme zeestromen voeren warm tropisch water richting hogere breedten. Ze maken kustgebieden warmer en natter — de Golfstroom en Noord-Atlantische Drift zorgen bijvoorbeeld voor ons milde West-Europese zeeklimaat.'
    },
    {
      id: 'cold',
      name: 'Koude zeestroom',
      code: 'Polen → evenaar',
      color: '#1762A6',
      info: 'Koude zeestromen voeren koud polair of opwellend diepzeewater richting de evenaar. Ze koelen kusten af en remmen neerslag, waardoor kustwoestijnen zoals de Atacama (Humboldtstroom) en Namib (Benguelastroom) ontstaan.'
    },
    {
      id: 'gyre',
      name: 'Subtropische gyre (5×)',
      code: 'NH ↻ · ZH ↺',
      color: '#C68B2C',
      info: 'Een gyre is een gigantische kringstroom in een oceaanbekken, aangedreven door passaten, westenwinden en het Corioliseffect: met de klok mee (↻) op het noordelijk halfrond en tegen de klok in (↺) op het zuidelijk halfrond. In het rustige centrum hoopt drijvend plastic (plasticsoep) zich op.'
    }
  ];

  const OCEAN_GYRES = [
    {
      id: 'na-gyre',
      name: 'Noord-Atlantische Gyre',
      lines: ['NOORD-ATLANTISCHE', 'GYRE'],
      lon: -44,
      lat: 28,
      rx: 42,
      ry: 24,
      dir: 'cw',
      dirLabel: '↻ met de klok mee (NH)'
    },
    {
      id: 'sa-gyre',
      name: 'Zuid-Atlantische Gyre',
      lines: ['ZUID-ATLANTISCHE', 'GYRE'],
      lon: -16,
      lat: -24,
      rx: 42,
      ry: 24,
      dir: 'ccw',
      dirLabel: '↺ tegen de klok in (ZH)'
    },
    {
      id: 'np-gyre',
      name: 'Noord-Pacifische Gyre',
      lines: ['NOORD-PACIFISCHE', 'GYRE'],
      lon: -150,
      lat: 28,
      rx: 56,
      ry: 24,
      dir: 'cw',
      dirLabel: '↻ met de klok mee (NH)'
    },
    {
      id: 'sp-gyre',
      name: 'Zuid-Pacifische Gyre',
      lines: ['ZUID-PACIFISCHE', 'GYRE'],
      lon: -124,
      lat: -25,
      rx: 56,
      ry: 24,
      dir: 'ccw',
      dirLabel: '↺ tegen de klok in (ZH)'
    },
    {
      id: 'in-gyre',
      name: 'Indische Gyre',
      lines: ['INDISCHE', 'GYRE'],
      lon: 78,
      lat: -26,
      rx: 44,
      ry: 22,
      dir: 'ccw',
      dirLabel: '↺ tegen de klok in (ZH)'
    }
  ];

  // Alle grote oppervlaktezeestromen (vloeiende oceanische routes in [lon, lat], opgesplitst bij ±180°)
  const OCEAN_CURRENTS = [
    // --- NOORD-ATLANTISCHE GYRE (↻) + subpolaire takken ---
    {
      id: 'na-eq',
      name: 'Noord-Equatoriale stroom',
      temp: 'warm',
      gyre: 'na-gyre',
      pts: [[-23, 15], [-38, 14], [-55, 16], [-69, 21]],
      label: { lon: -45, lat: 11.5, rot: -4, tier: 2 }
    },
    {
      id: 'gulf-stream',
      name: 'Golfstroom',
      temp: 'warm',
      gyre: 'na-gyre',
      pts: [[-77, 25], [-74, 33], [-62, 39], [-44, 43]],
      label: { lon: -63, lat: 37, rot: -24, tier: 1 }
    },
    {
      id: 'na-drift',
      name: 'Noord-Atlantische Drift',
      temp: 'warm',
      gyre: 'na-gyre',
      pts: [[-44, 43], [-28, 49], [-12, 57], [4, 65]],
      label: { lon: -24, lat: 53.5, rot: -26, tier: 1 }
    },
    {
      id: 'canary',
      name: 'Canarische stroom',
      temp: 'cold',
      gyre: 'na-gyre',
      pts: [[-18, 41], [-18, 31], [-20, 22], [-23, 16]],
      label: { lon: -21, lat: 29, rot: 80, tier: 1 }
    },
    {
      id: 'labrador',
      name: 'Labradorstroom',
      temp: 'cold',
      gyre: null,
      pts: [[-56, 61], [-50, 52], [-53, 44]],
      label: { lon: -50, lat: 54.5, rot: 62, tier: 2 }
    },
    {
      id: 'east-greenland',
      name: 'Oost-Groenlandstroom',
      temp: 'cold',
      gyre: null,
      pts: [[-12, 73], [-28, 65], [-40, 59]],
      label: { lon: -27, lat: 68, rot: -32, tier: 2 }
    },

    // --- ZUID-ATLANTISCHE GYRE (↺) ---
    {
      id: 'sa-eq',
      name: 'Zuid-Equatoriale stroom',
      temp: 'warm',
      gyre: 'sa-gyre',
      pts: [[5, -4], [-11, -5], [-25, -7], [-34, -10]],
      label: { lon: -16, lat: -3, rot: 7, tier: 2 }
    },
    {
      id: 'brazil',
      name: 'Braziliëstroom',
      temp: 'warm',
      gyre: 'sa-gyre',
      pts: [[-35, -13], [-38, -22], [-46, -32], [-51, -39]],
      label: { lon: -42, lat: -27, rot: -55, tier: 1 }
    },
    {
      id: 'sa-current',
      name: 'Zuid-Atlantische stroom',
      temp: 'cold',
      gyre: 'sa-gyre',
      pts: [[-44, -43], [-24, -44], [-4, -41], [10, -36]],
      label: { lon: -18, lat: -46.5, rot: -6, tier: 2 }
    },
    {
      id: 'benguela',
      name: 'Benguelastroom',
      temp: 'cold',
      gyre: 'sa-gyre',
      pts: [[12, -33], [9, -23], [7, -14], [5, -6]],
      label: { lon: 6, lat: -21, rot: 78, tier: 1 }
    },

    // --- NOORD-PACIFISCHE GYRE (↻) + subpolaire takken ---
    {
      id: 'np-eq-e',
      name: 'Noord-Equatoriale stroom',
      temp: 'warm',
      gyre: 'np-gyre',
      pts: [[-114, 15], [-136, 14], [-158, 14], [-179, 14]],
      label: { lon: -146, lat: 11, rot: 0, tier: 1 }
    },
    {
      id: 'np-eq-w',
      name: 'Noord-Equatoriale stroom',
      temp: 'warm',
      gyre: 'np-gyre',
      pts: [[179, 14], [158, 14], [140, 16], [129, 20]],
      label: { lon: 154, lat: 11.5, rot: -4, tier: 2 }
    },
    {
      id: 'kuroshio',
      name: 'Kuroshio',
      temp: 'warm',
      gyre: 'np-gyre',
      pts: [[127, 22], [134, 30], [145, 36], [163, 39], [179, 41]],
      label: { lon: 147, lat: 33.5, rot: -22, tier: 1 }
    },
    {
      id: 'np-current',
      name: 'Noord-Pacifische stroom',
      temp: 'warm',
      gyre: 'np-gyre',
      pts: [[-179, 41], [-158, 42], [-139, 42], [-128, 39]],
      label: { lon: -154, lat: 45, rot: 0, tier: 1 }
    },
    {
      id: 'california',
      name: 'Californiëstroom',
      temp: 'cold',
      gyre: 'np-gyre',
      pts: [[-127, 38], [-123, 30], [-118, 22], [-114, 16]],
      label: { lon: -124, lat: 27, rot: 62, tier: 1 }
    },
    {
      id: 'oyashio',
      name: 'Oyashio',
      temp: 'cold',
      gyre: null,
      pts: [[164, 52], [155, 45], [146, 39]],
      label: { lon: 158, lat: 49, rot: -38, tier: 2 }
    },
    {
      id: 'alaska',
      name: 'Alaskastroom',
      temp: 'warm',
      gyre: null,
      pts: [[-134, 44], [-136, 52], [-148, 56]],
      label: { lon: -140, lat: 53, rot: 26, tier: 2 }
    },

    // --- ZUID-PACIFISCHE GYRE (↺) ---
    {
      id: 'sp-eq-e',
      name: 'Zuid-Equatoriale stroom',
      temp: 'warm',
      gyre: 'sp-gyre',
      pts: [[-86, -4], [-114, -5], [-148, -7], [-179, -9]],
      label: { lon: -128, lat: -3.5, rot: 4, tier: 1 }
    },
    {
      id: 'sp-eq-w',
      name: 'Zuid-Equatoriale stroom',
      temp: 'warm',
      gyre: 'sp-gyre',
      pts: [[179, -9], [166, -12], [156, -18]],
      label: { lon: 168, lat: -10, rot: 14, tier: 2 }
    },
    {
      id: 'east-aus',
      name: 'Oost-Australische stroom',
      temp: 'warm',
      gyre: 'sp-gyre',
      pts: [[155, -20], [156, -29], [154, -37], [162, -42]],
      label: { lon: 160, lat: -29, rot: 82, tier: 1 }
    },
    {
      id: 'sp-current-w',
      name: 'Zuid-Pacifische stroom',
      temp: 'cold',
      gyre: 'sp-gyre',
      pts: [[164, -44], [179, -45]],
      label: null
    },
    {
      id: 'sp-current-e',
      name: 'Zuid-Pacifische stroom',
      temp: 'cold',
      gyre: 'sp-gyre',
      pts: [[-179, -45], [-144, -46], [-110, -45], [-82, -41]],
      label: { lon: -130, lat: -48.5, rot: -2, tier: 2 }
    },
    {
      id: 'humboldt',
      name: 'Humboldtstroom (Peru)',
      temp: 'cold',
      gyre: 'sp-gyre',
      pts: [[-78, -38], [-76, -26], [-80, -15], [-85, -6]],
      label: { lon: -81, lat: -24, rot: 78, tier: 1 }
    },

    // --- INDISCHE GYRE (↺) ---
    {
      id: 'in-eq',
      name: 'Zuid-Equatoriale stroom',
      temp: 'warm',
      gyre: 'in-gyre',
      pts: [[104, -12], [86, -12], [68, -12], [53, -14]],
      label: { lon: 78, lat: -9.5, rot: 0, tier: 2 }
    },
    {
      id: 'agulhas',
      name: 'Agulhasstroom',
      temp: 'warm',
      gyre: 'in-gyre',
      pts: [[42, -16], [39, -24], [33, -32], [22, -37]],
      label: { lon: 36, lat: -29, rot: -52, tier: 1 }
    },
    {
      id: 'in-south',
      name: 'Zuid-Indische stroom',
      temp: 'cold',
      gyre: 'in-gyre',
      pts: [[28, -41], [54, -42], [82, -41], [104, -37]],
      label: { lon: 68, lat: -44, rot: -3, tier: 2 }
    },
    {
      id: 'west-aus',
      name: 'West-Australische stroom',
      temp: 'cold',
      gyre: 'in-gyre',
      pts: [[109, -34], [110, -25], [109, -17], [105, -13]],
      label: { lon: 105.5, lat: -24, rot: 86, tier: 1 }
    },

    // --- ANTARCTISCHE CIRCUMPOLAIRE STROOM (Westwinddrift) ---
    {
      id: 'acc-1',
      name: 'Antarctische Circumpolaire Stroom',
      temp: 'cold',
      gyre: null,
      pts: [[-176, -57], [-122, -58], [-69, -58]],
      label: { lon: -125, lat: -61, rot: 0, tier: 2 }
    },
    {
      id: 'acc-2',
      name: 'Antarctische Circumpolaire Stroom (Westwinddrift)',
      temp: 'cold',
      gyre: null,
      pts: [[-58, -57], [0, -56], [58, -56]],
      label: { lon: 0, lat: -59.5, rot: 0, tier: 1 }
    },
    {
      id: 'acc-3',
      name: 'Antarctische Circumpolaire Stroom',
      temp: 'cold',
      gyre: null,
      pts: [[66, -56], [122, -57], [176, -57]],
      label: { lon: 120, lat: -60.5, rot: 0, tier: 2 }
    }
  ];

  function getDensityClass(val) {
    if (val == null || isNaN(val)) return null;
    for (let i = 0; i < DENSITY_CLASSES.length; i++) {
      if (val < DENSITY_CLASSES[i].max) return DENSITY_CLASSES[i];
    }
    return DENSITY_CLASSES[DENSITY_CLASSES.length - 1];
  }

  return {
    DENSITY_CLASSES,
    DENSITY_BY_ISO3,
    COUNTRY_OVERRIDES,
    CAPITALS,
    MAJOR_RIVERS,
    MOUNTAIN_RANGES,
    CURRENT_LEGEND_ITEMS,
    OCEAN_GYRES,
    OCEAN_CURRENTS,
    getDensityClass
  };
})();
