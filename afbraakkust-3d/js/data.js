/* ==========================================================================
   js/data.js — Educatieve inhoud en begrippen voor Afbraakkust 3D

   TIP VOOR DOCENTEN (TEKSTEN AANPASSEN):
   - Alle begrippen en definities staan hieronder in het blok `TERMS`.
     Pas simpelweg de tekst achter `def:` (korte uitleg) en `extra:`
     (aanvullende toelichting) aan en sla het bestand op.
   - Alle teksten per fase staan daaronder in het blok `PHASES`.
   ========================================================================== */

(function (global) {
  'use strict';

  /**
   * BEGRIPPENLIJST — Pas hier zelf de uitleg van alle begrippen aan.
   * Elk begrip verschijnt zowel bij het klikken op een 3D-label als in het
   * algemene overzicht onder de knop "Begrippen" rechtsboven.
   */
  const TERMS = {
    'Afbraakkust': {
      phaseIndex: 0,
      level: 'onderbouw',
      def: 'Een kust waar de zee langzamerhand de kust afbreekt. Kenmerkend zijn steile kliffen, brandingsnissen en een kustlijn die op uiteindelijk landinwaarts trekt.',
      extra: 'Voorbeelden in Europa zijn de krijtkusten van Dover (Engeland), Normandië (Frankrijk) en de kliffen van Møns Klint (Denemarken).'
    },
    'Klif': {
      phaseIndex: 0,
      level: 'onderbouw',
      def: 'Een steile rotswand langs de kust die vaak bestaat uit gesteentes zoals kalksteen, zandsteen of keileem.',
      extra: 'De steilheid van de klif hangt af van de hardheid van het gesteente en de kracht van de golfslag aan de voet.'
    },
    'Golfslag': {
      phaseIndex: 1,
      level: 'onderbouw',
      def: 'De voortdurende kracht van aanrollende en brekende golven tegen de kust. Vaak slaan de golven tegen de onderkant aan waardoor de onderkant afbrokkelt',
      extra: 'Bij storm en hoogwater kunnen golven met duizenden kilo’s druk per vierkante meter tegen de klifvoet slaan.'
    },
    'Hydraulische werking': {
      phaseIndex: 1,
      level: 'bovenbouw',
      def: 'Erosie doordat golven water en samengeperste lucht met grote kracht in scheuren en spleten van de rots persen, waardoor het gesteente loswrikt.',
      extra: 'Zodra de golf zich terugtrekt, zet de samengeperste lucht plotseling weer uit. Door deze herhaalde drukwisseling breken stukken gesteente af.'
    },
    'Abrasie': {
      phaseIndex: 1,
      level: 'bovenbouw',
      def: 'Schurende erosie: zand, kiezels en stenen die door de golven tegen de klifvoet worden geslingerd, slijpen het gesteente langzaam weg.',
      extra: 'Abrasie werkt als een soort schuurpapier en is vooral effectief aan de voet van de klif waar het meeste grove materiaal in de branding ligt.'
    },
    'Zeegrot': {
      phaseIndex: 1,
      level: 'onderbouw',
      def: 'Een holte in een vooruitstekende rotskaap, ontstaan doordat golven op een zwakke plek (zoals een scheur of zachtere laag) het gesteente uithollen.',
      extra: 'Omdat golfenergie zich door golfbreking concentreert op vooruitstekende kapen, worden zwakke zones daar extra snel uitgesleten tot een doorlopende grot en uiteindelijk een natuurlijke boog.',
      images: [
        {
          src: 'img/zeegrot-praktijk.jpg',
          caption: 'Praktijkvoorbeeld (Étretat, Normandië): zeegrot, natuurlijke boog en brandingspilaar.'
        },
        {
          src: 'img/zeegrot-diagram.jpg',
          caption: 'Schema: van zeegrot (1) via natuurlijke boog (2) en instorting (3) tot geërodeerd overblijfsel (4).',
          isDiagram: true
        }
      ]
    },
    'Brandingsnis': {
      phaseIndex: 2,
      level: 'onderbouw',
      def: 'Een holle insnijding aan de voet van een klif op golfslaghoogte, ontstaan door het langdurige slaan van golven tegen de klif.',
      extra: 'Hoe dieper de brandingsnis wordt uitgehold, hoe minder draagvlak er overblijft voor de rotsmassa erboven en hoe groter de kans op instorting.'
    },
    'Overhangende klif': {
      phaseIndex: 2,
      level: 'bovenbouw',
      def: 'Het bovenste deel van de klif dat door het ontstaan van de brandingsnis geen directe ondersteuning meer heeft en onder spanning komt te staan.',
      extra: 'Boven op het klifplateau ontstaan spanningsscheuren parallel aan de rand; regenwater in deze scheuren versnelt de verzwakking.'
    },
    'Natuurlijke boog': {
      phaseIndex: 2,
      level: 'onderbouw',
      def: 'Wanneer een zeegrot helemaal door een vooruitstekende rotskaap heen slijt, ontstaat een boogvormige brug van gesteente boven het zeewater.',
      extra: 'Bekende voorbeelden zijn Durdle Door in Zuid-Engeland en de bogen van Étretat in Frankrijk.'
    },
    'Puin': {
      phaseIndex: 3,
      level: 'onderbouw',
      def: 'De hoekige rotsblokken en stenen die na een klifinstorting aan de voet van de rotswand blijven liggen (puinhelling).',
      extra: 'Zolang het puin aan de klifvoet ligt, houd het het voor een tijdje de kracht van de golven tegen en houden ze het afbreken van de klifkust voor een tijdje tegen.'
    },
    'Brandingspilaar': {
      phaseIndex: 3,
      level: 'onderbouw',
      def: 'Een vrijstaande rotspijler in zee (het overblijfsel van de boog) die achterblijft nadat de rotsboog is ingestort.',
      extra: 'Omdat de pilaar van alle kanten wordt aangevallen door golven, wordt hij onderop steeds smaller.'
    },
    'Huis': {
      phaseIndex: 3,
      level: 'onderbouw',
      def: 'Veel mensen kopen een huis bij de kust voor het mooie uitzicht, maar door de heftige erosie lopen deze mensen het risico dat hun huis mee wordt genomen als de klif instort.',
      extra: 'Bebouwing aan een actieve afbraakkust komt door het steeds verder terugwijken van de klifrand in gevaar.',
      image: 'img/huis-instorting-praktijk.jpg',
    },
    'Kuststroming': {
      phaseIndex: 4,
      level: 'bovenbouw',
      def: 'De stroming langs de kust en de terugstroom van golven die vergruisd gesteente, kiezels en zand geleidelijk afvoeren.',
      extra: 'Door het wegspoelen van het puin komt de voet van de nieuwe klifwand weer bloot te liggen voor de volgende erosiecyclus.'
    },
    'Terugwijkende kustlijn': {
      phaseIndex: 5,
      level: 'onderbouw',
      def: 'De geleidelijke landinwaartse verplaatsing van de klifrand over honderden tot duizenden jaren door de constante afbraak van de kust.',
      extra: 'Bij zachte klifkusten (zoals keileem of zandsteen) kan de kust soms wel één tot enkele meters per jaar terugwijken, waardoor ook gebouwen verloren gaan.'
    },
    'Brandingsplatform': {
      phaseIndex: 5,
      level: 'bovenbouw',
      def: 'Een vlakke, licht naar zee hellende rotsbodem aan de voet van een terugwijkende klif. Het is het overblijfsel van de vroegere kust.',
      extra: 'Een breder brandingsplatform remt aankomende golven steeds meer af, waardoor het tempo van kustterugwijking op zeer lange termijn kan vertragen.'
    },
    'Rotsstomp': {
      phaseIndex: 5,
      level: 'onderbouw',
      def: 'Het lage, afgeronde en sterk geërodeerde overblijfsel van een brandingspilaar nadat golfslag deze steeds verder heeft afgebroken.',
      extra: 'Bij hoogwater verdwijnt een rotsstomp vaak grotendeels onder de golven.'
    }
  };

  /**
   * DE 6 FASEN VAN DE AFBRAAKKUST — Pas hier desgewenst de faseteksten aan.
   */
  const PHASES = [
    {
      index: 0,
      id: 'beginsituatie',
      shortLabel: 'Beginsituatie',
      title: 'Beginsituatie',
      badge: 'Fase 1 / 6',
      epoch: 'Starttijd · 0 jaar',
      targetProgress: 0.0,
      summary:
        'Het begint met een hoge, rechte klifkust die aan zee ligt.',
      detail:
        'Voordat je de afbraak ziet is het een rechte klif de golven slaan al tegen de klif maar je ziet nog geen erosie.',
      points: [
        'Relatief rechte, steile rotskust zonder diepe insnijdingen.',
        'Duidelijk zichtbare horizontale sedimentlagen in de klifwand.',
        'De uitstekende klif aan de rechterzijde is nog volledig intact.'
      ],
      terms: ['Afbraakkust', 'Klif', 'Golfslag']
    },
    {
      index: 1,
      id: 'erosie',
      shortLabel: 'Erosie',
      title: 'Erosie door golfslag',
      badge: 'Fase 2 / 6',
      epoch: 'Na ~200 jaar',
      targetProgress: 1.55,
      summary:
        'Aanrollende golven slaan constant tegen de voet van de klif. Precies rond de waterlijn raakt het gesteente aangetast.',
      detail:
        'De energie van de branding concentreert zich in een smalle strook rond zeeniveau. Door hydraulische werking wordt lucht in rotsscheuren samengeperst en door abrasie schuren zand en kiezels het gesteente weg.',
      points: [
        'Erosie vindt vooral plaats aan de voet van de klif (brandingszone).',
        'Op een zwakke plek in de rechter rotskaap ontstaat een donkere zeegrot.',
        'Kleine steensplinters en zandkorrels versterken de schurende werking.'
      ],
      terms: ['Golfslag', 'Hydraulische werking', 'Abrasie', 'Zeegrot']
    },
    {
      index: 2,
      id: 'brandingsnis',
      shortLabel: 'Brandingsnis',
      title: 'Ontstaan van een brandingsnis',
      badge: 'Fase 3 / 6',
      epoch: 'Na ~650 jaar',
      targetProgress: 2.65,
      summary:
        'Door eeuwenlange golfslag snijdt de zee een diepe uitholling in de klifvoet: de brandingsnis. De bovenkant hangt nu over.',
      detail:
        'Naarmate de insnijding meters diep het gesteente binnendringt, verliest de bovenliggende rotsmassa haar steun. Boven op het plateau ontstaan spanningsscheuren achter de kustwoning, terwijl rechts de zeegrot doorbreekt tot een natuurlijke boog.',
      points: [
        'Diepe, holle brandingsnis op golfslaghoogte, met daarboven een klif die uiteindelijk de kracht verliest en instort.',
        'De zeegrot rechts wordt steeds groter en vormt een natuurlijke boog.',
        'Spanningsscheuren en lichte helling van het huis kondigen instorting aan.'
      ],
      terms: ['Brandingsnis', 'Overhangende klif', 'Natuurlijke boog']
    },
    {
      index: 3,
      id: 'instorting',
      shortLabel: 'Instorting',
      title: 'Instorting van de klif',
      badge: 'Fase 4 / 6',
      epoch: 'Na ~1.100 jaar',
      targetProgress: 3.72,
      summary:
        'De overhangende klif wordt te zwaar en stort uiteindelijk naar beneden. Aan de voet ontstaat een hoop puin.',
      detail:
        'Wanneer de brandingsnis te diep is geworden, breekt de overhangende rotsmassa af onder invloed van de zwaartekracht. Zowel de kustwoning als de natuurlijke boog rechts storten in zee, waarna alleen de brandingspilaar achterblijft.',
      points: [
        'Rotsblokken en de kustwoning storten naar beneden tot een puinhelling.',
        'Rechts stort de natuurlijke boog in en blijft een brandingspilaar over.',
        'De klifwand springt landinwaarts terug met verse, lichtere breukvlakken.'
      ],
      buildingSection: {
        tag: 'BEBOUWING',
        title: 'Huis',
        text: 'Veel mensen kopen een huis bij de kust voor het mooie uitzicht, maar door de heftige erosie lopen deze mensen het risico dat hun huis mee wordt genomen als de klif instort.',
        image: 'img/huis-instorting-praktijk.jpg',
        imageCaption: 'Praktijkvoorbeeld: kustwoningen direct aan een afbrokkelende klifrand.'
      },
      terms: ['Huis', 'Overhangende klif', 'Puin', 'Brandingspilaar']
    },
    {
      index: 4,
      id: 'puinafvoer',
      shortLabel: 'Puinafvoer',
      title: 'Afvoer van puin',
      badge: 'Fase 5 / 6',
      epoch: 'Na ~2.000 jaar',
      targetProgress: 4.65,
      summary:
        'De golven vergruizen de gevallen rotsblokken en voeren het materiaal via de terugstroom en kuststroming langzaam af.',
      detail:
        'De branding rolt en botst de losse stenen voortdurend tegen elkaar, waardoor de hoekige uiteindelijk worden afgebroken. Fijn zand en grind worden als een troebele sedimentpluim afgevoerd naar plekken zoals de slibbingskust, waardoor de nieuwe klifvoet weer bloot komt te liggen.',
      points: [
        'Grote rotsblokken en wrakstukken worden afgebroken en vervoerd.',
        'Al het sediment wordt vervoerd om vervolgens ergens anders weer te worden neergelegd(zoals bij een slibbingskust).',
        'De nieuwe voet van de klif raakt opnieuw blootgesteld aan golfslag.'
      ],
      terms: ['Puin', 'Kuststroming', 'Abrasie']
    },
    {
      index: 5,
      id: 'terugwijking',
      shortLabel: 'Terugwijking',
      title: 'Terugwijkende kustlijn',
      badge: 'Fase 6 / 6',
      epoch: 'Na ~4.500 jaar',
      targetProgress: 5.85,
      summary:
        'Doordat dit proces zich blijft herhalen loopt de kust langzaam landinwaarts en wordt het landschap langzaam opgeslokt.',
      detail:
        'Vergelijk de huidige klifrand met de oorspronkelijke kustlijn in zee: tientallen meters land zijn verdwenen. Voor de klif ligt nu een breed, vlak brandingsplatform en rechts is de brandingspilaar afgesleten tot een lage rotsstomp.',
      points: [
        'De volledige klifrand ligt tientallen meters verder landinwaarts.',
        'Een breed brandingsplatform blijft achter; rechts resteert een rotsstomp.',
        'Het proces is cyclisch: aan de nieuwe klifvoet ontstaat weer een nis.'
      ],
      terms: ['Terugwijkende kustlijn', 'Brandingsplatform', 'Rotsstomp']
    }
  ];

  // Camerastandpunten (helikopterperspectief is de standaard)
  const CAMERA_PRESETS = {
    helicopter: {
      name: 'Helikopter',
      azimuth: -0.78,
      elevation: 0.44,
      distance: 64,
      targetOffset: { x: -1.0, y: 3.2, z: 6.8 }
    },
    notch: {
      name: 'Brandingsnis',
      azimuth: -0.92,
      elevation: 0.17,
      distance: 29,
      targetOffset: { x: 1.8, y: 2.5, z: -1.5 }
    },
    cave: {
      name: 'Grot & Boog',
      azimuth: -0.34,
      elevation: 0.27,
      distance: 35,
      targetOffset: { x: -6.8, y: 4.8, z: 20.5 }
    },
    coastline: {
      name: 'Overzicht',
      azimuth: -0.48,
      elevation: 0.88,
      distance: 68,
      targetOffset: { x: 2.5, y: 1.5, z: 2.0 }
    }
  };

  // De educatieve 3D-labels in het landschap
  const LABELS = [
    {
      id: 'klif',
      text: 'Klif',
      termKey: 'Klif',
      minProgress: 0.0,
      maxProgress: 6.0,
      emphasizePhases: [0, 3]
    },
    {
      id: 'golfslag',
      text: 'Golfslag',
      termKey: 'Golfslag',
      minProgress: 0.0,
      maxProgress: 6.0,
      emphasizePhases: [1]
    },
    {
      id: 'brandingsnis',
      text: 'Brandingsnis',
      termKey: 'Brandingsnis',
      minProgress: 1.25,
      maxProgress: 6.0,
      emphasizePhases: [2]
    },
    {
      id: 'puin',
      text: 'Puin',
      termKey: 'Puin',
      minProgress: 3.22,
      maxProgress: 5.55,
      emphasizePhases: [3, 4]
    },
    {
      id: 'terugwijking',
      text: 'Terugwijkende kustlijn',
      termKey: 'Terugwijkende kustlijn',
      minProgress: 3.45,
      maxProgress: 6.0,
      emphasizePhases: [5]
    },
    {
      id: 'grot',
      text: 'Zeegrot',
      termKey: 'Zeegrot',
      minProgress: 0.85,
      maxProgress: 6.0,
      emphasizePhases: [1, 2, 3, 5]
    },
    {
      id: 'huis',
      text: 'Huis',
      termKey: 'Huis',
      minProgress: 0.0,
      maxProgress: 6.0,
      emphasizePhases: [3]
    }
  ];

  // Vertaalt continue voortgang (0..6) naar overzichtelijke geologische tijd in jaren
  function getMetricsAtProgress(progress) {
    const p = Math.max(0, Math.min(6, progress));
    let years = 0;
    if (p <= 1) years = p * 50;
    else if (p <= 2) years = 50 + (p - 1) * 250;
    else if (p <= 3) years = 300 + (p - 2) * 450;
    else if (p <= 4) years = 750 + (p - 3) * 500;
    else if (p <= 5) years = 1250 + (p - 4) * 1050;
    else years = 2300 + (p - 5) * 2200;

    return {
      years: Math.round(years / 10) * 10
    };
  }

  global.COAST_DATA = {
    TERMS: TERMS,
    PHASES: PHASES,
    CAMERA_PRESETS: CAMERA_PRESETS,
    LABELS: LABELS,
    getMetricsAtProgress: getMetricsAtProgress
  };
})(window);
