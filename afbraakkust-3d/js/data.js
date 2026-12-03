/* ==========================================================================
   js/data.js — Educatieve inhoud voor alle 6 fasen van de afbraakkust
   Geschikt voor aardrijkskunde in het voortgezet onderwijs (VO).
   ========================================================================== */

(function (global) {
  'use strict';

  const TERMS = {
    'Afbraakkust':
      'Een kust waar de zee meer materiaal wegslaat dan aanvoert. Kenmerkend zijn steile kliffen, brandingsnissen en een kustlijn die op termijn landinwaarts terugwijkt.',
    'Klif':
      'Een steile rotswand langs de kust, vaak opgebouwd uit verschillende gesteentelagen (zoals kalksteen, zandsteen of kleisteen).',
    'Golfslag':
      'De voortdurende kracht van aanrollende en brekende golven tegen de kust. De meeste energie komt vrij rond het gemiddelde zeeniveau.',
    'Hydraulische werking':
      'Erosie doordat golven water en samengeperste lucht met grote kracht in scheuren en spleten van de rots persen, waardoor het gesteente loswrikt.',
    'Abrasie':
      'Schurende erosie: zand, kiezels en stenen die door de golven tegen de klifvoet worden geslingerd, slijpen het gesteente langzaam weg.',
    'Brandingsnis':
      'Een holle insnijding aan de voet van een klif op golfslaghoogte, ontstaan door langdurige abrasie en hydraulische werking.',
    'Overhangende klif':
      'Het bovenste deel van de klif dat door het ontstaan van de brandingsnis geen directe ondersteuning meer heeft en onder spanning komt te staan.',
    'Puin':
      'De hoekige rotsblokken en stenen die na een klifinstorting aan de voet van de rotswand blijven liggen (puinhelling).',
    'Kuststroming':
      'De stroming langs de kust en de terugstroom van golven die vergruisd gesteente, kiezels en zand geleidelijk afvoeren.',
    'Brandingsplatform':
      'Een vlakke, licht naar zee hellende rotsbodem aan de voet van een terugwijkende klif. Het is het overblijfsel van de vroegere kust.',
    'Terugwijkende kustlijn':
      'De geleidelijke landinwaartse verplaatsing van de klifrand over honderden tot duizenden jaren door herhaalde cycli van erosie en instorting.'
  };

  const PHASES = [
    {
      index: 0,
      id: 'beginsituatie',
      shortLabel: 'Beginsituatie',
      title: 'Beginsituatie',
      badge: 'FASE 1 VAN 6',
      epoch: 'Starttijd · 0 jaar',
      targetProgress: 0.0,
      summary:
        'Een relatief rechte, ongeschonden rotskust grenst direct aan zee. De horizontale gesteentelagen vormen een steile klifwand.',
      detail:
        'Voordat sterke kustafbraak zichtbaar wordt, loopt de kustlijn nog vrij recht langs het water. De golven bereiken de voet van de klif bij hoogwater en storm, maar hebben het gesteente nog niet diep uitgehold. Boven op de klif ligt een begroeid kustplateau met natuurlijke hoogteverschillen.',
      points: [
        'Relatief rechte, steile rotskust zonder diepe insnijdingen.',
        'Duidelijk zichtbare horizontale sedimentlagen in de klifwand.',
        'Smal onderwater-kustprofiel; de klif staat dicht bij de oorspronkelijke waterlijn.'
      ],
      terms: ['Afbraakkust', 'Klif', 'Golfslag']
    },
    {
      index: 1,
      id: 'erosie',
      shortLabel: 'Erosie',
      title: 'Erosie door golfslag',
      badge: 'FASE 2 VAN 6',
      epoch: 'Na ~200 jaar',
      targetProgress: 1.55,
      summary:
        'Aanrollende golven slaan onafgebroken tegen de voet van de klif. Precies rond de waterlijn raakt het gesteente aangetast.',
      detail:
        'De energie van de branding concentreert zich in een smalle strook rond zeeniveau. Twee erosieprocessen werken samen: bij hydraulische werking wordt lucht in kleine rotsscheuren samengeperst, en bij abrasie schuren zand en kiezels in het opspattende water het gesteente weg.',
      points: [
        'Erosie vindt vooral plaats aan de voet van de klif (de brandingszone).',
        'Natte, ruw uitgesleten zone ontstaat langs de onderkant van de rotswand.',
        'Kleine steensplinters en zandkorrels raken los en versterken de schurende werking.'
      ],
      terms: ['Golfslag', 'Hydraulische werking', 'Abrasie']
    },
    {
      index: 2,
      id: 'brandingsnis',
      shortLabel: 'Brandingsnis',
      title: 'Ontstaan van een brandingsnis',
      badge: 'FASE 3 VAN 6',
      epoch: 'Na ~650 jaar',
      targetProgress: 2.65,
      summary:
        'Door eeuwenlange golfslag snijdt de zee een diepe uitholling in de klifvoet: de brandingsnis. De bovenkant hangt nu over.',
      detail:
        'Naarmate de insnijding meters diep het gesteente binnendringt, verliest de bovenliggende rotsmassa haar steun. Onder invloed van de zwaartekracht en verwering door regenwater ontstaan boven op het klifplateau spanningsscheuren parallel aan de rand.',
      points: [
        'Duidelijke holle brandingsnis op golfslaghoogte met donkere schaduwwerking.',
        'Bovenste rotslagen vormen een onstabiele overhangende klif.',
        'Verticale scheuren aan de bovenrand kondigen een aanstaande instorting aan.'
      ],
      terms: ['Brandingsnis', 'Overhangende klif', 'Abrasie']
    },
    {
      index: 3,
      id: 'instorting',
      shortLabel: 'Instorting',
      title: 'Instorting van de klif',
      badge: 'FASE 4 VAN 6',
      epoch: 'Na ~1.100 jaar',
      targetProgress: 3.72,
      summary:
        'De overhangende klif wordt te zwaar en stort langs de scheuren naar beneden. Aan de voet ontstaat een berg hoekig puin.',
      detail:
        'Wanneer de brandingsnis te diep is geworden, overschrijdt het gewicht van de overhang de sterkte van het gesteente. Grote rotsblokken breken los en storten in de branding. Achter de instorting komt een nieuw, steil en lichter gekleurd breukvlak vrij dat al een stuk landinwaarts ligt.',
      points: [
        'Rotsblokken vallen zichtbaar naar beneden en vormen een puinhelling.',
        'De klifwand springt direct landinwaarts terug met verse breukvlakken.',
        'Het gevallen puin vangt tijdelijk een deel van de golfslag op.'
      ],
      terms: ['Overhangende klif', 'Puin', 'Klif']
    },
    {
      index: 4,
      id: 'puinafvoer',
      shortLabel: 'Puinafvoer',
      title: 'Afvoer van puin',
      badge: 'FASE 5 VAN 6',
      epoch: 'Na ~2.000 jaar',
      targetProgress: 4.65,
      summary:
        'De golven vergruizen de gevallen rotsblokken en voeren het materiaal via de terugstroom en kuststroming langzaam af.',
      detail:
        'De branding rolt en botst de losse stenen voortdurend tegen elkaar, waardoor de hoekige blokken kleiner en ronder worden. Fijn zand en grind worden door de terugtrekkende golf en stroming langs de kust afgevoerd. Zo verdwijnt de beschermende puinhelling en ligt de klifvoet weer open.',
      points: [
        'Grote rotsblokken worden kleiner en afgerond door onderlinge botsing.',
        'Troebele sedimentpluimen tonen het transport van fijn materiaal in het water.',
        'De nieuwe voet van de klif raakt opnieuw blootgesteld aan directe golfslag.'
      ],
      terms: ['Puin', 'Kuststroming', 'Abrasie']
    },
    {
      index: 5,
      id: 'terugwijking',
      shortLabel: 'Terugwijking',
      title: 'Terugwijkende kustlijn',
      badge: 'FASE 6 VAN 6',
      epoch: 'Na ~4.500 jaar',
      targetProgress: 5.85,
      summary:
        'Na herhaalde cycli van nisvorming, instorting en puinafvoer is de hele kustlijn ver landinwaarts teruggeweken.',
      detail:
        'Vergelijk de huidige klifrand met de gemarkeerde oorspronkelijke kustlijn in zee: tientallen meters rots zijn in duizenden jaren verdwenen. Voor de teruggeweken klif ligt nu een breed, vlak brandingsplatform (abrasieplatform) dat bij laagwater zichtbaar is. Aan de nieuwe klifvoet begint het proces opnieuw.',
      points: [
        'De volledige klifrand ligt tientallen meters verder landinwaarts.',
        'Een breed, licht hellend brandingsplatform blijft achter aan de zeezijde.',
        'Het proces is cyclisch: aan de nieuwe klifvoet vormt zich alweer een nieuwe nis.'
      ],
      terms: ['Terugwijkende kustlijn', 'Brandingsplatform', 'Afbraakkust']
    }
  ];

  // Camerastandpunten (helikopterperspectief is de standaard)
  const CAMERA_PRESETS = {
    helicopter: {
      name: 'Helikopter',
      azimuth: -0.78,      // schuin vanaf zee & zuidzijde richting klifwand
      elevation: 0.44,     // ~25 graden boven de horizon (echt helikopterperspectief)
      distance: 54,
      targetOffset: { x: 2.0, y: 3.4, z: 0.5 }
    },
    notch: {
      name: 'Brandingsnis',
      azimuth: -0.92,      // schuin langs de klifwand zodat holle nis, schaduw en overhang duidelijk zijn
      elevation: 0.17,
      distance: 29,
      targetOffset: { x: 1.8, y: 2.5, z: -1.5 }
    },
    coastline: {
      name: 'Overzicht',
      azimuth: -0.48,      // hoog overzicht zodat kustterugwijking en platform direct opvallen
      elevation: 0.88,
      distance: 66,
      targetOffset: { x: 3.5, y: 1.5, z: 0.0 }
    },
    sea: {
      name: 'Vanaf zee',
      azimuth: -1.52,      // recht vanaf open zee richting het kliffront
      elevation: 0.28,
      distance: 48,
      targetOffset: { x: 1.0, y: 4.5, z: 0.0 }
    }
  };

  // De 5 gevraagde educatieve labels in het 3D-landschap
  const LABELS = [
    {
      id: 'klif',
      text: 'Klif',
      termKey: 'Klif',
      minProgress: 0.0,
      maxProgress: 6.0,
      emphasizePhases: [0, 3]
    },
    {
      id: 'golfslag',
      text: 'Golfslag',
      termKey: 'Golfslag',
      minProgress: 0.0,
      maxProgress: 6.0,
      emphasizePhases: [1]
    },
    {
      id: 'brandingsnis',
      text: 'Brandingsnis',
      termKey: 'Brandingsnis',
      minProgress: 1.25,
      maxProgress: 6.0,
      emphasizePhases: [2]
    },
    {
      id: 'puin',
      text: 'Puin',
      termKey: 'Puin',
      minProgress: 3.22,
      maxProgress: 5.55,
      emphasizePhases: [3, 4]
    },
    {
      id: 'terugwijking',
      text: 'Terugwijkende kustlijn',
      termKey: 'Terugwijkende kustlijn',
      minProgress: 3.45,
      maxProgress: 6.0,
      emphasizePhases: [5]
    }
  ];

  // Vertaalt continue voortgang (0..6) naar overzichtelijke schaalwaarden in jaren & meters
  function getMetricsAtProgress(progress) {
    const p = Math.max(0, Math.min(6, progress));
    // Niet-lineaire geologische tijdschaal: latere cycli beslaan duizenden jaren
    let years = 0;
    if (p <= 1) years = p * 50;
    else if (p <= 2) years = 50 + (p - 1) * 250;
    else if (p <= 3) years = 300 + (p - 2) * 450;
    else if (p <= 4) years = 750 + (p - 3) * 500;
    else if (p <= 5) years = 1250 + (p - 4) * 1050;
    else years = 2300 + (p - 5) * 2200;

    return {
      years: Math.round(years / 10) * 10
    };
  }

  global.COAST_DATA = {
    TERMS: TERMS,
    PHASES: PHASES,
    CAMERA_PRESETS: CAMERA_PRESETS,
    LABELS: LABELS,
    getMetricsAtProgress: getMetricsAtProgress
  };
})(window);
