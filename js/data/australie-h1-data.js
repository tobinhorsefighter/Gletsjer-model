/* ==========================================================================
   Meneer Sijs · De Geo (1 havo/vwo · Hoofdstuk 1 Australië)
   Oefenmodule: Australië & Kaartvaardigheden — 41 interactieve opgaven
   Volledig gelijkgetrokken met alle opgaven uit Bron W20, Oefentoets (9),
   Ronde 1 (21), Ronde 2 (12) en Ronde 3 (8).
   ========================================================================== */

window.AUSTRALIE_H1_DATA = (function () {
  'use strict';

  const CONCEPTS = [
    {
      id: 'Gradennet-begrippen',
      label: 'Gradennet-begrippen',
      round: 'ronde1',
      desc: 'Weten wat de nulmeridiaan, evenaar, parallellen (breedtecirkels) en meridianen zijn.'
    },
    {
      id: 'Plaats zoeken op coördinaten',
      label: 'Plaats zoeken op coördinaten',
      round: 'ronde1',
      desc: 'Met N.B./Z.B. en O.L./W.L. de juiste plek of stad op de wereldkaart aanwijzen.'
    },
    {
      id: 'Coördinaten aflezen',
      label: 'Coördinaten aflezen',
      round: 'ronde1',
      desc: 'Vanaf een rode vlag op de wereldkaart de juiste breedte- en lengtegraad bepalen.'
    },
    {
      id: 'Rekenen met schaal & afstand',
      label: 'Rekenen met schaal & afstand',
      round: 'ronde2',
      subTab: '2a',
      desc: 'Met de liniaal meten in cm en via de kaartschaal omrekenen naar echte kilometers.'
    },
    {
      id: 'Kaartonderdelen herkennen',
      label: 'Kaartonderdelen herkennen',
      round: 'ronde2',
      subTab: '2b',
      desc: 'Titel, noordpijl, legenda en schaal direct op een kaart herkennen en aanwijzen.'
    },
    {
      id: 'Schaalniveaus (lokaal t/m mondiaal)',
      label: 'Schaalniveaus (lokaal t/m mondiaal)',
      round: 'ronde2',
      subTab: '2c',
      desc: 'Voorbeelden koppelen aan lokaal, regionaal, nationaal of mondiaal en uitzoomen begrijpen.'
    },
    {
      id: 'Natuurlandschap vs. Ingericht landschap',
      label: 'Natuurlandschap vs. Ingericht landschap',
      round: 'ronde3',
      subTab: '3a',
      desc: 'Onderscheid maken tussen ongerepte natuur en door de mens ingericht landschap.'
    },
    {
      id: 'Bevolkingsdichtheid vs. Bevolkingsspreiding',
      label: 'Bevolkingsdichtheid vs. Bevolkingsspreiding',
      round: 'ronde3',
      subTab: '3b',
      desc: 'Het verschil uitleggen tussen dichtheid (inw./km²) en spreiding over Australië.'
    }
  ];

  // --------------------------------------------------------------------------
  // Bron W20: Exacte 16 wereldsteden met coördinaten (#1 t/m #16)
  // --------------------------------------------------------------------------
  const BRON_W20 = [
    { nr: 1,  coordText: '13° N.B. 100° O.L.', lat:  13, lon:  100, land: 'Thailand',            hoofdstad: 'Bangkok' },
    { nr: 2,  coordText: '19° N.B. 99° W.L.',  lat:  19, lon:  -99, land: 'Mexico',              hoofdstad: 'Mexico-Stad' },
    { nr: 3,  coordText: '12° Z.B. 77° W.L.',  lat: -12, lon:  -77, land: 'Peru',                hoofdstad: 'Lima' },
    { nr: 4,  coordText: '39° N.B. 33° O.L.',  lat:  39, lon:   33, land: 'Turkije',             hoofdstad: 'Ankara' },
    { nr: 5,  coordText: '51° N.B. 0° W.L.',   lat:  51, lon:    0, land: 'Verenigd Koninkrijk', hoofdstad: 'Londen' },
    { nr: 6,  coordText: '34° Z.B. 58° W.L.',  lat: -34, lon:  -58, land: 'Argentinië',          hoofdstad: 'Buenos Aires' },
    { nr: 7,  coordText: '35° N.B. 139° O.L.', lat:  35, lon:  139, land: 'Japan',               hoofdstad: 'Tokyo' },
    { nr: 8,  coordText: '55° N.B. 37° O.L.',  lat:  55, lon:   37, land: 'Rusland',             hoofdstad: 'Moskou' },
    { nr: 9,  coordText: '39° N.B. 77° W.L.',  lat:  39, lon:  -77, land: 'Verenigde Staten',    hoofdstad: 'Washington' },
    { nr: 10, coordText: '25° Z.B. 28° O.L.',  lat: -25, lon:   28, land: 'Zuid-Afrika',         hoofdstad: 'Pretoria' },
    { nr: 11, coordText: '49° N.B. 2° O.L.',   lat:  49, lon:    2, land: 'Frankrijk',           hoofdstad: 'Parijs' },
    { nr: 12, coordText: '15° Z.B. 48° W.L.',  lat: -15, lon:  -48, land: 'Brazilië',            hoofdstad: 'Brasília' },
    { nr: 13, coordText: '40° N.B. 116° O.L.', lat:  40, lon:  116, land: 'China',               hoofdstad: 'Beijing' },
    { nr: 14, coordText: '45° N.B. 75° W.L.',  lat:  45, lon:  -75, land: 'Canada',              hoofdstad: 'Ottawa' },
    { nr: 15, coordText: '36° Z.B. 149° O.L.', lat: -36, lon:  149, land: 'Australië',           hoofdstad: 'Canberra' },
    { nr: 16, coordText: '52° N.B. 5° O.L.',   lat:  52, lon:    5, land: 'Nederland',           hoofdstad: 'Amsterdam' }
  ];

  // --------------------------------------------------------------------------
  // Regio-zoom presets voor de interactieve SVG-wereldkaart (viewBox 1000x500)
  // --------------------------------------------------------------------------
  const WORLD_REGIONS = [
    { id: 'world',    label: 'Wereld',    vb: [0, 14, 1000, 431],   latStep: 20, lonStep: 30 },
    { id: 'europe',   label: 'Europa',    vb: [435, 52, 210, 96],   latStep: 10, lonStep: 15 },
    { id: 'namerica', label: 'N-Amerika', vb: [72, 20, 360, 165],   latStep: 10, lonStep: 20 },
    { id: 'samerica', label: 'Z-Amerika', vb: [148, 200, 394, 180], latStep: 10, lonStep: 20 },
    { id: 'africa',   label: 'Afrika',    vb: [345, 142, 405, 185], latStep: 10, lonStep: 20 },
    { id: 'asia',     label: 'Azië',      vb: [565, 80, 415, 190],  latStep: 10, lonStep: 20 },
    { id: 'oceania',  label: 'Australië', vb: [730, 245, 270, 138], latStep: 10, lonStep: 15 }
  ];

  // --------------------------------------------------------------------------
  // RONDE 1: Coördinaten-jacht (exacte 21 opgaven)
  // Filter-sets:
  //   'all'   -> Volledige set (21)
  //   'toets' -> Oefentoets (9)
  //   'w20'   -> Bron W20 (16)
  // --------------------------------------------------------------------------
  const ROUND1_TASKS = [
    {
      id: 'r1-nulmeridiaan',
      kind: 'concept-input',
      sets: ['all', 'toets'],
      concept: 'Gradennet-begrippen',
      source: 'Coördinaten oefenen · Vraag 1',
      prompt: 'Wat is de naam van de lijn die vanaf de noordpool over Greenwich naar de zuidpool loopt?',
      subprompt: 'Kijk naar de opgelichte verticale lijn op 0° lengte op de wereldkaart.',
      accepted: ['nulmeridiaan', 'de nulmeridiaan', 'nul-meridiaan', 'de nul-meridiaan', '0-meridiaan'],
      displayAnswer: 'de nulmeridiaan',
      highlightLine: { type: 'lon', value: 0 },
      hint: 'Deze lijn ligt op 0° lengte en loopt recht door Londen (Greenwich). Vanaf deze lijn meten we Oosterlengte (O.L.) en Westerlengte (W.L.).',
      explain: 'De lijn op 0° lengte die van de noordpool over Greenwich (Londen) naar de zuidpool loopt, heet de <strong>nulmeridiaan</strong>.'
    },
    {
      id: 'r1-canberra',
      kind: 'map-click',
      sets: ['all', 'w20'],
      concept: 'Plaats zoeken op coördinaten',
      source: 'Bron W20 · Nr. 15',
      place: 'Canberra',
      country: 'Australië',
      coordDisplay: '36° Z.B. 149° O.L.',
      lat: -36,
      lon: 149,
      realLat: -35.28,
      realLon: 149.13,
      regionZoom: 'oceania',
      prompt: 'Klik zo precies mogelijk op de plek van dit coördinaat op de wereldkaart.',
      hint: 'Zoek ten zuiden van de evenaar (36° Z.B.) en ver ten oosten van de nulmeridiaan (149° O.L.) — je komt uit in het zuidoosten van Australië!'
    },
    {
      id: 'r1-parallel',
      kind: 'concept-mc',
      sets: ['all', 'toets'],
      concept: 'Gradennet-begrippen',
      source: 'Coördinaten oefenen · Vraag 2',
      prompt: 'Wat is een ander woord voor breedtecirkel?',
      subprompt: 'Let op de horizontale lijnen die evenwijdig aan de evenaar lopen.',
      highlightLine: { type: 'parallels' },
      options: [
        { text: 'Parallel', correct: true },
        { text: 'Meridiaan', correct: false, why: 'Een meridiaan is een lengtecirkel (loopt van noordpool naar zuidpool), niet een breedtecirkel.' },
        { text: 'Lengtecirkel', correct: false, why: 'Lengtecirkels lopen verticaal van pool naar pool (O.L./W.L.). Breedtecirkels lopen horizontaal.' },
        { text: 'Noorderbreedte', correct: false, why: 'Noorderbreedte (N.B.) geeft aan dat een plek ten noorden van de evenaar ligt, het is niet het woord voor de cirkel zelf.' }
      ],
      hint: 'Breedtecirkels lopen allemaal evenwijdig aan elkaar — in de wiskunde en aardrijkskunde noem je evenwijdige lijnen ook wel ...',
      explain: 'Een ander woord voor breedtecirkel is <strong>parallel</strong>, omdat alle breedtecirkels evenwijdig (parallel) aan de evenaar lopen.'
    },
    {
      id: 'r1-bangkok',
      kind: 'map-find-city',
      sets: ['all', 'toets', 'w20'],
      concept: 'Plaats zoeken op coördinaten',
      source: 'Coördinaten oefenen · Vraag 3 & Bron W20 · Nr. 1',
      coordDisplay: '13° N.B. 100° O.L.',
      lat: 13,
      lon: 100,
      place: 'Bangkok',
      country: 'Thailand',
      regionZoom: 'asia',
      prompt: 'Welke plaats ligt er op de coördinaten 13° N.B. 100° O.L.?',
      subprompt: 'Volg de lijnen op de kaart en klik op de juiste plaats of kies het antwoord hieronder.',
      candidates: [
        { name: 'Bangkok',  country: 'Thailand',    lat:  13.75, lon: 100.50, correct: true,  labelDx:  10, labelDy:  16 },
        { name: 'Yangong',  country: 'Myanmar',     lat:  16.87, lon:  96.20, correct: false, labelDx: -10, labelDy: -10, why: 'Yangong (Yangon) ligt iets noordwestelijker op ongeveer 17° N.B. 96° O.L.' },
        { name: 'Luanda',   country: 'Angola',      lat:  -8.84, lon:  13.23, correct: false, labelDx: -10, labelDy:  16, why: 'Let op: Luanda ligt ten zuiden van de evenaar (9° Z.B.) in Afrika, niet op 13° N.B. 100° O.L.!' },
        { name: 'Kaapstad', country: 'Zuid-Afrika', lat: -33.92, lon:  18.42, correct: false, labelDx:  10, labelDy:  16, why: 'Let op: Kaapstad ligt ver op het zuidelijk halfrond (34° Z.B. 18° O.L.) in Zuid-Afrika.' }
      ],
      hint: '13° N.B. ligt net boven de evenaar, en 100° O.L. ligt ver naar rechts in Zuidoost-Azië (Thailand).'
    },
    {
      id: 'r1-mexico',
      kind: 'read-input',
      sets: ['all', 'toets', 'w20'],
      concept: 'Coördinaten aflezen',
      source: 'Coördinaten oefenen · Vraag 7 & Bron W20 · Nr. 2',
      place: 'Mexico-Stad',
      country: 'Mexico',
      lat: 19.43,
      lon: -99.13,
      targetLat: 19.5,
      targetLon: -99.5,
      tolDeg: 3,
      displayCoords: '19° N.B. 99° W.L. (afgerond ook 20° N.B. 100° W.L.)',
      regionZoom: 'namerica',
      prompt: 'Noteer de coördinaten van de plaats Mexico-Stad.',
      subprompt: 'Kijk naar de rode vlag op de kaart en lees eerst de breedte (N.B./Z.B.) en daarna de lengte (O.L./W.L.) af.',
      hint: 'Mexico-Stad ligt boven de evenaar (N.B., net onder 20°) en links van de nulmeridiaan (W.L., vlak bij 100°).'
    },
    {
      id: 'r1-amsterdam',
      kind: 'map-click',
      sets: ['all', 'w20'],
      concept: 'Plaats zoeken op coördinaten',
      source: 'Bron W20 · Nr. 16',
      place: 'Amsterdam',
      country: 'Nederland',
      coordDisplay: '52° N.B. 5° O.L.',
      lat: 52,
      lon: 5,
      realLat: 52.37,
      realLon: 4.90,
      regionZoom: 'europe',
      prompt: 'Klik op de wereldkaart op de plek van 52° N.B. 5° O.L.',
      hint: 'Gebruik gerust de zoomknop "Europa"! 52° N.B. ligt in West-Europa, net rechts (oostelijk) van de nulmeridiaan (5° O.L.).'
    },
    {
      id: 'r1-brasilia',
      kind: 'map-find-city',
      sets: ['all', 'toets', 'w20'],
      concept: 'Plaats zoeken op coördinaten',
      source: 'Coördinaten oefenen · Vraag 4 & Bron W20 · Nr. 12',
      coordDisplay: '15° Z.B. 48° W.L.',
      lat: -15,
      lon: -48,
      place: 'Brasília',
      country: 'Brazilië',
      regionZoom: 'samerica',
      prompt: 'Welke plaats ligt er op de coördinaten 15° Z.B. 48° W.L.?',
      subprompt: 'Let extra goed op Z.B. (ten zuiden van de evenaar) en W.L. (ten westen van de nulmeridiaan).',
      candidates: [
        { name: 'Brasília', country: 'Brazilië', lat: -15.79, lon: -47.88, correct: true,  labelDx:  10, labelDy:   5 },
        { name: 'Valdivia', country: 'Chili',    lat: -39.81, lon: -73.25, correct: false, labelDx: -10, labelDy:  16, why: 'Valdivia ligt ook in Zuid-Amerika, maar veel zuidelijker en westelijker (40° Z.B. 73° W.L.).' },
        { name: 'Atlanta',  country: 'VS',       lat:  33.75, lon: -84.39, correct: false, labelDx: -10, labelDy: -10, why: 'Let op: Atlanta ligt op het noordelijk halfrond (34° N.B.), maar je zoekt Zuiderbreedte (15° Z.B.)!' },
        { name: 'Milaan',   country: 'Italië',   lat:  45.46, lon:   9.19, correct: false, labelDx:  10, labelDy: -10, why: 'Let op: Milaan ligt op 45° N.B. 9° O.L. in Europa — precies het tegenovergestelde halfrond!' }
      ],
      hint: '15° Z.B. ligt onder de evenaar, en 48° W.L. ligt links van de nulmeridiaan — midden in Zuid-Amerika (Brazilië).'
    },
    {
      id: 'r1-qaanaaq',
      kind: 'read-input',
      sets: ['all', 'toets'],
      concept: 'Coördinaten aflezen',
      source: 'Coördinaten oefenen · Vraag 8',
      place: 'Qaanaaq',
      country: 'Groenland',
      lat: 77.47,
      lon: -69.23,
      targetLat: 78,
      targetLon: -70,
      tolDeg: 3,
      displayCoords: '78° N.B. 70° W.L.',
      regionZoom: 'namerica',
      prompt: 'Noteer de coördinaten van de plaats Qaanaaq.',
      subprompt: 'Qaanaaq ligt helemaal in het hoge noordwesten van Groenland. Lees de graden nauwkeurig af!',
      hint: 'Kijk helemaal bovenaan de kaart: vlak onder de 80° N.B.-lijn (78° N.B.) en tussen 60° W.L. en 80° W.L. (70° W.L.).'
    },
    {
      id: 'r1-lima',
      kind: 'map-click',
      sets: ['all', 'w20'],
      concept: 'Plaats zoeken op coördinaten',
      source: 'Bron W20 · Nr. 3',
      place: 'Lima',
      country: 'Peru',
      coordDisplay: '12° Z.B. 77° W.L.',
      lat: -12,
      lon: -77,
      realLat: -12.05,
      realLon: -77.04,
      regionZoom: 'samerica',
      prompt: 'Klik op de wereldkaart op de plek van 12° Z.B. 77° W.L.',
      hint: '12° Z.B. ligt iets onder de evenaar; 77° W.L. brengt je naar de westkust van Zuid-Amerika (Peru).'
    },
    {
      id: 'r1-ankara',
      kind: 'read-mc',
      sets: ['all', 'w20'],
      concept: 'Coördinaten aflezen',
      source: 'Bron W20 · Nr. 4',
      place: 'Ankara',
      country: 'Turkije',
      lat: 39,
      lon: 33,
      regionZoom: 'europe',
      prompt: 'Welke coördinaten horen bij de vlag op Ankara (Turkije)?',
      subprompt: 'Pas op voor veelgemaakte instinkers met N.B./Z.B. en O.L./W.L.!',
      options: [
        { text: '39° N.B. 33° O.L.', correct: true },
        { text: '39° Z.B. 33° O.L.', correct: false, why: 'Let op: Ankara ligt ten noorden van de evenaar, dus je zoekt Noorderbreedte (N.B.) in plaats van Zuiderbreedte (Z.B.)!' },
        { text: '39° N.B. 33° W.L.', correct: false, why: 'Let op: Turkije ligt ten oosten (rechts) van de nulmeridiaan, dus het is 33° O.L. en niet 33° W.L.!' },
        { text: '33° N.B. 39° O.L.', correct: false, why: 'Oeps, bijna! Je hebt de breedte- en lengtegraad verwisseld. Ankara ligt vlak onder 40° N.B. (39° N.B.) en rechts van 30° O.L. (33° O.L.).' }
      ],
      hint: 'Ankara ligt boven de evenaar (vlak onder 40° N.B.) en rechts van de nulmeridiaan (iets voorbij 30° O.L.).'
    },
    {
      id: 'r1-cairo',
      kind: 'map-find-city',
      sets: ['all', 'toets'],
      concept: 'Plaats zoeken op coördinaten',
      source: 'Coördinaten oefenen · Vraag 5',
      coordDisplay: '30° N.B. 30° O.L.',
      lat: 30,
      lon: 30,
      place: 'Cairo',
      country: 'Egypte',
      regionZoom: 'africa',
      prompt: 'Welke plaats ligt er op de coördinaten 30° N.B. 30° O.L.?',
      subprompt: 'Een makkelijk te onthouden kruispunt op het gradennet!',
      candidates: [
        { name: 'Cairo',    country: 'Egypte',  lat: 30.04, lon: 31.24, correct: true,  labelDx:  10, labelDy:  14 },
        { name: 'Kampala',  country: 'Oeganda', lat:  0.35, lon: 32.58, correct: false, labelDx:  10, labelDy:  14, why: 'Kampala ligt wel rond 30° O.L., maar precies op de evenaar (0°), niet op 30° N.B.!' },
        { name: 'Madrid',   country: 'Spanje',  lat: 40.42, lon: -3.70, correct: false, labelDx: -10, labelDy: -10, why: 'Madrid ligt noordelijker (40° N.B.) en ten westen van de nulmeridiaan (4° W.L.).' },
        { name: 'Jordanië', country: 'Land',    lat: 31.95, lon: 36.50, correct: false, labelDx:  12, labelDy: -10, why: 'Jordanië is bovendien een land (geen plaats) en ligt verder naar het oosten (36° O.L.).' }
      ],
      hint: 'Volg de lijn van 30° N.B. naar rechts tot je 30° O.L. kruist in het noordoosten van Afrika (Egypte).'
    },
    {
      id: 'r1-londen',
      kind: 'map-click',
      sets: ['all', 'w20'],
      concept: 'Plaats zoeken op coördinaten',
      source: 'Bron W20 · Nr. 5',
      place: 'Londen',
      country: 'Verenigd Koninkrijk',
      coordDisplay: '51° N.B. 0° W.L.',
      lat: 51,
      lon: 0,
      realLat: 51.51,
      realLon: -0.13,
      regionZoom: 'europe',
      prompt: 'Klik op de kaart op 51° N.B. 0° W.L.',
      hint: '0° W.L. ligt precies op de nulmeridiaan! Volg die lijn omhoog tot iets boven de 50° N.B. (Verenigd Koninkrijk).'
    },
    {
      id: 'r1-miami',
      kind: 'read-input',
      sets: ['all', 'toets'],
      concept: 'Coördinaten aflezen',
      source: 'Coördinaten oefenen · Vraag 9',
      place: 'Miami',
      country: 'Verenigde Staten',
      lat: 25.76,
      lon: -80.19,
      targetLat: 25,
      targetLon: -80,
      tolDeg: 3,
      displayCoords: '25° N.B. 80° W.L.',
      regionZoom: 'namerica',
      prompt: 'Noteer de coördinaten van de plaats Miami.',
      subprompt: 'Miami ligt op het zuidelijke puntje van het schiereiland Florida (VS).',
      hint: 'Miami ligt boven de evenaar tussen 20° en 30° N.B. (25° N.B.) en precies op de 80° W.L.-lijn!'
    },
    {
      id: 'r1-parijs',
      kind: 'map-find-city',
      sets: ['all', 'toets', 'w20'],
      concept: 'Plaats zoeken op coördinaten',
      source: 'Coördinaten oefenen · Vraag 6 & Bron W20 · Nr. 11',
      coordDisplay: '49° N.B. 2° O.L.',
      lat: 49,
      lon: 2,
      place: 'Parijs',
      country: 'Frankrijk',
      regionZoom: 'europe',
      prompt: 'Welke plaats ligt er op de coördinaten 49° N.B. 2° O.L.?',
      subprompt: 'Let op: 2° O.L. ligt heel dicht bij de nulmeridiaan!',
      candidates: [
        { name: 'Parijs',   country: 'Frankrijk', lat: 48.86, lon:   2.35, correct: true,  labelDx:  10, labelDy:  14 },
        { name: 'Madrid',   country: 'Spanje',    lat: 40.42, lon:  -3.70, correct: false, labelDx: -10, labelDy:  16, why: 'Madrid ligt zuidelijker (40° N.B.) en net ten westen van de nulmeridiaan (4° W.L.).' },
        { name: 'New York', country: 'VS',        lat: 40.71, lon: -74.01, correct: false, labelDx: -10, labelDy:  16, why: 'New York ligt ver aan de overkant van de Atlantische Oceaan op 74° W.L.!' },
        { name: 'Murmansk', country: 'Rusland',   lat: 68.97, lon:  33.08, correct: false, labelDx:  10, labelDy:  -8, why: 'Murmansk ligt helemaal in het noorden van Rusland (69° N.B. 33° O.L.).' }
      ],
      hint: '49° N.B. ligt net onder 50° N.B. in West-Europa, en 2° O.L. ligt net een klein stukje rechts van de nulmeridiaan.'
    },
    {
      id: 'r1-buenos-aires',
      kind: 'read-input',
      sets: ['all', 'w20'],
      concept: 'Coördinaten aflezen',
      source: 'Bron W20 · Nr. 6',
      place: 'Buenos Aires',
      country: 'Argentinië',
      lat: -34.60,
      lon: -58.38,
      targetLat: -34,
      targetLon: -58,
      tolDeg: 3,
      displayCoords: '34° Z.B. 58° W.L.',
      regionZoom: 'samerica',
      prompt: 'Lees de coördinaten af van Buenos Aires (Argentinië).',
      subprompt: 'Let goed op op welk halfrond de pin staat!',
      hint: 'Buenos Aires ligt onder de evenaar (dus Z.B., tussen 30° en 40° Z.B.) en links van de nulmeridiaan (vlak bij 60° W.L.).'
    },
    {
      id: 'r1-tokyo',
      kind: 'map-click',
      sets: ['all', 'w20'],
      concept: 'Plaats zoeken op coördinaten',
      source: 'Bron W20 · Nr. 7',
      place: 'Tokyo',
      country: 'Japan',
      coordDisplay: '35° N.B. 139° O.L.',
      lat: 35,
      lon: 139,
      realLat: 35.68,
      realLon: 139.65,
      regionZoom: 'asia',
      prompt: 'Klik op de wereldkaart op de plek van 35° N.B. 139° O.L.',
      hint: 'Zoek op het noordelijk halfrond (tussen 30° en 40° N.B.) en helemaal rechts op 139° O.L. — op de eilanden van Japan!'
    },
    {
      id: 'r1-washington',
      kind: 'read-mc',
      sets: ['all', 'w20'],
      concept: 'Coördinaten aflezen',
      source: 'Bron W20 · Nr. 9',
      place: 'Washington',
      country: 'Verenigde Staten',
      lat: 39,
      lon: -77,
      regionZoom: 'namerica',
      prompt: 'Welke coördinaten horen bij de vlag op Washington (Verenigde Staten)?',
      subprompt: 'Let goed op of je O.L. of W.L. nodig hebt.',
      options: [
        { text: '39° N.B. 77° W.L.', correct: true },
        { text: '39° N.B. 77° O.L.', correct: false, why: 'Let op: de Verenigde Staten liggen ten westen (links) van de nulmeridiaan, dus je zoekt Westerlengte (W.L.) in plaats van Oosterlengte (O.L.)!' },
        { text: '39° Z.B. 77° W.L.', correct: false, why: 'Let op: Noord-Amerika ligt ten noorden van de evenaar, dus je zoekt Noorderbreedte (N.B.) in plaats van Zuiderbreedte (Z.B.)!' },
        { text: '77° N.B. 39° W.L.', correct: false, why: 'Oeps, breedte en lengte omgewisseld! 77° N.B. zou helemaal op Groenland liggen. Eerst de breedte (39° N.B.), dan de lengte (77° W.L.).' }
      ],
      hint: 'Washington ligt aan de oostkust van de VS: boven de evenaar (vlak onder 40° N.B.) en links van de nulmeridiaan (bij 77° W.L.).'
    },
    {
      id: 'r1-pretoria',
      kind: 'map-click',
      sets: ['all', 'w20'],
      concept: 'Plaats zoeken op coördinaten',
      source: 'Bron W20 · Nr. 10',
      place: 'Pretoria',
      country: 'Zuid-Afrika',
      coordDisplay: '25° Z.B. 28° O.L.',
      lat: -25,
      lon: 28,
      realLat: -25.75,
      realLon: 28.23,
      regionZoom: 'africa',
      prompt: 'Klik op de wereldkaart op de plek van 25° Z.B. 28° O.L.',
      hint: 'Ga ten zuiden van de evenaar naar 25° Z.B. en rechts van de nulmeridiaan naar 28° O.L. — in het zuiden van Afrika!'
    },
    {
      id: 'r1-moskou',
      kind: 'map-click',
      sets: ['all', 'w20'],
      concept: 'Plaats zoeken op coördinaten',
      source: 'Bron W20 · Nr. 8',
      place: 'Moskou',
      country: 'Rusland',
      coordDisplay: '55° N.B. 37° O.L.',
      lat: 55,
      lon: 37,
      realLat: 55.76,
      realLon: 37.62,
      regionZoom: 'europe',
      prompt: 'Klik op de wereldkaart op de plek van 55° N.B. 37° O.L.',
      hint: '55° N.B. ligt iets noordelijker dan Nederland, en 37° O.L. ligt een stuk verder naar het oosten in het Europese deel van Rusland.'
    },
    {
      id: 'r1-beijing',
      kind: 'read-mc',
      sets: ['all', 'w20'],
      concept: 'Coördinaten aflezen',
      source: 'Bron W20 · Nr. 13',
      place: 'Beijing',
      country: 'China',
      lat: 40,
      lon: 116,
      regionZoom: 'asia',
      prompt: 'Welke coördinaten horen bij de vlag op Beijing (China)?',
      subprompt: 'Volg de breedte- en lengtecirkel vanaf de vlag naar de rand van de kaart.',
      options: [
        { text: '40° N.B. 116° O.L.', correct: true },
        { text: '40° Z.B. 116° O.L.', correct: false, why: 'Let op: China ligt op het noordelijk halfrond (boven de evenaar), dus het is 40° N.B. en niet 40° Z.B.!' },
        { text: '40° N.B. 116° W.L.', correct: false, why: 'Let op: Azië ligt ten oosten (rechts) van de nulmeridiaan, dus je hebt 116° O.L. nodig in plaats van W.L.!' },
        { text: '116° N.B. 40° O.L.', correct: false, why: 'Een breedtegraad kan nooit hoger zijn dan 90° (de noordpool)! Je hebt de breedte en lengte omgewisseld.' }
      ],
      hint: 'Beijing ligt precies op de 40° N.B.-lijn in Oost-Azië, net links van 120° O.L.'
    },
    {
      id: 'r1-ottawa',
      kind: 'map-click',
      sets: ['all', 'w20'],
      concept: 'Plaats zoeken op coördinaten',
      source: 'Bron W20 · Nr. 14',
      place: 'Ottawa',
      country: 'Canada',
      coordDisplay: '45° N.B. 75° W.L.',
      lat: 45,
      lon: -75,
      realLat: 45.42,
      realLon: -75.70,
      regionZoom: 'namerica',
      prompt: 'Klik op de wereldkaart op de plek van 45° N.B. 75° W.L.',
      hint: '45° N.B. ligt precies halverwege de evenaar en de noordpool; 75° W.L. ligt in het oosten van Noord-Amerika (Canada).'
    }
  ];

  // --------------------------------------------------------------------------
  // Australië kaartsteden (voor Ronde 2A Liniaal, 2B Kaartonderdelen, 3B)
  // --------------------------------------------------------------------------
  const AUS_CITIES = [
    { id: 'sydney',       name: 'Sydney',        lat: -33.87, lon: 151.21, capital: false, labelDx:  10, labelDy:   4, align: 'start' },
    { id: 'canberra',     name: 'Canberra',      lat: -35.28, lon: 149.13, capital: true,  labelDx: -10, labelDy:  16, align: 'end'   },
    { id: 'melbourne',    name: 'Melbourne',     lat: -37.81, lon: 144.96, capital: false, labelDx: -10, labelDy:  14, align: 'end'   },
    { id: 'brisbane',     name: 'Brisbane',      lat: -27.47, lon: 153.03, capital: false, labelDx:  10, labelDy:   4, align: 'start' },
    { id: 'adelaide',     name: 'Adelaide',      lat: -34.93, lon: 138.60, capital: false, labelDx: -10, labelDy:  12, align: 'end'   },
    { id: 'perth',        name: 'Perth',         lat: -31.95, lon: 115.86, capital: false, labelDx: -10, labelDy:   4, align: 'end'   },
    { id: 'darwin',       name: 'Darwin',        lat: -12.46, lon: 130.84, capital: false, labelDx:  10, labelDy:  -6, align: 'start' },
    { id: 'aliceSprings', name: 'Alice Springs', lat: -23.70, lon: 133.88, capital: false, labelDx: -10, labelDy:  16, align: 'end'   }
  ];

  // --------------------------------------------------------------------------
  // RONDE 2A: Liniaal & Schaalstok (exacte 3 opgaven)
  // --------------------------------------------------------------------------
  const ROUND2_RULER = [
    {
      id: 'r2-ruler-sydney-alice',
      concept: 'Rekenen met schaal & afstand',
      fromCity: 'sydney',
      toCity: 'aliceSprings',
      scaleDenom: 20000000,
      scaleLabel: '1 : 20.000.000',
      kmPerCm: 200,
      answerMode: 'input',
      expectedKm: 2024,
      minKm: 1750,
      maxKm: 2300,
      prompt: 'Hoeveel km is het hemelsbreed ongeveer van Sydney naar Alice Springs bij schaal 1 : 20.000.000?',
      subprompt: 'Sleep de twee bolletjes van de liniaal op Sydney en Alice Springs (of klik op de twee steden), lees de centimeters af en reken om naar kilometers!',
      hint: 'Truc voor de schaal: haal 5 nullen weg van 20.000.000 → 1 cm op de kaart = 200 km in het echt. Vermenigvuldig het aantal gemeten centimeters (≈ 10,1 cm) met 200!',
      explain: 'Op schaal 1 : 20.000.000 is 1 cm = 200 km. Van Sydney naar Alice Springs meet je ongeveer 10,1 cm → 10,1 × 200 km ≈ <strong>2.000 km</strong> (hemelsbreed 2.024 km).'
    },
    {
      id: 'r2-ruler-darwin-alice',
      concept: 'Rekenen met schaal & afstand',
      fromCity: 'darwin',
      toCity: 'aliceSprings',
      scaleDenom: 20000000,
      scaleLabel: '1 : 20.000.000',
      kmPerCm: 200,
      answerMode: 'mc',
      expectedKm: 1290,
      prompt: 'Meet de afstand van Darwin naar Alice Springs met de liniaal. Hoeveel km is dit ongeveer bij schaal 1 : 20.000.000?',
      subprompt: 'Zet de liniaal van Darwin (noorden) naar Alice Springs (midden) en kies het beste antwoord.',
      options: [
        { text: 'Ongeveer 1.300 km', correct: true },
        { text: 'Ongeveer 130 km', correct: false, why: 'Let op je nullen! Bij 1 : 20.000.000 is 1 cm = 200 km (niet 20 km). 6,4 cm × 200 km = ±1.300 km.' },
        { text: 'Ongeveer 650 km', correct: false, why: 'Je hebt ongeveer 6,4 cm gemeten × 100 gedaan, maar bij 1 : 20.000.000 is 1 cm gelijk aan 200 km (6,4 × 200 ≈ 1.300 km).' },
        { text: 'Ongeveer 13.000 km', correct: false, why: 'Dat is een nul te veel! 13.000 km is breder dan heel Europa en Azië samen. Haal 5 nullen weg: 20.000.000 cm = 200 km.' }
      ],
      hint: 'De liniaal tussen Darwin en Alice Springs is ongeveer 6,4 cm. Bij schaal 1 : 20.000.000 is elke centimeter 200 km waard.',
      explain: 'Tussen Darwin en Alice Springs meet je ongeveer 6,4 cm. Bij 1 cm = 200 km geeft dat 6,4 × 200 ≈ <strong>1.300 km</strong> (exact 1.290 km).'
    },
    {
      id: 'r2-ruler-perth-sydney',
      concept: 'Rekenen met schaal & afstand',
      fromCity: 'perth',
      toCity: 'sydney',
      scaleDenom: 25000000,
      scaleLabel: '1 : 25.000.000',
      kmPerCm: 250,
      answerMode: 'mc',
      expectedKm: 3290,
      prompt: 'Nu verandert de schaal naar 1 : 25.000.000! Hoeveel km vlieg je hemelsbreed ongeveer van Perth naar Sydney?',
      subprompt: 'Let op: bij 1 : 25.000.000 is 1 cm op de kaart 250 km waard. Meet eerst met de liniaal!',
      options: [
        { text: 'Ongeveer 3.300 km', correct: true },
        { text: 'Ongeveer 1.320 km', correct: false, why: 'Je keek naar het aantal centimeters (≈ 13,2 cm), maar vergeet niet te vermenigvuldigen met 250 km per cm!' },
        { text: 'Ongeveer 2.600 km', correct: false, why: 'Let op de nieuwe schaal: niet 1 cm = 200 km, maar 1 : 25.000.000 betekent 1 cm = 250 km (13,2 × 250 ≈ 3.300 km).' },
        { text: 'Ongeveer 33.000 km', correct: false, why: 'Een nul te veel! Haal bij cm → km altijd 5 nullen weg van het schaalgetal: 25.000.000 cm = 250 km.' }
      ],
      hint: 'Haal 5 nullen weg van 25.000.000 → 1 cm = 250 km. Van Perth (westkust) naar Sydney (oostkust) meet je ongeveer 13,2 cm.',
      explain: 'Bij schaal 1 : 25.000.000 is 1 cm = 250 km. Van Perth naar Sydney meet je ruim 13 cm → 13,2 × 250 ≈ <strong>3.300 km</strong> (echte afstand: 3.290 km).'
    }
  ];

  // --------------------------------------------------------------------------
  // RONDE 2B: Kaartonderdelen (exacte 4 opgaven & volgorde)
  // --------------------------------------------------------------------------
  const ROUND2_PARTS = [
    {
      id: 'r2-part-legenda',
      concept: 'Kaartonderdelen herkennen',
      targetPart: 'legenda',
      label: 'Legenda',
      prompt: 'Klik op de kaart op het onderdeel dat uitlegt wat alle kleuren en symbolen betekenen.',
      hint: 'Zoek naar het vakje linksonder op de kaart waar de symbolen voor steden, woestijn en regenwoud worden verklaard.',
      explain: 'Goed gezien! De <strong>legenda</strong> legt uit wat elke kleur, lijn en symbool op de kaart betekent.'
    },
    {
      id: 'r2-part-noordpijl',
      concept: 'Kaartonderdelen herkennen',
      targetPart: 'noordpijl',
      label: 'Noordpijl',
      prompt: 'Klik op het kaartonderdeel waarmee je direct ziet waar het noorden is.',
      hint: 'Kijk rechtsboven op de kaart naar het pijlsymbool met de letter N.',
      explain: 'Precies! De <strong>noordpijl</strong> wijst aan waar het noorden is. Zo kun je ook makkelijk oost, zuid en west bepalen.'
    },
    {
      id: 'r2-part-titel',
      concept: 'Kaartonderdelen herkennen',
      targetPart: 'titel',
      label: 'Titel',
      prompt: 'Klik op het kaartonderdeel dat vertelt waar de kaart over gaat.',
      hint: 'Kijk helemaal bovenaan in de kaartbalk.',
      explain: 'Helemaal goed! De <strong>titel</strong> staat bovenaan en vertelt meteen het onderwerp en gebied van de kaart.'
    },
    {
      id: 'r2-part-schaal',
      concept: 'Kaartonderdelen herkennen',
      targetPart: 'schaal',
      label: 'Schaal (schaalstok & breukschaal)',
      prompt: 'Klik op het kaartonderdeel waarmee je afstanden op de kaart kunt omrekenen naar echte kilometers.',
      hint: 'Kijk rechtsonder op de kaart naar de balk met kilometers en de verhouding 1 : 20.000.000.',
      explain: 'Top! De <strong>schaal</strong> (schaalstok en getalschaal 1 : 20.000.000) laat zien hoeveel keer de werkelijkheid is verkleind.'
    }
  ];

  // --------------------------------------------------------------------------
  // RONDE 2C: Schaalniveaus (exacte 4 kaarten + 1 uitzoomvraag)
  // --------------------------------------------------------------------------
  const ROUND2_LEVELS = {
    levels: ['Lokaal', 'Regionaal', 'Nationaal', 'Mondiaal'],
    cards: [
      {
        id: 'r2-sl-lokaal',
        concept: 'Schaalniveaus (lokaal t/m mondiaal)',
        text: 'Een stadsplattegrond van de binnenstad van Sydney met de haven, het Opera House en de straten.',
        answer: 'Lokaal',
        hint: 'Het gaat om één stad of wijk — je kunt gebouwen en straten zien.',
        explain: '<strong>Lokaal</strong>: een klein gebied zoals een dorp, wijk of één stad (Sydney).'
      },
      {
        id: 'r2-sl-regionaal',
        concept: 'Schaalniveaus (lokaal t/m mondiaal)',
        text: 'De Australische deelstaat Queensland met de kuststeden en het Great Barrier Reef.',
        answer: 'Regionaal',
        hint: 'Groter dan één stad, maar kleiner dan het hele land Australië.',
        explain: '<strong>Regionaal</strong>: een deel van een land of gebied (zoals de deelstaat Queensland of de Outback).'
      },
      {
        id: 'r2-sl-nationaal',
        concept: 'Schaalniveaus (lokaal t/m mondiaal)',
        text: 'Een overzichtskaart van heel Australië met alle zes deelstaten, de grote steden en de hoofdstad Canberra.',
        answer: 'Nationaal',
        hint: 'Je bekijkt precies één heel land binnen zijn landsgrenzen.',
        explain: '<strong>Nationaal</strong>: een volledig land (heel Australië).'
      },
      {
        id: 'r2-sl-mondiaal',
        concept: 'Schaalniveaus (lokaal t/m mondiaal)',
        text: 'De scheepvaartroutes voor ijzererts en wol tussen Australië, China, Europa en de Verenigde Staten.',
        answer: 'Mondiaal',
        hint: 'Het speelt zich af over de hele aarde en verbindt meerdere werelddelen.',
        explain: '<strong>Mondiaal</strong>: op wereldschaal, verdeeld over de hele aarde.'
      }
    ],
    insight: {
      id: 'r2-zoom-inzicht',
      concept: 'Schaalniveaus (lokaal t/m mondiaal)',
      prompt: 'Je zoomt uit van een stadsplattegrond van Sydney (lokaal) naar een kaart van heel Australië (nationaal). Wat verandert er?',
      options: [
        { text: 'Je ziet een groter gebied, maar minder details (straten verdwijnen).', correct: true },
        { text: 'Je ziet een kleiner gebied en veel meer details.', correct: false, why: 'Dat gebeurt juist als je inzoomt! Bij uitzoomen wordt het gebied op de kaart groter en zie je minder kleine details.' },
        { text: 'Je ziet een groter gebied én meer kleine details zoals huizen.', correct: false, why: 'Op een kaart van heel Australië passen losse huizen en straten niet meer — je ziet dus juist minder details.' },
        { text: 'Het schaalniveau blijft gelijk, alleen de kleuren veranderen.', correct: false, why: 'Je gaat van lokaal (Sydney) naar nationaal (Australië): het schaalniveau verandert dus wel degelijk!' }
      ],
      hint: 'Denk aan Google Maps: als je uitzoomt van je eigen straat naar heel Nederland, zie je dan meer of minder kleine straatjes?',
      explain: 'Hoe verder je uitzoomt (van lokaal naar nationaal of mondiaal), hoe <strong>groter het afgebeelde gebied</strong> wordt en hoe <strong>minder details</strong> je ziet.'
    }
  };

  // --------------------------------------------------------------------------
  // RONDE 3A: Natuurlandschap vs. Ingericht landschap (exacte 6 kaarten)
  // --------------------------------------------------------------------------
  const ROUND3_SORT = [
    {
      id: 'r3-uluru',
      concept: 'Natuurlandschap vs. Ingericht landschap',
      title: 'Uluru (Ayers Rock) in de Outback',
      desc: 'Een enorme rode zandsteenrots midden in de droge woestijn van Centraal-Australië.',
      category: 'natuur',
      svgKey: 'uluru',
      explain: 'Uluru is een <strong>natuurlandschap</strong>: de rots en de omringende woestijn zijn door natuurlijke processen (verwering en erosie) ontstaan.'
    },
    {
      id: 'r3-sydney-bridge',
      concept: 'Natuurlandschap vs. Ingericht landschap',
      title: 'Sydney Harbour Bridge & skyline',
      desc: 'Een drukke havenstad met stalen boogbrug, wolkenkrabbers, snelwegen en woonwijken.',
      category: 'ingericht',
      svgKey: 'sydney',
      explain: 'De haven van Sydney is een <strong>ingericht landschap</strong>: mensen hebben hier bruggen, gebouwen, wegen en havens aangelegd.'
    },
    {
      id: 'r3-regenwoud',
      concept: 'Natuurlandschap vs. Ingericht landschap',
      title: 'Daintree tropisch regenwoud',
      desc: 'Dicht, vochtig oerwoud in het noordoosten van Queensland vol varens, lianen en wilde dieren.',
      category: 'natuur',
      svgKey: 'rainforest',
      explain: 'Het tropisch regenwoud is een <strong>natuurlandschap</strong>: dit bos groeit hier van nature door het warme, natte klimaat, zonder dat mensen het hebben aangeplant.'
    },
    {
      id: 'r3-mijnbouw',
      concept: 'Natuurlandschap vs. Ingericht landschap',
      title: 'Dagbouwmijnbouw in West-Australië',
      desc: 'Diepe, trapsgewijze groeves met grote graafmachines en spoorlijnen voor het winnen van ijzererts.',
      category: 'ingericht',
      svgKey: 'mining',
      explain: 'Mijnbouw vormt een <strong>ingericht landschap</strong>: de mens verandert het aardoppervlak ingrijpend om grondstoffen te winnen en te vervoeren.'
    },
    {
      id: 'r3-akkers',
      concept: 'Natuurlandschap vs. Ingericht landschap',
      title: 'Uitgestrekte graanakkers & schapenstations',
      desc: 'Rechte percelen landbouwgrond, omheiningen, waterputten en boerderijen voor wol en tarwe.',
      category: 'ingericht',
      svgKey: 'farm',
      explain: 'Akkers en veeteeltstations zijn een <strong>ingericht landschap</strong>: mensen hebben de oorspronkelijke natuur omgevormd voor landbouw en veeteelt.'
    },
    {
      id: 'r3-reef',
      concept: 'Natuurlandschap vs. Ingericht landschap',
      title: 'Great Barrier Reef (koraalrif)',
      desc: 'Duizenden kilometers levend koraal in de warme kustzee voor het noordoosten van Australië.',
      category: 'natuur',
      svgKey: 'reef',
      explain: 'Het Great Barrier Reef is een <strong>natuurlandschap</strong>: het koraalrif is over duizenden jaren volledig door de natuur gevormd.'
    }
  ];

  // --------------------------------------------------------------------------
  // RONDE 3B: Bevolkingsdichtheid & -spreiding (exacte 3 regio's + 2 vragen)
  // --------------------------------------------------------------------------
  const ROUND3_POP = {
    regions: [
      {
        id: 'oostkust',
        shortName: 'Zuidoost- & Oostkust',
        name: 'Zuidoost- & Oostkust (Sydney, Melbourne, Brisbane)',
        tag: 'Dichtbevolkt',
        density: 'Dichtbevolkt (tot > 400 inw./km² rond steden)',
        why: 'Gematigd tot subtropisch klimaat, voldoende neerslag, vruchtbare grond, havens en veel werkgelegenheid.',
        color: '#B03A2E'
      },
      {
        id: 'outback',
        shortName: 'De Outback',
        name: 'De Outback (Centraal-Australië, rond Alice Springs)',
        tag: 'Zeer dunbevolkt',
        density: 'Zeer dunbevolkt (vaak < 0,1 inw./km²)',
        why: 'Droog woestijn- en steppeklimaat met extreme hitte en weinig zoet water. Vooral mijnbouw, grote veeboerderijen en natuur.',
        color: '#C99B58'
      },
      {
        id: 'zuidwest',
        shortName: 'Zuidwestkust',
        name: 'Zuidwestkust (rond Perth)',
        tag: 'Matig tot dichtbevolkt',
        density: 'Matig tot dichtbevolkt rond Perth',
        why: 'Mediterraans klimaat met zachte, nattere winters, vruchtbaar landbouwgebied en belangrijke havenstad aan de Indische Oceaan.',
        color: '#2F6F5E'
      }
    ],
    questions: [
      {
        id: 'r3-pop-1',
        concept: 'Bevolkingsdichtheid vs. Bevolkingsspreiding',
        badge: '3B · Vraag 1 / 2',
        context: 'Australië telt gemiddeld ongeveer 3,5 inwoners per km², maar bijna 90% van alle Australiërs woont in een smalle strook langs de oost-, zuidoost- en zuidwestkust. De enorme Outback in het binnenland is bijna leeg.',
        prompt: 'Welk begrip beschrijft HOE de inwoners over Australië verdeeld zijn (veel mensen aan de kust, heel weinig in de Outback)?',
        options: [
          { text: 'Bevolkingsspreiding', correct: true },
          { text: 'Bevolkingsdichtheid', correct: false, why: 'Let op het verschil! Bevolkingsdichtheid is een gemiddeld getal (inwoners per km², in Australië ±3,5). De verdeling over het land heet <strong>bevolkingsspreiding</strong>.' },
          { text: 'Bevolkingsgroei', correct: false, why: 'Bevolkingsgroei gaat over of het aantal inwoners in de tijd toeneemt of afneemt, niet over waar ze wonen.' },
          { text: 'Natuurlandschap', correct: false, why: 'Natuurlandschap zegt iets over de natuur, niet over hoe mensen over een land verdeeld zijn.' }
        ],
        hint: 'Kijk goed naar het woord: hoe zijn mensen over het gebied "verspreid" (verdeeld)?',
        explain: '<strong>Bevolkingsspreiding</strong> geeft aan hoe de inwoners over een gebied verdeeld zijn. In Australië is die spreiding heel ongelijk: dichtbevolkt aan de kusten en bijna leeg in het droge binnenland.'
      },
      {
        id: 'r3-pop-2',
        concept: 'Bevolkingsdichtheid vs. Bevolkingsspreiding',
        badge: '3B · Vraag 2 / 2',
        context: 'Australië heeft ongeveer 27 miljoen inwoners op een oppervlakte van 7,7 miljoen km² (gemiddeld ±3,5 inwoners per km²; in Nederland is dat ruim 520 per km²). Toch wonen er in de stad Sydney ruim 5 miljoen mensen dicht op elkaar.',
        prompt: 'Welke conclusie over Australië is juist?',
        options: [
          { text: 'Australië heeft als geheel een lage bevolkingsdichtheid, maar een zeer ongelijke bevolkingsspreiding.', correct: true },
          { text: 'Australië heeft als geheel een hoge bevolkingsdichtheid, omdat er ruim 5 miljoen mensen in Sydney wonen.', correct: false, why: 'Let op: bevolkingsdichtheid bereken je over het hele land (27 miljoen ÷ 7,7 miljoen km² ≈ 3,5 inwoners/km²). Dat is juist een héél lage dichtheid!' },
          { text: 'Australië heeft een gelijke bevolkingsspreiding, omdat het gemiddelde overal 3,5 inwoners per km² is.', correct: false, why: 'Een gemiddelde zegt niets over de verdeling! In Sydney wonen miljoenen mensen op een klein oppervlak, terwijl de Outback bijna leeg is — dus een ongelijke spreiding.' },
          { text: 'Bevolkingsdichtheid en bevolkingsspreiding betekenen in Australië precies hetzelfde.', correct: false, why: 'Het zijn twee verschillende begrippen: dichtheid = gemiddeld aantal inwoners per km²; spreiding = hoe de inwoners over het land verdeeld zijn.' }
        ],
        hint: 'Vergelijk het lage landelijke gemiddelde (3,5 inwoners/km²) met het enorme contrast tussen de drukke kuststeden en de lege Outback.',
        explain: 'Helemaal goed! Met gemiddeld <strong>3,5 inwoners per km²</strong> is de <strong>bevolkingsdichtheid</strong> heel laag, maar omdat bijna iedereen aan de vruchtbare, nattere kusten woont, is de <strong>bevolkingsspreiding</strong> erg ongelijk.'
      }
    ]
  };

  return {
    CONCEPTS,
    BRON_W20,
    WORLD_REGIONS,
    ROUND1_TASKS,
    AUS_CITIES,
    ROUND2_RULER,
    ROUND2_PARTS,
    ROUND2_LEVELS,
    ROUND3_SORT,
    ROUND3_POP,
    TOTAL_TASKS:
      ROUND1_TASKS.length +
      ROUND2_RULER.length +
      ROUND2_PARTS.length +
      ROUND2_LEVELS.cards.length +
      1 +
      ROUND3_SORT.length +
      ROUND3_POP.questions.length
  };
})();
