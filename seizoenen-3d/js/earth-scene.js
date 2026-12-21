/* ==========================================================================
   Zon, Aarde & Seizoenen 3D — Rechtsboven: 3D Aardbol + 2D Breedtecirkels,
   Waarnemer (12:00 zonnetijd) & Invalshoek (Bundel A vs. B)
   ========================================================================== */

window.SEIZOENEN_EARTH_SCENE = (function () {
  'use strict';

  const DATA = window.SEIZOENEN_DATA;
  const TEX = window.SEIZOENEN_TEXTURES;

  const SPECIAL_CIRCLES = [
    { lat: 66.56, labelSide: 'noordpoolcirkel 66,5° NB', labelSun: 'noordpoolcirkel', color: '#7cc4e8', dashed: true },
    { lat: 23.44, labelSide: 'kreeftskeerkring 23,5° NB', labelSun: 'kreeftskeerkring', color: '#e6c567', dashed: true },
    { lat: 0,     labelSide: 'evenaar 0°',               labelSun: 'evenaar 0°',       color: '#73d4be', dashed: false },
    { lat: -23.44, labelSide: 'steenbokkeerkring 23,5° ZB', labelSun: 'steenbokkeerkring', color: '#e6c567', dashed: true },
    { lat: -66.56, labelSide: 'zuidpoolcirkel 66,5° ZB',  labelSun: 'zuidpoolcirkel',  color: '#7cc4e8', dashed: true }
  ];

  function createEarthScene(opts) {
    const webglCanvas = opts.webglCanvas;
    const overlayCanvas = opts.overlayCanvas;
    const frameEl = opts.frameEl;
    const earthTextures = opts.earthTextures;
    const onLatChange = opts.onLatChange || function () {};

    const renderer = new THREE.WebGLRenderer({
      canvas: webglCanvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1722);

    const camera = new THREE.OrthographicCamera(-2, 2, 1, -1, 0.1, 30);

    const earthMat = TEX.createEarthDayNightMaterial(earthTextures, {
      cloudOpacity: 0.28,
      nightFloor: 0.18,
      twilightStrength: 0.62
    });
    const earthMesh = new THREE.Mesh(new THREE.SphereGeometry(1.0, 72, 52), earthMat);
    // Draai zodat Europa & Afrika mooi zichtbaar zijn op de zonbeschenen zijde
    earthMesh.rotation.y = -1.35;
    scene.add(earthMesh);

    const atmoMat = TEX.createAtmosphereRimMaterial(0.88);
    const atmoMesh = new THREE.Mesh(new THREE.SphereGeometry(1.095, 56, 38), atmoMat);
    scene.add(atmoMesh);

    const ctx = overlayCanvas.getContext('2d');

    let currentDay = 172;
    let currentLat = 52;
    let earthView = 'side'; // 'side' | 'sun'
    let showBeams = false;
    let showAtmosphere = true;
    let showLabels = true;
    let spinOffset = 0;

    // Layout geometrie gedeeld tussen WebGL OrthographicCamera en 2D Canvas overlay
    let layout = { W: 600, H: 260, cx: 330, cy: 130, R: 94 };

    function computeLayout() {
      const W = frameEl.clientWidth || 600;
      const H = frameEl.clientHeight || 260;
      const R = Math.max(48, Math.min(H * 0.335, W * 0.232));
      // Centreer de aarde licht rechts zodat links plek is voor de breedtelabels
      // en rechts genoeg ruimte blijft voor de zonnestralen / Bundel A & B
      const cx = W * 0.56;
      const cy = H * 0.505;
      layout = { W: W, H: H, cx: cx, cy: cy, R: R };

      renderer.setSize(W, H, false);
      camera.left = -cx / R;
      camera.right = (W - cx) / R;
      camera.top = cy / R;
      camera.bottom = -(H - cy) / R;
      camera.updateProjectionMatrix();

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      overlayCanvas.width = Math.round(W * dpr);
      overlayCanvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function updateCameraAndLights() {
      const astro = DATA.getSolarAstronomy(currentDay);
      const declRad = astro.declRad;

      atmoMesh.visible = showAtmosphere;

      if (earthView === 'side') {
        camera.position.set(0, 0, 6);
        camera.up.set(0, 1, 0);
        camera.lookAt(0, 0, 0);

        // Zonlicht komt van rechts onder declinatiehoek delta
        const sunDir = new THREE.Vector3(Math.cos(declRad), Math.sin(declRad), 0).normalize();
        earthMat.uniforms.uSunDir.value.copy(sunDir);
        atmoMat.uniforms.uSunDir.value.copy(sunDir);
        earthMesh.rotation.y = -0.35 + spinOffset;
      } else {
        // Aanzicht vanaf de zon: camera en licht op exact dezelfde richting
        const sunDir = new THREE.Vector3(0, Math.sin(declRad), Math.cos(declRad)).normalize();
        camera.position.copy(sunDir).multiplyScalar(6);
        camera.up.set(0, 1, 0);
        camera.lookAt(0, 0, 0);

        earthMat.uniforms.uSunDir.value.copy(sunDir);
        atmoMat.uniforms.uSunDir.value.copy(sunDir);
        // Europa en Afrika recht vooruit richting de zon
        earthMesh.rotation.y = -1.82 + spinOffset * 0.45;
      }
    }

    // =======================================================================
    // 2D OVERLAY TEKENFUNCTIES
    // =======================================================================

    function drawArrow(x1, y1, x2, y2, color, lineWidth, headLen) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      if (len < 4) return;
      const ang = Math.atan2(dy, dx);
      const hl = headLen || 8;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = lineWidth || 1.7;
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2 - Math.cos(ang) * (hl * 0.65), y2 - Math.sin(ang) * (hl * 0.65));
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - hl * Math.cos(ang - 0.44), y2 - hl * Math.sin(ang - 0.44));
      ctx.lineTo(x2 - hl * Math.cos(ang + 0.44), y2 - hl * Math.sin(ang + 0.44));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Snijpunt van straal P0 + t*D (t>=0) met cirkel rond (cx,cy) met straal rad (kleinste t >= 0)
    function rayCircleHit(p0x, p0y, dx, dy, cx, cy, rad) {
      const ox = p0x - cx;
      const oy = p0y - cy;
      const b = 2 * (ox * dx + oy * dy);
      const c = ox * ox + oy * oy - rad * rad;
      const disc = b * b - 4 * c;
      if (disc < 0) return null;
      const sq = Math.sqrt(disc);
      const t1 = (-b - sq) * 0.5;
      const t2 = (-b + sq) * 0.5;
      if (t1 >= 0) return t1;
      if (t2 >= 0) return t2;
      return null;
    }

    // Teken één lichtbundel (A of B) met atmosferisch traject en verlicht aardoppervlak
    function drawLightBeam(targetLatDeg, declRad, colors, halfW) {
      const cx = layout.cx;
      const cy = layout.cy;
      const R = layout.R;
      const Ratm = R * 1.115;

      // Richtingsvector van zon -> aarde in schermcoördinaten (+y is omlaag)
      const dirX = -Math.cos(declRad);
      const dirY = Math.sin(declRad);
      // Loodrechte vector op de bundel
      const perpX = -dirY;
      const perpY = dirX;

      // Doelpunt op het aardoppervlak (zonbeschenen rechterrand)
      const tRad = targetLatDeg * DATA.DEG2RAD;
      const hitCenterX = cx + R * Math.cos(tRad);
      const hitCenterY = cy - R * Math.sin(tRad);

      // Startpunt ver buiten de atmosfeer langs -dir (richting de zon)
      const startDist = Math.max(layout.W * 0.42, R * 1.85);
      const startX = hitCenterX - dirX * startDist;
      const startY = hitCenterY - dirY * startDist;

      // Twee parallelle randstralen van de bundel
      const topStartX = startX + perpX * halfW;
      const topStartY = startY + perpY * halfW;
      const botStartX = startX - perpX * halfW;
      const botStartY = startY - perpY * halfW;

      const tAtmTop = rayCircleHit(topStartX, topStartY, dirX, dirY, cx, cy, Ratm);
      const tAtmBot = rayCircleHit(botStartX, botStartY, dirX, dirY, cx, cy, Ratm);
      let tSurfTop = rayCircleHit(topStartX, topStartY, dirX, dirY, cx, cy, R);
      let tSurfBot = rayCircleHit(botStartX, botStartY, dirX, dirY, cx, cy, R);

      // Vang zeer scherende randstralen netjes op bij de raaklijn van de bol
      const tCenter = startDist;
      if (tSurfTop == null) tSurfTop = tCenter + R * 0.25;
      if (tSurfBot == null) tSurfBot = tCenter + R * 0.25;

      const surfTopX = topStartX + dirX * tSurfTop;
      const surfTopY = topStartY + dirY * tSurfTop;
      const surfBotX = botStartX + dirX * tSurfBot;
      const surfBotY = botStartY + dirY * tSurfBot;

      // 1) Buitenste bundel in de ruimte
      ctx.save();
      ctx.fillStyle = colors.outerFill;
      ctx.strokeStyle = colors.outerStroke;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(topStartX, topStartY);
      ctx.lineTo(surfTopX, surfTopY);
      ctx.lineTo(surfBotX, surfBotY);
      ctx.lineTo(botStartX, botStartY);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(topStartX, topStartY);
      ctx.lineTo(surfTopX, surfTopY);
      ctx.moveTo(botStartX, botStartY);
      ctx.lineTo(surfBotX, surfBotY);
      ctx.stroke();

      // 2) Geaccentueerd traject DOOR DE ATMOSFEER (visueel veel langer bij Bundel B!)
      if (showAtmosphere && tAtmTop != null && tAtmBot != null) {
        const atmTopX = topStartX + dirX * tAtmTop;
        const atmTopY = topStartY + dirY * tAtmTop;
        const atmBotX = botStartX + dirX * tAtmBot;
        const atmBotY = botStartY + dirY * tAtmBot;

        ctx.fillStyle = colors.atmFill;
        ctx.beginPath();
        ctx.moveTo(atmTopX, atmTopY);
        ctx.lineTo(surfTopX, surfTopY);
        ctx.lineTo(surfBotX, surfBotY);
        ctx.lineTo(atmBotX, atmBotY);
        ctx.closePath();
        ctx.fill();
      }

      // 3) Geaccentueerde boog op het aardoppervlak (toont de spreiding!)
      const ang1 = Math.atan2(surfTopY - cy, surfTopX - cx);
      const ang2 = Math.atan2(surfBotY - cy, surfBotX - cx);
      let dAng = ang2 - ang1;
      while (dAng > Math.PI) dAng -= Math.PI * 2;
      while (dAng < -Math.PI) dAng += Math.PI * 2;

      ctx.strokeStyle = colors.surfaceArc;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, R + 1, ang1, ang1 + dAng, dAng < 0);
      ctx.stroke();

      // 4) Richtingspijl midden in de bundel
      const midStart = startDist * 0.42;
      const midEnd = startDist * 0.72;
      drawArrow(
        startX + dirX * midStart,
        startY + dirY * midStart,
        startX + dirX * midEnd,
        startY + dirY * midEnd,
        colors.arrow,
        1.7,
        7
      );
      ctx.restore();
    }

    // Teken klein wit waarnemer-poppetje loodrecht op het aardoppervlak
    function drawObserverFigure(px, py, angleRad, dimmed) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angleRad);
      ctx.globalAlpha = dimmed ? 0.42 : 1.0;

      // Subtiele donkere omtrek voor leesbaarheid tegen wolken/ijs
      ctx.strokeStyle = 'rgba(11, 23, 34, 0.85)';
      ctx.lineWidth = 4.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -1); ctx.lineTo(0, -10);
      ctx.moveTo(-4, -7); ctx.lineTo(4, -7);
      ctx.moveTo(0, -1); ctx.lineTo(-3.2, 4);
      ctx.moveTo(0, -1); ctx.lineTo(3.2, 4);
      ctx.stroke();

      // Wit figuurtje
      ctx.strokeStyle = '#FAF9F5';
      ctx.fillStyle = '#FAF9F5';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, -1); ctx.lineTo(0, -10);
      ctx.moveTo(-4, -7); ctx.lineTo(4, -7);
      ctx.moveTo(0, -1); ctx.lineTo(-3.2, 4);
      ctx.moveTo(0, -1); ctx.lineTo(3.2, 4);
      ctx.stroke();

      // Hoofd
      ctx.beginPath();
      ctx.arc(0, -13.5, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(11, 23, 34, 0.75)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.restore();
    }

    function drawSubsolarDot(x, y) {
      ctx.save();
      const grad = ctx.createRadialGradient(x, y, 1, x, y, 11);
      grad.addColorStop(0, 'rgba(255, 235, 130, 1)');
      grad.addColorStop(0.45, 'rgba(244, 198, 72, 0.75)');
      grad.addColorStop(1, 'rgba(244, 198, 72, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFE985';
      ctx.strokeStyle = '#8C5E10';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    function drawSideViewOverlay(declRad) {
      const cx = layout.cx;
      const cy = layout.cy;
      const R = layout.R;

      // Subtiele atmosfeer-schil als cirkel wanneer actief
      if (showAtmosphere) {
        const Ratm = R * 1.115;
        ctx.save();
        const atmGrad = ctx.createRadialGradient(cx, cy, R * 0.97, cx, cy, Ratm);
        atmGrad.addColorStop(0, 'rgba(92, 178, 240, 0.04)');
        atmGrad.addColorStop(0.65, 'rgba(92, 178, 240, 0.16)');
        atmGrad.addColorStop(1, 'rgba(92, 178, 240, 0.28)');
        ctx.fillStyle = atmGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, Ratm, 0, Math.PI * 2);
        ctx.arc(cx, cy, R, 0, Math.PI * 2, true);
        ctx.fill();

        ctx.strokeStyle = 'rgba(126, 200, 248, 0.36)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.arc(cx, cy, Ratm, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Verticale aardas (kleine uiteinden bij Noord- en Zuidpool)
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 236, 240, 0.62)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy - R - 10);
      ctx.lineTo(cx, cy - R);
      ctx.moveTo(cx, cy + R);
      ctx.lineTo(cx, cy + R + 10);
      ctx.stroke();
      ctx.restore();

      // 5 bijzondere breedtecirkels + labels links
      SPECIAL_CIRCLES.forEach(function (sc) {
        const rad = sc.lat * DATA.DEG2RAD;
        const y = cy - R * Math.sin(rad);
        const halfChord = R * Math.cos(rad);

        ctx.save();
        ctx.strokeStyle = sc.color;
        ctx.globalAlpha = sc.dashed ? 0.62 : 0.78;
        ctx.lineWidth = sc.dashed ? 1.1 : 1.3;
        if (sc.dashed) ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(cx - halfChord, y);
        ctx.lineTo(cx + halfChord, y);
        ctx.stroke();
        ctx.restore();

        if (showLabels) {
          ctx.save();
          ctx.font = '500 10.6px "IBM Plex Sans", sans-serif';
          ctx.fillStyle = sc.color;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          const labelX = cx - R - 14;
          ctx.fillText(sc.labelSide, labelX, y);

          // Fijn hulplijntje van label naar breedtecirkel
          ctx.strokeStyle = sc.color;
          ctx.globalAlpha = 0.32;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(labelX + 4, y);
          ctx.lineTo(cx - halfChord - 2, y);
          ctx.stroke();
          ctx.restore();
        }
      });

      if (showLabels) {
        ctx.save();
        ctx.font = '500 10.6px "IBM Plex Sans", sans-serif';
        ctx.fillStyle = 'rgba(236, 232, 221, 0.88)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('noordpool', cx, cy - R - 12);
        ctx.textBaseline = 'top';
        ctx.fillText('zuidpool', cx, cy + R + 12);
        ctx.restore();
      }

      // Rode breedtecirkel van de waarnemer
      const obsRad = currentLat * DATA.DEG2RAD;
      const obsY = cy - R * Math.sin(obsRad);
      const obsHalf = R * Math.cos(obsRad);
      ctx.save();
      ctx.strokeStyle = '#DF5645';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - obsHalf, obsY);
      ctx.lineTo(cx + obsHalf, obsY);
      ctx.stroke();
      ctx.restore();

      // Zonnestralen óf Bundel A vs. B
      if (showBeams) {
        const declDeg = declRad * DATA.RAD2DEG;
        // Bundel A: subsolair (90°)
        drawLightBeam(declDeg, declRad, {
          outerFill: 'rgba(244, 212, 92, 0.25)',
          outerStroke: 'rgba(244, 212, 92, 0.72)',
          atmFill: 'rgba(248, 222, 110, 0.52)',
          surfaceArc: '#F5D358',
          arrow: '#FCE181'
        }, 5.6);

        // Bundel B: vaste hoge breedte (60° NB)
        drawLightBeam(60, declRad, {
          outerFill: 'rgba(226, 128, 62, 0.26)',
          outerStroke: 'rgba(232, 134, 68, 0.78)',
          atmFill: 'rgba(236, 118, 48, 0.62)',
          surfaceArc: '#EA7434',
          arrow: '#F59B56'
        }, 5.6);
      } else {
        // 4 parallelle zonnestralen van rechts
        const dirX = -Math.cos(declRad);
        const dirY = Math.sin(declRad);
        const perpX = -dirY;
        const perpY = dirX;
        const rayStart = R * 1.92;
        const rayEnd = R * 1.24;

        [-0.56, -0.19, 0.19, 0.56].forEach(function (frac) {
          const offset = frac * R;
          const x1 = cx + perpX * offset - dirX * rayStart;
          const y1 = cy + perpY * offset - dirY * rayStart;
          const x2 = cx + perpX * offset - dirX * rayEnd;
          const y2 = cy + perpY * offset - dirY * rayEnd;
          drawArrow(x1, y1, x2, y2, '#F2CF5E', 1.65, 7);
        });
      }

      // Loodrechte zonnestand (gele stip op de rand)
      const subX = cx + R * Math.cos(declRad);
      const subY = cy - R * Math.sin(declRad);
      drawSubsolarDot(subX, subY);

      // Waarnemer-poppetje op de rechter (middag) rand van de rode breedtecirkel
      const obsX = cx + obsHalf;
      // Radiaal naar buiten wijzend vanaf het aardmiddelpunt
      const radialAngle = Math.atan2(obsY - cy, obsX - cx) + Math.PI * 0.5;
      drawObserverFigure(obsX, obsY, radialAngle, false);
    }

    function drawSunViewOverlay(declRad) {
      const cx = layout.cx;
      const cy = layout.cy;
      const R = layout.R;
      const cosD = Math.cos(declRad);
      const sinD = Math.sin(declRad);

      if (showAtmosphere) {
        const Ratm = R * 1.095;
        ctx.save();
        ctx.strokeStyle = 'rgba(126, 200, 248, 0.32)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.arc(cx, cy, Ratm, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Helper: projecteer breedtecirkel in camera-ruimte vanaf de zon
      function drawProjectedCircle(latDeg, color, lineWidth, dashed, alpha) {
        const phi = latDeg * DATA.DEG2RAD;
        const cosP = Math.cos(phi);
        const sinP = Math.sin(phi);

        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.globalAlpha = alpha;
        if (dashed) ctx.setLineDash([4, 3]);

        let penDown = false;
        let leftmost = null;
        const steps = 120;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const theta = -Math.PI + (i / steps) * Math.PI * 2;
          const xCam = cosP * Math.sin(theta);
          const yCam = sinP * cosD - cosP * Math.cos(theta) * sinD;
          const zCam = sinP * sinD + cosP * Math.cos(theta) * cosD;

          if (zCam >= -0.01) {
            const sx = cx + xCam * R;
            const sy = cy - yCam * R;
            if (!penDown) {
              ctx.moveTo(sx, sy);
              penDown = true;
            } else {
              ctx.lineTo(sx, sy);
            }
            if (!leftmost || sx < leftmost.x) {
              leftmost = { x: sx, y: sy };
            }
          } else {
            penDown = false;
          }
        }
        ctx.stroke();
        ctx.restore();
        return leftmost;
      }

      // Verzamel linker labels om overlap (met elkaar en met de onderste breedte-badge) te voorkomen
      const leftLabels = [];
      const rightLabels = [];

      SPECIAL_CIRCLES.forEach(function (sc) {
        const leftmost = drawProjectedCircle(sc.lat, sc.color, sc.dashed ? 1.15 : 1.35, sc.dashed, sc.dashed ? 0.68 : 0.82);
        if (showLabels && leftmost) {
          if (leftmost.y > layout.H - 46) {
            // Plaats laaggelegen zuidpoolcirkel rechts van de aarde zodat hij vrij blijft van de badge linksonder
            const rightmostX = cx + (cx - leftmost.x);
            rightLabels.push({ text: sc.labelSun, color: sc.color, ax: rightmostX, ay: leftmost.y, y: leftmost.y });
          } else {
            leftLabels.push({ text: sc.labelSun, color: sc.color, ax: leftmost.x, ay: leftmost.y, y: leftmost.y });
          }
        }
      });

      // Pool-stippen en labels als ze op de zonbeschenen zijde liggen
      const npZ = sinD;
      const spZ = -sinD;
      if (npZ >= -0.02) {
        const npY = cy - cosD * R;
        ctx.save();
        ctx.fillStyle = '#93D2E8';
        ctx.beginPath();
        ctx.arc(cx, npY, 3.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (showLabels) {
          leftLabels.push({ text: 'noordpool', color: '#93D2E8', ax: cx - 4, ay: npY, y: npY });
        }
      }
      if (spZ >= -0.02) {
        const spY = cy + cosD * R;
        ctx.save();
        ctx.fillStyle = '#93D2E8';
        ctx.beginPath();
        ctx.arc(cx, spY, 3.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (showLabels) {
          if (spY > layout.H - 46) {
            rightLabels.push({ text: 'zuidpool', color: '#93D2E8', ax: cx + 4, ay: spY, y: spY });
          } else {
            leftLabels.push({ text: 'zuidpool', color: '#93D2E8', ax: cx - 4, ay: spY, y: spY });
          }
        }
      }

      if (showLabels) {
        // 1D anti-overlap voor linker labels
        leftLabels.sort(function (a, b) { return a.y - b.y; });
        const minGap = 15;
        const topLimit = 22;
        const botLimit = layout.H - 46;
        for (let pass = 0; pass < 4; pass++) {
          for (let i = 1; i < leftLabels.length; i++) {
            const diff = leftLabels[i].y - leftLabels[i - 1].y;
            if (diff < minGap) {
              const push = (minGap - diff) * 0.52;
              leftLabels[i - 1].y -= push;
              leftLabels[i].y += push;
            }
          }
          for (let i = 0; i < leftLabels.length; i++) {
            leftLabels[i].y = DATA.clamp(leftLabels[i].y, topLimit, botLimit);
          }
        }

        const labelXLeft = cx - R - 14;
        leftLabels.forEach(function (lb) {
          ctx.save();
          ctx.font = '500 10.5px "IBM Plex Sans", sans-serif';
          ctx.fillStyle = lb.color;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(lb.text, labelXLeft, lb.y);

          ctx.strokeStyle = lb.color;
          ctx.globalAlpha = 0.30;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(labelXLeft + 4, lb.y);
          ctx.lineTo(lb.ax - 2, lb.ay);
          ctx.stroke();
          ctx.restore();
        });

        const labelXRight = cx + R + 14;
        rightLabels.sort(function (a, b) { return a.y - b.y; });
        for (let i = 1; i < rightLabels.length; i++) {
          if (rightLabels[i].y - rightLabels[i - 1].y < minGap) {
            rightLabels[i].y = rightLabels[i - 1].y + minGap;
          }
        }
        rightLabels.forEach(function (lb) {
          ctx.save();
          ctx.font = '500 10.5px "IBM Plex Sans", sans-serif';
          ctx.fillStyle = lb.color;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(lb.text, labelXRight, DATA.clamp(lb.y, topLimit, layout.H - 14));

          ctx.strokeStyle = lb.color;
          ctx.globalAlpha = 0.30;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(labelXRight - 4, DATA.clamp(lb.y, topLimit, layout.H - 14));
          ctx.lineTo(lb.ax + 2, lb.ay);
          ctx.stroke();
          ctx.restore();
        });
      }

      // Rode breedtecirkel van de waarnemer
      drawProjectedCircle(currentLat, '#DF5645', 2.3, false, 0.96);

      // Loodrechte zonnestand (precies in het midden van de dagzijde!)
      drawSubsolarDot(cx, cy);

      // Waarnemer op de middagmeridiaan (theta = 0)
      const diffRad = currentLat * DATA.DEG2RAD - declRad;
      const obsY = cy - Math.sin(diffRad) * R;
      const obsVisible = Math.cos(diffRad) >= 0;
      drawObserverFigure(cx, obsY, 0, !obsVisible);
    }

    function drawOverlay() {
      ctx.clearRect(0, 0, layout.W, layout.H);
      const astro = DATA.getSolarAstronomy(currentDay);
      if (earthView === 'side') {
        drawSideViewOverlay(astro.declRad);
      } else {
        drawSunViewOverlay(astro.declRad);
      }
    }

    // =======================================================================
    // INTERACTIEF SLEPEN VAN DE WAARNEMER / RODE BREEDTECIRKEL
    // =======================================================================
    let isDraggingLat = false;

    function updateLatFromPointer(clientY) {
      const rect = overlayCanvas.getBoundingClientRect();
      const py = clientY - rect.top;
      const normY = DATA.clamp((layout.cy - py) / layout.R, -1, 1);

      let newLat;
      if (earthView === 'side') {
        newLat = Math.asin(normY) * DATA.RAD2DEG;
      } else {
        const declDeg = DATA.getSolarAstronomy(currentDay).declDeg;
        newLat = DATA.clamp(declDeg + Math.asin(normY) * DATA.RAD2DEG, -90, 90);
      }
      // Rond op 0,5° af voor strakke leesbaarheid
      newLat = Math.round(newLat * 2) / 2;
      onLatChange(DATA.clamp(newLat, -90, 90));
    }

    overlayCanvas.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      isDraggingLat = true;
      updateLatFromPointer(e.clientY);
      try { overlayCanvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    overlayCanvas.addEventListener('pointermove', function (e) {
      if (!isDraggingLat) return;
      updateLatFromPointer(e.clientY);
    });

    function endLatDrag(e) {
      if (!isDraggingLat) return;
      isDraggingLat = false;
      try { overlayCanvas.releasePointerCapture(e.pointerId); } catch (_) {}
    }

    overlayCanvas.addEventListener('pointerup', endLatDrag);
    overlayCanvas.addEventListener('pointercancel', endLatDrag);

    // =======================================================================
    // PUBLIC API
    // =======================================================================
    function setState(patch) {
      let needLayout = false;
      if (patch.day != null) currentDay = DATA.wrapDay(patch.day);
      if (patch.lat != null) currentLat = DATA.clamp(patch.lat, -90, 90);
      if (patch.earthView && patch.earthView !== earthView) {
        earthView = patch.earthView;
        frameEl.classList.toggle('is-sunview', earthView === 'sun');
        needLayout = true;
      }
      if (patch.showBeams != null) showBeams = Boolean(patch.showBeams);
      if (patch.showAtmosphere != null) showAtmosphere = Boolean(patch.showAtmosphere);
      if (patch.showLabels != null) showLabels = Boolean(patch.showLabels);

      if (needLayout) computeLayout();
      updateCameraAndLights();
      drawOverlay();
    }

    function render(dt, isPlaying) {
      if (isPlaying) {
        spinOffset += dt * 0.45;
      }
      updateCameraAndLights();
      renderer.render(scene, camera);
      drawOverlay();
    }

    computeLayout();
    updateCameraAndLights();
    drawOverlay();

    return {
      setState: setState,
      resize: function () {
        computeLayout();
        updateCameraAndLights();
        drawOverlay();
      },
      render: render
    };
  }

  return { createEarthScene: createEarthScene };
})();
