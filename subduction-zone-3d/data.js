export const PHASES = [
  {
    index: 0,
    shortLabel: "1. Gescheiden",
    tag: "FASE 1 • VOOR CONVERGENTIE",
    title: "Gescheiden Platen",
    text: '"De oceanische en continentale platen bewegen naar elkaar toe."',
    detail:
      "Twee afzonderlijke lithosfeerplaten liggen naast elkaar boven de bovenmantel: zware basaltische oceanische korst links en lichtere granietische continentale korst rechts. Er is nog geen trog en geen subductie."
  },
  {
    index: 1,
    shortLabel: "2. Botsing",
    tag: "FASE 2 • EERSTE CONVERGENTIE",
    title: "Begin van Convergentie",
    text: '"De dichtere oceanische plaat begint naar beneden te buigen."',
    detail:
      "Wanneer de platen tegen elkaar botsen, drukt de compressie de continentale rand omhoog terwijl de zwaardere oceanische plaat omlaag buigt en het begin van een diepzeetrog vormt."
  },
  {
    index: 2,
    shortLabel: "3. Subductie",
    tag: "FASE 3 • SUBDUCTIE BEGINT",
    title: "Subductie Begint",
    text: '"De oceanische plaat begint onder de continentale plaat te duiken."',
    detail:
      "De voorrand van de oceanische plaat schuift langs een hellend breukvlak onder de continentale plaat door. De trog wordt dieper en neemt zeesediment mee omlaag."
  },
  {
    index: 3,
    shortLabel: "4. Dieper",
    tag: "FASE 4 • DIEPE SUBDUCTIE",
    title: "Diepe Subductie",
    text: '"De oceanische plaat zinkt dieper de mantel in."',
    detail:
      "De zwaartekracht trekt de koude oceanische plaat diep de hetere bovenmantel en asthenosfeer in. Boven de dalende plaat ontstaat een hete mantelwig waarin de temperatuur oploopt."
  },
  {
    index: 4,
    shortLabel: "5. Water",
    tag: "FASE 5 • WATERAFGIFTE",
    title: "Waterafgifte",
    text: '"Water dat uit de dalende plaat vrijkomt, verlaagt het smeltpunt van het mantelgesteente."',
    detail:
      "Op 80–120 km diepte persen enorme druk en hitte water (H₂O) uit waterhoudende mineralen in de plaat. Dit water stijgt op in de hete mantelwig erboven."
  },
  {
    index: 5,
    shortLabel: "6. Smelting",
    tag: "FASE 6 • GEDEELTELIJKE SMELTING",
    title: "Gedeeltelijke Smelting",
    text: '"Een deel van de mantel begint te smelten."',
    detail:
      "Het toegevoegde water veroorzaakt fluxsmelting in de mantelwig direct boven de subducerende plaat, waardoor vast mantelgesteente verandert in een gloeiende smeltzone."
  },
  {
    index: 6,
    shortLabel: "7. Magma",
    tag: "FASE 7 • MAGMAVORMING",
    title: "Magmavorming",
    text: '"Boven de subducerende plaat wordt magma gevormd."',
    detail:
      "Smeltdruppels vloeien samen tot stijgende magmabellen en verzamelen zich in een magmakamer onder de continentale bergketen."
  },
  {
    index: 7,
    shortLabel: "8. Stijging",
    tag: "FASE 8 • MAGMAMIGRATIE",
    title: "Magmamigratie",
    text: '"Het magma stijgt omhoog richting het aardoppervlak."',
    detail:
      "Omdat vloeibaar magma minder dicht is dan het omliggende vaste gesteente, perst het zich via scheuren en kanalen omhoog vanuit de magmakamer naar het aardoppervlak."
  },
  {
    index: 8,
    shortLabel: "9. Vulkaan",
    tag: "FASE 9 • VULKAANONTWIKKELING",
    title: "Vulkaanontwikkeling",
    text: '"Boven de subductiezone ontstaat een vulkanische boog."',
    detail:
      "Opstijgend magma en drukverhoging vervormen het bovenliggende landschap, waardoor geleidelijk een vulkaankegel met een krater boven de magmabron groeit."
  },
  {
    index: 9,
    shortLabel: "10. Actief",
    tag: "FASE 10 • ACTIEF SYSTEEM",
    title: "Actief Vulkanisch Systeem",
    text: '"Boven de subductiezone ontstaat een vulkanische boog."',
    detail:
      "Het volledige subductiesysteem draait continu: plaatconvergentie, trogsubductie, waterafgifte, mantelsmelting, aanvoer naar de magmakamer en vulkanische activiteit."
  }
];

