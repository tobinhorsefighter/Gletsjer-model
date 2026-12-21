/* ==========================================================================
   js/data.js — Lesdata op havo 1-niveau (klas 1 voortgezet onderwijs)
   7 ontwikkelingsfasen van stratovulkaan naar calderavulkaan, 12 heldere
   begrippen, camerastandpunten, leerdoelen en samenvatting.
   ========================================================================== */

(function (global) {
  'use strict';

  const PHASES = [
    {
      index: 0,
      shortLabel: 'Ontstaan',
      epoch: 'Na ±15.000 jaar · Jonge vulkaan',
      title: 'Hoe een stratovulkaan begint',
      summary:
        'Diep onder de grond verzamelt heet, vloeibaar gesteente (magma) zich in een magmakamer en drukt omhoog door de aardkorst.',
      detail:
        'Via een lange buis — de kraterpijp — komt het magma aan de oppervlakte. Zodra magma buiten de vulkaan komt, noemen we het lava. Omdat deze lava dik en stroperig is, stroomt ze niet ver weg. Daardoor groeit er al snel een kleine, steile berg.',
      points: [
        'Onder de grond zit een grote ruimte vol heet magma: de magmakamer.',
        'De lava is dik en taai (net als dikke stroop) en wordt snel hard.',
        'Door steeds nieuwe laagjes hard geworden lava en as groeit een jonge vulkaan.'
      ],
      terms: ['magmakamer', 'kraterpijp', 'stratovulkaan'],
      cameraPreset: 'overzicht'
    },
    {
      index: 1,
      shortLabel: 'Strato',
      epoch: 'Na ±120.000 jaar · Hoge berg',
      title: 'Een hoge, gelaagde stratovulkaan',
      summary:
        'De stratovulkaan groeit laagje voor laagje: steeds stroomt er eerst dikke lava uit (harde gesteentelaag) en valt er daarna vulkanische as neer (aslaag).',
      detail:
        'Gebruik de knoppen hieronder om te zien hoe de lagen ontstaan. Bij een lava-uitbarsting stroomt gloeiende lava over de hellingen en wordt ze hard gesteente. Bij een as-uitbarsting schiet as omhoog en dwarrelt over de berg neer. In de doorsnede zie je al die lagen op elkaar. Via een zijgang ontstaat ook een zijkrater.',
      points: [
        'Stap 1 (lavalaag): dikke lava stroomt naar buiten en koelt af tot donker, hard gesteente.',
        'Stap 2 (aslaag): bij een explosie dwarrelt as neer als een lichtere laag over de lava heen.',
        'Door tientallen uitbarstingen op elkaar ontstaat een hoge, steile stratovulkaan.',
        'Bekende voorbeelden zijn Mount Fuji (Japan) en de Merapi (Indonesië).'
      ],
      terms: ['stratovulkaan', 'gelaagdheid', 'zijkrater', 'kraterpijp'],
      cameraPreset: 'overzicht'
    },
    {
      index: 2,
      shortLabel: 'Druk',
      epoch: 'Vlak voor de uitbarsting · Hoge druk',
      title: 'De kraterpijp zit verstopt!',
      summary:
        'Hard geworden lava sluit de top van de vulkaan af als een kurk op een fles, terwijl de druk eronder enorm oploopt.',
      detail:
        'In het taaie magma zitten veel gassen gevangen. Omdat het magma zo dik is en er een harde lavaprop in de krater zit, kunnen de gassen niet ontsnappen. De magmakamer zwelt op, de grond trilt door kleine aardbevingen en er komt rook uit spleten in de top.',
      points: [
        'Een harde lavaprop houdt de kraterpijp helemaal dicht.',
        'Gasbellen kunnen niet weg uit het taaie magma, dus de druk wordt steeds hoger.',
        'Kleine aardbevingen en dikke rook laten zien dat een uitbarsting eraan komt.'
      ],
      terms: ['viscositeit', 'magmakamer', 'kraterpijp'],
      cameraPreset: 'magmakamer'
    },
    {
      index: 3,
      shortLabel: 'Eruptie',
      epoch: 'Dag 1 · Enorme uitbarsting',
      title: 'Heftige uitbarsting & pyroclastische stroom',
      summary:
        'De druk is zo hoog dat de lavaprop met een enorme knal wordt weggeblazen: een reusachtige aswolk schiet omhoog en pyroclastische stromen razen de berg af.',
      detail:
        'Het magma schuimt door alle gassen uit elkaar tot hete as en stenen. Een kilometers hoge aswolk waaiert bovenin uit als een paraplu. Zware delen van die wolk storten omlaag en vormen een pyroclastische stroom: een razendsnelle, gloeiend hete as- en gaswolk over de hellingen. Intussen loopt de magmakamer snel leeg.',
      points: [
        'Een enorme aswolk stijgt tientallen kilometers hoog de lucht in.',
        'Een pyroclastische stroom (gloedwolk van hete as, stenen en gas) raast met 100–300 km/u de berg af.',
        'Gloeiende stenen (vulkaanbommen) vliegen uit de krater.',
        'Heel veel magma wordt in korte tijd naar buiten gespoten.'
      ],
      terms: ['pyroclastisch', 'eruptiekolom', 'magmakamer'],
      cameraPreset: 'krater'
    },
    {
      index: 4,
      shortLabel: 'Instorting',
      epoch: 'Dag 2–4 · De top zakt in',
      title: 'De magmakamer is leeg: de berg stort in',
      summary:
        'Nu de magmakamer bijna leeg is, heeft de zware vulkaantop geen steun meer en zakt hij langs grote scheuren naar beneden.',
      detail:
        'Stel je een dak voor waarvan je de steunpilaren weghaalt: het stort naar binnen. Dat gebeurt hier ook. Rondom de top ontstaan diepe, ronde scheuren (ringbreuken). De hele bovenkant van de vulkaan zakt honderden meters de diepte in. Zo ontstaat een enorme, wijde kom: een caldera.',
      points: [
        'De magmakamer onder de berg is bijna helemaal leeg.',
        'Langs ronde scheuren (ringbreuken) zakt de top van de berg omlaag.',
        'Er blijft een reusachtige, diepe krater over met steile wanden: een caldera.'
      ],
      terms: ['ringbreuken', 'caldera', 'magmakamer', 'gelaagdheid'],
      cameraPreset: 'doorsnede'
    },
    {
      index: 5,
      shortLabel: 'Meer',
      epoch: 'Honderden jaren later · Rust',
      title: 'Een diep kratermeer in de caldera',
      summary:
        'De uitbarsting is voorbij. Regenwater en grondwater vullen de diepe kom, waardoor een helderblauw meer ontstaat.',
      detail:
        'De vulkaan komt tot rust en het gesteente koelt af. In de diepe caldera blijft regenwater staan: zo ontstaat een calderameer (kratermeer). Aan de steile binnenwanden zie je nog steeds de oude lagen lava en as. Op de vruchtbare as aan de buitenkant groeien langzaam weer bomen.',
      points: [
        'Regen- en grondwater vormen een diep blauw meer in de caldera.',
        'In de steile wanden rondom het meer zie je de oude lagen van de berg.',
        'Op de vruchtbare vulkanische grond buiten de rand groeit het bos weer terug.'
      ],
      terms: ['caldera', 'calderameer', 'gelaagdheid'],
      cameraPreset: 'caldera'
    },
    {
      index: 6,
      shortLabel: 'Caldera',
      epoch: 'Duizenden jaren later · Opnieuw actief',
      title: 'Calderavulkaan met een nieuwe kegel',
      summary:
        'Diep onder de caldera vult de magmakamer zich langzaam opnieuw. Midden in het meer groeit een nieuwe vulkaankegel!',
      detail:
        'Een caldera betekent niet dat de vulkaan voor altijd slaapt. Na duizenden jaren drukt nieuw magma door de oude scheuren omhoog. Midden in het oude bekken ontstaat een nieuwe vulkaan — precies zoals bij de vulkaan de Aso in Japan (De Geo §4.3) en Crater Lake in de VS.',
      points: [
        'Nieuw heet magma stijgt weer op vanuit de diepte.',
        'Midden in de oude caldera groeit een nieuwe vulkaankegel boven het water uit.',
        'Voorbeelden: de Aso in Japan, Crater Lake (VS) en Anak Krakatau (Indonesië).'
      ],
      terms: ['nieuwe-kegel', 'caldera', 'calderameer', 'magmakamer'],
      cameraPreset: 'overzicht'
    }
  ];

  const HOTSPOTS = [
    {
      id: 'magmakamer',
      title: 'Magmakamer',
      tag: 'ONDER DE GROND',
      level: 'onderbouw',
      phaseIndex: 0,
      minPhase: 0,
      maxPhase: 6,
      isMagma: true,
      cameraPreset: 'magmakamer',
      summary:
        'Een grote ruimte een paar kilometer onder de grond waarin gloeiend heet, vloeibaar gesteente (magma) en gassen zich verzamelen.',
      details:
        'Zolang de magmakamer vol is, duwt hij het gesteente erboven omhoog. Loopt de kamer bij een megauitbarsting snel leeg? Dan zakt het dak erboven in en ontstaat er een caldera.',
      metrics: [
        { label: 'Diepte', value: '3 – 10 km' },
        { label: 'Temperatuur', value: '± 1.000 °C' },
        { label: 'Inhoud', value: 'Taai magma & gas' },
        { label: 'Belangrijk voor', value: 'Groei & instorting' }
      ]
    },
    {
      id: 'kraterpijp',
      title: 'Kraterpijp',
      tag: 'WEG NAAR BOVEN',
      level: 'onderbouw',
      phaseIndex: 0,
      minPhase: 0,
      maxPhase: 3.8,
      isMagma: true,
      cameraPreset: 'doorsnede',
      summary:
        'De verticale buis midden door de vulkaan waardoor heet magma en gassen van de magmakamer naar de krater stromen.',
      details:
        'Als het magma omhoog stijgt, kunnen de gasbellen steeds meer uitzetten. Daardoor wordt het magma met grote kracht naar boven geperst.',
      metrics: [
        { label: 'Breedte', value: '25 – 120 m' },
        { label: 'Richting', value: 'Recht omhoog' },
        { label: 'Gevaar', value: 'Kan verstopt raken' },
        { label: 'Eindigt in', value: 'De topkrater' }
      ]
    },
    {
      id: 'stratovulkaan',
      title: 'Stratovulkaan',
      tag: 'TYPE VULKAAN',
      level: 'onderbouw',
      phaseIndex: 1,
      minPhase: 0,
      maxPhase: 3.6,
      isMagma: false,
      cameraPreset: 'overzicht',
      summary:
        'Een hoge, steile vulkaan die is opgebouwd uit veel laagjes hard geworden lava en vulkanische as op elkaar.',
      details:
        'Stratovulkanen vind je veel rond de Stille Oceaan (de Ring van Vuur), zoals in Japan en Indonesië. Omdat hun magma dik en taai is, barsten ze vaak heftig en explosief uit.',
      metrics: [
        { label: 'Vorm', value: 'Hoog & steil' },
        { label: 'Hoogte', value: '2.000 – 4.500 m' },
        { label: 'Soort lava', value: 'Dik & taai' },
        { label: 'Uitbarsting', value: 'Vaak explosief' }
      ]
    },
    {
      id: 'gelaagdheid',
      title: 'Lava- en aslagen',
      tag: 'BINNENKANT VAN DE BERG',
      level: 'onderbouw',
      phaseIndex: 1,
      minPhase: 0.5,
      maxPhase: 6,
      isMagma: false,
      cameraPreset: 'doorsnede',
      summary:
        'De duidelijke strepen in de doorsnede: steeds een donkere laag hard geworden lava en daarop een lichtere laag vulkanische as.',
      details:
        'Het woord ‘strato’ betekent laag — daarom heet deze berg een stratovulkaan. Ook nadat de berg is ingestort tot een caldera, zie je deze lagen nog goed in de steile binnenwanden.',
      metrics: [
        { label: 'Donkere laag', value: 'Afgekoelde lava' },
        { label: 'Lichte laag', value: 'Vulkanische as' },
        { label: 'Bouwtijd', value: 'Duizenden jaren' },
        { label: 'Zichtbaar in', value: 'Doorsnede & wand' }
      ]
    },
    {
      id: 'zijkrater',
      title: 'Zijgang & zijkrater',
      tag: 'OPENING IN DE FLANK',
      level: 'bovenbouw',
      phaseIndex: 1,
      minPhase: 0.7,
      maxPhase: 6,
      isMagma: true,
      cameraPreset: 'flank',
      summary:
        'Een aftakking van de hoofdkraterpijp die door de zijkant van de berg breekt en daar een kleinere, tweede krater vormt.',
      details:
        'Als de hoofdpijp vol of verstopt zit, zoekt het hete magma een zwakke plek in de zijkant van de berg. Zo groeit er een kleine extra vulkaan op de helling. Het gesteente wat zich hier uiteindelijk vormt word heeft ook uiteindelijk een hele andere structuur met andere kristallen..',
      metrics: [
        { label: 'Plek', value: 'Op de zijkant' },
        { label: 'Toevoer', value: 'Via een zijgang' },
        { label: 'Na eruptie', value: 'Stolt tot hard gesteente' },
        { label: 'Blijft staan?', value: 'Ja, buiten de caldera' }
      ]
    },
    {
      id: 'viscositeit',
      title: 'Taai magma & lavaprop',
      tag: 'OORZAAK VAN DE KNAL',
      level: 'bovenbouw',
      phaseIndex: 2,
      minPhase: 1.7,
      maxPhase: 2.55,
      isMagma: true,
      cameraPreset: 'krater',
      summary:
        'Dik, stroperig magma dat boven in de kraterpijp afkoelt tot een harde prop en zo alle gassen tegenhoudt.',
      details:
        'Net als bij een geschudde fles cola met de dop er nog op, loopt de druk steeds verder op. Op een gegeven moment is de druk te groot en knalt de prop er met enorm geweld uit.',
      metrics: [
        { label: 'Magma', value: 'Dik als stroop' },
        { label: 'Werking prop', value: 'Kurk op een fles' },
        { label: 'Druk', value: 'Extreem hoog' },
        { label: 'Gevolg', value: 'Heftige explosie' }
      ]
    },
    {
      id: 'eruptiekolom',
      title: 'Grote aswolk',
      tag: 'EXPLOSIEVE UITBARSTING',
      level: 'onderbouw',
      phaseIndex: 3,
      minPhase: 2.65,
      maxPhase: 3.55,
      isMagma: true,
      cameraPreset: 'krater',
      photo: 'img/aswolk-praktijk.jpg',
      photoAlt: 'Enorme vulkanische aswolk tijdens de uitbarsting van Mount St. Helens',
      photoCaption: 'In het echt: de gigantische aswolk tijdens de uitbarsting van Mount St. Helens (VS, 1980).',
      summary:
        'Een gigantische, donkere wolk van hete as, puimsteen en gassen die recht omhoog de lucht in schiet en bovenin uitwaaiert. Een mooi voorbeeld hiervan is uitbarsting van de Tambora vulkaan in 1816. Dit jaar wordt ook wel het jaar zonder zomer genoemd, omdat de aswolk zo veel zonlicht tegenhield dat het klimaat koeler werd en het zelfs in Nederland sneeuwde in juni.',
      details:
        'De aswolk kan wel 20 tot 30 kilometer hoog worden. De wind blaast de as tientallen kilometers weg, waar hij als een dikke grijze deken op dorpen, bossen en akkers valt.',
      metrics: [
        { label: 'Hoogte wolk', value: '20 – 30 km' },
        { label: 'Bestaat uit', value: 'As, steentjes & gas' },
        { label: 'Gevolg', value: 'Dikke laag as' },
        { label: 'Klimaat', value: 'Tijdelijk koeler' }
      ]
    },
    {
      id: 'pyroclastisch',
      title: 'Pyroclastische stroom',
      tag: 'GEVAARLIJKSTE DEEL',
      level: 'onderbouw',
      phaseIndex: 3,
      minPhase: 2.7,
      maxPhase: 3.6,
      isMagma: true,
      cameraPreset: 'overzicht',
      summary:
        'Een razendsnelle, gloeiend hete wolk van vulkanische as, stenen en giftige gassen die laag over de grond de berg af raast (ook wel gloedwolk genoemd).',
      details:
        'Een pyroclastische stroom ontstaat wanneer een zware aswolk deels instort. Omdat de wolk heel zwaar en gloeiend heet is, raast hij sneller dan een auto op de snelweg langs de helling en verbrandt alles op zijn pad.',
      metrics: [
        { label: 'Snelheid', value: '100 – 300 km/u' },
        { label: 'Temperatuur', value: '300 – 700 °C' },
        { label: 'Andere naam', value: 'Gloedwolk' },
        { label: 'Bereik', value: '10 – 40 km ver' }
      ]
    },
    {
      id: 'ringbreuken',
      title: 'Ringbreuken (scheuren)',
      tag: 'INSTORTING VAN DE TOP',
      level: 'bovenbouw',
      phaseIndex: 4,
      minPhase: 3.6,
      maxPhase: 5.4,
      isMagma: false,
      cameraPreset: 'doorsnede',
      summary:
        'Grote, ronde scheuren in de berg waarlangs de top van de vulkaan honderden meters naar beneden zakt.',
      details:
        'Een caldera ontstaat dus niet doordat de top helemaal wordt weggeblazen, maar doordat de bovenkant van de vulkaan langs deze scheuren in de lege magmakamer stort.',
      metrics: [
        { label: 'Verzakking', value: '600 – 1.500 m' },
        { label: 'Vorm scheur', value: 'In een grote cirkel' },
        { label: 'Oorzaak', value: 'Lege magmakamer' },
        { label: 'Resultaat', value: 'Steile calderawand' }
      ]
    },
    {
      id: 'caldera',
      title: 'Caldera',
      tag: 'INGESTORTE KRATER',
      level: 'onderbouw',
      phaseIndex: 4,
      minPhase: 3.8,
      maxPhase: 6,
      isMagma: false,
      cameraPreset: 'caldera',
      summary:
        'Een reusachtige, komvormige krater van meerdere kilometers breed die ontstaat wanneer een vulkaan na een enorme uitbarsting instort.',
      details:
        'Het Spaanse woord ‘caldera’ betekent grote ketel. De vulkaan de Aso in Japan heeft een van de grootste caldera’s op aarde (18 bij 25 km): er liggen zelfs hele dorpen en akkers in!',
      metrics: [
        { label: 'Breedte', value: '5 – 25 km' },
        { label: 'Wandhoogte', value: '400 – 1.000 m' },
        { label: 'Voorbeeld', value: 'De Aso (Japan)' },
        { label: 'Ontstaan door', value: 'Instorting' }
      ]
    },
    {
      id: 'calderameer',
      title: 'Calderameer (kratermeer)',
      tag: 'WATER IN DE KOM',
      level: 'onderbouw',
      phaseIndex: 5,
      minPhase: 4.7,
      maxPhase: 6,
      isMagma: false,
      cameraPreset: 'caldera',
      summary:
        'Een diep meer dat zich in de loop van de tijd in de ingestorte caldera vormt uit regenwater en grondwater.',
      details:
        'Omdat er geen rivieren het meer in stromen, is het water vaak heel helder en diepblauw door het regenwater. Crater Lake in de VS is zo’n calderameer en is bijna 600 meter diep. Een ander voorbeeld is de Eiffelkrater in Duitsland, die is ontstaan door een vulkaanuitbarsting 40 miljoen jaar geleden.',
      metrics: [
        { label: 'Diepte', value: '200 – 600 m' },
        { label: 'Water uit', value: 'Regen & grondwater' },
        { label: 'Kleur', value: 'Diepblauw & helder' },
        { label: 'Voorbeeld', value: 'Crater Lake (VS)' }
      ]
    },
    {
      id: 'nieuwe-kegel',
      title: 'Nieuwe vulkaankegel',
      tag: 'DE VULKAAN LEEFT NOG',
      level: 'onderbouw',
      phaseIndex: 6,
      minPhase: 5.4,
      maxPhase: 6,
      isMagma: true,
      cameraPreset: 'overzicht',
      summary:
        'Een jonge vulkaan die duizenden jaren na de instorting midden in de caldera opnieuw omhoog groeit.',
      details:
        'Nieuw magma uit de diepte vindt een weg door de gebroken bodem van de caldera. Zo ontstonden onder andere de rokende top Nakadake midden in de Aso (Japan) en Anak Krakatau (‘Kind van Krakatau’).',
      metrics: [
        { label: 'Japan', value: 'Nakadake (De Aso)' },
        { label: 'VS', value: 'Wizard Island' },
        { label: 'Indonesië', value: 'Anak Krakatau' },
        { label: 'Status', value: 'Weer actief' }
      ]
    }
  ];

  const CAMERA_PRESETS = {
    overzicht: {
      azimuth: 0.78,
      elevation: 0.42,
      distance: 162,
      target: { x: -7, y: 8, z: 7 }
    },
    doorsnede: {
      azimuth: 0.78,
      elevation: 0.24,
      distance: 130,
      target: { x: -4, y: 2, z: 6 }
    },
    magmakamer: {
      azimuth: 0.76,
      elevation: 0.14,
      distance: 92,
      target: { x: -2, y: -11, z: 4 }
    },
    krater: {
      azimuth: 0.70,
      elevation: 0.34,
      distance: 166,
      target: { x: -6, y: 26, z: 6 }
    },
    flank: {
      azimuth: 0.24,
      elevation: 0.28,
      distance: 112,
      target: { x: 20, y: 7, z: 2 }
    },
    caldera: {
      azimuth: 0.85,
      elevation: 0.86,
      distance: 132,
      target: { x: -5, y: 12, z: 5 }
    }
  };

  const LEARNING_GOALS = [
    'Uitleggen hoe een stratovulkaan ontstaat uit afwisselende lagen hard geworden lava (gesteente) en vulkanische as.',
    'De onderdelen van een vulkaan aanwijzen: magmakamer, kraterpijp, zijkrater en lavaprop.',
    'Uitleggen wat een pyroclastische stroom is en waarom dik, taai magma voor een heftige uitbarsting zorgt.',
    'Uitleggen hoe een caldera met kratermeer en een nieuwe vulkaankegel ontstaan (zoals bij de Aso in Japan).'
  ];

  const SUMMARY = {
    chain: [
      { label: '1. Stratovulkaan groeit', sub: 'Afwisselende lavalagen (gesteente) en aslagen bouwen een steile berg' },
      { label: '2. Pijp verstopt & druk stijgt', sub: 'Een harde lavaprop houdt gassen gevangen onder de top' },
      { label: '3. Enorme uitbarsting', sub: 'Grote aswolk & pyroclastische stromen; magmakamer loopt snel leeg' },
      { label: '4. Berg stort in (caldera)', sub: 'Zonder steun zakt de top langs scheuren omlaag tot een grote kom' },
      { label: '5. Meer & nieuwe kegel', sub: 'Regenwater vormt een kratermeer en nieuw magma bouwt een nieuwe top' }
    ],
    text:
      'Een calderavulkaan begint vaak als een hoge, steile stratovulkaan van afwisselende lagen hard geworden lava en vulkanische as. Als de kraterpijp verstopt raakt, loopt de gasdruk zo hoog op dat er een enorme uitbarsting volgt met een grote aswolk en gevaarlijke pyroclastische stromen. Daarbij loopt de magmakamer snel leeg. De zware top heeft geen steun meer en stort langs ronde scheuren in tot een caldera. Later vormt zich vaak een kratermeer en groeit er middenin een nieuwe vulkaankegel — precies zoals bij de Aso in Japan.'
  };

  global.VOLCANO_DATA = {
    PHASES: PHASES,
    HOTSPOTS: HOTSPOTS,
    CAMERA_PRESETS: CAMERA_PRESETS,
    LEARNING_GOALS: LEARNING_GOALS,
    SUMMARY: SUMMARY
  };
})(window);
