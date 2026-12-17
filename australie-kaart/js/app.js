/**
 * ============================================================================
 * INTERACTIEVE THEMATISCHE KAART VAN AUSTRALIË — GIS / SVG ENGINE
 * 1 havo/vwo · Methode De Geo · Hoofdstuk 1: Australië
 * ============================================================================
 */
(function () {
  'use strict';

  const DATA = window.AUS_THEMATIC_DATA;
  if (!DATA) return;

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const B = DATA.MAP_BOUNDS;

  // 1 SVG-eenheid in kilometers op de referentiebreedte 27° ZB (isotroop X & Y)
  const KM_PER_DEG_LAT = 111.132;
  const KM_PER_DEG_LON_EQ = 111.320;
  const DEG_SPAN_LAT = B.latMax - B.latMin; // 36.2°
  const DEG_SPAN_LON = B.lonMax - B.lonMin; // 47.5°
  const KM_PER_SVG_UNIT = (DEG_SPAN_LAT * KM_PER_DEG_LAT) / B.svgHeight; // ≈ 4.700 km / SVG-unit

  // --------------------------------------------------------------------------
  // Applicatiestatus
  // --------------------------------------------------------------------------
  const state = {
    layers: {
      landscape: true,
      vegetation: false,
      rainfall: false,
      population: false,
      aboriginal: false,
      grid: true
    },
    opacities: {
      landscape: 0.92,
      vegetation: 0.92,
      rainfall: 0.88,
      population: 0.85,
      aboriginal: 0.90,
      grid: 0.85
    },
    showMarkers: true,
    showWaterways: true,
    showStates: true,
    compareMode: 'none', // 'none' | 'nl' | 'eu'
    comparePos: {
      nl: { x: lonToX(134.5), y: latToY(-25.2) },
      eu: { x: lonToX(134.8), y: latToY(-26.8) }
    },
    selectedMarkerId: null,
    activePresetId: 'landschap',

    // Zoom & pan
    zoom: 1,
    panX: 0,
    panY: 0,

    // Afstand meten
    measureMode: false,
    measurePoints: [], // [{ lon, lat, x, y }]

    // Ontdek de kaart (3 vragen)
    activeQuestionIdx: 0,
    questionState: DATA.DISCOVERY_QUESTIONS.map(() => ({
      solved: false,
      selectedIdx: null,
      showHint: false
    }))
  };

  // DOM-referenties
  const els = {
    svg: document.getElementById('australiaSvg'),
    viewport: document.getElementById('mapViewport'),
    panZoom: document.getElementById('mapPanZoom'),
    landClip: document.getElementById('ausLandClip'),
    layerNeighbors: document.getElementById('layerNeighbors'),
    layerOceanLabels: document.getElementById('layerOceanLabels'),
    layerBaseLand: document.getElementById('layerBaseLand'),
    layerRainfall: document.getElementById('layerRainfall'),
    layerVegetation: document.getElementById('layerVegetation'),
    layerVegetationLand: document.getElementById('layerVegetationLand'),
    layerVegetationLabels: document.getElementById('layerVegetationLabels'),
    layerLandscape: document.getElementById('layerLandscape'),
    layerLandscapeLand: document.getElementById('layerLandscapeLand'),
    layerLandscapeOffshore: document.getElementById('layerLandscapeOffshore'),
    layerLandscapeLabels: document.getElementById('layerLandscapeLabels'),
    layerPopulation: document.getElementById('layerPopulation'),
    layerPopulationZones: document.getElementById('layerPopulationZones'),
    layerPopulationCities: document.getElementById('layerPopulationCities'),
    layerAboriginal: document.getElementById('layerAboriginal'),
    layerAboriginalZones: document.getElementById('layerAboriginalZones'),
    layerAboriginalLabels: document.getElementById('layerAboriginalLabels'),
    layerWaterways: document.getElementById('layerWaterways'),
    layerWaterwayLabels: document.getElementById('layerWaterwayLabels'),
    layerCoastAndBorders: document.getElementById('layerCoastAndBorders'),
    layerGrid: document.getElementById('layerGrid'),
    layerCompare: document.getElementById('layerCompare'),
    layerMeasure: document.getElementById('layerMeasure'),
    layerCrosshair: document.getElementById('layerCrosshair'),
    crosshairH: document.getElementById('crosshairH'),
    crosshairV: document.getElementById('crosshairV'),
    crosshairDot: document.getElementById('crosshairDot'),
    layerMarkers: document.getElementById('layerMarkers'),

    // Toolbar & HUD
    presetPills: document.getElementById('presetPills'),
    compareBtns: document.querySelectorAll('[data-compare]'),
    compareBanner: document.getElementById('compareBanner'),
    compareBannerTitle: document.getElementById('compareBannerTitle'),
    compareBannerText: document.getElementById('compareBannerText'),
    compareResetPosBtn: document.getElementById('compareResetPosBtn'),
    compareCloseBtn: document.getElementById('compareCloseBtn'),

    measureBtn: document.getElementById('measureBtn'),
    measureBanner: document.getElementById('measureBanner'),
    measureBannerTitle: document.getElementById('measureBannerTitle'),
    measureBannerText: document.getElementById('measureBannerText'),
    measureClearBtn: document.getElementById('measureClearBtn'),
    measureCloseBtn: document.getElementById('measureCloseBtn'),

    scaleBarWidget: document.getElementById('scaleBarWidget'),
    scaleRatioText: document.getElementById('scaleRatioText'),
    scaleCtaText: document.getElementById('scaleCtaText'),
    scaleSegments: document.getElementById('scaleSegments'),
    scaleTicks: document.getElementById('scaleTicks'),

    zoomInBtn: document.getElementById('zoomInBtn'),
    zoomOutBtn: document.getElementById('zoomOutBtn'),
    zoomResetBtn: document.getElementById('zoomResetBtn'),
    digibordBtn: document.getElementById('digibordBtn'),

    // Statusbar
    coordValue: document.getElementById('coordValue'),
    coordContext: document.getElementById('coordContext'),
    quickPlaces: document.getElementById('quickPlaces'),

    // Popup
    markerPopup: document.getElementById('markerPopup'),
    popupBadge: document.getElementById('popupBadge'),
    popupTitle: document.getElementById('popupTitle'),
    popupSubtitle: document.getElementById('popupSubtitle'),
    popupPhotoBtn: document.getElementById('popupPhotoBtn'),
    popupPhotoImg: document.getElementById('popupPhotoImg'),
    popupPhotoCaption: document.getElementById('popupPhotoCaption'),
    popupCoords: document.getElementById('popupCoords'),
    popupTropic: document.getElementById('popupTropic'),
    popupPop: document.getElementById('popupPop'),
    popupDensity: document.getElementById('popupDensity'),
    popupLandscapeBox: document.getElementById('popupLandscapeBox'),
    popupLandscapePill: document.getElementById('popupLandscapePill'),
    popupLandscapeExplain: document.getElementById('popupLandscapeExplain'),
    popupRainfall: document.getElementById('popupRainfall'),
    popupFact: document.getElementById('popupFact'),
    popupCloseBtn: document.getElementById('popupCloseBtn'),
    popupPrevBtn: document.getElementById('popupPrevBtn'),
    popupNextBtn: document.getElementById('popupNextBtn'),
    popupCounter: document.getElementById('popupCounter'),

    // Foto Lightbox
    photoLightbox: document.getElementById('photoLightbox'),
    lightboxBadge: document.getElementById('lightboxBadge'),
    lightboxTitle: document.getElementById('lightboxTitle'),
    lightboxMeta: document.getElementById('lightboxMeta'),
    lightboxImg: document.getElementById('lightboxImg'),
    lightboxCaption: document.getElementById('lightboxCaption'),
    lightboxCloseBtn: document.getElementById('lightboxCloseBtn'),

    // Zijpaneel lagen & legenda
    chkLandscape: document.getElementById('chkLandscape'),
    chkVegetation: document.getElementById('chkVegetation'),
    chkRainfall: document.getElementById('chkRainfall'),
    chkPopulation: document.getElementById('chkPopulation'),
    chkAboriginal: document.getElementById('chkAboriginal'),
    chkGrid: document.getElementById('chkGrid'),
    chkMarkers: document.getElementById('chkMarkers'),
    chkWaterways: document.getElementById('chkWaterways'),
    chkStates: document.getElementById('chkStates'),
    opLandscape: document.getElementById('opLandscape'),
    opVegetation: document.getElementById('opVegetation'),
    opRainfall: document.getElementById('opRainfall'),
    opPopulation: document.getElementById('opPopulation'),
    opAboriginal: document.getElementById('opAboriginal'),
    opGrid: document.getElementById('opGrid'),
    opValLandscape: document.getElementById('opValLandscape'),
    opValVegetation: document.getElementById('opValVegetation'),
    opValRainfall: document.getElementById('opValRainfall'),
    opValPopulation: document.getElementById('opValPopulation'),
    opValAboriginal: document.getElementById('opValAboriginal'),
    opValGrid: document.getElementById('opValGrid'),
    dynamicLegend: document.getElementById('dynamicLegend'),

    // Ontdek de kaart
    discoverProgress: document.getElementById('discoverProgress'),
    questionTabs: document.getElementById('questionTabs'),
    questionStage: document.getElementById('questionStage')
  };

  // --------------------------------------------------------------------------
  // 1. PROJECTIE- & REKENHULPFUNCTIES
  // --------------------------------------------------------------------------
  function lonToX(lon) {
    return ((lon - B.lonMin) / DEG_SPAN_LON) * B.svgWidth;
  }

  function latToY(lat) {
    return ((B.latMax - lat) / DEG_SPAN_LAT) * B.svgHeight;
  }

  function xToLon(x) {
    return B.lonMin + (x / B.svgWidth) * DEG_SPAN_LON;
  }

  function yToLat(y) {
    return B.latMax - (y / B.svgHeight) * DEG_SPAN_LAT;
  }

  function ringToPath(ring) {
    if (!ring || !ring.length) return '';
    let d = `M ${lonToX(ring[0][0]).toFixed(1)} ${latToY(ring[0][1]).toFixed(1)}`;
    for (let i = 1; i < ring.length; i++) {
      d += ` L ${lonToX(ring[i][0]).toFixed(1)} ${latToY(ring[i][1]).toFixed(1)}`;
    }
    return d + ' Z';
  }

  function lineToPath(pts) {
    if (!pts || !pts.length) return '';
    let d = `M ${lonToX(pts[0][0]).toFixed(1)} ${latToY(pts[0][1]).toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      d += ` L ${lonToX(pts[i][0]).toFixed(1)} ${latToY(pts[i][1]).toFixed(1)}`;
    }
    return d;
  }

  // Oppervlaktegetrouwe lokale km-projectie voor Nederland / West-Europa
  function equalAreaRingToLocalPath(ring, refLon, refLat) {
    if (!ring || !ring.length) return '';
    let d = '';
    for (let i = 0; i < ring.length; i++) {
      const lon = ring[i][0];
      const lat = ring[i][1];
      const dxKm = (lon - refLon) * KM_PER_DEG_LON_EQ * Math.cos((lat * Math.PI) / 180);
      const dyKm = (refLat - lat) * KM_PER_DEG_LAT;
      const sx = dxKm / KM_PER_SVG_UNIT;
      const sy = dyKm / KM_PER_SVG_UNIT;
      d += (i === 0 ? 'M ' : ' L ') + `${sx.toFixed(1)} ${sy.toFixed(1)}`;
    }
    return d + ' Z';
  }

  function equalAreaPointToLocal(lon, lat, refLon, refLat) {
    const dxKm = (lon - refLon) * KM_PER_DEG_LON_EQ * Math.cos((lat * Math.PI) / 180);
    const dyKm = (refLat - lat) * KM_PER_DEG_LAT;
    return { x: dxKm / KM_PER_SVG_UNIT, y: dyKm / KM_PER_SVG_UNIT };
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function formatDutchInt(n) {
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function formatCoordDutch(lat, lon) {
    const latAbs = Math.abs(lat).toFixed(1).replace('.', ',');
    const lonAbs = Math.abs(lon).toFixed(1).replace('.', ',');
    const latHem = lat <= 0 ? 'ZB' : 'NB';
    const lonHem = lon >= 0 ? 'OL' : 'WL';
    return `${latAbs}° ${latHem} · ${lonAbs}° ${lonHem}`;
  }

  function svgEl(tag, attrs, textContent) {
    const el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k]));
    }
    if (textContent !== undefined) {
      el.textContent = textContent;
    }
    return el;
  }

  function clientToMapCoords(clientX, clientY) {
    const pt = els.svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = els.panZoom.getScreenCTM();
    if (!ctm) return null;
    const local = pt.matrixTransform(ctm.inverse());
    return {
      x: local.x,
      y: local.y,
      lon: xToLon(local.x),
      lat: yToLat(local.y)
    };
  }

  // --------------------------------------------------------------------------
  // 2. OPBOUWEN VAN DE SVG-KAARTLAGEN UIT GEOJSON
  // --------------------------------------------------------------------------
  function buildMapLayers() {
    // 2A. Uitknipmasker & basislandmassa Australië
    DATA.AUS_COASTLINE.features.forEach((feat) => {
      const d = ringToPath(feat.geometry.coordinates[0]);
      els.landClip.appendChild(svgEl('path', { d }));
      els.layerBaseLand.appendChild(
        svgEl('path', {
          d,
          fill: '#F5F4EE',
          stroke: 'none'
        })
      );
      els.layerCoastAndBorders.appendChild(
        svgEl('path', {
          d,
          fill: 'none',
          stroke: '#3A534E',
          'stroke-width': '1.35',
          'stroke-linejoin': 'round',
          'vector-effect': 'non-scaling-stroke'
        })
      );
    });

    // 2B. Buureilanden (Indonesië / Papoea-Nieuw-Guinea) als subtiele context
    DATA.AUS_NEIGHBORS.features.forEach((feat) => {
      els.layerNeighbors.appendChild(
        svgEl('path', {
          d: ringToPath(feat.geometry.coordinates[0]),
          fill: '#E5EAE6',
          stroke: '#B4C4BC',
          'stroke-width': '0.9'
        })
      );
    });

    // 2C. Oceaannamen & zeeën (zoals op de Bosatlas-kaart)
    const oceans = [
      { text: 'INDISCHE',  lon: 114.2, lat: -16.8 },
      { text: 'OCEAAN',    lon: 114.2, lat: -18.1 },
      { text: 'TIMORZEE',  lon: 125.0, lat: -11.5 },
      { text: 'ARAFURAZEE', lon: 135.4, lat: -10.7 },
      { text: 'GOLF VAN',  lon: 139.2, lat: -13.3 },
      { text: 'CARPENTARIA', lon: 139.2, lat: -14.4 },
      { text: 'KORAALZEE', lon: 152.2, lat: -15.3 },
      { text: 'GROTE',     lon: 155.1, lat: -24.5 },
      { text: 'OCEAAN',    lon: 155.1, lat: -25.8 },
      { text: 'TASMANZEE', lon: 153.2, lat: -38.8 },
      { text: 'STRAAT BASS', lon: 146.5, lat: -39.7 },
      { text: 'GROTE AUSTRALISCHE GOLF', lon: 129.6, lat: -35.8 }
    ];
    oceans.forEach((o) => {
      els.layerOceanLabels.appendChild(
        svgEl('text', {
          x: lonToX(o.lon).toFixed(1),
          y: latToY(o.lat).toFixed(1),
          'text-anchor': 'middle',
          class: 'svg-label-ocean'
        }, o.text)
      );
    });

    // 2D. Deelstaatgrenzen & afkortingen (WA, NT, SA, QLD, NSW, VIC, TAS)
    const bordersGroup = svgEl('g', { id: 'stateBordersGroup' });
    DATA.AUS_STATE_BORDERS.forEach((line) => {
      bordersGroup.appendChild(
        svgEl('path', {
          d: lineToPath(line),
          fill: 'none',
          stroke: '#48605B',
          'stroke-width': '1',
          'stroke-dasharray': '5 4',
          opacity: '0.58',
          'clip-path': 'url(#ausLandClip)',
          'vector-effect': 'non-scaling-stroke'
        })
      );
    });
    DATA.AUS_STATE_LABELS.forEach((st) => {
      bordersGroup.appendChild(
        svgEl('text', {
          x: lonToX(st.lon).toFixed(1),
          y: latToY(st.lat).toFixed(1),
          'text-anchor': 'middle',
          class: 'svg-label-state'
        }, st.abbr)
      );
    });
    els.layerCoastAndBorders.appendChild(bordersGroup);

    buildRainfallLayer();
    buildVegetationLayer();
    buildLandscapeLayer();
    buildPopulationLayer();
    buildAboriginalLayer();
    buildWaterwaysLayer();
    buildGridLayer();
    buildMarkersLayer();
  }

  // --------------------------------------------------------------------------
  // LAAG: NEERSLAG (exacte De Geo klassen: <250 mm kern in geel -> 3 blauwtinten)
  // --------------------------------------------------------------------------
  function buildRainfallLayer() {
    // Basislaag: 250 – 500 mm (roomgeel, zoals op de De Geo-neerslagkaart)
    els.layerRainfall.appendChild(
      svgEl('rect', {
        x: '0',
        y: '0',
        width: String(B.svgWidth),
        height: String(B.svgHeight),
        fill: DATA.RAINFALL_CLASSES[1].color
      })
    );

    // Zacht geblurde neerslaggordels voor vloeiend atlasverloop
    const smoothGroup = svgEl('g', { filter: 'url(#rainSmooth)' });
    DATA.RAINFALL_POLYGONS.forEach((band) => {
      band.polygons.forEach((ring) => {
        smoothGroup.appendChild(
          svgEl('path', {
            d: ringToPath(ring),
            fill: band.color,
            stroke: 'none'
          })
        );
      });
    });
    els.layerRainfall.appendChild(smoothGroup);

    // Subtiele isohyeten (grenzen tussen klassen) voor scherp kaartlezen
    const isoGroup = svgEl('g', { opacity: '0.32' });
    DATA.RAINFALL_POLYGONS.forEach((band) => {
      band.polygons.forEach((ring) => {
        isoGroup.appendChild(
          svgEl('path', {
            d: ringToPath(ring),
            fill: 'none',
            stroke: '#1B5E86',
            'stroke-width': '0.9',
            'stroke-dasharray': '3 3'
          })
        );
      });
    });
    els.layerRainfall.appendChild(isoGroup);
  }

  // --------------------------------------------------------------------------
  // LAAG (NIEUW): VEGETATIE & NATUURZONES (geïnspireerd op De Bosatlas)
  // --------------------------------------------------------------------------
  function buildVegetationLayer() {
    // Basis = (Half)woestijn (#FDF5D9)
    els.layerVegetationLand.appendChild(
      svgEl('rect', {
        x: '0',
        y: '0',
        width: String(B.svgWidth),
        height: String(B.svgHeight),
        fill: '#FDF5D9'
      })
    );

    DATA.VEGETATION_ZONES.forEach((zone) => {
      zone.polygons.forEach((ring) => {
        const d = ringToPath(ring);
        els.layerVegetationLand.appendChild(
          svgEl('path', {
            d,
            fill: zone.fill,
            stroke: 'rgba(60, 50, 35, 0.16)',
            'stroke-width': '0.8'
          })
        );
        if (zone.pattern) {
          els.layerVegetationLand.appendChild(
            svgEl('path', {
              d,
              fill: zone.pattern,
              stroke: 'none'
            })
          );
        }
      });
    });

    // Bosatlas-namen voor woestijnen & regio's
    DATA.VEGETATION_LABELS.forEach((lbl) => {
      els.layerVegetationLabels.appendChild(
        svgEl('text', {
          x: lonToX(lbl.lon).toFixed(1),
          y: latToY(lbl.lat).toFixed(1),
          'text-anchor': 'middle',
          class: 'svg-label svg-label-veg'
        }, lbl.text)
      );
    });
  }

  // --------------------------------------------------------------------------
  // LAAG (NIEUW): OORSPRONKELIJKE BEVOLKING (BESCHERMDE GEBIEDEN — DE GEO)
  // --------------------------------------------------------------------------
  function buildAboriginalLayer() {
    DATA.ABORIGINAL_LANDS.forEach((area) => {
      const d = ringToPath(area.coords);
      els.layerAboriginalZones.appendChild(
        svgEl('path', {
          d,
          fill: 'url(#aboriginalPattern)',
          stroke: '#3A312A',
          'stroke-width': '1.3',
          'stroke-dasharray': '4 2.5',
          'stroke-linejoin': 'round'
        })
      );
      if (area.labelPos) {
        els.layerAboriginalLabels.appendChild(
          svgEl('text', {
            x: lonToX(area.labelPos[0]).toFixed(1),
            y: latToY(area.labelPos[1]).toFixed(1),
            'text-anchor': 'middle',
            class: 'svg-label-aboriginal'
          }, area.name)
        );
      }
    });
  }

  // --------------------------------------------------------------------------
  // RIVIEREN (MURRAY, DARLING, FITZROY) & ZOUTMEREN (EYREMEER)
  // --------------------------------------------------------------------------
  function buildWaterwaysLayer() {
    DATA.AUS_WATERWAYS.lakes.forEach((lake) => {
      els.layerWaterways.appendChild(
        svgEl('path', {
          d: ringToPath(lake.coords),
          fill: '#C4E4F7',
          'fill-opacity': '0.88',
          stroke: '#2A82B5',
          'stroke-width': '1.1',
          'stroke-dasharray': '3 2'
        })
      );
      if (lake.shortLabel && lake.labelPos) {
        els.layerWaterwayLabels.appendChild(
          svgEl('text', {
            x: lonToX(lake.labelPos[0]).toFixed(1),
            y: latToY(lake.labelPos[1]).toFixed(1),
            'text-anchor': 'middle',
            class: 'svg-label-water'
          }, lake.shortLabel)
        );
      }
    });

    DATA.AUS_WATERWAYS.rivers.forEach((riv) => {
      els.layerWaterways.appendChild(
        svgEl('path', {
          d: lineToPath(riv.coords),
          fill: 'none',
          stroke: '#1F7DB4',
          'stroke-width': '1.6',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          opacity: '0.82',
          'vector-effect': 'non-scaling-stroke'
        })
      );
      if (riv.name && riv.labelPos) {
        els.layerWaterwayLabels.appendChild(
          svgEl('text', {
            x: lonToX(riv.labelPos[0]).toFixed(1),
            y: latToY(riv.labelPos[1]).toFixed(1),
            'text-anchor': 'middle',
            class: 'svg-label-water'
          }, riv.name)
        );
      }
    });
  }

  // --------------------------------------------------------------------------
  // LAAG: LANDSCHAP & RELIËF
  // --------------------------------------------------------------------------
  function buildLandscapeLayer() {
    const LZ = DATA.LANDSCAPE_ZONES;

    // 1. Basis natuurlandschap (gematigd groen-beige voor kusten & Tasmanië)
    els.layerLandscapeLand.appendChild(
      svgEl('rect', {
        x: '0',
        y: '0',
        width: String(B.svgWidth),
        height: String(B.svgHeight),
        fill: '#D8E3BF'
      })
    );

    // 2. Tropische savanne (noorden)
    els.layerLandscapeLand.appendChild(
      svgEl('path', {
        d: ringToPath(LZ.savanne.coordinates[0]),
        fill: '#C2D8A3'
      })
    );

    // 3. De Outback (woestijn & steppe) + subtiele zandstippen
    const outbackD = ringToPath(LZ.outback.coordinates[0]);
    els.layerLandscapeLand.appendChild(svgEl('path', { d: outbackD, fill: '#EDD6A6' }));
    els.layerLandscapeLand.appendChild(svgEl('path', { d: outbackD, fill: 'url(#outbackPattern)' }));

    // 4. Tropisch regenwoud (Daintree / NO-kust)
    els.layerLandscapeLand.appendChild(
      svgEl('path', {
        d: ringToPath(LZ.regenwoud.coordinates[0]),
        fill: '#5D9E6C',
        opacity: '0.88'
      })
    );

    // 5. Ingericht landschap (duidelijke diagonale arcering: akkers, steden & mijnbouw)
    LZ.ingerichtPolygons.forEach((zone) => {
      const d = ringToPath(zone.coords);
      els.layerLandscapeLand.appendChild(
        svgEl('path', {
          d,
          fill: 'url(#hatchIngericht)',
          stroke: '#1B5A7A',
          'stroke-width': '1.2',
          'stroke-dasharray': '5 3',
          opacity: '0.95'
        })
      );
    });

    // 6. Groot Australisch Scheidingsgebergte (reliëfrug + bergtoppen ▲)
    els.layerLandscapeLand.appendChild(
      svgEl('path', {
        d: ringToPath(LZ.dividingRangePolygon),
        fill: '#A85532',
        opacity: '0.46',
        stroke: '#7E3418',
        'stroke-width': '1.1'
      })
    );

    LZ.dividingRangePeaks.forEach((pt, idx) => {
      const cx = lonToX(pt[0]);
      const cy = latToY(pt[1]);
      const isKosciuszko = idx === 8;
      const sz = isKosciuszko ? 6.5 : 4.6;
      els.layerLandscapeLand.appendChild(
        svgEl('polygon', {
          points: `${cx.toFixed(1)},${(cy - sz).toFixed(1)} ${(cx - sz).toFixed(1)},${(cy + sz * 0.72).toFixed(1)} ${(cx + sz).toFixed(1)},${(cy + sz * 0.72).toFixed(1)}`,
          fill: isKosciuszko ? '#6B240C' : '#8A381B',
          stroke: '#FFFFFF',
          'stroke-width': '0.9'
        })
      );
    });

    // Uluru rots-icoontje in Centraal-Australië
    const ux = lonToX(131.04);
    const uy = latToY(-25.34);
    els.layerLandscapeLand.appendChild(
      svgEl('path', {
        d: `M ${(ux - 6).toFixed(1)} ${(uy + 3).toFixed(1)} Q ${ux.toFixed(1)} ${(uy - 5).toFixed(1)} ${(ux + 6).toFixed(1)} ${(uy + 3).toFixed(1)} Z`,
        fill: '#B64622',
        stroke: '#FFFFFF',
        'stroke-width': '1'
      })
    );

    // 7. Great Barrier Reef (buitengaats in de Koraalzee)
    const reefD = ringToPath(LZ.greatBarrierReef.outerBand);
    els.layerLandscapeOffshore.appendChild(
      svgEl('path', {
        d: reefD,
        fill: '#7DE2EA',
        'fill-opacity': '0.68',
        stroke: '#007E8E',
        'stroke-width': '1.4',
        'stroke-dasharray': '4 2.5'
      })
    );
    els.layerLandscapeOffshore.appendChild(
      svgEl('path', { d: reefD, fill: 'url(#reefPattern)', stroke: 'none' })
    );
    LZ.greatBarrierReef.reefClusters.forEach((pt) => {
      els.layerLandscapeOffshore.appendChild(
        svgEl('ellipse', {
          cx: lonToX(pt[0]).toFixed(1),
          cy: latToY(pt[1]).toFixed(1),
          rx: '4.2',
          ry: '2.1',
          transform: `rotate(38 ${lonToX(pt[0]).toFixed(1)} ${latToY(pt[1]).toFixed(1)})`,
          fill: '#008B9B',
          opacity: '0.68'
        })
      );
    });

    // 8. Heldere Nederlandse kaartlabels voor Landschap & Reliëf
    const labels = [
      { text: 'DE OUTBACK', lon: 125.8, lat: -26.2, cls: 'svg-label svg-label-feature' },
      { text: '(woestijn & steppe · natuur)', lon: 125.8, lat: -27.5, cls: 'svg-label svg-label-subfeature' },
      { text: 'Uluru', lon: 131.0, lat: -26.6, cls: 'svg-label svg-label-mountain' },
      { text: 'Pilbara (mijnbouw)', lon: 118.2, lat: -21.4, cls: 'svg-label svg-label-subfeature' },
      { text: 'Tropische savanne', lon: 132.8, lat: -15.0, cls: 'svg-label svg-label-subfeature' },
      { text: 'Great Barrier Reef', lon: 151.9, lat: -20.2, cls: 'svg-label svg-label-reef', hideWithMarkers: true },
      { text: '(koraalrif · ca. 2.300 km)', lon: 152.2, lat: -21.3, cls: 'svg-label svg-label-reef' },
      { text: 'Groot Australisch', lon: 146.9, lat: -27.0, cls: 'svg-label svg-label-mountain' },
      { text: 'Scheidingsgebergte', lon: 146.9, lat: -28.2, cls: 'svg-label svg-label-mountain' },
      { text: 'Mt. Kosciuszko (2.228 m)', lon: 144.4, lat: -35.6, cls: 'svg-label svg-label-mountain' },
      { text: 'Wheatbelt', lon: 117.8, lat: -32.7, cls: 'svg-label svg-label-subfeature' },
      { text: '(akkerbouw)', lon: 117.8, lat: -33.7, cls: 'svg-label svg-label-subfeature' }
    ];
    labels.forEach((lbl) => {
      const attrs = {
        x: lonToX(lbl.lon).toFixed(1),
        y: latToY(lbl.lat).toFixed(1),
        'text-anchor': 'middle',
        class: lbl.cls
      };
      if (lbl.hideWithMarkers) attrs['data-hide-with-markers'] = 'true';
      els.layerLandscapeLabels.appendChild(svgEl('text', attrs, lbl.text));
    });
  }

  // --------------------------------------------------------------------------
  // LAAG: BEVOLKINGSDICHTHEID & STEDEN
  // --------------------------------------------------------------------------
  function buildPopulationLayer() {
    // Basisvlak < 0,1 inw./km² (wordt automatisch transparant als Neerslag of Landschap eronder aan staat!)
    els.layerPopulationZones.appendChild(
      svgEl('rect', {
        id: 'popBaseFill',
        x: '0',
        y: '0',
        width: String(B.svgWidth),
        height: String(B.svgHeight),
        fill: DATA.POPULATION_CLASSES[0].color
      })
    );

    // Dichtheidszones (paars-magenta, hoog contrast op Geel-Blauw neerslag)
    DATA.POPULATION_POLYGONS.forEach((band) => {
      band.polygons.forEach((ring) => {
        els.layerPopulationZones.appendChild(
          svgEl('path', {
            d: ringToPath(ring),
            fill: band.color,
            'fill-opacity': band.level === 'p4' ? '0.92' : '0.82',
            stroke: '#FFFFFF',
            'stroke-width': '0.8',
            'stroke-opacity': '0.45'
          })
        );
      });
    });

    // Proportionele stadscirkels + labels (ALLEMAAL klikbaar voor pop-up & landschapsfoto!)
    DATA.CITIES.forEach((city) => {
      const cx = lonToX(city.lon);
      const cy = latToY(city.lat);
      const g = svgEl('g', {
        class: 'pop-city pop-city-clickable',
        'data-city-id': city.id,
        tabindex: '0',
        role: 'button',
        'aria-label': `Bekijk landschapsfoto en gegevens van ${city.name}`
      });

      // Zachte halo
      g.appendChild(
        svgEl('circle', {
          cx: cx.toFixed(1),
          cy: cy.toFixed(1),
          r: (city.r + 2.5).toFixed(1),
          fill: '#FFFFFF',
          opacity: '0.82'
        })
      );

      // Proportionele cirkel
      g.appendChild(
        svgEl('circle', {
          cx: cx.toFixed(1),
          cy: cy.toFixed(1),
          r: city.r.toFixed(1),
          fill: city.capital ? '#B45309' : '#6E144D',
          stroke: '#FFFFFF',
          'stroke-width': '1.6',
          class: 'pop-city-dot'
        })
      );

      if (city.capital) {
        g.appendChild(
          svgEl('text', {
            x: cx.toFixed(1),
            y: (cy + 3.4).toFixed(1),
            'text-anchor': 'middle',
            fill: '#FFFFFF',
            'font-size': '9px',
            'font-weight': '700',
            'pointer-events': 'none'
          }, '★')
        );
      }

      const anchor = city.anchor || 'start';
      const lx = cx + city.dx;
      const ly = cy + city.dy;
      g.appendChild(
        svgEl('text', {
          x: lx.toFixed(1),
          y: ly.toFixed(1),
          'text-anchor': anchor,
          class: 'svg-label svg-label-city'
        }, city.name)
      );
      g.appendChild(
        svgEl('text', {
          x: lx.toFixed(1),
          y: (ly + 11.5).toFixed(1),
          'text-anchor': anchor,
          class: 'svg-label svg-label-city-pop'
        }, city.popText)
      );

      g.addEventListener('click', (ev) => {
        if (state.measureMode) return;
        ev.stopPropagation();
        openMarkerPopup(city.id);
      });
      g.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          openMarkerPopup(city.id);
        }
      });

      els.layerPopulationCities.appendChild(g);
    });
  }

  // --------------------------------------------------------------------------
  // LAAG: COÖRDINATENRASTER (breedtecirkels, 23,5° ZB Steenbokskeerkring & 115°-155° OL)
  // --------------------------------------------------------------------------
  function buildGridLayer() {
    // Breedtecirkels (parallellen): 10° ZB t/m 45° ZB
    const lats = [-10, -15, -20, -25, -30, -35, -40, -45];
    lats.forEach((lat) => {
      const y = latToY(lat);
      if (y < 4 || y > B.svgHeight - 4) return;
      els.layerGrid.appendChild(
        svgEl('line', {
          x1: '0',
          y1: y.toFixed(1),
          x2: String(B.svgWidth),
          y2: y.toFixed(1),
          stroke: '#3D6478',
          'stroke-width': '0.9',
          'stroke-dasharray': '3 4',
          opacity: '0.52',
          'vector-effect': 'non-scaling-stroke'
        })
      );
      const label = `${Math.abs(lat)}° ZB`;
      els.layerGrid.appendChild(
        svgEl('text', {
          x: '8',
          y: (y - 4).toFixed(1),
          class: 'svg-grid-label'
        }, label)
      );
      els.layerGrid.appendChild(
        svgEl('text', {
          x: String(B.svgWidth - 8),
          y: (y - 4).toFixed(1),
          'text-anchor': 'end',
          class: 'svg-grid-label'
        }, label)
      );
    });

    // Lengtecirkels (meridianen): 115° OL t/m 155° OL
    const lons = [115, 120, 125, 130, 135, 140, 145, 150, 155];
    lons.forEach((lon) => {
      const x = lonToX(lon);
      els.layerGrid.appendChild(
        svgEl('line', {
          x1: x.toFixed(1),
          y1: '0',
          x2: x.toFixed(1),
          y2: String(B.svgHeight),
          stroke: '#3D6478',
          'stroke-width': '0.9',
          'stroke-dasharray': '3 4',
          opacity: '0.52',
          'vector-effect': 'non-scaling-stroke'
        })
      );
      const label = `${lon}° OL`;
      els.layerGrid.appendChild(
        svgEl('text', {
          x: x.toFixed(1),
          y: '16',
          'text-anchor': 'middle',
          class: 'svg-grid-label'
        }, label)
      );
      els.layerGrid.appendChild(
        svgEl('text', {
          x: x.toFixed(1),
          y: String(B.svgHeight - 8),
          'text-anchor': 'middle',
          class: 'svg-grid-label'
        }, label)
      );
    });

    // Steenbokskeerkring op 23,5° ZB (duidelijk uitgelicht!)
    const yTropic = latToY(-23.5);
    els.layerGrid.appendChild(
      svgEl('line', {
        x1: '0',
        y1: yTropic.toFixed(1),
        x2: String(B.svgWidth),
        y2: yTropic.toFixed(1),
        stroke: '#B45309',
        'stroke-width': '2',
        'stroke-dasharray': '8 5',
        opacity: '0.92',
        'vector-effect': 'non-scaling-stroke'
      })
    );
    els.layerGrid.appendChild(
      svgEl('text', {
        x: lonToX(123.0).toFixed(1),
        y: (yTropic - 5).toFixed(1),
        'text-anchor': 'middle',
        class: 'svg-tropic-label'
      }, 'Steenbokskeerkring (23,5° ZB)')
    );
    els.layerGrid.appendChild(
      svgEl('text', {
        x: '8',
        y: (yTropic - 5).toFixed(1),
        class: 'svg-tropic-label'
      }, '23,5° ZB')
    );
  }

  // --------------------------------------------------------------------------
  // KLIKBARE LOCATIEMARKERS (6 hoofdplekken als pin + 4 extra steden als stip)
  // --------------------------------------------------------------------------
  function buildMarkersLayer() {
    els.layerMarkers.innerHTML = '';

    // Label-offset per marker om overlap te voorkomen
    const labelOffsets = {
      sydney:               { dx: 14,  dy: -6,  anchor: 'start' },
      canberra:             { dx: -14, dy: 4,   anchor: 'end' },
      melbourne:            { dx: -14, dy: 14,  anchor: 'end' },
      perth:                { dx: 14,  dy: 4,   anchor: 'start' },
      'alice-springs':      { dx: 14,  dy: 4,   anchor: 'start' },
      'great-barrier-reef': { dx: 14,  dy: -4,  anchor: 'start' },
      brisbane:             { dx: -10, dy: 18,  anchor: 'end' },
      adelaide:             { dx: -10, dy: 28,  anchor: 'end' },
      cairns:               { dx: -10, dy: 16,  anchor: 'end' },
      darwin:               { dx: -10, dy: 6,   anchor: 'end' },
      hobart:               { dx: 10,  dy: 18,  anchor: 'start' }
    };

    DATA.PLACE_MARKERS.forEach((m) => {
      const cx = lonToX(m.lon);
      const cy = latToY(m.lat);
      const isNature = m.landscapeType === 'natuur';
      const pinColor = isNature ? '#007E8E' : '#0B3D35';
      const off = labelOffsets[m.id] || { dx: 13, dy: 4, anchor: 'start' };

      const g = svgEl('g', {
        class: m.isPrimary ? 'place-marker' : 'place-marker place-marker-minor',
        'data-marker-id': m.id,
        transform: `translate(${cx.toFixed(1)}, ${cy.toFixed(1)})`,
        tabindex: '0',
        role: 'button',
        'aria-label': `Bekijk landschapsfoto en informatie over ${m.name} (${m.coordText})`
      });

      if (m.isPrimary) {
        // Zachte interactieve ring
        g.appendChild(
          svgEl('circle', {
            cx: '0',
            cy: '0',
            r: '15',
            fill: pinColor,
            opacity: '0.14',
            class: 'marker-ring'
          })
        );

        // Pin-vorm (strakke kaartmarker met punt op exacte coördinaat)
        g.appendChild(
          svgEl('path', {
            d: 'M 0 0 C -7 -9 -9 -14 -9 -18.5 A 9 9 0 1 1 9 -18.5 C 9 -14 7 -9 0 0 Z',
            fill: pinColor,
            stroke: '#FFFFFF',
            'stroke-width': '2',
            'stroke-linejoin': 'round'
          })
        );

        // Binnenicoon (ster voor hoofdstad Canberra, witte stip voor overige)
        if (m.id === 'canberra') {
          g.appendChild(
            svgEl('text', {
              x: '0',
              y: '-15',
              'text-anchor': 'middle',
              fill: '#FFFFFF',
              'font-size': '10px',
              'font-weight': '700',
              'pointer-events': 'none'
            }, '★')
          );
        } else {
          g.appendChild(
            svgEl('circle', {
              cx: '0',
              cy: '-18.5',
              r: '3.2',
              fill: '#FFFFFF'
            })
          );
        }
      } else {
        // Subtiele klikbare stadsstip voor Brisbane, Adelaide, Darwin & Hobart
        // (verdwijnt netjes achter de proportionele cirkel als de laag Bevolking aan staat)
        g.setAttribute('data-minor-city-marker', 'true');
        g.appendChild(
          svgEl('circle', {
            cx: '0',
            cy: '0',
            r: '11',
            fill: pinColor,
            opacity: '0.14',
            class: 'marker-ring'
          })
        );
        g.appendChild(
          svgEl('circle', {
            cx: '0',
            cy: '0',
            r: '5.2',
            fill: pinColor,
            stroke: '#FFFFFF',
            'stroke-width': '2'
          })
        );
      }

      // Label naast de marker (wordt verborgen bij steden als Bevolkingslaag ook aan staat om dubbele labels te voorkomen)
      const isCityInPop = DATA.CITIES.some((c) => c.id === m.id);
      const lblAttrs = {
        x: String(off.dx),
        y: String(off.dy - 14),
        'text-anchor': off.anchor,
        class: 'place-marker-label'
      };
      if (isCityInPop) lblAttrs['data-hide-with-pop'] = 'true';
      g.appendChild(svgEl('text', lblAttrs, m.name));

      g.addEventListener('click', (ev) => {
        if (state.measureMode) return; // Laat klikken door voor afstandsmeting
        ev.stopPropagation();
        openMarkerPopup(m.id);
      });

      g.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          openMarkerPopup(m.id);
        }
      });

      els.layerMarkers.appendChild(g);
    });
  }

  // --------------------------------------------------------------------------
  // 3. SLEEPBARE VERGELIJKING: NEDERLAND & WEST-EUROPA OP WARE SCHAAL
  // --------------------------------------------------------------------------
  function renderCompareOverlay() {
    els.layerCompare.innerHTML = '';

    // Knoppen bijwerken
    els.compareBtns.forEach((btn) => {
      const active = btn.dataset.compare === state.compareMode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    if (state.compareMode === 'none') {
      els.compareBanner.hidden = true;
      return;
    }

    const mode = state.compareMode;
    const pos = state.comparePos[mode];
    const wrapper = svgEl('g', {
      id: 'compareShapeGroup',
      transform: `translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`,
      filter: 'url(#overlayShadow)'
    });

    if (mode === 'nl') {
      const nl = DATA.NL_OUTLINE;
      wrapper.appendChild(
        svgEl('path', {
          d: equalAreaRingToLocalPath(nl.polygon, nl.refLon, nl.refLat),
          fill: '#E66100',
          'fill-opacity': '0.52',
          stroke: '#FFFFFF',
          'stroke-width': '2.4',
          class: 'compare-country-path'
        })
      );
      wrapper.appendChild(
        svgEl('path', {
          d: equalAreaRingToLocalPath(nl.polygon, nl.refLon, nl.refLat),
          fill: 'none',
          stroke: '#8F3300',
          'stroke-width': '1.3'
        })
      );
      // IJsselmeer
      wrapper.appendChild(
        svgEl('path', {
          d: equalAreaRingToLocalPath(nl.ijsselmeer, nl.refLon, nl.refLat),
          fill: '#DFF0FA',
          'fill-opacity': '0.75',
          stroke: '#8F3300',
          'stroke-width': '0.6'
        })
      );
      // Grote klik/sleep-hitcirkel rond het kleine Nederland zodat slepen supermakkelijk is!
      wrapper.appendChild(
        svgEl('circle', {
          cx: '0',
          cy: '0',
          r: '46',
          fill: 'transparent',
          stroke: '#D95F02',
          'stroke-width': '1.2',
          'stroke-dasharray': '4 3',
          opacity: '0.75'
        })
      );
      wrapper.appendChild(
        svgEl('text', {
          x: '0',
          y: '-52',
          'text-anchor': 'middle',
          class: 'svg-label',
          fill: '#9A3800',
          'font-size': '12.5px',
          'font-weight': '700',
          'stroke-width': '3.5px'
        }, 'Nederland (ware schaal)')
      );
      wrapper.appendChild(
        svgEl('text', {
          x: '0',
          y: '60',
          'text-anchor': 'middle',
          class: 'svg-label',
          fill: '#7E3100',
          'font-size': '10.5px',
          'font-weight': '600',
          'stroke-width': '3px'
        }, '⇄ Sleep mij over Australië')
      );

      els.compareBannerTitle.textContent = `Nederland (${nl.areaText}) op ware schaal`;
      els.compareBannerText.textContent = `${nl.ratioText} Sleep de oranje omtrek eens naar Tasmanië of Sydney!`;
    } else if (mode === 'eu') {
      const eu = DATA.WEST_EUROPE_OUTLINE;
      eu.countries.forEach((c) => {
        const d = equalAreaRingToLocalPath(c.coords, eu.refLon, eu.refLat);
        wrapper.appendChild(
          svgEl('path', {
            d,
            fill: c.highlight ? '#E66100' : '#D95F02',
            'fill-opacity': c.highlight ? '0.66' : '0.30',
            stroke: c.highlight ? '#FFFFFF' : '#8F3300',
            'stroke-width': c.highlight ? '1.8' : '1.1',
            'stroke-linejoin': 'round',
            class: 'compare-country-path'
          })
        );
      });

      // Landlabels binnen West-Europa
      eu.countries.forEach((c) => {
        if (!c.name || !c.labelPos) return;
        const lp = equalAreaPointToLocal(c.labelPos[0], c.labelPos[1], eu.refLon, eu.refLat);
        wrapper.appendChild(
          svgEl('text', {
            x: lp.x.toFixed(1),
            y: lp.y.toFixed(1),
            'text-anchor': 'middle',
            class: 'svg-label',
            fill: c.highlight ? '#7C2800' : '#5F2500',
            'font-size': c.highlight ? '11.5px' : '10px',
            'font-weight': '700',
            'stroke-width': '2.8px'
          }, c.name)
        );
      });

      wrapper.appendChild(
        svgEl('text', {
          x: '20',
          y: '-218',
          'text-anchor': 'middle',
          class: 'svg-label',
          fill: '#8F3300',
          'font-size': '12px',
          'font-weight': '700',
          'stroke-width': '3.5px'
        }, 'West-Europa (ware schaal · ⇄ sleepbaar)')
      );

      els.compareBannerTitle.textContent = `West-Europa (${eu.areaText}) op ware schaal`;
      els.compareBannerText.textContent = `${eu.ratioText} Sleep West-Europa over Australië om afstanden te vergelijken!`;
    }

    els.layerCompare.appendChild(wrapper);
    els.compareBanner.hidden = false;
  }

  // --------------------------------------------------------------------------
  // 4. INTERACTIEVE AFSTANDSMETER & DYNAMISCHE SCHAALSTOK
  // --------------------------------------------------------------------------
  function updateScaleBar() {
    const rect = els.viewport.getBoundingClientRect();
    if (!rect.width) return;

    // Hoeveel schermpixels is 1 SVG-eenheid?
    const pxPerSvgUnit = (rect.width / B.svgWidth) * state.zoom;
    const kmPerScreenPx = KM_PER_SVG_UNIT / pxPerSvgUnit;

    // Kies een mooi rond totaalgetal in km tussen 120 px en 220 px breed
    const candidates = [50, 100, 200, 400, 500, 800, 1000, 1200, 1600, 2000];
    let chosenKm = 1000;
    let bestScore = Infinity;
    candidates.forEach((km) => {
      const wPx = km / kmPerScreenPx;
      if (wPx >= 115 && wPx <= 225) {
        const score = Math.abs(wPx - 175);
        if (score < bestScore) {
          bestScore = score;
          chosenKm = km;
        }
      }
    });

    const barWidthPx = Math.round(chosenKm / kmPerScreenPx);
    els.scaleSegments.style.width = `${barWidthPx}px`;
    els.scaleTicks.style.width = `${barWidthPx}px`;

    const t1 = chosenKm / 4;
    const t2 = chosenKm / 2;
    els.scaleTicks.innerHTML =
      `<span>0</span>` +
      `<span>${formatDutchInt(t1)}</span>` +
      `<span>${formatDutchInt(t2)}</span>` +
      `<span>${formatDutchInt(chosenKm)} km</span>`;

    // Benaderde getalschaal (96 CSS px ≈ 2,54 cm -> 1 cm ≈ 37.8 px)
    const kmPerCm = kmPerScreenPx * 37.795;
    const rawDenom = kmPerCm * 100000;
    const step = rawDenom > 10000000 ? 1000000 : 500000;
    const roundedDenom = Math.max(500000, Math.round(rawDenom / step) * step);
    els.scaleRatioText.textContent = `Schaal ± 1 : ${formatDutchInt(roundedDenom)}`;
  }

  function setMeasureMode(on) {
    state.measureMode = on;
    els.measureBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    els.svg.classList.toggle('measuring', on);
    els.scaleBarWidget.classList.toggle('active-measure', on);
    els.scaleCtaText.textContent = on ? 'Meetmodus actief' : 'Klik om te meten';
    els.measureBanner.hidden = !on;
    if (!on) {
      state.measurePoints = [];
      renderMeasureLayer();
    } else {
      updateMeasureBanner();
    }
  }

  function addMeasurePoint(pt) {
    if (state.measurePoints.length >= 2) {
      state.measurePoints = [pt];
    } else {
      state.measurePoints.push(pt);
    }
    renderMeasureLayer();
    updateMeasureBanner();
  }

  function renderMeasureLayer() {
    els.layerMeasure.innerHTML = '';
    const pts = state.measurePoints;
    if (!pts.length) return;

    if (pts.length === 2) {
      const a = pts[0];
      const b = pts[1];
      const km = haversineKm(a.lat, a.lon, b.lat, b.lon);

      // Witte halo + donkergroene stippellijn
      els.layerMeasure.appendChild(
        svgEl('line', {
          x1: a.x.toFixed(1),
          y1: a.y.toFixed(1),
          x2: b.x.toFixed(1),
          y2: b.y.toFixed(1),
          stroke: '#FFFFFF',
          'stroke-width': '5',
          'stroke-linecap': 'round'
        })
      );
      els.layerMeasure.appendChild(
        svgEl('line', {
          x1: a.x.toFixed(1),
          y1: a.y.toFixed(1),
          x2: b.x.toFixed(1),
          y2: b.y.toFixed(1),
          stroke: '#0B3D35',
          'stroke-width': '2.6',
          'stroke-dasharray': '7 4',
          'stroke-linecap': 'round'
        })
      );

      // Afstandslabel op het midden van de lijn
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 - 14;
      const label = `${formatDutchInt(km)} km`;
      const pillW = Math.max(76, label.length * 8.5 + 16);

      els.layerMeasure.appendChild(
        svgEl('rect', {
          x: (mx - pillW / 2).toFixed(1),
          y: (my - 12).toFixed(1),
          width: pillW.toFixed(1),
          height: '22',
          rx: '11',
          fill: '#0B3D35',
          stroke: '#FFFFFF',
          'stroke-width': '1.8'
        })
      );
      els.layerMeasure.appendChild(
        svgEl('text', {
          x: mx.toFixed(1),
          y: (my + 3).toFixed(1),
          'text-anchor': 'middle',
          fill: '#FFFFFF',
          'font-family': 'IBM Plex Mono, monospace',
          'font-size': '11.5px',
          'font-weight': '700'
        }, label)
      );
    }

    pts.forEach((p, idx) => {
      els.layerMeasure.appendChild(
        svgEl('circle', {
          cx: p.x.toFixed(1),
          cy: p.y.toFixed(1),
          r: '7',
          fill: '#0B3D35',
          stroke: '#FFFFFF',
          'stroke-width': '2.2'
        })
      );
      els.layerMeasure.appendChild(
        svgEl('text', {
          x: p.x.toFixed(1),
          y: (p.y + 3.4).toFixed(1),
          'text-anchor': 'middle',
          fill: '#FFFFFF',
          'font-size': '9px',
          'font-weight': '700',
          'pointer-events': 'none'
        }, idx === 0 ? 'A' : 'B')
      );
    });
  }

  function updateMeasureBanner() {
    const pts = state.measurePoints;
    if (pts.length === 0) {
      els.measureBannerTitle.textContent = 'Afstand meten in kilometers';
      els.measureBannerText.textContent = 'Klik op twee plekken op de kaart (bijv. Perth en Sydney) om de hemelsbrede afstand te meten.';
    } else if (pts.length === 1) {
      els.measureBannerTitle.textContent = `Punt A geplaatst (${formatCoordDutch(pts[0].lat, pts[0].lon)})`;
      els.measureBannerText.textContent = 'Klik nu op een tweede plek (punt B) om de afstand in kilometers te berekenen.';
    } else {
      const km = haversineKm(pts[0].lat, pts[0].lon, pts[1].lat, pts[1].lon);
      const nlLengths = (km / 300).toFixed(1).replace('.', ',');
      els.measureBannerTitle.textContent = `Gemeten afstand: ± ${formatDutchInt(km)} km`;
      els.measureBannerText.textContent = `Dat is ongeveer ${nlLengths}× de lengte van Nederland van noord naar zuid (300 km). Klik opnieuw op de kaart voor een nieuwe meting.`;
    }
  }

  // --------------------------------------------------------------------------
  // 5. LAAGZICHTBAARHEID, TRANSPARANTIE & DYNAMISCHE LEGENDA
  // --------------------------------------------------------------------------
  function syncLayersToView() {
    // 1. Zichtbaarheid & transparantie van elke SVG-laag
    els.layerLandscape.style.display = state.layers.landscape ? '' : 'none';
    els.layerLandscape.style.opacity = String(state.opacities.landscape);

    els.layerVegetation.style.display = state.layers.vegetation ? '' : 'none';
    els.layerVegetation.style.opacity = String(state.opacities.vegetation);

    els.layerRainfall.style.display = state.layers.rainfall ? '' : 'none';
    els.layerRainfall.style.opacity = String(state.opacities.rainfall);

    els.layerPopulation.style.display = state.layers.population ? '' : 'none';
    els.layerPopulation.style.opacity = String(state.opacities.population);

    els.layerAboriginal.style.display = state.layers.aboriginal ? '' : 'none';
    els.layerAboriginal.style.opacity = String(state.opacities.aboriginal);

    // Slimme combinatie: wanneer Neerslag, Vegetatie of Landschap ook aan staat onder Bevolking,
    // maak het lege <1-basisvlak van Bevolking transparant zodat de lagen vloeiend combineren!
    const popBase = document.getElementById('popBaseFill');
    if (popBase) {
      const hasUnderlay = state.layers.rainfall || state.layers.landscape || state.layers.vegetation;
      popBase.setAttribute('fill-opacity', hasUnderlay ? '0' : '1');
    }

    els.layerGrid.style.display = state.layers.grid ? '' : 'none';
    els.layerGrid.style.opacity = String(state.opacities.grid);

    els.layerMarkers.style.display = state.showMarkers ? '' : 'none';
    els.layerWaterways.style.display = state.showWaterways ? '' : 'none';
    els.layerWaterwayLabels.style.display = state.showWaterways ? '' : 'none';
    const sb = document.getElementById('stateBordersGroup');
    if (sb) sb.style.display = state.showStates ? '' : 'none';

    // Voorkom dubbele labels & stippen als zowel Bevolkingsdichtheid & Steden als Klikbare plekken aan staan
    document.querySelectorAll('[data-hide-with-pop="true"]').forEach((el) => {
      el.style.display = state.layers.population ? 'none' : '';
    });
    document.querySelectorAll('[data-minor-city-marker="true"]').forEach((el) => {
      el.style.display = state.layers.population ? 'none' : '';
    });
    document.querySelectorAll('[data-hide-with-markers="true"]').forEach((el) => {
      el.style.display = state.showMarkers ? 'none' : '';
    });

    // 2. Checkboxes, actieve kaartjes & transparantie-schuifregelaars synchroniseren
    const mapping = [
      { key: 'landscape',  chk: els.chkLandscape,  op: els.opLandscape,  val: els.opValLandscape },
      { key: 'vegetation', chk: els.chkVegetation, op: els.opVegetation, val: els.opValVegetation },
      { key: 'rainfall',   chk: els.chkRainfall,   op: els.opRainfall,   val: els.opValRainfall },
      { key: 'population', chk: els.chkPopulation, op: els.opPopulation, val: els.opValPopulation },
      { key: 'aboriginal', chk: els.chkAboriginal, op: els.opAboriginal, val: els.opValAboriginal },
      { key: 'grid',       chk: els.chkGrid,       op: els.opGrid,       val: els.opValGrid }
    ];

    mapping.forEach((m) => {
      const active = state.layers[m.key];
      const pct = Math.round(state.opacities[m.key] * 100);
      m.chk.checked = active;
      m.op.value = String(pct);
      m.val.textContent = `${pct}%`;

      const card = document.querySelector(`[data-layer-card="${m.key}"]`);
      const opRow = document.querySelector(`[data-opacity-row="${m.key}"]`);
      if (card) card.classList.toggle('active', active);
      if (opRow) opRow.hidden = !active;
    });

    els.chkMarkers.checked = state.showMarkers;
    els.chkWaterways.checked = state.showWaterways;
    els.chkStates.checked = state.showStates;

    // 3. Preset-pill status
    document.querySelectorAll('.preset-pill').forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.presetId === state.activePresetId);
    });

    renderDynamicLegend();
  }

  function renderDynamicLegend() {
    const parts = [];

    if (state.layers.landscape) {
      parts.push(`
        <div class="legend-section">
          <h3 class="legend-group-title">Legenda · Landschap &amp; Reliëf</h3>
          <div class="legend-grid">
            <div class="legend-row">
              <span class="legend-box" style="background:#EDD6A6;"></span>
              <span><strong>De Outback</strong> — woestijn &amp; steppe (natuurlandschap)</span>
            </div>
            <div class="legend-row">
              <span class="legend-box" style="background:#C2D8A3;"></span>
              <span><strong>Tropische savanne &amp; bos</strong> (natuurlandschap)</span>
            </div>
            <div class="legend-row">
              <span class="legend-box" style="background:#5D9E6C;"></span>
              <span><strong>Tropisch regenwoud</strong> — NO-kust (natuurlandschap)</span>
            </div>
            <div class="legend-row">
              <span class="legend-box legend-box-reef"></span>
              <span><strong>Great Barrier Reef</strong> — koraalrif (natuurlandschap)</span>
            </div>
            <div class="legend-row">
              <span class="legend-peak" aria-hidden="true">▲</span>
              <span><strong>Groot Australisch Scheidingsgebergte</strong> (reliëf)</span>
            </div>
            <div class="legend-row">
              <span class="legend-box legend-box-hatch"></span>
              <span><strong>Ingericht landschap</strong> — steden, akkerbouw &amp; mijnbouw</span>
            </div>
          </div>
        </div>
      `);
    }

    if (state.layers.vegetation) {
      const rows = DATA.VEGETATION_CLASSES.map(
        (c) => `
          <div class="legend-row">
            <span class="legend-box ${c.swatchClass}" style="background-color:${c.color};"></span>
            <span><strong>${c.label}</strong> — ${c.desc}</span>
          </div>`
      ).join('');
      parts.push(`
        <div class="legend-section">
          <h3 class="legend-group-title">Legenda · Vegetatie &amp; Natuurzones (Bosatlas)</h3>
          <div class="legend-ramp">${rows}</div>
        </div>
      `);
    }

    if (state.layers.rainfall) {
      const rows = DATA.RAINFALL_CLASSES.map(
        (c) => `
          <div class="legend-row">
            <span class="legend-box" style="background:${c.color};"></span>
            <span><strong>${c.label}</strong> — ${c.desc}</span>
          </div>`
      ).join('');
      parts.push(`
        <div class="legend-section">
          <h3 class="legend-group-title">Legenda · Gemiddelde jaarlijkse neerslag (mm)</h3>
          <div class="legend-ramp">${rows}</div>
          <p class="legend-note">Opbouw volgens De Geo: droge kern (&lt; 250 mm, geel) naar natte noord-, oost- &amp; zuidwestkust (blauw).</p>
        </div>
      `);
    }

    if (state.layers.population) {
      const rows = DATA.POPULATION_CLASSES.map(
        (c) => `
          <div class="legend-row">
            <span class="legend-box" style="background:${c.color}; border-color:${c.stroke};"></span>
            <span><strong>${c.label}</strong> — ${c.desc}</span>
          </div>`
      ).join('');
      parts.push(`
        <div class="legend-section">
          <h3 class="legend-group-title">Legenda · Bevolkingsdichtheid &amp; Agglomeraties</h3>
          <div class="legend-ramp">${rows}</div>
          <div class="legend-cities-row">
            <span class="legend-city-item"><span class="city-dot-lg"></span> 2,5 – 5+ mln</span>
            <span class="legend-city-item"><span class="city-dot-md"></span> 1 – 2,5 mln</span>
            <span class="legend-city-item"><span class="city-dot-sm"></span> &lt; 1 mln</span>
            <span class="legend-city-item">★ Hoofdstad</span>
          </div>
          <p class="legend-note">Gemiddeld telt Australië ± 3,5 inw./km² (Nederland: ± 525 inw./km²), maar de bevolkingsspreiding is zeer ongelijk.</p>
        </div>
      `);
    }

    if (state.layers.aboriginal) {
      parts.push(`
        <div class="legend-section">
          <h3 class="legend-group-title">Legenda · Oorspronkelijke bevolking</h3>
          <div class="legend-grid">
            <div class="legend-row">
              <span class="legend-box legend-box-aboriginal"></span>
              <span><strong>Beschermd gebied voor de oorspronkelijke bevolking</strong> (Aboriginals)</span>
            </div>
          </div>
          <p class="legend-note">Grote beschermde gebieden en landrechten (o.a. Arnhemland, Centraal-Australië/APY Lands, Kimberley en Kaap York) liggen vooral in het noorden en droge binnenland.</p>
        </div>
      `);
    }

    if (state.layers.grid) {
      parts.push(`
        <div class="legend-section">
          <h3 class="legend-group-title">Legenda · Coördinatenraster</h3>
          <div class="legend-grid">
            <div class="legend-row">
              <span class="legend-line-tropic"></span>
              <span><strong>Steenbokskeerkring (23,5° ZB)</strong></span>
            </div>
            <div class="legend-row">
              <span class="legend-line-grid"></span>
              <span>Breedtecirkels (ZB) &amp; lengtecirkels (115°–155° OL)</span>
            </div>
          </div>
        </div>
      `);
    }

    if (!parts.length) {
      els.dynamicLegend.innerHTML =
        '<p class="legend-empty">Vink hierboven een of meer kaartlagen aan om de bijbehorende legenda te bekijken.</p>';
    } else {
      els.dynamicLegend.innerHTML = parts.join('');
    }
  }

  function applyPreset(presetObj, presetId) {
    state.layers = Object.assign({}, state.layers, presetObj.layers);
    state.opacities = Object.assign({}, state.opacities, presetObj.opacities);
    if (presetObj.compare !== undefined) {
      state.compareMode = presetObj.compare;
      renderCompareOverlay();
    }
    state.activePresetId = presetId || null;
    syncLayersToView();
  }

  // --------------------------------------------------------------------------
  // 6. KLIKBARE MARKERS POP-UP & SNELLE PLAATSKNOPPEN
  // --------------------------------------------------------------------------
  function buildQuickPlacesAndPresets() {
    // Snelkeuze-combinaties
    els.presetPills.innerHTML = '';
    DATA.LAYER_PRESETS.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-pill';
      btn.dataset.presetId = p.id;
      btn.textContent = p.label;
      btn.addEventListener('click', () => applyPreset(p, p.id));
      els.presetPills.appendChild(btn);
    });

    // Snelle plaatsknoppen onder de kaart (de 6 hoofdplekken; alle 10 steden/plekken zijn direct op de kaart klikbaar)
    els.quickPlaces.innerHTML = '';
    DATA.PLACE_MARKERS.filter((m) => m.isPrimary).forEach((m) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'place-chip';
      btn.dataset.placeId = m.id;
      btn.textContent = m.id === 'alice-springs' ? 'Alice Springs / Uluru' : m.name;
      btn.addEventListener('click', () => {
        if (!state.showMarkers) {
          state.showMarkers = true;
          syncLayersToView();
        }
        openMarkerPopup(m.id);
      });
      els.quickPlaces.appendChild(btn);
    });
  }

  function openMarkerPopup(markerId) {
    const idx = DATA.PLACE_MARKERS.findIndex((m) => m.id === markerId);
    if (idx === -1) return;
    const m = DATA.PLACE_MARKERS[idx];
    state.selectedMarkerId = m.id;

    els.popupBadge.textContent = m.badge;
    els.popupTitle.textContent = m.name;
    els.popupSubtitle.textContent = m.subtitle;

    // Landschapsfoto instellen
    if (m.photo) {
      els.popupPhotoBtn.hidden = false;
      els.popupPhotoImg.src = m.photo;
      els.popupPhotoImg.alt = m.photoAlt || `Landschapsfoto van ${m.name}`;
      els.popupPhotoCaption.textContent = m.photoCaption || '';
    } else {
      els.popupPhotoBtn.hidden = true;
    }

    els.popupCoords.textContent = m.coordText;
    els.popupTropic.textContent = m.tropicNote;
    els.popupPop.textContent = m.population;
    els.popupDensity.textContent = m.density;
    els.popupLandscapePill.textContent = m.landscapeLabel;
    els.popupLandscapeExplain.textContent = m.landscapeExplain;
    els.popupLandscapeBox.classList.toggle('is-natuur', m.landscapeType === 'natuur');
    els.popupLandscapeBox.classList.toggle('is-ingericht', m.landscapeType === 'ingericht');
    els.popupRainfall.textContent = m.rainfallNote;
    els.popupFact.textContent = m.extraFact;
    els.popupCounter.textContent = `${idx + 1} / ${DATA.PLACE_MARKERS.length}`;

    els.markerPopup.hidden = false;
    els.markerPopup.scrollTop = 0;

    // Markeer geselecteerde pin & knop
    document.querySelectorAll('.place-marker').forEach((g) => {
      g.classList.toggle('selected', g.dataset.markerId === m.id);
    });
    document.querySelectorAll('.place-chip').forEach((b) => {
      b.classList.toggle('active', b.dataset.placeId === m.id);
    });
  }

  function openPhotoLightbox() {
    const m = DATA.PLACE_MARKERS.find((p) => p.id === state.selectedMarkerId);
    if (!m || !m.photo) return;
    els.lightboxBadge.textContent = m.landscapeLabel;
    els.lightboxBadge.classList.toggle('is-natuur', m.landscapeType === 'natuur');
    els.lightboxBadge.classList.toggle('is-ingericht', m.landscapeType === 'ingericht');
    els.lightboxTitle.textContent = m.name;
    els.lightboxMeta.textContent = `${m.coordText} · ${m.population}`;
    els.lightboxImg.src = m.photo;
    els.lightboxImg.alt = m.photoAlt || m.name;
    els.lightboxCaption.textContent = m.photoCaption || m.landscapeExplain;
    els.photoLightbox.hidden = false;
  }

  function closePhotoLightbox() {
    els.photoLightbox.hidden = true;
  }

  function closeMarkerPopup() {
    state.selectedMarkerId = null;
    els.markerPopup.hidden = true;
    document.querySelectorAll('.place-marker.selected').forEach((g) => g.classList.remove('selected'));
    document.querySelectorAll('.place-chip.active').forEach((b) => b.classList.remove('active'));
  }

  function stepMarkerPopup(delta) {
    const total = DATA.PLACE_MARKERS.length;
    const curIdx = DATA.PLACE_MARKERS.findIndex((m) => m.id === state.selectedMarkerId);
    const nextIdx = curIdx === -1 ? 0 : (curIdx + delta + total) % total;
    openMarkerPopup(DATA.PLACE_MARKERS[nextIdx].id);
  }

  // --------------------------------------------------------------------------
  // 7. ZIJPANEEL "ONTDEK DE KAART" (3 ANALYSEVRAGEN)
  // --------------------------------------------------------------------------
  function renderDiscoveryPanel() {
    const solvedCount = state.questionState.filter((s) => s.solved).length;
    els.discoverProgress.textContent = `${solvedCount} / ${DATA.DISCOVERY_QUESTIONS.length} ontdekt`;

    // Vraag-tabs
    els.questionTabs.innerHTML = '';
    DATA.DISCOVERY_QUESTIONS.forEach((q, idx) => {
      const qs = state.questionState[idx];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'q-tab';
      if (idx === state.activeQuestionIdx) btn.classList.add('active');
      if (qs.solved) btn.classList.add('solved');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', idx === state.activeQuestionIdx ? 'true' : 'false');
      btn.textContent = qs.solved ? `✓ Vraag ${q.nr}` : `Vraag ${q.nr}`;
      btn.addEventListener('click', () => {
        state.activeQuestionIdx = idx;
        renderDiscoveryPanel();
      });
      els.questionTabs.appendChild(btn);
    });

    // Actieve vraag renderen
    const idx = state.activeQuestionIdx;
    const q = DATA.DISCOVERY_QUESTIONS[idx];
    const qs = state.questionState[idx];

    let feedbackHtml = '';
    if (qs.selectedIdx !== null) {
      const chosen = q.options[qs.selectedIdx];
      if (chosen.correct) {
        feedbackHtml = `<div class="q-feedback ok"><strong>Goed geanalyseerd!</strong> ${q.explanation}</div>`;
      } else {
        feedbackHtml = `<div class="q-feedback wrong"><strong>Nog niet helemaal.</strong> ${chosen.feedback}</div>`;
      }
    }

    const hintHtml = qs.showHint
      ? `<p class="q-hint-box"><strong>Tip:</strong> ${q.hint}</p>`
      : '';

    const optionsHtml = q.options
      .map((opt, oIdx) => {
        let cls = 'q-option';
        if (qs.selectedIdx === oIdx) {
          cls += opt.correct ? ' is-correct' : ' is-wrong';
        } else if (qs.solved && opt.correct) {
          cls += ' is-correct';
        }
        return `<button type="button" class="${cls}" data-opt-idx="${oIdx}">${opt.text}</button>`;
      })
      .join('');

    els.questionStage.innerHTML = `
      <span class="q-badge">Vraag ${q.nr} · ${q.badge}</span>
      <h3 class="q-title">${q.title}</h3>
      <p class="q-prompt">${q.prompt}</p>
      <div class="q-action-row">
        <button type="button" class="btn-apply-layers" id="applyQLayersBtn">Zet deze lagen aan op de kaart</button>
        <button type="button" class="btn-hint" id="toggleQHintBtn">${qs.showHint ? 'Verberg tip' : 'Tip tonen'}</button>
      </div>
      ${hintHtml}
      <div class="q-options">${optionsHtml}</div>
      ${feedbackHtml}
    `;

    document.getElementById('applyQLayersBtn').addEventListener('click', () => {
      applyPreset(q.preset, null);
      closeMarkerPopup();
    });

    document.getElementById('toggleQHintBtn').addEventListener('click', () => {
      qs.showHint = !qs.showHint;
      renderDiscoveryPanel();
    });

    els.questionStage.querySelectorAll('.q-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        const oIdx = Number(btn.dataset.optIdx);
        qs.selectedIdx = oIdx;
        if (q.options[oIdx].correct) {
          qs.solved = true;
        }
        renderDiscoveryPanel();
      });
    });
  }

  // --------------------------------------------------------------------------
  // 8. ZOOM, PAN, SLEEPBARE VERGELIJKING & LIVE COÖRDINATEN-UITLEZER
  // --------------------------------------------------------------------------
  function applyPanZoom() {
    // Houd de kaart netjes binnen het kijkvenster
    const minPanX = B.svgWidth * (1 - state.zoom);
    const minPanY = B.svgHeight * (1 - state.zoom);
    state.panX = Math.min(0, Math.max(minPanX, state.panX));
    state.panY = Math.min(0, Math.max(minPanY, state.panY));

    els.panZoom.setAttribute(
      'transform',
      `translate(${state.panX.toFixed(1)}, ${state.panY.toFixed(1)}) scale(${state.zoom.toFixed(3)})`
    );
    updateScaleBar();
  }

  function zoomBy(factor, anchorSvgX, anchorSvgY) {
    const prevZoom = state.zoom;
    const nextZoom = Math.min(3.5, Math.max(1, prevZoom * factor));
    if (Math.abs(nextZoom - prevZoom) < 0.001) return;

    const ax = anchorSvgX !== undefined ? anchorSvgX : B.svgWidth / 2;
    const ay = anchorSvgY !== undefined ? anchorSvgY : B.svgHeight / 2;
    const ratio = nextZoom / prevZoom;

    state.panX = ax - (ax - state.panX) * ratio;
    state.panY = ay - (ay - state.panY) * ratio;
    state.zoom = nextZoom;
    applyPanZoom();
  }

  function resetZoom() {
    state.zoom = 1;
    state.panX = 0;
    state.panY = 0;
    applyPanZoom();
  }

  function setupInteractions() {
    // Laag-checkboxes (met slimme automatische transparantie bij combineren van dekkende lagen)
    els.chkLandscape.addEventListener('change', () => {
      state.layers.landscape = els.chkLandscape.checked;
      state.activePresetId = null;
      if (state.layers.landscape && (state.layers.rainfall || state.layers.vegetation) && state.opacities.landscape > 0.72) {
        state.opacities.landscape = 0.60;
      }
      syncLayersToView();
    });

    els.chkVegetation.addEventListener('change', () => {
      state.layers.vegetation = els.chkVegetation.checked;
      state.activePresetId = null;
      if (state.layers.vegetation && state.layers.rainfall && state.opacities.vegetation > 0.72) {
        state.opacities.vegetation = 0.58;
      }
      if (state.layers.vegetation && state.layers.landscape && state.opacities.landscape > 0.72) {
        state.opacities.landscape = 0.58;
      }
      syncLayersToView();
    });

    els.chkRainfall.addEventListener('change', () => {
      state.layers.rainfall = els.chkRainfall.checked;
      state.activePresetId = null;
      if (state.layers.landscape && state.layers.rainfall && state.opacities.landscape > 0.72) {
        state.opacities.landscape = 0.60;
      }
      if (state.layers.vegetation && state.layers.rainfall && state.opacities.vegetation > 0.72) {
        state.opacities.vegetation = 0.58;
      }
      syncLayersToView();
    });

    els.chkPopulation.addEventListener('change', () => {
      state.layers.population = els.chkPopulation.checked;
      state.activePresetId = null;
      syncLayersToView();
    });

    els.chkAboriginal.addEventListener('change', () => {
      state.layers.aboriginal = els.chkAboriginal.checked;
      state.activePresetId = null;
      syncLayersToView();
    });

    els.chkGrid.addEventListener('change', () => {
      state.layers.grid = els.chkGrid.checked;
      state.activePresetId = null;
      syncLayersToView();
    });

    els.chkMarkers.addEventListener('change', () => {
      state.showMarkers = els.chkMarkers.checked;
      if (!state.showMarkers) closeMarkerPopup();
      syncLayersToView();
    });

    els.chkWaterways.addEventListener('change', () => {
      state.showWaterways = els.chkWaterways.checked;
      syncLayersToView();
    });

    els.chkStates.addEventListener('change', () => {
      state.showStates = els.chkStates.checked;
      syncLayersToView();
    });

    // Transparantie-schuifregelaars
    [
      ['landscape',  els.opLandscape],
      ['vegetation', els.opVegetation],
      ['rainfall',   els.opRainfall],
      ['population', els.opPopulation],
      ['aboriginal', els.opAboriginal],
      ['grid',       els.opGrid]
    ].forEach(([key, input]) => {
      input.addEventListener('input', () => {
        state.opacities[key] = Number(input.value) / 100;
        state.activePresetId = null;
        syncLayersToView();
      });
    });

    // Vergelijk grootte knoppen
    els.compareBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.compareMode = btn.dataset.compare;
        state.activePresetId = null;
        renderCompareOverlay();
        syncLayersToView();
      });
    });

    els.compareResetPosBtn.addEventListener('click', () => {
      if (state.compareMode === 'nl') {
        state.comparePos.nl = { x: lonToX(134.5), y: latToY(-25.2) };
      } else if (state.compareMode === 'eu') {
        state.comparePos.eu = { x: lonToX(134.8), y: latToY(-26.8) };
      }
      renderCompareOverlay();
    });

    els.compareCloseBtn.addEventListener('click', () => {
      state.compareMode = 'none';
      renderCompareOverlay();
    });

    // Afstandsmeting & interactieve schaalstok
    els.measureBtn.addEventListener('click', () => setMeasureMode(!state.measureMode));
    els.scaleBarWidget.addEventListener('click', () => setMeasureMode(!state.measureMode));
    els.measureClearBtn.addEventListener('click', () => {
      state.measurePoints = [];
      renderMeasureLayer();
      updateMeasureBanner();
    });
    els.measureCloseBtn.addEventListener('click', () => setMeasureMode(false));

    // Zoomknoppen
    els.zoomInBtn.addEventListener('click', () => zoomBy(1.32));
    els.zoomOutBtn.addEventListener('click', () => zoomBy(1 / 1.32));
    els.zoomResetBtn.addEventListener('click', resetZoom);

    // Pop-up navigatie & foto-vergroter (lightbox)
    els.popupCloseBtn.addEventListener('click', closeMarkerPopup);
    els.popupPrevBtn.addEventListener('click', () => stepMarkerPopup(-1));
    els.popupNextBtn.addEventListener('click', () => stepMarkerPopup(1));
    els.popupPhotoBtn.addEventListener('click', openPhotoLightbox);
    els.lightboxCloseBtn.addEventListener('click', closePhotoLightbox);
    els.photoLightbox.addEventListener('click', (ev) => {
      if (ev.target === els.photoLightbox) closePhotoLightbox();
    });

    // Digibord-modus
    els.digibordBtn.addEventListener('click', () => {
      const next = !document.body.classList.contains('digibord');
      document.body.classList.toggle('digibord', next);
      els.digibordBtn.setAttribute('aria-pressed', next ? 'true' : 'false');
      setTimeout(updateScaleBar, 40);
    });

    // Escape sluit eerst lightbox, dan pop-up of stopt meten
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        if (!els.photoLightbox.hidden) closePhotoLightbox();
        else if (!els.markerPopup.hidden) closeMarkerPopup();
        else if (state.measureMode) setMeasureMode(false);
      }
    });

    // Muiswiel-zoom op de kaart
    els.svg.addEventListener(
      'wheel',
      (ev) => {
        ev.preventDefault();
        const pt = els.svg.createSVGPoint();
        pt.x = ev.clientX;
        pt.y = ev.clientY;
        const ctm = els.svg.getScreenCTM();
        const svgPt = ctm ? pt.matrixTransform(ctm.inverse()) : { x: B.svgWidth / 2, y: B.svgHeight / 2 };
        const factor = ev.deltaY < 0 ? 1.18 : 1 / 1.18;
        zoomBy(factor, svgPt.x, svgPt.y);
      },
      { passive: false }
    );

    // Pointer-interacties: slepen van NL/West-Europa, pannen van de kaart, meten & live coördinaten
    let dragMode = null; // 'compare' | 'pan'
    let dragStart = null;
    let movedDuringDrag = false;

    els.svg.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      movedDuringDrag = false;

      // 1. Klik/sleep op de Nederland/West-Europa omtrek?
      if (!state.measureMode && ev.target.closest('#layerCompare')) {
        const pt = clientToMapCoords(ev.clientX, ev.clientY);
        if (!pt) return;
        dragMode = 'compare';
        const curPos = state.comparePos[state.compareMode];
        dragStart = { mouseX: pt.x, mouseY: pt.y, origX: curPos.x, origY: curPos.y };
        els.svg.setPointerCapture(ev.pointerId);
        return;
      }

      // 2. Afstand meten: klik op kaart (niet op markers overslaan — meet overal!)
      if (state.measureMode) {
        const pt = clientToMapCoords(ev.clientX, ev.clientY);
        if (pt) addMeasurePoint(pt);
        return;
      }

      // 3. Pannen van de ingezoomde kaart (niet starten op een marker of klikbare stad)
      if (!ev.target.closest('.place-marker, .pop-city-clickable') && state.zoom > 1.01) {
        dragMode = 'pan';
        dragStart = { clientX: ev.clientX, clientY: ev.clientY, origPanX: state.panX, origPanY: state.panY };
        els.svg.classList.add('panning');
        els.svg.setPointerCapture(ev.pointerId);
      }
    });

    els.svg.addEventListener('pointermove', (ev) => {
      const pt = clientToMapCoords(ev.clientX, ev.clientY);

      // Live coördinaten-uitlezer & dradenkruis altijd bijwerken
      if (pt && pt.x >= 0 && pt.x <= B.svgWidth && pt.y >= 0 && pt.y <= B.svgHeight) {
        els.coordValue.textContent = formatCoordDutch(pt.lat, pt.lon);
        if (Math.abs(pt.lat - -23.5) <= 0.35) {
          els.coordContext.textContent = 'Op de Steenbokskeerkring (23,5° ZB)';
        } else if (pt.lat > -23.5) {
          els.coordContext.textContent = 'Ten noorden van de Steenbokskeerkring (tropen)';
        } else {
          els.coordContext.textContent = 'Ten zuiden van de Steenbokskeerkring';
        }

        if (state.layers.grid) {
          els.layerCrosshair.style.display = '';
          els.crosshairH.setAttribute('y1', pt.y.toFixed(1));
          els.crosshairH.setAttribute('y2', pt.y.toFixed(1));
          els.crosshairV.setAttribute('x1', pt.x.toFixed(1));
          els.crosshairV.setAttribute('x2', pt.x.toFixed(1));
          els.crosshairDot.setAttribute('cx', pt.x.toFixed(1));
          els.crosshairDot.setAttribute('cy', pt.y.toFixed(1));
        } else {
          els.layerCrosshair.style.display = 'none';
        }
      }

      // Actief slepen van Nederland/West-Europa
      if (dragMode === 'compare' && dragStart && pt) {
        const dx = pt.x - dragStart.mouseX;
        const dy = pt.y - dragStart.mouseY;
        if (Math.hypot(dx, dy) > 2) movedDuringDrag = true;
        const nx = Math.max(20, Math.min(B.svgWidth - 20, dragStart.origX + dx));
        const ny = Math.max(20, Math.min(B.svgHeight - 20, dragStart.origY + dy));
        state.comparePos[state.compareMode] = { x: nx, y: ny };
        const grp = document.getElementById('compareShapeGroup');
        if (grp) grp.setAttribute('transform', `translate(${nx.toFixed(1)}, ${ny.toFixed(1)})`);
      }

      // Actief pannen
      if (dragMode === 'pan' && dragStart) {
        const rect = els.viewport.getBoundingClientRect();
        const scale = B.svgWidth / rect.width;
        const dx = (ev.clientX - dragStart.clientX) * scale;
        const dy = (ev.clientY - dragStart.clientY) * scale;
        if (Math.hypot(dx, dy) > 3) movedDuringDrag = true;
        state.panX = dragStart.origPanX + dx;
        state.panY = dragStart.origPanY + dy;
        applyPanZoom();
      }
    });

    els.svg.addEventListener('pointerup', (ev) => {
      if (dragMode) {
        try { els.svg.releasePointerCapture(ev.pointerId); } catch (_) {}
      }
      els.svg.classList.remove('panning');
      dragMode = null;
      dragStart = null;
    });

    els.svg.addEventListener('pointerleave', () => {
      els.layerCrosshair.style.display = 'none';
      if (!dragMode) {
        els.coordValue.textContent = 'Beweeg over de kaart (ZB & OL)';
        els.coordContext.textContent = '';
      }
    });

    // Klik op lege oceaan sluit open pop-up
    els.svg.addEventListener('click', (ev) => {
      if (movedDuringDrag || state.measureMode) return;
      if (!ev.target.closest('.place-marker, .pop-city-clickable') && !els.markerPopup.hidden) {
        closeMarkerPopup();
      }
    });

    window.addEventListener('resize', updateScaleBar);
  }

  // --------------------------------------------------------------------------
  // 9. INITIALISATIE
  // --------------------------------------------------------------------------
  function init() {
    buildMapLayers();
    buildQuickPlacesAndPresets();
    setupInteractions();
    syncLayersToView();
    renderCompareOverlay();
    renderDiscoveryPanel();
    applyPanZoom();
  }

  init();
})();
