/* ==========================================================================
   js/eruption.js — Dynamische effusieve uitbarstingseffecten voor de
   Hawaï-eilandenketen:
   - Oranje-gouden topkrater-lavafonteinen op Big Island (Mauna Loa / Kīlauea)
   - Spleeteruptie "vuurgordijn" langs de East Rift Zone
   - Lichte vulkanische gas- & stoompluim (passaatwind richting NW/ZW)
   - Witte "laze" stoomwolken bij de zwarte lavadelta aan de oostkust
   - Onderzeese vulkanische bellen/stoom boven Kamaʻehuakanaloa (Lōʻihi)
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.ShieldNoise;

  function ShieldEruption(scene, terrain, textures) {
    this.scene = scene;
    this.terrain = terrain;
    this.textures = textures;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.cutawayEnabled = true;

    this._buildSummitFountain();
    this._buildFissureCurtainOfFire();
    this._buildVolcanicGasPlume();
    this._buildOceanLazeSteam();
    this._buildLoihiSubmarinePlume();
    this._buildSubmarineSteam();
  }

  /**
   * 1. Parabolische lavafontein vanuit de topcaldera van Big Island (x = HOTSPOT_X).
   */
  ShieldEruption.prototype._buildSummitFountain = function () {
    const count = 95;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    this.summitDrops = [];

    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spreadH = 1.4 + Math.random() * 5.6;
      const speedV = 13.5 + Math.random() * 13.5;
      this.summitDrops.push({
        age: Math.random(),
        life: 0.9 + Math.random() * 0.7,
        vx: Math.cos(ang) * spreadH,
        vz: Math.sin(ang) * spreadH,
        vy: speedV,
        ox: (Math.random() - 0.5) * 2.2,
        oz: (Math.random() - 0.5) * 2.0 - 0.4
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 3.4,
      map: this.textures.softParticle,
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.NormalBlending,
      depthWrite: false
    });

    this.summitFountainPoints = new THREE.Points(geo, mat);
    this.group.add(this.summitFountainPoints);
  };

  /**
   * 2. Spleeteruptie "vuurgordijn" langs de East Rift Zone van Kīlauea.
   */
  ShieldEruption.prototype._buildFissureCurtainOfFire = function () {
    const count = 130;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    this.fissureDrops = [];

    const ventPositions = [0.10, 0.30, 0.50, 0.72, 0.90];
    for (let i = 0; i < count; i++) {
      const ventU = ventPositions[i % ventPositions.length] + (Math.random() - 0.5) * 0.14;
      const ang = Math.random() * Math.PI * 2;
      const spreadH = 1.1 + Math.random() * 4.8;
      const speedV = 12.0 + Math.random() * 13.0;
      this.fissureDrops.push({
        u: N.clamp(ventU, 0.02, 0.98),
        age: Math.random(),
        life: 0.8 + Math.random() * 0.65,
        vx: Math.cos(ang) * spreadH,
        vz: Math.sin(ang) * spreadH,
        vy: speedV
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 3.1,
      map: this.textures.softParticle,
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.NormalBlending,
      depthWrite: false
    });

    this.fissureFountainPoints = new THREE.Points(geo, mat);
    this.group.add(this.fissureFountainPoints);
  };

  /**
   * 3. Lichte vulkanische gaspluim (H₂O/CO₂/SO₂) boven Big Island & East Rift.
   */
  ShieldEruption.prototype._buildVolcanicGasPlume = function () {
    const count = 42;
    this.gasSprites = [];

    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.plumePuff,
        color: 0xe6ebf0,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      this.group.add(sp);
      this.gasSprites.push({
        sprite: sp,
        age: i / count,
        speed: 0.16 + Math.random() * 0.12,
        driftX: (Math.random() - 0.5) * 3.0,
        driftZ: (Math.random() - 0.5) * 3.0,
        fromFissure: i >= 22,
        fissureU: Math.random()
      });
    }
  };

  /**
   * 4. Witte "laze" stoomwolken bij de zwarte lavadelta van Big Island (Fase 5).
   */
  ShieldEruption.prototype._buildOceanLazeSteam = function () {
    const count = 44;
    this.lazeSprites = [];

    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.plumePuff,
        color: 0xf7f9fb,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      this.group.add(sp);
      this.lazeSprites.push({
        sprite: sp,
        age: i / count,
        speed: 0.22 + Math.random() * 0.15,
        offsetX: (Math.random() - 0.5) * 8.0,
        offsetZ: (Math.random() - 0.5) * 9.5,
        driftX: (Math.random() - 0.5) * 3.5
      });
    }
  };

  /**
   * 5. Onderzeese gasbellen & hydrothermale pluim boven Kamaʻehuakanaloa (Lōʻihi, x = +68).
   */
  ShieldEruption.prototype._buildLoihiSubmarinePlume = function () {
    const count = 26;
    const positions = new Float32Array(count * 3);
    this.loihiBubbles = [];

    for (let i = 0; i < count; i++) {
      this.loihiBubbles.push({
        age: Math.random(),
        speed: 0.25 + Math.random() * 0.22,
        ox: (Math.random() - 0.5) * 3.4,
        oz: (Math.random() - 0.5) * 2.4
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xdff5ff,
      map: this.textures.softParticle,
      size: 1.9,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });

    this.loihiPoints = new THREE.Points(geo, mat);
    this.group.add(this.loihiPoints);
  };

  /**
   * 6. Kuststoom bij het jonge eiland Big Island in Fase 1.
   */
  ShieldEruption.prototype._buildSubmarineSteam = function () {
    const count = 20;
    this.subSprites = [];

    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.plumePuff,
        color: 0xf0f5f8,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      this.group.add(sp);
      this.subSprites.push({
        sprite: sp,
        age: i / count,
        speed: 0.2 + Math.random() * 0.12,
        angle: (i / count) * Math.PI * 2,
        radius: 4.5 + Math.random() * 4.5
      });
    }
  };

  ShieldEruption.prototype.setCutaway = function (enabled) {
    this.cutawayEnabled = !!enabled;
  };

  ShieldEruption.prototype.update = function (progress, dt) {
    const step = Math.min(dt || 0.016, 0.05);
    const ms = this.terrain.getMorphState(progress);
    const hx = global.SHIELD_CONSTS.HOTSPOT_X;
    const lx = global.SHIELD_CONSTS.ISLAND_BASES.loihi.x;
    const summitY = this.terrain.getElevationAtState(hx, 0, ms);
    const loihiY = this.terrain.getElevationAtState(lx, 0, ms);
    const fs = global.SHIELD_CONSTS.FISSURE_START;
    const fe = global.SHIELD_CONSTS.FISSURE_END;
    const dc = global.SHIELD_CONSTS.DELTA_CENTER;
    const g = 25.0;

    // --- 1. Topkrater-lavafonteinen op Big Island ---
    const summitPower = N.clamp(ms.fountainIntensity * 1.05 + ms.inflation * 0.22, 0, 1);
    this.summitFountainPoints.visible = summitPower > 0.04;
    if (this.summitFountainPoints.visible) {
      this.summitFountainPoints.material.opacity = Math.min(0.95, summitPower * 1.15);
      const pos = this.summitFountainPoints.geometry.attributes.position;
      const col = this.summitFountainPoints.geometry.attributes.color;
      const heightScale = 0.45 + summitPower * 0.72;

      for (let i = 0; i < this.summitDrops.length; i++) {
        const d = this.summitDrops[i];
        d.age = (d.age + step / d.life) % 1.0;
        const t = d.age * d.life;
        const x = hx + d.ox + d.vx * t * heightScale;
        const z = d.oz + d.vz * t * heightScale;
        const y = summitY + 1.0 + d.vy * heightScale * t - 0.5 * g * t * t;
        pos.setXYZ(i, x, Math.max(summitY + 0.6, y), z);

        const cool = d.age;
        col.setXYZ(i, N.lerp(1.0, 0.78, cool), N.lerp(0.62, 0.16, cool), N.lerp(0.10, 0.03, cool));
      }
      pos.needsUpdate = true;
      col.needsUpdate = true;
    }

    // --- 2. East Rift Zone spleeteruptie ---
    const fissurePower = N.clamp(ms.fountainIntensity * 1.1 + ms.fissureGlow * 0.35, 0, 1);
    this.fissureFountainPoints.visible = fissurePower > 0.04;
    if (this.fissureFountainPoints.visible) {
      this.fissureFountainPoints.material.opacity = Math.min(0.95, fissurePower * 1.12);
      const pos = this.fissureFountainPoints.geometry.attributes.position;
      const col = this.fissureFountainPoints.geometry.attributes.color;
      const heightScale = 0.35 + ms.fountainIntensity * 0.78;

      for (let i = 0; i < this.fissureDrops.length; i++) {
        const d = this.fissureDrops[i];
        d.age = (d.age + step / d.life) % 1.0;
        const t = d.age * d.life;
        const bx = N.lerp(fs.x, fe.x, d.u);
        const bz = N.lerp(fs.z, fe.z, d.u);
        const gy = this.terrain.getElevationAtState(bx, bz, ms);

        const x = bx + d.vx * t * heightScale;
        const z = bz + d.vz * t * heightScale;
        const y = gy + 0.5 + d.vy * heightScale * t - 0.5 * g * t * t;
        pos.setXYZ(i, x, Math.max(gy + 0.25, y), z);

        const cool = d.age;
        col.setXYZ(i, N.lerp(1.0, 0.76, cool), N.lerp(0.58, 0.14, cool), N.lerp(0.08, 0.02, cool));
      }
      pos.needsUpdate = true;
      col.needsUpdate = true;
    }

    // --- 3. Lichte vulkanische gaspluim ---
    const gasStrength = 0.36 + ms.inflation * 0.32 + ms.fountainIntensity * 0.45 - ms.cooling * 0.18;
    for (let i = 0; i < this.gasSprites.length; i++) {
      const item = this.gasSprites[i];
      item.age = (item.age + step * item.speed * (1.0 + ms.fountainIntensity * 0.55)) % 1.0;
      const t = item.age;

      if (item.fromFissure) {
        if (ms.fissureGlow < 0.06) {
          item.sprite.visible = false;
          continue;
        }
        item.sprite.visible = true;
        const bx = N.lerp(fs.x, fe.x, item.fissureU);
        const bz = N.lerp(fs.z, fe.z, item.fissureU);
        const by = this.terrain.getElevationAtState(bx, bz, ms);

        item.sprite.position.set(
          bx - t * 13.0 + item.driftX * t,
          by + 1.5 + t * (15.0 + ms.fountainIntensity * 7.5),
          bz + t * 4.0 + item.driftZ * t
        );
        const s = N.lerp(3.6, 13.5, t);
        item.sprite.scale.set(s, s * 0.85, 1);

        const glowTint = (1.0 - N.smoothstep(0.0, 0.42, t)) * ms.fissureGlow;
        item.sprite.material.color.setRGB(
          N.lerp(0.86, 0.98, glowTint * 0.7),
          N.lerp(0.89, 0.62, glowTint * 0.7),
          N.lerp(0.93, 0.38, glowTint * 0.7)
        );
        item.sprite.material.opacity = Math.sin(t * Math.PI) * 0.34 * ms.fissureGlow;
        continue;
      }

      if (gasStrength < 0.05) {
        item.sprite.visible = false;
        continue;
      }
      item.sprite.visible = true;
      item.sprite.position.set(
        hx - t * 15.0 + item.driftX * t,
        summitY + 1.5 + t * (18.0 + ms.fountainIntensity * 8.5),
        -0.5 + t * 4.2 + item.driftZ * t
      );
      const scale = N.lerp(4.2, 16.0, t);
      item.sprite.scale.set(scale, scale * 0.86, 1);

      const topGlow = (1.0 - N.smoothstep(0.0, 0.36, t)) * (0.25 + ms.fountainIntensity * 0.75);
      item.sprite.material.color.setRGB(
        N.lerp(0.88, 0.99, topGlow * 0.65),
        N.lerp(0.91, 0.66, topGlow * 0.65),
        N.lerp(0.95, 0.42, topGlow * 0.65)
      );
      item.sprite.material.opacity = Math.sin(t * Math.PI) * 0.36 * gasStrength;
    }

    // --- 4. Witte "laze" stoomwolken bij de zwarte lavadelta ---
    const laze = ms.lazeSteam;
    for (let i = 0; i < this.lazeSprites.length; i++) {
      const item = this.lazeSprites[i];
      if (laze < 0.03) {
        item.sprite.visible = false;
        continue;
      }
      item.sprite.visible = true;
      item.age = (item.age + step * item.speed) % 1.0;
      const t = item.age;

      const x = dc.x + 2.5 + item.offsetX * 0.55 - t * 10.0 + item.driftX * t;
      const z = dc.z - 0.8 + item.offsetZ * 0.6 + t * 3.5;
      const y = global.SHIELD_CONSTS.SEA_Y + 0.8 + t * 18.5;

      item.sprite.position.set(x, y, z);
      const scale = N.lerp(4.0, 15.5, t) * (0.7 + laze * 0.4);
      item.sprite.scale.set(scale, scale * 0.9, 1);
      item.sprite.material.opacity = Math.sin(Math.pow(t, 0.75) * Math.PI) * 0.64 * laze;
    }

    // --- 5. Onderzeese gasbellen boven Kamaʻehuakanaloa (Lōʻihi) ---
    const lPos = this.loihiPoints.geometry.attributes.position;
    for (let i = 0; i < this.loihiBubbles.length; i++) {
      const b = this.loihiBubbles[i];
      b.age = (b.age + step * b.speed) % 1.0;
      const t = b.age;
      const bx = lx + b.ox * (0.5 + t * 0.8) + Math.sin(t * 7.0 + i) * 0.4;
      const bz = b.oz * 0.6 - 0.4;
      const by = N.lerp(loihiY + 0.2, global.SHIELD_CONSTS.SEA_Y - 0.15, t);
      lPos.setXYZ(i, bx, by, bz);
    }
    lPos.needsUpdate = true;

    // --- 6. Jonge eilandstoom rond Big Island in Fase 1 ---
    const subSteam = ms.submarineSteam;
    for (let i = 0; i < this.subSprites.length; i++) {
      const item = this.subSprites[i];
      if (subSteam < 0.03) {
        item.sprite.visible = false;
        continue;
      }
      item.sprite.visible = true;
      item.age = (item.age + step * item.speed) % 1.0;
      const t = item.age;
      const x = hx + Math.cos(item.angle) * item.radius - t * 5.0;
      const z = Math.sin(item.angle) * item.radius;
      item.sprite.position.set(x, global.SHIELD_CONSTS.SEA_Y + 0.6 + t * 12.0, z);
      const s = N.lerp(3.5, 11.5, t);
      item.sprite.scale.set(s, s * 0.88, 1);
      item.sprite.material.opacity = Math.sin(t * Math.PI) * 0.48 * subSteam;
    }
  };

  global.ShieldEruption = ShieldEruption;
})(window);
