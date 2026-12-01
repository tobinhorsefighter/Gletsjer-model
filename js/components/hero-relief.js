/* ==========================================================================
   GeoAtlas — Hero Topographic Relief Backdrop & Subtle Parallax
   ========================================================================== */

window.GeoHeroRelief = (function () {
  'use strict';

  function init() {
    const stage = document.getElementById('hero-relief-stage');
    const hero = document.getElementById('hero-section');
    if (!stage || !hero) return;

    const baseLayer = stage.querySelector('.relief-layer-base');
    const contourLayer = stage.querySelector('.relief-layer-contours');
    const graticuleLayer = stage.querySelector('.relief-layer-graticule');

    // Layer 1: Subtle shaded landmass relief silhouette on the right half
    baseLayer.innerHTML = `
      <svg viewBox="0 0 1440 620" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g fill="none">
          <path d="M740,560 C820,460 890,340 1005,275 C1110,215 1190,140 1320,95 L1460,65 L1460,640 L680,640 Z"
                fill="#EAE4D6" opacity="0.72" />
          <path d="M845,590 C920,490 980,390 1095,320 C1195,258 1285,195 1445,155 L1460,640 L810,640 Z"
                fill="#E0D9C7" opacity="0.65" />
          <path d="M980,610 C1050,515 1125,435 1230,375 C1310,330 1385,290 1460,265 L1460,640 Z"
                fill="#D5CCB7" opacity="0.52" />
        </g>
      </svg>
    `;

    // Layer 2: Precision cartographic elevation contours (isolines)
    const contourPaths = [];
    const centers = [
      { cx: 1120, cy: 270, rx: 320, ry: 175, count: 9, rot: -14 },
      { cx: 1290, cy: 430, rx: 240, ry: 135, count: 7, rot: -8 },
      { cx: 880, cy: 495, rx: 210, ry: 115, count: 6, rot: 12 }
    ];

    centers.forEach((c) => {
      for (let i = 0; i < c.count; i++) {
        const s = 1 - i * 0.1;
        const rx = c.rx * s;
        const ry = c.ry * s;
        // Organic geological contour polygon via smooth cubic loop
        const pts = [];
        const n = 20;
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2;
          const wobble = 1 + Math.sin(a * 3 + i * 0.7) * 0.11 + Math.cos(a * 5 - i * 0.4) * 0.05;
          const x = c.cx + Math.cos(a) * rx * wobble;
          const y = c.cy + Math.sin(a) * ry * wobble;
          pts.push([x, y]);
        }
        let d = `M ${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
        for (let k = 0; k < n; k++) {
          const p1 = pts[k];
          const p2 = pts[(k + 1) % n];
          const mx = ((p1[0] + p2[0]) / 2).toFixed(1);
          const my = ((p1[1] + p2[1]) / 2).toFixed(1);
          d += ` Q ${p1[0].toFixed(1)},${p1[1].toFixed(1)} ${mx},${my}`;
        }
        d += ' Z';
        const isIndex = i % 3 === 0;
        contourPaths.push(
          `<path d="${d}" fill="none" stroke="${isIndex ? '#122634' : '#214037'}" ` +
          `stroke-width="${isIndex ? '1.1' : '0.7'}" opacity="${isIndex ? '0.16' : '0.11'}" ` +
          `transform="rotate(${c.rot} ${c.cx} ${c.cy})" />`
        );
      }
    });

    contourLayer.innerHTML = `
      <svg viewBox="0 0 1440 620" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        ${contourPaths.join('')}
        <!-- Subtle elevation markers like a geological survey map -->
        <g font-family="IBM Plex Mono, monospace" font-size="10" fill="#122634" opacity="0.32">
          <text x="1102" y="274">+ 2.480 m</text>
          <text x="1265" y="434">+ 1.840 m</text>
          <text x="862" y="499">+ 920 m</text>
        </g>
      </svg>
    `;

    // Layer 3: Fine atlas graticule grid
    const gridLines = [];
    for (let x = 120; x < 1440; x += 160) {
      gridLines.push(`<line x1="${x}" y1="0" x2="${x}" y2="620" />`);
    }
    for (let y = 100; y < 620; y += 120) {
      gridLines.push(`<line x1="0" y1="${y}" x2="1440" y2="${y}" />`);
    }
    graticuleLayer.innerHTML = `
      <svg viewBox="0 0 1440 620" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g stroke="#122634" stroke-width="0.65" opacity="0.065">
          ${gridLines.join('')}
        </g>
      </svg>
    `;

    // Subtle pointer + scroll parallax (strictly restrained, respects reduced motion)
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const layers = stage.querySelectorAll('.relief-layer');
    let pointerX = 0;
    let pointerY = 0;
    let scrollOffset = 0;

    function applyTransforms() {
      layers.forEach((layer) => {
        const depth = parseFloat(layer.dataset.parallax || '0.3');
        const tx = pointerX * depth * 12;
        const ty = pointerY * depth * 8 + scrollOffset * depth * 0.14;
        layer.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      });
    }

    hero.addEventListener('pointermove', (e) => {
      const rect = hero.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * -1;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * -1;
      applyTransforms();
    });

    hero.addEventListener('pointerleave', () => {
      pointerX = 0;
      pointerY = 0;
      applyTransforms();
    });

    window.addEventListener('scroll', () => {
      const rect = hero.getBoundingClientRect();
      if (rect.bottom > 0) {
        scrollOffset = Math.min(140, Math.max(0, -rect.top));
        applyTransforms();
      }
    }, { passive: true });
  }

  return { init };
})();
