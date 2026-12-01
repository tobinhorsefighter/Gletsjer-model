/* All 7 Educational Sections in Dutch: Content, Exact Required Hotspots/Popups, Controls & Camera Presets */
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
            id: 'ijslagen',
            label: 'Sneeuw → Firn → IJs',
            popup:
              'In de dwarsdoorsnede zie je de verticale overgang: lichte witte sneeuw bovenop, korrelige firn in het midden en blauw gletsjerijs onderaan.',
            details:
              'Door de enorme druk van tientallen meters sneeuw herkristalliseert firn tot massief gletsjerijs. Blauw licht wordt minder geabsorbeerd, waardoor oud drukijs diepblauw kleurt.',
            getPos: () => {
              const z = -32.2;
              const cx = T.valleyCenterX(z) + 2.5;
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
        title: 'Gletsjerbeweging & Spleten',
        description:
          'Zodra het ijs dik genoeg is (circa 30–50 meter), begint de ijsmassa plastisch te vervormen en langzaam dalwaarts te stromen. In het midden en aan de bovenkant stroomt het ijs sneller dan langs de rotswanden, waar wrijving het ijs afremt.',
        cameraPos: [28, 64, 78],
        cameraTarget: [-8, 16, -6],
        legend: [
          { color: '#38bdf8', label: 'Stroomrichting (snelst in het midden)' },
          { color: '#fb923c', label: 'Meetpalen — tonen parabolische ijsvervorming' },
          { color: '#1d4ed8', label: 'Gletsjerspleten (trekspanning over rotsdrempel)' }
        ],
        hotspots: [
          {
            id: 'gletsjer',
            label: 'Gletsjer',
            popup:
              'Een gletsjer stroomt langzaam naar beneden onder invloed van de zwaartekracht.',
            details:
              'Een Alpiene gletsjer beweegt gemiddeld 10 tot 200 meter per jaar door interne ijsvervorming (kruip) én door glijden over een dun laagje smeltwater aan de bodem.',
            getPos: () => {
              const z = 8;
              const cx = T.valleyCenterX(z);
              return { x: cx, y: T.getTerrainHeight(cx, z, 0.6) + 12.2, z };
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
              const z = -6;
              const cx = T.valleyCenterX(z) - 2.0;
              return { x: cx, y: T.getTerrainHeight(cx, z, 0.6) + 14.5, z };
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
          { color: '#cbd5e1', label: 'Abrasie — gletsjerkrassen op de dalbodem' },
          { color: '#948c80', label: 'Plucking & puintransport — meegesleurde rotsblokken' }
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
            id: 'abrasie-plucking',
            label: 'Abrasie & Plucking',
            popup:
              'Stenen vastgevroren onderin het ijs schuren krassen in het gesteente (abrasie), terwijl ijs in rotsspleten hele rotsblokken losrukt (plucking).',
            details:
              'Al het losgerukte gesteente en gruis wordt door de gletsjer meegenomen naar beneden (puintransport) en vormt later de morenen.',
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
              const x = cx + 14.5;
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
              'De gletsjerpoort is de gewelfde ijsopening aan de voorkant van de gletsjer waar de smeltwaterrivier naar buiten stroomt.',
            details:
              'Door warme lucht die de grot binnendringt en het schurende water wordt de poort in de zomer steeds wijder en kan het ijsdak soms instorten.',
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
            getPos: () => {
              const z = 58.0;
              const cx = T.valleyCenterX(z) + 2.0;
              return { x: cx, y: T.getTerrainHeight(cx, z, 1.0) + 2.8, z };
            }
          }
        ]
      },

      // =========================================================
      // SECTION 7: GLACIER RETREAT & CLIMATE TIMELINE
      // =========================================================
      {
        id: 'retreat',
        num: 7,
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
          }
        ]
      }
    ];
  }

  GS.Sections = { buildSections };
})(window.GlacierSim);
