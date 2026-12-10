/* ==========================================================================
   js/textures.js — Procedurele PBR-texturen voor Stroomgebied van de Rijn 3D:
   terrein-reliëf bump, geologische gesteentelagen, stromend water normal/bump
   en zachte deeltjestexturen voor sediment, wolken en rivierschuim.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.RiverNoise;

  function createTerrainBumpTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const nx = (x / size) * 8.0;
        const ny = (y / size) * 8.0;
        const n1 = N.fbm2D(nx, ny, 4) * 0.5 + 0.5;
        const n2 = N.noise2D(nx * 3.1 + 11.4, ny * 3.1 - 5.2) * 0.5 + 0.5;
        const v = Math.floor(N.clamp((n1 * 0.68 + n2 * 0.32) * 255, 0, 255));
        const idx = (y * size + x) * 4;
        data[idx] = v;
        data[idx + 1] = v;
        data[idx + 2] = v;
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(9, 6);
    tex.needsUpdate = true;
    return tex;
  }

  function createWaterBumpTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        // Langgerekte stromingsrimpels langs de rivier
        const wave1 = Math.sin((u * 10.0 + N.noise2D(u * 4, v * 4) * 0.45) * Math.PI * 2);
        const wave2 = Math.sin((v * 18.0 - u * 6.0) * Math.PI * 2) * 0.5;
        const micro = N.noise2D(u * 22.0 + 3.1, v * 22.0 + 7.4) * 0.4;
        const val = Math.floor(N.clamp((0.5 + (wave1 * 0.24 + wave2 * 0.16 + micro * 0.14)) * 255, 0, 255));
        const idx = (y * size + x) * 4;
        data[idx] = val;
        data[idx + 1] = val;
        data[idx + 2] = val;
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 3);
    tex.needsUpdate = true;
    return tex;
  }

  function createSoftParticleTexture() {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.72)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  function createCloudTexture() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    const blobs = [
      { x: 64, y: 66, r: 42, a: 0.45 },
      { x: 44, y: 70, r: 30, a: 0.38 },
      { x: 86, y: 68, r: 32, a: 0.38 },
      { x: 62, y: 50, r: 32, a: 0.34 }
    ];
    for (let i = 0; i < blobs.length; i++) {
      const b = blobs[i];
      const g = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, b.r);
      g.addColorStop(0, 'rgba(255,255,255,' + b.a + ')');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  global.RiverTextures = {
    createTerrainBumpTexture: createTerrainBumpTexture,
    createWaterBumpTexture: createWaterBumpTexture,
    createSoftParticleTexture: createSoftParticleTexture,
    createCloudTexture: createCloudTexture
  };
})(window);
