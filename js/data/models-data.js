/* ==========================================================================
   GeoAtlas — Wetenschappelijke curriculum- en 3D-modeldata (VO Aardrijkskunde)
   ========================================================================== */

window.GEO_ATLAS_DATA = {
  continents: [
    {
      id: 'all',
      name: 'Wereldwijd overzicht',
      subtitle: 'Alle acht interactieve 3D-modellen',
      viewBox: [0, 0, 1000, 500],
      description: 'Selecteer een continent op de kaart om direct naar de bijbehorende geologische en klimatologische 3D-modellen in te zoomen.'
    },
    {
      id: 'europa',
      name: 'Europa',
      subtitle: 'Alpen, Zuid-Limburg, Dinarische Karst & Rijn-Maasdelta',
      viewBox: [425, 45, 200, 155],
      description: 'Europa biedt op korte afstand een rijke afwisseling van jonge plooiingsgebergten, kalksteenplateaus, glaciale dalen en rivierdelta’s.'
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
      subtitle: 'Ring van Vuur, stratovulkanen, karsttorens & Himalaya',
      viewBox: [570, 45, 360, 245],
      description: 'Thuisbasis van actieve eilandbogen zoals Japan en Indonesië, grootschalige rivierdelta’s en het Zuid-Chinese karstlandschap.'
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
      cardLayout: 'featured',
      directSimUrl: 'subduction-zone-3d/index.html',
      externalAppUrl: 'subduction-zone-3d/index.html',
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
          def: 'Het proces waarbij een zwaardere oceanische lithosfeerplaat onder een andere plaat de asthenosfeer in zakt.',
          focusLocationId: 'sub-plaat'
        },
        {
          term: 'Diepzeetrog',
          def: 'Een smalle, extreem diepe inzinking op de oceaanbodem precies op de lijn waar de duikende plaat naar beneden buigt.',
          focusLocationId: 'sub-trog'
        },
        {
          term: 'Wadati-Benioffzone',
          def: 'De schuin aflopende zone met aardbevingshaarden langs het grensvlak van de subducerende plaat.',
          focusLocationId: 'sub-beving'
        },
        {
          term: 'Partieel smelten',
          def: 'Gedeeltelijk smelten van mantelgesteente doordat water uit de duikende plaat het smeltpunt verlaagt.',
          focusLocationId: 'sub-magma'
        },
        {
          term: 'Accretiewig',
          def: 'Opgehoopt oceaansediment dat als een sneeuwschuiver van de duikende plaat wordt afgeschraapt.',
          focusLocationId: 'sub-trog'
        },
        {
          term: 'Vulkanische boog',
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
      subtitle: 'Stratovulkaan, magmakamer & eruptiedynamiek',
      shortDesc: 'Open de dwarsdoorsnede van een stratovulkaan en onderzoek de samenhang tussen magmasamenstelling, kraterpijp en gelaagde opbouw.',
      difficulty: 'Onderbouw',
      theme: 'Endogene krachten',
      region: 'Ring van Vuur · Mount Fuji & Merapi',
      coordinates: '35°21′N 138°43′O',
      scale: '1 : 50.000',
      continents: ['azie', 'europa', 'zuid-amerika', 'oceanie'],
      mapPin: { x: 842, y: 175, label: 'Mount Fuji / Japan' },
      previewImage: 'assets/previews/vulkanen.jpg',
      cardLayout: 'standard',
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
          def: 'Steile vulkaan opgebouwd uit afwisselende lagen gestolde lava en uitgeblazen vulkanische as.',
          focusLocationId: 'vul-lagen'
        },
        {
          term: 'Magmakamer',
          def: 'Ondergronds reservoir in de aardkorst waar gesmolten gesteente en gassen zich verzamelen.',
          focusLocationId: 'vul-kamer'
        },
        {
          term: 'Viscositeit',
          def: 'De mate van stroperigheid van magma; hoog silicagehalte zorgt voor een hoge viscositeit.',
          focusLocationId: 'vul-pijp'
        },
        {
          term: 'Pyroclastische stroom',
          def: 'Een razendsnelle, gloeiend hete wolk van vulkanische as, puimsteen en gassen langs de helling.',
          focusLocationId: 'vul-krater'
        },
        {
          term: 'Parasitaire kegel',
          def: 'Een kleinere nevenkrater op de flank van de hoofdvulkaan, gevoed door een zijtak van de kraterpijp.',
          focusLocationId: 'vul-zijkrater'
        },
        {
          term: 'Lahar',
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
          def: 'Een grens waar twee tektonische platen uit elkaar bewegen en nieuwe korst wordt aangemaakt.',
          focusLocationId: 'tek-rug'
        },
        {
          term: 'Mid-oceanische rug',
          def: 'Een langgerekt onderzees gebergte met een centrale slenk waar basaltisch magma naar buiten treedt.',
          focusLocationId: 'tek-rug'
        },
        {
          term: 'Asthenosfeer',
          def: 'De plastisch vervormbare bovenste mantellaag waarop de starre lithosfeerplaten bewegen.',
          focusLocationId: 'tek-mantel'
        },
        {
          term: 'Transformbreuk',
          def: 'Een dwarse breuklijn waar twee plaatsegmenten horizontaal langs elkaar schuiven zonder korstvorming.',
          focusLocationId: 'tek-transform'
        },
        {
          term: 'Ridge push',
          def: 'De duwkracht waarmee jonge, hooggelegen en warme oceaankorst van de rug af omlaag glijdt.',
          focusLocationId: 'tek-korst'
        },
        {
          term: 'Paleomagnetisme',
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
      title: 'Riviersystemen',
      subtitle: 'Van bergrivier via meanders tot kustdelta',
      shortDesc: 'Volg het volledige lengteprofiel van een rivier: steile erosie in de bovenloop, meanderende afzetting in de middenloop en deltavorming aan zee.',
      difficulty: 'Onderbouw',
      theme: 'Exogene krachten',
      region: 'Rijn-Maasbekken & Mississippi',
      coordinates: '51°55′N 4°29′O',
      scale: '1 : 250.000',
      continents: ['europa', 'noord-amerika', 'afrika', 'azie', 'zuid-amerika'],
      mapPin: { x: 484, y: 112, label: 'Rijn-Maasdelta', dx: -8, dy: -5, anchor: 'end' },
      previewImage: 'assets/previews/riviersystemen.jpg',
      cardLayout: 'tall',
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
          def: 'Het gemiddelde hoogteverschil van een rivier per kilometer lengte; bepaalt grotendeels de stroomsnelheid.',
          focusLocationId: 'riv-bovenloop'
        },
        {
          term: 'V-dal',
          def: 'Een smal, steil insnijdingsdal in de bovenloop waar verticale diepte-erosie overheerst.',
          focusLocationId: 'riv-bovenloop'
        },
        {
          term: 'Meander',
          def: 'Een natuurlijke, steeds sterker wordende lus in een rivier door zijdelingse erosie in de buitenbocht.',
          focusLocationId: 'riv-meander'
        },
        {
          term: 'Hoefijzermeer',
          def: 'Een afgesneden rivierbocht die achterblijft als stilstaand water nadat de rivier een kortere weg kiest.',
          focusLocationId: 'riv-hoefijzer'
        },
        {
          term: 'Oeverwal & komgrond',
          def: 'Grover zand bezinkt bij hoogwater direct naast de geul (oeverwal); fijne klei verderop in de lagere kommen.',
          focusLocationId: 'riv-meander'
        },
        {
          term: 'Delta',
          def: 'Waaiervormig afzettingsgebied bij een riviermonding waar de stroom zich in vertakkingen splitst.',
          focusLocationId: 'riv-delta'
        }
      ],
      locations: [
        {
          id: 'riv-bovenloop',
          index: '01',
          name: 'Bovenloop & V-dal',
          position: [-3.2, 1.85, -1.4],
          cameraPos: [-6.4, 4.4, 2.2],
          cameraTarget: [-2.8, 1.3, -1.2],
          summary: 'Groot verhang, hoge stroomsnelheid en sterke verticale diepte-erosie.',
          details: 'In het brongebied neemt het snelstromende water zware stenen en grof grind mee. Dit schurende puin zaagt de dalbodem steeds dieper uit tot een kenmerkend V-vormig dal.',
          metrics: [
            { label: 'Dominant proces', value: 'Diepte-erosie' },
            { label: 'Sediment', value: 'Keien & grof grind' },
            { label: 'Dalvorm', value: 'Smal V-dal' }
          ]
        },
        {
          id: 'riv-puinwaaier',
          index: '02',
          name: 'Dalovergang & puinwaaier',
          position: [-1.4, 0.75, -0.5],
          cameraPos: [-3.2, 3.8, 4.2],
          cameraTarget: [-1.2, 0.5, -0.3],
          summary: 'Plotselinge afname van de helling bij het verlaten van het gebergte.',
          details: 'Zodra de rivier de bergvoet bereikt, valt de stroomsnelheid terug. Het grofste grind kan niet langer worden meegevoerd en blijft waaiervormig achter.',
          metrics: [
            { label: 'Verhang', value: 'Matig tot snel dalend' },
            { label: 'Geulpatroon', value: 'Vlechtend → slingerend' },
            { label: 'Sediment', value: 'Grind & grof zand' }
          ]
        },
        {
          id: 'riv-meander',
          index: '03',
          name: 'Meanderende middenloop',
          position: [0.35, 0.25, 0.65],
          cameraPos: [0.8, 3.6, 5.4],
          cameraTarget: [0.4, 0.1, 0.5],
          summary: 'Zijdelingse erosie in de buitenbocht en zandafzetting in de binnenbocht.',
          details: 'In de buitenbocht stroomt het water sneller en schuurt de oever weg (stootoever). In de luwe binnenbocht zakt de snelheid en groeit een zandbank aan (glij-oever).',
          metrics: [
            { label: 'Buitenbocht', value: 'Erosie (stootoever)' },
            { label: 'Binnenbocht', value: 'Sedimentatie (glij-oever)' },
            { label: 'Sediment', value: 'Zand & fijn grind' }
          ]
        },
        {
          id: 'riv-hoefijzer',
          index: '04',
          name: 'Hoefijzermeer (afgesneden lus)',
          position: [1.35, 0.22, -0.95],
          cameraPos: [3.2, 3.8, -4.2],
          cameraTarget: [1.2, 0.1, -0.8],
          summary: 'Oude rivierbocht die bij hoogwater door de rivier is afgesneden.',
          details: 'Wanneer twee buitenbochten elkaar bijna raken, breekt de rivier bij hoogwater door de smalle landengte. De oude bocht slibt aan beide einden dicht en vormt een stilstaand meer.',
          metrics: [
            { label: 'Ontstaan', value: 'Meanderhals-doorbraak' },
            { label: 'Watertype', value: 'Stilstaand / verlandend' },
            { label: 'Ecologie', value: 'Rijke riviernatuur' }
          ]
        },
        {
          id: 'riv-delta',
          index: '05',
          name: 'Benedenloop & kustdelta',
          position: [3.2, 0.1, 0.5],
          cameraPos: [6.8, 3.8, 4.8],
          cameraTarget: [2.8, 0.0, 0.4],
          summary: 'Uitwaaierende rivierarmen die klei en slib afzetten waar de rivier in zee uitmondt.',
          details: 'Bij het bereiken van de stille zee valt de stroming stil. Zelfs het fijnste slib zinkt naar de bodem en bouwt eilanden en zandplaten op, waardoor de rivier zich steeds opnieuw vertakt.',
          metrics: [
            { label: 'Dominant proces', value: 'Sedimentatie' },
            { label: 'Sediment', value: 'Fijn zand, klei & slib' },
            { label: 'Verhang', value: '< 10 cm / km' }
          ]
        }
      ],
      timeline: [
        {
          step: 1,
          period: 'Traject 1 · Brongebied',
          title: 'Steile insnijding in het gebergte',
          description: 'Regen- en smeltwater verzamelen zich in smalle bergbeken. Door het steile verhang overheerst diepte-erosie en ontstaat een V-dal.',
          stateValue: 0.15,
          cameraPos: [-6.4, 4.4, 2.8],
          cameraTarget: [-2.6, 1.2, -1.0],
          focusLocationId: 'riv-bovenloop'
        },
        {
          step: 2,
          period: 'Traject 2 · Middenloop',
          title: 'Groei van riviermeanders',
          description: 'In het bredere dal slingert de rivier. De buitenbochten schuren steeds verder uit, waardoor de rivierlussen breder en sterker gekromd raken.',
          stateValue: 0.5,
          cameraPos: [0.6, 4.2, 5.6],
          cameraTarget: [0.3, 0.15, 0.3],
          focusLocationId: 'riv-meander'
        },
        {
          step: 3,
          period: 'Traject 3 · Hoogwater',
          title: 'Doorbraak en hoefijzermeer',
          description: 'Een piekafvoer breekt door de smalle meanderhals. De stroom kiest de kortere route en laat een boogvormig hoefijzermeer achter in de uiterwaard.',
          stateValue: 0.8,
          cameraPos: [2.8, 4.2, -4.4],
          cameraTarget: [1.1, 0.1, -0.6],
          focusLocationId: 'riv-hoefijzer'
        },
        {
          step: 4,
          period: 'Traject 4 · Monding',
          title: 'Opbouw van de kustdelta',
          description: 'Miljoenen tonnen klei en zand bezinken aan de kustlijn en bouwen een vertakt deltalandschap uit in de ondiepe kustzee.',
          stateValue: 1.0,
          cameraPos: [6.6, 4.0, 5.2],
          cameraTarget: [2.5, 0.0, 0.3],
          focusLocationId: 'riv-delta'
        }
      ]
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
      cardLayout: 'featured',
      directSimUrl: 'gletsjer-simulatie-3d/index.html',
      externalAppUrl: 'gletsjer-simulatie-3d/index.html',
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
          def: 'Het hooggelegen deel van de gletsjer waar jaarlijks meer sneeuw valt dan er in de zomer smelt.',
          focusLocationId: 'gle-firn'
        },
        {
          term: 'Ablatiezone',
          def: 'Het lagere deel onder de evenwichtslijn waar smelten en verdampen overheersen.',
          focusLocationId: 'gle-tong'
        },
        {
          term: 'U-dal (trogdal)',
          def: 'Breed gletsjerdal met steile wanden en een vlakke bodem, uitgesleten door bewegend land- of dal-ijs.',
          focusLocationId: 'gle-udal'
        },
        {
          term: 'Morene',
          def: 'Ongesorteerde puinwal van keien, grind en leem die door de gletsjer is vervoerd en achtergelaten.',
          focusLocationId: 'gle-morene'
        },
        {
          term: 'Gletsjerspleet (crevasse)',
          def: 'Diepe scheur in het bovenste, brosse ijs wanneer de gletsjer over een drempel of bocht beweegt.',
          focusLocationId: 'gle-tong'
        },
        {
          term: 'Gletsjerpoort',
          def: 'Gewelfde ijsopening aan de gletsjertong waar het subglaciale smeltwater als gletsjerrivier naar buiten stroomt.',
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
      id: 'karstlandschappen',
      plate: 'Plaat 06',
      title: 'Karstlandschappen',
      subtitle: 'Chemische verwering, dolines & druipsteengrotten',
      shortDesc: 'Kijk onder een kalksteenplateau en zie hoe zwak zuur regenwater scheuren oplost tot dolines, ondergrondse rivieren en grottenstelsels.',
      difficulty: 'Bovenbouw',
      theme: 'Exogene krachten',
      region: 'Dinarische Karst (Slovenië) & Guilin',
      coordinates: '45°46′N 14°12′O',
      scale: '1 : 15.000',
      continents: ['europa', 'azie', 'noord-amerika'],
      mapPin: { x: 528, y: 141, label: 'Kras / Slovenië', dx: 8, dy: 10, anchor: 'start' },
      previewImage: 'assets/previews/karstlandschappen.jpg',
      cardLayout: 'standard',
      overview: [
        'Karst ontstaat in dikke pakketten goed oplosbaar gesteente, vooral kalksteen (calciumcarbonaat, CaCO₃). Regenwater neemt uit de lucht en de bodem CO₂ op, waardoor zwak koolzuur (H₂CO₃) ontstaat dat kalk langzaam oplost.',
        'Water zakt via verticale spleten (diaklazen) weg in de ondergrond. Daardoor ontbreken oppervlakterivieren vaak op een karstplateau en ontwikkelt zich een spectaculair ondergronds stelsel van gangen, grotten, druipstenen en plotseling opduikende karstbronnen.'
      ],
      caseStudy: 'Het Sloveense Kras-plateau (Postojna en Škocjan) gaf zijn naam aan alle karstverschijnselen wereldwijd. Ook de Belgische Ardennen (Grotten van Han) kennen duidelijke karst.',
      learningGoals: [
        'De chemische verweringsreactie van kalksteen door koolzuurhoudend water in eigen woorden uitleggen.',
        'Oppervlaktevormen (dolines, poljes, verdwijngaten) verbinden met ondergrondse holten.',
        'Het verschil tussen stalactieten, stalagmieten en druipsteenzuilen verklaren via neerslag van kalk.',
        'Begrijpen waarom karstgebieden vaak droog aan het oppervlak zijn ondanks hoge neerslag.'
      ],
      glossary: [
        {
          term: 'Chemische verwering',
          def: 'Afbraak van gesteente door chemische reacties, zoals het oplossen van kalksteen door koolzuur.',
          focusLocationId: 'kar-doline'
        },
        {
          term: 'Doline',
          def: 'Trechter- of komvormige inzinking in het kalksteenplateau door oplossing of instorting van een grotplafond.',
          focusLocationId: 'kar-doline'
        },
        {
          term: 'Polje',
          def: 'Grote, vlakke karstvlakte met vruchtbare verweringsklei (terra rossa), omsloten door steile kalkhellingen.',
          focusLocationId: 'kar-polje'
        },
        {
          term: 'Ponor (verdwijngat)',
          def: 'Opening waar een oppervlaktebeek plotseling de kalkstenen ondergrond in verdwijnt.',
          focusLocationId: 'kar-polje'
        },
        {
          term: 'Stalactiet & stalagmiet',
          def: 'Druipsteenvormen die ontstaan wanneer CO₂ ontwijkt uit druppelend water en calciumcarbonaat weer neerslaat.',
          focusLocationId: 'kar-grot'
        },
        {
          term: 'Karstbron (vauclusebron)',
          def: 'Krachtige bron aan de voet van het kalkmassief waar een ondergrondse rivier weer aan de dag treedt.',
          focusLocationId: 'kar-bron'
        }
      ],
      locations: [
        {
          id: 'kar-doline',
          index: '01',
          name: 'Oplossings- en instortingsdoline',
          position: [-1.7, 1.55, 0.3],
          cameraPos: [-5.0, 4.4, 4.4],
          cameraTarget: [-1.6, 1.1, 0.2],
          summary: 'Trechtervormige kuil op het plateau waar regenwater geconcentreerd de bodem inzakt.',
          details: 'Op kruispunten van verticale rotsspleten lost het kalksteen het snelst op. Wanneer een onderliggende grot te groot wordt, kan het plafond instorten tot een steilwandige instortingsdoline.',
          metrics: [
            { label: 'Diameter', value: '10 – 200 m' },
            { label: 'Reactie', value: 'CaCO₃ + H₂O + CO₂' },
            { label: 'Bodemvulling', value: 'Terra rossa (klei)' }
          ]
        },
        {
          id: 'kar-polje',
          index: '02',
          name: 'Polje & verdwijngat (ponor)',
          position: [1.5, 1.35, -0.8],
          cameraPos: [4.8, 4.2, -3.6],
          cameraTarget: [1.3, 1.0, -0.6],
          summary: 'Uitgestrekte vlakke depressie waar een beek via een ponor ondergronds verdwijnt.',
          details: 'Een polje ontstaat vaak door het samengroeien van meerdere dolines en tektonische breuken. De onoplosbare rode kleiresten op de bodem maken landbouw mogelijk in een verder rotsachtig gebied.',
          metrics: [
            { label: 'Breedte', value: '0,5 – 10 km' },
            { label: 'Afwatering', value: 'Onderaards via ponor' },
            { label: 'Seizoenseffect', value: 'Periodiek onder water' }
          ]
        },
        {
          id: 'kar-grot',
          index: '03',
          name: 'Druipsteengrot (stalactieten)',
          position: [-0.2, -0.35, 1.55],
          cameraPos: [0.4, 0.2, 6.4],
          cameraTarget: [-0.2, -0.35, 0.5],
          summary: 'Uitgeholde kalksteenkamer met aangroeiende calcietpegels aan plafond en vloer.',
          details: 'Wanneer kalkverzadigd water een met lucht gevulde grot binnendruppelt, ontwijkt CO₂. Daardoor slaat opgeloste kalk neer: druppel voor druppel groeien stalactieten (boven) en stalagmieten (onder).',
          metrics: [
            { label: 'Groeisnelheid', value: '0,1 – 1 mm / jaar' },
            { label: 'Mineraal', value: 'Calciet (CaCO₃)' },
            { label: 'Temperatuur', value: 'Constant 9 – 12 °C' }
          ]
        },
        {
          id: 'kar-rivier',
          index: '04',
          name: 'Ondergrondse karstrivier',
          position: [0.8, -1.15, 1.4],
          cameraPos: [2.6, -0.5, 6.8],
          cameraTarget: [0.8, -1.0, 0.3],
          summary: 'Volledige waterloop die door onderaardse tunnels boven een ondoorlatende kleilaag stroomt.',
          details: 'Op de grens tussen het doorlatende kalksteen en een ondoorlatende ondergrond (schalie of klei) bundelt het grondwater zich tot een snelstromende grot-rivier.',
          metrics: [
            { label: 'Niveau', value: 'Grondwaterspiegel' },
            { label: 'Erosie', value: 'Chemisch & mechanisch' },
            { label: 'Basislaag', value: 'Ondoorlatend gesteente' }
          ]
        },
        {
          id: 'kar-bron',
          index: '05',
          name: 'Karstbron aan de dalvoet',
          position: [3.2, -0.95, 0.6],
          cameraPos: [6.8, 1.4, 4.4],
          cameraTarget: [2.6, -0.8, 0.4],
          summary: 'Krachtige bron waar het ondergrondse rivierwater plotseling weer aan het oppervlak komt.',
          details: 'Waar het dal dieper ligt dan de kalksteenbasis, stroomt het verzamelde grotwater met groot debiet uit de rotswand en vormt direct een volwaardige rivier.',
          metrics: [
            { label: 'Waterkwaliteit', value: 'Kalkrijk & helder' },
            { label: 'Debiet', value: 'Sterk wisselend na regen' },
            { label: 'Voorbeeld', value: 'Fontaine-de-Vaucluse' }
          ]
        }
      ],
      timeline: [
        {
          step: 1,
          period: 'Fase I · Spleetvorming',
          title: 'Infiltratie langs verticale diaklazen',
          description: 'Koolzuurhoudend regenwater dringt binnen via fijne breukjes en laagvlakken in het nog vlakke kalksteenplateau.',
          stateValue: 0.15,
          cameraPos: [-4.6, 4.4, 5.2],
          cameraTarget: [0.0, 0.8, 0.0],
          focusLocationId: 'kar-doline'
        },
        {
          step: 2,
          period: 'Fase II · Oplossing',
          title: 'Vorming van dolines en gangen',
          description: 'De spleten verwijden zich tot trechtervormige dolines aan het oppervlak en verbonden watergangen op grondwaterniveau.',
          stateValue: 0.5,
          cameraPos: [0.6, 1.8, 7.2],
          cameraTarget: [0.0, 0.0, 0.0],
          focusLocationId: 'kar-rivier'
        },
        {
          step: 3,
          period: 'Fase III · Volgroeide karst',
          title: 'Drooggevallen grotten & druipsteen',
          description: 'Wanneer de rivier zich dieper insnijdt, vallen hogere grotten droog. In deze luchtholten beginnen stalactieten en stalagmieten aan te groeien.',
          stateValue: 0.82,
          cameraPos: [0.8, 0.5, 6.6],
          cameraTarget: [0.0, -0.3, 0.4],
          focusLocationId: 'kar-grot'
        },
        {
          step: 4,
          period: 'Fase IV · Laat stadium',
          title: 'Instorting, polje & krachtige karstbron',
          description: 'Grotplafonds storten deels in tot steile dalen en brede poljes; bijna alle afwatering verloopt via de ondergrondse rivier richting de karstbron.',
          stateValue: 1.0,
          cameraPos: [6.2, 2.8, 5.4],
          cameraTarget: [0.8, -0.2, 0.0],
          focusLocationId: 'kar-bron'
        }
      ]
    },

    {
      id: 'zuid-limburg',
      plate: 'Plaat 07',
      title: 'Zuid-Limburgse geologie',
      subtitle: 'Krijtlagen, Maasterrassen, lössdek & holle wegen',
      shortDesc: 'Ontdek waarom Zuid-Limburg als enige regio van Nederland een heuvelland is: van tropische Krijtzee en steenkool tot Maasterrassen en löss.',
      difficulty: 'Verdieping',
      theme: 'Geologie van Nederland',
      region: 'Zuid-Limburg · Sint-Pietersberg & Geuldal',
      coordinates: '50°50′N 5°41′O',
      scale: '1 : 50.000',
      continents: ['europa'],
      mapPin: { x: 499, y: 121, label: 'Zuid-Limburg', dx: 8, dy: -6, anchor: 'start' },
      previewImage: 'assets/previews/zuid-limburg.jpg',
      cardLayout: 'tall',
      overview: [
        'In tegenstelling tot het vlakke, jonge Holocene West-Nederland komen in Zuid-Limburg zeer oude gesteentelagen dicht aan het oppervlak. Door tektonische opheffing van de Ardennen werd dit gebied langzaam omhoog gedrukt.',
        'De Maas en zijrivieren zoals de Geul sneden zich tijdens het Pleistoceen telkens opnieuw in het stijgende landschap in. Dat schiep een trappenlandschap van rivierterassen, later afgedekt door een vruchtbare deken van door wind aangevoerde löss. Diep onder het landschap rusten Krijtkalksteen (mergel) en steenkoollagen uit het Carboon.'
      ],
      caseStudy: 'In de Sint-Pietersberg bij Maastricht en het Geuldal bij Valkenburg zijn de gele kalksteenlagen (Maastrichtien, circa 66 miljoen jaar oud), vuursteenbanden en diepe holle wegen direct in het veld te bestuderen.',
      learningGoals: [
        'De geologische opbouw van Zuid-Limburg van oud naar jong (Carboon, Krijt, Maasgrind, löss) ordenen.',
        'Het ontstaan van rivierterrassen verklaren door het samenspel van tektonische opheffing en ijstijden.',
        'Uitleggen hoe löss tijdens de laatste ijstijd (Weichselien) werd afgezet en waarom het gevoelig is voor bodemerosie.',
        'Het landschap van plateaus, hellingbossen, holle wegen en mergelgroeven koppelen aan de ondergrond.'
      ],
      glossary: [
        {
          term: 'Maastrichtse kalksteen (mergel)',
          def: 'Zachte, lichtgele kalksteen uit het Laat-Krijt (≈ 66 mln jaar geleden), gevormd uit schelpen in een warme zee.',
          focusLocationId: 'zl-krijt'
        },
        {
          term: 'Maasterrassen',
          def: 'Trapsgewijs gelegen oude rivierbeddingen met grind, ontstaan door opheffing van het gebied en herhaalde insnijding.',
          focusLocationId: 'zl-terras'
        },
        {
          term: 'Löss',
          def: 'Zeer fijn, vruchtbaar silt dat tijdens koude, droge ijstijden door de wind over de plateaus werd afgezet.',
          focusLocationId: 'zl-loss'
        },
        {
          term: 'Holle weg',
          def: 'Diep uitgesleten landweg in een lösshelling door eeuwenlang verkeer en afstromend regenwater.',
          focusLocationId: 'zl-holleweg'
        },
        {
          term: 'Carboon & steenkool',
          def: 'Diepe, 300 miljoen jaar oude aardlagen met ingekoolde moerasbossen die vroeger in Zuid-Limburg werden gewonnen.',
          focusLocationId: 'zl-carboon'
        },
        {
          term: 'Tektonische opheffing',
          def: 'Langzame opwaartse beweging van het Ardennen-Rijnmassief, waardoor rivieren zich diep kunnen insnijden.',
          focusLocationId: 'zl-terras'
        }
      ],
      locations: [
        {
          id: 'zl-carboon',
          index: '01',
          name: 'Carboon-ondergrond & steenkool',
          position: [-0.8, -1.65, 1.8],
          cameraPos: [-1.0, -0.5, 7.2],
          cameraTarget: [-0.6, -1.4, 0.5],
          summary: 'Oude gesteentelagen met dunne zwarte steenkoollagen uit tropische moerasbossen.',
          details: 'Ongeveer 310 miljoen jaar geleden lag Nederland nabij de evenaar. Afgestorven plantenresten in uitgestrekte moerassen werden onder hoge druk en temperatuur omgezet in steenkool en schalie.',
          metrics: [
            { label: 'Ouderdom', value: '≈ 310 miljoen jaar' },
            { label: 'Gesteente', value: 'Schalie, zandsteen & kool' },
            { label: 'Voormalig gebruik', value: 'Limburgse mijnbouw' }
          ]
        },
        {
          id: 'zl-krijt',
          index: '02',
          name: 'Krijtkalksteen (mergel) & groeven',
          position: [0.6, -0.65, 1.75],
          cameraPos: [2.2, 0.3, 6.8],
          cameraTarget: [0.5, -0.6, 0.5],
          summary: 'Dikke lichtgele kalkpakketten afgezet in een subtropische Krijtzee vol fossielen.',
          details: 'Het zachte Limburgse kalksteen (in de volksmond mergel) bestaat uit miljarden kalkskeletjes van zeedieren, onderbroken door donkere vuursteenlagen. Mensen hakten hier eeuwenlang bouwblokken uit, wat uitgestrekte gangenstelsels opleverde.',
          metrics: [
            { label: 'Tijdvak', value: 'Laat-Krijt (66 mln jr)' },
            { label: 'Fossiel', value: 'Mosasaurus & zee-egels' },
            { label: 'Kenmerk', value: 'Kalksteen + vuursteen' }
          ]
        },
        {
          id: 'zl-terras',
          index: '03',
          name: 'Grindlagen & Maasterrassen',
          position: [-1.8, 0.55, 0.8],
          cameraPos: [-5.6, 3.0, 5.2],
          cameraTarget: [-1.4, 0.4, 0.3],
          summary: 'Trapsgewijze dalwanden met grof Maasgrind uit de Ardennen en Vogezen.',
          details: 'In koude perioden legde de vlechtende Maas dikke grindpakketten neer; in warmere fasen en door doorgaande bodemstijging sneed de rivier zich weer in. Zo bleven oude rivierbodems hoog op de hellingen liggen.',
          metrics: [
            { label: 'Tijdvak', value: 'Pleistoceen' },
            { label: 'Sediment', value: 'Ardennen-grind & zand' },
            { label: 'Hoogteverschil', value: 'Tot 120 m boven Maas' }
          ]
        },
        {
          id: 'zl-loss',
          index: '04',
          name: 'Plateau met vruchtbaar lössdek',
          position: [2.1, 1.35, -0.5],
          cameraPos: [5.8, 3.8, 4.2],
          cameraTarget: [1.6, 1.0, -0.2],
          summary: 'Door poolwinden aangevoerde fijne siltlaag op de hogere plateaus.',
          details: 'Tijdens de laatste ijstijd waaide fijn stof uit de droge Noordzeebodem en riviervlakten naar het zuiden en bleef liggen op de Zuid-Limburgse heuvels. Löss houdt water uitstekend vast en is zeer geschikt voor akkerbouw en fruitteelt.',
          metrics: [
            { label: 'Afzetting', value: 'Eolisch (wind, Weichselien)' },
            { label: 'Korrelgrootte', value: 'Silt (2 – 63 µm)' },
            { label: 'Risico', value: 'Modderstromen bij zware regen' }
          ]
        },
        {
          id: 'zl-holleweg',
          index: '05',
          name: 'Maasdal & holle weg',
          position: [-2.7, 0.15, -0.5],
          cameraPos: [-6.4, 2.8, -3.4],
          cameraTarget: [-2.2, 0.1, -0.3],
          summary: 'Het actieve rivierdal beneden en steil uitgesleten landwegen op de dalflank.',
          details: 'Waar karrensporen de beschermende grasmat op een lösshelling openbraken, spoelde afstromend regenwater de weg meters diep uit. De begroeide steilwanden vormen vandaag unieke ecologische corridors.',
          metrics: [
            { label: 'Diepte holle weg', value: '3 – 10 m uitgesleten' },
            { label: 'Riviersysteem', value: 'Maas & Geul' },
            { label: 'Landschapstype', value: 'Plateau- en dallandschap' }
          ]
        }
      ],
      timeline: [
        {
          step: 1,
          period: '310 – 66 mln jaar geleden',
          title: 'Carboon-moerassen & warme Krijtzee',
          description: 'Diep onder de huidige bodem worden eerst Carboonlagen met steenkool gevormd, later bedekt door dikke kalklagen van een subtropische Krijtzee.',
          stateValue: 0.15,
          cameraPos: [1.4, 0.8, 7.6],
          cameraTarget: [0.0, -0.8, 0.4],
          focusLocationId: 'zl-krijt'
        },
        {
          step: 2,
          period: '2,5 – 0,2 mln jaar · Pleistoceen',
          title: 'Opheffing & vorming van Maasterrassen',
          description: 'De Ardennen en Zuid-Limburg komen langzaam omhoog. De Maas snijdt zich stapsgewijs steeds dieper in en laat grindterrassen achter op de hellingen.',
          stateValue: 0.55,
          cameraPos: [-5.6, 3.2, 5.4],
          cameraTarget: [-1.0, 0.4, 0.2],
          focusLocationId: 'zl-terras'
        },
        {
          step: 3,
          period: '70.000 – 12.000 jaar · Weichselien',
          title: 'Afzetting van het lössdek',
          description: 'Koude poolwinden blazen een metersdikke, gelige laag vruchtbare löss over de grindplateaus en zachte hellingen.',
          stateValue: 0.82,
          cameraPos: [5.6, 3.8, 4.6],
          cameraTarget: [1.2, 0.9, 0.0],
          focusLocationId: 'zl-loss'
        },
        {
          step: 4,
          period: 'Holoceen · Heden',
          title: 'Cultuurlandschap met holle wegen & groeven',
          description: 'Menselijk landgebruik, akkerbouw op de plateaus, mergelwinning en uitgesleten holle wegen geven het huidige Zuid-Limburgse heuvelland zijn unieke karakter.',
          stateValue: 1.0,
          cameraPos: [-5.8, 3.4, 5.0],
          cameraTarget: [0.0, 0.3, 0.0],
          focusLocationId: 'zl-holleweg'
        }
      ]
    },

    {
      id: 'klimaatzones',
      plate: 'Plaat 08',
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
          def: 'De afstand in graden ten noorden of zuiden van de evenaar; de belangrijkste factor voor zoninstraling.',
          focusLocationId: 'kli-evenaar'
        },
        {
          term: 'ITCZ',
          def: 'Intertropische Convergentiezone: lagedrukgordel nabij de evenaar waar passaten samenkomen en lucht opstijgt.',
          focusLocationId: 'kli-evenaar'
        },
        {
          term: 'Hadley-cel',
          def: 'Tropische luchtcirculatie waarbij warme lucht stijgt bij de evenaar en droog neerdaalt rond 30° breedte.',
          focusLocationId: 'kli-woestijn'
        },
        {
          term: 'Köppen-classificatie',
          def: 'Wereldwijd klimaatsysteem (A tropisch, B droog, C gematigd, D land, E pool) op basis van temperatuur en neerslag.',
          focusLocationId: 'kli-gematigd'
        },
        {
          term: 'Corioliseffect',
          def: 'Afwijking van windrichtingen door de aardrotatie (naar rechts op het noordelijk halfrond, links op het zuidelijk).',
          focusLocationId: 'kli-gematigd'
        },
        {
          term: 'Albedo',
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
    }
  ]
};
