/* ==========================================================================
   js/data.js — Didactische data voor Tsunami & Fukushima 3D
   Casus: De Grote Oost-Japanse Ramp (Tōhoku-zeebeving & Fukushima Daiichi,
   11 maart 2011) — Aardrijkskunde VO (onderbouw & bovenbouw).
   ========================================================================== */

(function (global) {
  'use strict';

  const CAMERA_PRESETS = {
    overzicht: {
      label: 'Overzicht',
      azimuth: 0.32,
      elevation: 0.42,
      distance: 295,
      target: { x: -34, y: -14, z: 6 }
    },
    subductie: {
      label: 'Zeebeving',
      azimuth: 0.08,
      elevation: 0.14,
      distance: 185,
      target: { x: -78, y: -32, z: 32 }
    },
    openzee: {
      label: 'Open zee',
      azimuth: 0.24,
      elevation: 0.34,
      distance: 200,
      target: { x: -58, y: -4, z: 12 }
    },
    kusthaven: {
      label: 'Haven & Puin',
      azimuth: 0.62,
      elevation: 0.38,
      distance: 138,
      target: { x: 28, y: 2, z: 28 }
    },
    fukushima: {
      label: 'Fukushima',
      azimuth: 0.78,
      elevation: 0.40,
      distance: 124,
      target: { x: 34, y: 5, z: -26 }
    },
    preventie: {
      label: 'Preventie',
      azimuth: 0.54,
      elevation: 0.44,
      distance: 185,
      target: { x: 34, y: 8, z: 6 }
    },
    doorsnede: {
      label: 'Doorsnede',
      azimuth: 0.02,
      elevation: 0.09,
      distance: 245,
      target: { x: -34, y: -22, z: 36 }
    }
  };

  const SECTIONS = [
    {
      id: 'spanning',
      number: 1,
      shortTitle: 'Subductie',
      badge: 'Fase 1 / 6 · T − 2 min',
      title: 'Subductie & Spanningsopbouw',
      zoneKey: 'subductie',
      defaultProgress: 0.06,
      preset: 'subductie',
      summary: 'Voor de oostkust van Japan duikt de zware Pacifische plaat met circa 8 cm per jaar onder de continentale plaat van Honshu.',
      detail: 'Op de plek waar beide aardplaten tegen elkaar schuren — langs de 7.000 meter diepe Japantrog — haken de ruwe rotsranden in elkaar vast. De onderduikende oceanische plaat sleurt de rand van de continentale plaat decennialang mee omlaag. Zo bouwt zich langs het breukvlak (megathrust) enorme elastische spanning op, terwijl het aan het zeeoppervlak nog volkomen rustig lijkt.',
      points: [
        'Convergente plaatgrens in de Pacifische Ring van Vuur: oceanische korst (basalt) duikt onder continentale korst (graniet).',
        'De zeebodem bij de continentale rand wordt langzaam naar beneden gebogen door wrijving langs het schuifvlak.',
        'Eeuwenlange opbouw van tektonische spanning langs een breukzone van ruim 450 km lang.'
      ],
      terms: ['Subductie', 'Japantrog', 'Ring van Vuur', 'Megathrust-beving'],
      goals: [
        'Uitleggen hoe subductie bij de Japantrog leidt tot spanningsopbouw tussen twee aardplaten.',
        'In een geologische dwarsdoorsnede aanwijzen welke plaat duikt en waar wrijving ontstaat.'
      ]
    },
    {
      id: 'zeebeving',
      number: 2,
      shortTitle: 'Beving',
      badge: 'Fase 2 / 6 · 14:46 uur',
      title: 'De Zeebeving (Tōhoku M 9,1)',
      zoneKey: 'subductie',
      defaultProgress: 0.24,
      preset: 'doorsnede',
      summary: 'Op 11 maart 2011 om 14:46 uur schiet de vastzittende continentale plaat plotseling los en veert meters omhoog.',
      detail: 'Wanneer de spanning groter wordt dan de wrijving, breekt het gesteente op 24 km diepte (het hypocentrum). De rand van de Japanse plaat schiet in enkele tientallen seconden tot wel 7 à 10 meter verticaal omhoog en 50 meter richting de trog. Door deze verticale klap wordt de hele bovenliggende waterkolom van vier kilometer diep ineens opgetild: het startschot voor een verwoestende tsunami. Tegelijkertijd laten zware seismische golven het vasteland minutenlang schudden en vallen hoogspanningslijnen naar Fukushima uit.',
      points: [
        'Kracht: 9,1 op de schaal van Richter (momentmagnitude) — de zwaarste aardbeving ooit gemeten in Japan.',
        'Een verticale verschuiving van de zeebodem is essentieel: alleen dan verplaatst een gigantische waterkolom.',
        'Seismische P- en S-golven bereiken de kust binnen 20 seconden; de kerncentrale Fukushima schakelt automatisch af (SCRAM).'
      ],
      terms: ['Zeebeving', 'Hypocentrum', 'Epicentrum', 'Megathrust-beving', 'Waterkolom'],
      goals: [
        'Verklaren waarom juist een verticale beweging van de zeebodem een tsunami veroorzaakt.',
        'Het verschil benoemen tussen het hypocentrum in de aardkorst en het epicentrum aan het oppervlak.'
      ]
    },
    {
      id: 'openzee',
      number: 3,
      shortTitle: 'Open zee',
      badge: 'Fase 3 / 6 · 14:58 uur',
      title: 'Voortplanting op open oceaan',
      zoneKey: 'oceaan',
      defaultProgress: 0.42,
      preset: 'openzee',
      summary: 'Op diepe oceaan is de tsunami nauwelijks een meter hoog, maar hij raast met 800 km/u — even snel als een straalvliegtuig.',
      detail: 'In tegenstelling tot normale windgolven, die alleen het bovenste laagje water in beweging zetten, beweegt bij een tsunami de hele waterkolom van bodem tot oppervlak mee. De golflengte bedraagt 100 tot 200 kilometer. Schepen en vissersboten op open zee merken er vrijwel niets van: zij stijgen en dalen in enkele minuten slechts enkele tientallen centimeters. Toch draagt de golf een bijna onvoorstelbare hoeveelheid bewegingsenergie mee richting de Japanse kust.',
      points: [
        'Golfsnelheid hangt af van de waterdiepte: v = √(g · d) ≈ 750–850 km/u bij 4.500 m diepte.',
        'Geringe golfhoogte (0,5 tot 1,2 m) gecombineerd met een enorme golflengte (tot 200 km).',
        'Tsunamipreventie op zee: DART-tsunamiboeien en S-net zeebodemsensoren meten de golf en activeren binnen 3 minuten J-Alert en dorpssirenes.'
      ],
      terms: ['Tsunami', 'Golflengte', 'Waterkolom', 'J-Alert & DART-tsunamiboei'],
      goals: [
        'Beschrijven waarom een tsunami op open zee nauwelijks zichtbaar is maar toch enorm veel energie bevat.',
        'Het verband leggen tussen waterdiepte en de voortplantingssnelheid van een tsunami.'
      ]
    },
    {
      id: 'shoaling',
      number: 4,
      shortTitle: 'Opstuwing',
      badge: 'Fase 4 / 6 · 15:24 uur',
      title: 'Afremmen, opstuwen & terugtrekkende zee',
      zoneKey: 'kust',
      defaultProgress: 0.58,
      preset: 'kusthaven',
      summary: 'Bij de ondiepe kust remt de golf af, stuwt het water metershoog op en trekt de zee zich vaak plotseling uit de haven terug.',
      detail: 'Zodra de tsunami de continentale helling bereikt, ontstaat bodemwrijving. De voorkant van de golf vertraagt van 800 km/u naar 40–60 km/u, terwijl het achteropkomende water nog met hoge snelheid aanduwt. De energie kan maar één kant op: omhoog! De golflengte krimpt en de golf groeit uit tot een steile, metershoge watermuur (opstuwing / shoaling). Net voordat de golftop aankomt, bereikt vaak eerst het golfdal de kust: de zee trekt zich honderden meters terug en laat vissersboten scheef op de drooggevallen havenbodem achter — een laatste natuurlijk alarmsignaal.',
      points: [
        'Opstuwing (shoaling): snelheid daalt en golflengte verkort, waardoor de golfhoogte vertienvoudigt tot 10–15+ m.',
        'Terugtrekkende zee (draw-down): de havenbodem valt kortstondig droog vlak voordat de watermuur toeslaat.',
        'Evacuatiepreventie: sirenes (Bōsai Musen) en groene evacuatieroutes sturen bewoners naar hoge heuvels of open tsunami-evacuatietorens.'
      ],
      terms: ['Opstuwing (shoaling)', 'Terugtrekkende zee', 'Verticale evacuatie', 'Tsunami-evacuatietoren'],
      goals: [
        'In stappen verklaren waarom een tsunami vlak voor de kust enorm hoog wordt terwijl de snelheid afneemt.',
        'Het terugtrekken van de zee herkennen als belangrijk waarschuwingssignaal voor een naderende tsunami.'
      ]
    },
    {
      id: 'overslag',
      number: 5,
      shortTitle: 'Overslag',
      badge: 'Fase 5 / 6 · 15:35 uur',
      title: 'Overslag, puinstroom & meegesleurde boten',
      zoneKey: 'kust',
      defaultProgress: 0.76,
      preset: 'kusthaven',
      summary: 'De 14 meter hoge watermuur slaat over de zeewering en verandert door boten, containers en wrakhout in een verwoestende puinstroom.',
      detail: 'Een tsunami breekt niet kort zoals een brandinggolf, maar stroomt minutenlang als een kolkende, pikzwarte vloedgolf het land in. De 5,7 meter hoge zeewering is veel te laag. Al bij de haven rukt het water vissersboten, een groot vrachtschip en zeecontainers los van hun trossen. Samen met omgewoeld zeezand, modder, losgeslagen auto’s en houten huizen ontstaat een zware puinstroom (debris flow). Dit meegesleurde puin werkt als een enorme stormram tegen gebouwen, bruggen en kustinfrastructuur, waardoor vissersschepen zelfs op daken van gebouwen terechtkomen.',
      points: [
        'Overslag: het water stroomt ruim over de 5,7 m hoge zeewering heen de kustvlakte in (risico op schijnveiligheid bij te lage dijken).',
        'Puin vanaf zee: vissersboten, vrachtschepen en containers worden opgetild en als stormram het dorp in gesleurd.',
        'Preventie na 2011: klik links op "Na 2011 (Preventie)" voor de 15 m zeewering, vloedkering, het kustbos (bōchōrin) en de tweede dijk.'
      ],
      terms: ['Zeewering', 'Puinstroom (debris flow)', 'Kustbeschermingsbos (bōchōrin)', 'Meervoudige kustverdediging', 'Schijnveiligheid'],
      goals: [
        'Uitleggen waarom meegesleurd puin (zoals boten, containers en hout) een tsunami extra verwoestend maakt.',
        'Het effect van een 5,7 m zeewering vergelijken met de hogere zeeweringen die Japan na 2011 bouwde.'
      ]
    },
    {
      id: 'fukushima',
      number: 6,
      shortTitle: 'Fukushima',
      badge: 'Fase 6 / 6 · 15:36 – Dag 2',
      title: 'Kernramp Fukushima Daiichi & Terugstroom',
      zoneKey: 'fukushima',
      defaultProgress: 0.94,
      preset: 'fukushima',
      summary: 'Het zeewater overspoelt de laaggelegen noodgeneratoren van Fukushima Daiichi, waardoor de koeling uitvalt en een kernsmelting ontstaat.',
      detail: 'De kerncentrale Fukushima Daiichi doorstond de aardbeving van 9,1 dankzij een automatische noodstop (SCRAM). Omdat de hoogspanningsmasten waren omgevallen, namen diesel-noodgeneratoren de koeling van de nog gloeiend hete splijtstof over. Maar om 15:35 sloeg de 14–15 meter hoge tsunami over de 5,7 meter hoge dijk en zette de kelders met noodgeneratoren onder water. Zonder elektriciteit viel de koeling volledig stil (blackout). De kernen van reactoren 1, 2 en 3 smolten (meltdown), waterstofgas veroorzaakte zware explosies in de reactorgebouwen en radioactieve deeltjes kwamen vrij, waarna ruim 150.000 mensen een 20 km brede evacuatiezone moesten verlaten. Ondertussen sleurde de krachtige terugstroom (backwash) een gigantisch puinveld van boten en wrakhout terug de Stille Oceaan op.',
      points: [
        'Kettingreactie: zeebeving → uitval stroomnet → 14 m tsunami over 5,7 m muur → noodgeneratoren verdrinken → kernsmelting & explosies.',
        'Terugstroom (backwash): terugstromend water zuigt puin, auto’s en boten mee terug de oceaan op.',
        'Preventielessen in Japan: noodgeneratoren voortaan hoog op heuvels (+25 m), verplaatste woonwijken en verplichte jaarlijkse evacuatieoefeningen.'
      ],
      terms: ['Kernsmelting (meltdown)', 'Noodkoeling / Blackout', 'Radioactieve straling', 'Terugstroom (backwash)', 'Meervoudige kustverdediging'],
      goals: [
        'De oorzaak-gevolgketen van de kernramp bij Fukushima Daiichi in juiste volgorde uitleggen.',
        'Uitleggen hoe Japan met meervoudige tsunamipreventie (J-Alert, 15 m zeeweringen, kustbossen, evacuatietorens en hooggelegen noodstroom) toekomstige schade beperkt.'
      ]
    }
  ];

  const HOTSPOTS = [
    {
      id: 'japantrog',
      zone: 'subductie',
      title: 'Japantrog & Pacifische plaat',
      location: 'Diepe oceaan · −7.000 m',
      text: 'Hier duikt de zware basaltische Pacifische plaat met ~8 cm per jaar onder de continentale plaat van Japan. Dit is een van de actiefste subductiezones in de Ring van Vuur.',
      details: [
        'Plaatgrens: convergent (subductie)',
        'Snelheid: ~8,3 cm/jaar westwaarts',
        'Trogdiepte: ruim 7.000 tot 9.000 meter'
      ],
      term: 'Subductie'
    },
    {
      id: 'hypocentrum',
      zone: 'subductie',
      title: 'Hypocentrum & Breukvlak',
      location: '24 km diep · Megathrust',
      text: 'Op 11 maart 2011 om 14:46 uur brak hier de opgebouwde spanning los. De bovenliggende continentale plaat sprong plotseling meters omhoog en schoof tot 50 meter richting de trog.',
      details: [
        'Kracht: M 9,1 (Tōhoku-zeebeving)',
        'Verticale opspringing bodem: 7–10 m',
        'Duur van de beving: ruim 3 minuten'
      ],
      term: 'Hypocentrum'
    },
    {
      id: 'openzeegolf',
      zone: 'oceaan',
      title: 'Tsunami op open oceaan',
      location: 'Diepte 4.500 m · 800 km/u',
      text: 'Op diep water is de tsunami een lange, vlakke deining van minder dan een meter hoog. Vissersschepen op open zee merken de golf nauwelijks, terwijl de hele waterkolom razendsnel vooruitschiet.',
      details: [
        'Snelheid: ~800 km/u (als een vliegtuig)',
        'Golflengte: 100 – 200 km',
        'Golfhoogte op open zee: 0,5 – 1,0 m'
      ],
      term: 'Tsunami'
    },
    {
      id: 'shoaling',
      zone: 'kust',
      title: 'Continentale helling (Opstuwing)',
      location: 'Ondiep wordende kustzee',
      text: 'Doordat de zeebodem omhoog komt, remt wrijving de onderkant van de golf af. De achteropkomende watermassa duwt het water omhoog: de golf groeit uit tot een steile watermuur.',
      details: [
        'Snelheid daalt van 800 → 45 km/u',
        'Golflengte krimpt sterk',
        'Golfhoogte stijgt naar 10 – 15+ meter'
      ],
      term: 'Opstuwing (shoaling)'
    },
    {
      id: 'haven',
      zone: 'kust',
      title: 'Vissershaven & Terugtrekkende zee',
      location: 'Kustlijn Tōhoku',
      text: 'Vlak voor aankomst van de golftop trekt de zee zich vaak honderden meters terug uit de haven (draw-down). Daarna stroomt de muur van zwart water over de kade en tilt schepen en containers op.',
      details: [
        'Waarschuwingssignaal: plotseling droogvallende havenbodem',
        'Meegesleurde objecten: vissersboten, vrachtschip, containers',
        'Terugstroom (backwash) sleurt puin later weer zee op'
      ],
      term: 'Terugtrekkende zee'
    },
    {
      id: 'puinstroom',
      zone: 'kust',
      title: 'Puinstroom & Meegesleurde boten',
      location: 'Kustdorp & laagland',
      text: 'De tsunami pakt boten, auto’s, zeecontainers en houten huizen op en vormt een zware, donkere puinstroom. Boten worden honderden meters het land in gesleurd en slaan als stormrammen tegen gebouwen.',
      details: [
        'Zwart sedimentrijk water vol hout, olie en wrakstukken',
        'Vissersschepen belanden midden in woonwijken',
        'Hoofdoorzaak van de enorme verwoesting in de kustdorpen'
      ],
      term: 'Puinstroom (debris flow)'
    },
    {
      id: 'zeewering',
      zone: 'kust',
      title: 'Zeewering (5,7 m vs. 15 m)',
      location: 'Kustverdediging Fukushima',
      text: 'In 2011 was de zeewering bij Fukushima Daiichi slechts 5,7 meter hoog — berekend op oudere schattingen. De 14 tot 15 meter hoge tsunami sloeg er moeiteloos overheen. Na 2011 bouwde Japan dijken tot 12–15 meter hoog.',
      details: [
        '2011: 5,7 m muur → ruim overspoeld door 14–15 m golf',
        'Na 2011: nieuwe betonnen zeeweringen tot 15 m hoog',
        'Gebruik de schakelaar links om beide situaties te vergelijken!'
      ],
      term: 'Zeewering'
    },
    {
      id: 'fukushima-centrale',
      zone: 'fukushima',
      title: 'Kerncentrale Fukushima Daiichi',
      location: 'Reactoren 1–4 & Noodgeneratoren',
      text: 'De reactoren schakelden bij de beving veilig af (SCRAM), maar toen het zeewater de laaggelegen kelders met diesel-noodgeneratoren overspoelde, viel de koeling uit. Dit leidde tot kernsmelting en waterstofexplosies.',
      details: [
        '14:46: Noodstop (SCRAM), stroomnet uitgevallen',
        '15:35: Noodgeneratoren overstroomd → totale blackout',
        'Dag 2–4: Kernsmelting (Units 1–3) & waterstofexplosies'
      ],
      term: 'Kernsmelting (meltdown)'
    },
    {
      id: 'evacuatie',
      zone: 'fukushima',
      title: 'Hooggelegen evacuatiezone',
      location: 'Kustheuvels · > 25 m hoogte',
      text: 'Bij een tsunami-alarm moeten bewoners direct naar hoger gelegen terrein vluchten. Rond Fukushima werd bovendien een evacuatiezone van 20 km ingesteld vanwege vrijgekomen radioactieve straling.',
      details: [
        'Verticale evacuatie: zo snel mogelijk naar heuvels of stevige hoge gebouwen',
        'Fukushima: > 150.000 inwoners geëvacueerd door stralingsgevaar',
        'Vroegtijdig waarschuwingssysteem (J-Alert) redde tienduizenden levens'
      ],
      term: 'Radioactieve straling'
    },
    {
      id: 'tsunamiboei',
      zone: 'oceaan',
      title: 'DART-boei & J-Alert (S-net)',
      location: 'Open oceaan · Vroegtijdige waarschuwing',
      text: 'Een druksensor op de oceaanbodem registreert direct de extra watermassa van een passerende tsunami en seint dat via de oppervlakteboei en satelliet door. Binnen 3 minuten gaan in Japan overal J-Alert telefoonmeldingen en dorpssirenes af.',
      details: [
        'S-net: ruim 150 zeebodemstations langs de Japantrog',
        'Waarschuwingstijd: 15 tot 40 minuten voor aankomst golf',
        'Shinkansen-treinen en gasleidingen schakelen automatisch uit'
      ],
      term: 'J-Alert & DART-tsunamiboei'
    },
    {
      id: 'evacuatietoren',
      zone: 'kust',
      title: 'Tsunami-evacuatietoren & Sirene',
      location: 'Kustdorp · Verticale evacuatie',
      text: 'Waar hoge heuvels te ver weg zijn, bouwt Japan open betonnen evacuatietorens (Tsunami Hinan Towers). Het water stroomt tussen de pijlers door terwijl honderden bewoners veilig op het hoge platform staan. De sirene-mast (Bōsai Musen) waarschuwt het hele dorp.',
      details: [
        'Open pijlerconstructie voorkomt dat de watermuur de toren omver duwt',
        'In preventie-modus zie je ook het groene kustbos (bōchōrin) en de tweede dijk',
        'Jaarlijkse verplichte evacuatieoefeningen op 1 september (Bōsai no Hi)'
      ],
      term: 'Tsunami-evacuatietoren'
    },
    {
      id: 'hoge-generatoren',
      zone: 'fukushima',
      mode: 'prevention',
      title: 'Hooggelegen noodstroom (+25 m)',
      location: 'Heuvel achter Fukushima · Na 2011',
      text: 'Een van de belangrijkste lessen uit Fukushima: noodgeneratoren mogen nooit meer laag aan zee staan. Na 2011 plaatste Japan dieselgeneratoren en mobiele koelpompen op hoge betonnen terrassen op 25–30 m hoogte, met waterdichte deuren rond de reactoren.',
      details: [
        'Buiten bereik van 15+ m hoge tsunami’s',
        'Aangevuld met mobiele stroom- en koelwagens',
        'Onderdeel van de strengere Japanse kernveiligheidseisen'
      ],
      term: 'Meervoudige kustverdediging'
    }
  ];

  const GLOSSARY = [
    {
      term: 'Subductie',
      level: 'onderbouw',
      section: 'spanning',
      def: 'Het proces waarbij een zwaardere oceanische aardplaat onder een lichtere continentale plaat de aardmantel in duikt.',
      example: 'Bij de Japantrog duikt de Pacifische plaat onder de plaat waarop Japan ligt.'
    },
    {
      term: 'Japantrog',
      level: 'onderbouw',
      section: 'spanning',
      def: 'Een smalle, extreem diepe inzinking op de oceaanbodem (tot ruim 8.000 m diep) precies op de plek waar de Pacifische plaat omlaag buigt.',
      example: 'De Tōhoku-zeebeving van 2011 ontstond langs het schuifvlak naast de Japantrog.'
    },
    {
      term: 'Ring van Vuur',
      level: 'onderbouw',
      section: 'spanning',
      def: 'De hoefijzervormige zone rond de Stille Oceaan met veel subductiezones, waar de meeste zware aardbevingen, tsunami’s en vulkaanuitbarstingen op aarde voorkomen.',
      example: 'Japan, Indonesië en Chili liggen allemaal op de Ring van Vuur.'
    },
    {
      term: 'Megathrust-beving',
      level: 'bovenbouw',
      section: 'zeebeving',
      def: 'Een extreem zware aardbeving (vaak M 8,5 of hoger) op het schuifvlak van een subductiezone, waarbij de bovenliggende plaat plotseling over een groot oppervlak omhoog en vooruit springt.',
      example: 'Zowel de beving bij Sumatra (2004, M 9,1) als die bij Japan (2011, M 9,1) waren megathrust-bevingen.'
    },
    {
      term: 'Zeebeving',
      level: 'onderbouw',
      section: 'zeebeving',
      def: 'Een aardbeving waarvan het epicentrum op de zeebodem ligt. Als de zeebodem daarbij plotseling verticaal verschuift, kan een tsunami ontstaan.',
      example: 'Een horizontale schuifbeving op zee veroorzaakt meestal géén grote tsunami, een verticale opschuiving wél.'
    },
    {
      term: 'Hypocentrum',
      level: 'onderbouw',
      section: 'zeebeving',
      def: 'De plek diep in de aardkorst (de aardbevingshaard) waar het gesteente daadwerkelijk breekt en de aardbeving begint.',
      example: 'Het hypocentrum van de Tōhoku-beving lag op circa 24 kilometer diepte.'
    },
    {
      term: 'Epicentrum',
      level: 'onderbouw',
      section: 'zeebeving',
      def: 'Het punt aan het aardoppervlak (of op de zeebodem) recht boven het hypocentrum.',
      example: 'Het epicentrum lag ongeveer 70 km ten oosten van het schiereiland Oshika (Sendai).'
    },
    {
      term: 'Waterkolom',
      level: 'bovenbouw',
      section: 'openzee',
      def: 'De volledige verticale massa zeewater van de zeebodem tot aan het wateroppervlak. Bij een tsunami beweegt de hele waterkolom mee.',
      example: 'Een normale windgolf beweegt maar enkele meters diep; een tsunami zet een 4.500 m diepe waterkolom in beweging.'
    },
    {
      term: 'Tsunami',
      level: 'onderbouw',
      section: 'openzee',
      def: 'Japans voor "havengolf" (tsu = haven, nami = golf): een reeks zeer lange, snelle zeegolven veroorzaakt door plotselinge waterverplaatsing, meestal door een zeebeving.',
      example: 'Een tsunami bestaat vaak uit meerdere golven; de tweede of derde golf kan hoger zijn dan de eerste.'
    },
    {
      term: 'Golflengte',
      level: 'bovenbouw',
      section: 'openzee',
      def: 'De horizontale afstand tussen twee opeenvolgende golftoppen. Bij een tsunami op open oceaan kan die 100 tot 200 kilometer bedragen.',
      example: 'Door de enorme golflengte stijgt de zeespiegel bij een tsunami op open zee heel geleidelijk en onopvallend.'
    },
    {
      term: 'Opstuwing (shoaling)',
      level: 'bovenbouw',
      section: 'shoaling',
      def: 'Het proces waarbij een tsunamigolf in ondieper water afremt door bodemwrijving, waardoor de golflengte krimpt en de golfhoogte sterk toeneemt.',
      example: 'Een golf van 0,8 meter op open zee kan door opstuwing bij de kust uitgroeien tot een muur van 15 meter.'
    },
    {
      term: 'Terugtrekkende zee',
      level: 'onderbouw',
      section: 'shoaling',
      def: 'Het verschijnsel (draw-down) waarbij het zeewater zich vlak voor aankomst van een tsunami snel uit de kustzone terugtrekt, omdat het golfdal als eerste de kust bereikt.',
      example: 'Droogvallende havens en scheef liggende vissersboten zijn een levensbelangrijk signaal om direct te vluchten.'
    },
    {
      term: 'Vloedgolf / Watermuur',
      level: 'onderbouw',
      section: 'overslag',
      def: 'De aanhoudende, krachtige muur van stijgend zeewater waarmee een tsunami aan land komt — anders dan een korte, omslaande surfgolf.',
      example: 'Het water bleef bij Sendai minutenlang doorstromen en drong plaatselijk tot 10 kilometer landinwaarts door.'
    },
    {
      term: 'Puinstroom (debris flow)',
      level: 'onderbouw',
      section: 'overslag',
      def: 'De kolkende massa van donker zeewater vermengd met meegesleurde boten, zeecontainers, voertuigen, bomen en kapotte gebouwen.',
      example: 'Het puin vanaf zee en uit de haven werkt als een stormram en veroorzaakt de meeste verwoesting en slachtoffers.'
    },
    {
      term: 'Zeewering',
      level: 'onderbouw',
      section: 'overslag',
      def: 'Een betonnen muur, dijk of golfbreker langs de kust om havens, dorpen en vitale gebouwen tegen hoge golven en stormvloed te beschermen.',
      example: 'De 5,7 m hoge zeewering bij Fukushima was te laag voor de 14–15 m hoge tsunami; na 2011 zijn muren tot 15 m gebouwd.'
    },
    {
      term: 'Noodkoeling / Blackout',
      level: 'bovenbouw',
      section: 'fukushima',
      def: 'Ook na een noodstop (SCRAM) blijft kernbrandstof wekenlang restwarmte afgeven en moet gekoeld worden. Een blackout is het volledig wegvallen van zowel netstroom als noodgeneratoren.',
      example: 'Doordat de dieselgeneratoren in de kelders van Fukushima onderliepen, vielen de koelpompen stil.'
    },
    {
      term: 'Kernsmelting (meltdown)',
      level: 'onderbouw',
      section: 'fukushima',
      def: 'Een zwaar kernongeval waarbij de splijtstofstaven in een reactor door gebrek aan koeling zo heet worden dat ze smelten en radioactieve stoffen kunnen vrijkomen.',
      example: 'In Fukushima Daiichi trad een kernsmelting op in reactoren 1, 2 en 3, gevolgd door waterstofexplosies.'
    },
    {
      term: 'Radioactieve straling',
      level: 'onderbouw',
      section: 'fukushima',
      def: 'Onzichtbare, schadelijke straling uit radioactieve deeltjes die via lucht en water worden verspreid en mensen, bodem en voedsel kunnen besmetten.',
      example: 'Rond Fukushima werd een evacuatiezone van 20 km ingesteld; ruim 150.000 mensen moesten hun huis verlaten.'
    },
    {
      term: 'Terugstroom (backwash)',
      level: 'bovenbouw',
      section: 'fukushima',
      def: 'De krachtige stroming waarmee het binnengedrongen tsunamiewater weer terug naar zee spoelt en enorme hoeveelheden puin, auto’s en boten mee de oceaan op sleurt.',
      example: 'Miljoenen tonnen Japans puin dreven door de terugstroom de Stille Oceaan op; delen spoelden jaren later aan in Amerika.'
    },
    {
      term: 'J-Alert & DART-tsunamiboei',
      level: 'onderbouw',
      section: 'openzee',
      def: 'Het Japanse vroegtijdige waarschuwingssysteem waarbij zeebodemsensoren (S-net) en drijvende DART-boeien een tsunami op zee meten en direct alarm slaan via mobiele telefoons, tv en dorpssirenes (Bōsai Musen).',
      example: 'Binnen drie minuten na de zeebeving van 2011 klonk overal langs de kust het tsunami-alarm.'
    },
    {
      term: 'Tsunami-evacuatietoren',
      level: 'onderbouw',
      section: 'shoaling',
      def: 'Een hoge, stevige toren op open betonnen pijlers in laaggelegen kustgebieden waar bewoners snel naar boven kunnen vluchten terwijl het tsunamiewater eronderdoor stroomt.',
      example: 'In vlakke kuststeden zonder nabije heuvels redden evacuatietorens duizenden levens.'
    },
    {
      term: 'Verticale evacuatie',
      level: 'onderbouw',
      section: 'shoaling',
      def: 'Vluchten naar de hoogte (heuvels, evacuatietorens of de bovenste verdiepingen van stevige betonnen gebouwen) wanneer er te weinig tijd is om ver landinwaarts te rijden.',
      example: 'Tijdens een tsunami-alarm moeten mensen te voet naar hoog terrein gaan, zodat wegen niet verstopt raken door files.'
    },
    {
      term: 'Kustbeschermingsbos (bōchōrin)',
      level: 'bovenbouw',
      section: 'overslag',
      def: 'Een aangeplante, dichte strook diepwortelende kustdennen direct achter de zeewering die de stroomsnelheid van het water afremt en drijvend puin (zoals boten en hout) tegenhoudt.',
      example: 'Na 2011 herplantte Japan tientallen kilometers kustbos als groene buffer achter de nieuwe zeeweringen.'
    },
    {
      term: 'Meervoudige kustverdediging',
      level: 'bovenbouw',
      section: 'fukushima',
      def: 'Een beschermingsstrategie die niet op één enkele muur vertrouwt, maar meerdere verdedigingslagen combineert: zeewering + kustbos + verhoogde tweede dijk + verplaatste woonwijken + waarschuwingssysteem.',
      example: 'Ook als een extreme megatsunami over de eerste zeewering slaat, beperken de vervolglagen de schade en slachtoffers.'
    },
    {
      term: 'Schijnveiligheid',
      level: 'bovenbouw',
      section: 'overslag',
      def: 'Het gevoel dat een gebied volledig veilig is achter een hoge dijk of zeewering, waardoor mensen minder snel evacueren of toch in gevaarlijke laaggelegen kustzones blijven bouwen.',
      example: 'In 2011 dachten sommige kustbewoners veilig te zijn achter de bestaande betonnen zeewering en vluchtten te laat.'
    }
  ];

  const SUMMARY_STEPS = [
    {
      tag: 'STAP 1 · SUBDUCTIE',
      title: 'Spanningsopbouw bij de Japantrog',
      accent: '#2E6485',
      items: [
        'Pacifische plaat duikt (~8 cm/jr) onder de continentale plaat van Japan.',
        'Randen haken vast langs het breukvlak (megathrust).',
        'Rand van Japan buigt decennialang omlaag.'
      ]
    },
    {
      tag: 'STAP 2 · ZEEBEVING (14:46)',
      title: 'Plotselinge verticale sprong (M 9,1)',
      accent: '#9E3828',
      items: [
        'Hypocentrum op 24 km diepte breekt los; zeebodem veert 7–10 m omhoog.',
        'Volledige 4.500 m diepe waterkolom wordt omhoog geduwd.',
        'Seismische golven leggen stroomnet stil → Fukushima noodstop (SCRAM).'
      ]
    },
    {
      tag: 'STAP 3 · OPEN ZEE → KUST',
      title: '800 km/u op zee, opstuwing bij kust',
      accent: '#1E5372',
      items: [
        'Diepe oceaan: laag (0,8 m), lang (180 km), razendsnel (~800 km/u).',
        'Ondiepe kust: wrijving remt golf af → opstuwing tot 14–15 m muur.',
        'Vaak eerst terugtrekkende zee (draw-down) in de haven.'
      ]
    },
    {
      tag: 'STAP 4 · PUIN & FUKUSHIMA',
      title: 'Overslag, puinstroom & kernramp',
      accent: '#214037',
      items: [
        'Golf slaat over 5,7 m zeewering en sleurt boten, containers en auto’s mee als puinstroom.',
        'Noodgeneratoren van Fukushima verdrinken → koeling valt uit → kernsmelting & explosies.',
        'Terugstroom (backwash) sleurt puin zee op; > 150.000 mensen geëvacueerd.'
      ]
    },
    {
      tag: 'STAP 5 · TSUNAMIPREVENTIE IN JAPAN',
      title: 'Meervoudige kustverdediging & waarschuwing',
      accent: '#1E5C45',
      items: [
        'Vroegtijdige detectie: S-net zeebodemsensoren & DART-boeien activeren J-Alert en dorpssirenes binnen 3 minuten.',
        'Harde & groene keringen: 12–15 m zeeweringen, vloeddeuren, kustbossen (bōchōrin) en verhoogde tweede dijken.',
        'Slimme ruimtelijke inrichting: evacuatietorens op pijlers, heuvelwijken, jaarlijkse oefeningen en hooggelegen noodstroom (+25 m).'
      ]
    }
  ];

  const SUMMARY_TEXT =
    'De Grote Oost-Japanse Ramp van 11 maart 2011 laat zien hoe een endogeen proces diep onder de oceaanbodem een kettingreactie op land kan veroorzaken. ' +
    'Langs de Japantrog schoot de vastzittende plaat met een megathrust-zeebeving van M 9,1 meters omhoog. ' +
    'De verplaatste waterkolom raasde met 800 km/u richting Honshu en stuwde in ondiep water op tot een 14 tot 15 meter hoge muur van zwart water. ' +
    'Meegesleurde vissersboten, schepen en zeecontainers maakten de vloedgolf nog verwoestender. ' +
    'Omdat de 5,7 meter hoge zeewering bij kerncentrale Fukushima Daiichi werd overspoeld, vielen de laaggelegen diesel-noodgeneratoren en daarmee de koeling uit — wat leidde tot drie kernsmeltingen, waterstofexplosies en een grootschalige evacuatie.';

  /**
   * Berekent live fysische & historische waarden bij tijdlijnpositie t (0..1)
   * en zeewering-modus (seawallHigh: false = 5,7 m 2011, true = 15 m na 2011).
   */
  function getMetricsAt(t, seawallHigh) {
    const N = global.TsunamiNoise;
    const p = N.clamp(t, 0, 1);

    let timeLabel = '14:44 uur (T − 2 min)';
    let phaseShort = 'Spanningsopbouw';
    let waveHeightStr = '0,0 m';
    let speedStr = '0 km/u';
    let lengthDepthStr = '— · 4.500 m';
    let fukushimaStatus = 'Normaal bedrijf';
    let fukushimaLevel = 'normal'; // normal | warn | danger | protected
    let debrisNote = 'Vissersboten rustig in haven en op open zee';

    if (p < 0.16) {
      const mins = Math.round(N.lerp(2, 0, p / 0.16));
      timeLabel = mins > 0 ? '14:4' + (6 - mins) + ' uur (T − ' + mins + ' min)' : '14:46 uur (T = 0)';
      phaseShort = 'Subductie · Spanningsopbouw';
      waveHeightStr = '0,0 m (rustig)';
      speedStr = '8,3 cm/jr (plaat)';
      lengthDepthStr = '— · 4.800 m diep';
      fukushimaStatus = 'Normaal · Netstroom';
      fukushimaLevel = 'normal';
      debrisNote = 'Rustige haven · 5,7 m zeewering staat droog';
    } else if (p < 0.32) {
      const u = (p - 0.16) / 0.16;
      const secs = Math.round(u * 180);
      const minAdd = Math.floor(secs / 60);
      const secRem = secs % 60;
      timeLabel = '14:' + String(46 + minAdd).padStart(2, '0') + ':' + String(secRem).padStart(2, '0') + ' uur';
      phaseShort = 'Zeebeving M 9,1 · Bodemsprong';
      const h = N.lerp(0.2, 2.2, N.smoothstep(0.1, 0.85, u));
      waveHeightStr = h.toFixed(1).replace('.', ',') + ' m (opbolling)';
      speedStr = Math.round(N.lerp(120, 780, u)) + ' km/u';
      lengthDepthStr = '190 km · 4.500 m';
      fukushimaStatus = u < 0.35 ? 'Beving · SCRAM start' : 'SCRAM · Noodgeneratoren';
      fukushimaLevel = 'warn';
      debrisNote = 'Kust schudt hevig · Stroomnet valt uit · Tsunami-alarm!';
    } else if (p < 0.50) {
      const u = (p - 0.32) / 0.18;
      const mins = Math.round(N.lerp(4, 24, u));
      timeLabel = '14:' + String(46 + mins).padStart(2, '0') + ' uur';
      if (46 + mins >= 60) {
        timeLabel = '15:' + String(46 + mins - 60).padStart(2, '0') + ' uur';
      }
      phaseShort = 'Open oceaan · Hoge snelheid';
      const h = N.lerp(0.9, 1.4, u);
      const spd = Math.round(N.lerp(810, 620, u));
      const len = Math.round(N.lerp(185, 110, u));
      const dep = Math.round(N.lerp(4400, 2100, u));
      waveHeightStr = h.toFixed(1).replace('.', ',') + ' m (laag)';
      speedStr = spd + ' km/u';
      lengthDepthStr = len + ' km · ' + dep.toLocaleString('nl-NL') + ' m';
      fukushimaStatus = 'SCRAM · Dieselkoeling OK';
      fukushimaLevel = 'warn';
      debrisNote = 'Boten op open zee dobberen rustig over de lange golf heen';
    } else if (p < 0.66) {
      const u = (p - 0.50) / 0.16;
      const mins = Math.round(N.lerp(24, 46, u));
      timeLabel = '15:' + String(mins - 14).padStart(2, '0') + ' uur';
      phaseShort = 'Opstuwing & Terugtrekkende zee';
      const h = N.lerp(1.6, 13.8, N.smoothstep(0, 1, u));
      const spd = Math.round(N.lerp(560, 52, u));
      const len = Math.round(N.lerp(90, 5, u));
      const dep = Math.round(N.lerp(1600, 22, u));
      waveHeightStr = h.toFixed(1).replace('.', ',') + ' m (opstuwing)';
      speedStr = spd + ' km/u';
      lengthDepthStr = len + ' km · ' + dep + ' m diep';
      fukushimaStatus = 'Tsunami-alarm · Kust ontruimen';
      fukushimaLevel = 'warn';
      debrisNote = 'Zee trekt weg uit haven! Vissersboten liggen scheef op droge bodem';
    } else if (p < 0.84) {
      const u = (p - 0.66) / 0.18;
      const mins = Math.round(N.lerp(33, 52, u));
      timeLabel = '15:' + String(mins).padStart(2, '0') + ' uur';
      phaseShort = seawallHigh ? 'Botsing tegen 15 m zeewering' : 'Overslag & Puinstroom aan land';
      const h = N.lerp(14.5, 11.2, u);
      const spd = Math.round(N.lerp(48, 28, u));
      waveHeightStr = h.toFixed(1).replace('.', ',') + ' m (watermuur)';
      speedStr = spd + ' km/u';
      lengthDepthStr = '2,2 km · Kustvlakte';
      if (seawallHigh) {
        fukushimaStatus = 'Zeewering (15 m) houdt stand';
        fukushimaLevel = 'protected';
        debrisNote = '15 m zeewering keert hoofdmassa water en grote boten (beperkte overspatting)';
      } else {
        fukushimaStatus = u < 0.3 ? 'Overslag over 5,7 m muur!' : 'BLACKOUT · Generatoren onder water';
        fukushimaLevel = 'danger';
        debrisNote = 'Boten, vrachtschip, containers en wrakhout stormen het kustdorp in!';
      }
    } else {
      const u = (p - 0.84) / 0.16;
      const hrs = Math.round(N.lerp(1, 24, u));
      timeLabel = hrs < 2 ? '16:40 uur (T + 2 u)' : 'Dag 2 · T + ' + hrs + ' uur';
      phaseShort = seawallHigh ? 'Terugstroom · Centrale veilig' : 'Fukushima-kernramp & Terugstroom';
      const h = N.lerp(6.5, 1.8, u);
      const spd = Math.round(N.lerp(32, 14, u));
      waveHeightStr = h.toFixed(1).replace('.', ',') + ' m (terugstroom)';
      speedStr = spd + ' km/u (zeewaarts)';
      lengthDepthStr = 'Backwash · Puinveld';
      if (seawallHigh) {
        fukushimaStatus = 'Koeling intact · Geen meltdown';
        fukushimaLevel = 'protected';
        debrisNote = 'Terugstroom neemt alleen havenpuin mee; kerncentrale bleef droog en gekoeld';
      } else {
        fukushimaStatus = u < 0.45 ? 'Koeling uit · Kernsmelting' : 'Waterstofexplosie · 20 km evacuatie';
        fukushimaLevel = 'danger';
        debrisNote = 'Terugstroom zuigt boten, auto’s en hout de oceaan op · Radioactieve pluim';
      }
    }

    return {
      timeLabel: timeLabel,
      phaseShort: phaseShort,
      waveHeightStr: waveHeightStr,
      speedStr: speedStr,
      lengthDepthStr: lengthDepthStr,
      fukushimaStatus: fukushimaStatus,
      fukushimaLevel: fukushimaLevel,
      debrisNote: debrisNote
    };
  }

  global.TSUNAMI_DATA = {
    CAMERA_PRESETS: CAMERA_PRESETS,
    SECTIONS: SECTIONS,
    HOTSPOTS: HOTSPOTS,
    GLOSSARY: GLOSSARY,
    SUMMARY_STEPS: SUMMARY_STEPS,
    SUMMARY_TEXT: SUMMARY_TEXT,
    getMetricsAt: getMetricsAt
  };
})(window);
