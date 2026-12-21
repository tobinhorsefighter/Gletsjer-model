/* ==========================================================================
   Zon, Aarde & Seizoenen 3D — Astronomische Berekeningen & Didactische Data
   ========================================================================== */

window.SEIZOENEN_DATA = (function () {
  'use strict';

  const DEG2RAD = Math.PI / 180;
  const RAD2DEG = 180 / Math.PI;
  const OBLIQUITY_DEG = 23.44;
  const OBLIQUITY_RAD = OBLIQUITY_DEG * DEG2RAD;
  const ATM_RATIO = 0.06; // Relatieve optische dikte voor sferische atmosfeerweglengte

  const MONTHS = [
    { short: 'jan', full: 'januari', days: 31 },
    { short: 'feb', full: 'februari', days: 28 },
    { short: 'mrt', full: 'maart', days: 31 },
    { short: 'apr', full: 'april', days: 30 },
    { short: 'mei', full: 'mei', days: 31 },
    { short: 'jun', full: 'juni', days: 30 },
    { short: 'jul', full: 'juli', days: 31 },
    { short: 'aug', full: 'augustus', days: 31 },
    { short: 'sep', full: 'september', days: 30 },
    { short: 'okt', full: 'oktober', days: 31 },
    { short: 'nov', full: 'november', days: 30 },
    { short: 'dec', full: 'december', days: 31 }
  ];

  // Cumulatieve startdagen (1-indexed: 1 jan = 1, 21 mrt = 80, 21 jun = 172, 23 sep = 266, 21 dec = 355)
  const MONTH_STARTS = [];
  let acc = 1;
  for (let i = 0; i < MONTHS.length; i++) {
    MONTH_STARTS.push(acc);
    acc += MONTHS[i].days;
  }

  const KEY_DATES = [
    { id: 'mar21', day: 80, short: '21 maart', label: '21 maart', lambdaDeg: 0 },
    { id: 'jun21', day: 172, short: '21 juni', label: '21 juni', lambdaDeg: 90 },
    { id: 'sep23', day: 266, short: '23 sept.', label: '23 september', lambdaDeg: 180 },
    { id: 'dec21', day: 355, short: '21 dec.', label: '21 december', lambdaDeg: 270 }
  ];

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function wrapDay(dayFloat) {
    let d = ((dayFloat - 1) % 365 + 365) % 365 + 1;
    return d;
  }

  function fmtNL(value, decimals) {
    if (!Number.isFinite(value)) return '∞';
    return value.toFixed(decimals).replace('.', ',');
  }

  function formatLat(latDeg, decimals) {
    const dec = decimals == null ? 1 : decimals;
    const rounded = Number(latDeg.toFixed(dec));
    if (Math.abs(rounded) < 0.05) {
      return fmtNL(0, dec) + '° (Evenaar)';
    }
    return fmtNL(Math.abs(rounded), dec) + '° ' + (rounded > 0 ? 'NB' : 'ZB');
  }

  function dayOfYearToDate(dayFloat) {
    const dWrapped = wrapDay(dayFloat);
    const dayInt = clamp(Math.floor(dWrapped + 0.0001), 1, 365);
    let mIdx = 0;
    for (let i = 0; i < MONTHS.length; i++) {
      if (dayInt >= MONTH_STARTS[i] && dayInt < MONTH_STARTS[i] + MONTHS[i].days) {
        mIdx = i;
        break;
      }
    }
    const dayOfMonth = dayInt - MONTH_STARTS[mIdx] + 1;
    return {
      dayFloat: dWrapped,
      dayInt: dayInt,
      monthIndex: mIdx,
      dayOfMonth: dayOfMonth,
      formatted: dayOfMonth + ' ' + MONTHS[mIdx].full,
      short: dayOfMonth + ' ' + MONTHS[mIdx].short
    };
  }

  // Exacte stuksgewijze koppeling tussen kalenderdag en eclipticale lengte lambda [0..2PI)
  // zodat 21 mrt = 0°, 21 jun = 90°, 23 sep = 180°, 21 dec = 270°
  const ANCHORS = [
    { d: 80, l: 0 },
    { d: 172, l: Math.PI * 0.5 },
    { d: 266, l: Math.PI },
    { d: 355, l: Math.PI * 1.5 },
    { d: 365 + 80, l: Math.PI * 2 }
  ];

  function dayOfYearToLambda(dayFloat) {
    let d = wrapDay(dayFloat);
    if (d < 80) d += 365;
    for (let i = 0; i < ANCHORS.length - 1; i++) {
      const a = ANCHORS[i];
      const b = ANCHORS[i + 1];
      if (d >= a.d && d <= b.d) {
        const t = (d - a.d) / (b.d - a.d);
        return a.l + t * (b.l - a.l);
      }
    }
    return 0;
  }

  function lambdaToDayOfYear(lambdaRad) {
    const l = ((lambdaRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    for (let i = 0; i < ANCHORS.length - 1; i++) {
      const a = ANCHORS[i];
      const b = ANCHORS[i + 1];
      if (l >= a.l && l <= b.l) {
        const t = (l - a.l) / (b.l - a.l);
        return wrapDay(a.d + t * (b.d - a.d));
      }
    }
    return 80;
  }

  function getSubsolarCircleName(declDeg) {
    if (Math.abs(declDeg) < 0.35) return '0,0° — Evenaar';
    if (Math.abs(declDeg - OBLIQUITY_DEG) < 0.35) return fmtNL(OBLIQUITY_DEG, 1) + '° NB — Kreeftskeerkring';
    if (Math.abs(declDeg + OBLIQUITY_DEG) < 0.35) return fmtNL(OBLIQUITY_DEG, 1) + '° ZB — Steenbokskeerkring';
    return fmtNL(Math.abs(declDeg), 1) + '° ' + (declDeg >= 0 ? 'NB' : 'ZB');
  }

  function getSolarAstronomy(dayFloat) {
    const lambdaRad = dayOfYearToLambda(dayFloat);
    const lambdaDeg = lambdaRad * RAD2DEG;
    const sinDecl = Math.sin(OBLIQUITY_RAD) * Math.sin(lambdaRad);
    const declRad = Math.asin(clamp(sinDecl, -1, 1));
    const declDeg = declRad * RAD2DEG;

    let raRad = Math.atan2(Math.cos(OBLIQUITY_RAD) * Math.sin(lambdaRad), Math.cos(lambdaRad));
    if (raRad < 0) raRad += Math.PI * 2;
    const raHours = (raRad * RAD2DEG) / 15;

    return {
      lambdaRad: lambdaRad,
      lambdaDeg: lambdaDeg,
      declRad: declRad,
      declDeg: declDeg,
      raHours: raHours,
      subsolarLabel: getSubsolarCircleName(declDeg),
      dateInfo: dayOfYearToDate(dayFloat)
    };
  }

  function computeAtmPathFactor(elevDeg) {
    if (elevDeg <= 0.1) return Infinity;
    const a = elevDeg * DEG2RAD;
    const sinA = Math.sin(a);
    const cosA = Math.cos(a);
    const r = 1 + ATM_RATIO;
    const under = Math.max(0, r * r - cosA * cosA);
    return (Math.sqrt(under) - sinA) / ATM_RATIO;
  }

  function getSeasonInfo(dayFloat, latDeg) {
    const d = wrapDay(dayFloat);
    // Astronomische seizoenen (NH):
    // 80..171 = lente, 172..265 = zomer, 266..354 = herfst, 355..365 & 1..79 = winter
    let nhKey = 'winter';
    if (d >= 80 && d < 172) nhKey = 'spring';
    else if (d >= 172 && d < 266) nhKey = 'summer';
    else if (d >= 266 && d < 355) nhKey = 'autumn';

    if (Math.abs(latDeg) < 6) {
      return {
        key: 'tropical',
        label: 'Tropisch (evenaar)',
        hemi: 'EQ'
      };
    }

    const isNorth = latDeg >= 0;
    const flip = {
      spring: 'autumn',
      summer: 'winter',
      autumn: 'spring',
      winter: 'summer'
    };
    const key = isNorth ? nhKey : flip[nhKey];
    const names = {
      spring: 'Lente',
      summer: 'Zomer',
      autumn: 'Herfst',
      winter: 'Winter'
    };
    const hemi = isNorth ? 'NH' : 'ZH';
    return {
      key: key,
      label: names[key] + ' (' + hemi + ')',
      hemi: hemi
    };
  }

  function formatDayLength(hours, isMidnightSun, isPolarNight) {
    if (isPolarNight) return '0u 00m (poolnacht)';
    if (isMidnightSun) return '24u 00m (middernachtzon)';
    const totalMins = Math.round(hours * 60);
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return h + 'u ' + (m < 10 ? '0' : '') + m + 'm';
  }

  function getObserverMetrics(dayFloat, latDeg) {
    const astro = getSolarAstronomy(dayFloat);
    const declDeg = astro.declDeg;
    const declRad = astro.declRad;
    const latRad = latDeg * DEG2RAD;

    const signedDeltaDeg = latDeg - declDeg; // >0: zon in zuiden, <0: zon in noorden
    const rawElevDeg = 90 - Math.abs(signedDeltaDeg);
    const elevDeg = Math.max(0, rawElevDeg);

    // Daglengte: cos(H0) = -tan(phi) * tan(delta)
    const cosH0 = -Math.tan(clamp(latDeg, -89.95, 89.95) * DEG2RAD) * Math.tan(declRad);
    let dayLengthHours = 12;
    let isPolarNight = false;
    let isMidnightSun = false;

    if (cosH0 >= 1 || rawElevDeg <= 0) {
      dayLengthHours = 0;
      isPolarNight = true;
    } else if (cosH0 <= -1) {
      dayLengthHours = 24;
      isMidnightSun = true;
    } else {
      const h0Deg = Math.acos(clamp(cosH0, -1, 1)) * RAD2DEG;
      dayLengthHours = (2 * h0Deg) / 15;
    }

    const sinElev = elevDeg > 0 ? Math.sin(elevDeg * DEG2RAD) : 0;
    const insolationPct = sinElev * 100;
    const spreadFactor = sinElev > 0.0001 ? 1 / sinElev : Infinity;
    const atmPathFactor = computeAtmPathFactor(elevDeg);
    const season = getSeasonInfo(dayFloat, latDeg);

    // Vergelijkingsbundel B (vaste hoge breedte 60° NB zodat bundel A & B het hele jaar verlicht zijn)
    const bLat = 60;
    const bElev = Math.max(0.5, 90 - Math.abs(bLat - declDeg));
    const bSin = Math.sin(bElev * DEG2RAD);
    const bundleB = {
      latDeg: bLat,
      elevDeg: bElev,
      atmFactor: computeAtmPathFactor(bElev),
      spreadFactor: 1 / bSin
    };

    return {
      astro: astro,
      latDeg: latDeg,
      declDeg: declDeg,
      signedDeltaDeg: signedDeltaDeg,
      rawElevDeg: rawElevDeg,
      elevDeg: elevDeg,
      isPolarNight: isPolarNight,
      isMidnightSun: isMidnightSun,
      dayLengthHours: dayLengthHours,
      dayLengthText: formatDayLength(dayLengthHours, isMidnightSun, isPolarNight),
      insolationPct: insolationPct,
      spreadFactor: spreadFactor,
      atmPathFactor: atmPathFactor,
      season: season,
      bundleB: bundleB
    };
  }

  // =========================================================================
  // Didactische inhoud (GeoAtlas 3D — VO Aardrijkskunde)
  // =========================================================================

  const PRESETS = {
    orbit: {
      leftMode: 'orbit',
      earthView: 'side',
      surfaceMode: 'angle',
      showBeams: false,
      showSubsolar: true
    },
    celestial: {
      leftMode: 'celestial',
      earthView: 'side',
      surfaceMode: 'angle',
      showBeams: false,
      showSubsolar: true
    },
    sunview: {
      leftMode: 'orbit',
      earthView: 'sun',
      surfaceMode: 'angle',
      showBeams: false,
      showSubsolar: true
    },
    beams: {
      leftMode: 'orbit',
      earthView: 'side',
      surfaceMode: 'spread',
      showBeams: true,
      showSubsolar: true
    }
  };

  const EXPLAIN_CARDS = [
    {
      num: '01',
      accentClass: '',
      title: 'Aardbaan & Hemelbol',
      paragraphs: [
        'De aarde draait in een jaar om de zon terwijl de <strong>aardas 23,5&deg; scheef staat</strong> en steeds naar hetzelfde punt aan de sterrenhemel (de Poolster) blijft wijzen. Daardoor kantelt in juni het noordelijk halfrond naar de zon toe en in december het zuidelijk halfrond.',
        'Schakel je naar de <strong>Hemelbol</strong>, dan bekijk je dezelfde beweging vanaf de aarde: de zon lijkt in een jaar langs de schuine <strong>ecliptica (23,5&deg;)</strong> tussen Kreeftskeerkring en Steenbokskeerkring te bewegen.'
      ],
      tryLabel: 'Probeer Hemelbol &rarr;',
      action: { preset: 'celestial', day: 355 }
    },
    {
      num: '02',
      accentClass: 'card-accent-sea',
      title: 'Aarde, Waarnemer & Poolcirkels',
      paragraphs: [
        'De waarnemer staat op de <strong>middagmeridiaan (12:00 zonnetijd)</strong>. Sleep het poppetje of de rode breedtecirkel van pool tot pool (of gebruik &uarr; / &darr;) en volg hoe de <strong>loodrechte zonnestand</strong> (gele stip, 90&deg;) tussen 23,5&deg; NB en 23,5&deg; ZB verschuift.',
        'Kies <strong>Vanaf de zon</strong> om de volledig verlichte dagzijde te zien: op 21 juni blijft het hele gebied boven de noordpoolcirkel (66,5&deg; NB) in het zonlicht (<strong>middernachtzon</strong>), terwijl Antarctica in de <strong>poolnacht</strong> ligt.'
      ],
      tryLabel: 'Bekijk vanaf de zon (21 juni) &rarr;',
      action: { preset: 'sunview', day: 172, lat: 80 }
    },
    {
      num: '03',
      accentClass: 'card-accent-sand',
      title: 'Zonlichthoek, Spreiding & Atmosfeer',
      paragraphs: [
        'Hoe dichter je bij de loodrechte zonnestand bent, hoe <strong>hoger de invalshoek</strong>. Dezelfde hoeveelheid zonne-energie valt dan op een klein oppervlak (hoge energie per m&sup2;). Op hogere breedte strijkt dezelfde bundel schuin over een veel groter oppervlak.',
        'Zet <strong>Invalshoek (Bundel A vs. B)</strong> aan om daarnaast te zien dat schuine stralen een veel <strong>langere weg door de atmosfeer</strong> afleggen, waardoor meer warmte wordt weerkaatst en geabsorbeerd voordat het licht de grond bereikt.'
      ],
      tryLabel: 'Vergelijk Bundel A vs. B &rarr;',
      action: { preset: 'beams', day: 355, lat: 52 }
    }
  ];

  const LEARNING_GOALS = [
    'Verklaren hoe de schuine stand van de aardas (23,5°) tijdens de baan om de zon de vier seizoenen veroorzaakt.',
    'Het verband beschrijven tussen datum, loodrechte zonnestand (evenaar en beide keerkringen) en daglengte.',
    'Uitleggen waarom gebieden op hoge breedte kouder zijn door een kleinere invalshoek (groter verlicht oppervlak) en een langere weg door de atmosfeer.',
    'Herkennen wanneer en waar middernachtzon en poolnacht optreden rond de poolcirkels (66,5° NB en ZB).'
  ];

  const GLOSSARY = [
    {
      term: 'Aardas-helling (23,5°)',
      level: 'onderbouw',
      category: 'baan',
      categoryLabel: '01 Aardbaan',
      def: 'De vaste schuine stand van de aardas van ongeveer 23,5° ten opzichte van het vlak van de aardbaan.',
      extra: 'Omdat de richting van de aardas het hele jaar gelijk blijft, ontvangen het noordelijk en zuidelijk halfrond om de beurt meer zonlicht.',
      jump: { preset: 'orbit', day: 172, lat: 52 }
    },
    {
      term: 'Breedteligging',
      level: 'onderbouw',
      category: 'instraling',
      categoryLabel: '03 Instraling',
      def: 'De afstand in graden ten noorden (NB) of zuiden (ZB) van de evenaar (0°).',
      extra: 'De belangrijkste klimaatfactor voor temperatuur: hoe hoger de breedtegraad, hoe schuiner de zonnestralen gemiddeld invallen.',
      jump: { preset: 'beams', day: 80, lat: 52 }
    },
    {
      term: 'Loodrechte zonnestand',
      level: 'onderbouw',
      category: 'baan',
      categoryLabel: '01 Aardbaan',
      def: 'De plek op aarde waar de zon om 12:00 zonnetijd recht boven het hoofd staat (invalshoek 90°).',
      extra: 'Dit subsolaire punt beweegt in een jaar op en neer tussen de Kreeftskeerkring (21 juni) en de Steenbokskeerkring (21 december).',
      jump: { preset: 'orbit', day: 80, lat: 0 }
    },
    {
      term: 'Kreefts- & Steenbokskeerkring',
      level: 'onderbouw',
      category: 'aarde',
      categoryLabel: '02 Aarde & Polen',
      def: 'De breedtecirkels op 23,5° NB (Kreeftskeerkring) en 23,5° ZB (Steenbokskeerkring), de uiterste grenzen van de loodrechte zonnestand.',
      extra: 'Alleen in de tropen — het gebied tussen beide keerkringen — kan de zon ooit loodrecht (90°) aan de hemel staan.',
      jump: { preset: 'sunview', day: 172, lat: 23.5 }
    },
    {
      term: 'Zonnewende (solstitium)',
      level: 'bovenbouw',
      category: 'baan',
      categoryLabel: '01 Aardbaan',
      def: 'Het moment waarop de zon haar noordelijkste (21 juni) of zuidelijkste (21 december) stand bereikt.',
      extra: 'Op het noordelijk halfrond is 21 juni de langste dag van het jaar (begin zomer) en 21 december de kortste dag (begin winter).',
      jump: { preset: 'orbit', day: 172, lat: 52 }
    },
    {
      term: 'Equinox (dag-en-nachtevening)',
      level: 'bovenbouw',
      category: 'baan',
      categoryLabel: '01 Aardbaan',
      def: 'De twee dagen per jaar (21 maart en 23 september) waarop de zon loodrecht boven de evenaar staat.',
      extra: 'Op een equinox duren dag en nacht vrijwel overal op aarde precies 12 uur en loopt de dag-nachtgrens recht over beide polen.',
      jump: { preset: 'orbit', day: 80, lat: 52 }
    },
    {
      term: 'Poolcirkels (66,5° NB & ZB)',
      level: 'onderbouw',
      category: 'aarde',
      categoryLabel: '02 Aarde & Polen',
      def: 'De breedtecirkels waarvandaan de zon minstens één etmaal per jaar niet ondergaat en één etmaal niet opkomt.',
      extra: 'De ligging 66,5° volgt direct uit de aardas-helling: 90° minus 23,5° is precies 66,5°.',
      jump: { preset: 'sunview', day: 172, lat: 80 }
    },
    {
      term: 'Middernachtzon & poolnacht',
      level: 'onderbouw',
      category: 'aarde',
      categoryLabel: '02 Aarde & Polen',
      def: 'Verschijnselen boven de poolcirkels waarbij de zon 24 uur boven de horizon blijft (zomer) of 24 uur onder de horizon blijft (winter).',
      extra: 'Op 80° NB duurt de middernachtzon maanden rond 21 juni en heerst er rond 21 december aaneengesloten poolnacht.',
      jump: { preset: 'orbit', day: 355, lat: 80 }
    },
    {
      term: 'Invalshoek van zonlicht',
      level: 'onderbouw',
      category: 'instraling',
      categoryLabel: '03 Instraling',
      def: 'De hoek waaronder zonnestralen het aardoppervlak raken (van 0° langs de horizon tot 90° loodrecht).',
      extra: 'Op 12:00 zonnetijd geldt: invalshoek = 90° − |breedtegraad − zonsdeclinatie|. Hoe groter de hoek, hoe sterker de verwarming per m².',
      jump: { preset: 'beams', day: 355, lat: 52 }
    },
    {
      term: 'Zonnestraalspreiding',
      level: 'onderbouw',
      category: 'instraling',
      categoryLabel: '03 Instraling',
      def: 'Het uitsmeren van een even brede bundel zonlicht over een groter aardoppervlak bij een kleine invalshoek.',
      extra: 'Bij 30° invalshoek spreidt een bundel zich uit over 2× zoveel oppervlak als bij 90°; elke vierkante meter ontvangt dus half zoveel energie.',
      jump: { preset: 'beams', day: 80, lat: 60 }
    },
    {
      term: 'Atmosfeerweglengte',
      level: 'bovenbouw',
      category: 'instraling',
      categoryLabel: '03 Instraling',
      def: 'De afstand die zonnestralen door de dampkring moeten afleggen voordat ze het aardoppervlak bereiken.',
      extra: 'Bij een schuine invalshoek doorkruist het licht een dikkere laag atmosfeer (in Bundel B tot ruim 4× langer), waardoor meer straling verstrooid of geabsorbeerd wordt.',
      jump: { preset: 'beams', day: 355, lat: 52 }
    },
    {
      term: 'Ecliptica & declinatie',
      level: 'bovenbouw',
      category: 'baan',
      categoryLabel: '01 Aardbaan',
      def: 'De ecliptica is de schijnbare jaarlijkse baan van de zon aan de hemelbol; de declinatie is de hoekafstand van de zon tot de hemelequator.',
      extra: 'In de Hemelbol-weergave zie je hoe de declinatie schommelt tussen +23,4° (21 juni) en −23,4° (21 december).',
      jump: { preset: 'celestial', day: 172, lat: 52 }
    }
  ];

  const SUMMARY_DATES = [
    {
      day: 80,
      title: '21 maart — Lente-equinox',
      tag: 'Declinatie 0,0°',
      cls: 'card-equinox',
      rows: [
        { k: 'Loodrechte zon', v: 'Evenaar (0°)' },
        { k: 'Nederland (52° NB)', v: 'Begin lente · 38,0° · 12u 00m' },
        { k: 'Poolgebieden', v: 'Zon komt op bij Noordpool, gaat onder bij Zuidpool' },
        { k: 'Zuidelijk halfrond', v: 'Begin herfst (dag = nacht)' }
      ]
    },
    {
      day: 172,
      title: '21 juni — Zomerzonnewende',
      tag: 'Declinatie +23,4° NB',
      cls: 'card-summer',
      rows: [
        { k: 'Loodrechte zon', v: 'Kreeftskeerkring (23,5° NB)' },
        { k: 'Nederland (52° NB)', v: 'Begin zomer · 61,4° · 16u 30m' },
        { k: 'Poolgebieden', v: 'Middernachtzon > 66,5° NB · Poolnacht > 66,5° ZB' },
        { k: 'Zuidelijk halfrond', v: 'Begin winter (kortste dag)' }
      ]
    },
    {
      day: 266,
      title: '23 september — Herfst-equinox',
      tag: 'Declinatie 0,0°',
      cls: 'card-equinox',
      rows: [
        { k: 'Loodrechte zon', v: 'Evenaar (0°)' },
        { k: 'Nederland (52° NB)', v: 'Begin herfst · 38,0° · 12u 00m' },
        { k: 'Poolgebieden', v: 'Overgang naar poolnacht (Noord) en poolzomer (Zuid)' },
        { k: 'Zuidelijk halfrond', v: 'Begin lente (dag = nacht)' }
      ]
    },
    {
      day: 355,
      title: '21 december — Winterzonnewende',
      tag: 'Declinatie −23,4° ZB',
      cls: 'card-winter',
      rows: [
        { k: 'Loodrechte zon', v: 'Steenbokskeerkring (23,5° ZB)' },
        { k: 'Nederland (52° NB)', v: 'Begin winter · 14,6° · 7u 30m' },
        { k: 'Poolgebieden', v: 'Poolnacht > 66,5° NB · Middernachtzon > 66,5° ZB' },
        { k: 'Zuidelijk halfrond', v: 'Begin zomer (langste dag)' }
      ]
    }
  ];

  const SUMMARY_TEXT =
    'De seizoenen ontstaan niet door de afstand tot de zon, maar door de vaste scheefstand van de aardas (23,5°). ' +
    'Wanneer een halfrond naar de zon is gekanteld, zijn zowel de invalshoek van het zonlicht (geconcentreerde energie op een klein oppervlak en een kortere weg door de atmosfeer) ' +
    'als de daglengte veel groter — samen zorgen die voor warme zomers. Een half jaar later kantelt hetzelfde halfrond van de zon weg, wat leidt tot lage zonnestanden, korte dagen en winter.';

  return {
    DEG2RAD: DEG2RAD,
    RAD2DEG: RAD2DEG,
    OBLIQUITY_DEG: OBLIQUITY_DEG,
    OBLIQUITY_RAD: OBLIQUITY_RAD,
    MONTHS: MONTHS,
    MONTH_STARTS: MONTH_STARTS,
    KEY_DATES: KEY_DATES,
    PRESETS: PRESETS,
    EXPLAIN_CARDS: EXPLAIN_CARDS,
    LEARNING_GOALS: LEARNING_GOALS,
    GLOSSARY: GLOSSARY,
    SUMMARY_DATES: SUMMARY_DATES,
    SUMMARY_TEXT: SUMMARY_TEXT,
    clamp: clamp,
    wrapDay: wrapDay,
    fmtNL: fmtNL,
    formatLat: formatLat,
    dayOfYearToDate: dayOfYearToDate,
    dayOfYearToLambda: dayOfYearToLambda,
    lambdaToDayOfYear: lambdaToDayOfYear,
    getSolarAstronomy: getSolarAstronomy,
    getObserverMetrics: getObserverMetrics,
    computeAtmPathFactor: computeAtmPathFactor
  };
})();
