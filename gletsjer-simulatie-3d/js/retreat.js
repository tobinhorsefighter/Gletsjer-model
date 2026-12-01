/* Climate Change Glacier Retreat & Future Outlook System (Section 7): 1850 - 2100 Timeline + Proglacial Lake */
window.GlacierSim = window.GlacierSim || {};

(function (GS) {
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  // Compute realistic Alpine glacier climate metrics for any year (1850..2100) and scenario ('moderate' | 'high')
  function evaluateClimateState(year, scenario) {
    const y = clamp(year, 1850, 2100);
    const isHigh = scenario === 'high';

    // Historical warming (1850 -> 2025) is shared; post-2025 diverges by climate scenario
    let tempC = 0;
    if (y <= 1950) {
      tempC = lerp(0.0, 0.35, (y - 1850) / 100);
    } else if (y <= 2025) {
      const t = (y - 1950) / 75;
      tempC = 0.35 + Math.pow(t, 1.65) * 1.05; // ~+1.4°C in Alps by 2025
    } else {
      const t = (y - 2025) / 75;
      if (isHigh) {
        tempC = 1.40 + Math.pow(t, 1.25) * 2.40; // ~+3.8°C Alpine warming by 2100
      } else {
        tempC = 1.40 + (1 - Math.pow(1 - t, 1.9)) * 0.45; // Stabilizes around +1.85°C
      }
    }

    // Glacier length normalized (1.0 in 1850 Little Ice Age max -> retreats up-valley)
    let lengthT;
    if (y <= 1950) {
      lengthT = lerp(1.0, 0.84, (y - 1850) / 100);
    } else if (y <= 2025) {
      const t = (y - 1950) / 75;
      lengthT = lerp(0.84, 0.54, Math.pow(t, 1.45));
    } else {
      const t = (y - 2025) / 75;
      if (isHigh) {
        lengthT = lerp(0.54, 0.04, Math.pow(t, 1.15)); // Almost total disappearance by 2100
      } else {
        lengthT = lerp(0.54, 0.32, 1 - Math.pow(1 - t, 1.6)); // Stabilizes in upper valley
      }
    }

    const lengthKm = lerp(0.6, 8.6, lengthT);
    const volumePct = Math.round(Math.pow(clamp(lengthT, 0, 1), 1.45) * 100);
    const snowlineY = lerp(31.5, isHigh ? 64.0 : 50.0, clamp(tempC / 3.8, 0, 1));
    // Snout Z position matching glacier.js
    const snoutZ = lerp(-48.0, 34.5, clamp(lengthT, 0, 1));
    // Lake grows as snout retreats behind the overdeepened basin (z < 28)
    const lakeFill = smoothstep(29, -4, snoutZ);

    let phaseLabel = 'Kleine IJstijd (Maximum)';
    if (y >= 2060 && isHigh) phaseLabel = 'Vrijwel ijsvrij hooggebergte';
    else if (y >= 2035) phaseLabel = 'Sterke terugtrekking & gletsjermeer';
    else if (y >= 1990) phaseLabel = 'Versnelde opwarming';
    else if (y >= 1920) phaseLabel = 'Geleidelijke terugtrekking';

    return {
      year: Math.round(y),
      scenario,
      tempC,
      lengthT,
      lengthKm,
      volumePct,
      snowlineY,
      snoutZ,
      lakeFill,
      phaseLabel
    };
  }

  function createRetreatSystem(scene, textures) {
    const group = new THREE.Group();
    group.visible = false;
    scene.add(group);

    const T = GS.Terrain;
    const erosionT = 1.0;

    // --- TURQUOISE PROGLACIAL LAKE (GLETSJERMEER) DAMMED BEHIND THE 1850 EINDMORENE ---
    // Spans the overdeepened U-dal basin from z ~ -4 to z ~ +36
    const lakeSegX = 28;
    const lakeSegZ = 44;
    const lakeGeo = new THREE.BufferGeometry();
    const lakeVerts = new Float32Array((lakeSegX + 1) * (lakeSegZ + 1) * 3);
    const lakeUvs = new Float32Array((lakeSegX + 1) * (lakeSegZ + 1) * 2);
    const lakeIndices = [];

    for (let iz = 0; iz <= lakeSegZ; iz++) {
      for (let ix = 0; ix <= lakeSegX; ix++) {
        const idx = iz * (lakeSegX + 1) + ix;
        lakeUvs[idx * 2] = (ix / lakeSegX) * 4;
        lakeUvs[idx * 2 + 1] = (iz / lakeSegZ) * 6;
      }
    }
    for (let iz = 0; iz < lakeSegZ; iz++) {
      for (let ix = 0; ix < lakeSegX; ix++) {
        const a = iz * (lakeSegX + 1) + ix;
        const b = a + 1;
        const c = a + (lakeSegX + 1);
        const d = c + 1;
        lakeIndices.push(a, c, b, b, c, d);
      }
    }
    lakeGeo.setAttribute('position', new THREE.BufferAttribute(lakeVerts, 3));
    lakeGeo.setAttribute('uv', new THREE.BufferAttribute(lakeUvs, 2));
    lakeGeo.setIndex(lakeIndices);

    const lakeTex = textures.waterMap.clone();
    lakeTex.needsUpdate = true;
    lakeTex.wrapS = THREE.RepeatWrapping;
    lakeTex.wrapT = THREE.RepeatWrapping;

    const lakeMat = new THREE.MeshStandardMaterial({
      map: lakeTex,
      color: 0x2dd4bf, // Classic glacial rock-flour turquoise!
      emissive: 0x0f5156,
      emissiveIntensity: 0.28,
      roughness: 0.12,
      metalness: 0.35,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide
    });
    const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
    lakeMesh.receiveShadow = true;
    group.add(lakeMesh);

    // Subtle 1850 Historical Glacier Maximum Boundary Marker Arc (dashed floating indicator line at 1850 snout)
    const arcPts = [];
    const snoutZ1850 = 34.5;
    const cx1850 = T.valleyCenterX(snoutZ1850);
    for (let i = 0; i <= 32; i++) {
      const a = lerp(-Math.PI * 0.48, Math.PI * 0.48, i / 32);
      const x = cx1850 + Math.sin(a) * 15.2;
      const z = snoutZ1850 + Math.cos(a) * 6.8;
      const y = T.getTerrainHeight(x, z, erosionT) + 3.6;
      arcPts.push(new THREE.Vector3(x, y, z));
    }
    const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPts);
    const arcLine = new THREE.Line(
      arcGeo,
      new THREE.LineDashedMaterial({ color: 0xfbbf24, dashSize: 1.5, gapSize: 0.9 })
    );
    arcLine.computeLineDistances();
    group.add(arcLine);

    let lastSnoutZ = 999;

    function updateLake(climate) {
      const showLake = climate.lakeFill > 0.03;
      lakeMesh.visible = showLake;
      arcLine.visible = climate.year > 1885;
      if (!showLake) return;

      if (Math.abs(climate.snoutZ - lastSnoutZ) < 0.08) return;
      lastSnoutZ = climate.snoutZ;

      const zBack = Math.max(-8.0, climate.snoutZ - 1.5);
      // Curved front boundary matching the exact horseshoe arc of the 1850 eindmorene
      // Eindmorene crest in moraines.js: center (snoutCX, 34.0), radiusX = 16.0, radiusZ = 8.2, ridge half-width ~4.1
      const moraineCenterZ = 34.0;
      const moraineCX = T.valleyCenterX(moraineCenterZ);
      const moraineRadiusX = 16.0;
      const moraineInnerRadiusZ = 7.8;

      // Lake water level sits snugly inside the glacially overdeepened U-trough basin behind the moraine dam
      const waterLevel = T.valleyFloorY(34, erosionT) + 2.15 * smoothstep(0.03, 0.65, climate.lakeFill);

      const pos = lakeGeo.attributes.position;
      const fillWidthScale = Math.sqrt(clamp(climate.lakeFill, 0.14, 1));
      for (let iz = 0; iz <= lakeSegZ; iz++) {
        const tz = iz / lakeSegZ;
        const backHalfW = 12.6 * fillWidthScale;
        const frontHalfW = 15.2 * fillWidthScale;
        const halfW = lerp(backHalfW, frontHalfW, smoothstep(0.15, 0.95, tz));

        for (let ix = 0; ix <= lakeSegX; ix++) {
          const ux = (ix / lakeSegX) * 2 - 1;
          // At the front edge (tz = 1), curve Z directly into the inner elliptical slope of the eindmorene!
          const ellipseRatio = clamp((ux * frontHalfW) / moraineRadiusX, -0.98, 0.98);
          const zFrontLocal = moraineCenterZ + Math.sqrt(Math.max(0, 1 - ellipseRatio * ellipseRatio)) * moraineInnerRadiusZ;
          const z = lerp(zBack, zFrontLocal, tz);
          const cx = lerp(T.valleyCenterX(z), moraineCX, tz * tz);
          const x = cx + ux * halfW;

          // Keep lake surface flat at waterLevel so it naturally meets the terrain & moraine slopes cleanly
          // Gently dip the very outer front rim slightly below moraine crest so water never spills over the rubble dam
          const frontRimDip = smoothstep(0.88, 1.0, tz) * 0.25;
          const y = waterLevel - frontRimDip;
          const idx = iz * (lakeSegX + 1) + ix;
          pos.setXYZ(idx, x, y, z);
        }
      }
      pos.needsUpdate = true;
      lakeGeo.computeVertexNormals();
    }

    function animate(dt, isPlaying) {
      if (!group.visible) return;
      if (isPlaying && lakeMesh.visible) {
        lakeTex.offset.y -= dt * 0.08;
        lakeTex.offset.x += dt * 0.03;
      }
    }

    return {
      group,
      setVisible(v) { group.visible = v; },
      updateLake,
      animate
    };
  }

  GS.Retreat = {
    evaluateClimateState,
    createRetreatSystem
  };
})(window.GlacierSim);
