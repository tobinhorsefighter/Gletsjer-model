/* ==========================================================================
   js/data.js — Lesdata, 6 ontwikkelings- en uitbarstingsfasen van een
   schildvulkaan (detailmodel met 90°-doorsnede), 12 hotspots & begrippen
   (onderbouw/bovenbouw), camerapresets, leerdoelen en vergelijkingstabel.
   ========================================================================== */

(function (global) {
  'use strict';

  const PHASES = [
    {
      index: 0,
      shortLabel: 'Hotspot',
      epoch: '~400.000 jaar geleden · Onderzees',
      title: 'Mantelpluim & onderzeese groei',
      summary:
        'Diep in de aardmantel stijgt een hete mantelpluim (hotspot) op, smelt door de dunne oceanische korst en bouwt op de zeebodem een brede basaltberg op.',
      detail:
        'In tegenstelling tot de meeste vulkanen ontstaan schildvulkanen zoals Hawaï midden op een oceanische plaat boven een vaste hotspot — of langs divergerende plaatgrenzen zoals IJsland. Het gloeiend hete, dun-vloeibare basaltmagma vormt eerst een enorme onderzeese vulkaan (seamount) die uiteindelijk als een donker lava-eiland boven de oceaan uitsteekt.',
      points: [
        'Een hete mantelpluim smelt door de dunne basaltische oceanische korst heen.',
        'Onder water koelt basalt snel af tot kussenlava en vormt een brede sokkel op de zeebodem.',
        'Zodra de top de zeespiegel bereikt, ontstaat met stoomwolken een jong vulkanisch eiland.'
      ],
      terms: ['mantelpluim', 'oceanische-korst', 'magmakamer'],
      cameraPreset: 'hotspot'
    },
    {
      index: 1,
      shortLabel: 'Schild',
      epoch: '~100.000 jaar geleden · Opbouw',
      title: 'Opbouw van het brede basaltschild',
      summary:
        'Honderden rustige, effusieve uitbarstingen leggen dunne lagen dun-vloeibare basaltlava over elkaar heen tot een breed, flauw hellend schild.',
      detail:
        'Basaltmagma is zeer heet (~1.180 °C) en bevat weinig silica (~50% SiO₂). Daardoor heeft het een lage viscositeit (het is dun-vloeibaar). De lava stroomt tientallen kilometers ver uit voordat hij stolt. In de doorsnede zie je tientallen dunne, vlakke basaltlagen — vrijwel zonder dikke aslagen — met een hellingshoek van slechts 4° tot 8°.',
      points: [
        'Dun-vloeibare basaltlava vloeit ver uit en vormt een breed, plat profiel (helling 4°–8°).',
        'In de top ligt een brede, platte topcaldera met een rustig borrelend lavameer.',
        'Gemeten vanaf de oceaanbodem is Mauna Loa op Hawaï ruim 9 km hoog: hoger dan de Mount Everest!'
      ],
      terms: ['schildvulkaan', 'basaltlagen', 'viscositeit', 'topcaldera'],
      cameraPreset: 'doorsnede'
    },
    {
      index: 2,
      shortLabel: 'Inflatie',
      epoch: 'Weken voor eruptie · Drukopbouw',
      title: 'Magmatoevoer, opbolling & riftzone',
      summary:
        'Nieuw, heet magma vult de ondiepe magmakamer; de vulkaan bolt licht op en perst magma zijwaarts de zwakke riftzone in.',
      detail:
        'Voordat een schildvulkaan uitbarst, stroomt vers magma vanuit de mantelpluim de magmakamer binnen. De top zwelt enkele decimeters op (inflatie), het lavameer stijgt en honderden kleine aardbevingen verraden dat magma zijwaarts door een diepe scheur — een riftzone — richting de flank kruipt via een magmagang (dike).',
      points: [
        'Extra magmatoevoer laat de ondiepe magmakamer zwellen en het lavameer stijgen.',
        'Langs de zwakke riftzone breekt een gloeiende magmagang (dike) zijwaarts door de flank.',
        'Omdat het magma dun is, kunnen gassen makkelijker opstijgen dan bij een stratovulkaan.'
      ],
      terms: ['magmakamer', 'riftzone', 'topcaldera', 'viscositeit'],
      cameraPreset: 'doorsnede'
    },
    {
      index: 3,
      shortLabel: 'Eruptie',
      epoch: 'Dag 1–5 · Effusieve uitbarsting',
      title: 'Lavafonteinen & spleeteruptie',
      summary:
        'Het dunne, gasrijke basaltmagma spuit in gloeiende lavafonteinen omhoog uit de topkrater én uit een lange scheur op de flank: een spleeteruptie.',
      detail:
        'Een schildvulkaan barst niet explosief uit met een vernietigende aswolk, maar effusief (rustig uitvloeiend). Opstijgende gasbellen spuiten de vloeibare lava in metershoge fonteinen (‘curtain of fire’) langs de riftzone omhoog. Direct vanaf de bron vormen zich snelle, gloeiende lavarivieren over de flauwe helling.',
      points: [
        'Effusieve eruptie: weinig as en geen dodelijke pyroclastische stromen, maar overvloedige lava.',
        'Langs de riftzone opent een kilometerslange spleeteruptie met spuitende lavafonteinen.',
        'Gassen (waterdamp, CO₂, SO₂) ontsnappen vrij in een lichte, warme gaspluim.'
      ],
      terms: ['effusief', 'spleeteruptie', 'riftzone', 'viscositeit'],
      cameraPreset: 'overzicht'
    },
    {
      index: 4,
      shortLabel: 'Lavastroom',
      epoch: 'Week 2–8 · Lavatunnel & kustaanwas',
      title: 'Lavastromen, lavatunnel & kustaanwas',
      summary:
        'Onder een gestolde korst stroomt hete lava via een lavatunnel kilometers ver door tot in de Pacifische Oceaan, waar het eiland zichtbaar aangroeit.',
      detail:
        'Aan de buitenlucht stolt de bovenkant van een basaltstroom tot een donkere, isolerende korst. Daarbinnen blijft gloeiende lava door een lavatunnel (lava tube) op meer dan 1.000 °C richting de kust stromen. Zodra de lava in zee stort, kookt het oceaanwater op tot dichte witte stoomwolken (laze) en vormt zich een nieuwe zwarte lavadelta.',
      points: [
        'Een lavatunnel isoleert het hete basalt zodat de lava zonder af te koelen de zee bereikt.',
        'Waar gloeiende lava de oceaan raakt ontstaan hete stoomwolken (laze) en nieuw land.',
        'Zo groeit een vulkanisch eiland als Hawaï bij elke grote uitbarsting verder de oceaan in.'
      ],
      terms: ['lavatunnel', 'lavadelta', 'effusief', 'spleeteruptie'],
      cameraPreset: 'lavadelta'
    },
    {
      index: 5,
      shortLabel: 'Gestold',
      epoch: '+50 tot 500 jaar · Nieuw basalt',
      title: 'Gestold schild & nieuwe basaltlaag',
      summary:
        'De uitbarsting dooft uit, de lava stolt tot zwart basaltgesteente (pāhoehoe en ʻaʻā) en het brede schild is weer een dunne laag dikker en breder.',
      detail:
        'Wanneer de magmadruk afneemt, zakt het lavameer in de topcaldera terug. De uitgevloeide stromen stollen tot glanzend geplooide touwlava (pāhoehoe) en ruwe, scherpgebroken bloklava (ʻaʻā). In de loop van eeuwen verweert het vruchtbare basaltgesteente en overgroeit tropisch regenwoud de oudere hellingen — tot de volgende uitbarsting.',
      points: [
        'Nieuwe dunne basaltlagen maken het schild geleidelijk breder en iets hoger.',
        'Gladde pāhoehoe-lava (touwlava) en ruwe ʻaʻā-lava (bloklava) zijn typisch voor schildvulkanen.',
        'Voorbeelden: Mauna Loa & Kīlauea (Hawaï), Piton de la Fournaise (Réunion) en Skjaldbreiður (IJsland).'
      ],
      terms: ['schildvulkaan', 'basaltlagen', 'lavatunnel', 'lavadelta'],
      cameraPreset: 'overzicht'
    }
  ];

  const HOTSPOTS = [
    {
      id: 'mantelpluim',
      title: 'Mantelpluim (hotspot)',
      tag: 'DIEPE WARMTEBRON',
      level: 'bovenbouw',
      phaseIndex: 0,
      minPhase: 0,
      maxPhase: 5,
      isMagma: true,
      cameraPreset: 'hotspot',
      summary:
        'Een vaste, opstijgende kolom van extra heet mantelgesteente vanuit diep in de aarde die door de bewegende aardplaat heen brandt.',
      details:
        'Terwijl de Pacifische plaat er langzaam overheen schuift (ca. 8 cm/jaar), blijft de hotspot op dezelfde plek. Zo ontstaat een hele keten van vulkanische eilanden: de Hawaï-archipel.',
      metrics: [
        { label: 'Temperatuur', value: '1.250 – 1.400 °C' },
        { label: 'Plaatbeweging', value: '~8 cm / jaar' },
        { label: 'Magmatype', value: 'Basaltisch' },
        { label: 'Voorbeeld', value: 'Hawaï-hotspot' }
      ]
    },
    {
      id: 'oceanische-korst',
      title: 'Oceanische korst',
      tag: 'ZEEBODEM-PLAAT',
      level: 'onderbouw',
      phaseIndex: 0,
      minPhase: 0,
      maxPhase: 2.4,
      isMagma: false,
      cameraPreset: 'hotspot',
      summary:
        'De relatief dunne (6–8 km), donkere aardkorst onder de oceaan, opgebouwd uit zwaar basaltgesteente met een dun laagje zeesediment.',
      details:
        'Doordat oceanische korst dun is en zelf uit basalt bestaat, verandert het opstijgende mantelmagma nauwelijks van samenstelling. Het blijft silica-arm en dun-vloeibaar.',
      metrics: [
        { label: 'Dikte', value: '6 – 8 km' },
        { label: 'Gesteente', value: 'Basalt & gabbro' },
        { label: 'Dichtheid', value: '≈ 3,0 g/cm³' },
        { label: 'Ligging', value: 'Pacifische plaat' }
      ]
    },
    {
      id: 'magmakamer',
      title: 'Ondiepe magmakamer',
      tag: 'MAGMARESERVOIR',
      level: 'onderbouw',
      phaseIndex: 2,
      minPhase: 0,
      maxPhase: 5,
      isMagma: true,
      cameraPreset: 'doorsnede',
      summary:
        'Het ondergrondse verzamelreservoir op 2–5 km onder de top waarin basaltmagma vanuit de mantelpluim tijdelijk wordt opgeslagen.',
      details:
        'Zodra extra magma binnenstroomt, zwelt de kamer op (inflatie). Het vloeibare magma kan vervolgens zowel recht omhoog naar de topkrater als zijwaarts de riftzone in stromen.',
      metrics: [
        { label: 'Diepte', value: '2 – 5 km onder top' },
        { label: 'Temperatuur', value: '1.150 – 1.200 °C' },
        { label: 'Silicagehalte', value: '48 – 52% SiO₂' },
        { label: 'Effect', value: 'Inflatie & voeding' }
      ]
    },
    {
      id: 'schildvulkaan',
      title: 'Schildvulkaan',
      tag: 'VULKAANTYPE',
      level: 'onderbouw',
      phaseIndex: 1,
      minPhase: 0.8,
      maxPhase: 2.4,
      isMagma: false,
      cameraPreset: 'overzicht',
      summary:
        'Een zeer brede vulkaan met flauwe hellingen (3°–10°), gevormd als een liggend schild door honderden dunne stromen basaltlava.',
      details:
        'Schildvulkanen zijn de grootste vulkanen op aarde qua volume en breedte. Mauna Loa heeft aan de oceaanbodem een doorsnede van meer dan 120 km.',
      metrics: [
        { label: 'Hellingshoek', value: '3° – 10° (flauw)' },
        { label: 'Breedte basis', value: '60 – 120 km' },
        { label: 'Hoogte totaal', value: 'Tot > 9.000 m' },
        { label: 'Eruptietype', value: 'Effusief (rustig)' }
      ]
    },
    {
      id: 'basaltlagen',
      title: 'Dunne basaltlagen',
      tag: 'INWENDIGE OPBOUW',
      level: 'onderbouw',
      phaseIndex: 1,
      minPhase: 0.7,
      maxPhase: 2.5,
      isMagma: false,
      cameraPreset: 'doorsnede',
      summary:
        'Tientallen dunne, flauw hellende lagen gestold basalt die over elkaar heen zijn uitgevloeid — vrijwel zonder dikke aslagen ertussen.',
      details:
        'Dit vormt een scherp contrast met een stratovulkaan, waar dikke aslagen en stroperige lavabanken elkaar steil afwisselen. De dunne basaltlagen verraden de hoge vloeibaarheid.',
      metrics: [
        { label: 'Laagdikte', value: '0,5 – 5 meter' },
        { label: 'Gesteente', value: 'Zwart basalt' },
        { label: 'Aandeel as', value: 'Zeer laag (< 5%)' },
        { label: 'Helling lagen', value: 'Flauw aflopend' }
      ]
    },
    {
      id: 'viscositeit',
      title: 'Lage viscositeit (dun)',
      tag: 'MAGMA-EIGENSCHAP',
      level: 'bovenbouw',
      phaseIndex: 1,
      minPhase: 0.8,
      maxPhase: 3.4,
      isMagma: true,
      cameraPreset: 'topkrater',
      summary:
        'De geringe stroperigheid van heet, silica-arm basaltmagma: het vloeit gemakkelijk als warme stroop in plaats van de pijp te verstoppen.',
      details:
        'Doordat het magma weinig SiO₂ (48–52%) bevat en extreem heet is (~1.180 °C), vormen zich geen lange molecuulketens. Gasbellen stijgen vrij op, waardoor explosieve drukopbouw uitblijft.',
      metrics: [
        { label: 'SiO₂-gehalte', value: '~50% (laag)' },
        { label: 'Temperatuur', value: '~1.180 °C (heet)' },
        { label: 'Vloeisnelheid', value: 'Tot 30–60 km/u' },
        { label: 'Gevolg', value: 'Rustige uitbarsting' }
      ]
    },
    {
      id: 'topcaldera',
      title: 'Topcaldera & lavameer',
      tag: 'CENTRALE KRATER',
      level: 'onderbouw',
      phaseIndex: 1,
      minPhase: 0.8,
      maxPhase: 5,
      isMagma: true,
      cameraPreset: 'topkrater',
      summary:
        'Een brede, platte inzinking op de top van de schildvulkaan met daarin vaak een gloeiend, open lavameer.',
      details:
        'Wanneer magma uit de ondiepe kamer wegtrekt naar een flankeruptie, zakt de kraterbodem geleidelijk in tot een ruime topcaldera (zoals Halemaʻumaʻu op Kīlauea).',
      metrics: [
        { label: 'Diameter', value: '1 – 5 km' },
        { label: 'Inhoud', value: 'Open lavameer' },
        { label: 'Beweging', value: 'Stijgen & zakken' },
        { label: 'Voorbeeld', value: 'Kīlauea-caldera' }
      ]
    },
    {
      id: 'riftzone',
      title: 'Riftzone & magmagang',
      tag: 'ZWAKKE FLANKZONE',
      level: 'bovenbouw',
      phaseIndex: 2,
      minPhase: 1.7,
      maxPhase: 5,
      isMagma: true,
      cameraPreset: 'spleet',
      summary:
        'Een langgerekte breukzone in de flank van de schildvulkaan waarlangs magma zijwaarts via een gang (dike) uit de magmakamer weglekt.',
      details:
        'Omdat het immense gewicht van de schildvulkaan de flanken langzaam uit elkaar trekt, ontstaan diepe scheuren. Veel uitbarstingen op Hawaï vinden niet op de top, maar langs zo’n riftzone plaats.',
      metrics: [
        { label: 'Lengte zone', value: '20 – 50 km' },
        { label: 'Kanaaltype', value: 'Zijwaartse dike' },
        { label: 'Signaal', value: 'Aardbevingszwerm' },
        { label: 'Voorbeeld', value: 'East Rift Zone' }
      ]
    },
    {
      id: 'spleeteruptie',
      title: 'Spleeteruptie & fonteinen',
      tag: 'FLANKUITBARSTING',
      level: 'onderbouw',
      phaseIndex: 3,
      minPhase: 2.5,
      maxPhase: 4.5,
      isMagma: true,
      cameraPreset: 'spleet',
      summary:
        'Een langgerekte scheur in het aardoppervlak waaruit op een hele rij gloeiende lavafonteinen omhoog spuiten (‘vuurgordijn’).',
      details:
        'Tijdens het begin van een uitbarsting ontsnapt het opgeloste gas uit het basaltmagma en slingert gloeiende lavadruppels tientallen tot honderden meters de lucht in. De neerkomende lava voedt direct brede lavarivieren.',
      metrics: [
        { label: 'Fonteinhoogte', value: '30 – 300 m' },
        { label: 'Spleetlengte', value: '0,5 – 6 km' },
        { label: 'Kleur gloed', value: 'Geeloranje (heet)' },
        { label: 'Type', value: 'Hawaïaans' }
      ]
    },
    {
      id: 'effusief',
      title: 'Effusieve uitbarsting',
      tag: 'ERUPTIETYPE',
      level: 'bovenbouw',
      phaseIndex: 3,
      minPhase: 2.5,
      maxPhase: 4.6,
      isMagma: true,
      cameraPreset: 'overzicht',
      summary:
        'Een rustige, niet-explosieve vulkaanuitbarsting waarbij vloeibare lava overvloedig uitstroomt in plaats van het gesteente uiteen te blazen.',
      details:
        'Effusieve uitbarstingen zijn relatief goed te voorspellen en minder dodelijk dan explosieve erupties, al kunnen snelle lavastromen wel wegen, huizen en landbouwgrond verwoesten.',
      metrics: [
        { label: 'Explosiviteit', value: 'Zeer laag (VEI 0–1)' },
        { label: 'Hoofdproduct', value: 'Basalt-lavastromen' },
        { label: 'Askolom', value: 'Vrijwel afwezig' },
        { label: 'Duur', value: 'Dagen tot jaren' }
      ]
    },
    {
      id: 'lavatunnel',
      title: 'Lavatunnel & pāhoehoe',
      tag: 'LAVATRANSPORT',
      level: 'bovenbouw',
      phaseIndex: 4,
      minPhase: 3.4,
      maxPhase: 5,
      isMagma: true,
      cameraPreset: 'spleet',
      summary:
        'Een natuurlijke ondergrondse buis gevormd doordat de bovenkant van een lavastroom stolt tot een vaste basaltkorst terwijl binnenin vloeibare lava blijft stromen.',
      details:
        'Dankzij deze thermische isolatie verliest de lava nauwelijks warmte en bereikt hij de kust op ruim 10 km afstand. Dun-vloeibare lava stolt glad en geplooid (pāhoehoe / touwlava); koelere, gasarmere lava breekt op in ruwe brokken (ʻaʻā / bloklava).',
      metrics: [
        { label: 'Warmteverlies', value: '< 1 °C per km' },
        { label: 'Gladde lava', value: 'Pāhoehoe (touw)' },
        { label: 'Ruwe lava', value: 'ʻAʻā (bloklava)' },
        { label: 'Bereik', value: '10 – 40 km' }
      ]
    },
    {
      id: 'lavadelta',
      title: 'Lavadelta & kustaanwas',
      tag: 'LANDGROEI IN ZEE',
      level: 'onderbouw',
      phaseIndex: 4,
      minPhase: 3.4,
      maxPhase: 5,
      isMagma: false,
      cameraPreset: 'lavadelta',
      summary:
        'Nieuw, zwart basaltland dat ontstaat waar gloeiende lavastromen de oceaan instromen en razendsnel stollen.',
      details:
        'Het contact tussen ~1.100 °C lava en koel zeewater veroorzaakt dichte witte stoomwolken met zoutzuurdamp en fijne glasdeeltjes (laze). Zo wint het eiland Hawaï bij elke grote eruptie hectaren nieuw land op de oceaan.',
      metrics: [
        { label: 'Stoomwolk', value: 'Laze (lava + haze)' },
        { label: 'Nieuw gesteente', value: 'Zwart basalt' },
        { label: 'Gevaar', value: 'Instabiele kustrands' },
        { label: 'Effect', value: 'Eiland groeit aan' }
      ]
    }
  ];

  const CAMERA_PRESETS = {
    overzicht: {
      azimuth: 0.72,
      elevation: 0.44,
      distance: 186,
      target: { x: -11, y: 2, z: 7 }
    },
    doorsnede: {
      azimuth: 0.78,
      elevation: 0.24,
      distance: 152,
      target: { x: -7, y: -2, z: 5 }
    },
    hotspot: {
      azimuth: 0.76,
      elevation: 0.08,
      distance: 138,
      target: { x: -4, y: -12, z: 4 }
    },
    topkrater: {
      azimuth: 0.62,
      elevation: 0.66,
      distance: 112,
      target: { x: -4, y: 15, z: 2 }
    },
    spleet: {
      azimuth: 0.30,
      elevation: 0.38,
      distance: 112,
      target: { x: 24, y: 9, z: 3 }
    },
    lavadelta: {
      azimuth: 0.20,
      elevation: 0.34,
      distance: 118,
      target: { x: 46, y: 3, z: -8 }
    }
  };

  const LEARNING_GOALS = [
    'Verklaren waarom een schildvulkaan zo breed en flauw hellend is (lage viscositeit van heet, silica-arm basaltmagma).',
    'De rol van een mantelpluim (hotspot), oceanische korst, ondiepe magmakamer en riftzone aanwijzen in een dwarsdoorsnede.',
    'Het verloop van een effusieve uitbarsting beschrijven: inflatie, lavafonteinen, spleeteruptie, lavatunnel en kustaanwas.',
    'De verschillen benoemen tussen een schildvulkaan (Hawaï) en een explosieve stratovulkaan (Ring van Vuur).'
  ];

  const SUMMARY = {
    chain: [
      { label: '1. Mantelpluim (hotspot)', sub: 'Heet basaltmagma smelt door oceanische korst' },
      { label: '2. Dun-vloeibaar magma', sub: 'Laag SiO₂ (~50%), lage viscositeit, gas ontsnapt vrij' },
      { label: '3. Inflatie & riftzone', sub: 'Magmakamer zwelt op en perst dike zijwaarts' },
      { label: '4. Effusieve eruptie', sub: 'Lavafonteinen, spleeteruptie & gloeiende lavarivieren' },
      { label: '5. Lavatunnel & kustaanwas', sub: 'Lava bereikt zee (laze-stoom) en bouwt nieuw land' },
      { label: '6. Breed basaltschild', sub: 'Tientallen dunne basaltlagen met flauwe helling (4°–8°)' }
    ],
    compare: [
      { label: 'Vorm & helling', shield: 'Breed schild, flauw (3°–10°)', strato: 'Hoge kegel, steil (25°–35°)' },
      { label: 'Magmatype', shield: 'Basaltisch · weinig SiO₂ (~50%)', strato: 'Andesitisch · veel SiO₂ (~65%)' },
      { label: 'Viscositeit', shield: 'Laag (dun-vloeibaar)', strato: 'Hoog (taai & stroperig)' },
      { label: 'Uitbarsting', shield: 'Effusief (fonteinen, lavarivieren)', strato: 'Explosief (askolom, pyroclastisch)' },
      { label: 'Opbouw', shield: 'Dunne basalt-lavalagen', strato: 'Afwisselend lava- en aslagen' },
      { label: 'Voorbeelden', shield: 'Mauna Loa, Kīlauea (Hawaï)', strato: 'Mount Fuji, Merapi, Vesuvius' }
    ],
    text:
      'Schildvulkanen ontstaan meestal boven een hotspot midden op een oceanische plaat (zoals Hawaï) of langs divergerende plaatgrenzen (zoals IJsland). Omdat het hete basaltmagma weinig silica bevat en dun-vloeibaar is, ontsnappen gassen gemakkelijk en barst de vulkaan effusief uit met lavafonteinen, spleeterupties en kilometerslange lavastromen. Over honderdduizenden jaren stapelen dunne basaltlagen zich op tot de breedste vulkanen op aarde.'
  };

  global.SHIELD_DATA = {
    PHASES: PHASES,
    HOTSPOTS: HOTSPOTS,
    CAMERA_PRESETS: CAMERA_PRESETS,
    LEARNING_GOALS: LEARNING_GOALS,
    SUMMARY: SUMMARY
  };
})(window);