export const FEATURES = [
  {
    id: "oceanic-plate",
    name: "Oceanische Plaat",
    tag: "ZWARE BASALTISCHE LITHOSFEER",
    targetKey: "oceanicCrust",
    what: "Dichte basaltische oceanische korst (~3,0 g/cm³) met onderliggende lithosfeermantel onder de oceaanbodem.",
    why: "Platentektoniek stuwt de oceanische plaat naar de continentale rand. Door de hoge dichtheid zinkt zij bij botsing.",
    next: "Bij de botsing buigt de voorrand bij de diepzeetrog naar beneden en duikt de mantel in.",
    metrics: [
      { label: "Dichtheid", value: "~3,0 g/cm³" },
      { label: "Samenstelling", value: "Basalt / Gabbro" },
      { label: "Beweging", value: "Naar Continent" },
      { label: "Lot", value: "Mantelrecycling" }
    ]
  },
  {
    id: "trench",
    name: "Diepzeetrog",
    tag: "CONVERGENTE PLAATGRENS",
    targetKey: "trench",
    what: "Een diepe V-vormige kloof op de oceaanbodem waar de oceanische plaat onder het continent buigt.",
    why: "Het omlaag buigen van de stijve oceanische plaat trekt de zeebodem diep omlaag en schraapt zeesediment samen.",
    next: "De gebogen plaat glijdt verder onder de continentale korst langs het subductievlak.",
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
    tag: "DALENDE LITHOSFEERPLAAT",
    targetKey: "subductionSlab",
    what: "Het hellende deel van de oceanische plaat dat door de bovenmantel naar de asthenosfeer zakt.",
    why: "De zwaartekracht (slab pull) en de hoge dichtheid trekken de koude plaat onder een hoek van 30°–45° omlaag.",
    next: "Hoge druk en hitte persen opgesloten water omhoog uit de plaat de mantelwig in.",
    metrics: [
      { label: "Hellingshoek", value: "~30°–45°" },
      { label: "Waterafgifte", value: "80–120 km" },
      { label: "Temperatuur", value: "Koude Plaatkern" },
      { label: "Volgende Stap", value: "Waterafgifte ↑" }
    ]
  },
  {
    id: "mantle-wedge",
    name: "Mantelwig",
    tag: "TEMPERATUURGRADIËNT",
    targetKey: "mantleWedge",
    what: "Het wigvormige gebied van heet mantelgesteente (peridotiet) direct boven de dalende oceanische plaat.",
    why: "Terwijl de plaat dieper zinkt, stroomt hitte uit de asthenosfeer de wig in en ontstaat een sterke temperatuurgradiënt.",
    next: "Water uit de dalende plaat dringt deze hete mantelwig binnen en verlaagt de smelttemperatuur.",
    metrics: [
      { label: "Gesteente", value: "Peridotiet" },
      { label: "Temperatuur", value: "1.000–1.350 °C" },
      { label: "Ligging", value: "Wig Boven Plaat" },
      { label: "Volgende Stap", value: "Fluxsmelting" }
    ]
  },
  {
    id: "partial-melting-zone",
    name: "Gedeeltelijke Smeltzone",
    tag: "FLUXSMELTING",
    targetKey: "partialMeltingZone",
    what: "De gloeiende oranje zone in de mantelwig waar vast mantelgesteente gedeeltelijk smelt tot vloeibaar magma.",
    why: "Water uit de subducerende plaat verlaagt de smelttemperatuur van hete mantelgesteenten.",
    next: "Lichte magmadruppels scheiden zich af en stijgen omhoog naar reservoirs in de aardkorst.",
    metrics: [
      { label: "Mechanisme", value: "Fluxsmelting" },
      { label: "Smeltfractie", value: "5%–15%" },
      { label: "Oorzaak", value: "H₂O uit Plaat" },
      { label: "Volgende Stap", value: "Magmastijging ↑" }
    ]
  },
  {
    id: "magma-chamber",
    name: "Magmakamer",
    tag: "ONDERGRONDS RESERVOIR",
    targetKey: "magmaChamber",
    what: "Een ondergronds reservoir van gesmolten gesteente dat zich in de continentale korst verzamelt.",
    why: "Magma stijgt door zijn lagere dichtheid omhoog tot het onder de bergketen samenkomt en druk opbouwt.",
    next: "Onder hoge druk stijgt magma verder door verticale kanalen om aan het oppervlak een vulkaan te vormen.",
    metrics: [
      { label: "Diepte", value: "5–15 km" },
      { label: "Temperatuur", value: "850–1.150 °C" },
      { label: "Drijfveer", value: "Lage Dichtheid" },
      { label: "Volgende Stap", value: "Kanaalstijging" }
    ]
  },
  {
    id: "volcano",
    name: "Vulkaan",
    tag: "VULKANISCHE BOOG",
    targetKey: "volcano",
    what: "Een stratovulkaan met krater die direct ontstaat door vervorming van het continentale landschap boven het magmakanaal.",
    why: "Boven een subductiezone ontstaat een vulkanische boog waar opstijgend magma het aardoppervlak bereikt.",
    next: "Aanhoudende subductie blijft nieuw magma aanvoeren voor lava-uitstoot en verdere bergopbouw.",
    metrics: [
      { label: "Type", value: "Stratovulkaan" },
      { label: "Locatie", value: "Boven Smeltzone" },
      { label: "Vorming", value: "Terreinopheffing" },
      { label: "Verbinding", value: "Magmakanaal" }
    ]
  },
  {
    id: "continental-plate",
    name: "Continentale Plaat",
    tag: "LICHTE GRANIETKORST",
    targetKey: "continentalCrust",
    what: "Dikke, lichte granietische korst (~2,7 g/cm³) die de kustvlakte en het gebergte vormt.",
    why: "Omdat continentale korst minder dicht is dan oceanische korst, duikt zij niet omlaag maar wordt zij omhoog geplooid.",
    next: "Opstijgend magma dringt van onderaf binnen en vormt een vulkanische boog langs het gebergte.",
    metrics: [
      { label: "Dichtheid", value: "~2,7 g/cm³" },
      { label: "Dikte", value: "35–70 km" },
      { label: "Samenstelling", value: "Granietisch" },
      { label: "Vervorming", value: "Gebergtevorming" }
    ]
  }
];

