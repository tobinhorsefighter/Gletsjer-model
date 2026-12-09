export const PHASES = [
  {
    index: 0,
    shortLabel: "Gescheiden",
    epoch: "0 mln jaar · Voor convergentie",
    tag: "FASE 1 • VOOR CONVERGENTIE",
    title: "Gescheiden Platen",
    text: "De zware oceanische plaat en de lichtere continentale plaat bewegen langzaam naar elkaar toe over de hete asthenosfeer.",
    detail:
      "Twee afzonderlijke lithosfeerplaten liggen naast elkaar boven de bovenmantel: dichte basaltische oceanische korst links (~3,0 g/cm³) en dikkere, lichtere granietische continentale korst rechts (~2,7 g/cm³). Er is nog geen trog en geen subductie.",
    points: [
      "Oceanische korst is dun (5–10 km) maar zwaar door basalt en gabbro.",
      "Continentale korst is dik (35–70 km) maar lichter door granietisch gesteente.",
      "Convectiestromen in de mantel drijven beide platen naar elkaar toe."
    ],
    terms: ["oceanic-plate", "continental-plate"],
    cameraPreset: "overview"
  },
  {
    index: 1,
    shortLabel: "Botsing",
    epoch: "4 mln jaar · Eerste contact",
    tag: "FASE 2 • EERSTE CONVERGENTIE",
    title: "Begin van Convergentie",
    text: "Bij botsing buigt de dichtere oceanische plaat omlaag en ontstaat het begin van een diepzeetrog.",
    detail:
      "Wanneer de platen tegen elkaar drukken, wordt de continentale rand iets omhoog geplooid terwijl de zwaardere oceanische plaat naar beneden buigt. Langs het grensvlak hoopt zeesediment zich op.",
    points: [
      "Dichtheidsverschil bepaalt welke plaat naar beneden buigt.",
      "De neerbuigende zeebodem vormt een smalle, diepe diepzeetrog.",
      "Zeesediment wordt als een accretiewig tegen het continent opgeschoven."
    ],
    terms: ["oceanic-plate", "trench", "continental-plate"],
    cameraPreset: "trench"
  },
  {
    index: 2,
    shortLabel: "Subductie",
    epoch: "9 mln jaar · Subductie start",
    tag: "FASE 3 • SUBDUCTIE BEGINT",
    title: "Subductie Begint",
    text: "De oceanische plaat schuift langs een hellend breukvlak onder de continentale plaat door.",
    detail:
      "De voorrand van de koude oceanische lithosfeer duikt onder een hoek van circa 30°–40° onder het continent. De trog wordt dieper en door enorme wrijving ontstaan langs het schuifvlak zware aardbevingen.",
    points: [
      "De oceanische plaat glijdt de bovenmantel in langs de subductiezone.",
      "Wrijving langs het grensvlak veroorzaakt ondiepe en diepe aardbevingen.",
      "De rand van het continent wordt verder samengedrukt tot een kustgebergte."
    ],
    terms: ["trench", "subduction-zone", "continental-plate"],
    cameraPreset: "trench"
  },
  {
    index: 3,
    shortLabel: "Dieper",
    epoch: "16 mln jaar · Diepe subductie",
    tag: "FASE 4 • DIEPE SUBDUCTIE",
    title: "Diepe Subductie",
    text: "De zwaartekracht (slab pull) trekt de koude oceanische plaat steeds dieper de mantel en asthenosfeer in.",
    detail:
      "Op grotere diepte wordt de oceanische plaat door haar hoge soortelijke massa verder omlaag getrokken. Direct boven de dalende plaat vormt zich een hete mantelwig waar de temperatuur sterk oploopt.",
    points: [
      "Slab pull versterkt de neerwaartse beweging van de hele oceanische plaat.",
      "De mantelwig boven de plaat bereikt temperaturen van 1.000–1.350 °C.",
      "Langs de schuine Wadati-Benioffzone komen aardbevingen tot grote diepte voor."
    ],
    terms: ["subduction-zone", "mantle-wedge", "trench"],
    cameraPreset: "mantle"
  },
  {
    index: 4,
    shortLabel: "Water",
    epoch: "22 mln jaar · Ontwatering",
    tag: "FASE 5 • WATERAFGIFTE",
    title: "Waterafgifte (H₂O)",
    text: "Op 80–120 km diepte persen enorme druk en hitte water uit de dalende plaat de mantelwig in.",
    detail:
      "Waterhoudende mineralen in de meegesleurde basaltkorst en het zeesediment verliezen hun gebonden water (H₂O). Dit opstijgende water dringt de hete bovenliggende mantelwig binnen en verlaagt daar het smeltpunt.",
    points: [
      "Hoge druk en temperatuur ontwateren de subducerende oceanische korst.",
      "Opstijgend water (H₂O) verlaagt het smeltpunt van peridotiet met honderden graden.",
      "Zonder dit water zou het vaste mantelgesteente op deze diepte niet smelten."
    ],
    terms: ["subduction-zone", "mantle-wedge"],
    cameraPreset: "mantle"
  },
  {
    index: 5,
    shortLabel: "Smelting",
    epoch: "28 mln jaar · Fluxsmelting",
    tag: "FASE 6 • GEDEELTELIJKE SMELTING",
    title: "Gedeeltelijke Smelting",
    text: "Door het toegevoegde water begint het hete mantelgesteente in de mantelwig gedeeltelijk te smelten.",
    detail:
      "Dit proces heet fluxsmelting of partieel smelten: ongeveer 5% tot 15% van het gesteente verandert in vloeibaar magma. Direct boven de subducerende plaat ontstaat een actieve smeltzone.",
    points: [
      "Alleen de mineralen met het laagste smeltpunt worden vloeibaar (partieel smelten).",
      "De smeltzone ligt vrijwel recht boven de diepte van 100 km op de dalende plaat.",
      "Het nieuw gevormde magma heeft een lagere dichtheid dan vast gesteente."
    ],
    terms: ["mantle-wedge", "partial-melting-zone"],
    cameraPreset: "mantle"
  },
  {
    index: 6,
    shortLabel: "Magma",
    epoch: "33 mln jaar · Magmavorming",
    tag: "FASE 7 • MAGMAVORMING",
    title: "Magmakamers Vormen",
    text: "Opstijgend magma verzamelt zich in bolvormige magmakamers diep onder het continentale gebergte.",
    detail:
      "Lichte magmadruppels vloeien samen en stijgen omhoog tot ze in de continentale korst op weerstand stuiten. Daar vormen zich grote ondergrondse magmakamers waarin druk en gasgehalte toenemen.",
    points: [
      "Opstijgend magma neemt silicarijk korstgesteente op en wordt stroperiger.",
      "In magmakamers op 5–15 km diepte bouwt de gasdruk geleidelijk op.",
      "Vertakte magmagangen verbinden de smeltzone met de reservoirs erboven."
    ],
    terms: ["partial-melting-zone", "magma-chamber"],
    cameraPreset: "mantle"
  },
  {
    index: 7,
    shortLabel: "Stijging",
    epoch: "38 mln jaar · Magmamigratie",
    tag: "FASE 8 • MAGMAMIGRATIE",
    title: "Magmamigratie Omhoog",
    text: "Onder hoge druk perst het vloeibare magma zich via scheuren en kraterpijpen richting het aardoppervlak.",
    detail:
      "Omdat magma lichter is dan het omliggende gesteente en rijk is aan opgeloste gassen, breekt het door de bovenste aardlagen omhoog. Sommige gangen stollen ondergronds als intrusies, andere bereiken het oppervlak.",
    points: [
      "Magma baant zich een weg via verticale breuken en kraterpijpen.",
      "Zijtakken en intrusies dringen de omliggende sedimentlagen binnen.",
      "Vlak onder het oppervlak zorgt de druk voor opbolling van het gebergte."
    ],
    terms: ["magma-chamber", "continental-plate"],
    cameraPreset: "mantle"
  },
  {
    index: 8,
    shortLabel: "Vulkaan",
    epoch: "42 mln jaar · Vulkaanopbouw",
    tag: "FASE 9 • VULKAANONTWIKKELING",
    title: "Vulkaanontwikkeling",
    text: "Boven de magmakanalen groeien steile stratovulkanen opgebouwd uit lagen lava en vulkanische as.",
    detail:
      "Wanneer het taaie, gasrijke magma het aardoppervlak bereikt, bouwen opeenvolgende uitbarstingen kegelvormige vulkanen op. In de doorsnede zijn de afwisselende lagen lava en tefra duidelijk zichtbaar.",
    points: [
      "Afwisselende lagen gestolde lava en as vormen steile stratovulkanen.",
      "Parallel aan de diepzeetrog ontstaat een hele keten vulkanen: de vulkanische boog.",
      "Op de top vormt zich een krater direct boven de centrale kraterpijp."
    ],
    terms: ["volcano", "magma-chamber"],
    cameraPreset: "volcano"
  },
  {
    index: 9,
    shortLabel: "Actief",
    epoch: "45 mln jaar · Actief systeem",
    tag: "FASE 10 • ACTIEF SYSTEEM",
    title: "Actief Vulkanisch Systeem",
    text: "Het volledige subductiesysteem draait continu: van diepzeetrog en waterafgifte tot actieve vulkanische boog.",
    detail:
      "Net als langs de westkust van Zuid-Amerika (de Andes en de Peru-Chilitrog) blijft de oceanische plaat centimeters per jaar onder het continent duiken, waardoor aardbevingen, gebergtevorming en explosief vulkanisme aanhouden.",
    points: [
      "Alle schakels — trog, subductie, ontwatering, smelting en vulkanisme — werken samen.",
      "De vulkanische boog ligt op vaste afstand evenwijdig achter de diepzeetrog.",
      "Klik op een label of aardlaag in het 3D-blok voor gerichte begrippenuitleg."
    ],
    terms: ["volcano", "magma-chamber", "partial-melting-zone", "trench", "subduction-zone"],
    cameraPreset: "overview"
  }
];

