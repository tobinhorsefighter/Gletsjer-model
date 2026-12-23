/* ==========================================================================
   GeoAtlas — Wetenschappelijke curriculum- en 3D-modeldata (VO Aardrijkskunde)
   ========================================================================== */

window.GEO_ATLAS_DATA = {
  continents: [
    {
      id: 'all',
      name: 'Wereldwijd overzicht',
      subtitle: 'Alle elf interactieve 3D-modellen',
      viewBox: [0, 0, 1000, 500],
      description: 'Selecteer een continent op de kaart om direct naar de bijbehorende geologische en klimatologische 3D-modellen in te zoomen.'
    },
    {
      id: 'europa',
      name: 'Europa',
      subtitle: 'Alpen, Mid-Atlantische Rug & Rijn-Maasdelta',
      viewBox: [425, 45, 200, 155],
      description: 'Europa biedt op korte afstand een rijke afwisseling van jonge plooiingsgebergten, glaciale dalen, vulkanisme en rivierdelta’s.'
    },
    {
      id: 'zuid-amerika',
      name: 'Zuid-Amerika',
      subtitle: 'Andes-subductiezone, Amazonebekken & klimaatzones',
      viewBox: [200, 215, 220, 225],
      description: 'Langs de westkust duikt de Nazcaplaat onder de Zuid-Amerikaanse plaat, wat zorgt voor de Andes, diepzeetroggen en zwaar vulkanisme.'
    },
    {
      id: 'noord-amerika',
      name: 'Noord-Amerika',
      subtitle: 'Plaatgrenzen, riviersystemen & glaciale landschappen',
      viewBox: [60, 40, 310, 210],
      description: 'Van de San Andreasbreuk en Cascadia-subductiezone tot de Mississippi-delta en de Rocky Mountains.'
    },
    {
      id: 'afrika',
      name: 'Afrika',
      subtitle: 'Oost-Afrikaanse slenk, Nijl-systeem & klimaatzones',
      viewBox: [415, 165, 235, 240],
      description: 'Symmetrische klimaatzones rond de evenaar, grootschalige divergerende plaatbewegingen en machtige riviersystemen.'
    },
    {
      id: 'azie',
      name: 'Azië',
      subtitle: 'Ring van Vuur, stratovulkanen, rivierdelta’s & Himalaya',
      viewBox: [570, 45, 360, 245],
      description: 'Thuisbasis van actieve eilandbogen zoals Japan en Indonesië, grootschalige rivierdelta’s en het hoogste plooiingsgebergte op aarde.'
    },
    {
      id: 'oceanie',
      name: 'Oceanië',
      subtitle: 'Pacifische plaatranden, vulkaanbogen & klimaatzones',
      viewBox: [715, 245, 255, 215],
      description: 'Gelegen aan de dynamische rand van de Pacifische plaat met actieve subductie, vulkanische eilanden en uitgesproken klimaatgradiënten.'
    }
  ],

  models: [
    {
      id: 'subductiezones',
      plate: 'Plaat 01',
      workInProgress: true,
      title: 'Subductiezones',
      subtitle: 'Convergente plaatgrenzen & diepzeetroggen',
      shortDesc: 'Volg hoe een zware oceanische plaat onder een continentale plaat duikt en zo troggen, aardbevingen en kustvulkanisme veroorzaakt.',
      difficulty: 'Bovenbouw',
      theme: 'Endogene krachten',
      region: 'Andes & Peru-Chilitrog',
      coordinates: '18°28′Z 70°20′W',
      scale: '1 : 2.500.000',
      continents: ['zuid-amerika', 'azie', 'noord-amerika', 'oceanie'],
      mapPin: { x: 282, y: 318, label: 'Peru-Chilitrog' },
      previewImage: 'assets/previews/subductiezones.jpg',
      cardLayout: 'standard',
      directSimUrl: 'subduction-zone-3d/index.html?v=20261223d',
      externalAppUrl: 'subduction-zone-3d/index.html?v=20261223d',
      externalAppLabel: 'Open in nieuw tabblad',
      overview: [
        'Wanneer een oceanische plaat met een hoge soortelijke massa (basalt) botst op een lichtere continentale plaat (graniet), duikt de oceanische plaat de aardmantel in. Dit proces heet subductie en vindt plaats met een snelheid van enkele centimeters per jaar.',
        'Bij de duikzone ontstaat een diepe zeetrog. Op grotere diepte komt water vrij uit het meegesleurde gesteente, waardoor het smeltpunt van de bovenliggende mantel daalt. Het nieuw gevormde magma stijgt op en voedt een keten van explosieve stratovulkanen langs de rand van het continent.'
      ],
      caseStudy: 'Langs de westkust van Zuid-Amerika duikt de Nazcaplaat met circa 7 cm per jaar onder de Zuid-Amerikaanse plaat. Dit vormde zowel de 8.000 meter diepe Peru-Chilitrog als het Andesgebergte.',
      learningGoals: [
        'Uitleggen waarom een oceanische plaat onder een continentale plaat duikt op basis van dichtheid.',
        'Het verband beschrijven tussen subductie, diepzeetroggen, diepe aardbevingen (Wadati-Benioffzone) en vulkanisme.',
        'De opbouw van een accretiewig en een vulkanische gebergteketen herkennen in een dwarsdoorsnede.',
        'Het verschil benoemen tussen ondiepe en diepe aardbevingshaarden langs het schuifvlak.'
      ],
      glossary: [
        {
          term: 'Subductie',
          level: 'onderbouw',
          def: 'Het proces waarbij een zwaardere oceanische lithosfeerplaat onder een andere plaat de asthenosfeer in zakt.',
          focusLocationId: 'sub-plaat'
        },
        {
          term: 'Diepzeetrog',
          level: 'onderbouw',
          def: 'Een smalle, extreem diepe inzinking op de oceaanbodem precies op de lijn waar de duikende plaat naar beneden buigt.',
          focusLocationId: 'sub-trog'
        },
        {
          term: 'Wadati-Benioffzone',
          level: 'bovenbouw',
          def: 'De schuin aflopende zone met aardbevingshaarden langs het grensvlak van de subducerende plaat.',
          focusLocationId: 'sub-beving'
        },
        {
          term: 'Partieel smelten',
          level: 'bovenbouw',
          def: 'Gedeeltelijk smelten van mantelgesteente doordat water uit de duikende plaat het smeltpunt verlaagt.',
          focusLocationId: 'sub-magma'
        },
        {
          term: 'Accretiewig',
          level: 'bovenbouw',
          def: 'Opgehoopt oceaansediment dat als een sneeuwschuiver van de duikende plaat wordt afgeschraapt.',
          focusLocationId: 'sub-trog'
        },
        {
          term: 'Vulkanische boog',
          level: 'onderbouw',
          def: 'Een keten van vulkanen parallel aan de subductietrog op het bovenliggende continent of eilandboog.',
          focusLocationId: 'sub-boog'
        }
      ],
      locations: [
        {
          id: 'sub-trog',
          index: '01',
          name: 'Diepzeetrog & accretiewig',
          position: [-2.4, 0.25, 0.3],
          cameraPos: [-6.8, 3.6, 5.4],
          cameraTarget: [-2.2, 0.1, 0.2],
          summary: 'De diepste insnijding op de oceaanbodem waar de oceanische korst omlaag buigt.',
          details: 'Terwijl de oceanische korst naar beneden beweegt, wordt los sediment van de zeebodem tegen de rand van het continent opgestapeld tot een wigvormige plooiingszone: de accretiewig.',
          metrics: [
            { label: 'Typische diepte', value: '6.000 – 10.900 m' },
            { label: 'Gesteente', value: 'Basalt & zeesediment' },
            { label: 'Plaatbeweging', value: '5 – 9 cm / jaar' }
          ]
        },
        {
          id: 'sub-plaat',
          index: '02',
          name: 'Subducerende oceanische plaat',
          position: [-0.8, -1.35, 1.85],
          cameraPos: [-2.2, -0.4, 7.2],
          cameraTarget: [-0.6, -1.2, 0.8],
          summary: 'Oude, afgekoelde basaltische korst met een hogere dichtheid dan continentale korst.',
          details: 'Door de hoge dichtheid (circa 3,0 g/cm³) zakt de afgekoelde plaat onder invloed van de zwaartekracht (slab pull) steeds dieper de taaie asthenosfeer in.',
          metrics: [
            { label: 'Dichtheid', value: '≈ 3,0 g/cm³' },
            { label: 'Dikte korst', value: '5 – 10 km' },
            { label: 'Hoofdkracht', value: 'Slab pull' }
          ]
        },
        {
          id: 'sub-beving',
          index: '03',
          name: 'Wadati-Benioffzone',
          position: [0.35, -1.65, 1.4],
          cameraPos: [0.8, -0.5, 7.6],
          cameraTarget: [0.3, -1.4, 0.5],
          summary: 'Schuin aflopende band waar spanning langs de plaatgrens plotseling vrijkomt.',
          details: 'Door enorme wrijving tussen beide platen ontstaan langs dit vlak zowel ondiepe, verwoestende megathrust-aardbevingen (mogelijk met tsunami) als zeer diepe bevingen tot 670 km diepte.',
          metrics: [
            { label: 'Haarddiepte', value: '10 – 670 km' },
            { label: 'Type breuk', value: 'Opschuiving (thrust)' },
            { label: 'Gevaar', value: 'Tsunami & aardbeving' }
          ]
        },
        {
          id: 'sub-magma',
          index: '04',
          name: 'Magmakamer & partieel smelten',
          position: [1.9, -1.05, 1.65],
          cameraPos: [3.6, -0.1, 7.0],
          cameraTarget: [1.8, -0.9, 0.6],
          summary: 'Opstijgend, gasrijk magma ontstaan door ontwatering van de duikende plaat.',
          details: 'Rond 100 km diepte verliest de oceanische korst zijn ingesloten water. Dit water verlaagt de smelttemperatuur van de bovenliggende mantelwig, waardoor taai, silicarijk magma omhoog beweegt.',
          metrics: [
            { label: 'Smeltdiepte', value: '80 – 150 km' },
            { label: 'Temperatuur', value: '900 – 1.200 °C' },
            { label: 'Magmatype', value: 'Andesitisch (taai)' }
          ]
        },
        {
          id: 'sub-boog',
          index: '05',
          name: 'Vulkanisch kustgebergte',
          position: [2.2, 2.05, -0.2],
          cameraPos: [6.8, 4.4, 5.8],
          cameraTarget: [2.0, 1.2, 0.0],
          summary: 'Geplooide gebergteketen met explosieve stratovulkanen langs de continentale rand.',
          details: 'De druk van de botsing plooit de continentale rand omhoog, terwijl opstijgend magma het oppervlak bereikt en steile stratovulkanen opbouwt — vergelijkbaar met de Andes.',
          metrics: [
            { label: 'Voorbeeld', value: 'Andesgebergte' },
            { label: 'Vulkaantype', value: 'Stratovulkaan' },
            { label: 'Hoogtebereik', value: '3.000 – 6.900 m' }
          ]
        }
      ],
      timeline: [
        {
          step: 1,
          period: 'Fase I · Initiatie',
          title: 'Convergentie en neerbuigen',
          description: 'De zware oceanische plaat beweegt richting het continent en begint langs de rand naar beneden te buigen. De eerste trogstructuur ontstaat op de zeebodem.',
          stateValue: 0.15,
          cameraPos: [-6.6, 4.2, 6.8],
          cameraTarget: [-1.0, 0.0, 0.0],
          focusLocationId: 'sub-trog'
        },
        {
          step: 2,
          period: 'Fase II · Diepe subductie',
          title: 'Wrijving en aardbevingszone',
          description: 'De plaat dringt dieper de asthenosfeer binnen. Langs het schuifvlak bouwt tektonische spanning op die zich ontlaadt in een schuine zone van aardbevingen.',
          stateValue: 0.45,
          cameraPos: [0.5, 1.4, 8.6],
          cameraTarget: [0.2, -0.8, 0.4],
          focusLocationId: 'sub-beving'
        },
        {
          step: 3,
          period: 'Fase III · Ontwatering',
          title: 'Magmavorming in de mantelwig',
          description: 'Op 100 km diepte perst hoge druk water uit de basaltkorst. De bovenliggende mantel smelt gedeeltelijk en hete magmabellen stijgen op door de continentale korst.',
          stateValue: 0.75,
          cameraPos: [3.2, 1.8, 7.8],
          cameraTarget: [1.5, -0.3, 0.3],
          focusLocationId: 'sub-magma'
        },
        {
          step: 4,
          period: 'Fase IV · Gebergtevorming',
          title: 'Actieve vulkanische keten',
          description: 'Opstijgend magma bereikt het aardoppervlak en bouwt een vulkanisch kustgebergte op, terwijl de accretiewig en de diepzeetrog verder worden uitgediept.',
          stateValue: 1.0,
          cameraPos: [6.4, 4.6, 6.4],
          cameraTarget: [1.2, 0.7, 0.0],
          focusLocationId: 'sub-boog'
        }
      ]
    },

    {
      id: 'vulkanen',
      plate: 'Plaat 02',
      title: 'Vulkanen',
      subtitle: 'Van stratovulkaan naar calderavulkaan',
      shortDesc: 'Bekijk in 7 stappen hoe een steile stratovulkaan met magmakamer en zijkrater na een grote uitbarsting instort tot een caldera met een kratermeer en een nieuwe vulkaankegel.',
      difficulty: 'Onderbouw',
      theme: 'Endogene krachten',
      region: 'Ring van Vuur · De Aso, Mount Fuji & Crater Lake',
      coordinates: '32°53′N 131°06′O',
      scale: '1 : 50.000',
      continents: ['azie', 'europa', 'zuid-amerika', 'oceanie'],
      mapPin: { x: 842, y: 175, label: 'De Aso / Mount Fuji' },
      previewImage: 'assets/previews/vulkanen.jpg',
      cardLayout: 'standard',
      directSimUrl: 'vulkanen-3d/index.html?v=20261223d',
      externalAppUrl: 'vulkanen-3d/index.html?v=20261223d',
      externalAppLabel: 'Open in nieuw tabblad',
      overview: [
        'Een stratovulkaan (of samengestelde vulkaan) ontstaat meestal boven subductiezones. De kegelvormige berg wordt in duizenden jaren opgebouwd uit afwisselende lagen gestolde, stroperige lava en vulkanische as (tefra).',
        'Doordat het magma rijk is aan siliciumdioxide en opgeloste gassen, stroomt het traag. Gasbellen kunnen moeilijk ontsnappen, waardoor de druk in de kraterpijp sterk oploopt en erupties vaak explosief verlopen.'
      ],
      caseStudy: 'Stratovulkanen zoals de Merapi op Java, de Vesuvius in Italië en Mount Fuji in Japan tonen klassieke steile hellingen en een gelaagde inwendige opbouw.',
      learningGoals: [
        'De inwendige onderdelen van een stratovulkaan (magmakamer, kraterpijp, zijkrater, krater) benoemen.',
        'Verklaren waarom taai, gasrijk magma leidt tot explosieve uitbarstingen en steile hellingen.',
        'Het verschil beschrijven tussen lavastromen, pyroclastische stromen en asregen.',
        'Begrijpen hoe een caldera kan ontstaan na het leeglopen van een magmakamer.'
      ],
      glossary: [
        {
          term: 'Stratovulkaan',
          level: 'onderbouw',
          def: 'Steile vulkaan opgebouwd uit afwisselende lagen gestolde lava en uitgeblazen vulkanische as.',
          focusLocationId: 'vul-lagen'
        },
        {
          term: 'Magmakamer',
          level: 'onderbouw',
          def: 'Ondergronds reservoir in de aardkorst waar gesmolten gesteente en gassen zich verzamelen.',
          focusLocationId: 'vul-kamer'
        },
        {
          term: 'Viscositeit',
          level: 'bovenbouw',
          def: 'De mate van stroperigheid van magma; hoog silicagehalte zorgt voor een hoge viscositeit.',
          focusLocationId: 'vul-pijp'
        },
        {
          term: 'Pyroclastische stroom',
          level: 'bovenbouw',
          def: 'Een razendsnelle, gloeiend hete wolk van vulkanische as, puimsteen en gassen langs de helling.',
          focusLocationId: 'vul-krater'
        },
        {
          term: 'Parasitaire kegel',
          level: 'bovenbouw',
          def: 'Een kleinere nevenkrater op de flank van de hoofdvulkaan, gevoed door een zijtak van de kraterpijp.',
          focusLocationId: 'vul-zijkrater'
        },
        {
          term: 'Lahar',
          level: 'onderbouw',
          def: 'Een verwoestende vulkanische modderstroom die ontstaat wanneer as zich mengt met regen- of smeltwater.',
          focusLocationId: 'vul-lagen'
        }
      ],
      locations: [
        {
          id: 'vul-kamer',
          index: '01',
          name: 'Magmakamer',
          position: [0.0, -1.6, 1.2],
          cameraPos: [2.8, -0.6, 6.8],
          cameraTarget: [0.0, -1.3, 0.3],
          summary: 'Ondergronds verzamelbekken van vloeibaar gesteente onder hoge druk.',
          details: 'Op enkele kilometers diepte verzamelt opstijgend magma zich in een kamer. Wanneer vers magma toestroomt, stijgt de gasdruk en zwelt de vulkaan licht op.',
          metrics: [
            { label: 'Diepte', value: '3 – 10 km' },
            { label: 'Temperatuur', value: '850 – 1.100 °C' },
            { label: 'Silicagehalte', value: '55 – 68% SiO₂' }
          ]
        },
        {
          id: 'vul-pijp',
          index: '02',
          name: 'Hoofdkraterpijp',
          position: [0.0, 0.35, 0.45],
          cameraPos: [3.2, 1.4, 5.8],
          cameraTarget: [0.0, 0.3, 0.0],
          summary: 'De centrale aanvoerbuis waardoor magma en vulkanische gassen naar boven worden geperst.',
          details: 'Tijdens rustperioden kan magma in de bovenste pijp stollen tot een lavaprop. Pas wanneer de druk hoog genoeg is, wordt deze prop explosief weggeslagen.',
          metrics: [
            { label: 'Diameter', value: '20 – 120 m' },
            { label: 'Stijgsnelheid', value: '0,5 – 15 m/s' },
            { label: 'Druktype', value: 'Gasgedreven' }
          ]
        },
        {
          id: 'vul-lagen',
          index: '03',
          name: 'Afwisselende lava- en aslagen',
          position: [1.55, 0.2, 1.15],
          cameraPos: [5.4, 2.2, 5.2],
          cameraTarget: [1.0, 0.2, 0.4],
          summary: 'Kenmerkende gelaagdheid (‘strato’) die de eruptiegeschiedenis vastlegt.',
          details: 'Rustigere fasen leggen dikke basaltisch-andesitische lavabanken neer; explosieve fasen strooien brede lagen losse as, lapilli en vulkanische bommen over de flanken.',
          metrics: [
            { label: 'Hellingshoek', value: '25° – 35°' },
            { label: 'Opbouwduur', value: '10.000 – 500.000 jr' },
            { label: 'Materiaal', value: 'Lava & tefra' }
          ]
        },
        {
          id: 'vul-zijkrater',
          index: '04',
          name: 'Zijgang & nevenkrater',
          position: [-1.7, 0.45, 0.65],
          cameraPos: [-5.8, 2.4, 4.8],
          cameraTarget: [-1.4, 0.4, 0.2],
          summary: 'Zijwaartse uitgang waar magma door een zwakke scheur in de bergflank breekt.',
          details: 'Als de hoofdpijp verstopt raakt of de flank verzwakt, zoekt magma via een dike een kortere route naar buiten en vormt een parasitaire sintelkegel.',
          metrics: [
            { label: 'Geologische term', value: 'Dike / zijgang' },
            { label: 'Vorm', value: 'Sintelkegel' },
            { label: 'Risico', value: 'Flankuitbarsting' }
          ]
        },
        {
          id: 'vul-krater',
          index: '05',
          name: 'Topkrater & eruptiekolom',
          position: [0.0, 2.55, 0.0],
          cameraPos: [4.6, 4.6, 5.4],
          cameraTarget: [0.0, 2.0, 0.0],
          summary: 'Trechtervormige opening op de top waar gassen, as en gloeiende lava uittreden.',
          details: 'Bij een krachtige uitbarsting schiet een kolom van as en gas kilometers hoog de atmosfeer in. Instortende delen van de kolom vormen snelle pyroclastische stromen.',
          metrics: [
            { label: 'Kraterbreedte', value: '200 – 800 m' },
            { label: 'Kolomhoogte', value: 'Tot 25 km' },
            { label: 'Eruptietype', value: 'Plinisch / Vulcanisch' }
          ]
        }
      ],
      timeline: [
        {
          step: 1,
          period: 'Fase I · Drukopbouw',
          title: 'Vulling van de magmakamer',
          description: 'Vers magma stijgt op vanuit de onderkorst en vult de magmakamer. Lichte aardbevingen en verhoogde zwavelgasuitstoot wijzen op toenemende druk.',
          stateValue: 0.1,
          cameraPos: [3.8, 1.2, 7.2],
          cameraTarget: [0.0, -0.5, 0.0],
          focusLocationId: 'vul-kamer'
        },
        {
          step: 2,
          period: 'Fase II · Stijging',
          title: 'Magma perst door de kraterpijp',
          description: 'Door dalende druk naar boven zetten opgeloste gassen explosief uit. Magma breekt door de hoofdpijp en vult een zijscheur in de westflank.',
          stateValue: 0.45,
          cameraPos: [-4.6, 2.2, 6.2],
          cameraTarget: [-0.3, 0.5, 0.0],
          focusLocationId: 'vul-pijp'
        },
        {
          step: 3,
          period: 'Fase III · Eruptie',
          title: 'Explosieve uitbarsting & aswolk',
          description: 'De lavaprop wordt weggeslagen. Een dichte as- en gaskolom stijgt hoog op terwijl gloeiende lava over de bovenste kraterrand vloeit.',
          stateValue: 0.85,
          cameraPos: [5.4, 4.2, 6.0],
          cameraTarget: [0.0, 1.5, 0.0],
          focusLocationId: 'vul-krater'
        },
        {
          step: 4,
          period: 'Fase IV · Afkoeling',
          title: 'Nieuwe gesteentelaag & rustfase',
          description: 'De lavastromen stollen tot donker andesiet en de neergedaalde as vormt een nieuwe tufsteenlaag. De vulkaan is enkele meters hoger geworden.',
          stateValue: 1.0,
          cameraPos: [6.0, 3.0, 5.8],
          cameraTarget: [0.6, 0.6, 0.0],
          focusLocationId: 'vul-lagen'
        }
      ]
    },

    {
      id: 'platentektoniek',
      plate: 'Plaat 03',
      workInProgress: true,
      title: 'Platentektoniek',
      subtitle: 'Divergente spreiding, mid-oceanische rug & transformbreuken',
      shortDesc: 'Observeer hoe aardplaten uit elkaar bewegen bij een mid-oceanische rug, nieuwe zeebodem vormen en langs breuklijnen verschuiven.',
      difficulty: 'Onderbouw',
      theme: 'Endogene krachten',
      region: 'Mid-Atlantische Rug · IJsland',
      coordinates: '64°15′N 21°07′W',
      scale: '1 : 5.000.000',
      continents: ['noord-amerika', 'europa', 'afrika', 'zuid-amerika'],
      mapPin: { x: 428, y: 84, label: 'Mid-Atlantische Rug', dx: 7, dy: -6, anchor: 'start' },
      previewImage: 'assets/previews/platentektoniek.jpg',
      cardLayout: 'standard',
      overview: [
        'De buitenste schil van de aarde — de lithosfeer — bestaat uit zeven grote en tientallen kleinere tektonische platen die drijven op de plastische asthenosfeer. Warmteverschillen in de aardmantel, gecombineerd met ridge push en slab pull, houden deze platen voortdurend in beweging.',
        'Bij een divergente plaatgrens bewegen twee platen van elkaar af. In de centrale slenk stijgt heet mantelgesteente op, smelt door drukverlaging en stolt tot gloednieuwe basaltische oceaankorst. Zo groeit de Atlantische Oceaan elk jaar met circa 2,5 centimeter.'
      ],
      caseStudy: 'Op IJsland ligt de Mid-Atlantische Rug boven zeeniveau. In Nationaal Park Þingvellir is de kloof tussen de Noord-Amerikaanse en Euraziatische plaat met het blote oog zichtbaar.',
      learningGoals: [
        'De drie hoofdtypen plaatgrenzen (divergent, convergent en transform) van elkaar onderscheiden.',
        'Uitleggen hoe zeebodemspreiding (seafloor spreading) werkt bij een mid-oceanische rug.',
        'De ouderdomsverdeling van oceaankorst verklaren naarmate de afstand tot de rug toeneemt.',
        'De rol van transformbreuken begrijpen bij het opvangen van beweging op een bolvormige aarde.'
      ],
      glossary: [
        {
          term: 'Divergente plaatgrens',
          level: 'onderbouw',
          def: 'Een grens waar twee tektonische platen uit elkaar bewegen en nieuwe korst wordt aangemaakt.',
          focusLocationId: 'tek-rug'
        },
        {
          term: 'Mid-oceanische rug',
          level: 'onderbouw',
          def: 'Een langgerekt onderzees gebergte met een centrale slenk waar basaltisch magma naar buiten treedt.',
          focusLocationId: 'tek-rug'
        },
        {
          term: 'Asthenosfeer',
          level: 'bovenbouw',
          def: 'De plastisch vervormbare bovenste mantellaag waarop de starre lithosfeerplaten bewegen.',
          focusLocationId: 'tek-mantel'
        },
        {
          term: 'Transformbreuk',
          level: 'onderbouw',
          def: 'Een dwarse breuklijn waar twee plaatsegmenten horizontaal langs elkaar schuiven zonder korstvorming.',
          focusLocationId: 'tek-transform'
        },
        {
          term: 'Ridge push',
          level: 'bovenbouw',
          def: 'De duwkracht waarmee jonge, hooggelegen en warme oceaankorst van de rug af omlaag glijdt.',
          focusLocationId: 'tek-korst'
        },
        {
          term: 'Paleomagnetisme',
          level: 'bovenbouw',
          def: 'Spiegelbeeldige magnetische strepen in het basalt weerszijden van de rug als bewijs voor spreiding.',
          focusLocationId: 'tek-korst'
        }
      ],
      locations: [
        {
          id: 'tek-rug',
          index: '01',
          name: 'Centrale slenk (riftvallei)',
          position: [0.0, 0.75, 0.2],
          cameraPos: [0.4, 4.4, 6.2],
          cameraTarget: [0.0, 0.4, 0.0],
          summary: 'De actieve spreidingsas waar twee platen uit elkaar wijken.',
          details: 'In het midden van de mid-oceanische rug zakt de bodem in tot een slenk. Heet basaltisch magma dringt door spleten omhoog en vormt rustige onderzeese kussenlava’s.',
          metrics: [
            { label: 'Spreidingssnelheid', value: '2 – 4 cm / jaar' },
            { label: 'Relatieve hoogte', value: '+2.500 m boven bodem' },
            { label: 'Vulkaantype', value: 'Spleeteruptie (effusief)' }
          ]
        },
        {
          id: 'tek-mantel',
          index: '02',
          name: 'Opstijgende mantelstroming',
          position: [0.0, -1.5, 1.8],
          cameraPos: [0.0, -0.3, 7.6],
          cameraTarget: [0.0, -1.2, 0.5],
          summary: 'Warm asthenosfeergesteente beweegt omhoog en smelt door drukafname.',
          details: 'Doordat de bovenliggende lithosfeer dunner wordt, neemt de druk op het hete mantelgesteente af. Hierdoor ontstaat vloeibaar basaltmagma zonder dat de temperatuur hoeft te stijgen.',
          metrics: [
            { label: 'Temperatuur', value: '≈ 1.300 °C' },
            { label: 'Mechanisme', value: 'Decompressiesmelten' },
            { label: 'Laag', value: 'Asthenosfeer' }
          ]
        },
        {
          id: 'tek-korst',
          index: '03',
          name: 'Symmetrische basaltstroken',
          position: [2.2, 0.25, 0.6],
          cameraPos: [5.2, 3.8, 5.4],
          cameraTarget: [1.8, 0.1, 0.3],
          summary: 'Hoe verder van de rug, hoe ouder, kouder en dikker de oceanische korst.',
          details: 'IJzerhoudende mineralen in het stollende basalt richten zich naar het aardmagneetveld. Omdat de polen periodiek omkeren, ontstaan perfecte spiegelbeeldige magnetische banden.',
          metrics: [
            { label: 'Ouderdom bij rug', value: '0 miljoen jaar' },
            { label: 'Max. leeftijd oceaan', value: '≈ 200 miljoen jaar' },
            { label: 'Gesteente', value: 'Basalt & gabbro' }
          ]
        },
        {
          id: 'tek-transform',
          index: '04',
          name: 'Transforme dwarsbreuk',
          position: [-0.8, 0.55, -1.3],
          cameraPos: [-4.4, 4.6, -4.6],
          cameraTarget: [-0.4, 0.4, -1.2],
          summary: 'Horizontale schuifzone die verspringende rugsegmenten met elkaar verbindt.',
          details: 'Omdat rechte plaatranden moeten passen op een ronde aarde, verspringt de rug langs transformbreuken. Tussen de rugsegmenten schuiven platen in tegengestelde richting langs elkaar, wat ondiepe bevingen veroorzaakt.',
          metrics: [
            { label: 'Beweging', value: 'Horizontaal (transversaal)' },
            { label: 'Vulkanisme', value: 'Vrijwel afwezig' },
            { label: 'Aardbevingen', value: 'Ondiep (0 – 20 km)' }
          ]
        },
        {
          id: 'tek-continent',
          index: '05',
          name: 'Passieve continentale rand',
          position: [-3.4, 0.65, 0.4],
          cameraPos: [-7.0, 3.8, 5.2],
          cameraTarget: [-3.0, 0.3, 0.2],
          summary: 'Oude overgang van dunne basaltische oceaankorst naar dikke continentale korst.',
          details: 'Ver van de actieve spreidingszone ligt de stabiele rand van het continent, bedekt met dikke lagen riviersediment op het continentaal plat.',
          metrics: [
            { label: 'Korstdikte', value: '30 – 45 km' },
            { label: 'Tektonische rust', value: 'Passieve marge' },
            { label: 'Gesteente', value: 'Graniet & sediment' }
          ]
        }
      ],
      timeline: [
        {
          step: 1,
          period: '0 mln jaar · Riftvorming',
          title: 'Oprekken van de aardkorst',
          description: 'Opstijgende warmte uit de mantel rekt de lithosfeer op. Er ontstaan afschuivingsbreuken en een smalle centrale slenk.',
          stateValue: 0.1,
          cameraPos: [0.6, 3.8, 7.6],
          cameraTarget: [0.0, 0.0, 0.0],
          focusLocationId: 'tek-mantel'
        },
        {
          step: 2,
          period: '15 mln jaar · Jonge zee',
          title: 'Eerste basaltische oceaankorst',
          description: 'De korst scheurt volledig open. Basaltisch magma vormt de eerste jonge zeebodem, vergelijkbaar met de huidige Rode Zee.',
          stateValue: 0.45,
          cameraPos: [2.4, 4.2, 6.8],
          cameraTarget: [0.0, 0.2, 0.0],
          focusLocationId: 'tek-rug'
        },
        {
          step: 3,
          period: '60 mln jaar · Zeebodemspreiding',
          title: 'Groeien van de oceaan & transformbreuken',
          description: 'Beide platen drijven gestaag verder uit elkaar. Langs dwarsbreuken schuiven rugsegmenten langs elkaar terwijl magnetische stroken zich verbreden.',
          stateValue: 0.78,
          cameraPos: [-4.2, 4.8, -5.0],
          cameraTarget: [-0.2, 0.3, -0.8],
          focusLocationId: 'tek-transform'
        },
        {
          step: 4,
          period: '140 mln jaar · Volgroeide oceaan',
          title: 'Brede Atlantische configuratie',
          description: 'De oude korst nabij de continenten is afgekoeld en dieper weggezakt, terwijl de mid-oceanische rug actief nieuwe zeebodem blijft aanmaken.',
          stateValue: 1.0,
          cameraPos: [5.8, 4.4, 6.6],
          cameraTarget: [0.0, 0.1, 0.0],
          focusLocationId: 'tek-korst'
        }
      ]
    },

    {
      id: 'riviersystemen',
      plate: 'Plaat 04',
      title: 'Stroomgebied Rijn',
      subtitle: 'Alpen & Rijn · Bovenloop, middenloop & benedenloop',
      shortDesc: 'Verken het stroomgebied van de Rijn vanuit de Zwitserse Alpen tot de Noordzee en ontdek het verschil tussen bovenloop, middenloop en benedenloop.',
      difficulty: 'Onderbouw',
      theme: 'Exogene krachten',
      region: 'Alpen & Stroomgebied van de Rijn',
      coordinates: '51°55′N 4°29′O',
      scale: '1 : 1.000.000',
      continents: ['europa', 'noord-amerika', 'afrika', 'azie', 'zuid-amerika'],
      mapPin: { x: 484, y: 112, label: 'Rijn · Alpen–Noordzee', dx: -8, dy: -5, anchor: 'end' },
      previewImage: 'assets/previews/riviersystemen.jpg',
      cardLayout: 'standard',
      directSimUrl: 'rivier-stroomgebied-3d/index.html?v=20261223d',
      externalAppUrl: 'rivier-stroomgebied-3d/index.html?v=20261223d',
      externalAppLabel: 'Open in nieuw tabblad',
      overview: [
        'Een rivier is een dynamisch transportsysteem van water en verweringsmateriaal dat onder invloed van de zwaartekracht van hoog naar laag stroomt. Het evenwicht tussen erosie, transport en sedimentatie verandert voortdurend langs de rivierloop.',
        'Waar het verhang groot is (bovenloop), schuurt het water een diep V-dal uit. In het vlakke laagland neemt de stroomsnelheid af, gaat de rivier breed slingeren (meanderen) en zet fijn slib af tot vruchtbare riviervlakten en een delta aan de kust.'
      ],
      caseStudy: 'De Rijn ontspringt als smeltwaterrivier in de Zwitserse Alpen, snijdt zich in Duitsland in het Rijnlands Leisteenplateau en splitst zich in Nederland uit tot een uitgestrekte delta.',
      learningGoals: [
        'De kenmerken van bovenloop, middenloop en benedenloop koppelen aan verhang en stroomsnelheid.',
        'Uitleggen hoe een meander ontstaat door verschil in erosie (buitenbocht) en sedimentatie (binnenbocht).',
        'Beschrijven hoe een hoefijzermeer (afgesneden meander) wordt gevormd.',
        'Verklaren waarom fijn sediment pas in de benedenloop en delta bezinkt.'
      ],
      glossary: [
        {
          term: 'Verhang',
          level: 'bovenbouw',
          def: 'Het gemiddelde hoogteverschil van een rivier per kilometer lengte; bepaalt grotendeels de stroomsnelheid.',
          focusLocationId: 'riv-bovenloop'
        },
        {
          term: 'V-dal',
          level: 'onderbouw',
          def: 'Een smal, steil insnijdingsdal in de bovenloop waar verticale diepte-erosie overheerst.',
          focusLocationId: 'riv-bovenloop'
        },
        {
          term: 'Meander',
          level: 'onderbouw',
          def: 'Een natuurlijke, steeds sterker wordende lus in een rivier door zijdelingse erosie in de buitenbocht.',
          focusLocationId: 'riv-meander'
        },
        {
          term: 'Hoefijzermeer',
          level: 'onderbouw',
          def: 'Een afgesneden rivierbocht die achterblijft als stilstaand water nadat de rivier een kortere weg kiest.',
          focusLocationId: 'riv-hoefijzer'
        },
        {
          term: 'Oeverwal & komgrond',
          level: 'bovenbouw',
          def: 'Grover zand bezinkt bij hoogwater direct naast de geul (oeverwal); fijne klei verderop in de lagere kommen.',
          focusLocationId: 'riv-meander'
        },
        {
          term: 'Delta',
          level: 'onderbouw',
          def: 'Waaiervormig afzettingsgebied bij een riviermonding waar de stroom zich in vertakkingen splitst.',
          focusLocationId: 'riv-delta'
        }
      ],
      locations: [],
      timeline: []
    },

    {
      id: 'gletsjers',
      plate: 'Plaat 05',
      title: 'Gletsjers',
      subtitle: 'Alpiene dalgletsjer, U-dal, morenen & klimaat',
      shortDesc: 'Bestudeer hoe eeuwige sneeuw samendrukt tot gletsjerijs, een bergdal uitschurt tot een U-dal en bij terugtrekking morenen achterlaat.',
      difficulty: 'Onderbouw',
      theme: 'Exogene krachten',
      region: 'Alpen · Aletschgletsjer',
      coordinates: '46°26′N 8°04′O',
      scale: '1 : 40.000',
      continents: ['europa', 'noord-amerika', 'zuid-amerika', 'azie'],
      mapPin: { x: 506, y: 136, label: 'Alpen · Aletsch', dx: -8, dy: 12, anchor: 'end' },
      previewImage: 'assets/previews/gletsjers.jpg',
      cardLayout: 'standard',
      directSimUrl: 'gletsjer-simulatie-3d/index.html?v=20261223d',
      externalAppUrl: 'gletsjer-simulatie-3d/index.html?v=20261223d',
      externalAppLabel: 'Open in nieuw tabblad',
      overview: [
        'Boven de sneeuwgrens in het hooggebergte blijft sneeuw ook in de zomer liggen. Onder het gewicht van nieuwe sneeuwlagen wordt lucht uitgeperst: via korrelige firn ontstaat na tientallen jaren blauwachtig, plastisch vervormbaar gletsjerijs.',
        'Onder invloed van de zwaartekracht schuift de ijsmassa langzaam dalwaarts. Stenen die in de bodem van het ijs zijn vastgevroren werken als grof schuurpapier en veranderen een oud V-dal in een breed, steilwandig U-dal (trogdal). Door hedendaagse klimaatopwarming trekken Alpiene gletsjers zich in hoog tempo terug.'
      ],
      caseStudy: 'De Grote Aletschgletsjer in Zwitserland is met ruim 20 km lengte de grootste gletsjer van de Alpen, maar verloor sinds 1870 meer dan 3 kilometer aan lengte.',
      learningGoals: [
        'Het verschil tussen accumulatiezone (voedingsgebied) en ablatiezone (smeltgebied) rond de evenwichtslijn uitleggen.',
        'De vorming van een U-dal onderscheiden van een door rivieren uitgesleten V-dal.',
        'Zijmorenen, middenmorenen en eindmorenen herkennen en hun ontstaan verklaren.',
        'De gevolgen van temperatuurstijging op gletsjermassa en smeltwaterafvoer analyseren.'
      ],
      glossary: [
        {
          term: 'Accumulatiezone',
          level: 'bovenbouw',
          def: 'Het hooggelegen deel van de gletsjer waar jaarlijks meer sneeuw valt dan er in de zomer smelt.',
          focusLocationId: 'gle-firn'
        },
        {
          term: 'Ablatiezone',
          level: 'bovenbouw',
          def: 'Het lagere deel onder de evenwichtslijn waar smelten en verdampen overheersen.',
          focusLocationId: 'gle-tong'
        },
        {
          term: 'U-dal (trogdal)',
          level: 'onderbouw',
          def: 'Breed gletsjerdal met steile wanden en een vlakke bodem, uitgesleten door bewegend land- of dal-ijs.',
          focusLocationId: 'gle-udal'
        },
        {
          term: 'Firnbekken',
          level: 'onderbouw',
          def: 'Hooggelegen komvormig dal boven de sneeuwgrens waar sneeuw zich jarenlang ophoopt en wordt samengeperst tot ijs.',
          focusLocationId: 'gle-firn'
        },
        {
          term: 'Firn',
          level: 'onderbouw',
          def: 'Meerjarige, korrelige sneeuw die onder het gewicht van nieuwe sneeuwlagen is samengeperst als tussenfase tussen sneeuw en gletsjerijs.',
          focusLocationId: 'gle-firn'
        },
        {
          term: 'Morene',
          level: 'onderbouw',
          def: 'Ongesorteerde puinwal van keien, grind en leem die door de gletsjer is vervoerd en achtergelaten.',
          focusLocationId: 'gle-morene'
        },
        {
          term: 'Grondmorene',
          level: 'onderbouw',
          def: 'De laag vermalen gesteente, keien en leem die zich direct onder de gletsjer bevindt en na het smelten op de dalbodem achterblijft.',
          focusLocationId: 'gle-morene'
        },
        {
          term: 'Gletsjerspleet (crevasse)',
          level: 'bovenbouw',
          def: 'Diepe scheur in het bovenste, brosse ijs wanneer de gletsjer over een drempel of bocht beweegt.',
          focusLocationId: 'gle-tong'
        },
        {
          term: 'Gletsjertunnel',
          level: 'onderbouw',
          def: 'Een uitgesmolten en uitgeschuurde watergang diep onder het gletsjerijs waardoor smeltwater afstroomt.',
          focusLocationId: 'gle-smelt'
        },
        {
          term: 'Gletsjerpoort',
          level: 'onderbouw',
          def: 'De plek waar het smeltwater van een gletsjer onder het ijsgewelf uit de gletsjer stroomt.',
          focusLocationId: 'gle-smelt'
        }
      ],
      locations: [
        {
          id: 'gle-firn',
          index: '01',
          name: 'Firnbekken & accumulatiezone',
          position: [-2.6, 2.0, -0.5],
          cameraPos: [-5.8, 4.6, 3.6],
          cameraTarget: [-2.2, 1.5, -0.3],
          summary: 'Hooggelegen keteldal (kaar) waar sneeuw samendrukt tot firn en gletsjerijs.',
          details: 'Boven de sneeuwgrens hoopt verse sneeuw zich laag op laag op. De toenemende druk verdrijft luchtbelletjes, waardoor de dichtheid stijgt van 0,1 naar 0,9 g/cm³.',
          metrics: [
            { label: 'Hoogte (Alpen)', value: '> 3.000 m' },
            { label: 'IJsdichtheid', value: '0,85 – 0,91 g/cm³' },
            { label: 'Massabalans', value: 'Positief (aangroei)' }
          ]
        },
        {
          id: 'gle-udal',
          index: '02',
          name: 'Uitgeschuurd U-dal',
          position: [-0.4, 0.85, -1.6],
          cameraPos: [1.4, 3.4, 5.2],
          cameraTarget: [-0.4, 0.7, -0.6],
          summary: 'Karakteristiek trogdal met steile rotswanden en afgeronde dalbodem.',
          details: 'In tegenstelling tot een rivier vult een gletsjer het volledige dalprofiel. Door glaciale abrasie en plucking worden uitstekende bergsporen volledig weggeschuurd.',
          metrics: [
            { label: 'Erosieproces', value: 'Abrasie & plucking' },
            { label: 'Profielvorm', value: 'Breed U-profiel' },
            { label: 'Spoor', value: 'Gletsjerkrassen' }
          ]
        },
        {
          id: 'gle-tong',
          index: '03',
          name: 'Gletsjertong & spleten',
          position: [0.6, 0.72, 0.1],
          cameraPos: [3.8, 3.4, 4.8],
          cameraTarget: [0.5, 0.6, 0.0],
          summary: 'Het lager gelegen afsmeltgebied met diepe dwars- en lengtespleten.',
          details: 'Onder de evenwichtslijn verliest het ijs aan dikte door zonnestraling en warmere lucht. Trekspanning over oneffenheden in het grondgesteente scheurt het oppervlakte-ijs open.',
          metrics: [
            { label: 'Stroomsnelheid', value: '30 – 180 m / jaar' },
            { label: 'Spleetdiepte', value: 'Tot 35 – 50 m' },
            { label: 'Massabalans', value: 'Negatief (ablatie)' }
          ]
        },
        {
          id: 'gle-morene',
          index: '04',
          name: 'Zij- en eindmorenen',
          position: [1.55, 0.72, 1.15],
          cameraPos: [5.4, 2.8, 4.6],
          cameraTarget: [1.8, 0.3, 0.5],
          summary: 'Bogen van hoekig, ongesorteerd bergpuin langs de randen en voor het ijsfront.',
          details: 'Puin dat van de steile bergwanden op de gletsjer valt, reist als op een lopende band mee naar beneden. Waar het ijs smelt, stapelt dit mengsel van keien en leem zich op tot duidelijke wallen.',
          metrics: [
            { label: 'Sortering', value: 'Ongesorteerd (keileem/puin)' },
            { label: 'Korrelvorm', value: 'Hoekig tot gekrast' },
            { label: 'Indicator', value: 'Vroegere maximale ijsstand' }
          ]
        },
        {
          id: 'gle-smelt',
          index: '05',
          name: 'Gletsjerpoort & smeltwaterrivier',
          position: [3.2, 0.16, -0.55],
          cameraPos: [6.4, 2.5, 3.6],
          cameraTarget: [2.5, 0.2, 0.0],
          summary: 'Uitstroom van melkachtig ‘gletsjermelk’-water door de ijstunnel.',
          details: 'Smeltwater zakt via gletsjermolens naar de bodem en stroomt onder het ijs door naar buiten. Het water is troebel grijswit door zwevend fijn rotsmeel en vormt een vlechtende rivier.',
          metrics: [
            { label: 'Waterkleur', value: 'Melkachtig (rotsmeel)' },
            { label: 'Seizoenspiek', value: 'Zomer (juli – aug)' },
            { label: 'Geulpatroon', value: 'Vlechtend (braided)' }
          ]
        }
      ],
      timeline: [
        {
          step: 1,
          period: 'Koude periode · 1850',
          title: 'Maximale gletsjerstand (Kleine IJstijd)',
          description: 'De sneeuwgrens ligt laag en de accumulatie overtreft de afsmelting. De dikke ijstong reikt tot ver in het dal en schuift een hoge eindmorene op.',
          stateValue: 0.0,
          cameraPos: [5.6, 3.8, 5.8],
          cameraTarget: [0.4, 0.5, 0.0],
          focusLocationId: 'gle-tong'
        },
        {
          step: 2,
          period: '1920 – 1970',
          title: 'Stabiele dalgletsjer & zijmorenen',
          description: 'De gletsjer schuurt het dal verder uit. Langs de dalwanden liggen scherpe zijmorenen terwijl het smeltwater zich onder het ijs een tunnel baant.',
          stateValue: 0.35,
          cameraPos: [3.6, 3.6, 5.6],
          cameraTarget: [0.2, 0.5, 0.0],
          focusLocationId: 'gle-udal'
        },
        {
          step: 3,
          period: '2000 – Heden',
          title: 'Versnelde terugtrekking & verlies aan ijsdikte',
          description: 'Door hogere zomertemperaturen schuift de evenwichtslijn omhoog. De gletsjertong zakt in, trekt zich honderden meters terug en legt kale puinvlakten bloot.',
          stateValue: 0.72,
          cameraPos: [5.8, 3.0, 4.6],
          cameraTarget: [1.6, 0.3, 0.2],
          focusLocationId: 'gle-morene'
        },
        {
          step: 4,
          period: 'Projectie · 2080',
          title: 'Blootgelegd U-dal & smeltwatermeer',
          description: 'Slechts hoog in het firnbekken resteert nog ijs. In de uitgeschuurde kom achter de oude eindmorene ontstaat een diep glaciaal smeltwatermeer.',
          stateValue: 1.0,
          cameraPos: [4.8, 4.0, 5.4],
          cameraTarget: [0.4, 0.4, 0.0],
          focusLocationId: 'gle-smelt'
        }
      ]
    },

    {
      id: 'klimaatzones',
      plate: 'Plaat 06',
      workInProgress: true,
      title: 'Klimaatzones',
      subtitle: 'Zonnestand, atmosferische circulatie & Köppen-gordels',
      shortDesc: 'Draai de 3D-aardbol en zie hoe breedteligging, Hadley-cellen en de ITCZ de verdeling van regenwouden, woestijnen en poolgebieden sturen.',
      difficulty: 'Onderbouw',
      theme: 'Klimaat & Atmosfeer',
      region: 'Mondiaal · Evenaar tot Poolcirkels',
      coordinates: '0°00′N 0°00′O',
      scale: '1 : 120.000.000',
      continents: ['europa', 'afrika', 'azie', 'noord-amerika', 'zuid-amerika', 'oceanie'],
      mapPin: { x: 510, y: 256, label: 'Evenaar / ITCZ' },
      previewImage: 'assets/previews/klimaatzones.jpg',
      cardLayout: 'standard',
      overview: [
        'De bolvorm van de aarde en de schuine stand van de aardas (23,5°) zorgen ervoor dat zonlicht nabij de evenaar geconcentreerd invalt, terwijl dezelfde bundel energie nabij de polen over een veel groter oppervlak wordt uitgesmeerd.',
        'Dit temperatuurverschil drijft mondiale luchtstromingen aan — de Hadley-, Ferrel- en Polaire cellen. Opstijgende lucht bij de evenaar veroorzaakt tropische neerslag (A-klimaten), dalende lucht rond 30° NB/ZB creëert droge hogedrukwoestijnen (B-klimaten) en gematigde westenwinden bepalen ons Europese zeeklimaat (C-klimaten).'
      ],
      caseStudy: 'Een noord-zuid doorsnede door Afrika toont de theoretische klimaatgordels vrijwel spiegelbeeldig: van het Congobekken (Af) via savannes (Aw) en de Sahara/Kalahari (BWh) naar de mediterrane kusten (Cs).',
      learningGoals: [
        'Verklaren waarom de temperatuur gemiddeld daalt naarmate de breedteligging toeneemt.',
        'De vijf hoofdklimaatzones van het Köppen-systeem (A t/m E) op de aardbol aanwijzen.',
        'Het verband leggen tussen stijgende/dalende lucht (ITCZ en subtropisch hogedrukgebied) en neerslagpatronen.',
        'Begrijpen hoe de seizoensverschuiving van de ITCZ regentijden en droge tijden veroorzaakt.'
      ],
      glossary: [
        {
          term: 'Breedteligging',
          level: 'onderbouw',
          def: 'De afstand in graden ten noorden of zuiden van de evenaar; de belangrijkste factor voor zoninstraling.',
          focusLocationId: 'kli-evenaar'
        },
        {
          term: 'ITCZ',
          level: 'bovenbouw',
          def: 'Intertropische Convergentiezone: lagedrukgordel nabij de evenaar waar passaten samenkomen en lucht opstijgt.',
          focusLocationId: 'kli-evenaar'
        },
        {
          term: 'Hadley-cel',
          level: 'bovenbouw',
          def: 'Tropische luchtcirculatie waarbij warme lucht stijgt bij de evenaar en droog neerdaalt rond 30° breedte.',
          focusLocationId: 'kli-woestijn'
        },
        {
          term: 'Köppen-classificatie',
          level: 'onderbouw',
          def: 'Wereldwijd klimaatsysteem (A tropisch, B droog, C gematigd, D land, E pool) op basis van temperatuur en neerslag.',
          focusLocationId: 'kli-gematigd'
        },
        {
          term: 'Corioliseffect',
          level: 'bovenbouw',
          def: 'Afwijking van windrichtingen door de aardrotatie (naar rechts op het noordelijk halfrond, links op het zuidelijk).',
          focusLocationId: 'kli-gematigd'
        },
        {
          term: 'Albedo',
          level: 'bovenbouw',
          def: 'Het aandeel zonlicht dat een oppervlak weerkaatst; sneeuw en poolijs hebben een zeer hoge albedo.',
          focusLocationId: 'kli-pool'
        }
      ],
      locations: [
        {
          id: 'kli-evenaar',
          index: '01',
          name: 'Tropische gordel & ITCZ (A-klimaat)',
          position: [0.0, 0.0, 2.48],
          cameraPos: [0.6, 0.5, 6.4],
          cameraTarget: [0.0, 0.0, 0.0],
          summary: 'Loodrechte zonnestand, stijgende vochtige lucht en dagelijkse tropische buien.',
          details: 'Langs de evenaar warmt het aardoppervlak sterk op. De warme lucht stijgt op, koelt af en condenseert tot zware stapelwolken. Dit voedt de tropische regenwouden van het Amazone- en Congobekken.',
          metrics: [
            { label: 'Köppen-code', value: 'Af / Am / Aw' },
            { label: 'Jaarneerslag', value: '2.000 – 3.500 mm' },
            { label: 'Luchtdruk', value: 'Equatoriaal minimum' }
          ]
        },
        {
          id: 'kli-woestijn',
          index: '02',
          name: 'Subtropische woestijngordel (B-klimaat)',
          position: [0.4, 1.24, 2.1],
          cameraPos: [1.8, 2.6, 5.8],
          cameraTarget: [0.0, 0.4, 0.0],
          summary: 'Dalende, opwarmende lucht rond 30° NB/ZB verhindert wolkenvorming.',
          details: 'De droge lucht uit de bovenzijde van de Hadley-cel zakt rond de keerkringen terug naar het aardoppervlak. Bij het dalen warmt de lucht op, waardoor wolken oplossen en grote woestijnen zoals de Sahara ontstaan.',
          metrics: [
            { label: 'Köppen-code', value: 'BWh / BSh' },
            { label: 'Breedtegraad', value: '20° – 35° NB & ZB' },
            { label: 'Jaarneerslag', value: '< 250 mm' }
          ]
        },
        {
          id: 'kli-gematigd',
          index: '03',
          name: 'Gematigde zone (C- & D-klimaten)',
          position: [-0.7, 1.88, 1.48],
          cameraPos: [-2.4, 4.2, 4.8],
          cameraTarget: [0.0, 0.7, 0.0],
          summary: 'Afwisseling van warme en koude luchtmassa’s onder invloed van westenwinden.',
          details: 'Tussen 40° en 60° botsen warme subtropische lucht en koude polaire lucht langs het polair front. Langs westkusten matigt de oceaan de extremen (Nederlands Cfb-zeeklimaat); landinwaarts overheersen landklimaten (D).',
          metrics: [
            { label: 'Köppen-code', value: 'Cfb / Cs / Df' },
            { label: 'Hoofdwind', value: 'Westenwinden' },
            { label: 'Seizoenen', value: 'Vier duidelijke seizoenen' }
          ]
        },
        {
          id: 'kli-pool',
          index: '04',
          name: 'Polaire zone & ijskappen (E-klimaat)',
          position: [0.0, 2.46, 0.25],
          cameraPos: [0.8, 5.8, 2.8],
          cameraTarget: [0.0, 1.1, 0.0],
          summary: 'Schuine zonne-inval, lange poolnachten en hoge reflectie door sneeuw en ijs.',
          details: 'Zelfs in de poolzomer schijnt de zon onder een lage hoek. Het witte oppervlak kaatst tot 85% van het zonlicht direct terug de ruimte in (albedo-effect), waardoor temperaturen laag blijven.',
          metrics: [
            { label: 'Köppen-code', value: 'ET (toendra) / EF (ijs)' },
            { label: 'Warmste maand', value: '< 10 °C' },
            { label: 'Albedo', value: '75 – 85%' }
          ]
        },
        {
          id: 'kli-zuid',
          index: '05',
          name: 'Zuidelijk halfrond & oceanisch effect',
          position: [0.5, -1.35, 2.02],
          cameraPos: [2.2, -3.2, 5.6],
          cameraTarget: [0.0, -0.5, 0.0],
          summary: 'Spiegelbeeldige gordels met sterkere invloed van de uitgestrekte zuidelijke oceanen.',
          details: 'Doordat het zuidelijk halfrond relatief weinig landmassa op gematigde breedten heeft, waaien de zuidelijke westenwinden (‘Roaring Forties’) ongehinderd rond Antarctica.',
          metrics: [
            { label: 'Land-zeeverhouding', value: '81% oceaan' },
            { label: 'Seizoen', value: 'Tegengesteld aan NH' },
            { label: 'Windgordel', value: 'Roaring Forties' }
          ]
        }
      ],
      timeline: [
        {
          step: 1,
          period: '21 maart · Lente-equinox',
          title: 'Zon loodrecht boven de evenaar',
          description: 'Dag en nacht zijn overal op aarde even lang. De ITCZ en bijbehorende tropische neerslaggordel liggen vrijwel recht boven de evenaar.',
          stateValue: 0.25,
          cameraPos: [0.8, 0.6, 6.6],
          cameraTarget: [0.0, 0.0, 0.0],
          focusLocationId: 'kli-evenaar'
        },
        {
          step: 2,
          period: '21 juni · Noordelijke zomer',
          title: 'ITCZ schuift noordwaarts (Kreeftskeerkring)',
          description: 'Het noordelijk halfrond kantelt naar de zon toe. De tropische regengordel trekt noordwaarts richting de Sahel en voedt de Aziatische zomermoesson.',
          stateValue: 0.55,
          cameraPos: [1.6, 2.8, 5.8],
          cameraTarget: [0.0, 0.4, 0.0],
          focusLocationId: 'kli-woestijn'
        },
        {
          step: 3,
          period: '23 september · Herfst-equinox',
          title: 'Terugkeer naar evenaar & herfststormen',
          description: 'De temperatuurverschillen tussen pool en tropen nemen op het noordelijk halfrond toe, waardoor depressies langs het polair front actiever worden.',
          stateValue: 0.78,
          cameraPos: [-2.4, 4.0, 5.0],
          cameraTarget: [0.0, 0.6, 0.0],
          focusLocationId: 'kli-gematigd'
        },
        {
          step: 4,
          period: '21 december · Noordelijke winter',
          title: 'Zon boven de Steenbokskeerkring',
          description: 'Het zuidelijk halfrond ontvangt maximale zoninstraling, terwijl rond de Noordpool de poolnacht heerst en de sneeuw- en ijsgrens ver zuidwaarts reikt.',
          stateValue: 1.0,
          cameraPos: [2.0, -2.6, 5.8],
          cameraTarget: [0.0, -0.3, 0.0],
          focusLocationId: 'kli-zuid'
        }
      ]
    },

    {
      id: 'kustvormen',
      plate: 'Plaat 07',
      title: 'Klifkust (Afbraakkust)',
      subtitle: 'Golfslag, brandingsnis, klifinstorting & abrasieplatform',
      shortDesc: 'Volg stap voor stap hoe golfslag een steile rotskust uitholt tot een brandingsnis, de klif laat instorten en de kustlijn landinwaarts doet terugwijken.',
      difficulty: 'Onderbouw',
      theme: 'Exogene krachten',
      region: 'Normandië (Étretat) & Krijtkliffen van Dover',
      coordinates: '49°42′N 0°12′O',
      scale: '1 : 5.000',
      continents: ['europa', 'noord-amerika', 'oceanie', 'azie'],
      mapPin: { x: 500, y: 112, label: 'Étretat / Klifkust' },
      previewImage: 'assets/previews/klifkust.jpg',
      cardLayout: 'standard',
      directSimUrl: 'afbraakkust-3d/index.html?v=20261223d',
      externalAppUrl: 'afbraakkust-3d/index.html?v=20261223d',
      externalAppLabel: 'Open in nieuw tabblad',
      overview: [
        'Kustlandschappen worden voortdurend gevormd door de wisselwerking tussen afbraak (mariene erosie) en opbouw (sedimentatie). Langs steile rotskusten slaan golven met grote kracht tegen de voet van het gesteente, waardoor een brandingsnis ontstaat en de bovenliggende klif geleidelijk instort.',
        'Waar zeestromingen langs de kust vertragen — bijvoorbeeld bij een baai — bezinkt meegevoerd zand. Zo groeien stranden, schoorwallen (landtongen) en lagunes aan, terwijl aanlandige wind fijn strandzand opstuift tot begroeide kustduinen.'
      ],
      caseStudy: 'De krijtkliffen van Étretat in Normandië tonen klassieke afbraakvormen zoals brandingsbogen en brandingspilaren, terwijl de Nederlandse Noordzeekust een schoolvoorbeeld is van een aanslibbings- en duinkust.',
      learningGoals: [
        'Het verschil tussen een afbraakkust (klifkust) en een opbouwkust (strand- en duinkust) uitleggen.',
        'De volgorde van mariene erosie beschrijven: brandingsnis → grot → brandingsboog → brandingspilaar.',
        'Verklaren hoe het abrasieplatform ontstaat naarmate de klif landinwaarts terugwijkt.',
        'Begrijpen hoe kuststroming en wind samen schoorwallen, lagunes en duinen opbouwen.'
      ],
      glossary: [
        {
          term: 'Afbraakkust',
          level: 'onderbouw',
          def: 'Steile rots- of klifkust waar golfslag en erosie sneller gesteente wegslaan dan er wordt aangevoerd.',
          focusLocationId: 'kus-klif'
        },
        {
          term: 'Brandingsnis',
          level: 'onderbouw',
          def: 'Uitgeholde inkeping aan de voet van een klif op zeeniveau door het voortdurend beuken van golven en stenen.',
          focusLocationId: 'kus-nis'
        },
        {
          term: 'Abrasieplatform',
          level: 'bovenbouw',
          def: 'Vlakke, bij eb zichtbare rotsplaat voor de voet van een terugwijkende klif.',
          focusLocationId: 'kus-nis'
        },
        {
          term: 'Brandingsboog & pilaar',
          level: 'onderbouw',
          def: 'Een doorgebroken zeegrot (boog) waarvan het dak uiteindelijk instort, zodat een vrijstaande rotspilaar achterblijft.',
          focusLocationId: 'kus-boog'
        },
        {
          term: 'Schoorwal',
          level: 'bovenbouw',
          def: 'Smalle, door kuststroming opgebouwde zandtong die voor een baai uitgroeit en vaak een lagune afsluit.',
          focusLocationId: 'kus-baai'
        },
        {
          term: 'Duinvorming',
          level: 'onderbouw',
          def: 'Opstuiving van droog strandzand door aanlandige wind, vastgehouden door helmgras en kustvegetatie.',
          focusLocationId: 'kus-duin'
        }
      ],
      locations: [
        {
          id: 'kus-klif',
          index: '01',
          name: 'Gelaagde klifkust',
          position: [-2.4, 1.45, -0.8],
          cameraPos: [-5.8, 3.8, 4.8],
          cameraTarget: [-2.1, 0.9, -0.5],
          summary: 'Steile kustwand opgebouwd uit horizontale lagen kalk- en zandsteen.',
          details: 'Naarmate de voet van de klif wordt ondermijnd door golfslag, verliest de bovenliggende gesteentelaag zijn steun en stort omlaag. Zo wijkt de hele kustlijn stap voor stap landinwaarts terug.',
          metrics: [
            { label: 'Kusttype', value: 'Afbraakkust' },
            { label: 'Terugwijking', value: '0,1 – 1,5 m / jaar' },
            { label: 'Gesteente', value: 'Krijt- & zandsteen' }
          ]
        },
        {
          id: 'kus-nis',
          index: '02',
          name: 'Brandingsnis & abrasieplatform',
          position: [-1.75, 0.28, 0.85],
          cameraPos: [-3.8, 2.2, 5.4],
          cameraTarget: [-1.6, 0.25, 0.6],
          summary: 'Inkeping op golfhoogte met daarvoor een vlak weggeschuurd rotsplateau.',
          details: 'Zand en kiezels die door de branding worden opgetild werken als schuurmiddel tegen de klifvoet. Wat na het terugwijken van de klif onder water overblijft is een vlak abrasieplatform.',
          metrics: [
            { label: 'Erosiezone', value: 'Tussen eb & vloed' },
            { label: 'Proces', value: 'Golfslag & abrasie' },
            { label: 'Zichtbaar', value: 'Vooral bij laagwater' }
          ]
        },
        {
          id: 'kus-boog',
          index: '03',
          name: 'Brandingsboog & brandingspilaar',
          position: [-0.35, 0.55, 1.35],
          cameraPos: [0.8, 2.5, 6.0],
          cameraTarget: [-0.35, 0.4, 1.0],
          summary: 'Natuurlijke rotsboog en vrijstaande pilaar als restanten van de vroegere kaap.',
          details: 'Zwakke spleten in een vooruitstekende rotspunt worden aan beide zijden uitgehold tot een zeegrot en daarna een boog. Stort het dak van de boog in, dan blijft een losse brandingspilaar in zee staan.',
          metrics: [
            { label: 'Stadium', value: 'Grot → boog → pilaar' },
            { label: 'Voorbeeld', value: 'Étretat / Twelve Apostles' },
            { label: 'Hoogte', value: '15 – 60 m' }
          ]
        },
        {
          id: 'kus-baai',
          index: '04',
          name: 'Baai, schoorwal & lagune',
          position: [2.0, 0.16, 0.85],
          cameraPos: [5.4, 3.6, 5.2],
          cameraTarget: [1.6, 0.1, 0.5],
          summary: 'Opbouwkust waar kuststroming een gebogen zandtong voor de baai legt.',
          details: 'Waar het reliëf wijkt, neemt de golfenergie af en zakt meegevoerd zand naar de bodem. De aangroeiende schoorwal sluit het kalme water erachter deels af tot een ondiepe lagune.',
          metrics: [
            { label: 'Dominant proces', value: 'Sedimentatie' },
            { label: 'Transport', value: 'Langs- & brandingsstroom' },
            { label: 'Materiaal', value: 'Fijn kustzand' }
          ]
        },
        {
          id: 'kus-duin',
          index: '05',
          name: 'Kustduinen & begroeiing',
          position: [1.35, 1.05, -1.35],
          cameraPos: [4.6, 3.8, -4.6],
          cameraTarget: [1.0, 0.7, -1.0],
          summary: 'Door zeewind opgestoven zandruggen vastgelegd door helmgras en dennen.',
          details: 'Bij laagwater droogt het brede zandstrand op en blaast aanlandige wind zandkorrels landinwaarts. Achter pionierplanten zoals helmgras blijft het zand hangen en groeien hoge zeeweringen.',
          metrics: [
            { label: 'Vormer', value: 'Eolisch (wind)' },
            { label: 'Vegetatie', value: 'Helmgras & kustbos' },
            { label: 'Functie', value: 'Natuurlijke kustverdediging' }
          ]
        }
      ],
      timeline: [
        {
          step: 1,
          period: 'Fase I · Jonge kaap',
          title: 'Golfslag langs oorspronkelijke rotskaap',
          description: 'Oceaangolven concentreren hun energie op de vooruitstekende rotspunt en beginnen scheuren op zeeniveau uit te slijten tot een brandingsnis.',
          stateValue: 0.15,
          cameraPos: [-5.4, 3.6, 5.8],
          cameraTarget: [-1.2, 0.6, 0.2],
          focusLocationId: 'kus-klif'
        },
        {
          step: 2,
          period: 'Fase II · Uitholling',
          title: 'Vorming van brandingsnis en zeegrot',
          description: 'Door het voortdurende schuren van golven en stenen ontstaat een diepe nis. De bovenkant van de klif raakt ondermijnd en het eerste abrasieplatform wordt zichtbaar.',
          stateValue: 0.45,
          cameraPos: [-3.6, 2.4, 6.2],
          cameraTarget: [-1.4, 0.35, 0.6],
          focusLocationId: 'kus-nis'
        },
        {
          step: 3,
          period: 'Fase III · Doorbraak & zandtransport',
          title: 'Brandingsboog en groeiende schoorwal',
          description: 'De zeegrot breekt door tot een natuurlijke rotsboog, terwijl vrijgekomen zand langs de baai wordt afgezet tot een steeds langere schoorwal.',
          stateValue: 0.78,
          cameraPos: [2.2, 3.4, 6.6],
          cameraTarget: [0.2, 0.35, 0.6],
          focusLocationId: 'kus-boog'
        },
        {
          step: 4,
          period: 'Fase IV · Rijpe kust',
          title: 'Brandingspilaar, lagune en duinenrij',
          description: 'De vrijstaande brandingspilaar getuigt van de vroegere kustlijn. In de beschutte baai omsluit de schoorwal een kalme lagune voor de begroeide duinen.',
          stateValue: 1.0,
          cameraPos: [5.8, 4.2, 6.0],
          cameraTarget: [0.4, 0.3, 0.0],
          focusLocationId: 'kus-baai'
        }
      ]
    },

    {
      id: 'aanslibbingskust',
      plate: 'Plaat 08',
      title: 'Aanslibbingskust',
      subtitle: 'Sedimentatie, kustaanwas, duinvorming & duinmigratie',
      shortDesc: 'Ontdek in een grote ruimtelijke 3D-kustomgeving hoe sedimentaanvoer, aanslibbing, windtransport en duinmigratie La Dune du Pilat vormgeven.',
      difficulty: 'Onderbouw',
      theme: 'Exogene krachten',
      region: 'Bassin d’Arcachon · La Dune du Pilat (Frankrijk)',
      coordinates: '44°35′N 1°12′W',
      scale: '1 : 10.000',
      continents: ['europa'],
      mapPin: { x: 494, y: 126, label: 'La Dune du Pilat' },
      previewImage: 'assets/previews/aanslibbingskust.jpg',
      cardLayout: 'standard',
      directSimUrl: 'aanslibbingskust-3d/index.html?v=20261223d',
      externalAppUrl: 'aanslibbingskust-3d/index.html?v=20261223d',
      externalAppLabel: 'Open in nieuw tabblad',
      overview: [
        'Een aanslibbingskust ontstaat wanneer rivieren en zeestromingen meer sediment aanvoeren en afzetten dan golven kunnen wegslijten. Hierdoor groeit het strand geleidelijk zeewaarts en ontstaat een brede, zandige kustzone.',
        'Wanneer het droge strandzand door aanlandige wind landinwaarts wordt geblazen, hoopt het zich op tot steeds grotere kustduinen. Bij La Dune du Pilat in Zuidwest-Frankrijk beweegt deze gigantische duin nog altijd langzaam landinwaarts over het achterliggende dennenbos.'
      ],
      caseStudy: 'La Dune du Pilat (ca. 105 m hoog en bijna 3 km lang) is het hoogste duin van Europa en verplaatst zich door aanlandige westenwind jaarlijks 1 tot 5 meter richting het Forêt des Landes.',
      learningGoals: [
        'Uitleggen hoe rivieren en zeestromingen sediment aanvoeren naar de kust.',
        'Beschrijven waarom sediment wordt afgezet wanneer water energie verliest.',
        'Verklaren hoe de kust door aanslibbing geleidelijk zeewaarts groeit.',
        'Uitleggen hoe wind zand landinwaarts verplaatst waardoor duinen ontstaan en migreren.'
      ],
      glossary: [
        {
          term: 'Aanslibbingskust',
          level: 'onderbouw',
          def: 'Een kust waar meer sediment wordt afgezet dan afgevoerd, waardoor de kustlijn zeewaarts groeit.',
          focusLocationId: 'aan-aanslibbing'
        },
        {
          term: 'Sedimentaanvoer',
          level: 'onderbouw',
          def: 'Toevoer van zand en slib naar de kustzone door rivieren en zeestromingen.',
          focusLocationId: 'aan-sediment'
        },
        {
          term: 'Duinmigratie',
          level: 'onderbouw',
          def: 'Langzame landinwaartse verplaatsing van een duin door zandtransport over de kam.',
          focusLocationId: 'aan-migratie'
        },
        {
          term: 'Afschuivingswand',
          level: 'bovenbouw',
          def: 'De steile, windluwe landzijde van een duin waarlangs zand omlaag schuift en bos kan bedekken.',
          focusLocationId: 'aan-bos'
        }
      ],
      locations: [],
      timeline: []
    },

    {
      id: 'moesson-itcz',
      plate: 'Plaat 09',
      title: 'ITCZ & Moesson in India',
      subtitle: 'Hadleycel, luchtdruk, seizoensverschuiving & stuwingsregen',
      shortDesc: 'Verken in 4 interactieve 3D-fasen hoe de Hadleycel, de jaarlijkse verschuiving van de ITCZ en het Zuid-Aziatische reliëf de natte zomer- en droge wintermoesson aandrijven.',
      difficulty: 'Onderbouw',
      theme: 'Klimaat & Atmosfeer',
      region: 'Indische Oceaan, India & Himalaya',
      coordinates: '19°04′N 77°12′O',
      scale: '1 : 25.000.000',
      continents: ['azie', 'afrika', 'oceanie'],
      mapPin: { x: 716, y: 196, label: 'India / ITCZ & Moesson' },
      previewImage: 'assets/previews/moesson-itcz.jpg',
      cardLayout: 'standard',
      directSimUrl: 'moesson-itcz-3d/index.html?v=20261223d',
      externalAppUrl: 'moesson-itcz-3d/index.html?v=20261223d',
      externalAppLabel: 'Open in nieuw tabblad',
      overview: [
        'Rond de evenaar stijgt warme, vochtige lucht op in de Intertropische Convergentiezone (ITCZ), wat zorgt voor een lagedrukgordel met zware tropische neerslag. Rond 30° NB en ZB daalt deze lucht via de Hadleycel droog weer neer in subtropische hogedrukgebieden.',
        'Doordat het Aziatische continent in de zomer veel sneller opwarmt dan de Indische Oceaan, trekt de ITCZ in juli ver noordwaarts over Noord-India. De zuidoostpassaat steekt de evenaar over, buigt door het Corioliseffect af tot de natte zuidwestmoesson en veroorzaakt zware stuwingsregen tegen de West-Ghats en de Himalaya. In januari keert het drukpatroon om en brengt de aflandige noordoostmoesson droog, zonnig weer.'
      ],
      caseStudy: 'Mumbai en de hellingen van de West-Ghats en Assam (Cherrapunji/Mawsynram) ontvangen tijdens de zomermoesson duizenden millimeters stuwingsregen, terwijl het achterliggende Hoogland van Dekan in de regenschaduw veel droger blijft.',
      learningGoals: [
        'Het verband uitleggen tussen zonnestand, luchtdruk (H en L), de Hadleycel en de ITCZ.',
        'Verklaren waarom de ITCZ in juli veel verder noordwaarts buigt boven land dan boven de oceaan.',
        'Beschrijven hoe het Corioliseffect de ZO-passaat verandert in de aanlandige ZW-moesson.',
        'Het verschil tussen de natte zomermoesson (stuwingsregen & regenschaduw) en droge wintermoesson in India uitleggen.'
      ],
      glossary: [
        {
          term: 'ITCZ',
          level: 'onderbouw',
          def: 'Intertropische Convergentiezone: de lagedrukgordel rond de thermische evenaar waar passaten samenkomen en lucht opstijgt.',
          focusLocationId: ''
        },
        {
          term: 'Hadleycel',
          level: 'bovenbouw',
          def: 'Tropische luchtcirculatie met opstijgende lucht bij de ITCZ, bovenluchtdivergentie en dalende droge lucht rond 30° NB/ZB.',
          focusLocationId: ''
        },
        {
          term: 'Corioliseffect',
          level: 'bovenbouw',
          def: 'Afwijking van windrichtingen door de aardrotatie (naar rechts op het noordelijk halfrond, naar links op het zuidelijk halfrond).',
          focusLocationId: ''
        },
        {
          term: 'Stuwingsregen',
          level: 'onderbouw',
          def: 'Neerslag die ontstaat wanneer vochtige zeewind tegen een gebergte (zoals de West-Ghats of Himalaya) opstijgt, afkoelt en condenseert.',
          focusLocationId: ''
        }
      ],
      locations: [],
      timeline: []
    },

    {
      id: 'seizoenen',
      plate: 'Plaat 10',
      title: 'Zon, Aarde & Seizoenen',
      subtitle: 'Aardbaan, aardas-helling (23,5°), hemelbol & zonnestraalspreiding',
      shortDesc: 'Ontdek in drie gesynchroniseerde 3D- en 2D-weergaven hoe de scheefstand van de aardas (23,5°), invalshoek van zonlicht, atmosfeerweglengte en daglengte de seizoenen en poolverschijnselen veroorzaken.',
      difficulty: 'Onderbouw',
      theme: 'Klimaat & Atmosfeer',
      region: 'Mondiaal · Noordpoolcirkel tot Zuidpool',
      coordinates: '66°33′N 15°00′O',
      scale: '1 : 150.000.000',
      continents: ['europa', 'afrika', 'azie', 'noord-amerika', 'zuid-amerika', 'oceanie'],
      mapPin: { x: 525, y: 74, label: 'Noordpoolcirkel / Seizoenen' },
      previewImage: 'assets/previews/seizoenen.jpg',
      cardLayout: 'standard',
      directSimUrl: 'seizoenen-3d/index.html?v=20261223d',
      externalAppUrl: 'seizoenen-3d/index.html?v=20261223d',
      externalAppLabel: 'Open in nieuw tabblad',
      overview: [
        'De aarde draait in een jaar om de zon terwijl de aardas vast 23,5° scheef staat. Daardoor schuift de loodrechte zonnestand heen en weer tussen de Kreeftskeerkring (21 juni) en de Steenbokskeerkring (21 december).',
        'Op plaatsen met een hoge breedteligging vallen zonnestralen schuiner in: dezelfde bundel zonne-energie wordt uitgesmeerd over een groter aardoppervlak en moet een langere weg door de atmosfeer afleggen. Samen met de wisselende daglengte (tot 24 uur middernachtzon of 0 uur poolnacht boven de poolcirkels) verklaart dit de seizoenen en klimaatverschillen op aarde.'
      ],
      caseStudy: 'Vergelijk Nederland (52° NB) met de evenaar (0°), de Kreeftskeerkring (23,5° NB), het noordpoolgebied (80° NB) en het zuidelijk halfrond (35° ZB) op 21 maart, 21 juni, 23 september en 21 december.',
      learningGoals: [
        'Verklaren hoe de schuine stand van de aardas (23,5°) tijdens de baan om de zon de vier seizoenen veroorzaakt.',
        'Het verband beschrijven tussen datum, loodrechte zonnestand (evenaar en keerkringen) en daglengte.',
        'Uitleggen waarom hoge breedten kouder zijn door een kleinere invalshoek (oppervlaktespreiding) en een langere atmosfeerweglengte.',
        'Herkennen wanneer en waar middernachtzon en poolnacht optreden rond de poolcirkels (66,5° NB en ZB).'
      ],
      glossary: [
        {
          term: 'Aardas-helling (23,5°)',
          level: 'onderbouw',
          def: 'De vaste schuine stand van de aardas ten opzichte van het vlak van de aardbaan, de hoofdoorzaak van de seizoenen.',
          focusLocationId: ''
        },
        {
          term: 'Loodrechte zonnestand',
          level: 'onderbouw',
          def: 'De breedtegraad waar de zon om 12:00 zonnetijd onder een hoek van 90° recht boven het hoofd staat.',
          focusLocationId: ''
        },
        {
          term: 'Zonnestraalspreiding',
          level: 'onderbouw',
          def: 'Het uitsmeren van een even brede lichtbundel over een groter oppervlak wanneer zonlicht onder een kleinere hoek invalt.',
          focusLocationId: ''
        },
        {
          term: 'Middernachtzon & poolnacht',
          level: 'onderbouw',
          def: 'Boven de poolcirkels (66,5°) blijft de zon in de zomer 24 uur boven de horizon en in de winter 24 uur eronder.',
          focusLocationId: ''
        }
      ],
      locations: [],
      timeline: []
    },

    {
      id: 'tsunami',
      plate: 'Plaat 11',
      title: 'Tsunami & Fukushima',
      subtitle: 'Zeebeving (M 9,1), puinstroom, Fukushima & Japanse preventie',
      shortDesc: 'Volg hoe een zeebeving langs de Japantrog een tsunami met boten en puin aan land spoelt, hoe Fukushima Daiichi overstroomde en hoe Japan zich met meervoudige tsunamipreventie beschermt.',
      difficulty: 'Onderbouw',
      theme: 'Endogene krachten',
      region: 'Oost-Japan · Tōhoku & Fukushima',
      coordinates: '37°25′N 141°02′O',
      scale: '1 : 500.000',
      continents: ['azie', 'oceanie'],
      mapPin: { x: 858, y: 162, label: 'Fukushima / Japantrog', dx: 8, dy: -6, anchor: 'start' },
      cardLayout: 'standard',
      directSimUrl: 'tsunami-3d/index.html?v=20261223b',
      externalAppUrl: 'tsunami-3d/index.html?v=20261223b',
      externalAppLabel: 'Open in nieuw tabblad',
      overview: [
        'Voor de oostkust van Japan duikt de Pacifische plaat onder de continentale plaat van Honshu. Op 11 maart 2011 schoot het vastzittende breukvlak plotseling meters omhoog (M 9,1), waardoor de hele vier kilometer diepe waterkolom werd opgetild.',
        'Op open oceaan raast de golf met 800 km/u maar blijft hij minder dan een meter hoog. Bij de ondiepe kust remt het water af, stuwt op tot 14–15 meter, sleurt vissersboten, schepen en containers het kustdorp in en overspoelt de 5,7 meter hoge zeewering en noodgeneratoren van Fukushima Daiichi.'
      ],
      caseStudy: 'De Grote Oost-Japanse Ramp (11 maart 2011) bij Sendai en Fukushima Daiichi — inclusief uitgebreide vergelijking met het Japanse preventiepakket (DART-boeien & J-Alert, 15 m zeewering, kustbos, evacuatietorens en hooggelegen noodgeneratoren).',
      learningGoals: [
        'Uitleggen hoe subductie en een verticale verschuiving van de zeebodem een tsunami veroorzaken.',
        'Verklaren waarom een tsunami op open zee laag en razendsnel is, maar bij de kust afremt en metershoog opstuwt.',
        'Beschrijven hoe meegesleurd puin (boten, containers, wrakhout) en de kettingreactie bij Fukushima Daiichi tot grote schade leidden.',
        'Harde en zachte Japanse tsunamipreventie (DART-boeien, J-Alert, zeeweringen, kustbossen, evacuatietorens, ruimtelijke ordening) herkennen en vergelijken.'
      ],
      glossary: [
        {
          term: 'Zeebeving',
          level: 'onderbouw',
          def: 'Een aardbeving op de zeebodem. Alleen bij een verticale verplaatsing van de zeebodem ontstaat een grote tsunami.',
          focusLocationId: ''
        },
        {
          term: 'Opstuwing (shoaling)',
          level: 'bovenbouw',
          def: 'Het afremmen en metershoog opstapelen van een tsunamigolf zodra het water bij de kust ondiep wordt.',
          focusLocationId: ''
        },
        {
          term: 'Puinstroom (debris flow)',
          level: 'onderbouw',
          def: 'Donker, kolkend tsunamiewater gevuld met meegesleurde boten, zeecontainers, voertuigen en wrakhout.',
          focusLocationId: ''
        },
        {
          term: 'Kernsmelting (meltdown)',
          level: 'onderbouw',
          def: 'Oververhitting en smelten van kernbrandstof doordat de koeling van een reactor uitvalt, zoals in Fukushima Daiichi.',
          focusLocationId: ''
        }
      ],
      locations: [],
      timeline: []
    }
  ]
};

