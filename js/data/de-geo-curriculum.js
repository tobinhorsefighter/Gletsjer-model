/* ==========================================================================
   GeoAtlas — Lesmethode De Geo (LRN-line · havo/vwo)
   Volledige indeling voor Klas 1, Klas 2 en Klas 3:
   Leerjaar → Hoofdstuk (H1 t/m H8) → Paragraaf (§x.1 t/m §x.4)
   Inclusief koppeling van alle 3D-modellen, Bevolkingsdata en Migratiekaart.
   ========================================================================== */

window.DE_GEO_CURRICULUM = (function () {
  'use strict';

  const RESOURCES = {
    australieH1: {
      id: 'australieH1',
      type: 'page',
      badge: 'Oefenmodule',
      tag: '41 opgaven',
      theme: 'Gebiedskennis & Atlasvaardigheden',
      difficulty: '1 havo/vwo',
      title: 'Australië & Kaartvaardigheden',
      subtitle: 'De Geo H1 · Coördinaten, schaal, landschap & bevolking',
      shortDesc: 'Interactieve oefenmodule in 3 rondes (41 opgaven): oefen wereldcoördinaten (Bron W20), meet afstanden met een sleepbare liniaal, wijs kaartonderdelen aan en verken landschap & bevolking van Australië.',
      region: 'Australië & Wereldkaart',
      url: 'australie-h1.html',
      ctaLabel: 'Open Oefenmodule'
    },
    australieKaart: {
      id: 'australieKaart',
      type: 'page',
      badge: 'Thematische kaart',
      tag: '6 kaartlagen',
      theme: 'Gebiedskennis & Atlasvaardigheden',
      difficulty: '1 havo/vwo',
      title: 'Thematische Kaart van Australië',
      subtitle: 'Landschap, vegetatie, neerslag, bevolking, Aboriginals & schaalvergelijking',
      shortDesc: 'Combineer 6 thematische kaartlagen met transparantieschuifjes, sleep Nederland of West-Europa over Australië, meet afstanden, bekijk 11 plekken met foto’s en maak 4 analysevragen.',
      region: 'Australië · 11 locaties',
      url: 'australie-kaart/index.html',
      ctaLabel: 'Open Thematische Kaart'
    },
    bevolkingsdata: {
      id: 'bevolkingsdata',
      type: 'page',
      badge: 'Interactieve data',
      tag: 'Live API',
      theme: 'Bevolking & Ruimte',
      difficulty: 'Onderbouw',
      title: 'Wereldbevolking in Cijfers',
      subtitle: 'Live World Bank Open Data · Demografische transitie & groei',
      shortDesc: 'Bekijk en vergelijk live bevolkingscijfers per land: bevolkingsgroei, geboorte- en sterftecijfers, demografische transitie, levensverwachting en verstedelijking.',
      region: 'Wereldwijd · World Bank API',
      url: 'bevolking.html',
      ctaLabel: 'Open Bevolkingsdata'
    },
    migratieEuropa: {
      id: 'migratieEuropa',
      type: 'page',
      badge: 'Interactieve kaart',
      tag: '2 havo',
      theme: 'Europa & Grenzen',
      difficulty: '2 havo',
      title: 'Migratiestromen richting Europa',
      subtitle: 'Bosatlas-migratiekaart (2015–2025) · Fort Europa',
      shortDesc: 'Ontdek op een realistische kaart welke routes migranten en vluchtelingen richting Europa nemen, wat push- en pullfactoren zijn en hoe de EU-buitengrens werkt.',
      region: 'Europa, Afrika & Midden-Oosten',
      url: 'migratie-europa.html',
      ctaLabel: 'Open Migratiekaart'
    }
  };

  const GRADES = [
    /* ======================================================================
       KLAS 1 HAVO/VWO (De Geo · LRN-line)
       ====================================================================== */
    {
      id: 'klas-1',
      shortLabel: 'Klas 1',
      title: 'Klas 1 havo/vwo',
      subtitle: 'De Geo · LRN-line',
      description: 'Kennismaking met aardrijkskunde in Australië, grote natuurlandschappen, natuurrampen in Japan, klimaat in Europa en de eigen leefomgeving.',
      chapters: [
        {
          id: 'k1-h1',
          number: 1,
          code: 'H1',
          title: 'Australië',
          theme: 'Gebiedskennis & Atlasvaardigheden',
          summary: 'Werken met foto’s, kaarten, schaal, coördinaten, Sydney en tijd en afstand in Australië.',
          paragraphs: [
            {
              id: 'k1-h1-p1',
              code: '§1.1',
              title: 'Australië op foto’s en kaarten',
              items: [{ type: 'page', id: 'australieH1' }]
            },
            { id: 'k1-h1-p2', code: '§1.2', title: 'Inzoomen op Sydney', items: [] },
            {
              id: 'k1-h1-p3',
              code: '§1.3',
              title: 'Australië in de atlas',
              items: [{ type: 'page', id: 'australieKaart' }]
            },
            { id: 'k1-h1-p4', code: '§1.4', title: 'Bronnen: Tijd en afstand in Australië', items: [] }
          ]
        },
        {
          id: 'k1-h2',
          number: 2,
          code: 'H2',
          title: 'Grote natuurlandschappen op aarde',
          theme: 'Landschapszones',
          summary: 'Van tropisch regenwoud en droge gebieden in Afrika tot het noordpoolgebied en hooggebergte.',
          paragraphs: [
            { id: 'k1-h2-p1', code: '§2.1', title: 'Ontbossing in het Amazonegebied', items: [] },
            { id: 'k1-h2-p2', code: '§2.2', title: 'Droge gebieden in Afrika', items: [] },
            { id: 'k1-h2-p3', code: '§2.3', title: 'De Inuit in het noordpoolgebied', items: [] },
            { id: 'k1-h2-p4', code: '§2.4', title: 'Het Lötschental', items: [] }
          ]
        },
        {
          id: 'k1-h3',
          number: 3,
          code: 'H3',
          title: 'Gambia: de smiling coast van Afrika',
          theme: 'Arm & Rijk',
          summary: 'Welvaartsverschillen, bevolkingskenmerken en ontwikkelingskansen in West-Afrika.',
          paragraphs: [
            { id: 'k1-h3-p1', code: '§3.1', title: 'Gambia: een andere wereld', items: [] },
            { id: 'k1-h3-p2', code: '§3.2', title: 'Arm en rijk in Gambia', items: [] },
            { id: 'k1-h3-p3', code: '§3.3', title: 'Bronnen: Bevolkingskenmerken van Gambia', items: [] },
            { id: 'k1-h3-p4', code: '§3.4', title: 'Kansen voor Gambia', items: [] }
          ]
        },
        {
          id: 'k1-h4',
          number: 4,
          code: 'H4',
          title: 'Natuurrampen in Japan',
          theme: 'Endogene krachten',
          summary: 'Platentektoniek langs de Ring van Vuur, aardbevingen, tsunami’s en stratovulkanen in Japan.',
          paragraphs: [
            {
              id: 'k1-h4-p1',
              code: '§4.1',
              title: 'Japan: land in de Ring van Vuur',
              items: [{ type: 'model', id: 'platentektoniek' }]
            },
            {
              id: 'k1-h4-p2',
              code: '§4.2',
              title: 'De grote Oost-Japanse ramp',
              items: [{ type: 'model', id: 'tsunami' }]
            },
            {
              id: 'k1-h4-p3',
              code: '§4.3',
              title: 'De vulkaan de Aso',
              items: [{ type: 'model', id: 'vulkanen' }]
            },
            {
              id: 'k1-h4-p4',
              code: '§4.4',
              title: 'Bronnen: Omgaan met rampen',
              items: [{ type: 'model', id: 'tsunami' }]
            }
          ]
        },
        {
          id: 'k1-h5',
          number: 5,
          code: 'H5',
          title: 'Land in Zuidoost-Azië: Indonesië',
          theme: 'Cultuur & Economie',
          summary: 'De Indonesische archipel, culturele diversiteit, economische groei en verstedelijking.',
          paragraphs: [
            { id: 'k1-h5-p1', code: '§5.1', title: 'De Indonesische archipel', items: [] },
            { id: 'k1-h5-p2', code: '§5.2', title: 'De cultuur van Zuidoost-Azië', items: [] },
            { id: 'k1-h5-p3', code: '§5.3', title: 'Snelle economische veranderingen', items: [] },
            { id: 'k1-h5-p4', code: '§5.4', title: 'Verstedelijking', items: [] }
          ]
        },
        {
          id: 'k1-h6',
          number: 6,
          code: 'H6',
          title: 'Klimaat en natuurlandschap in Europa',
          theme: 'Klimaat & Atmosfeer',
          summary: 'Breedteligging, de Golfstroom, reliëf als klimaatfactor, Köppen-klimaatzones en klimaatverandering.',
          paragraphs: [
            { id: 'k1-h6-p1', code: '§6.1', title: 'De invloed van de Golfstroom', items: [] },
            { id: 'k1-h6-p2', code: '§6.2', title: 'Reliëf als klimaatfactor', items: [] },
            {
              id: 'k1-h6-p3',
              code: '§6.3',
              title: 'Europa: klimaat en vegetatie',
              items: [{ type: 'model', id: 'klimaatzones' }]
            },
            { id: 'k1-h6-p4', code: '§6.4', title: 'Klimaatverandering', items: [] }
          ]
        },
        {
          id: 'k1-h7',
          number: 7,
          code: 'H7',
          title: 'Je eigen omgeving in beeld',
          theme: 'Leefomgeving',
          summary: 'Woningtypen, wijkinrichting, verschillen tussen stad en platteland en buurtonderzoek.',
          paragraphs: [
            { id: 'k1-h7-p1', code: '§7.1', title: 'De inrichting van een wijk', items: [] },
            { id: 'k1-h7-p2', code: '§7.2', title: 'De Kinkerbuurt: inrichting en bewoners', items: [] },
            { id: 'k1-h7-p3', code: '§7.3', title: 'Stad of platteland?', items: [] },
            { id: 'k1-h7-p4', code: '§7.4', title: 'Bronnen: Onderzoek je eigen buurt', items: [] }
          ]
        },
        {
          id: 'k1-h8',
          number: 8,
          code: 'H8',
          title: 'Brazilië: reus van Zuid-Amerika',
          theme: 'Globalisering & Ongelijkheid',
          summary: 'Landschap, bevolking, wereldeconomie, sociale ongelijkheid en duurzaamheid in Brazilië.',
          paragraphs: [
            { id: 'k1-h8-p1', code: '§8.1', title: 'Brazilië: landschap en bevolking', items: [] },
            { id: 'k1-h8-p2', code: '§8.2', title: 'Brazilië in de wereldeconomie', items: [] },
            { id: 'k1-h8-p3', code: '§8.3', title: 'Ongelijkheid in Brazilië', items: [] },
            { id: 'k1-h8-p4', code: '§8.4', title: 'Bronnen: Duurzaamheid en Brazilië', items: [] }
          ]
        }
      ]
    },

    /* ======================================================================
       KLAS 2 HAVO/VWO (De Geo · LRN-line)
       ====================================================================== */
    {
      id: 'klas-2',
      shortLabel: 'Klas 2',
      title: 'Klas 2 havo/vwo',
      subtitle: 'De Geo · LRN-line',
      description: 'Waanzinnig China, exogene landschapsvorming van de Alpen tot de kust, het Midden-Oosten, Europa, Nigeria en duurzaamheid in Nederland.',
      chapters: [
        {
          id: 'k2-h1',
          number: 1,
          code: 'H1',
          title: 'Waanzinnig China',
          theme: 'Globalisering',
          summary: 'Bevolking en ruimte in China, van kopiëren naar innoveren, Chinese diaspora en de Nieuwe Zijderoute.',
          paragraphs: [
            { id: 'k2-h1-p1', code: '§1.1', title: 'China: bevolking en ruimte', items: [] },
            { id: 'k2-h1-p2', code: '§1.2', title: 'China: van kopiëren naar innoveren', items: [] },
            { id: 'k2-h1-p3', code: '§1.3', title: 'Overal Chinezen', items: [] },
            { id: 'k2-h1-p4', code: '§1.4', title: 'De Nieuwe Zijderoute', items: [] }
          ]
        },
        {
          id: 'k2-h2',
          number: 2,
          code: 'H2',
          title: 'Van de bergen naar de zee',
          theme: 'Exogene krachten',
          summary: 'Gebergtevorming in de Alpen, gletsjers, het stroomgebied van de Rijn en afbraak- en aanslibbingskusten.',
          paragraphs: [
            { id: 'k2-h2-p1', code: '§2.1', title: 'De vorming van de Alpen', items: [] },
            {
              id: 'k2-h2-p2',
              code: '§2.2',
              title: 'Rivieren van ijs',
              items: [{ type: 'model', id: 'gletsjers' }]
            },
            {
              id: 'k2-h2-p3',
              code: '§2.3',
              title: 'Het stroomgebied van de Rijn',
              items: [{ type: 'model', id: 'riviersystemen' }]
            },
            {
              id: 'k2-h2-p4',
              code: '§2.4',
              title: 'Kustvormen',
              items: [
                { type: 'model', id: 'kustvormen' },
                { type: 'model', id: 'aanslibbingskust' }
              ]
            }
          ]
        },
        {
          id: 'k2-h3',
          number: 3,
          code: 'H3',
          title: 'Het Midden-Oosten: regio van verschillen',
          theme: 'Regiostudie',
          summary: 'Kennismaking met het Midden-Oosten, Dubai, waterschaarste en geopolitiek rond het Suezkanaal en de Rode Zee.',
          paragraphs: [
            { id: 'k2-h3-p1', code: '§3.1', title: 'Het Midden-Oosten: een kennismaking', items: [] },
            { id: 'k2-h3-p2', code: '§3.2', title: 'De wondere wereld van Dubai', items: [] },
            { id: 'k2-h3-p3', code: '§3.3', title: 'Water in het Midden-Oosten', items: [] },
            { id: 'k2-h3-p4', code: '§3.4', title: 'Geopolitiek in het Suezkanaal en de Rode Zee', items: [] }
          ]
        },
        {
          id: 'k2-h4',
          number: 4,
          code: 'H4',
          title: 'Grenzeloos Europa?',
          theme: 'Europa & Grenzen',
          summary: 'Berlijn, de economische positie van Duitsland, Europese samenwerking en buitengrenzen.',
          paragraphs: [
            { id: 'k2-h4-p1', code: '§4.1', title: 'Berlijn', items: [] },
            { id: 'k2-h4-p2', code: '§4.2', title: 'Duitsland: de Europese reus', items: [] },
            { id: 'k2-h4-p3', code: '§4.3', title: 'Europa: verenigd in verscheidenheid', items: [] },
            {
              id: 'k2-h4-p4',
              code: '§4.4',
              title: 'Bronnen: Fort Europa',
              items: [{ type: 'page', id: 'migratieEuropa' }]
            }
          ]
        },
        {
          id: 'k2-h5',
          number: 5,
          code: 'H5',
          title: 'Nigeria: rijk en toch ook arm',
          theme: 'Ontwikkeling & Grondstoffen',
          summary: 'Regionale verschillen, de olie-industrie in de Nigerdelta, ontwikkelingskansen en de groei van megastad Lagos.',
          paragraphs: [
            { id: 'k2-h5-p1', code: '§5.1', title: 'Land van grote verschillen', items: [] },
            { id: 'k2-h5-p2', code: '§5.2', title: 'Olie-industrie: vloek of zegen?', items: [] },
            { id: 'k2-h5-p3', code: '§5.3', title: 'Bronnen: Kansen en bedreigingen voor Nigeria', items: [] },
            { id: 'k2-h5-p4', code: '§5.4', title: 'Lagos: straks de grootste stad ter wereld?', items: [] }
          ]
        },
        {
          id: 'k2-h6',
          number: 6,
          code: 'H6',
          title: 'Nederland: klimaat en duurzaamheid',
          theme: 'Klimaat & Water',
          summary: 'Klimaatverandering, duurzaamheid in Nederland, bescherming van de kust en waterafvoer, droogte en hitte.',
          paragraphs: [
            { id: 'k2-h6-p1', code: '§6.1', title: 'Het klimaat verandert', items: [] },
            { id: 'k2-h6-p2', code: '§6.2', title: 'Nederland duurzaam?', items: [] },
            { id: 'k2-h6-p3', code: '§6.3', title: 'Bescherming van de kust', items: [] },
            { id: 'k2-h6-p4', code: '§6.4', title: 'Waterafvoer, droogte en hitte', items: [] }
          ]
        },
        {
          id: 'k2-h7',
          number: 7,
          code: 'H7',
          title: 'Noord- en Zuid-Korea: overeenkomsten en verschillen',
          theme: 'Bevolking & Politiek',
          summary: 'Bevolkingskenmerken, economische groei van Zuid-Korea en contrasten op het Koreaans schiereiland.',
          paragraphs: [
            { id: 'k2-h7-p1', code: '§7.1', title: 'Bronnen: Bevolkingskenmerken', items: [] },
            { id: 'k2-h7-p2', code: '§7.2', title: 'Verschillen tussen Noord- en Zuid-Korea', items: [] },
            { id: 'k2-h7-p3', code: '§7.3', title: 'Wonderen aan de rivier de Han', items: [] },
            { id: 'k2-h7-p4', code: '§7.4', title: 'Hoe gaat het verder?', items: [] }
          ]
        },
        {
          id: 'k2-h8',
          number: 8,
          code: 'H8',
          title: 'De poolgebieden',
          theme: 'Klimaat & Landschap',
          summary: 'Het Noordpoolgebied en Antarctica, smeltend land- en zee-ijs, klimaatverandering en geopolitiek.',
          paragraphs: [
            {
              id: 'k2-h8-p1',
              code: '§8.1',
              title: 'Land van sneeuw en ijs',
              items: [{ type: 'model', id: 'seizoenen' }]
            },
            { id: 'k2-h8-p2', code: '§8.2', title: 'Antarctica', items: [] },
            { id: 'k2-h8-p3', code: '§8.3', title: 'Bronnen: Klimaatverandering', items: [] },
            { id: 'k2-h8-p4', code: '§8.4', title: 'Bronnen: Kansen of bedreigingen', items: [] }
          ]
        }
      ]
    },

    /* ======================================================================
       KLAS 3 HAVO/VWO (De Geo · LRN-line)
       ====================================================================== */
    {
      id: 'klas-3',
      shortLabel: 'Klas 3',
      title: 'Klas 3 havo/vwo',
      subtitle: 'De Geo · LRN-line',
      description: 'De VS, Nederland in 2050, subductie in Chili, het moessonklimaat in India, Nederlandse landschappen en wereldbevolking.',
      chapters: [
        {
          id: 'k3-h1',
          number: 1,
          code: 'H1',
          title: 'De Verenigde Staten in beeld',
          theme: 'Klimaat, Stad & Migratie',
          summary: 'Klimaat en landschap van de VS, extreem weer, stadsvorming in Chicago en migratie.',
          paragraphs: [
            { id: 'k3-h1-p1', code: '§1.1', title: 'Klimaat en landschap', items: [] },
            { id: 'k3-h1-p2', code: '§1.2', title: 'Extreem weer', items: [] },
            { id: 'k3-h1-p3', code: '§1.3', title: 'Stad in Amerika: Chicago', items: [] },
            { id: 'k3-h1-p4', code: '§1.4', title: 'Migratie in de VS', items: [] }
          ]
        },
        {
          id: 'k3-h2',
          number: 2,
          code: 'H2',
          title: 'Nederland in 2050',
          theme: 'Ruimtelijke Inrichting',
          summary: 'Toekomst van stad en platteland, mobiliteit en verduurzaming van Amsterdam in 2050.',
          paragraphs: [
            { id: 'k3-h2-p1', code: '§2.1', title: 'De stad in 2050', items: [] },
            { id: 'k3-h2-p2', code: '§2.2', title: 'Het platteland in 2050', items: [] },
            { id: 'k3-h2-p3', code: '§2.3', title: 'Bronnen: Mobiliteit in 2050', items: [] },
            { id: 'k3-h2-p4', code: '§2.4', title: 'Bronnen: Amsterdam in 2050', items: [] }
          ]
        },
        {
          id: 'k3-h3',
          number: 3,
          code: 'H3',
          title: 'Chili: het land waar de aarde ophoudt',
          theme: 'Endogene krachten',
          summary: 'Klimaatzones langs de westkust van Zuid-Amerika, subductie langs de Peru-Chilitrog, aardbevingen en vulkanisme.',
          paragraphs: [
            { id: 'k3-h3-p1', code: '§3.1', title: 'Klimaat', items: [] },
            {
              id: 'k3-h3-p2',
              code: '§3.2',
              title: 'Chili beeft',
              items: [{ type: 'model', id: 'subductiezones' }]
            },
            { id: 'k3-h3-p3', code: '§3.3', title: 'Chili brandt', items: [] },
            { id: 'k3-h3-p4', code: '§3.4', title: 'Bronnen: Chili in beeld', items: [] }
          ]
        },
        {
          id: 'k3-h4',
          number: 4,
          code: 'H4',
          title: 'Het Verenigd Koninkrijk verandert',
          theme: 'Economie & Bevolking',
          summary: 'Economische structuurverandering van industrie naar hightech, bevolkingssamenstelling en Europa.',
          paragraphs: [
            { id: 'k3-h4-p1', code: '§4.1', title: 'Een belangrijke speler op het wereldtoneel', items: [] },
            { id: 'k3-h4-p2', code: '§4.2', title: 'Engeland: van industrie naar hightech', items: [] },
            { id: 'k3-h4-p3', code: '§4.3', title: 'Bronnen: Bevolkingssamenstelling', items: [] },
            { id: 'k3-h4-p4', code: '§4.4', title: 'Veranderingen in Europa', items: [] }
          ]
        },
        {
          id: 'k3-h5',
          number: 5,
          code: 'H5',
          title: 'Verschillen in India',
          theme: 'Klimaat & Atmosfeer',
          summary: 'Regionale verschillen in India, het moessonklimaat met ITCZ en stuwingsregen, economische groei en verstedelijking.',
          paragraphs: [
            { id: 'k3-h5-p1', code: '§5.1', title: 'India: een land vol verschillen', items: [] },
            {
              id: 'k3-h5-p2',
              code: '§5.2',
              title: 'Het land van de moesson',
              items: [{ type: 'model', id: 'moesson-itcz' }]
            },
            { id: 'k3-h5-p3', code: '§5.3', title: 'Booming India', items: [] },
            { id: 'k3-h5-p4', code: '§5.4', title: 'Verstedelijking', items: [] }
          ]
        },
        {
          id: 'k3-h6',
          number: 6,
          code: 'H6',
          title: 'Landschap in je eigen omgeving',
          theme: 'Nederlandse Landschappen',
          summary: 'Sporen uit de ijstijd, zeespiegelstijging en het Nederlandse kust-, zand- en lösslandschap.',
          paragraphs: [
            { id: 'k3-h6-p1', code: '§6.1', title: 'Sporen uit de ijstijd', items: [] },
            { id: 'k3-h6-p2', code: '§6.2', title: 'De zeespiegel stijgt', items: [] },
            { id: 'k3-h6-p3', code: '§6.3', title: 'Mensen in het kustgebied', items: [] },
            { id: 'k3-h6-p4', code: '§6.4', title: 'Mensen in het zand- en lösslandschap', items: [] }
          ]
        },
        {
          id: 'k3-h7',
          number: 7,
          code: 'H7',
          title: 'Rusland en zijn buren',
          theme: 'Geopolitiek & Natuur',
          summary: 'Natuurlijke omstandigheden, geopolitieke macht, etnische verscheidenheid en milieuproblemen.',
          paragraphs: [
            { id: 'k3-h7-p1', code: '§7.1', title: 'Een weerbarstige natuur', items: [] },
            { id: 'k3-h7-p2', code: '§7.2', title: 'Grootmacht Rusland?', items: [] },
            { id: 'k3-h7-p3', code: '§7.3', title: 'Een etnische lappendeken', items: [] },
            { id: 'k3-h7-p4', code: '§7.4', title: 'Milieuproblemen', items: [] }
          ]
        },
        {
          id: 'k3-h8',
          number: 8,
          code: 'H8',
          title: 'Een kwetsbare planeet',
          theme: 'Duurzaamheid & Bevolking',
          summary: 'Mondiale duurzaamheid, groei en opbouw van de wereldbevolking, voedselvoorziening en zoet water.',
          paragraphs: [
            { id: 'k3-h8-p1', code: '§8.1', title: 'Duurzaam leven op aarde', items: [] },
            {
              id: 'k3-h8-p2',
              code: '§8.2',
              title: 'Bevolking op aarde',
              items: [{ type: 'page', id: 'bevolkingsdata' }]
            },
            { id: 'k3-h8-p3', code: '§8.3', title: 'Voedsel op aarde', items: [] },
            { id: 'k3-h8-p4', code: '§8.4', title: 'Bronnen: Water op aarde', items: [] }
          ]
        }
      ]
    }
  ];

  // Snelle opzoekindex: modelId / resourceId -> { grade, chapter, paragraph }
  const itemIndex = {};
  const chapterIndex = {};
  const paragraphIndex = {};

  GRADES.forEach((grade) => {
    grade.chapters.forEach((chapter) => {
      chapterIndex[chapter.id] = { grade, chapter };
      chapter.paragraphs.forEach((paragraph) => {
        paragraphIndex[paragraph.id] = { grade, chapter, paragraph };
        (paragraph.items || []).forEach((ref) => {
          itemIndex[ref.id] = { grade, chapter, paragraph, ref };
        });
      });
    });
  });

  function countChapterItems(chapter) {
    return chapter.paragraphs.reduce((acc, p) => acc + (p.items ? p.items.length : 0), 0);
  }

  function countGradeItems(grade) {
    return grade.chapters.reduce((acc, ch) => acc + countChapterItems(ch), 0);
  }

  function getCurriculumTag(itemId) {
    const hit = itemIndex[itemId];
    if (!hit) return '';
    return `${hit.grade.shortLabel} · ${hit.chapter.code} ${hit.paragraph.code}`;
  }

  function getCurriculumLocation(itemId) {
    return itemIndex[itemId] || null;
  }

  function findChapter(chapterId) {
    return chapterIndex[chapterId] || null;
  }

  function findParagraph(paragraphId) {
    return paragraphIndex[paragraphId] || null;
  }

  return {
    methodName: 'De Geo',
    edition: 'LRN-line · havo/vwo',
    grades: GRADES,
    resources: RESOURCES,
    countChapterItems,
    countGradeItems,
    getCurriculumTag,
    getCurriculumLocation,
    findChapter,
    findParagraph
  };
})();
