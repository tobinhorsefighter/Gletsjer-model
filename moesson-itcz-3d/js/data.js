/* ==========================================================================
   ITCZ & Moesson in India — GeoAtlas Didactische Data, Begrippen & Fasen
   ========================================================================== */

window.ITCZ_MOESSON_DATA = (function () {
  'use strict';

  const MONTHS_NL = [
    { name: 'Januari',   short: 'Jan', sunLat: -21.5, tag: 'Zuidelijke stand' },
    { name: 'Februari',  short: 'Feb', sunLat: -13.0, tag: 'Zuidelijk' },
    { name: 'Maart',     short: 'Mrt', sunLat:   0.0, tag: 'Equinox (Evenaar)' },
    { name: 'April',     short: 'Apr', sunLat:  10.0, tag: 'Schuift noordwaarts' },
    { name: 'Mei',       short: 'Mei', sunLat:  19.0, tag: 'Voor-moesson' },
    { name: 'Juni',      short: 'Jun', sunLat:  23.4, tag: 'Kreeftskeerkring' },
    { name: 'Juli',      short: 'Jul', sunLat:  21.5, tag: 'Noordelijke stand' },
    { name: 'Augustus',  short: 'Aug', sunLat:  14.0, tag: 'Hoogtepunt moesson' },
    { name: 'September', short: 'Sep', sunLat:   0.0, tag: 'Equinox (Evenaar)' },
    { name: 'Oktober',   short: 'Okt', sunLat: -10.5, tag: 'Schuift zuidwaarts' },
    { name: 'November',  short: 'Nov', sunLat: -19.0, tag: 'Zuidelijk' },
    { name: 'December',  short: 'Dec', sunLat: -23.4, tag: 'Steenbokskeerkring' }
  ];

  // ITCZ breedtegraad in juli en januari per lengtegraad (graden)
  function getItczLatJuly(lonDeg) {
    let lon = ((lonDeg + 180) % 360 + 360) % 360 - 180;
    let lat = 6.5;
    lat += 6.5 * Math.exp(-Math.pow((lon + 95) / 26, 2));
    lat += 12.5 * Math.exp(-Math.pow((lon - 12) / 30, 2));
    lat += 22.5 * Math.exp(-Math.pow((lon - 77) / 28, 2));
    lat += 10.0 * Math.exp(-Math.pow((lon - 115) / 22, 2));
    return Math.min(30.5, lat);
  }

  function getItczLatJanuary(lonDeg) {
    let lon = ((lonDeg + 180) % 360 + 360) % 360 - 180;
    let lat = -1.5;
    lat -= 13.5 * Math.exp(-Math.pow((lon + 58) / 22, 2));
    lat -= 15.5 * Math.exp(-Math.pow((lon - 32) / 25, 2));
    lat -= 14.0 * Math.exp(-Math.pow((lon - 122) / 38, 2));
    lat -= 7.5 * Math.exp(-Math.pow((lon - 78) / 28, 2));
    return Math.max(-21.0, lat);
  }

  function getItczLatForMonth(lonDeg, monthFloat) {
    const t = 0.5 - 0.5 * Math.cos((monthFloat / 12) * Math.PI * 2);
    const jan = getItczLatJanuary(lonDeg);
    const jul = getItczLatJuly(lonDeg);
    return jan + (jul - jan) * t;
  }

  function getSunLatForMonth(monthFloat) {
    const rad = ((monthFloat - 2.2) / 12) * Math.PI * 2;
    return 23.44 * Math.sin(rad);
  }

  const PHASES = {
    1: {
      id: 1,
      num: '01',
      shortTitle: 'Wereldbol & Luchtdruk',
      badge: 'Onderdeel 1 / 4 · Mondiaal',
      title: 'Wereldbol & Luchtdrukverdeling',
      theme: 'dark',
      summary: 'Rond de evenaar warmt de zon het aardoppervlak het sterkst op. Opstijgende lucht vormt een lagedrukgordel (ITCZ), terwijl dalende lucht bij 30° NB en ZB hogedrukgebieden creëert.',
      detail: 'Wind waait altijd van een hogedrukgebied (H) naar een lagedrukgebied (L). Door de draaiing van de aarde (het Corioliseffect) waait de wind niet recht naar de evenaar, maar buigt deze af tot de noordoost- en zuidoostpassaat.',
      metrics: [
        { label: 'ITCZ-GORDEL', value: '0° (Lagedruk)', cls: 'warm' },
        { label: 'SUBTROPISCH HOOG', value: '30° NB & ZB (H)', cls: 'accent' },
        { label: 'OPPERVLAKTEWIND', value: 'NO- & ZO-passaat', cls: '' },
        { label: 'AFWIJKING', value: 'Corioliseffect', cls: 'success' }
      ],
      points: [
        'Hoge zonnestand bij de evenaar zorgt voor opstijgende warme lucht (L = ITCZ).',
        'Rond 30° NB en 30° ZB daalt de lucht weer af: subtropische hogedrukgebieden (H).',
        'Passaten stromen van H naar L en buigen af: rechts op NH (NO-passaat), links op ZH (ZO-passaat).'
      ],
      terms: ['ITCZ', 'Lagedrukgebied (L)', 'Hogedrukgebied (H)', 'Passaatwinden', 'Corioliseffect'],
      goals: [
        'Het verband tussen zoninstraling, temperatuur en luchtdruk (H en L) uitleggen.',
        'Beschrijven waarom passaten naar de evenaar stromen en afbuigen door de aardrotatie.'
      ]
    },
    2: {
      id: 2,
      num: '02',
      shortTitle: 'Doorsnede Hadleycel',
      badge: 'Onderdeel 2 / 4 · Atmosfeer',
      title: 'Dwarsdoorsnede van de Hadleycel',
      theme: 'light',
      summary: 'In de verticale doorsnede tussen 30° ZB en 30° NB zie je hoe één gesloten luchtcirculatie zowel het tropisch regenwoud als de grote subtropische woestijnen verklaart.',
      detail: 'Bij de ITCZ komen de passaten samen (convergentie) en stijgt warme, vochtige lucht op. Tijdens het stijgen koelt de lucht af, waardoor waterdamp condenseert tot zware cumulonimbuswolken met tropische neerslag. Hoog in de atmosfeer stroomt de droge lucht weg (divergentie) en daalt rond 30° breedte opwarmend neer, waardoor wolken oplossen.',
      metrics: [
        { label: 'BIJ 0° EVENAAR', value: 'Stijgende lucht (L)', cls: 'warm' },
        { label: 'NEERSLAG 0°', value: '> 2.000 mm / jaar', cls: 'accent' },
        { label: 'BIJ 30° NB / ZB', value: 'Dalende lucht (H)', cls: '' },
        { label: 'KLIMAAT 30°', value: 'Woestijn (<250 mm)', cls: 'success' }
      ],
      points: [
        'Convergentie bij 0° dwingt warme lucht omhoog: afkoeling, condensatie en dagelijkse regenbuien.',
        'Bovenin de troposfeer stroomt de lucht uiteen (divergentie) richting de keerkringen.',
        'Dalende lucht bij 30° NB en ZB warmt op en droogt uit: hier liggen de Sahara, Arabië en Kalahari.'
      ],
      terms: ['Hadleycel', 'Convergentie', 'Divergentie', 'Cumulonimbus', 'ITCZ'],
      goals: [
        'De vier onderdelen van de Hadleycel (stijgen, divergentie, dalen, convergentie) benoemen.',
        'Verklaren waarom regenwouden bij 0° en woestijnen rond 30° NB/ZB liggen.'
      ]
    },
    3: {
      id: 3,
      num: '03',
      shortTitle: 'ITCZ-verschuiving',
      badge: 'Onderdeel 3 / 4 · Seizoenen',
      title: 'Seizoensverschuiving van de ITCZ',
      theme: 'dark',
      summary: 'Door de scheve stand van de aardas (23,5°) schuift de loodrechte zonnestand in de loop van het jaar heen en weer — en de ITCZ trekt met de warmte mee.',
      detail: 'Omdat land veel sneller opwarmt en afkoelt dan zeewater, buigt de ITCZ in juli extreem ver noordwaarts over Afrika en Noord-India (tot circa 28° NB). De ZO-passaat steekt daarbij de evenaar over naar het noordelijk halfrond, krijgt door het Corioliseffect een afwijking naar rechts en verandert in de aanlandige zuidwestmoesson.',
      metrics: [
        { label: 'MAAND', value: 'Juli (Noordelijk)', cls: 'warm' },
        { label: 'ITCZ BIJ INDIA', value: '28° NB', cls: 'accent' },
        { label: 'HEERSENDE WIND', value: 'ZW-moesson', cls: 'success' },
        { label: 'OORZAAK BOCHT', value: 'Land warmt sneller op', cls: '' }
      ],
      points: [
        'In juli ligt de ITCZ over Noord-India (~28° NB); in januari over de Indische Oceaan (~10° ZB).',
        'Boven oceanen blijft de verschuiving klein omdat water langzaam opwarmt en afkoelt.',
        'Steekt de ZO-passaat de evenaar over, dan buigt hij naar rechts af en wordt de ZW-moesson.'
      ],
      terms: ['ITCZ', 'Corioliseffect', 'Moesson', 'Passaatwinden', 'Thermisch laag'],
      goals: [
        'Verklaren waarom de ITCZ in juli veel verder noordwaarts buigt boven Azië dan boven de oceaan.',
        'Uitleggen hoe de ZO-passaat verandert in de zuidwestmoesson zodra hij de evenaar oversteekt.'
      ]
    },
    4: {
      id: 4,
      num: '04',
      shortTitle: 'Moesson in India',
      badge: 'Onderdeel 4 / 4 · Zuid-Azië',
      title: 'Zomer- & Wintermoesson in India',
      theme: 'light',
      summer: {
        title: 'Natte Zomermoesson in India (Juli)',
        summary: 'In de zomer warmt het Aziatische binnenland sterk op tot een krachtig thermisch lagedrukgebied (L). Warme, vochtige lucht stroomt vanaf de Indische Oceaan (H) als aanlandige ZW-moesson het land op.',
        detail: 'Tegen de steile West-Ghats langs de westkust en tegen de hoge Himalaya wordt de vochtige zeewind gedwongen op te stijgen. De lucht koelt af en veroorzaakt zware stuwingsregen, terwijl het achterliggende Hoogland van Dekan in de regenschaduw merkbaar droger blijft.',
        metrics: [
          { label: 'LUCHTDRUK INDIA', value: 'L • Thermisch laag', cls: 'warm' },
          { label: 'LUCHTDRUK OCEAAN', value: 'H • Indische Oceaan', cls: 'accent' },
          { label: 'WINDRICHTING', value: 'Aanlandige ZW-moesson', cls: 'success' },
          { label: 'NEERSLAGTYPE', value: 'Stuwingsregen', cls: '' }
        ],
        points: [
          'Aanlandige ZW-moesson voert grote hoeveelheden vocht aan vanaf de Arabische Zee en Golf van Bengalen.',
          'Zware stuwingsregen aan de loefzijde van de West-Ghats en de zuidhelling van de Himalaya.',
          'Het Hoogland van Dekan ligt aan de lijzijde (regenschaduw) en ontvangt minder neerslag.'
        ]
      },
      winter: {
        title: 'Droge Wintermoesson in India (Januari)',
        summary: 'In de winter koelt het Aziatische continent sterk af, waardoor boven Siberië en Tibet een krachtig hogedrukgebied (H) ontstaat terwijl de ITCZ (L) ver ten zuiden van de evenaar ligt.',
        detail: 'Vanaf het koude, droge binnenland stroomt de aflandige noordoostmoesson richting de warmere Indische Oceaan. Omdat deze lucht van land komt en weinig vocht bevat, heerst er in vrijwel heel India en Sri Lanka helder, zonnig en droog winterweer.',
        metrics: [
          { label: 'LUCHTDRUK AZIË', value: 'H • Siberisch/Tibetaans', cls: 'accent' },
          { label: 'LUCHTDRUK OCEAAN', value: 'L • Zuidelijke ITCZ', cls: 'warm' },
          { label: 'WINDRICHTING', value: 'Aflandige NO-moesson', cls: '' },
          { label: 'WEERTYPE INDIA', value: 'Helder, zonnig & droog', cls: 'success' }
        ],
        points: [
          'Koude, zware lucht boven het Aziatische binnenland vormt een stabiel hogedrukgebied (H).',
          'De aflandige NO-moesson brengt droge continentale lucht over India en Sri Lanka.',
          'De Himalaya houdt bovendien de extreem koude Siberische winterlucht grotendeels tegen.'
        ]
      },
      terms: ['Moesson', 'Thermisch laag', 'Stuwingsregen', 'Regenschaduw', 'Aanlandige & aflandige wind'],
      goals: [
        'Het druk- en windverschil tussen de natte zomermoesson en droge wintermoesson in India verklaren.',
        'De rol van de West-Ghats, het Hoogland van Dekan en de Himalaya bij stuwingsregen en regenschaduw aanwijzen.'
      ]
    }
  };

  const GLOSSARY = [
    {
      term: 'ITCZ',
      level: 'onderbouw',
      phaseId: 1,
      phaseLabel: '01 Wereldbol',
      def: 'Intertropische Convergentiezone: de lagedrukgordel rond de thermische evenaar waar passaten samenkomen en warme lucht opstijgt.',
      extra: 'De ITCZ schuift met de loodrechte zonnestand mee naar het noorden in juli en naar het zuiden in januari.'
    },
    {
      term: 'Lagedrukgebied (L)',
      level: 'onderbouw',
      phaseId: 1,
      phaseLabel: '01 Wereldbol',
      def: 'Gebied waar warme lucht opstijgt, zodat er minder luchtdruk op het aardoppervlak rust. Opstijgende lucht zorgt voor wolken en neerslag.',
      extra: 'Zowel bij de evenaar (ITCZ) als boven Noord-India in de zomer ligt een uitgesproken lagedrukgebied.'
    },
    {
      term: 'Hogedrukgebied (H)',
      level: 'onderbouw',
      phaseId: 1,
      phaseLabel: '01 Wereldbol',
      def: 'Gebied waar lucht daalt en opwarmt, waardoor wolken oplossen en meestal droog, zonnig weer ontstaat.',
      extra: 'Rond 30° NB en 30° ZB liggen de subtropische hogedrukgebieden; in januari ligt een krachtig hoog boven Siberië en Tibet.'
    },
    {
      term: 'Passaatwinden',
      level: 'onderbouw',
      phaseId: 1,
      phaseLabel: '01 Wereldbol',
      def: 'Constante winden die vanuit de subtropische hogedrukgebieden (30° NB/ZB) richting de evenaar (ITCZ) waaien.',
      extra: 'Op het noordelijk halfrond waait de noordoostpassaat, op het zuidelijk halfrond de zuidoostpassaat.'
    },
    {
      term: 'Corioliseffect',
      level: 'bovenbouw',
      phaseId: 1,
      phaseLabel: '01 Wereldbol',
      def: 'Afwijking van bewegende lucht door de draaiing van de aarde (Wet van Buys Ballot): naar rechts op het noordelijk halfrond en naar links op het zuidelijk halfrond.',
      extra: 'Cruciaal voor de moesson: zodra de ZO-passaat de evenaar oversteekt naar het noorden, buigt hij naar rechts af en wordt een ZW-wind.'
    },
    {
      term: 'Hadleycel',
      level: 'bovenbouw',
      phaseId: 2,
      phaseLabel: '02 Hadleycel',
      def: 'Grootschalige tropische luchtcirculatie met opstijgende lucht bij de ITCZ, bovenluchtstroming richting 30° NB/ZB, dalende droge lucht en terugstromende passaten.',
      extra: 'De Hadleycel verbindt de natte tropische regenwouden direct met de droge subtropische woestijngordels.'
    },
    {
      term: 'Convergentie',
      level: 'bovenbouw',
      phaseId: 2,
      phaseLabel: '02 Hadleycel',
      def: 'Het samenstromen van luchtstromen aan het aardoppervlak (zoals de NO- en ZO-passaat bij de ITCZ), waardoor lucht gedwongen wordt op te stijgen.',
      extra: 'Tegenhanger van divergentie (het uiteenstromen van lucht).'
    },
    {
      term: 'Divergentie',
      level: 'bovenbouw',
      phaseId: 2,
      phaseLabel: '02 Hadleycel',
      def: 'Het uiteenstromen van lucht, bijvoorbeeld hoog in de atmosfeer boven de evenaar of aan het aardoppervlak vanuit een hogedrukgebied.',
      extra: 'De afgekoelde lucht stroomt op grote hoogte richting 30° NB en 30° ZB voordat zij daar daalt.'
    },
    {
      term: 'Cumulonimbus',
      level: 'onderbouw',
      phaseId: 2,
      phaseLabel: '02 Hadleycel',
      def: 'Hoog opgebouwde onweers- en stapelwolk die ontstaat door krachtige opstijgende warme, vochtige lucht in de ITCZ.',
      extra: 'Zorgt rond de evenaar voor korte, zeer hevige tropische regenbuien.'
    },
    {
      term: 'Moesson',
      level: 'onderbouw',
      phaseId: 3,
      phaseLabel: '03 ITCZ-verschuiving',
      def: 'Een halfjaarlijks van richting wisselende wind, veroorzaakt door de verschuiving van de ITCZ en het verschil in opwarming tussen land en zee.',
      extra: 'In Zuid-Azië brengt de zomermoesson (ZW) extreme neerslag en de wintermoesson (NO) maandenlange droogte.'
    },
    {
      term: 'Thermisch laag',
      level: 'bovenbouw',
      phaseId: 4,
      phaseLabel: '04 Moesson India',
      def: 'Lagedrukgebied dat ontstaat doordat een grote landmassa (zoals Noord-India en de Thar-woestijn) in de zomer sterk opwarmt.',
      extra: 'Trekt de ITCZ ver noordwaarts en versterkt de aanvoer van vochtige lucht vanaf de Indische Oceaan.'
    },
    {
      term: 'Stuwingsregen',
      level: 'onderbouw',
      phaseId: 4,
      phaseLabel: '04 Moesson India',
      def: 'Neerslag die ontstaat wanneer vochtige zeewind tegen een gebergte opstijgt, afkoelt en condenseert aan de loefzijde.',
      extra: 'Langs de West-Ghats en aan de voet van de Himalaya (Assam) vallen hierdoor enkele van de hoogste neerslagsommen op aarde.'
    },
    {
      term: 'Regenschaduw',
      level: 'onderbouw',
      phaseId: 4,
      phaseLabel: '04 Moesson India',
      def: 'Droger gebied aan de lijzijde (achterzijde) van een gebergte waar de lucht na het uitregenen weer daalt en opwarmt.',
      extra: 'Het Hoogland van Dekan ligt achter de West-Ghats in de regenschaduw en is daardoor veel droger dan de westkust.'
    },
    {
      term: 'Aanlandige & aflandige wind',
      level: 'onderbouw',
      phaseId: 4,
      phaseLabel: '04 Moesson India',
      def: 'Aanlandige wind waait vanaf zee het land op (vochtig); aflandige wind waait vanaf land richting zee (droog).',
      extra: 'In India is de ZW-moesson aanlandig (nat) en de NO-moesson aflandig (droog).'
    }
  ];

  const SUMMARY_COMPARE = [
    {
      id: 'summer',
      cls: 'card-summer',
      title: 'Zomermoesson (Juli)',
      tag: 'Natte regentijd · Jun – Sep',
      items: [
        { k: 'Positie ITCZ', v: 'Noord-India (~28° NB)' },
        { k: 'Drukverdeling', v: 'L boven India · H boven Oceaan' },
        { k: 'Windrichting', v: 'Aanlandige ZW-moesson' },
        { k: 'Weer & Neerslag', v: 'Zware stuwingsregen (West-Ghats & Himalaya)' }
      ]
    },
    {
      id: 'winter',
      cls: 'card-winter',
      title: 'Wintermoesson (Januari)',
      tag: 'Droge tijd · Nov – Mrt',
      items: [
        { k: 'Positie ITCZ', v: 'Indische Oceaan (~10° ZB)' },
        { k: 'Drukverdeling', v: 'H boven Azië · L boven Oceaan' },
        { k: 'Windrichting', v: 'Aflandige NO-moesson' },
        { k: 'Weer & Neerslag', v: 'Helder, zonnig en droog over India' }
      ]
    }
  ];

  const SUMMARY_TEXT =
    'De Indiase moesson is het directe gevolg van het snellere opwarmen en afkoelen van het Aziatische vasteland ten opzichte van de Indische Oceaan, gecombineerd met de jaarlijkse verschuiving van de ITCZ en het Corioliseffect. Reliëf (West-Ghats en Himalaya) versterkt de zomerneerslag via stuwingsregen, terwijl het Hoogland van Dekan in de regenschaduw ligt.';

  return {
    MONTHS_NL,
    PHASES,
    GLOSSARY,
    SUMMARY_COMPARE,
    SUMMARY_TEXT,
    getItczLatJuly,
    getItczLatJanuary,
    getItczLatForMonth,
    getSunLatForMonth
  };
})();
