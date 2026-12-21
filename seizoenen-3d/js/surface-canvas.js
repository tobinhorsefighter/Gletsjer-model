/* ==========================================================================
   Zon, Aarde & Seizoenen 3D — Rechtsonder: Zonlicht op Aardoppervlak
   1) Zonlichthoek: seizoensgebonden landschap (← N ... Z →) met boom,
      waarnemer, parallelle zonnestralen, invalshoekboog & poolnacht/zomer.
   2) Zonnestraalspreiding: 3D-perspectief raster met 100%-bundel, 90°-referentie
      en gespreide lichtellips (oppervlak = 1 / sin(hoek)).
   ========================================================================== */

window.SEIZOENEN_SURFACE_CANVAS = (function () {
  'use strict';

  const DATA = window.SEIZOENEN_DATA;

  // Deterministische sterren voor poolnacht
  const STARS = [];
  for (let i = 0; i < 58; i++) {
    const s = Math.sin(i * 91.7 + 13.3) * 43758.5453;
    const s2 = Math.sin(i * 47.3 + 29.1) * 19384.2131;
    STARS.push({
      u: s - Math.floor(s),
      v: (s2 - Math.floor(s2)) * 0.72,
      r: 0.7 + ((i * 17) % 10) * 0.11,
      phase: i * 1.13
    });
  }

  function createSurfaceCanvas(opts) {
    const canvas = opts.canvas;
    const frameEl = opts.frameEl;
    const ctx = canvas.getContext('2d');

    let W = 560;
    let H = 220;
    let mode = 'angle'; // 'angle' | 'spread'
    let currentDay = 172;
    let currentLat = 52;
    let animTime = 0;

    function resize() {
      W = frameEl.clientWidth || 560;
      H = frameEl.clientHeight || 220;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    function drawArrowHead(x, y, ang, size, color) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - size * Math.cos(ang - 0.45), y - size * Math.sin(ang - 0.45));
      ctx.lineTo(x - size * Math.cos(ang + 0.45), y - size * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // =======================================================================
    // 1. ZONLICHTHOEK (Seizoenslandschap ← N ... Z →)
    // =======================================================================
    function drawTree(tx, groundY, seasonKey, isPolarNight, sunFromRight) {
      ctx.save();

      // Stam
      ctx.fillStyle = isPolarNight ? '#3B2F2A' : '#5E422C';
      ctx.beginPath();
      ctx.moveTo(tx - 4.5, groundY + 1);
      ctx.lineTo(tx - 2.6, groundY - 38);
      ctx.lineTo(tx + 2.6, groundY - 38);
      ctx.lineTo(tx + 4.5, groundY + 1);
      ctx.closePath();
      ctx.fill();

      // Takken
      ctx.strokeStyle = isPolarNight ? '#463A34' : '#5E422C';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tx, groundY - 26); ctx.lineTo(tx - 15, groundY - 46);
      ctx.moveTo(tx, groundY - 30); ctx.lineTo(tx + 14, groundY - 49);
      ctx.moveTo(tx, groundY - 35); ctx.lineTo(tx - 6, groundY - 56);
      ctx.moveTo(tx, groundY - 34); ctx.lineTo(tx + 5, groundY - 54);
      ctx.stroke();

      if (isPolarNight || seasonKey === 'winter') {
        // Kale wintertakken met subtiele rijp/sneeuw
        ctx.strokeStyle = isPolarNight ? 'rgba(205, 224, 240, 0.48)' : 'rgba(246, 249, 252, 0.82)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(tx - 15, groundY - 46); ctx.lineTo(tx - 21, groundY - 55);
        ctx.moveTo(tx - 10, groundY - 40); ctx.lineTo(tx - 18, groundY - 42);
        ctx.moveTo(tx + 14, groundY - 49); ctx.lineTo(tx + 20, groundY - 58);
        ctx.moveTo(tx + 8, groundY - 43); ctx.lineTo(tx + 17, groundY - 45);
        ctx.stroke();
        ctx.restore();
        return;
      }

      // Bladerdak per seizoen
      const puffs = [
        { dx: -13, dy: -46, r: 16 },
        { dx: 13,  dy: -47, r: 15 },
        { dx: 0,   dy: -59, r: 19 },
        { dx: -6,  dy: -52, r: 16 },
        { dx: 7,   dy: -53, r: 15 }
      ];

      let baseCols;
      if (seasonKey === 'spring') {
        baseCols = ['#4C8B48', '#5E9F57', '#6BB063'];
      } else if (seasonKey === 'autumn') {
        baseCols = ['#B64926', '#CF6C28', '#DFA032'];
      } else {
        baseCols = ['#2C6B3B', '#388147', '#4B9656'];
      }

      puffs.forEach(function (p, i) {
        ctx.fillStyle = baseCols[i % baseCols.length];
        ctx.beginPath();
        ctx.arc(tx + p.dx, groundY + p.dy, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Zachte zon-highlight aan de zonzijde van de kruin
      const hlDir = sunFromRight ? 1 : -1;
      ctx.fillStyle = seasonKey === 'autumn' ? 'rgba(255, 226, 132, 0.28)' : 'rgba(218, 246, 178, 0.22)';
      ctx.beginPath();
      ctx.arc(tx + hlDir * 7, groundY - 57, 13, 0, Math.PI * 2);
      ctx.fill();

      // Lentebloesem of vallende herfstblaadjes
      if (seasonKey === 'spring') {
        const blossoms = [
          [-14, -48], [-4, -64], [9, -56], [16, -45], [-9, -57], [2, -47], [11, -63]
        ];
        ctx.fillStyle = '#FBE2E8';
        blossoms.forEach(function (b) {
          ctx.beginPath();
          ctx.arc(tx + b[0], groundY + b[1], 3.2, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = '#E89EB2';
        blossoms.forEach(function (b) {
          ctx.beginPath();
          ctx.arc(tx + b[0], groundY + b[1], 1.2, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (seasonKey === 'autumn') {
        const fallen = [-18, -9, -2, 8, 17, 23];
        fallen.forEach(function (fx, idx) {
          ctx.fillStyle = idx % 2 === 0 ? '#C95A27' : '#DFA032';
          ctx.beginPath();
          ctx.ellipse(tx + fx, groundY + 2 + (idx % 3), 3.4, 1.5, 0.3, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      ctx.restore();
    }

    function drawLandscapeObserver(ox, groundY, isWinter) {
      ctx.save();
      // Benen
      ctx.strokeStyle = '#182834';
      ctx.lineWidth = 3.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ox - 2.5, groundY - 9); ctx.lineTo(ox - 3, groundY + 1);
      ctx.moveTo(ox + 2.5, groundY - 9); ctx.lineTo(ox + 3, groundY + 1);
      ctx.stroke();

      // Jas / romp (GeoAtlas museumgroen)
      ctx.fillStyle = '#214037';
      ctx.beginPath();
      ctx.roundRect(ox - 5.5, groundY - 22, 11, 14, 3);
      ctx.fill();

      // Warme sjaal in winter/poolnacht
      if (isWinter) {
        ctx.fillStyle = '#B84233';
        ctx.fillRect(ox - 5, groundY - 23, 10, 3);
      }

      // Hoofd
      ctx.fillStyle = '#E6C29F';
      ctx.beginPath();
      ctx.arc(ox, groundY - 27, 4.4, 0, Math.PI * 2);
      ctx.fill();

      // Muts in winter / haar anders
      ctx.fillStyle = isWinter ? '#B84233' : '#2C3740';
      ctx.beginPath();
      ctx.arc(ox, groundY - 28.4, 4.5, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawAngleMode(metrics) {
      const seasonKey = metrics.season.key;
      const isPolarNight = metrics.isPolarNight;
      const elevDeg = metrics.elevDeg;
      const elevRad = elevDeg * DATA.DEG2RAD;
      const sunFromRight = metrics.signedDeltaDeg >= 0;

      // 1) Luchtverloop per seizoen / zonshoogte
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.82);
      if (isPolarNight) {
        skyGrad.addColorStop(0, '#09131F');
        skyGrad.addColorStop(0.65, '#122437');
        skyGrad.addColorStop(1, '#1C3449');
      } else if (seasonKey === 'winter') {
        skyGrad.addColorStop(0, '#6C9CC2');
        skyGrad.addColorStop(0.65, '#A9CBE2');
        skyGrad.addColorStop(1, '#D7E7F2');
      } else if (seasonKey === 'autumn') {
        skyGrad.addColorStop(0, '#5B95C6');
        skyGrad.addColorStop(0.68, '#9FC5DF');
        skyGrad.addColorStop(1, '#D9E4E4');
      } else if (seasonKey === 'spring') {
        skyGrad.addColorStop(0, '#589CD6');
        skyGrad.addColorStop(0.65, '#99C9EC');
        skyGrad.addColorStop(1, '#D6ECF8');
      } else {
        skyGrad.addColorStop(0, '#4690D1');
        skyGrad.addColorStop(0.62, '#8CC3EC');
        skyGrad.addColorStop(1, '#CFE8F9');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      // Sterren bij poolnacht
      if (isPolarNight) {
        STARS.forEach(function (st) {
          const twinkle = 0.55 + 0.45 * Math.sin(animTime * 1.8 + st.phase);
          ctx.fillStyle = 'rgba(235, 242, 250, ' + (twinkle * 0.82).toFixed(2) + ')';
          ctx.beginPath();
          ctx.arc(st.u * W, st.v * H, st.r, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (elevDeg > 0) {
        // Zachte zonnegloed in de richting van de zon
        const sunDirSign = Math.abs(metrics.signedDeltaDeg) < 0.15 ? 0 : (sunFromRight ? 1 : -1);
        const gx = W * 0.48 + sunDirSign * Math.cos(elevRad) * W * 0.45;
        const gy = Math.max(12, H * 0.78 - Math.sin(elevRad) * H * 0.85);
        const sunGlow = ctx.createRadialGradient(gx, gy, 4, gx, gy, W * 0.28);
        sunGlow.addColorStop(0, 'rgba(255, 245, 198, 0.52)');
        sunGlow.addColorStop(0.45, 'rgba(255, 236, 168, 0.16)');
        sunGlow.addColorStop(1, 'rgba(255, 236, 168, 0)');
        ctx.fillStyle = sunGlow;
        ctx.fillRect(0, 0, W, H);
      }

      // 2) Zacht glooiende heuvel (grondlijn)
      const groundBaseY = H * 0.78;
      const hillGrad = ctx.createLinearGradient(0, groundBaseY - 12, 0, H);
      if (isPolarNight) {
        hillGrad.addColorStop(0, '#2B3E4E');
        hillGrad.addColorStop(1, '#1A2733');
      } else if (seasonKey === 'winter') {
        hillGrad.addColorStop(0, '#BCCAD0');
        hillGrad.addColorStop(1, '#94A6AE');
      } else if (seasonKey === 'autumn') {
        hillGrad.addColorStop(0, '#78894A');
        hillGrad.addColorStop(1, '#586736');
      } else if (seasonKey === 'spring') {
        hillGrad.addColorStop(0, '#5B9D47');
        hillGrad.addColorStop(1, '#3D7834');
      } else {
        hillGrad.addColorStop(0, '#4B8E42');
        hillGrad.addColorStop(1, '#336C2F');
      }

      ctx.fillStyle = hillGrad;
      ctx.beginPath();
      ctx.moveTo(0, groundBaseY + 5);
      ctx.quadraticCurveTo(W * 0.46, groundBaseY - 10, W, groundBaseY + 6);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      function groundYAt(x) {
        const t = x / W;
        return (1 - t) * (1 - t) * (groundBaseY + 5) +
          2 * (1 - t) * t * (groundBaseY - 10) +
          t * t * (groundBaseY + 6);
      }

      const treeX = W * 0.22;
      const obsX = W * 0.48;
      const treeGroundY = groundYAt(treeX);
      const obsGroundY = groundYAt(obsX);

      // 3) Schaduwen op de grond bij zonlicht
      if (!isPolarNight && elevDeg > 1) {
        const shadowDir = Math.abs(metrics.signedDeltaDeg) < 0.15 ? 0 : (sunFromRight ? -1 : 1);
        const shadowFactor = Math.min(2.8, 1 / Math.tan(Math.max(elevRad, 0.22)));
        ctx.save();
        ctx.fillStyle = 'rgba(13, 28, 39, 0.20)';
        // Boomschaduw
        const treeShLen = 22 + shadowFactor * 26;
        ctx.beginPath();
        ctx.ellipse(treeX + shadowDir * treeShLen * 0.45, treeGroundY + 2, Math.max(12, treeShLen * 0.52), 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Waarnemerschaduw
        const obsShLen = 10 + shadowFactor * 16;
        ctx.beginPath();
        ctx.ellipse(obsX + shadowDir * obsShLen * 0.48, obsGroundY + 2, Math.max(6, obsShLen * 0.5), 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4) Boom en waarnemer
      drawTree(treeX, treeGroundY, seasonKey, isPolarNight, sunFromRight);
      drawLandscapeObserver(obsX, obsGroundY, isPolarNight || seasonKey === 'winter');

      // 5) Parallelle zonnestralen & oranje invalshoekboog
      if (!isPolarNight && elevDeg > 0.2) {
        // Zon-eenheidsvector vanaf de grond richting de zon:
        // Als zon in Zuiden (rechts): vx = +cos(elev), vy = -sin(elev)
        // Als zon in Noorden (links): vx = -cos(elev), vy = -sin(elev)
        const dirSign = Math.abs(metrics.signedDeltaDeg) < 0.15 ? 0 : (sunFromRight ? 1 : -1);
        const toSunX = dirSign * Math.cos(elevRad);
        const toSunY = -Math.sin(elevRad);
        const rayLen = Math.max(W, H) * 1.45;

        // Nevenstralen
        const rayAnchors = [W * 0.16, W * 0.32, obsX, W * 0.68, W * 0.85];
        rayAnchors.forEach(function (rx) {
          const gy = groundYAt(rx);
          const isMain = Math.abs(rx - obsX) < 1;
          const sx = rx + toSunX * rayLen;
          const sy = gy + toSunY * rayLen;

          ctx.save();
          ctx.strokeStyle = isMain ? '#FCE068' : 'rgba(252, 224, 104, 0.58)';
          ctx.lineWidth = isMain ? 2.2 : 1.35;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(rx, gy);
          ctx.stroke();

          // Pijlpunt halverwege de straal
          const arrowDist = Math.min(H * 0.58, 115);
          const ax = rx + toSunX * arrowDist;
          const ay = gy + toSunY * arrowDist;
          if (ax > 8 && ax < W - 8 && ay > 8 && ay < gy - 14) {
            drawArrowHead(ax, ay, Math.atan2(-toSunY, -toSunX), isMain ? 8 : 6.5, isMain ? '#FCE068' : 'rgba(252, 224, 104, 0.78)');
          }
          ctx.restore();
        });

        // Invalshoekboog bij de voeten van de waarnemer
        const arcR = 32;
        ctx.save();
        // Horizontale referentielijn
        ctx.strokeStyle = 'rgba(250, 249, 245, 0.62)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 2]);
        ctx.beginPath();
        ctx.moveTo(obsX, obsGroundY);
        ctx.lineTo(obsX + (dirSign === 0 ? 1 : dirSign) * (arcR + 10), obsGroundY);
        ctx.stroke();
        ctx.setLineDash([]);

        const startAngle = dirSign >= 0 ? 0 : Math.PI;
        const endAngle = dirSign >= 0 ? -elevRad : Math.PI + elevRad;
        const ccw = dirSign >= 0;

        ctx.fillStyle = 'rgba(217, 119, 6, 0.28)';
        ctx.beginPath();
        ctx.moveTo(obsX, obsGroundY);
        ctx.arc(obsX, obsGroundY, arcR, startAngle, endAngle, ccw);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#E06B22';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(obsX, obsGroundY, arcR, startAngle, endAngle, ccw);
        ctx.stroke();

        // Hoekwaarde naast de boog
        if (elevDeg >= 10) {
          const midA = dirSign >= 0 ? -elevRad * 0.5 : Math.PI + elevRad * 0.5;
          const lx = obsX + Math.cos(midA) * (arcR + 18);
          const ly = obsGroundY + Math.sin(midA) * (arcR + 16);
          ctx.font = '600 11px "IBM Plex Mono", monospace';
          ctx.fillStyle = '#FAF9F5';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = 'rgba(13, 28, 39, 0.85)';
          ctx.shadowBlur = 4;
          ctx.fillText(DATA.fmtNL(elevDeg, 0) + '°', lx, ly);
        }
        ctx.restore();
      } else {
        // Poolnacht-melding compact in 2 regels, strikt vrij van de rechter infobox
        ctx.save();
        const line1 = 'Poolnacht';
        const line2 = 'Zon blijft vandaag onder de horizon';
        ctx.font = '600 11.4px "IBM Plex Sans", sans-serif';
        const w1 = ctx.measureText(line1).width;
        ctx.font = '400 10.6px "IBM Plex Sans", sans-serif';
        const w2 = ctx.measureText(line2).width;
        const boxW = Math.max(w1, w2) + 22;
        const boxH = 38;
        const safeRight = Math.max(boxW + 24, W - 268);
        const boxX = Math.max(12, (safeRight - boxW) * 0.5);
        const boxY = Math.max(12, H * 0.16);

        ctx.fillStyle = 'rgba(11, 23, 34, 0.80)';
        ctx.strokeStyle = 'rgba(201, 178, 138, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 3);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '600 11.4px "IBM Plex Sans", sans-serif';
        ctx.fillStyle = '#F2CF5E';
        ctx.fillText(line1, boxX + boxW * 0.5, boxY + 13);
        ctx.font = '400 10.6px "IBM Plex Sans", sans-serif';
        ctx.fillStyle = '#E8DEC9';
        ctx.fillText(line2, boxX + boxW * 0.5, boxY + 27);
        ctx.restore();
      }

      // 6) Kompasrichtingen ← N en Z → onderin
      ctx.save();
      ctx.font = '600 10.5px "IBM Plex Mono", monospace';
      ctx.fillStyle = 'rgba(246, 244, 238, 0.88)';
      ctx.textBaseline = 'bottom';
      ctx.textAlign = 'left';
      ctx.fillText('← N', 10, H - 7);
      ctx.textAlign = 'right';
      ctx.fillText('Z →', W - 10, H - 7);
      ctx.restore();
    }

    // =======================================================================
    // 2. ZONNESTRAALSPREIDING (3D-perspectief raster + 100%-bundel)
    // =======================================================================
    function drawSpreadMode(metrics) {
      const elevDeg = metrics.elevDeg;
      const elevRad = elevDeg * DATA.DEG2RAD;
      const isPolarNight = metrics.isPolarNight;

      // Achtergrond: diep GeoAtlas oceaandonker
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#0B1722');
      bgGrad.addColorStop(1, '#122634');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Koptekst linksboven
      ctx.save();
      ctx.font = '600 11.8px "IBM Plex Sans", sans-serif';
      ctx.fillStyle = '#F2CF5E';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Vaste lichtbundel (100% energie)', 12, 10);

      let subText = 'Uitgespreid over groter oppervlak';
      if (isPolarNight) subText = 'Poolnacht — geen directe instraling';
      else if (elevDeg >= 82) subText = 'Geconcentreerd op klein vlak';
      else if (elevDeg >= 48) subText = 'Matig uitgespreid oppervlak';

      ctx.font = '400 11px "IBM Plex Sans", sans-serif';
      ctx.fillStyle = 'rgba(232, 222, 201, 0.78)';
      ctx.fillText(subText, 12, 26);
      ctx.restore();

      // 3D-perspectief groen aardoppervlak-raster
      const gridCenterX = W * 0.45;
      const gridTopY = H * 0.50;
      const gridBotY = H * 0.88;
      const topHalfW = W * 0.34;
      const botHalfW = W * 0.43;

      ctx.save();
      const surfGrad = ctx.createLinearGradient(0, gridTopY, 0, gridBotY);
      surfGrad.addColorStop(0, '#132B24');
      surfGrad.addColorStop(1, '#1B3A31');
      ctx.fillStyle = surfGrad;
      ctx.beginPath();
      ctx.moveTo(gridCenterX - topHalfW, gridTopY);
      ctx.lineTo(gridCenterX + topHalfW, gridTopY);
      ctx.lineTo(gridCenterX + botHalfW, gridBotY);
      ctx.lineTo(gridCenterX - botHalfW, gridBotY);
      ctx.closePath();
      ctx.fill();

      // Rasterlijnen
      ctx.strokeStyle = 'rgba(130, 185, 162, 0.22)';
      ctx.lineWidth = 1;
      const rows = 5;
      for (let r = 0; r <= rows; r++) {
        const t = r / rows;
        const y = gridTopY + t * (gridBotY - gridTopY);
        const hw = topHalfW + t * (botHalfW - topHalfW);
        ctx.beginPath();
        ctx.moveTo(gridCenterX - hw, y);
        ctx.lineTo(gridCenterX + hw, y);
        ctx.stroke();
      }
      const cols = 10;
      for (let c = 0; c <= cols; c++) {
        const u = (c / cols) * 2 - 1;
        ctx.beginPath();
        ctx.moveTo(gridCenterX + u * topHalfW, gridTopY);
        ctx.lineTo(gridCenterX + u * botHalfW, gridBotY);
        ctx.stroke();
      }

      // Centrum op het perspectiefvlak
      const spotX = gridCenterX;
      const spotY = (gridTopY + gridBotY) * 0.52;
      const refRx = Math.min(W * 0.068, 36);
      const refRy = refRx * 0.44;

      if (!isPolarNight && elevDeg > 0.5) {
        const sinA = Math.sin(elevRad);
        const spreadMult = 1 / sinA;
        const maxEllRx = Math.min(W * 0.36, botHalfW * 0.86);
        const ellRx = Math.min(refRx * spreadMult, maxEllRx);
        const ellRy = refRy;

        // Lichtbundel vanaf boven/rechts op de randen van de ellips
        const beamH = spotY + 24;
        const dxTop = Math.cos(elevRad) / Math.max(0.18, sinA) * (beamH * 0.55);
        const clampedDx = Math.min(dxTop, W * 0.62);

        const leftBaseX = spotX - ellRx;
        const rightBaseX = spotX + ellRx;
        const topLeftX = leftBaseX + clampedDx;
        const topRightX = rightBaseX + clampedDx;
        const topY = -6;

        // Vulling van de bundel (transparant goud-geel)
        const beamGrad = ctx.createLinearGradient(spotX + clampedDx * 0.5, topY, spotX, spotY);
        beamGrad.addColorStop(0, 'rgba(246, 214, 96, 0.24)');
        beamGrad.addColorStop(1, 'rgba(235, 168, 56, 0.14)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(topLeftX, topY);
        ctx.lineTo(topRightX, topY);
        ctx.lineTo(rightBaseX, spotY);
        ctx.lineTo(leftBaseX, spotY);
        ctx.closePath();
        ctx.fill();

        // Interne parallelle lichtstralen
        ctx.strokeStyle = 'rgba(250, 224, 118, 0.32)';
        ctx.lineWidth = 1;
        for (let k = 1; k <= 5; k++) {
          const f = k / 6;
          ctx.beginPath();
          ctx.moveTo(topLeftX + (topRightX - topLeftX) * f, topY);
          ctx.lineTo(leftBaseX + (rightBaseX - leftBaseX) * f, spotY);
          ctx.stroke();
        }

        // Buitenste randen van de bundel
        ctx.strokeStyle = 'rgba(250, 220, 108, 0.78)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(topLeftX, topY);
        ctx.lineTo(leftBaseX, spotY);
        ctx.moveTo(topRightX, topY);
        ctx.lineTo(rightBaseX, spotY);
        ctx.stroke();

        // Verlichte ellips op de grond (hoe schuiner, hoe breder en minder intens)
        const intensity = 0.24 + 0.56 * sinA;
        const ellGrad = ctx.createRadialGradient(spotX, spotY, 2, spotX, spotY, ellRx);
        ellGrad.addColorStop(0, 'rgba(255, 222, 106, ' + intensity.toFixed(2) + ')');
        ellGrad.addColorStop(0.68, 'rgba(234, 150, 48, ' + (intensity * 0.55).toFixed(2) + ')');
        ellGrad.addColorStop(1, 'rgba(220, 116, 36, 0.18)');
        ctx.fillStyle = ellGrad;
        ctx.beginPath();
        ctx.ellipse(spotX, spotY, ellRx, ellRy, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = elevDeg >= 82 ? '#F6D35B' : '#E28430';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(spotX, spotY, ellRx, ellRy, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.font = '500 11.4px "IBM Plex Sans", sans-serif';
        ctx.fillStyle = '#E8DEC9';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Poolnacht — zonnestralen bereiken dit oppervlak niet', spotX, spotY);
      }

      // Gestippelde 90° referentiecirkel altijd zichtbaar ter vergelijking
      ctx.strokeStyle = 'rgba(246, 244, 238, 0.62)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.ellipse(spotX, spotY, refRx, refRy, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Legenda onderin links
      ctx.font = '400 10.2px "IBM Plex Mono", monospace';
      ctx.fillStyle = 'rgba(232, 222, 201, 0.80)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('--- Referentie 90° (1,0× oppervlak = 100%)', 12, H - 7);
      ctx.restore();
    }

    function draw() {
      const metrics = DATA.getObserverMetrics(currentDay, currentLat);
      if (mode === 'spread') {
        drawSpreadMode(metrics);
      } else {
        drawAngleMode(metrics);
      }
    }

    function setState(patch) {
      if (patch.mode) mode = patch.mode;
      if (patch.day != null) currentDay = DATA.wrapDay(patch.day);
      if (patch.lat != null) currentLat = DATA.clamp(patch.lat, -90, 90);
      draw();
    }

    function render(dt) {
      animTime += dt;
      draw();
    }

    resize();

    return {
      setState: setState,
      resize: resize,
      render: render
    };
  }

  return { createSurfaceCanvas: createSurfaceCanvas };
})();
