/* ==========================================================================
   js/atmosphere.js — Hemelkoepel, zuidwestelijk zonlicht, bewegende wolken
   en subtiele stuifzand-windsluiers over de duinkam.
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.DuneNoise;

  function CoastalAtmosphere(scene, terrain, textures) {
    this.scene = scene;
    this.terrain = terrain;
    this.textures = textures;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.time = 0;

    this._buildSkyDome();
    this._buildClouds();
    this._buildAmbientWindSand();
  }

  /**
   * Natuurlijke Atlantische kusthemel met helder grijsblauw zenit en zachte
   * atmosferische nevel langs de horizon (naadloos met FogExp2).
   */
  CoastalAtmosphere.prototype._buildSkyDome = function () {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.00, '#5f87ab'); // Rustig Atlantisch blauw zenit
    grad.addColorStop(0.28, '#87acc8');
    grad.addColorStop(0.47, '#bdd4e3');
    grad.addColorStop(0.55, '#dce6ee'); // Lichte kusthorizon (exact fog-kleur)
    grad.addColorStop(0.66, '#d3dfe8');
    grad.addColorStop(1.00, '#b9cad7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;

    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(560, 28, 20),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
    );
    this.group.add(sky);

    // Subtiele zonnegloed aan de zuidwestelijke hemel (-X, +Y, +Z)
    const sunSpriteMat = new THREE.SpriteMaterial({
      map: this.textures.softParticle,
      color: 0xfff6e4,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      fog: false
    });
    const sunGlow = new THREE.Sprite(sunSpriteMat);
    sunGlow.position.set(-240, 175, 225);
    sunGlow.scale.set(110, 110, 1);
    this.group.add(sunGlow);
  };

  /**
   * Zachte, rustig overtrekkende Atlantische wolkenformaties die met de
   * zuidwestenwind vanaf zee landinwaarts drijven.
   */
  CoastalAtmosphere.prototype._buildClouds = function () {
    this.clouds = [];
    const rng = N.createRNG(424242);
    const cloudMatBase = new THREE.SpriteMaterial({
      map: this.textures.cloud,
      color: 0xf7fafc,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      fog: true
    });

    const clusterCount = 24;
    for (let i = 0; i < clusterCount; i++) {
      const cluster = new THREE.Group();
      const x = N.lerp(-290, 280, rng());
      const y = N.lerp(72, 116, rng());
      const z = N.lerp(-320, 320, rng());
      cluster.position.set(x, y, z);

      const puffCount = 3 + Math.floor(rng() * 3);
      for (let p = 0; p < puffCount; p++) {
        const sp = new THREE.Sprite(cloudMatBase);
        const w = 38 + rng() * 44;
        const h = w * (0.42 + rng() * 0.16);
        sp.scale.set(w, h, 1);
        sp.position.set(
          (rng() - 0.5) * 32,
          (rng() - 0.5) * 6,
          (rng() - 0.5) * 26
        );
        cluster.add(sp);
      }

      this.group.add(cluster);
      this.clouds.push({
        group: cluster,
        speedX: 1.5 + rng() * 1.4,
        speedZ: -(0.7 + rng() * 0.8)
      });
    }
  };

  /**
   * Fijne stuifzand-korrels die door de aanlandige wind zacht over de bovenste
   * duinhelling en de scherpe duinkam worden geblazen.
   */
  CoastalAtmosphere.prototype._buildAmbientWindSand = function () {
    const count = 280;
    this.windCount = count;
    const positions = new Float32Array(count * 3);
    this.windMeta = [];
    const rng = N.createRNG(88123);

    for (let i = 0; i < count; i++) {
      this.windMeta.push({
        zOrigin: N.lerp(-145, 145, rng()),
        phase: rng(),
        speed: 0.16 + rng() * 0.18,
        lift: 0.35 + rng() * 1.15
      });
      positions[i * 3] = 0;
      positions[i * 3 + 1] = -20;
      positions[i * 3 + 2] = 0;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      size: 1.35,
      map: this.textures.softParticle,
      color: 0xebdcb8,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      sizeAttenuation: true
    });

    this.windGeom = geom;
    this.windMat = mat;
    this.windPoints = new THREE.Points(geom, mat);
    this.windPoints.frustumCulled = false;
    this.group.add(this.windPoints);
  };

  CoastalAtmosphere.prototype.update = function (dt, progress) {
    const safeDt = Math.min(dt, 0.05);
    this.time += safeDt;

    // Wolken drijven langzaam met de zuidwestenwind mee
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.group.position.x += c.speedX * safeDt;
      c.group.position.z += c.speedZ * safeDt;
      if (c.group.position.x > 310) c.group.position.x = -310;
      if (c.group.position.z < -340) c.group.position.z = 340;
    }

    // Subtiel stuifzand zichtbaar zodra het droge strand en duin ontstaan (Fase 3-7)
    const sandActivity = N.smoothstep(1.8, 3.6, progress);
    this.windMat.opacity = 0.26 * sandActivity;

    if (sandActivity > 0.02) {
      const pos = this.windGeom.attributes.position.array;
      const t = this.time;

      for (let i = 0; i < this.windCount; i++) {
        const m = this.windMeta[i];
        const u = (m.phase + t * m.speed) % 1.0;
        const z = m.zOrigin - u * 12.0;
        const prof = this.terrain.getProfileAt(z, progress);
        // Zweeft van bovenste deel van de loefzijde tot net over de kam
        const wx = N.lerp(prof.duneFootSeaX + prof.windwardWidth * 0.45, prof.crestX + 6.5, u);
        const groundY = this.terrain.getElevationAt(wx, z, progress);
        const arc = Math.sin(u * Math.PI) * m.lift;

        pos[i * 3] = wx;
        pos[i * 3 + 1] = groundY + 0.28 + arc;
        pos[i * 3 + 2] = z;
      }
      this.windGeom.attributes.position.needsUpdate = true;
    }
  };

  global.CoastalAtmosphere = CoastalAtmosphere;
})(window);