export const LABELS_DATA = [
  { id: "lbl-oceanic", text: "Oceanische Plaat", position: [-40, -1.6, 34.6], featureId: "oceanic-plate", minProgress: 0 },
  { id: "lbl-continental", text: "Continentale Plaat", position: [44, 6.2, 34.6], featureId: "continental-plate", minProgress: 0 },
  { id: "lbl-trench", text: "Diepzeetrog", position: [-14, -4.4, 34.6], featureId: "trench", minProgress: 1.4 },
  { id: "lbl-subduction", text: "Subductiezone", position: [-1, -13.2, 34.6], featureId: "subduction-zone", minProgress: 2.3 },
  { id: "lbl-mantle", text: "Bovenmantel", position: [-42, -13.0, 34.6], featureId: null, minProgress: 0 },
  { id: "lbl-astheno", text: "Asthenosfeer", position: [-28, -24.5, 34.6], featureId: null, minProgress: 0 },
  { id: "lbl-wedge", text: "Mantelwig", position: [14, -12.2, 34.6], featureId: "mantle-wedge", minProgress: 3.3 },
  { id: "lbl-melting", text: "Gedeeltelijke Smeltzone", position: [21, -20.0, 34.6], featureId: "partial-melting-zone", minProgress: 5.2 },
  { id: "lbl-chamber", text: "Magmakamer", position: [22, -6.5, 34.6], featureId: "magma-chamber", minProgress: 6.2 },
  { id: "lbl-volcano", text: "Vulkanische Boog", position: [32, 24.0, -14.0], featureId: "volcano", minProgress: 8.2 }
];
