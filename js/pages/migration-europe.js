/* ==========================================================================
   GeoAtlas / Meneer Sijs — Interactieve Migratiekaart Europa (2 havo)
   Sluit aan op De Geo (10e editie) · Klas 2 · H4 §4.4 Bronnen: Fort Europa
   Ondergrond: Echt OSM / Terrarium DEM schaduwreliëf + Natural Earth 110m
   ========================================================================== */

(function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  // Exact dezelfde equirectangular-projectie (0..1000 x 0..500) als world-map.js & world-countries-iso.js
  function proj(lon, lat) {
    const x = ((lon + 180) / 360) * 1000;
    const y = ((90 - lat) / 180) * 500;
    return [x, y];
  }

  // EU-27 lidstaten (ISO-A3) voor het tonen van de EU-buitengrens ('Fort Europa')
  const EU_ISO3 = new Set([
    'AUT', 'BEL', 'BGR', 'HRV', 'CYP', 'CZE', 'DNK', 'EST', 'FIN', 'FRA',
    'DEU', 'GRC', 'HUN', 'IRL', 'ITA', 'LVA', 'LTU', 'LUX', 'MLT', 'NLD',
    'POL', 'PRT', 'ROU', 'SVK', 'SVN', 'ESP', 'SWE'
  ]);

  const TRANSIT_ISO3 = new Set(['TUR', 'LBY', 'TUN', 'MAR', 'DZA', 'MRT', 'SEN', 'SRB', 'BIH', 'BLR', 'EGY', 'NER']);
  const ORIGIN_ISO3 = new Set(['SYR', 'AFG', 'UKR', 'MLI', 'SDN', 'ERI', 'SOM', 'IRQ', 'PAK', 'NGA', 'GIN', 'BGD']);

  // Regio-zoom presets (in 0..1000 x 0..500 wereldcoördinaten, verhouding 16:10)
  const PRESETS = {
    all:  { x: 430.5, y: 69.0,  w: 256.0, h: 160.0 },
    med:  { x: 472.0, y: 112.0, w: 120.0, h: 75.0 },
    west: { x: 432.0, y: 124.0, w: 92.0,  h: 57.5 },
    east: { x: 522.0, y: 84.0,  w: 116.0, h: 72.5 }
  };

  // ========================================================================
  // 1. JAARCIJFERS & 2-HAVO SAMENVATTINGEN (2015–2025)
  // ========================================================================
  const YEARS = [2015, 2016, 2018, 2022, 2023, 2024, 2025];

  const YEAR_META = {
    2015: {
      tag: 'Grote vluchtelingencrisis',
      frontexTotal: 1822000,
      ukraineTotal: 0,
      asylumTotal: 1322000,
      legalTotal: '± 2,4 mln / jaar',
      summary: 'In 2015 kwamen ruim 1,8 miljoen mensen zonder papieren de EU binnen — een record. Vooral veel vluchtelingen uit Syrië staken vanuit Turkije over naar Griekenland en liepen via de Balkan verder naar West-Europa.'
    },
    2016: {
      tag: 'Afspraak met Turkije',
      frontexTotal: 511000,
      ukraineTotal: 0,
      asylumTotal: 1260000,
      legalTotal: '± 2,8 mln / jaar',
      summary: 'In maart 2016 sloot de EU een akkoord met Turkije om boten tegen te houden. Daardoor daalde de route naar Griekenland sterk en werd de zeeroute van Libië naar Italië weer belangrijker.'
    },
    2018: {
      tag: 'Minder boten, verschuiving naar Spanje',
      frontexTotal: 150100,
      ukraineTotal: 0,
      asylumTotal: 647000,
      legalTotal: '± 3,2 mln / jaar',
      summary: 'Het laagste aantal illegale oversteken in jaren (~150.000). Omdat de kustwacht bij Libië strenger werd, weken migranten uit naar Marokko en Spanje: het zogenoemde waterbedeffect.'
    },
    2022: {
      tag: 'Oorlog in Oekraïne & drukke Balkan',
      frontexTotal: 330000,
      ukraineTotal: 4800000,
      asylumTotal: 966000,
      legalTotal: '± 3,7 mln / jaar',
      summary: 'Door de Russische inval vluchtten miljoenen Oekraïners legaal naar de EU. Zij kregen direct opvang en tellen niet mee als illegale migratie. Wel steeg de illegale landroute via de Balkan flink.'
    },
    2023: {
      tag: 'Druk op Italië & Canarische Eilanden',
      frontexTotal: 380000,
      ukraineTotal: 5100000,
      asylumTotal: 1049000,
      legalTotal: '± 4,0 mln / jaar',
      summary: 'Ongeveer 380.000 illegale grensoverschrijdingen. De gevaarlijke zeeroute van Tunesië en Libië naar Italië was het drukst, terwijl steeds meer houten boten koers zetten naar de Canarische Eilanden.'
    },
    2024: {
      tag: 'Flinke daling (-38%) & topjaar Canarische Eilanden',
      frontexTotal: 239000,
      ukraineTotal: 5300000,
      asylumTotal: 912000,
      legalTotal: '± 4,2 mln / jaar',
      summary: 'Het totaal daalde met 38% door strenge controles op de Balkan en afspraken met Tunesië. Tegelijk bereikte de gevaarlijke oceaanroute naar de Canarische Eilanden een record van bijna 47.000 mensen.'
    },
    2025: {
      tag: 'Verdere daling (-26%) & meer luchtroutes',
      frontexTotal: 178000,
      ukraineTotal: 5350000,
      asylumTotal: 670000,
      legalTotal: '± 4,2 mln / jaar',
      summary: 'Met ~178.000 detecties zakte de illegale instroom naar het laagste punt sinds 2021. Ook de route naar de Canarische Eilanden daalde sterk (-63%). Opvallend: mensen uit Venezuela (per vliegtuig) vormden in 2025 de grootste groep asielzoekers.'
    }
  };

  // ========================================================================
  // 2. MIGRATIEROUTES IN 2-HAVO TAAL (MET REALISTISCHE GEO-COÖRDINATEN)
  // ========================================================================
  const ROUTES = [
    {
      id: 'central-med',
      name: 'Centraal-Mediterraanse route',
      shortName: 'Italië (over zee)',
      category: 'sea',
      categoryLabel: 'Over zee (illegaal)',
      color: '#B03A2E',
      volumes: { 2015: 153900, 2016: 181400, 2018: 23500, 2022: 105600, 2023: 158000, 2024: 67000, 2025: 66000 },
      unit: 'detecties (Frontex)',
      points: [
        [13.5, 13.5], [13.2, 22.0], [13.2, 32.9], [12.6, 35.5], [14.3, 37.4], [14.0, 41.2], [10.6, 46.5]
      ],
      feeder: [[10.7, 34.8], [12.6, 35.5]], // Sfax (Tunesië) -> Lampedusa
      origins: ['Bangladesh', 'Egypte', 'Tunesië', 'Syrië', 'Guinee', 'Eritrea'],
      summary: 'Dit is al jaren een van de drukste én gevaarlijkste routes naar Europa. Migranten vertrekken vanaf de kust van Libië en Tunesië richting het Italiaanse eiland Lampedusa en Sicilië.',
      push: 'Armoede, hoge werkloosheid, onrust in Libië en de Sahel, en soms geweld of gebrek aan vrijheid.',
      pull: 'Kans op werk, hogere lonen en een veiliger leven in Italië, Frankrijk of Duitsland.',
      journey: 'Via de Sahara (bijv. Agadez in Niger) naar kuststeden als Tripoli en Sfax. Daarna in overvolle rubber- of vissersboten over open zee — een levensgevaarlijke oversteek.',
      fortEuropa: 'Frontex en de Italiaanse kustwacht patrouilleren op zee. De EU maakte ook afspraken met Tunesië en Libië om boten al bij vertrek tegen te houden.'
    },
    {
      id: 'east-med',
      name: 'Oost-Mediterraanse route',
      shortName: 'Griekenland (over zee)',
      category: 'sea',
      categoryLabel: 'Over zee (illegaal)',
      color: '#C97A24',
      volumes: { 2015: 885400, 2016: 182300, 2018: 56600, 2022: 43900, 2023: 60000, 2024: 69400, 2025: 51000 },
      unit: 'detecties (Frontex)',
      points: [
        [63.0, 33.5], [49.0, 34.8], [37.5, 36.6], [27.1, 38.4], [26.2, 39.2], [23.7, 38.0], [21.6, 40.8]
      ],
      feeder: [[21.8, 32.5], [24.8, 35.2]], // Oost-Libië -> Kreta (opkomend 2024-2025)
      origins: ['Afghanistan', 'Syrië', 'Egypte', 'Soedan', 'Palestijnse gebieden'],
      summary: 'Mensen uit het Midden-Oosten en Azië reizen via doorvoerland Turkije naar de Griekse eilanden (zoals Lesbos) of Cyprus. Sinds 2024 steken ook boten over van Oost-Libië naar Kreta.',
      push: 'Oorlog en onveiligheid (Syrië, Soedan), onderdrukking in Afghanistan en economische problemen.',
      pull: 'Veiligheid, asielbescherming, goed onderwijs en familie die al in Europa woont.',
      journey: 'Vaak een lange reis over land door Iran en Turkije. Daarna een korte maar gevaarlijke boottocht over de Egeïsche Zee of over de landgrens bij de rivier de Evros.',
      fortEuropa: 'In 2016 sprak de EU met Turkije af dat Turkije vluchtelingen opvangt in ruil voor geld. Griekenland bouwde ook hekken langs de landgrens.'
    },
    {
      id: 'west-balkan',
      name: 'Westelijke Balkanroute',
      shortName: 'Balkan (over land)',
      category: 'land',
      categoryLabel: 'Over land (illegaal)',
      color: '#8F6320',
      volumes: { 2015: 764000, 2016: 130300, 2018: 5900, 2022: 145600, 2023: 99000, 2024: 21500, 2025: 12500 },
      unit: 'detecties (Frontex)',
      points: [
        [23.0, 40.7], [21.4, 42.0], [20.5, 44.8], [19.4, 46.0], [16.4, 48.2], [11.6, 48.9]
      ],
      origins: ['Syrië', 'Turkije', 'Afghanistan', 'Irak', 'Marokko'],
      summary: 'Een landroute door Zuidoost-Europa. Migranten reizen via Servië en Bosnië richting Hongarije en Kroatië om uiteindelijk in Oostenrijk, Duitsland of Nederland te komen.',
      push: 'Oorlog en armoede in het Midden-Oosten en weinig toekomstperspectief in opvangkampen onderweg.',
      pull: 'Sterke economie en opvangmogelijkheden in West-Europese landen als Duitsland en Nederland.',
      journey: 'Lopend door bossen en over bergpaden, of verstopt in busjes van mensensmokkelaars. Vooral in de winter is de reis koud en gevaarlijk.',
      fortEuropa: 'Hongarije bouwde een lang grenshek met prikkeldraad en camera’s. Ook Kroatië en Servië verscherpten de controles, waardoor het aantal oversteken na 2023 sterk daalde.'
    },
    {
      id: 'west-africa',
      name: 'West-Afrikaanse route (Canarische Eilanden)',
      shortName: 'Canarische Eilanden',
      category: 'sea',
      categoryLabel: 'Over zee (illegaal)',
      color: '#7D3B5E',
      volumes: { 2015: 900, 2016: 700, 2018: 1300, 2022: 15500, 2023: 40400, 2024: 47000, 2025: 17500 },
      unit: 'detecties (Frontex)',
      points: [
        [-14.5, 13.5], [-17.4, 14.7], [-17.0, 20.9], [-16.6, 28.2], [-7.5, 36.8], [-3.7, 40.4]
      ],
      origins: ['Mali', 'Senegal', 'Mauritanië', 'Marokko', 'Guinee'],
      summary: 'Migranten uit West-Afrika varen over de open Atlantische Oceaan naar de Canarische Eilanden. Die eilanden liggen bij Afrika, maar horen bij Spanje — en dus bij de Europese Unie!',
      push: 'Geweld in Mali en de Sahel, droogte, hoge jeugdwerkloosheid en overbevissing voor de kust van Senegal.',
      pull: 'Werk in de landbouw, bouw of horeca in Spanje en Frankrijk om geld naar huis te kunnen sturen.',
      journey: 'Een dagenlange oversteek (soms meer dan 1.000 km!) in open houten vissersboten over ruwe oceaan. Door hoge golven en stromingen is dit de dodelijkste route.',
      fortEuropa: 'In 2024 was er een grote piek. Door nieuwe afspraken en extra patrouilles met Mauritanië en Senegal zakte het aantal boten in 2025 met ruim 60%.'
    },
    {
      id: 'west-med',
      name: 'West-Mediterraanse route',
      shortName: 'Spanje / Gibraltar',
      category: 'sea',
      categoryLabel: 'Over zee & hek (illegaal)',
      color: '#2B6E52',
      volumes: { 2015: 7000, 2016: 10000, 2018: 57000, 2022: 15200, 2023: 16900, 2024: 14500, 2025: 13500 },
      unit: 'detecties (Frontex)',
      points: [
        [-4.2, 29.8], [-5.4, 35.8], [-5.3, 36.2], [-3.7, 40.4], [2.3, 48.8]
      ],
      feeder: [[2.5, 36.7], [-0.5, 38.4]], // Algerije -> Zuidoost-Spanje
      origins: ['Algerije', 'Marokko', 'Mali', 'Guinee'],
      summary: 'De kortste afstand tussen Afrika en Europa is maar 14 kilometer: de Straat van Gibraltar. Daarnaast heeft Spanje twee kleine gebieden op Afrikaanse bodem: Ceuta en Melilla.',
      push: 'Weinig werk voor jongeren in Noord- en West-Afrika en armoede.',
      pull: 'Nabijheid van Spanje, kans op werk en een al bestaande gemeenschap in Spanje en Frankrijk.',
      journey: 'Per snelle boot vanuit Marokko of Algerije naar Zuid-Spanje, of door over de hoge grenshekken bij de Spaanse enclaves Ceuta en Melilla te klimmen.',
      fortEuropa: 'Rond Ceuta en Melilla staan dubbele hekken van 6 tot 10 meter hoog met wachtposten — een beroemd voorbeeld van ‘Fort Europa’ in het schoolboek.'
    },
    {
      id: 'east-land',
      name: 'Oostelijke landgrens (Belarus & Polen)',
      shortName: 'Oostgrens (Polen)',
      category: 'land',
      categoryLabel: 'Over land (illegaal)',
      color: '#465B6E',
      volumes: { 2015: 1900, 2016: 1300, 2018: 1100, 2022: 6300, 2023: 5600, 2024: 17000, 2025: 11000 },
      unit: 'detecties (Frontex)',
      points: [
        [37.6, 55.7], [27.5, 53.9], [23.6, 52.8], [21.0, 52.2], [13.4, 52.5]
      ],
      origins: ['Somalië', 'Syrië', 'Afghanistan', 'Jemen'],
      summary: 'Langs de grens van Polen, Litouwen en Letland met Wit-Rusland (Belarus) proberen migranten de EU binnen te komen. Deze route is kleiner dan de zeeroutes, maar zorgt voor veel spanning.',
      push: 'Oorlog en armoede in de Hoorn van Afrika en het Midden-Oosten.',
      pull: 'Veiligheid en hoop op een nieuw bestaan in West-Europa (vooral Duitsland).',
      journey: 'Migranten vliegen eerst naar Minsk of Moskou en proberen daarna te voet door koude bossen en moerassen de grens met Polen over te steken.',
      fortEuropa: 'Polen en de Baltische landen bouwden stalen grensmuren van 5,5 meter hoog met sensoren en extra grenswachten.'
    },
    {
      id: 'ukraine-tpd',
      name: 'Oekraïense vluchtelingen (legale opvang)',
      shortName: 'Oekraïne (legaal)',
      category: 'humanitarian_air',
      categoryLabel: 'Legaal (tijdelijke opvang)',
      color: '#1B5E8A',
      volumes: { 2015: 0, 2016: 0, 2018: 0, 2022: 4800000, 2023: 5100000, 2024: 5300000, 2025: 5350000 },
      unit: 'mensen met tijdelijke bescherming',
      points: [
        [34.5, 48.5], [30.5, 50.4], [24.0, 49.8], [21.0, 52.2], [14.4, 50.1], [13.4, 52.5], [5.1, 52.1]
      ],
      origins: ['Oekraïne'],
      summary: 'Sinds de Russische inval in februari 2022 vluchtten miljoenen Oekraïners naar Europa. Dit is de grootste vluchtelingenstroom in Europa sinds de Tweede Wereldoorlog.',
      push: 'Oorlog, bombardementen, verwoeste steden en uitvallende stroom in de winter.',
      pull: 'Directe veiligheid in buurlanden (Polen, Tsjechië) en in Duitsland en Nederland, waar zij mogen wonen, werken en naar school gaan.',
      journey: 'Met de trein, bus of auto via gewone, legale grensovergangen — zonder mensensmokkelaars.',
      fortEuropa: 'Belangrijk verschil: Oekraïners kregen van de EU speciale ‘tijdelijke bescherming’. Daarom hoefden zij niet illegaal de grens over en tellen zij niet mee in de Frontex-cijfers.'
    },
    {
      id: 'latam-air',
      name: 'Luchtroute vanuit Latijns-Amerika',
      shortName: 'Latijns-Amerika (vliegtuig)',
      category: 'humanitarian_air',
      categoryLabel: 'Per vliegtuig (asiel)',
      color: '#9E5A3C',
      volumes: { 2015: 15000, 2016: 22000, 2018: 48000, 2022: 125000, 2023: 165000, 2024: 155000, 2025: 170000 },
      unit: 'eerste asielaanvragen (EU+)',
      points: [
        [-24.8, 35.8], [-16.0, 38.2], [-9.1, 38.7], [-3.7, 40.4], [2.3, 48.8]
      ],
      origins: ['Venezuela', 'Colombia', 'Peru', 'Nicaragua'],
      summary: 'Niet alle asielzoekers komen met een boot! Steeds meer mensen uit Zuid-Amerika vliegen gewoon legaal naar Europa (vooral Spanje) en vragen daar asiel aan.',
      push: 'Zware economische crisis, voedseltekorten en politieke problemen in Venezuela; geweld in delen van Colombia.',
      pull: 'Dezelfde taal (Spaans!), veiligheid, werk en familie die al in Spanje woont.',
      journey: 'Met een gewoon passagiersvliegtuig naar luchthavens zoals Madrid-Barajas. Burgers van deze landen mogen zonder visum kort naar Europa reizen.',
      fortEuropa: 'Omdat zij legaal per vliegtuig aankomen, zie je hen niet bij de Frontex-bootcijfers. In 2025 waren Venezolanen toch de grootste groep nieuwe asielzoekers in de EU!'
    }
  ];

  // Belangrijke knooppunten op de kaart
  const HUBS = [
    { id: 'lampedusa', name: 'Lampedusa', lon: 12.6, lat: 35.5, type: 'entry', routes: ['central-med'], note: 'Klein Italiaans eiland dicht bij Afrika; belangrijk aankomstpunt van bootvluchtelingen.' },
    { id: 'tripoli', name: 'Tripoli / Sfax', lon: 13.2, lat: 32.9, type: 'transit', routes: ['central-med'], note: 'Vertrekplaatsen aan de kust van Libië en Tunesië.' },
    { id: 'canaries', name: 'Canarische Eilanden', lon: -16.2, lat: 28.2, type: 'entry', routes: ['west-africa'], note: 'Spaanse eilanden (EU) voor de kust van Afrika.' },
    { id: 'dakar', name: 'Dakar / Nouadhibou', lon: -17.1, lat: 17.5, type: 'transit', routes: ['west-africa'], note: 'West-Afrikaanse havens van waaruit houten boten vertrekken.' },
    { id: 'ceuta', name: 'Ceuta & Melilla', lon: -5.3, lat: 35.9, type: 'entry', routes: ['west-med'], note: 'Spaanse steden in Noord-Afrika met hoge grenshekken (‘Fort Europa’).' },
    { id: 'lesbos', name: 'Lesbos & Kreta', lon: 25.5, lat: 37.3, type: 'entry', routes: ['east-med'], note: 'Griekse eilanden vlak bij Turkije en ten noorden van Libië.' },
    { id: 'izmir', name: 'Izmir (Turkije)', lon: 27.1, lat: 38.4, type: 'transit', routes: ['east-med'], note: 'Turkije is een groot doorvoer- en opvangland tussen Azië en Europa.' },
    { id: 'belgrade', name: 'Belgrado', lon: 20.5, lat: 44.8, type: 'transit', routes: ['west-balkan'], note: 'Knooppunt op de Westelijke Balkan richting Hongarije en Kroatië.' },
    { id: 'medyka', name: 'Pools-Oekraïense grens', lon: 23.0, lat: 50.2, type: 'entry', routes: ['ukraine-tpd', 'east-land'], note: 'Belangrijkste grensovergang voor Oekraïense vluchtelingen.' },
    { id: 'madrid', name: 'Madrid', lon: -3.7, lat: 40.4, type: 'entry', routes: ['latam-air', 'west-med', 'west-africa'], note: 'Grote aankomstluchthaven voor migranten uit Latijns-Amerika.' },
    { id: 'agadez', name: 'Agadez (Sahara)', lon: 8.0, lat: 17.0, type: 'transit', routes: ['central-med'], note: 'Bekende woestijnstad in Niger op de route door de Sahara.' }
  ];

  // Subtiele geografische plaats- en zeenamen (Bosatlas-stijl)
  const MAP_LABELS = [
    { text: 'Atlantische Oceaan', lon: -17.5, lat: 42.0, kind: 'sea' },
    { text: 'Middellandse Zee', lon: 17.8, lat: 34.4, kind: 'sea' },
    { text: 'Zwarte Zee', lon: 34.5, lat: 43.3, kind: 'sea' },
    { text: 'Noordzee', lon: 3.2, lat: 56.2, kind: 'sea' },
    { text: 'EUROPESE UNIE', lon: 11.5, lat: 50.5, kind: 'region' },
    { text: 'SAHARA', lon: 6.0, lat: 24.5, kind: 'geo' },
    { text: 'Nederland', lon: 5.4, lat: 52.5, kind: 'country' },
    { text: 'Spanje', lon: -4.2, lat: 40.2, kind: 'country' },
    { text: 'Italië', lon: 12.6, lat: 42.8, kind: 'country' },
    { text: 'Griekenland', lon: 22.0, lat: 39.2, kind: 'country' },
    { text: 'Polen', lon: 19.3, lat: 52.1, kind: 'country' },
    { text: 'Oekraïne', lon: 31.5, lat: 49.0, kind: 'country' },
    { text: 'Turkije', lon: 34.8, lat: 39.0, kind: 'country' },
    { text: 'Marokko', lon: -6.5, lat: 31.8, kind: 'country' },
    { text: 'Libië', lon: 17.5, lat: 27.2, kind: 'country' },
    { text: 'Syrië', lon: 38.5, lat: 35.1, kind: 'country' },
    { text: 'Afghanistan', lon: 64.5, lat: 33.8, kind: 'country' }
  ];

  const CATEGORIES = [
    { id: 'all', label: 'Alle routes' },
    { id: 'sea', label: 'Over zee (Frontex)' },
    { id: 'land', label: 'Over land (Frontex)' },
    { id: 'humanitarian_air', label: 'Oekraïne & vliegtuig' }
  ];

  // ========================================================================
  // 3. 2-HAVO KAARTOPDRACHTEN (TEST JEZELF)
  // ========================================================================
  const QUIZ_QUESTIONS = [
    {
      id: 'q1',
      question: '1. Zet de tijdlijn op 2015. Welke illegale route naar Europa was in dat jaar veruit het drukst?',
      options: [
        'De West-Afrikaanse route naar de Canarische Eilanden',
        'De Oost-Mediterraanse route (Turkije → Griekenland)',
        'De West-Mediterraanse route naar Spanje'
      ],
      correct: 1,
      explanation: 'Klopt! In 2015 vluchtten honderdduizenden mensen (vooral uit Syrië) via Turkije naar de Griekse eilanden (~885.000 detecties).'
    },
    {
      id: 'q2',
      question: '2. Waarom wordt de grens rond de Europese Unie soms ‘Fort Europa’ genoemd?',
      options: [
        'Omdat er tussen Nederland en Duitsland hoge muren staan',
        'Omdat de buitengrenzen streng worden bewaakt met hekken, Frontex-patrouilles en afspraken met buurlanden',
        'Omdat niemand van buiten Europa legaal mag verhuizen naar de EU'
      ],
      correct: 1,
      explanation: 'Precies! Binnen het Schengengebied zijn de binnengrenzen open, maar de buitengrenzen worden juist heel streng bewaakt om illegale immigratie tegen te gaan.'
    },
    {
      id: 'q3',
      question: '3. Welk voorbeeld is een duidelijke PUSHFACTOR voor migratie naar Europa?',
      options: [
        'Hogere lonen en veel werk in Duitsland',
        'Oorlog, droogte of grote werkloosheid in het eigen land',
        'Goede scholen en ziekenhuizen in Nederland'
      ],
      correct: 1,
      explanation: 'Goed gezien! Een pushfactor ‘duwt’ mensen weg uit hun eigen land (zoals oorlog, droogte of armoede). Werk en goede scholen in Europa zijn pullfactoren.'
    },
    {
      id: 'q4',
      question: '4. Hoe komt het allergrootste deel van de migranten van buiten de EU naar Europa?',
      options: [
        'In kleine bootjes over de Middellandse Zee',
        'Legaal met een paspoort en vergunning (voor werk, studie of familie)',
        'Te voet over de grens bij Hongarije'
      ],
      correct: 1,
      explanation: 'Heel goed! Ruim 95% (~4,2 miljoen per jaar) komt legaal met geldige papieren. De gevaarlijke bootroutes komen veel in het nieuws, maar zijn een veel kleiner deel.'
    }
  ];

  // ========================================================================
  // 4. STATE
  // ========================================================================
  const state = {
    year: 2025,
    category: 'all',
    selectedRouteId: null,
    activePreset: 'all',
    layers: {
      relief: true,
      eu: true,
      hubs: true,
      animate: true
    },
    playing: false,
    playTimer: null,
    vb: { ...PRESETS.all },
    quizAnswers: {}
  };

  // ========================================================================
  // 5. HELPERS
  // ========================================================================
  function createSvgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function fmtCompact(n) {
    if (!n || n <= 0) return '0';
    if (n >= 1000000) return `${(n / 1000000).toFixed(2).replace('.', ',')} mln`;
    if (n >= 10000) return `${Math.round(n / 1000).toLocaleString('nl-NL')}.000`;
    return n.toLocaleString('nl-NL');
  }

  function fmtExact(n) {
    if (!n || n <= 0) return '0';
    return n.toLocaleString('nl-NL');
  }

  // Smooth Catmull-Rom curve in 0..1000 x 0..500 world space
  function pointsToSmoothPath(lonLatPts) {
    const pts = lonLatPts.map(([lon, lat]) => proj(lon, lat));
    if (pts.length < 2) return '';
    if (pts.length === 2) {
      return `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)} L${pts[1][0].toFixed(2)},${pts[1][1].toFixed(2)}`;
    }
    let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
      const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
      const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
      const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ` C${cp1x.toFixed(2)},${cp1y.toFixed(2)} ${cp2x.toFixed(2)},${cp2y.toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
    }
    return d;
  }

  function getArrowPolygon(lonLatPts, size) {
    const n = lonLatPts.length;
    const pEnd = proj(lonLatPts[n - 1][0], lonLatPts[n - 1][1]);
    const pPrev = proj(lonLatPts[n - 2][0], lonLatPts[n - 2][1]);
    const angle = Math.atan2(pEnd[1] - pPrev[1], pEnd[0] - pPrev[0]);
    const tipX = pEnd[0] + Math.cos(angle) * (size * 0.42);
    const tipY = pEnd[1] + Math.sin(angle) * (size * 0.42);
    const lx = tipX - Math.cos(angle - 0.52) * size;
    const ly = tipY - Math.sin(angle - 0.52) * size;
    const rx = tipX - Math.cos(angle + 0.52) * size;
    const ry = tipY - Math.sin(angle + 0.52) * size;
    return `${tipX.toFixed(2)},${tipY.toFixed(2)} ${lx.toFixed(2)},${ly.toFixed(2)} ${rx.toFixed(2)},${ry.toFixed(2)}`;
  }

  // Lijndikte in SVG viewBox-eenheden (bij viewBox breedte ~256 komt 1 eenheid ≈ 3.4 CSS-px)
  function volumeToStroke(vol, isUkraine) {
    if (!vol || vol <= 0) return 0;
    const eff = isUkraine ? Math.min(vol, 1500000) : vol;
    return Math.max(0.85, Math.min(3.4, 0.45 + Math.pow(eff / 1000, 0.32) * 0.34));
  }

  function getVisibleRoutes() {
    return ROUTES.filter((r) => {
      const matchCat = state.category === 'all' || r.category === state.category;
      return matchCat && (r.volumes[state.year] || 0) > 0;
    });
  }

  function getCountryRoleText(iso3) {
    if (EU_ISO3.has(iso3)) return 'EU-lidstaat · onderdeel van de Europese Unie';
    if (TRANSIT_ISO3.has(iso3)) return 'Belangrijk doorvoerland op weg naar Europa';
    if (ORIGIN_ISO3.has(iso3)) return 'Belangrijk vertrekland van migranten / vluchtelingen';
    return 'Land buiten de Europese Unie';
  }

  // ========================================================================
  // 6. REALISTISCHE BOSATLAS-KAART OPBOUWEN
  // ========================================================================
  let svgEl = null;
  let tooltipEl = null;

  function buildBaseMap() {
    const stage = document.getElementById('mig-map-stage');
    tooltipEl = document.getElementById('mig-tooltip');

    const countries = window.GEO_COUNTRIES_ISO || [];
    const hydro = window.GEO_WORLD_HYDRO || { rivers: [], lakes: [] };

    // Graadnet om de 10°
    const graticuleMarkup = [];
    for (let lon = -30; lon <= 80; lon += 10) {
      const [x] = proj(lon, 0);
      graticuleMarkup.push(`<line x1="${x.toFixed(2)}" y1="40" x2="${x.toFixed(2)}" y2="260" stroke="#1E4B68" stroke-width="0.18" stroke-dasharray="1.2,1.6" opacity="0.32" />`);
    }
    for (let lat = 10; lat <= 70; lat += 10) {
      const [, y] = proj(0, lat);
      graticuleMarkup.push(`<line x1="400" y1="${y.toFixed(2)}" x2="720" y2="${y.toFixed(2)}" stroke="#1E4B68" stroke-width="0.18" stroke-dasharray="1.2,1.6" opacity="0.32" />`);
    }

    // Alle land-paden voor strakke Natural Earth kust-clip
    const clipPaths = countries.map((c) => `<path d="${c.d}" />`).join('');

    // Interactieve landenlaag
    const countryPaths = countries.map((c) => {
      const isEu = EU_ISO3.has(c.iso3);
      return `<path class="mig-country ${isEu ? 'is-eu' : ''}" data-iso="${c.iso3}" data-name="${c.name}" d="${c.d}" />`;
    }).join('');

    // Hydrografie (echte Natural Earth rivieren en meren)
    const riversMarkup = (hydro.rivers || []).map((d) => `<path d="${d}" />`).join('');
    const lakesMarkup = (hydro.lakes || []).map((d) => `<path d="${d}" />`).join('');

    // Labels
    const labelsMarkup = MAP_LABELS.map((l) => {
      const [lx, ly] = proj(l.lon, l.lat);
      if (l.kind === 'sea') {
        return `<text x="${lx.toFixed(2)}" y="${ly.toFixed(2)}" text-anchor="middle" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="3.5" fill="#1D5373" opacity="0.82" pointer-events="none">${l.text}</text>`;
      }
      if (l.kind === 'region') {
        return `<text x="${lx.toFixed(2)}" y="${ly.toFixed(2)}" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-weight="600" font-size="3.3" letter-spacing="0.45" fill="#183A2E" stroke="rgba(250,249,245,0.82)" stroke-width="0.9" paint-order="stroke" pointer-events="none">${l.text}</text>`;
      }
      if (l.kind === 'geo') {
        return `<text x="${lx.toFixed(2)}" y="${ly.toFixed(2)}" text-anchor="middle" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="3.6" letter-spacing="0.7" fill="#7D5E38" opacity="0.78" pointer-events="none">${l.text}</text>`;
      }
      return `<text x="${lx.toFixed(2)}" y="${ly.toFixed(2)}" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-weight="500" font-size="2.55" fill="#1E313D" stroke="rgba(250,249,245,0.88)" stroke-width="0.85" paint-order="stroke" pointer-events="none">${l.text}</text>`;
    }).join('');

    const svgMarkup = `
      <svg class="mig-svg" id="mig-svg" viewBox="${state.vb.x} ${state.vb.y} ${state.vb.w} ${state.vb.h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Bosatlas-migratiekaart van Europa, Noord- en West-Afrika en het Midden-Oosten">
        <defs>
          <clipPath id="mig-land-clip">
            ${clipPaths}
          </clipPath>
          <filter id="mig-route-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="0.9" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <!-- 1. Echte bathymetrische oceaan (OSM / Terrarium DEM) -->
        <rect x="0" y="0" width="1000" height="500" fill="#A8CFE4" />
        <image href="assets/maps/world-ocean-osm.png" x="0" y="0" width="1000" height="500" preserveAspectRatio="none" />

        <!-- 2. Cartografisch graadnet -->
        <g pointer-events="none">${graticuleMarkup.join('')}</g>

        <!-- 3. Perkament basislaag voor alle landen (zichtbaar als reliëf uit staat) -->
        <g clip-path="url(#mig-land-clip)" pointer-events="none">
          <rect x="0" y="0" width="1000" height="500" fill="#ECE6D6" />
        </g>

        <!-- 4. Echt OSM / Terrarium DEM schaduwreliëf (strak geclipt op Natural Earth kustlijnen) -->
        <g id="mig-relief-layer" clip-path="url(#mig-land-clip)" pointer-events="none">
          <image href="assets/maps/world-relief-osm.png" x="0" y="0" width="1000" height="500" preserveAspectRatio="none" opacity="0.88" />
          <!-- Subtiele warme atlas-waas zodat de migratiepijlen supergoed leesbaar blijven -->
          <rect x="0" y="0" width="1000" height="500" fill="#F6F4EE" opacity="0.22" />
        </g>

        <!-- 5. Echte Natural Earth landsgrenzen + EU-highlight ('Fort Europa') -->
        <g id="mig-countries-layer">
          ${countryPaths}
        </g>

        <!-- 6. Echte Natural Earth rivieren, meren & scherpe kustlijnen -->
        <g pointer-events="none">
          <g fill="none" stroke="#3A83AE" stroke-width="0.28" stroke-linecap="round" stroke-linejoin="round" opacity="0.72">
            ${riversMarkup}
          </g>
          <g fill="#8BC7E6" stroke="#3A83AE" stroke-width="0.22">
            ${lakesMarkup}
          </g>
          <g fill="none" stroke="#2D6282" stroke-width="0.32" opacity="0.78">
            ${clipPaths}
          </g>
        </g>

        <!-- 7. Geografische namen -->
        <g id="mig-labels-layer" pointer-events="none">
          ${labelsMarkup}
        </g>

        <!-- 8. Migratieroutes (gevuld door renderRoutes) -->
        <g id="mig-routes-layer"></g>

        <!-- 9. Knooppunten / aankomstpunten (gevuld door renderRoutes) -->
        <g id="mig-hubs-layer"></g>
      </svg>
    `;

    // Behoud tooltipEl binnen stage
    stage.insertAdjacentHTML('afterbegin', svgMarkup);
    svgEl = document.getElementById('mig-svg');

    bindMapInteractions();
  }

  function updateCountryStyling() {
    if (!svgEl) return;
    const reliefLayer = document.getElementById('mig-relief-layer');
    if (reliefLayer) {
      reliefLayer.style.display = state.layers.relief ? '' : 'none';
    }

    svgEl.querySelectorAll('.mig-country').forEach((path) => {
      const iso = path.dataset.iso;
      const isEu = EU_ISO3.has(iso);

      if (state.layers.relief) {
        if (state.layers.eu && isEu) {
          path.setAttribute('fill', '#214037');
          path.setAttribute('fill-opacity', '0.16');
          path.setAttribute('stroke', '#1E4A3A');
          path.setAttribute('stroke-width', '0.42');
        } else {
          path.setAttribute('fill', '#F6F4EE');
          path.setAttribute('fill-opacity', '0.02');
          path.setAttribute('stroke', '#4A5550');
          path.setAttribute('stroke-width', '0.24');
        }
      } else {
        // Staatkundige atlasstijl (zonder reliëf)
        if (state.layers.eu && isEu) {
          path.setAttribute('fill', '#D5E3D9');
          path.setAttribute('fill-opacity', '0.96');
          path.setAttribute('stroke', '#214037');
          path.setAttribute('stroke-width', '0.45');
        } else {
          path.setAttribute('fill', '#EDE7D8');
          path.setAttribute('fill-opacity', '0.95');
          path.setAttribute('stroke', '#928B7A');
          path.setAttribute('stroke-width', '0.28');
        }
      }
    });
  }

  // ========================================================================
  // 7. ROUTES, KNOOPPUNTEN, KPI'S, LEGENDA & ZIJPANEEL RENDEREN
  // ========================================================================
  function renderRoutesAndHubs() {
    const routesLayer = document.getElementById('mig-routes-layer');
    const hubsLayer = document.getElementById('mig-hubs-layer');
    if (!routesLayer || !hubsLayer) return;

    routesLayer.innerHTML = '';
    hubsLayer.innerHTML = '';

    const visible = getVisibleRoutes();
    const zoomScale = state.vb.w / PRESETS.all.w; // kleiner bij inzoomen -> lijnen blijven verfijnd

    // Geselecteerde route bovenop tekenen
    const sorted = [...visible].sort((a, b) => {
      if (a.id === state.selectedRouteId) return 1;
      if (b.id === state.selectedRouteId) return -1;
      return (a.volumes[state.year] || 0) - (b.volumes[state.year] || 0);
    });

    sorted.forEach((route) => {
      const vol = route.volumes[state.year] || 0;
      const isSelected = state.selectedRouteId === route.id;
      const isDimmed = state.selectedRouteId && !isSelected;
      const baseStroke = volumeToStroke(vol, route.id === 'ukraine-tpd');
      const strokeW = baseStroke * Math.max(0.58, Math.min(1.0, Math.sqrt(zoomScale)));

      const g = createSvgEl('g', {
        class: 'mig-route-group',
        opacity: isDimmed ? '0.2' : '1'
      });
      if (isSelected) g.setAttribute('filter', 'url(#mig-route-glow)');

      const d = pointsToSmoothPath(route.points);

      // Lichte perkament-halo voor optimaal contrast over bergen & zee
      g.appendChild(createSvgEl('path', {
        d,
        fill: 'none',
        stroke: '#FAF9F5',
        'stroke-width': (strokeW + (isSelected ? 1.5 : 0.95)).toFixed(2),
        'stroke-opacity': isSelected ? '0.92' : '0.82',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      }));

      // Hoofdpijl
      g.appendChild(createSvgEl('path', {
        d,
        fill: 'none',
        stroke: route.color,
        'stroke-width': strokeW.toFixed(2),
        'stroke-opacity': isSelected ? '1' : '0.9',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'stroke-dasharray': route.id === 'latam-air' ? '2.4, 1.4' : 'none'
      }));

      // Eventuele zijtak (bijv. Tunesië->Lampedusa, Oost-Libië->Kreta, Algerije->Spanje)
      if (route.feeder) {
        const fd = pointsToSmoothPath(route.feeder);
        g.appendChild(createSvgEl('path', {
          d: fd,
          fill: 'none',
          stroke: '#FAF9F5',
          'stroke-width': (strokeW * 0.65 + 0.6).toFixed(2),
          'stroke-opacity': '0.8',
          'stroke-linecap': 'round'
        }));
        g.appendChild(createSvgEl('path', {
          d: fd,
          fill: 'none',
          stroke: route.color,
          'stroke-width': Math.max(0.55, strokeW * 0.55).toFixed(2),
          'stroke-dasharray': '1.6, 1.2',
          'stroke-linecap': 'round'
        }));
      }

      // Geanimeerde richtingsstreepjes
      if (route.id !== 'latam-air') {
        const dash = createSvgEl('path', {
          d,
          fill: 'none',
          stroke: '#FAF9F5',
          'stroke-width': Math.max(0.45, strokeW * 0.34).toFixed(2),
          'stroke-opacity': '0.92',
          'stroke-dasharray': '1.8, 5.2',
          'stroke-linecap': 'round',
          class: state.layers.animate ? 'mig-flow-dash' : 'mig-flow-dash is-paused'
        });
        dash.style.setProperty('--mig-speed', `${Math.max(1.3, 2.7 - strokeW * 0.3)}s`);
        g.appendChild(dash);
      }

      // Pijlpunt aan het einde van de route
      const arrowSize = Math.max(2.6, strokeW * 1.65);
      g.appendChild(createSvgEl('polygon', {
        points: getArrowPolygon(route.points, arrowSize),
        fill: route.color,
        stroke: '#FAF9F5',
        'stroke-width': '0.35',
        'stroke-linejoin': 'round'
      }));

      // Brede onzichtbare klikzone
      g.appendChild(createSvgEl('path', {
        d,
        fill: 'none',
        stroke: 'transparent',
        'stroke-width': Math.max(5.5, strokeW + 3.5)
      }));

      g.addEventListener('mouseenter', (e) => {
        showTooltip(e, `
          <div class="mig-tooltip-title">
            <span class="mig-tooltip-dot" style="background:${route.color};"></span>
            <span>${route.name}</span>
          </div>
          <div class="mig-tooltip-num">± ${fmtExact(vol)} <span style="font-family:var(--font-sans);font-weight:400;color:var(--slate-muted);">${route.unit}</span></div>
          <div style="margin-top:2px;color:var(--slate-volcanic);">Vertrek: ${route.origins.slice(0, 3).join(', ')}</div>
          <div class="mig-tooltip-hint">Klik op de pijl voor 2-havo uitleg →</div>
        `);
        setReadout(route.name, `${state.year}: ± ${fmtExact(vol)} ${route.unit}`);
      });
      g.addEventListener('mousemove', moveTooltip);
      g.addEventListener('mouseleave', () => {
        hideTooltip();
        resetReadout();
      });
      g.addEventListener('click', (e) => {
        e.stopPropagation();
        state.selectedRouteId = state.selectedRouteId === route.id ? null : route.id;
        renderAll();
      });

      routesLayer.appendChild(g);
    });

    // Knooppunten (aankomstpunten en doorvoerplaatsen)
    if (state.layers.hubs) {
      const visibleIds = new Set(visible.map((r) => r.id));
      const dotScale = Math.max(0.65, Math.min(1.0, Math.sqrt(zoomScale)));

      HUBS.forEach((hub) => {
        if (!hub.routes.some((id) => visibleIds.has(id))) return;
        const related = !state.selectedRouteId || hub.routes.includes(state.selectedRouteId);
        const [hx, hy] = proj(hub.lon, hub.lat);
        const fill = hub.type === 'entry' ? '#B03A2E' : '#C97A24';

        const g = createSvgEl('g', {
          style: 'cursor:pointer;',
          opacity: related ? '1' : '0.24'
        });

        if (hub.type === 'entry' && state.layers.animate && related) {
          g.appendChild(createSvgEl('circle', {
            cx: hx.toFixed(2),
            cy: hy.toFixed(2),
            r: (1.9 * dotScale).toFixed(2),
            fill: 'none',
            stroke: fill,
            'stroke-width': (0.45 * dotScale).toFixed(2),
            class: 'mig-hub-pulse'
          }));
        }

        g.appendChild(createSvgEl('circle', {
          cx: hx.toFixed(2),
          cy: hy.toFixed(2),
          r: ((hub.type === 'entry' ? 1.55 : 1.25) * dotScale).toFixed(2),
          fill,
          stroke: '#FAF9F5',
          'stroke-width': (0.55 * dotScale).toFixed(2)
        }));

        // Korte naam naast aankomstpunt (of alle knooppunten van de gekozen route)
        if (related && (state.selectedRouteId || hub.type === 'entry')) {
          const lbl = createSvgEl('text', {
            x: (hx + 2.3 * dotScale).toFixed(2),
            y: (hy + 0.9 * dotScale).toFixed(2),
            'font-family': 'IBM Plex Sans, sans-serif',
            'font-size': (2.5 * dotScale).toFixed(2),
            'font-weight': '600',
            fill: '#122634',
            stroke: 'rgba(250, 249, 245, 0.92)',
            'stroke-width': (0.85 * dotScale).toFixed(2),
            'paint-order': 'stroke',
            'pointer-events': 'none'
          });
          lbl.textContent = hub.name;
          g.appendChild(lbl);
        }

        const kindText = hub.type === 'entry' ? 'Aankomstpunt aan EU-buitengrens' : 'Belangrijke doorvoerplaats';
        g.addEventListener('mouseenter', (e) => {
          showTooltip(e, `
            <div class="mig-tooltip-title">
              <span class="mig-tooltip-dot" style="background:${fill};"></span>
              <span>${hub.name}</span>
            </div>
            <div style="font-size:0.74rem;color:var(--slate-muted);margin-bottom:3px;">${kindText}</div>
            <div>${hub.note}</div>
          `);
          setReadout(hub.name, kindText);
        });
        g.addEventListener('mousemove', moveTooltip);
        g.addEventListener('mouseleave', () => {
          hideTooltip();
          resetReadout();
        });
        g.addEventListener('click', (e) => {
          e.stopPropagation();
          const first = hub.routes.find((id) => visibleIds.has(id));
          if (first) {
            state.selectedRouteId = first;
            renderAll();
          }
        });

        hubsLayer.appendChild(g);
      });
    }
  }

  function renderHeroKpis() {
    const meta = YEAR_META[state.year];
    const strip = document.getElementById('mig-kpi-strip');
    if (!strip) return;

    const frontexRoutes = ROUTES.filter((r) => r.category !== 'humanitarian_air');
    const topRoute = frontexRoutes.reduce((best, r) =>
      (r.volumes[state.year] > (best ? best.volumes[state.year] : -1) ? r : best), null);

    strip.innerHTML = `
      <div class="colophon-item">
        <dt>Illegale oversteken (${state.year})</dt>
        <dd class="pop-kpi-value">± ${fmtCompact(meta.frontexTotal)}</dd>
        <span class="mono-note pop-kpi-sub">Detecties aan EU-buitengrens · Frontex</span>
      </div>
      <div class="colophon-item">
        <dt>Drukste illegale route</dt>
        <dd class="pop-kpi-value">${topRoute ? topRoute.shortName : '—'}</dd>
        <span class="mono-note pop-kpi-sub">${topRoute ? `± ${fmtCompact(topRoute.volumes[state.year])} detecties in ${state.year}` : ''}</span>
      </div>
      <div class="colophon-item">
        <dt>Oekraïne (legale opvang)</dt>
        <dd class="pop-kpi-value">${meta.ukraineTotal > 0 ? `± ${fmtCompact(meta.ukraineTotal)}` : 'Nog niet'}</dd>
        <span class="mono-note pop-kpi-sub">${meta.ukraineTotal > 0 ? 'Tijdelijke bescherming in Europa' : 'Oorlog begon in februari 2022'}</span>
      </div>
      <div class="colophon-item">
        <dt>Legale immigratie naar EU</dt>
        <dd class="pop-kpi-value">${meta.legalTotal}</dd>
        <span class="mono-note pop-kpi-sub">Werk, studie &amp; gezin · Eurostat</span>
      </div>
    `;
  }

  function renderTimelineAndFilters() {
    const pillsWrap = document.getElementById('mig-year-pills');
    const yearTag = document.getElementById('mig-year-tag');
    if (pillsWrap) {
      pillsWrap.innerHTML = YEARS.map((y) => `
        <button type="button" class="mig-year-pill ${y === state.year ? 'is-active' : ''}" data-year="${y}" role="tab" aria-selected="${y === state.year}">${y}</button>
      `).join('');
      pillsWrap.querySelectorAll('[data-year]').forEach((btn) => {
        btn.addEventListener('click', () => {
          stopPlayback();
          state.year = Number(btn.dataset.year);
          renderAll();
        });
      });
    }
    if (yearTag) {
      yearTag.textContent = `${state.year} · ${YEAR_META[state.year].tag}`;
    }

    const catWrap = document.getElementById('mig-category-tabs');
    if (catWrap) {
      catWrap.innerHTML = CATEGORIES.map((c) => `
        <button type="button" class="filter-tab ${c.id === state.category ? 'is-active' : ''}" data-cat="${c.id}" role="tab" aria-selected="${c.id === state.category}">${c.label}</button>
      `).join('');
      catWrap.querySelectorAll('[data-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.category = btn.dataset.cat;
          if (state.selectedRouteId) {
            const sel = ROUTES.find((r) => r.id === state.selectedRouteId);
            if (sel && state.category !== 'all' && sel.category !== state.category) {
              state.selectedRouteId = null;
            }
          }
          renderAll();
        });
      });
    }
  }

  function renderLegend() {
    const grid = document.getElementById('mig-legend-grid');
    if (!grid) return;
    const visible = getVisibleRoutes();
    grid.innerHTML = visible.map((r) => `
      <button type="button" class="mig-legend-chip ${state.selectedRouteId === r.id ? 'is-active' : ''}" data-legend-route="${r.id}">
        <span class="mig-legend-line" style="background:${r.color};${r.id === 'latam-air' ? 'background:repeating-linear-gradient(90deg,' + r.color + ' 0 5px,transparent 5px 8px);' : ''}"></span>
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${r.shortName}</span>
      </button>
    `).join('');

    grid.querySelectorAll('[data-legend-route]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.legendRoute;
        state.selectedRouteId = state.selectedRouteId === id ? null : id;
        renderAll();
      });
    });
  }

  function renderDrawer() {
    const drawer = document.getElementById('mig-drawer');
    if (!drawer) return;

    const sel = ROUTES.find((r) => r.id === state.selectedRouteId);

    if (!sel) {
      const meta = YEAR_META[state.year];
      const visible = getVisibleRoutes().sort((a, b) => (b.volumes[state.year] || 0) - (a.volumes[state.year] || 0));
      const maxFrontex = Math.max(1, ...visible.filter((r) => r.category !== 'humanitarian_air').map((r) => r.volumes[state.year] || 0));

      drawer.innerHTML = `
        <div class="mig-drawer-kicker">
          <span class="mono-note">Overzicht · ${state.year}</span>
          <span class="paragraph-status-pill has-content">${meta.tag}</span>
        </div>
        <h3 class="mig-drawer-title">Wat gebeurde er in ${state.year}?</h3>
        <p class="mig-drawer-summary">${meta.summary}</p>

        <div class="mig-drawer-kicker" style="padding-top:6px;border-top:1px solid var(--border-hairline);">
          <span class="mono-note" style="color:var(--ink-ocean);font-weight:500;">Actieve routes op de kaart</span>
          <span class="mono-note">Klik voor uitleg</span>
        </div>

        <div class="mig-route-list">
          ${visible.map((r) => {
            const vol = r.volumes[state.year] || 0;
            const isSpecial = r.category === 'humanitarian_air';
            const pct = isSpecial ? 100 : Math.max(5, Math.round((vol / maxFrontex) * 100));
            return `
              <button type="button" class="mig-route-row" data-pick-route="${r.id}">
                <div class="mig-route-row-top">
                  <span class="mig-route-row-name">
                    <span class="mig-tooltip-dot" style="background:${r.color};"></span>
                    <span>${r.shortName}</span>
                  </span>
                  <span class="mig-route-row-val">± ${fmtCompact(vol)}</span>
                </div>
                <div class="mig-bar-track">
                  <div class="mig-bar-fill" style="width:${pct}%;background:${r.color};opacity:${isSpecial ? '0.68' : '0.92'};"></div>
                </div>
                <div class="mig-route-row-sub">
                  <span>${r.categoryLabel}</span>
                  <span>${r.origins.slice(0, 2).join(', ')}</span>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      `;

      drawer.querySelectorAll('[data-pick-route]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.selectedRouteId = btn.dataset.pickRoute;
          renderAll();
        });
      });
      return;
    }

    // DETAILWEERGAVE VAN GEKOZEN ROUTE (2 HAVO)
    const vol = sel.volumes[state.year] || 0;
    const maxVol = Math.max(1, ...YEARS.map((y) => sel.volumes[y] || 0));

    drawer.innerHTML = `
      <button type="button" class="mig-back-btn" id="mig-drawer-back">← Terug naar alle routes (${state.year})</button>

      <div>
        <div class="mig-drawer-kicker" style="margin-bottom:4px;">
          <span class="mono-note">${sel.categoryLabel}</span>
          <span class="mono-note" style="color:var(--ink-ocean);font-weight:600;">${state.year}: ± ${fmtExact(vol)}</span>
        </div>
        <h3 class="mig-drawer-title" style="display:flex;align-items:center;gap:9px;">
          <span class="mig-tooltip-dot" style="background:${sel.color};width:11px;height:11px;"></span>
          <span>${sel.name}</span>
        </h3>
      </div>

      <p class="mig-drawer-summary">${sel.summary}</p>

      <!-- Verloop 2015-2025 -->
      <div class="mig-trend-box">
        <div class="mig-drawer-kicker">
          <span class="mono-note" style="color:var(--ink-ocean);font-weight:500;">Verloop 2015–2025 (klik op een jaar)</span>
          <span class="mono-note">Piek: ± ${fmtCompact(maxVol)}</span>
        </div>
        <div class="mig-trend-bars">
          ${YEARS.map((y) => {
            const v = sel.volumes[y] || 0;
            const h = v > 0 ? Math.max(7, Math.round((v / maxVol) * 52)) : 2;
            const cur = y === state.year;
            return `
              <button type="button" class="mig-trend-col ${cur ? 'is-active' : ''}" data-trend-year="${y}" title="${y}: ± ${fmtExact(v)} ${sel.unit}">
                <div class="mig-trend-bar" style="height:${h}px;background:${sel.color};"></div>
                <span class="mig-trend-yr">'${String(y).slice(2)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Push- en pullfactoren -->
      <div class="mig-pp-grid">
        <div class="mig-pp-card is-push">
          <div class="mig-pp-label">Push (waarom weg?)</div>
          <div>${sel.push}</div>
        </div>
        <div class="mig-pp-card is-pull">
          <div class="mig-pp-label">Pull (waarom Europa?)</div>
          <div>${sel.pull}</div>
        </div>
      </div>

      <!-- Vertreklanden -->
      <div class="mig-info-block">
        <h4>Belangrijkste vertreklanden</h4>
        <div class="mig-tag-list">
          ${sel.origins.map((o) => `<span class="mig-tag">${o}</span>`).join('')}
        </div>
      </div>

      <!-- Reisweg & gevaren -->
      <div class="mig-info-block">
        <h4>Hoe verloopt de reis?</h4>
        <p>${sel.journey}</p>
      </div>

      <!-- Fort Europa -->
      <div class="case-study-box">
        <div class="case-study-label">Fort Europa &amp; grensbewaking</div>
        <p class="case-study-text">${sel.fortEuropa}</p>
      </div>
    `;

    document.getElementById('mig-drawer-back').addEventListener('click', () => {
      state.selectedRouteId = null;
      renderAll();
    });
    drawer.querySelectorAll('[data-trend-year]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopPlayback();
        state.year = Number(btn.dataset.trendYear);
        renderAll();
      });
    });
  }

  // ========================================================================
  // 8. 2-HAVO KAARTOPDRACHTEN RENDEREN
  // ========================================================================
  function renderQuiz() {
    const grid = document.getElementById('mig-quiz-grid');
    const scoreEl = document.getElementById('mig-quiz-score');
    if (!grid) return;

    let correctCount = 0;
    QUIZ_QUESTIONS.forEach((q) => {
      if (state.quizAnswers[q.id] === q.correct) correctCount++;
    });
    if (scoreEl) scoreEl.textContent = `Score: ${correctCount} / ${QUIZ_QUESTIONS.length}`;

    grid.innerHTML = QUIZ_QUESTIONS.map((q) => {
      const picked = state.quizAnswers[q.id];
      const answered = picked !== undefined;
      return `
        <article class="mig-quiz-card">
          <div class="mig-quiz-q">${q.question}</div>
          <div class="mig-quiz-options">
            ${q.options.map((opt, idx) => {
              let cls = '';
              if (answered) {
                if (idx === q.correct) cls = 'is-correct';
                else if (idx === picked) cls = 'is-wrong';
              }
              return `<button type="button" class="mig-quiz-opt ${cls}" data-qid="${q.id}" data-opt="${idx}">${opt}</button>`;
            }).join('')}
          </div>
          ${answered ? `<div class="mig-quiz-feedback">${picked === q.correct ? '✓ ' : '✗ '}${q.explanation}</div>` : ''}
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-qid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.quizAnswers[btn.dataset.qid] = Number(btn.dataset.opt);
        renderQuiz();
      });
    });
  }

  // ========================================================================
  // 9. INTERACTIES: PAN, ZOOM, TOOLTIP, READOUT, AFSPELEN
  // ========================================================================
  function setReadout(main, sub) {
    const m = document.getElementById('mig-readout-main');
    const s = document.getElementById('mig-readout-sub');
    if (m) m.textContent = main;
    if (s) s.textContent = sub;
  }

  function resetReadout() {
    const sel = ROUTES.find((r) => r.id === state.selectedRouteId);
    if (sel) {
      setReadout(sel.name, `${state.year}: ± ${fmtExact(sel.volumes[state.year])} ${sel.unit}`);
    } else {
      setReadout('Beweeg over een land of migratieroute op de kaart', 'Sleep om te verschuiven · Scroll om in te zoomen');
    }
  }

  function showTooltip(e, html) {
    if (!tooltipEl) return;
    tooltipEl.innerHTML = html;
    tooltipEl.classList.remove('is-hidden');
    moveTooltip(e);
  }

  function moveTooltip(e) {
    if (!tooltipEl || tooltipEl.classList.contains('is-hidden')) return;
    const stage = document.getElementById('mig-map-stage');
    const rect = stage.getBoundingClientRect();
    let x = e.clientX - rect.left + 14;
    let y = e.clientY - rect.top + 14;
    const tw = tooltipEl.offsetWidth || 230;
    const th = tooltipEl.offsetHeight || 88;
    if (x + tw > rect.width - 8) x = e.clientX - rect.left - tw - 14;
    if (y + th > rect.height - 8) y = e.clientY - rect.top - th - 14;
    tooltipEl.style.left = `${Math.max(8, x)}px`;
    tooltipEl.style.top = `${Math.max(8, y)}px`;
  }

  function hideTooltip() {
    if (tooltipEl) tooltipEl.classList.add('is-hidden');
  }

  function applyViewBox() {
    if (!svgEl) return;
    // Begrens viewBox netjes rond Europa / Afrika / Midden-Oosten
    state.vb.w = Math.max(55, Math.min(340, state.vb.w));
    state.vb.h = state.vb.w / 1.6;
    state.vb.x = Math.max(380, Math.min(720 - state.vb.w, state.vb.x));
    state.vb.y = Math.max(45, Math.min(265 - state.vb.h, state.vb.y));
    svgEl.setAttribute('viewBox', `${state.vb.x.toFixed(2)} ${state.vb.y.toFixed(2)} ${state.vb.w.toFixed(2)} ${state.vb.h.toFixed(2)}`);

    // Update schaalnotitie
    const approxKm = Math.round((state.vb.w / 1000) * 40075 * Math.cos((40 * Math.PI) / 180) / 100) * 100;
    const scaleNote = document.getElementById('mig-scale-note');
    if (scaleNote) {
      scaleNote.textContent = `Kaartbreedte ± ${approxKm.toLocaleString('nl-NL')} km · OSM/DEM reliëf + Natural Earth`;
    }
  }

  function zoomBy(factor, clientX, clientY) {
    const rect = svgEl.getBoundingClientRect();
    const rx = clientX != null ? (clientX - rect.left) / rect.width : 0.5;
    const ry = clientY != null ? (clientY - rect.top) / rect.height : 0.5;
    const oldW = state.vb.w;
    const oldH = state.vb.h;
    const newW = Math.max(55, Math.min(340, oldW * factor));
    const newH = newW / 1.6;
    state.vb.x += (oldW - newW) * rx;
    state.vb.y += (oldH - newH) * ry;
    state.vb.w = newW;
    state.vb.h = newH;
    applyViewBox();
    renderRoutesAndHubs();
  }

  function setPreset(presetKey) {
    const target = PRESETS[presetKey] || PRESETS.all;
    state.activePreset = presetKey;
    state.vb = { ...target };
    applyViewBox();
    renderRoutesAndHubs();

    document.querySelectorAll('#mig-region-presets [data-preset]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.preset === presetKey);
    });
  }

  function bindMapInteractions() {
    // Land-hover readout
    const countriesLayer = document.getElementById('mig-countries-layer');
    countriesLayer.addEventListener('mouseover', (e) => {
      const p = e.target.closest('.mig-country');
      if (!p) return;
      setReadout(p.dataset.name, getCountryRoleText(p.dataset.iso));
    });
    countriesLayer.addEventListener('mouseout', (e) => {
      if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('#mig-countries-layer')) {
        resetReadout();
      }
    });

    // Slepen (pannen)
    let dragging = false;
    let dragMoved = false;
    let start = { cx: 0, cy: 0, vbx: 0, vby: 0 };

    svgEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.mig-route-group') || e.target.closest('#mig-hubs-layer')) return;
      dragging = true;
      dragMoved = false;
      svgEl.classList.add('is-dragging');
      svgEl.setPointerCapture(e.pointerId);
      start = { cx: e.clientX, cy: e.clientY, vbx: state.vb.x, vby: state.vb.y };
    });

    svgEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      if (Math.hypot(e.clientX - start.cx, e.clientY - start.cy) > 4) dragMoved = true;
      const rect = svgEl.getBoundingClientRect();
      const dx = ((e.clientX - start.cx) / rect.width) * state.vb.w;
      const dy = ((e.clientY - start.cy) / rect.height) * state.vb.h;
      state.vb.x = start.vbx - dx;
      state.vb.y = start.vby - dy;
      applyViewBox();
    });

    svgEl.addEventListener('pointerup', (e) => {
      if (!dragging) return;
      dragging = false;
      svgEl.classList.remove('is-dragging');
      svgEl.releasePointerCapture(e.pointerId);
    });

    svgEl.addEventListener('wheel', (e) => {
      e.preventDefault();
      zoomBy(e.deltaY < 0 ? 0.84 : 1.18, e.clientX, e.clientY);
    }, { passive: false });

    svgEl.addEventListener('click', () => {
      if (dragMoved) {
        dragMoved = false;
        return;
      }
      if (state.selectedRouteId) {
        state.selectedRouteId = null;
        renderAll();
      }
    });
  }

  function stopPlayback() {
    state.playing = false;
    if (state.playTimer) clearInterval(state.playTimer);
    state.playTimer = null;
    const ic = document.getElementById('mig-play-icon');
    const lb = document.getElementById('mig-play-label');
    if (ic) ic.textContent = '▶';
    if (lb) lb.textContent = 'Speel af';
  }

  function bindGlobalControls() {
    // Regio-presets
    document.querySelectorAll('#mig-region-presets [data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => setPreset(btn.dataset.preset));
    });

    // Zoomknoppen
    document.getElementById('mig-zoom-in').addEventListener('click', () => zoomBy(0.76));
    document.getElementById('mig-zoom-out').addEventListener('click', () => zoomBy(1.3));
    document.getElementById('mig-zoom-reset').addEventListener('click', () => setPreset('all'));

    // Kaartlagen
    document.querySelectorAll('[data-mig-layer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.migLayer;
        state.layers[key] = !state.layers[key];
        btn.classList.toggle('is-active', state.layers[key]);
        btn.setAttribute('aria-pressed', String(state.layers[key]));
        updateCountryStyling();
        renderRoutesAndHubs();
      });
    });

    // Tijdlijn afspelen
    document.getElementById('mig-play-btn').addEventListener('click', () => {
      if (state.playing) {
        stopPlayback();
        return;
      }
      state.playing = true;
      document.getElementById('mig-play-icon').textContent = '⏸';
      document.getElementById('mig-play-label').textContent = 'Pauze';
      if (state.year === YEARS[YEARS.length - 1]) {
        state.year = YEARS[0];
        renderAll();
      }
      state.playTimer = setInterval(() => {
        const idx = YEARS.indexOf(state.year);
        if (idx >= YEARS.length - 1) {
          stopPlayback();
        } else {
          state.year = YEARS[idx + 1];
          renderAll();
        }
      }, 2100);
    });
  }

  function renderAll() {
    renderHeroKpis();
    renderTimelineAndFilters();
    updateCountryStyling();
    renderRoutesAndHubs();
    renderLegend();
    renderDrawer();
    resetReadout();
  }

  // ========================================================================
  // INIT
  // ========================================================================
  document.addEventListener('DOMContentLoaded', () => {
    buildBaseMap();
    bindGlobalControls();
    applyViewBox();
    renderAll();
    renderQuiz();
  });
})();