export const FEATURES = [
  {
    id: "oceanic-plate",
    name: "Oceanische Plaat",
    level: "onderbouw",
    tag: "ZWARE BASALTISCHE LITHOSFEER",
    targetKey: "oceanicCrust",
    phaseIndex: 0,
    cameraPreset: "overview",
    what: "Dichte basaltische oceanische korst (~3,0 g/cm³) met onderliggende lithosfeermantel onder de oceaanbodem.",
    why: "Platentektoniek stuwt de oceanische plaat naar de continentale rand. Door de hoge dichtheid zinkt zij bij botsing.",
    next: "Bij de botsing buigt de voorrand bij de diepzeetrog naar beneden en duikt de mantel in.",
    metrics: [
      { label: "Dichtheid", value: "~3,0 g/cm³" },
      { label: "Samenstelling", value: "Basalt / Gabbro" },
      { label: "Korstdikte", value: "5–10 km" },
      { label: "Proces", value: "Mantelrecycling" }
    ]
  },
  {
    id: "trench",
    name: "Diepzeetrog",
    level: "onderbouw",
    tag: "CONVERGENTE PLAATGRENS",
    targetKey: "trench",
    phaseIndex: 1,
    cameraPreset: "trench",
    what: "Een smalle, extreem diepe V-vormige kloof op de oceaanbodem waar de oceanische plaat onder het continent buigt.",
    why: "Het omlaag buigen van de stijve oceanische plaat trekt de zeebodem diep omlaag en schraapt zeesediment samen tot een accretiewig.",
    next: "De gebogen plaat glijdt verder onder de continentale korst langs het hellende subductievlak.",
    metrics: [
      { label: "Diepte", value: "8–11 km" },
      { label: "Oorsprong", value: "Plaatbuiging" },
      { label: "Afzetting", value: "Accretiewig" },
      { label: "Seismiciteit", value: "Megathrustzone" }
    ]
  },
  {
    id: "subduction-zone",
    name: "Subductiezone",
    level: "bovenbouw",
    tag: "DALENDE LITHOSFEERPLAAT",
    targetKey: "subductionSlab",
    phaseIndex: 2,
    cameraPreset: "mantle",
    what: "Het hellende deel van de oceanische plaat dat door de bovenmantel naar de asthenosfeer zakt (met langs het schuifvlak de Wadati-Benioffzone).",
    why: "De zwaartekracht (slab pull) en de hoge dichtheid trekken de koude plaat onder een hoek van 30°–45° omlaag.",
    next: "Hoge druk en hitte persen opgesloten water omhoog uit de plaat de mantelwig in.",
    metrics: [
      { label: "Hellingshoek", value: "~30°–45°" },
      { label: "Ontwatering", value: "80–120 km" },
      { label: "Bevingen", value: "10–670 km" },
      { label: "Volgende stap", value: "Waterafgifte ↑" }
    ]
  },
  {
    id: "mantle-wedge",
    name: "Mantelwig",
    level: "bovenbouw",
    tag: "TEMPERATUURGRADIËNT",
    targetKey: "mantleWedge",
    phaseIndex: 4,
    cameraPreset: "mantle",
    what: "Het wigvormige gebied van heet mantelgesteente (peridotiet) direct boven de dalende oceanische plaat.",
    why: "Terwijl de plaat dieper zinkt, stroomt hitte uit de asthenosfeer de wig in en ontstaat een sterke temperatuurgradiënt.",
    next: "Water uit de dalende plaat dringt deze hete mantelwig binnen en verlaagt de smelttemperatuur.",
    metrics: [
      { label: "Gesteente", value: "Peridotiet" },
      { label: "Temperatuur", value: "1.000–1.350 °C" },
      { label: "Ligging", value: "Boven duikplaat" },
      { label: "Volgende stap", value: "Fluxsmelting" }
    ]
  },
  {
    id: "partial-melting-zone",
    name: "Gedeeltelijke Smeltzone",
    level: "bovenbouw",
    tag: "FLUXSMELTING",
    targetKey: "partialMeltingZone",
    phaseIndex: 5,
    cameraPreset: "mantle",
    what: "De warme smeltzone in de mantelwig waar vast mantelgesteente gedeeltelijk smelt tot vloeibaar magma.",
    why: "Water (H₂O) uit de subducerende plaat verlaagt het smeltpunt van heet peridotiet in de mantelwig.",
    next: "Lichte magmadruppels scheiden zich af en stijgen omhoog naar magmakamers in de aardkorst.",
    metrics: [
      { label: "Mechanisme", value: "Fluxsmelting" },
      { label: "Smeltfractie", value: "5%–15%" },
      { label: "Oorzaak", value: "H₂O uit plaat" },
      { label: "Volgende stap", value: "Magmastijging ↑" }
    ]
  },
  {
    id: "magma-chamber",
    name: "Magmakamer",
    level: "onderbouw",
    tag: "ONDERGRONDS RESERVOIR",
    targetKey: "magmaChamber",
    phaseIndex: 6,
    cameraPreset: "mantle",
    what: "Een ondergronds reservoir van gesmolten, gasrijk gesteente dat zich in de continentale korst verzamelt.",
    why: "Magma stijgt door zijn lagere dichtheid omhoog tot het onder de bergketen samenkomt en druk opbouwt.",
    next: "Onder hoge druk perst magma zich via verticale kanalen omhoog om aan het oppervlak een vulkaan te vormen.",
    metrics: [
      { label: "Diepte", value: "5–15 km" },
      { label: "Temperatuur", value: "850–1.150 °C" },
      { label: "Type magma", value: "Andesitisch" },
      { label: "Volgende stap", value: "Kanaalstijging" }
    ]
  },
  {
    id: "volcano",
    name: "Vulkanische Boog",
    level: "onderbouw",
    tag: "STRATOVULKANEN",
    targetKey: "volcano",
    phaseIndex: 8,
    cameraPreset: "volcano",
    what: "Een keten van steile stratovulkanen met krater, opgebouwd uit afwisselende lagen lava en as direct boven de magmakamers.",
    why: "Boven een subductiezone bereikt taai, silicarijk magma het aardoppervlak op een vaste afstand achter de diepzeetrog.",
    next: "Aanhoudende subductie blijft nieuw magma aanvoeren voor explosieve erupties en verdere bergopbouw.",
    metrics: [
      { label: "Type", value: "Stratovulkaan" },
      { label: "Voorbeeld", value: "Andesgebergte" },
      { label: "Opbouw", value: "Lava & tefra" },
      { label: "Verbinding", value: "Kraterpijp" }
    ]
  },
  {
    id: "continental-plate",
    name: "Continentale Plaat",
    level: "onderbouw",
    tag: "LICHTE GRANIETKORST",
    targetKey: "continentalCrust",
    phaseIndex: 0,
    cameraPreset: "overview",
    what: "Dikke, lichte granietische korst (~2,7 g/cm³) opgebouwd uit geplooide aardlagen, kustvlakten en een bergketen.",
    why: "Omdat continentale korst minder dicht is dan oceanische korst, duikt zij niet omlaag maar wordt zij omhoog geplooid.",
    next: "Opstijgend magma dringt van onderaf binnen en vormt een vulkanische boog langs het kustgebergte.",
    metrics: [
      { label: "Dichtheid", value: "~2,7 g/cm³" },
      { label: "Dikte", value: "35–70 km" },
      { label: "Samenstelling", value: "Granietisch" },
      { label: "Vervorming", value: "Gebergtevorming" }
    ]
  }
];

