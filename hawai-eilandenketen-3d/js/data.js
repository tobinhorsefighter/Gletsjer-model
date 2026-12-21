/* ==========================================================================
   js/data.js — Lesdata, 6 fasen van de Hawaï-eilandenketen (Kauaʻi -> Oʻahu ->
   Maui -> Big Island [Mauna Loa & Kīlauea] -> Kamaʻehuakanaloa / Lōʻihi),
   13 hotspots & begrippen (onderbouw/bovenbouw), camerapresets, leerdoelen
   en vergelijkingstabel voor VO Aardrijkskunde.
   ========================================================================== */

(function (global) {
  'use strict';

  const PHASES = [
    {
      index: 0,
      shortLabel: 'Hotspot',
      epoch: '~400.000 jaar geleden · Plaat schuift NW',
      title: 'Vaste hotspot & bewegende Pacifische Plaat',
      summary:
        'Terwijl de Pacifische Plaat met ~8,5 cm per jaar naar het noordwesten schuift, brandt een vaste mantelpluim (hotspot) steeds een nieuwe schildvulkaan door de oceanische korst.',
      detail:
        'Kauaʻi (5,1 mln jaar), Oʻahu (3,0 mln jaar) en Maui (1,3 mln jaar) zijn al voorbij de hotspot geschoven en afgesneden van hun magmatoevoer. Precies boven de stilstaande mantelpluim groeit nu een gloednieuwe onderzeese schildvulkaan — het begin van Big Island (Hawaï) — dwars door het oceaanoppervlak omhoog.',
      points: [
        'De mantelpluim blijft op één vaste plek; de Pacifische Plaat beweegt er naar NW overheen.',
        'Oudere eilanden (Kauaʻi, Oʻahu, Maui) verliezen hun magmavoeding, doven uit en eroderen.',
        'Recht boven de hotspot bouwt dun basaltmagma een nieuwe onderzeese vulkaan op.'
      ],
      terms: ['mantelpluim', 'plaatbeweging', 'oude-eilanden', 'oceanische-korst'],
      cameraPreset: 'doorsnede'
    },
    {
      index: 1,
      shortLabel: 'Big Island',
      epoch: '~100.000 jaar geleden · Mauna Loa groeit',
      title: 'Opbouw van Big Island (Mauna Loa & Kīlauea)',
      summary:
        'Honderden rustige, effusieve uitbarstingen stapelen dunne lagen dun-vloeibare basaltlava op elkaar tot het kolossale, brede schild van Big Island.',
      detail:
        'Doordat het hete basaltmagma (~1.180 °C) weinig silica (~50% SiO₂) bevat, heeft het een lage viscositeit: het vloeit tientallen kilometers ver uit voordat het stolt. Zo ontstaat het herkenbare brede schild van Mauna Loa (helling 4°–8°), dat gemeten vanaf de oceaanbodem ruim 9 km hoog is — hoger dan de Mount Everest.',
      points: [
        'Tientallen dunne, flauw hellende basaltlagen bouwen het grootste eiland van Hawaï op.',
        'Boven op de brede top ligt de topcaldera (Mokuʻāweoweo / Halemaʻumaʻu) met open lavameer.',
        'In de doorsnede zie je het contrast met de uitgedoofde, afgekoelde kraterpijpen onder Maui, Oʻahu en Kauaʻi.'
      ],
      terms: ['big-island', 'basaltlagen', 'viscositeit', 'topcaldera'],
      cameraPreset: 'overzicht'
    },
    {
      index: 2,
      shortLabel: 'Inflatie',
      epoch: 'Weken voor eruptie · Druk in kamer',
      title: 'Magmatoevoer, inflatie & East Rift Zone',
      summary:
        'Vers basaltmagma uit de mantelpluim vult de ondiepe magmakamer onder Big Island; de top bolt licht op en perst een magmagang de East Rift Zone in.',
      detail:
        'In de aanloop naar een uitbarsting op Kīlauea of Mauna Loa zwelt de magmakamer op 2–5 km diepte op (inflatie). Het lavameer in de topcaldera stijgt en ondergrondse spanningen breken een gloeiende magmagang (dike) zijwaarts open langs de zwakke East Rift Zone op de zuidoostflank.',
      points: [
        'De ondiepe magmakamer zwelt op en drukt het open lavameer in de topcaldera omhoog.',
        'Langs de East Rift Zone kruipt een zijwaartse magmagang (dike) door het basaltschild.',
        'Zwermen kleine aardbevingen verraden precies waar het magma richting het oppervlak beweegt.'
      ],
      terms: ['magmakamer', 'riftzone', 'topcaldera', 'viscositeit'],
      cameraPreset: 'bigisland'
    },
    {
      index: 3,
      shortLabel: 'Eruptie',
      epoch: 'Heden · Effusieve uitbarsting',
      title: 'Lavafonteinen & spleeteruptie (Kīlauea)',
      summary:
        'Het hete, dun-vloeibare basaltmagma spuit in metershoge lavafonteinen omhoog uit de topcaldera én langs een gloeiende scheur in de East Rift Zone.',
      detail:
        'Anders dan een explosieve stratovulkaan barst een Hawaïaanse schildvulkaan effusief uit. Omdat gassen gemakkelijk uit het dunne basalt ontsnappen, ontstaat er geen vernietigende aswolk, maar een spectaculair ‘vuurgordijn’ (spleeteruptie) dat snelle, gloeiende lavarivieren over de flauwe hellingen voedt.',
      points: [
        'Effusieve eruptie: weinig as en geen pyroclastische stromen, maar overvloedige lavarivieren.',
        'Langs de East Rift Zone spuiten metershoge oranje-gouden lavafonteinen (spleeteruptie).',
        'Waterdamp, CO₂ en SO₂ ontsnappen vrij in een lichte, warme vulkanische gaspluim.'
      ],
      terms: ['effusief', 'spleeteruptie', 'riftzone', 'big-island'],
      cameraPreset: 'overzicht'
    },
    {
      index: 4,
      shortLabel: 'Lavadelta',
      epoch: 'Week 2–8 · Kustaanwas & Lōʻihi',
      title: 'Lavatunnel, kustaanwas & onderzeese Lōʻihi',
      summary:
        'Via een geïsoleerde lavatunnel bereikt de lava de Pacifische Oceaan en groeit Big Island verder aan; ten zuidoosten groeit onder water al het volgende eiland.',
      detail:
        'Onder een donkere, gestolde basaltkorst stroomt lava via een lavatunnel zonder af te koelen tot in zee. Daar kookt het zeewater op in dichte witte stoomwolken (laze) en stolt het basalt tot een nieuwe zwarte lavadelta. Nog verder naar het zuidoosten voedt de rand van de mantelpluim intussen de onderzeese vulkaan Kamaʻehuakanaloa (Lōʻihi).',
      points: [
        'Een lavatunnel isoleert de ~1.100 °C hete basaltstroom over tientallen kilometers tot de kust.',
        'Lava in zeewater veroorzaakt witte laze-stoomwolken en nieuwe zwarte kustaanwas (lavadelta).',
        'Ten ZO van Big Island groeit de onderzeese schildvulkaan Kamaʻehuakanaloa (Lōʻihi) al naar het zeeoppervlak.'
      ],
      terms: ['lavatunnel', 'lavadelta', 'loihi', 'effusief'],
      cameraPreset: 'lavadelta'
    },
    {
      index: 5,
      shortLabel: 'Keten',
      epoch: 'Toekomst · Plaat schuift verder NW',
      title: 'Van oud naar jong: de volledige Hawaï-keten',
      summary:
        'De lava op Big Island stolt tot zwart pāhoehoe- en ʻaʻā-basalt, terwijl de Pacifische Plaat onverminderd doorschuift richting het noordwesten.',
      detail:
        'Over honderdduizenden jaren zal ook Big Island voorbij de hotspot schuiven, uitdoven en door regen, rivieren en oceaanbranding langzaam afslijten — net zoals Kauaʻi (5,1 mln jaar), Oʻahu (3,0 mln jaar) en Maui (1,3 mln jaar). Dan neemt de onderzeese vulkaan Kamaʻehuakanaloa (Lōʻihi) zijn plek boven de mantelpluim over als nieuwste Hawaï-eiland.',
      points: [
        'De leeftijd neemt strak toe richting het noordwesten: Big Island (0,4) → Maui (1,3) → Oʻahu (3,0) → Kauaʻi (5,1 mln jr).',
        'Oudere eilanden worden kleiner en lager door erosie en het afkoelen en wegzakken van de oceanische korst.',
        'Over ~10.000 tot 100.000 jaar breekt Kamaʻehuakanaloa (Lōʻihi) als nieuw eiland door het zeeoppervlak.'
      ],
      terms: ['oude-eilanden', 'plaatbeweging', 'loihi', 'big-island'],
      cameraPreset: 'overzicht'
    }
  ];

  const HOTSPOTS = [
    {
      id: 'mantelpluim',
      title: 'Mantelpluim (hotspot)',
      tag: 'VASTE WARMTEBRON',
      level: 'onderbouw',
      phaseIndex: 0,
      minPhase: 0,
      maxPhase: 5,
      isMagma: true,
      cameraPreset: 'doorsnede',
      summary:
        'Een stilstaande kolom van extreem heet mantelgesteente diep uit de aarde die door de bewegende Pacifische Plaat heen smelt.',
      details:
        'Omdat de hotspot op één plek blijft terwijl de oceanische plaat er langzaam overheen schuift, ontstaat niet één losse vulkaan maar de hele 2.400 km lange Hawaï-eilandenketen.',
      metrics: [
        { label: 'Temperatuur', value: '1.250 – 1.400 °C' },
        { label: 'Positie', value: 'Stilstaand in mantel' },
        { label: 'Magmatype', value: 'Basaltisch (dun)' },
        { label: 'Locatie nu', value: 'Onder Big Island' }
      ]
    },
    {
      id: 'plaatbeweging',
      title: 'Pacifische Plaat (← NW)',
      tag: 'PLAATBEWEGING',
      level: 'onderbouw',
      phaseIndex: 0,
      minPhase: 0,
      maxPhase: 5,
      isMagma: false,
      cameraPreset: 'doorsnede',
      summary:
        'De oceanische aardplaat waarop alle Hawaï-eilanden liggen; hij schuift met circa 8,5 cm per jaar naar het noordwesten over de hotspot heen.',
      details:
        'Zodra een vulkaan door deze beweging van de mantelpluim wordt weggetrokken, raakt hij afgesneden van nieuw magma, dooft uit en maakt plaats voor een nieuwe vulkaan ten zuidoosten ervan.',
      metrics: [
        { label: 'Richting', value: 'Noordwest (NW)' },
        { label: 'Snelheid', value: '~8,5 cm / jaar' },
        { label: 'Korsttype', value: 'Oceanisch basalt' },
        { label: 'Gevolg', value: 'Eilandenketen' }
      ]
    },
    {
      id: 'oude-eilanden',
      title: 'Kauaʻi, Oʻahu & Maui (oud)',
      tag: 'UITGEDOOFDE KETEN · NW',
      level: 'onderbouw',
      phaseIndex: 0,
      minPhase: 0,
      maxPhase: 5,
      isMagma: false,
      cameraPreset: 'oud',
      summary:
        'De oudere, uitgedoofde en slapende schildvulkanen ten noordwesten van Big Island: Kauaʻi (5,1 mln jr), Oʻahu (3,0 mln jr) en Maui (1,3 mln jr).',
      details:
        'Hoe verder naar het noordwesten, hoe ouder het eiland. Omdat ze van de hotspot zijn weggeschoven, is hun kraterpijp gestold en worden de eilanden door tropische regen, kliferosie en korstafkoeling steeds lager en kleiner.',
      metrics: [
        { label: 'Kauaʻi', value: '~5,1 mln jaar' },
        { label: 'Oʻahu', value: '~3,0 mln jaar' },
        { label: 'Maui', value: '~1,3 mln jaar' },
        { label: 'Status', value: 'Uitgedoofd / erosie' }
      ]
    },
    {
      id: 'oceanische-korst',
      title: 'Oceanische korst',
      tag: 'ZEEBODEM-PLAAT',
      level: 'onderbouw',
      phaseIndex: 0,
      minPhase: 0,
      maxPhase: 2.3,
      isMagma: false,
      cameraPreset: 'doorsnede',
      summary:
        'De dunne (6–8 km), zware basaltkorst van de Pacifische Plaat met daarop een dun laagje diepzeesediment.',
      details:
        'Doordat oceanische korst dun is en zelf uit basalt bestaat, blijft het opstijgende hotspot-magma arm aan silica (~50% SiO₂) en dus zeer dun-vloeibaar.',
      metrics: [
        { label: 'Dikte', value: '6 – 8 km' },
        { label: 'Gesteente', value: 'Basalt & gabbro' },
        { label: 'Dichtheid', value: '≈ 3,0 g/cm³' },
        { label: 'Effect gewicht', value: 'Korst zakt iets in' }
      ]
    },
    {
      id: 'big-island',
      title: 'Big Island (Mauna Loa)',
      tag: 'JONGSTE & GROOTSTE EILAND',
      level: 'onderbouw',
      phaseIndex: 1,
      minPhase: 0.7,
      maxPhase: 5,
      isMagma: false,
      cameraPreset: 'bigisland',
      summary:
        'Het jongste (< 0,4 mln jaar) en grootste eiland van Hawaï, opgebouwd uit gigantische schildvulkanen zoals Mauna Loa en Kīlauea recht boven de hotspot.',
      details:
        'Mauna Loa rijst 4.170 m boven zeeniveau uit en begint al ruim 5.000 m diep op de oceaanbodem — een totale hoogte van meer dan 9 km met een flauwe helling van slechts 4°–8°.',
      metrics: [
        { label: 'Ouderdom', value: '< 0,4 mln jaar' },
        { label: 'Hoogte boven zee', value: '4.170 m' },
        { label: 'Vanaf zeebodem', value: '> 9.100 m' },
        { label: 'Hellingshoek', value: '4° – 8° (flauw)' }
      ]
    },
    {
      id: 'basaltlagen',
      title: 'Dunne basaltlagen',
      tag: 'INWENDIGE OPBOUW',
      level: 'onderbouw',
      phaseIndex: 1,
      minPhase: 0.7,
      maxPhase: 2.4,
      isMagma: false,
      cameraPreset: 'bigisland',
      summary:
        'Tientallen dunne, flauw aflopende lagen zwart basalt die door honderden effusieve uitbarstingen over elkaar heen zijn gestroomd.',
      details:
        'Anders dan een stratovulkaan bevat een Hawaïaanse schildvulkaan vrijwel geen dikke aslagen (< 5%): het hele berglichaam bestaat bijna puur uit dunne basalt-lavastromen.',
      metrics: [
        { label: 'Laagdikte', value: '0,5 – 5 meter' },
        { label: 'Gesteente', value: 'Basalt' },
        { label: 'Aandeel as', value: 'Zeer laag (< 5%)' },
        { label: 'Helling', value: 'Flauw aflopend' }
      ]
    },
    {
      id: 'viscositeit',
      title: 'Lage viscositeit (dun)',
      tag: 'MAGMA-EIGENSCHAP',
      level: 'bovenbouw',
      phaseIndex: 1,
      minPhase: 0.8,
      maxPhase: 2.8,
      isMagma: true,
      cameraPreset: 'bigisland',
      summary:
        'Heet basaltmagma (~1.180 °C) met weinig silica (~50% SiO₂) is dun-vloeibaar, waardoor gasbellen makkelijk ontsnappen en lava ver uitvloeit.',
      details:
        'De lage viscositeit verklaart zowel de rustige, effusieve uitbarstingen van Kīlauea en Mauna Loa als de extreem brede, platte vorm van het hele schild.',
      metrics: [
        { label: 'SiO₂-gehalte', value: '~50% (laag)' },
        { label: 'Temperatuur', value: '~1.180 °C' },
        { label: 'Vloeisnelheid', value: 'Tot 30–60 km/u' },
        { label: 'Gevolg', value: 'Effusief & breed' }
      ]
    },
    {
      id: 'magmakamer',
      title: 'Ondiepe magmakamer',
      tag: 'RESERVOIR ONDER BIG ISLAND',
      level: 'onderbouw',
      phaseIndex: 2,
      minPhase: 0.8,
      maxPhase: 4.5,
      isMagma: true,
      cameraPreset: 'bigisland',
      summary:
        'Het brede, ondiepe magmareservoir op 2–5 km onder de top van Big Island waar opstijgend hotspotmagma zich verzamelt vóór een uitbarsting.',
      details:
        'Extra toevoer vanuit de mantelpluim laat de kamer zwellen (inflatie) en perst magma zowel recht omhoog naar de topcaldera als zijwaarts de East Rift Zone in.',
      metrics: [
        { label: 'Diepte', value: '2 – 5 km onder top' },
        { label: 'Temperatuur', value: '1.150 – 1.200 °C' },
        { label: 'Voeding', value: 'Direct uit hotspot' },
        { label: 'Signaal', value: 'Inflatie (opbolling)' }
      ]
    },
    {
      id: 'topcaldera',
      title: 'Topcaldera & lavameer',
      tag: 'MOKUʻĀWEOWEO / HALEMAʻUMAʻU',
      level: 'onderbouw',
      phaseIndex: 2,
      minPhase: 1.0,
      maxPhase: 4.6,
      isMagma: true,
      cameraPreset: 'bigisland',
      summary:
        'De brede, platte inzinking op de top van de Hawaïaanse schildvulkaan met daarin een actief, borrelend basalt-lavameer.',
      details:
        'Zowel Mauna Loa (Mokuʻāweoweo) als Kīlauea (Halemaʻumaʻu) bezitten een ruime topcaldera waarvan de bodem stijgt bij magmatoevoer en iets inzakt wanneer magma via de flank wegstroomt.',
      metrics: [
        { label: 'Diameter', value: '3 – 5 km' },
        { label: 'Inhoud', value: 'Open lavameer' },
        { label: 'Beweging', value: 'Stijgen & zakken' },
        { label: 'Voorbeeld', value: 'Halemaʻumaʻu' }
      ]
    },
    {
      id: 'riftzone',
      title: 'East Rift Zone (magmagang)',
      tag: 'ZWAKKE FLANKZONE',
      level: 'bovenbouw',
      phaseIndex: 2,
      minPhase: 1.8,
      maxPhase: 4.7,
      isMagma: true,
      cameraPreset: 'spleet',
      summary:
        'De beroemde breukzone op de zuidoostflank van Kīlauea waarlangs magma zijwaarts via een gang (dike) uit de magmakamer weglekt.',
      details:
        'Veel grote Hawaïaanse uitbarstingen (zoals Kīlauea 2018 bij Leilani Estates) vinden niet op de top plaats, maar kilometers verderop langs deze zwakke riftzone.',
      metrics: [
        { label: 'Lengte zone', value: '~50 km' },
        { label: 'Kanaaltype', value: 'Zijwaartse dike' },
        { label: 'Voorbeeld', value: 'Kīlauea East Rift' },
        { label: 'Signaal', value: 'Aardbevingszwerm' }
      ]
    },
    {
      id: 'spleeteruptie',
      title: 'Spleeteruptie & fonteinen',
      tag: 'CURTAIN OF FIRE',
      level: 'onderbouw',
      phaseIndex: 3,
      minPhase: 2.5,
      maxPhase: 4.4,
      isMagma: true,
      cameraPreset: 'spleet',
      summary:
        'Een langgerekte scheur langs de East Rift Zone waaruit op een hele rij hete oranje-gouden lavafonteinen omhoog spuiten.',
      details:
        'Ontsnappende gasbellen slingeren het dunne basalt tientallen meters de lucht in. De neerkomende lava verzamelt zich direct tot snelle lavarivieren richting de kust.',
      metrics: [
        { label: 'Fonteinhoogte', value: '30 – 300 m' },
        { label: 'Spleetlengte', value: '0,5 – 6 km' },
        { label: 'Eruptietype', value: 'Hawaïaans (effusief)' },
        { label: 'Product', value: 'Lavarivieren' }
      ]
    },
    {
      id: 'effusief',
      title: 'Effusieve uitbarsting',
      tag: 'RUSTIG UITVLOEIEND',
      level: 'bovenbouw',
      phaseIndex: 3,
      minPhase: 2.6,
      maxPhase: 4.3,
      isMagma: true,
      cameraPreset: 'bigisland',
      summary:
        'Een niet-explosieve vulkaanuitbarsting waarbij dun-vloeibare basaltlava overvloedig uitstroomt met weinig as en zonder dodelijke pyroclastische wolken.',
      details:
        'Effusieve uitbarstingen op Hawaï kunnen weken tot tientallen jaren aanhouden (Puʻu ʻŌʻō duurde 35 jaar!) en bouwen laag voor laag het hele eiland op.',
      metrics: [
        { label: 'Explosiviteit', value: 'Zeer laag (VEI 0–1)' },
        { label: 'Hoofdproduct', value: 'Basalt-lavastromen' },
        { label: 'Askolom', value: 'Vrijwel afwezig' },
        { label: 'Duur', value: 'Weken tot jaren' }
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
        'Een natuurlijke ondergrondse buis onder een gestolde basaltkorst waardoor gloeiende lava geïsoleerd kilometers ver richting de oceaan stroomt.',
      details:
        'Op Hawaï onderscheidt men gladde, touwachtig geplooide pāhoehoe-lava (zeer dun en heet) en ruwe, scherpgebroken ʻaʻā-bloklava (iets koeler en taaier).',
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
      tag: 'BIG ISLAND GROEIT AAN',
      level: 'onderbouw',
      phaseIndex: 4,
      minPhase: 3.4,
      maxPhase: 5,
      isMagma: false,
      cameraPreset: 'lavadelta',
      summary:
        'Nieuw, gitzwart basaltland dat ontstaat waar gloeiende lavastromen van Kīlauea de Pacifische Oceaan instromen en direct stollen.',
      details:
        'Waar 1.100 °C hete lava koel zeewater raakt, stijgen dikke witte stoomwolken (laze) op. Zo groeide Big Island in de afgelopen decennia met honderden hectaren nieuw land.',
      metrics: [
        { label: 'Stoomwolk', value: 'Laze (lava + haze)' },
        { label: 'Nieuw gesteente', value: 'Zwart basalt' },
        { label: 'Effect', value: 'Eiland groeit in zee' },
        { label: 'Gevaar', value: 'Instabiele kustrand' }
      ]
    },
    {
      id: 'loihi',
      title: 'Kamaʻehuakanaloa (Lōʻihi)',
      tag: 'TOEKOMSTIG EILAND · ZO',
      level: 'bovenbouw',
      phaseIndex: 4,
      minPhase: 0,
      maxPhase: 5,
      isMagma: true,
      cameraPreset: 'lavadelta',
      summary:
        'De jongste, nog volledig onderzeese schildvulkaan (~975 m onder water) ten zuidoosten van Big Island — het volgende Hawaï-eiland in aanbouw.',
      details:
        'Terwijl Big Island heel langzaam naar het noordwesten van de hotspot af schuift, bereikt het opstijgende mantelmagma ten zuidoosten al de zeebodem en bouwt een nieuwe onderzeese berg (seamount) op.',
      metrics: [
        { label: 'Topdiepte', value: '~975 m onder zee' },
        { label: 'Hoogte vanaf bodem', value: '> 3.000 m' },
        { label: 'Boven water over', value: '~10.000–100.000 jr' },
        { label: 'Status', value: 'Actief onderzees' }
      ]
    }
  ];

  /* Camerastandpunten: afgestemd op het brede lengtediorama (x: -94..+94, z: -56..+56),
     zodat de hele Hawaï-eilandenketen vrij staat rechts naast het linker uitlegpaneel. */
  const CAMERA_PRESETS = {
    overzicht: {
      azimuth: 0.24,
      elevation: 0.36,
      distance: 218,
      target: { x: -16, y: -2, z: -2 }
    },
    doorsnede: {
      azimuth: 0.08,
      elevation: 0.14,
      distance: 196,
      target: { x: -12, y: -7, z: 0 }
    },
    bigisland: {
      azimuth: 0.34,
      elevation: 0.36,
      distance: 118,
      target: { x: 16, y: 3, z: -4 }
    },
    spleet: {
      azimuth: 0.28,
      elevation: 0.34,
      distance: 102,
      target: { x: 35, y: 5, z: -6 }
    },
    lavadelta: {
      azimuth: 0.22,
      elevation: 0.30,
      distance: 118,
      target: { x: 52, y: -1, z: -6 }
    },
    oud: {
      azimuth: -0.22,
      elevation: 0.34,
      distance: 132,
      target: { x: -48, y: -2, z: -4 }
    }
  };

  const LEARNING_GOALS = [
    'Uitleggen hoe een stilstaande hotspot (mantelpluim) en een bewegende oceanische plaat samen een eilandenketen zoals Hawaï vormen.',
    'Het leeftijds- en hoogteverschil tussen de eilanden verklaren: van oud en geërodeerd in het NW (Kauaʻi, Oʻahu, Maui) naar jong en actief in het ZO (Big Island & Lōʻihi).',
    'Verklaren waarom Hawaïaanse schildvulkanen (Mauna Loa, Kīlauea) zo breed en flauw hellend zijn en effusief uitbarsten.',
    'De onderdelen van een uitbarsting aanwijzen: magmakamer, topcaldera, East Rift Zone, spleeteruptie, lavatunnel en lavadelta.'
  ];

  const SUMMARY = {
    chain: [
      { label: '1. Vaste mantelpluim (hotspot)', sub: 'Heet basaltmagma stijgt op onder de Pacifische Plaat' },
      { label: '2. Plaat beweegt naar NW (~8,5 cm/jr)', sub: 'Oudere vulkanen schuiven weg van de warmtebron' },
      { label: '3. Uitgedoofde keten in NW', sub: 'Kauaʻi (5,1), Oʻahu (3,0) en Maui (1,3 mln jr) eroderen' },
      { label: '4. Big Island recht boven hotspot', sub: 'Mauna Loa & Kīlauea groeien door dun basaltmagma (~50% SiO₂)' },
      { label: '5. Effusieve eruptie & East Rift', sub: 'Lavafonteinen, spleeteruptie, lavatunnel & zwarte lavadelta' },
      { label: '6. Nieuw eiland in aanbouw (ZO)', sub: 'Kamaʻehuakanaloa (Lōʻihi) groeit onderzees naar het oppervlak' }
    ],
    compare: [
      { label: 'Ligging', shield: 'Hotspot (Hawaï) / divergerend', strato: 'Subductiezone (Ring van Vuur)' },
      { label: 'Vorm & helling', shield: 'Breed schild, flauw (4°–8°)', strato: 'Hoge kegel, steil (25°–35°)' },
      { label: 'Magmatype', shield: 'Basaltisch · weinig SiO₂ (~50%)', strato: 'Andesitisch · veel SiO₂ (~65%)' },
      { label: 'Viscositeit', shield: 'Laag (dun-vloeibaar)', strato: 'Hoog (taai & stroperig)' },
      { label: 'Uitbarsting', shield: 'Effusief (fonteinen, lavarivieren)', strato: 'Explosief (askolom, pyroclastisch)' },
      { label: 'Voorbeelden', shield: 'Mauna Loa, Kīlauea, Maui (Hawaï)', strato: 'Mount Fuji, Merapi, Vesuvius' }
    ],
    text:
      'De Hawaï-eilandenketen is het schoolvoorbeeld van hotspot-vulkanisme midden op een oceanische plaat. Omdat de Pacifische Plaat met ~8,5 cm per jaar naar het noordwesten over een vaste mantelpluim heen schuift, ontstaat een rij steeds jongere schildvulkanen: Kauaʻi (~5,1 mln jaar), Oʻahu (~3,0 mln jaar), Maui (~1,3 mln jaar), het actieve Big Island met Mauna Loa en Kīlauea (< 0,4 mln jaar) en ten zuidoosten de onderzeese vulkaan Kamaʻehuakanaloa (Lōʻihi).'
  };

  global.SHIELD_DATA = {
    PHASES: PHASES,
    HOTSPOTS: HOTSPOTS,
    CAMERA_PRESETS: CAMERA_PRESETS,
    LEARNING_GOALS: LEARNING_GOALS,
    SUMMARY: SUMMARY
  };
})(window);
