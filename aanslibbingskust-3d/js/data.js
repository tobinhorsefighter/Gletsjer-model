/* ==========================================================================
   js/data.js — Didactische data voor Aanslibbingskust 3D (La Dune du Pilat)
   Bevat de 7 ontwikkelingsfasen, 6 interactieve hotspots, 6 camerapresets,
   7 leerdoelen, begrippenlijst en samenvatting.
   ========================================================================== */

(function (global) {
  'use strict';

  const LEARNING_GOALS = [
    'Sediment wordt aangevoerd door rivieren en zeestromingen.',
    'Sediment wordt afgezet langs de kust.',
    'De kust groeit geleidelijk zeewaarts.',
    'Wind verplaatst zand landinwaarts.',
    'Duinen ontstaan door ophoping van zand.',
    'Duinen kunnen migreren.',
    'Een aanslibbingskust verandert voortdurend.'
  ];

  // 7 ontwikkelingsfasen (progress 0.0 .. 6.0)
  const PHASES = [
    {
      index: 0,
      badge: 'Fase 1 / 7',
      shortLabel: 'Open kust',
      title: 'Open kust met weinig zand',
      epoch: 'ca. 4.000 jaar geleden',
      targetProgress: 0.0,
      summary: 'Een vlakke Atlantische kustlijn met een smal strand en vrijwel zonder grote duinen.',
      detail: 'In de beginsituatie ligt het achterliggende bos nog dicht bij zee. De waterlijn bevindt zich verder landinwaarts en er is slechts een dunne laag kustzand aanwezig.',
      points: [
        'Smal zandstrand direct langs de oorspronkelijke kustlijn.',
        'Vrijwel geen reliëf: nog geen aaneengesloten duinenrij.',
        'Het kustbos groeit relatief dicht bij de Atlantische Oceaan.'
      ],
      terms: ['Aanslibbingskust', 'Sediment']
    },
    {
      index: 1,
      badge: 'Fase 2 / 7',
      shortLabel: 'Aanvoer',
      title: 'Meer sedimentaanvoer',
      epoch: 'ca. 3.200 jaar geleden',
      targetProgress: 1.0,
      summary: 'Rivieren en kuststromingen voeren steeds meer zand en slib aan naar de kustzone.',
      detail: 'Door verwering en erosie op het vasteland voeren rivieren grote hoeveelheden zand naar zee. Langs de kust verspreiden zeestromingen en golven dit sediment voor het strand.',
      points: [
        'Kuststromingen transporteren grote hoeveelheden los zand langs de kust.',
        'In het ondiepe water voor de kust vormen zich de eerste zandbanken.',
        'Golven brengen voortdurend vers sediment richting de brandingszone.'
      ],
      terms: ['Sedimentaanvoer', 'Zandbank', 'Kuststroming', 'Sediment']
    },
    {
      index: 2,
      badge: 'Fase 3 / 7',
      shortLabel: 'Strand',
      title: 'Breder strand door aanslibbing',
      epoch: 'ca. 2.400 jaar geleden',
      targetProgress: 2.0,
      summary: 'Wanneer golven energie verliezen bezinkt het zand, waardoor de kust zeewaarts groeit.',
      detail: 'In de ondiepe brandingszone neemt de stroomsnelheid af. Omdat er meer sediment wordt afgezet dan afgevoerd, ontstaat aanslibbing: het strand wordt steeds breder en de kustlijn schuift richting zee.',
      points: [
        'Afzetting (sedimentatie) overtreft de afbraak door golven.',
        'De kustlijn groeit zichtbaar zeewaarts (kustaanwas).',
        'Bij laagwater droogt het brede zandstrand snel op in de zon en wind.'
      ],
      terms: ['Afzetting', 'Aanslibbing', 'Strandwal', 'Kustaanwas']
    },
    {
      index: 3,
      badge: 'Fase 4 / 7',
      shortLabel: 'Voorduin',
      title: 'Eerste duinvorming',
      epoch: 'ca. 1.500 jaar geleden',
      targetProgress: 3.0,
      summary: 'Aanlandige westenwind blaast droog strandzand landinwaarts, waar het achter helmgras blijft liggen.',
      detail: 'Zodra het brede strand opdroogt, tilt de stevige zeewind zandkorrels op (saltatie). Achter pionierplanten zoals helmgras neemt de windkracht af, waardoor het zand zich ophoopt tot de eerste kustduinen.',
      points: [
        'Wind transporteert droog zand landinwaarts (eolisch transport).',
        'Helmgras vangt stuivend zand op en legt het met wortels deels vast.',
        'Langs de bovenrand van het strand ontstaat een aaneengesloten voorduin.'
      ],
      terms: ['Duinvorming', 'Kustduinen', 'Helmgras', 'Saltatie']
    },
    {
      index: 4,
      badge: 'Fase 5 / 7',
      shortLabel: 'Grote duin',
      title: 'Grote duin ontstaat',
      epoch: 'ca. 800 jaar geleden',
      targetProgress: 4.0,
      summary: 'Eeuwenlange aanvoer van strandzand bouwt een gigantische, asymmetrische zandmassa op.',
      detail: 'Omdat zandbanken voor de kust steeds nieuw zand blijven leveren, blijft het duin groeien. Aan de zeezijde ontstaat een flauwe helling waar de wind overheen waait; aan de luwe landzijde vormt zich een steilere afschuivingswand.',
      points: [
        'Duidelijk asymmetrisch profiel: flauwe loefzijde en steile lijzijde.',
        'Windribbels op het zand tonen de overheersende aanlandige windrichting.',
        'Het volume zand groeit uit tot tientallen miljoenen kubieke meters.'
      ],
      terms: ['Loefzijde', 'Afschuivingswand', 'Windribbels']
    },
    {
      index: 5,
      badge: 'Fase 6 / 7',
      shortLabel: 'Migratie',
      title: 'Duin migreert richting bos',
      epoch: 'ca. 250 jaar geleden',
      targetProgress: 5.0,
      summary: 'Zand waait over de duinkam en glijdt omlaag langs de steile wand, waardoor het hele duin landinwaarts beweegt.',
      detail: 'Wanneer zand de kam passeert, valt het in de windluwte en schuift omlaag zodra de helling steiler wordt dan circa 33°. Zo verplaatst het duin zich jaarlijks enkele meters richting het achterliggende dennenbos.',
      points: [
        'Continu transport van zand over de kam verplaatst het duin oostwaarts.',
        'De steile afschuivingswand bereikt de rand van het dennenbos.',
        'De eerste boomstammen aan de bosrand raken bedolven onder het zand.'
      ],
      terms: ['Duinmigratie', 'Afschuivingswand']
    },
    {
      index: 6,
      badge: 'Fase 7 / 7',
      shortLabel: 'Pilat',
      title: 'Huidige situatie — La Dune du Pilat',
      epoch: 'Heden · ~105 m hoog · ~2,9 km lang',
      targetProgress: 6.0,
      summary: 'Het hoogste duin van Europa: een levend, voortdurend veranderend kustsysteem tussen oceaan en dennenbos.',
      detail: 'Vandaag de dag torent La Dune du Pilat ruim 105 meter boven de Atlantische Oceaan uit. Jaarlijks schuift de duin nog steeds 1 tot 5 meter landinwaarts over het Forêt des Landes, terwijl zandbanken voor de kust het systeem blijven voeden.',
      points: [
        'Gigantisch kustduin met circa 60 miljoen m³ fijn kwartszand.',
        'Scherp contrast tussen de Atlantische Oceaan, het brede strand en het dennenbos.',
        'Boomkronen steken zichtbaar uit de steile afschuivingswand aan de boszijde.'
      ],
      terms: ['Aanslibbingskust', 'Zandbank', 'Kustduinen', 'Strandwal', 'Duinmigratie', 'Afschuivingswand', 'Helmgras']
    }
  ];

  // 6 interactieve hotspots (exacte titels & uitleg volgens opdracht)
  const HOTSPOTS = [
    {
      id: 'sedimentaanvoer',
      number: 1,
      title: 'Sedimentaanvoer',
      locationLabel: 'Voor de kust in zee',
      explanation: 'Rivieren en zeestromingen voeren sediment aan. Dit materiaal vormt de basis voor kustgroei.',
      detail: 'Vanuit het vasteland brengen rivieren fijn kwartszand naar de Atlantische Oceaan. Langs de kust van Zuidwest-Frankrijk voert de noord-zuid gerichte kuststroming dit zand langs zandbanken richting het strand van La Dune du Pilat.',
      processNote: '3D-visualisatie: bewegende stromingspijlen en zwevende zanddeeltjes in het kustwater.',
      image: 'img/sedimentaanvoer.jpg',
      termKey: 'Sedimentaanvoer',
      camera: {
        azimuth: -0.96,
        elevation: 0.42,
        distance: 84,
        target: { x: -46, y: 1.5, z: 16 }
      }
    },
    {
      id: 'afzetting',
      number: 2,
      title: 'Afzetting',
      locationLabel: 'Strandzone',
      explanation: 'Wanneer water energie verliest, blijft sediment achter.',
      detail: 'Zodra rollende oceaangolven de ondiepe kustzone bereiken, remmen ze af door wrijving met de zeebodem. Het water kan het meegevoerde zand niet langer vasthouden, waardoor zandkorrels op het strand bezinken.',
      processNote: '3D-visualisatie: bezinkende zanddeeltjes en opbouwende zandlagen in de brandingszone.',
      termKey: 'Afzetting',
      camera: {
        azimuth: -0.68,
        elevation: 0.28,
        distance: 56,
        target: { x: -24, y: 1.6, z: 24 }
      }
    },
    {
      id: 'aanslibbing',
      number: 3,
      title: 'Aanslibbing',
      locationLabel: 'Boven de kustlijn',
      explanation: 'Door voortdurende afzetting groeit de kust geleidelijk naar buiten.',
      detail: 'Als er over een langere periode meer zand wordt aangevoerd dan golven kunnen wegslaan, bouwt het strand zich laag voor laag uit. De kustlijn schuift langzaam zeewaarts op: we spreken van een aanslibbingskust.',
      processNote: '3D-visualisatie: kustlijnmarkeringen die de geleidelijke zeewaartse kustgroei tonen.',
      termKey: 'Aanslibbing',
      camera: {
        azimuth: -0.46,
        elevation: 0.56,
        distance: 86,
        target: { x: -16, y: 3.5, z: -4 }
      }
    },
    {
      id: 'duinvorming',
      number: 4,
      title: 'Duinvorming',
      locationLabel: 'Op de duin (zeezijde)',
      explanation: 'Opwaaiend zand hoopt zich op tot steeds grotere duinen.',
      detail: 'Bij laagwater droogt het brede zandstrand op. De aanlandige zuidwestenwind tilt zandkorrels sprongsgewijs op (saltatie) en blaast ze tegen de flauwe zeehelling omhoog. Helmgras remt de wind en laat het duin verder groeien.',
      processNote: '3D-visualisatie: aanlandige windstromen en opwaaiende zandkorrels over de loefzijde.',
      termKey: 'Duinvorming',
      camera: {
        azimuth: -0.78,
        elevation: 0.30,
        distance: 64,
        target: { x: 2, y: 11.5, z: 6 }
      }
    },
    {
      id: 'duinmigratie',
      number: 5,
      title: 'Duinmigratie',
      locationLabel: 'Bovenop de duin',
      explanation: 'La Dune du Pilat beweegt langzaam landinwaarts.',
      detail: 'Zand dat over de hoge duinkam waait, komt in de windluwte terecht en zakt langs de steile landzijde omlaag. Hierdoor verplaatst de volledige duinmassa zich geleidelijk oostwaarts, met gemiddeld 1 tot 5 meter per jaar.',
      processNote: '3D-visualisatie: transparante tijdslagen tonen de verschuiving van de duinkam richting het bos.',
      termKey: 'Duinmigratie',
      camera: {
        azimuth: 0.24,
        elevation: 0.34,
        distance: 72,
        target: { x: 22, y: 19.5, z: -12 }
      }
    },
    {
      id: 'bosbedekking',
      number: 6,
      title: 'Bedekking van het bos',
      locationLabel: 'Bosrand (afschuivingswand)',
      explanation: 'De migrerende duin bedekt delen van het achterliggende bos.',
      detail: 'Aan de oostzijde stort de steile afschuivingswand (helling ca. 33°) rechtstreeks het dennenbos in. Boomstammen van zeedennen verdwijnen langzaam onder tientallen meters zand tot alleen de toppen nog zichtbaar zijn.',
      processNote: '3D-visualisatie: afglijdend zand langs de steile wand en gedeeltelijk bedolven boomstammen.',
      termKey: 'Afschuivingswand',
      camera: {
        azimuth: 0.72,
        elevation: 0.29,
        distance: 58,
        target: { x: 46, y: 9.5, z: -22 }
      }
    },
    {
      id: 'kustduinen',
      number: 7,
      title: 'Kustduinen',
      locationLabel: 'Duingebied',
      explanation: 'Heuvel die is ontstaan doordat de wind zand op een hoop heeft geblazen.',
      detail: '',
      image: 'img/kustduinen.jpg',
      termKey: 'Kustduinen',
      camera: {
        azimuth: -0.62,
        elevation: 0.28,
        distance: 66,
        target: { x: 8, y: 11.5, z: 54 }
      }
    },
    {
      id: 'strandwal',
      number: 8,
      title: 'Strandwal',
      locationLabel: 'Langs de waterlijn',
      explanation: 'Langgerekt hoger gelegen gebied (een rug) evenwijdig aan de waterlijn.',
      detail: '',
      image: 'img/strandwal.jpg',
      termKey: 'Strandwal',
      camera: {
        azimuth: -0.45,
        elevation: 0.36,
        distance: 78,
        target: { x: -20, y: 3.5, z: -80 }
      }
    },
    {
      id: 'zandbank',
      number: 9,
      title: 'Zandbank',
      locationLabel: 'Voor de kust in zee (Banc d’Arguin)',
      explanation: 'Een ondiepe, deels droogvallende zandplaat voor de kust. De zandbank levert grote hoeveelheden zand aan het strand en remt zware oceaangolven af.',
      detail: 'Bij La Dune du Pilat hoopt zand zich op waar kuststroming en getijdenstroom op elkaar botsen (Banc d’Arguin). Bij eb droogt dit zand op en voedt het de kust en het duin, terwijl de zandbank tegelijk werkt als natuurlijke golfbreker.',
      termKey: 'Zandbank',
      camera: {
        azimuth: -0.62,
        elevation: 0.36,
        distance: 92,
        target: { x: -82, y: 2.0, z: -34 }
      }
    }
  ];

  // 6 camerapresets (exact de gevraagde namen)
  // Coordinatenstelsel: Oceaan = -X (links), Strand = midden-links, Duin = midden, Bos = +X (rechts)
  // Camera kijkt vanaf +Z (zuiden) richting -Z (noorden) bij Overzicht -> Oceaan links, Bos rechts!
  const CAMERA_PRESETS = {
    overzicht: {
      label: 'Overzicht',
      hint: 'Vogelvlucht over zandbank, oceaan, strand, duin en omliggend dennenbos (1)',
      azimuth: -0.11,
      elevation: 0.42,
      distance: 256,
      target: { x: -26, y: 8, z: 10 }
    },
    strand: {
      label: 'Strand',
      hint: 'Breed zandstrand en dynamische branding (2)',
      azimuth: -0.34,
      elevation: 0.14,
      distance: 54,
      target: { x: -19, y: 2.2, z: 18 }
    },
    duinvoet: {
      label: 'Duinvoet',
      hint: 'Kijkend vanaf de duinvoet en het helmgras omhoog (3)',
      azimuth: -0.52,
      elevation: 0.16,
      distance: 58,
      target: { x: 2, y: 9.5, z: 22 }
    },
    duintop: {
      label: 'Duintop',
      hint: 'Uitzicht vanaf de 105 meter hoge duinkam (4)',
      azimuth: -0.14,
      elevation: 0.15,
      distance: 46,
      target: { x: 20, y: 24.5, z: -20 }
    },
    bosrand: {
      label: 'Bosrand',
      hint: 'Steile afschuivingswand tegen het dennenbos (5)',
      azimuth: 0.62,
      elevation: 0.25,
      distance: 62,
      target: { x: 47, y: 9.5, z: -16 }
    },
    zeezijde: {
      label: 'Zeezijde',
      hint: 'Zicht vanaf de Atlantische Oceaan op het volledige duinprofiel (6)',
      azimuth: -1.16,
      elevation: 0.26,
      distance: 138,
      target: { x: 8, y: 11, z: -4 }
    }
  };

  // Begrippenlijst voor verdiepende studie
  const TERMS = {
    'Aanslibbingskust': {
      phase: 0,
      level: 'onderbouw',
      def: 'Een kust waar meer sediment wordt afgezet dan afgevoerd, waardoor het strand zich verbreedt en de kustlijn geleidelijk zeewaarts groeit.',
      extra: 'Voorbeelden zijn de zuidwestkust van Frankrijk (La Dune du Pilat) en grote delen van de Nederlandse Noordzeekust.'
    },
    'Sediment': {
      phase: 0,
      level: 'onderbouw',
      def: 'Los verweringsmateriaal zoals zand, grind of slib dat door water, wind of ijs wordt verplaatst en afgezet.',
      extra: 'Het zand van La Dune du Pilat bestaat voor het grootste deel uit fijne, goed afgeronde kwartskorrels.'
    },
    'Sedimentaanvoer': {
      phase: 1,
      level: 'onderbouw',
      hotspotId: 'sedimentaanvoer',
      image: 'img/sedimentaanvoer.jpg',
      def: 'De toevoer van zand en slib naar de kustzone door rivieren, getijden en zeestromingen.',
      extra: 'Zonder voortdurende aanvoer van zand vanaf zandbanken voor de kust kan een aanslibbingskust niet aangroeien.'
    },
    'Kuststroming': {
      phase: 1,
      level: 'bovenbouw',
      def: 'Een zeestroming die min of meer parallel aan de kustlijn loopt en grote hoeveelheden zand langs de kust verplaatst.',
      extra: 'Door schuin invallende golven ontstaat een brandingsstroom (longshore drift) die sediment langs het strand meeneemt.'
    },
    'Afzetting': {
      phase: 2,
      level: 'onderbouw',
      hotspotId: 'afzetting',
      def: 'Het bezinken en achterblijven van meegevoerd sediment zodra de stroomsnelheid van water of wind afneemt.',
      extra: 'In de aardrijkskunde wordt afzetting ook wel sedimentatie genoemd.'
    },
    'Aanslibbing': {
      phase: 2,
      level: 'onderbouw',
      hotspotId: 'aanslibbing',
      def: 'Het geleidelijk aangroeien van land langs de kust door het herhaaldelijk bezinken van zand en slib.',
      extra: 'Aanslibbing is het tegenovergestelde van afbraak (kusterosie zoals bij een klifkust).'
    },
    'Kustaanwas': {
      phase: 2,
      level: 'bovenbouw',
      def: 'Het zeewaarts opschuiven van de kustlijn doordat het strand breder en hoger wordt.',
      extra: 'Een breder strand levert ook een groter droog oppervlak waar de wind zand van kan opblazen.'
    },
    'Duinvorming': {
      phase: 3,
      level: 'onderbouw',
      hotspotId: 'duinvorming',
      def: 'Het ontstaan van zandheuvels langs de kust doordat aanlandige wind droog strandzand opblaast en ophoopt.',
      extra: 'Obstakels zoals schelpen, aanspoelsel en helmgras breken de wind, zodat het zand daar blijft liggen.'
    },
    'Saltatie': {
      phase: 3,
      level: 'bovenbouw',
      def: 'Sprongsgewijze verplaatsing van zandkorrels vlak boven het oppervlak onder invloed van wind.',
      extra: 'Neervallende korrels tikken andere korrels los, waardoor een continue zandstroom tegen de duinhelling ontstaat.'
    },
    'Helmgras': {
      phase: 3,
      level: 'onderbouw',
      def: 'Taaie kustplant (Ammophila arenaria) met diepe wortels die stuivend zand vasthoudt en duinen helpt stabiliseren.',
      extra: 'Helmgras groeit juist harder wanneer het licht door vers zand wordt overstoven.'
    },
    'Loefzijde': {
      phase: 4,
      level: 'bovenbouw',
      def: 'De aan de wind blootgestelde, relatief flauwe zeezijde van een duin waarover de wind het zand omhoog blaast.',
      extra: 'Bij La Dune du Pilat heeft de zeezijde meestal een helling van 10° tot 20°.'
    },
    'Windribbels': {
      phase: 4,
      level: 'onderbouw',
      def: 'Kleine, regelmatige golfpatronen in droog zand die loodrecht op de overheersende windrichting ontstaan.',
      extra: 'Windribbels zijn een directe aanwijzing voor actief zandtransport door de wind.'
    },
    'Afschuivingswand': {
      phase: 5,
      level: 'bovenbouw',
      hotspotId: 'bosbedekking',
      def: 'De steile, windluwe landzijde van een duin waarover opgewaaid zand in kleine lawines naar beneden glijdt.',
      extra: 'De hellingshoek blijft rond de natuurlijke storthoek van droog zand: ongeveer 30° tot 35°.'
    },
    'Duinmigratie': {
      phase: 5,
      level: 'onderbouw',
      hotspotId: 'duinmigratie',
      def: 'De langzame verplaatsing van een heel duin in de richting van de heersende wind.',
      extra: 'La Dune du Pilat schuift gemiddeld 1 tot 5 meter per jaar oostwaarts over het aangrenzende dennenbos.'
    },
    'Kustduinen': {
      phase: 3,
      level: 'onderbouw',
      hotspotId: 'kustduinen',
      def: 'Heuvel die is ontstaan doordat de wind zand op een hoop heeft geblazen.',
      image: 'img/kustduinen.jpg'
    },
    'Strandwal': {
      phase: 2,
      level: 'onderbouw',
      hotspotId: 'strandwal',
      def: 'Langgerekt hoger gelegen gebied (een rug) evenwijdig aan de waterlijn.',
      image: 'img/strandwal.jpg'
    },
    'Zandbank': {
      phase: 1,
      level: 'onderbouw',
      hotspotId: 'zandbank',
      def: 'Een ondiepe, bij laagwater vaak droogvallende zandplaat voor de kust, gevormd door zeestromingen en getijden.',
      extra: 'De Banc d’Arguin voor La Dune du Pilat is een enorme zandleverancier voor het strand en het duin en werkt tegelijk als natuurlijke golfbreker.'
    }
  };

  // Samenvattende infographic (Eindscherm bij 6/6 hotspots bezocht)
  const SUMMARY = {
    chain: [
      { label: 'Sedimentaanvoer', sub: 'Rivieren & zeestromingen brengen zand' },
      { label: 'Afzetting', sub: 'Water verliest energie, zand bezinkt' },
      { label: 'Kustgroei', sub: 'Kustlijn schuift geleidelijk zeewaarts' },
      { label: 'Duinvorming', sub: 'Wind hoopt droog strandzand op' },
      { label: 'Duinmigratie', sub: 'Duin beweegt langzaam landinwaarts' },
      { label: 'Aanslibbingskust', sub: 'Dynamisch, voortdurend veranderend kustsysteem' }
    ],
    text: 'Een aanslibbingskust ontstaat wanneer meer sediment wordt afgezet dan afgevoerd. Hierdoor groeit de kust. Wind kan het zand verder transporteren waardoor duinen ontstaan en zich verplaatsen. La Dune du Pilat is een van de bekendste voorbeelden van dit proces.'
  };

  global.DUNE_DATA = {
    LEARNING_GOALS: LEARNING_GOALS,
    PHASES: PHASES,
    HOTSPOTS: HOTSPOTS,
    CAMERA_PRESETS: CAMERA_PRESETS,
    TERMS: TERMS,
    SUMMARY: SUMMARY
  };
})(window);