export const LABELS_DATA = [
  { id: "lbl-oceanic", text: "Oceanische Plaat", position: [-40, -1.6, 34.6], featureId: "oceanic-plate", minProgress: 0, emphasizePhases: [0, 1] },
  { id: "lbl-continental", text: "Continentale Plaat", position: [44, 6.2, 34.6], featureId: "continental-plate", minProgress: 0, emphasizePhases: [0, 1, 7] },
  { id: "lbl-trench", text: "Diepzeetrog", position: [-14, -4.4, 34.6], featureId: "trench", minProgress: 1.4, emphasizePhases: [1, 2] },
  { id: "lbl-subduction", text: "Subductiezone", position: [-1, -13.2, 34.6], featureId: "subduction-zone", minProgress: 2.3, emphasizePhases: [2, 3] },
  { id: "lbl-mantle", text: "Bovenmantel", position: [-42, -13.0, 34.6], featureId: null, minProgress: 0, emphasizePhases: [] },
  { id: "lbl-astheno", text: "Asthenosfeer", position: [-28, -24.5, 34.6], featureId: null, minProgress: 0, emphasizePhases: [] },
  { id: "lbl-wedge", text: "Mantelwig", position: [14, -12.2, 34.6], featureId: "mantle-wedge", minProgress: 3.3, emphasizePhases: [3, 4] },
  { id: "lbl-melting", text: "Gedeeltelijke Smeltzone", position: [21, -20.0, 34.6], featureId: "partial-melting-zone", minProgress: 5.2, emphasizePhases: [5] },
  { id: "lbl-chamber", text: "Magmakamer", position: [22, -6.5, 34.6], featureId: "magma-chamber", minProgress: 6.2, emphasizePhases: [6, 7] },
  { id: "lbl-volcano", text: "Vulkanische Boog", position: [32, 24.0, -14.0], featureId: "volcano", minProgress: 8.2, emphasizePhases: [8, 9] }
];
