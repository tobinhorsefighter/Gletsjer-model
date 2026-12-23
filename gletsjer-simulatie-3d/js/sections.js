/* All 8 Educational Sections in Dutch: Content, Exact Required Hotspots/Popups, Controls & Camera Presets */
window.GlacierSim = window.GlacierSim || {};

(function (GS) {
  function buildSections() {
    const T = GS.Terrain;

    return [
      // =========================================================
      // SECTION 1: PRE-GLACIAL LANDSCAPE
      // =========================================================
      {
        id: 'pre-glacial',
        num: 1,
        shortTitle: 'V-dal',
        title: 'Pre-glaciaal landschap',
        description:
          'Voordat de ijstijd begon, stroomde een snelstromende bergrivier door dit steile Alpengebergte. Door verticale riviererosie sleet het water een smal, diep V-vormig dal uit tussen hoge rotswanden.',
        cameraPos: [14, 52, 114],
        cameraTarget: [-8, 12, 8],
        legend: [
          { color: '#38bdf8', label: 'Bergrivier (verticale riviererosie)' },
          { color: '#4d7c47', label: 'Alpiene dalhelling (vegetatie)' },
          { color: '#7a7f87', label: 'Steile graniet- en kalksteenwanden' },
          { color: '#f1f5f9', label: 'Hoge sneeuwtoppen (> 3000 m)' }
        ],
        hotspots: [
          {
            id: 'vdal',
            label: 'V-dal',
            popup:
              'Dit is een V-dal. Het is uitgesleten door een rivier voordat er een gletsjer aanwezig was.',
            details:
              'Een rivier schuurt vooral omlaag (diepte-erosie). Doordat de hellingen daarna verweren en afbrokkelen, ontstaat een typische smalle V-vormige dwarsdoorsnede.',
            photo: {
              key: 'vdal',
              src: 'img/vdal-praktijk.jpg',
              title: 'In het echt: een V-dal in het hooggebergte',
              alt: 'Echte foto van een smal, diep V-dal tussen groene berghellingen',
              caption: 'Een typisch V-vormig bergdal met steile, naar elkaar toelopende hellingen.'
            },
            getPos: () => {
              const z = 14;
              const cx = T.valleyCenterX(z);
              return { x: cx, y: T.getTerrainHeight(cx, z, 0) + 4.5, z };
            }
          },
          {
            id: 'bergrivier',
            label: 'Bergrivier',
            popup:
              'De snelstromende bergrivier neemt stenen en zand mee en schuurt de dalbodem steeds dieper uit.',
            details:
              'Het hoogteverschil tussen de hoge toppen en het dal zorgt voor een hoge stroomsnelheid en sterke erosiekracht.',
            getPos: () => {
              const z = 44;
              const cx = T.valleyCenterX(z);
              return { x: cx, y: T.getTerrainHeight(cx, z, 0) + 2.8, z };
            }
          }
        ]
      },

      // =========================================================
      // SECTION 2: GLACIER FORMATION (FIRNBEKKEN)
      // =========================================================
      {
        id: 'formation',
        num: 2,
        shortTitle: 'Vorming',
        title: 'Gletsjervorming & Firnbekken',
        description:
          'Wanneer het klimaat afkoelt, valt er hoog in de bergen duizenden jaren lang meer sneeuw dan er in de zomer smelt. In het komvormige firnbekken wordt de sneeuw onder zijn eigen gewicht samengeperst tot korrelige firn en uiteindelijk tot dicht, blauw gletsjerijs.',
        cameraPos: [26, 68, 38],
        cameraTarget: [-10, 28, -44],
        legend: [
          { color: '#ffffff', label: 'Verse sneeuw (dichtheid ~0,1 g/cm³)' },
          { color: '#9fd3f7', label: 'Firn — samengeperste korrels (~0,55 g/cm³)' },
          { color: '#1e78be', label: 'Gletsjerijs — lucht uitgedreven (~0,90 g/cm³)' },
          { color: '#6b7280', label: 'Alpiene rotsbodem (keteldal)' }
        ],
        hotspots: [
          {
            id: 'firnbekken',
            label: 'Firnbekken',
            popup:
              'Hier ontstaat de gletsjer doordat sneeuw zich jarenlang ophoopt en wordt samengeperst tot ijs.',
            details:
              'Het firnbekken (accumulatiegebied) ligt hoog boven de sneeuwgrens in een komvormig keteldal. Onder de druk van nieuwe sneeuwlagen verdwijnt de lucht tussen de sneeuwkristallen.',
            getPos: () => {
              const z = -48;
              const cx = T.valleyCenterX(z);
              return { x: cx, y: T.getTerrainHeight(cx, z, 0.25) + 12.5, z };
            }
          },
          {
            id: 'firn',
            label: 'Firn',
            popup:
              'Firn is meerjarige, korrelige sneeuw die onder het gewicht van nieuwe sneeuwlagen deels is samengeperst en de tussenfase vormt tussen verse sneeuw en gletsjerijs.',
            details:
              'Verse sneeuw bestaat voor ongeveer 90% uit lucht. Door smelten, opnieuw bevriezen en toenemende druk zakt het luchtgehalte terug naar 20–30% (firn) en ontstaat uiteindelijk massief gletsjerijs met kleine opgesloten luchtbelletjes.',
            photo: {
              key: 'firn',
              src: 'img/firn-diagram.jpg',
              contain: true,
              title: 'Schema: van sneeuw via firn naar gletsjerijs',
              alt: 'Schema van de samendrukking van sneeuw (90% lucht) via grofkorrelige sneeuw (50% lucht) en firn (20-30% lucht) naar gletsjerijs',
              caption: 'Onder druk verdwijnt steeds meer lucht tussen de sneeuwkristallen: van verse sneeuw (90% lucht) via firn (20–30% lucht) naar gletsjerijs.'
            },
            getPos: () => {
              const z = -32.2;
              const cx = T.valleyCenterX(z) - 6.8;
              return { x: cx, y: T.getTerrainHeight(cx, z, 0.25) + 8.0, z };
            }
          },
          {
            id: 'ijslagen',
            label: 'Sneeuw → Firn → IJs',
            popup:
              'In de dwarsdoorsnede zie je de verticale overgang: lichte witte sneeuw bovenop, korrelige firn in het midden en blauw gletsjerijs onderaan.',
            details:
              'Door de enorme druk van tientallen meters sneeuw herkristalliseert firn tot massief gletsjerijs. Blauw licht wordt minder geabsorbeerd, waardoor oud drukijs diepblauw kleurt.',
            getPos: () => {
              const z = -32.2;
              const cx = T.valleyCenterX(z) + 5.2;
              return { x: cx, y: T.getTerrainHeight(cx, z, 0.25) + 6.5, z };
            }
          }
        ]
      },

      // =========================================================
      // SECTION 3: GLACIER MOVEMENT
      // =========================================================
      {
        id: 'movement',
        num: 3,
        shortTitle: 'Beweging',
        title: 'Gletsjerbeweging & Effect op het land',
        description:
          'Zodra het ijs dik genoeg is (circa 30–50 meter), begint de hele gletsjer langzaam dalwaarts te stromen. Volg via de tijdlijn (0–50 jaar) hoe het ijs, de meetpalen en rotsblokken vooruitschuiven én hoe de zware ijsmassa het dal breder en dieper uitschurt en een groeiende puinwal voor zich uit duwt.',
        cameraPos: [26, 66, 98],
        cameraTarget: [-10, 14, 4],
        legend: [
          { color: '#f8fafc', label: 'Startlijn (t = 0 jr) — vaste referentie op de rotswand' },
          { color: '#fb923c', label: 'Meetpalen & sporen — parabolische vervorming over tijd' },
          { color: '#38bdf8', label: 'Stromend ijs, pijlen & gletsjerspleten' },
          { color: '#8d8170', label: 'Effect op het land — dalerosie & opgeduwde puinwal' }
        ],
        hotspots: [
          {
            id: 'meetpalen',
            label: 'Meetpalen (tijdmeting)',
            popup:
              'Deze rij meetpalen start op t = 0 jaar in een rechte lijn. Naarmate de jaren verstrijken, buigt de rij steeds verder krom omdat het ijs in het midden sneller stroomt dan langs de randen.',
            details:
              'Langs de dalwanden en bodem remt wrijving het ijs af (~28 m/jaar). In het midden stroomt het ijs veel vrijer (~85 m/jaar), waardoor een kenmerkende parabolische boog ontstaat.',
            getPos: () => {
              if (GS.AppState && !GS.AppState.showFlowArrows) return null;
              const yrs = GS.AppState ? GS.AppState.movementYears : 0;
              const eroT = GS.Glacier ? GS.Glacier.getMovementErosionT(yrs) : 0.65;
              const lenT = GS.Glacier ? GS.Glacier.getMovementLengthT(yrs) : 0.96;
              const snoutZ = -48.0 + (34.5 + 48.0) * lenT;
              const z = Math.min(snoutZ - 2.0, GS.Glacier ? GS.Glacier.getStakePositionZ(0, yrs) : -26);
              const cx = T.valleyCenterX(z);
              const prof = GS.Glacier
                ? GS.Glacier.sampleGlacierProfile(cx, z, {
                    erosionT: eroT,
                    formationT: 1.0,
                    lengthT: lenT,
                    crevasseAmt: 1.0,
                    flowPhase: yrs * 0.52
                  })
                : null;
              const y = prof ? prof.topY + 4.4 : T.getTerrainHeight(cx, z, eroT) + 15.0;
              return { x: cx, y, z };
            }
          },
          {
            id: 'gletsjer',
            label: 'Bewegende gletsjer',
            popup:
              'De hele gletsjer stroomt langzaam naar beneden onder invloed van de zwaartekracht en werkt als een trage lopende band voor ijs en rotsblokken.',
            details:
              'Een Alpiene gletsjer beweegt gemiddeld 10 tot 200 meter per jaar door interne ijsvervorming (kruip) én door glijden over een dun laagje smeltwater aan de bodem.',
            getPos: () => {
              const yrs = GS.AppState ? GS.AppState.movementYears : 0;
              const eroT = GS.Glacier ? GS.Glacier.getMovementErosionT(yrs) : 0.65;
              const lenT = GS.Glacier ? GS.Glacier.getMovementLengthT(yrs) : 0.96;
              const snoutZ = -48.0 + (34.5 + 48.0) * lenT;
              const z = snoutZ - 8.5;
              const cx = T.valleyCenterX(z) + 4.5;
              return { x: cx, y: T.getTerrainHeight(cx, z, eroT) + 10.5, z };
            }
          },
          {
            id: 'land-effect',
            label: 'Effect op het land',
            popup:
              'De schuivende ijsmassa werkt als een zware bulldozer en rasp: zij schuurt het dal breder en dieper uit en duwt een groeiende puinwal van rotsblokken en aarde voor zich uit.',
            details:
              'Door het enorme gewicht van de gletsjer krassen meegevoerde stenen over de rotsbodem (abrasie) en worden rotsblokken losgerukt. Zet ‘Halfdoorzichtig ijs’ aan om de erosie direct onder het ijs te bekijken.',
            getPos: () => {
              const yrs = GS.AppState ? GS.AppState.movementYears : 0;
              const eroT = GS.Glacier ? GS.Glacier.getMovementErosionT(yrs) : 0.65;
              const lenT = GS.Glacier ? GS.Glacier.getMovementLengthT(yrs) : 0.96;
              const snoutZ = -48.0 + (34.5 + 48.0) * lenT;
              const z = snoutZ + 3.2;
              const cx = T.valleyCenterX(z) - 2.5;
              return { x: cx, y: T.getTerrainHeight(cx, z, eroT) + 4.2, z };
            }
          },
          {
            id: 'spleten',
            label: 'Gletsjerspleten',
            popup:
              'Waar de ondergrond plotseling steiler wordt, kan het brosse bovenijs niet snel genoeg meebuigen en scheurt het open in diepe gletsjerspleten.',
            details:
              'Gletsjerspleten (crevasses) worden zelden dieper dan 30–50 meter, omdat het ijs daaronder door de hoge druk plastisch blijft vervormen.',
            getPos: () => {
              const yrs = GS.AppState ? GS.AppState.movementYears : 0;
              const eroT = GS.Glacier ? GS.Glacier.getMovementErosionT(yrs) : 0.65;
              const z = -6;
              const cx = T.valleyCenterX(z) - 6.5;
              return { x: cx, y: T.getTerrainHeight(cx, z, eroT) + 13.5, z };
            }
          }
        ]
      },

      // =========================================================
      // SECTION 4: GLACIAL EROSION (+ SPLIT-SCREEN VOOR/NA)
      // =========================================================
      {
        id: 'erosion',
        num: 4,
        shortTitle: 'Erosie',
        title: 'Glaciale erosie: V-dal naar U-dal',
        description:
          'Een stromende gletsjer werkt als een gigantische rasp over het gebergte. Via abrasie (schuren met meegevoerde stenen) en plucking (losrukken van rotsblokken) schuurt het ijs het smalle V-dal uit tot een breed, diep U-dal. Sleep de verticale balk om VOOR en NA direct in 3D te vergelijken!',
        cameraPos: [10, 48, 118],
        cameraTarget: [-6, 12, 8],
        legend: [
          { color: '#f59e0b', label: 'VOOR: Smal V-dal (alleen riviererosie)' },
          { color: '#38bdf8', label: 'NA: Breed, verdiept U-dal (glaciale erosie)' },
          { color: '#7dd3fc', label: 'Hangdal — hooggelegen zijdal met waterval' },
          { color: '#cbd5e1', label: 'Abrasie & plucking — krassen en losgerukte rotsen' }
        ],
        hotspots: [
          {
            id: 'udal',
            label: 'U-dal',
            popup:
              'Door erosie van de gletsjer verandert een V-dal in een breed U-dal.',
            details:
              'In tegenstelling tot een rivier vult een gletsjer het hele dal en schuurt zowel de bodem als de onderste zijkanten weg. Zo ontstaan steile trogwanden en een brede dalbodem.',
            getPos: () => {
              const z = 24;
              const cx = T.valleyCenterX(z) + 5.5;
              return { x: cx, y: T.getTerrainHeight(cx, z, 1.0) + 5.5, z };
            }
          },
          {
            id: 'hangdal',
            label: 'Hangdal',
            popup:
              'Een hangdal is een kleiner zijdal dat hoog boven de bodem van het hoofddal eindigt.',
            details:
              'De dikke hoofdgletsjer had veel meer erosiekracht en schuurde het hoofddal veel dieper uit dan de kleinere zijgletsjer in het zijdal. Nadat het ijs smelt, blijft het zijdal hoog tegen de bergwand ‘hangen’ en stort smeltwater vaak als een waterval omlaag.',
            getPos: () => {
              const pt = T.getHangdalPoint ? T.getHangdalPoint(0.24, 0) : { x: 29.0, z: -1.0 };
              const eroT = GS.AppState ? GS.AppState.erosionProgress : 1.0;
              return { x: pt.x, y: T.getTerrainHeight(pt.x, pt.z, eroT) + 5.5, z: pt.z };
            }
          },
          {
            id: 'abrasie-plucking',
            label: 'Abrasie & Plucking',
            popup:
              'Stenen vastgevroren onderin het ijs schuren krassen in het gesteente (abrasie), terwijl ijs in rotsspleten hele rotsblokken losrukt (plucking).',
            details:
              'Al het losgerukte gesteente en gruis wordt door de gletsjer meegenomen naar beneden (puintransport) en vormt later de morenen.',
            photo: {
              key: 'abrasie',
              src: 'img/abrasie-praktijk.jpg',
              title: 'In het echt: abrasie en gletsjerkrassen op gladgeschuurde rots',
              alt: 'Echte foto van gletsjerkrassen (abrasie) uitgeslepen in hard gesteente',
              caption: 'Diepe, evenwijdige gletsjerkrassen en ribbels in de rotsbodem, uitgeschuurd door stenen onderin het bewegende gletsjerijs.'
            },
            getPos: () => {
              const z = -2;
              const cx = T.valleyCenterX(z) + 3.0;
              return { x: cx, y: T.getTerrainHeight(cx, z, 1.0) + 5.0, z };
            }
          }
        ]
      },

      // =========================================================
      // SECTION 5: MORAINES
      // =========================================================
      {
        id: 'moraines',
        num: 5,
        shortTitle: 'Morenen',
        title: 'Morenen & Puinafzetting',
        description:
          'Al het gesteente, grind en puin dat de gletsjer losrukt en vanaf de bergwanden opvangt, wordt als een lopende band naar beneden vervoerd. Waar het ijs smelt of langs de randen schuurt, blijven kenmerkende puinwallen achter: morenen.',
        cameraPos: [24, 58, 106],
        cameraTarget: [-8, 10, 16],
        legend: [
          { color: '#9b9081', label: 'Eindmorene — grote puinwal aan de gletsjertong' },
          { color: '#8e867a', label: 'Zijmorene — rotsrichels langs beide randen' },
          { color: '#766e63', label: 'Grondmorene — fijngemalen puin onder het ijs' }
        ],
        hotspots: [
          {
            id: 'zijmorene',
            label: 'Zijmorene',
            popup:
              'Een zijmorene is een lange puinwal van rotsblokken en gruis langs beide zijkanten van de gletsjer.',
            details:
              'Door vorstverwering vallen rotsen van de steile bergwanden op de randen van het ijs. De gletsjer duwt dit materiaal opzij tot duidelijke ruggen langs de flanken.',
            getPos: () => {
              const z = 12;
              const cx = T.valleyCenterX(z);
              const x = cx + 15.8;
              return { x, y: T.getTerrainHeight(x, z, 1.0) + 4.8, z };
            }
          },
          {
            id: 'grondmorene',
            label: 'Grondmorene',
            popup:
              'De grondmorene is de laag vermalen gesteente, keien en leem die zich direct onder de gletsjer bevindt.',
            details:
              'Dit ongesorteerde sediment (keileem / till) wordt onder enorme ijsdruk meegesleurd en blijft als een golvende deken op de bodem van het U-dal liggen zodra het ijs smelt.',
            getPos: () => {
              const z = 16;
              const cx = T.valleyCenterX(z) - 2.0;
              return { x: cx, y: T.getTerrainHeight(cx, z, 1.0) + 2.8, z };
            }
          },
          {
            id: 'eindmorene',
            label: 'Eindmorene',
            popup:
              'De eindmorene is een grote, boogvormige puinwal aan het einde (de tong) van de gletsjer.',
            details:
              'Als de aanvoer van ijs en het smelten elkaar in evenwicht houden, stapelt de gletsjer jarenlang puin op dezelfde plek op als een bulldozer. Deze wal blijft zichtbaar lang nadat de gletsjer is teruggetrokken.',
            getPos: () => {
              const z = 41.5;
              const cx = T.valleyCenterX(34) + 7.5;
              return { x: cx, y: T.getTerrainHeight(cx, z, 1.0) + 4.8, z };
            }
          }
        ]
      },

      // =========================================================
      // SECTION 6: MELTWATER SYSTEM
      // =========================================================
      {
        id: 'meltwater',
        num: 6,
        shortTitle: 'Smeltwater',
        title: 'Smeltwatersysteem onder het ijs',
        description:
          'In de zomer stroomt smeltwater via spleten naar de bodem van de gletsjer. Onder hoge druk schuurt het water een ijstunnel uit onder de gletsjer, stroomt door de gletsjerpoort naar buiten en vormt een snelstromende, vlechtende gletsjerrivier vol sediment.',
        cameraPos: [18, 36, 94],
        cameraTarget: [-4, 7, 30],
        legend: [
          { color: '#38bdf8', label: 'Gletsjertunnel — waterstroom onder het ijs' },
          { color: '#bae6fd', label: 'Gletsjerpoort — ijsgewelf bij de uitgang' },
          { color: '#5eead4', label: 'Gletsjerrivier — vlechtend met grindbanken' },
          { color: '#b8ad9e', label: 'Sedimenttransport — zand, grind & gletsjermelk' }
        ],
        hotspots: [
          {
            id: 'gletsjertunnel',
            label: 'Gletsjertunnel',
            popup:
              'Een gletsjertunnel is een uitgesmolten en uitgeschuurde watergang diep onder het gletsjerijs.',
            details:
              'Het smeltwater staat onder druk, stroomt snel en vervoert veel zand en stenen die de rotsbodem onder de gletsjer extra uitschuren.',
            photo: {
              key: 'gletsjertunnel',
              src: 'img/gletsjertunnel-praktijk.png',
              title: 'In het echt: een gletsjertunnel van binnenuit',
              alt: 'Echte foto vanuit een blauwe ijstunnel onder een gletsjer',
              caption: 'Binnenin een uitgesmolten gletsjertunnel met glad, diepblauw drukijs.'
            },
            getPos: () => {
              const z = 18;
              const cx = T.valleyCenterX(z);
              return { x: cx + 1.0, y: T.getTerrainHeight(cx, z, 1.0) + 3.4, z };
            }
          },
          {
            id: 'gletsjerpoort',
            label: 'Gletsjerpoort',
            popup:
              'De plek waar het smeltwater van een gletsjer uit de gletsjer stroomt.',
            details:
              'Door warme lucht die de grot binnendringt en het schurende water wordt de poort in de zomer steeds wijder en kan het ijsdak soms instorten.',
            photo: {
              key: 'gletsjerpoort',
              src: 'img/gletsjerpoort-praktijk.jpg',
              title: 'In het echt: een gletsjerpoort met uitstromend smeltwater',
              alt: 'Echte foto van een gletsjerpoort waar smeltwater onder het blauwe ijsgewelf uitstroomt',
              caption: 'Smeltwater dat onder de gewelfde ijsopening aan de voorkant van de gletsjer naar buiten stroomt.'
            },
            getPos: () => {
              const z = 34.0;
              const cx = T.valleyCenterX(z);
              return { x: cx, y: T.getTerrainHeight(cx, z, 1.0) + 5.8, z };
            }
          },
          {
            id: 'gletsjerrivier',
            label: 'Gletsjerrivier',
            popup:
              'De gletsjerrivier is een vlechtende rivier die grote hoeveelheden grind, zand en fijn gesteentemeel (gletsjermelk) door het dal afvoert.',
            details:
              'Omdat de hoeveelheid smeltwater per seizoen en dagdeel sterk wisselt, vertakt de rivier zich voortdurend rond zelf afgezette grindbanken en erodeert zij haar oevers.',
            photo: {
              key: 'gletsjerrivier',
              src: 'img/gletsjerrivier-praktijk.jpg',
              title: 'In het echt: een vlechtende gletsjerrivier door het dal',
              alt: 'Echte foto van een lichtgekleurde gletsjerrivier die door een breed Alpiene dal slingert',
              caption: 'Een lichtgekleurde gletsjerrivier vol fijn sediment die door het uitgeschuurde dal stroomt.'
            },
            getPos: () => {
              const z = 58.0;
              const cx = T.valleyCenterX(z) + 2.0;
              return { x: cx, y: T.getTerrainHeight(cx, z, 1.0) + 2.8, z };
            }
          }
        ]
      },

      // =========================================================
      // SECTION 7: INFLUENCE OF THE SEASONS (SEIZOENEN)
      // =========================================================
      {
        id: 'seasons',
        num: 7,
        shortTitle: 'Seizoenen',
        title: 'Invloed van de seizoenen',
        description:
          'Een Alpiene gletsjer verandert het hele jaar door. In de winter valt er veel sneeuw en zakt de sneeuwgrens tot in het dal (accumulatie). In de zomer stijgt de sneeuwgrens, smelt het onderste sneeuwdek weg (ablatie), zwelt de gletsjerrivier sterk aan en glijdt het ijs sneller door basaal smeltwater.',
        cameraPos: [26, 62, 108],
        cameraTarget: [-6, 13, 6],
        legend: [
          { color: '#f8fafc', label: 'Wintersneeuw & accumulatiezone (groei)' },
          { color: '#38bdf8', label: 'Seizoens-sneeuwgrens (evenwichtslijn op het ijs)' },
          { color: '#64a3c9', label: 'Blootliggend zomerijs (ablatiezone)' },
          { color: '#5eead4', label: 'Smeltwaterdebiet (winter ~3 m³/s → zomer ~48 m³/s)' }
        ],
        hotspots: [
          {
            id: 'accumulatiezone',
            label: 'Accumulatiezone',
            popup:
              'In de winter en hoog boven de sneeuwgrens valt meer sneeuw dan er smelt. Deze jaarlijkse sneeuwlagen voeden de gletsjer.',
            details:
              'Zonder voldoende winterse sneeuwval raakt de massabalans van de gletsjer negatief en kan het ijsverlies van de zomer niet worden aangevuld.',
            getPos: () => {
              const z = -44;
              const cx = T.valleyCenterX(z);
              return { x: cx, y: T.getTerrainHeight(cx, z, 1.0) + 15.0, z };
            }
          },
          {
            id: 'seizoens-sneeuwgrens',
            label: 'Sneeuwgrens (seizoen)',
            popup:
              'De tijdelijke sneeuwgrens schuift in de zomer ver bergopwaarts: het witte wintersneeuwdek smelt weg waardoor donkerder, sneller smeltend gletsjerijs bloot komt te liggen.',
            details:
              'Omdat kaal gletsjerijs minder zonlicht weerkaatst (lagere albedo) dan verse witte sneeuw, versnelt het smelten zodra het sneeuwdek verdwenen is. Smeltwater onder het ijs versnelt bovendien het bodemglijden.',
            getPos: () => {
              const s = GS.AppState ? GS.AppState.seasonState : null;
              const z = s ? Math.max(-36, Math.min(24, s.snowlineZ)) : -6;
              const cx = T.valleyCenterX(z) - 2.0;
              return { x: cx, y: T.getTerrainHeight(cx, z, 1.0) + 13.5, z };
            }
          },
          {
            id: 'seizoens-debiet',
            label: 'Seizoensdebiet',
            popup:
              'Een gletsjerrivier heeft een sterk seizoensritme: in de winter is de afvoer minimaal door vorst, terwijl de rivier in juli en augustus op haar breedst en krachtigst is.',
            details:
              'Dit typische gletsjerregime (hoogwater in de zomer) is cruciaal voor Europese rivieren zoals de Rijn en de Rhône tijdens droge zomermaanden.',
            getPos: () => {
              const z = 54;
              const cx = T.valleyCenterX(z) + 3.0;
              return { x: cx, y: T.getTerrainHeight(cx, z, 1.0) + 3.2, z };
            }
          }
        ]
      },

      // =========================================================
      // SECTION 8: GLACIER RETREAT & CLIMATE TIMELINE
      // =========================================================
      {
        id: 'retreat',
        num: 8,
        shortTitle: 'Terugtrekking',
        title: 'Terugtrekking & Toekomst',
        description:
          'Door klimaatverandering stijgt de temperatuur in de Alpen bijna twee keer zo snel als het wereldgemiddelde. Schuif over de tijdlijn (1850–2100) en vergelijk klimaatscenario’s om te zien hoe de gletsjer krimpt, de sneeuwgrens stijgt en een gletsjermeer ontstaat.',
        cameraPos: [24, 60, 110],
        cameraTarget: [-8, 13, 6],
        legend: [
          { color: '#e0f2fe', label: 'Terugtrekkende gletsjer & hogere sneeuwgrens' },
          { color: '#2dd4bf', label: 'Gletsjermeer (proglaciaal meer in U-dal)' },
          { color: '#fbbf24', label: 'Historische gletsjergrens 1850 (eindmorene)' }
        ],
        hotspots: [
          {
            id: 'retreat-tongue',
            label: 'Terugtrekkende gletsjer',
            popup:
              'Doordat er in de zomer veel meer ijs smelt dan er in de winter aan sneeuw bijkomt, trekt de gletsjertong zich razendsnel bergopwaarts terug.',
            details:
              'Bij hoge CO₂-uitstoot kan meer dan 90% van het Alpiene gletsjervolume vóór 2100 verdwijnen, met grote gevolgen voor de drinkwater- en riviervoorziening in Europa.',
            photo: {
              key: 'retreat',
              src: 'img/terugtrekking-praktijk.jpg',
              title: 'In het echt: terugtrekking van een Alpiene gletsjer (voor & na)',
              alt: 'Voor- en nafoto van een terugtrekkende Alpiene gletsjer',
              caption: 'Links: dikke gletsjertong met gletsjerpoort. Rechts: hetzelfde dal na sterke terugtrekking met kale rotsbodem.'
            },
            getPos: () => {
              const snoutZ = GS.AppState ? GS.AppState.retreatClimate.snoutZ : 0;
              const z = Math.max(-52, snoutZ - 8);
              const cx = T.valleyCenterX(z);
              return { x: cx, y: T.getTerrainHeight(cx, z, 1.0) + 9.5, z };
            }
          },
          {
            id: 'gletsjermeer',
            label: 'Gletsjermeer',
            popup:
              'In de uitgeschuurde kom achter de oude eindmorene verzamelt zich smeltwater en ontstaat een turquoise gletsjermeer.',
            details:
              'De melkachtig-turquoise kleur komt door fijn vermalen rotsmeel in het water. Zulke meren zijn kwetsbaar voor doorbraken (GLOFs) als de losse morenewal bezwijkt.',
            photo: {
              key: 'gletsjermeer',
              src: 'img/gletsjermeer-praktijk.jpg',
              title: 'In het echt: gletsjermeer voor een terugtrekkende gletsjer',
              alt: 'Echte foto van een melkachtig-turquoise gletsjermeer aan de voet van een Alpiene gletsjer',
              caption: 'Door al het puin en sediment krijgt het meer een melkachtige kleur.'
            },
            getPos: () => {
              const climate = GS.AppState ? GS.AppState.retreatClimate : null;
              if (!climate || climate.lakeFill < 0.08) return null;
              const z = 22;
              const cx = T.valleyCenterX(z);
              return { x: cx, y: T.getTerrainHeight(cx, z, 1.0) + 4.4, z };
            }
          },
          {
            id: 'oude-eindmorene',
            label: 'Eindmorene (1850)',
            popup:
              'Deze verlaten eindmorene markeert precies hoe ver de gletsjer reikte rond 1850 aan het einde van de Kleine IJstijd.',
            details:
              'Geologen gebruiken zulke oude morenewallen om historische gletsjerlengtes en klimaatveranderingen door de eeuwen heen te reconstrueren.',
            getPos: () => {
              const z = 41.0;
              const cx = T.valleyCenterX(34) + 8.5;
              return { x: cx, y: T.getTerrainHeight(cx, z, 1.0) + 4.8, z };
            }
          },
          {
            id: 'hangdal-retreat',
            label: 'Hangdal',
            popup:
              'Een hangdal is een kleiner zijdal dat hoog boven de bodem van het hoofddal eindigt.',
            details:
              'Nu de hoofdgletsjer zich terugtrekt, komt de steile trogwand bloot te liggen en stort het smeltwater uit het hangdal als een waterval omlaag het hoofddal in.',
            getPos: () => {
              const pt = T.getHangdalPoint ? T.getHangdalPoint(0.18, 0) : { x: 26.5, z: 0.8 };
              return { x: pt.x, y: T.getTerrainHeight(pt.x, pt.z, 1.0) + 5.2, z: pt.z };
            }
          }
        ]
      }
    ];
  }

  GS.Sections = { buildSections };
})(window.GlacierSim);
