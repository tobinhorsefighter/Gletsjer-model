/* ==========================================================================
   js/eruption.js — Dynamische effusieve uitbarstingseffecten (detailmodel):
   oranje-gouden topkrater-lavafonteinen, spleeteruptie-vuurgordijn, lichte
   vulkanische gaspluim, witte laze-stoomwolken bij de lavadelta & kuststoom.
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
    this._buildSubmarineSteam();
  }

  ShieldEruption.prototype._buildSummitFountain = function () {
    const count = 95;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    this.summitDrops = [];

    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spreadH = 1.6 + Math.random() * 6.5;
      const speedV = 14.0 + Math.random() * 14.0;
      this.summitDrops.push({
        age: Math.random(),
        life: 0.9 + Math.random() * 0.7,
        vx: Math.cos(ang) * spreadH,
        vz: Math.sin(ang) * spreadH,
        vy: speedV,
        ox: (Math.random() - 0.5) * 2.8,
        oz: (Math.random() - 0.5) * 2.8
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

  ShieldEruption.prototype._buildFissureCurtainOfFire = function () {
    const count = 135;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    this.fissureDrops = [];

    const ventPositions = [0.10, 0.30, 0.50, 0.72, 0.90];
    for (let i = 0; i < count; i++) {
      const ventU = ventPositions[i % ventPositions.length] + (Math.random() - 0.5) * 0.14;
      const ang = Math.random() * Math.PI * 2;
      const spreadH = 1.2 + Math.random() * 5.2;
      const speedV = 12.5 + Math.random() * 13.5;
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
        driftX: (Math.random() - 0.5) * 3.5,
        driftZ: (Math.random() - 0.5) * 3.5,
        fromFissure: i >= 22,
        fissureU: Math.random()
      });
    }
  };

  ShieldEruption.prototype._buildOceanLazeSteam = function () {
    const count = 46;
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
        offsetX: (Math.random() - 0.5) * 9.5,
        offsetZ: (Math.random() - 0.5) * 11.5,
        driftX: (Math.random() - 0.5) * 4.0
      });
    }
  };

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
        radius: 5.5 + Math.random() * 5.0
      });
    }
  };

  ShieldEruption.prototype.setCutaway = function (enabled) {
    this.cutawayEnabled = !!enabled;
  };

  ShieldEruption.prototype.update = function (progress, dt) {
    const step = Math.min(dt || 0.016, 0.05);
    const ms = this.terrain.getMorphState(progress);
    const summitY = this.terrain.getElevationAtState(0, 0, ms);
    const fs = global.SHIELD_CONSTS.FISSURE_START;
    const fe = global.SHIELD_CONSTS.FISSURE_END;
    const dc = global.SHIELD_CONSTS.DELTA_CENTER;
    const g = 25.0;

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
        const x = d.ox + d.vx * t * heightScale;
        const z = d.oz + d.vz * t * heightScale;
        const y = summitY + 1.0 + d.vy * heightScale * t - 0.5 * g * t * t;
        pos.setXYZ(i, x, Math.max(summitY + 0.6, y), z);

        const cool = d.age;
        col.setXYZ(i, N.lerp(1.0, 0.78, cool), N.lerp(0.62, 0.16, cool), N.lerp(0.10, 0.03, cool));
      }
      pos.needsUpdate = true;
      col.needsUpdate = true;
    }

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
          bx - t * 14.0 + item.driftX * t,
          by + 1.5 + t * (16.0 + ms.fountainIntensity * 8.0),
          bz + t * 4.5 + item.driftZ * t
        );
        const s = N.lerp(4.0, 15.5, t);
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
        -t * 16.5 + item.driftX * t,
        summitY + 1.5 + t * (19.0 + ms.fountainIntensity * 9.0),
        t * 5.0 + item.driftZ * t
      );
      const scale = N.lerp(4.8, 18.0, t);
      item.sprite.scale.set(scale, scale * 0.86, 1);

      const topGlow = (1.0 - N.smoothstep(0.0, 0.36, t)) * (0.25 + ms.fountainIntensity * 0.75);
      item.sprite.material.color.setRGB(
        N.lerp(0.88, 0.99, topGlow * 0.65),
        N.lerp(0.91, 0.66, topGlow * 0.65),
        N.lerp(0.95, 0.42, topGlow * 0.65)
      );
      item.sprite.material.opacity = Math.sin(t * Math.PI) * 0.36 * gasStrength;
    }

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

      const x = dc.x + 3.5 + item.offsetX * 0.55 - t * 11.0 + item.driftX * t;
      const z = dc.z - 1.0 + item.offsetZ * 0.65 + t * 4.0;
      const y = global.SHIELD_CONSTS.SEA_Y + 0.8 + t * 20.0;

      item.sprite.position.set(x, y, z);
      const scale = N.lerp(4.5, 17.5, t) * (0.7 + laze * 0.4);
      item.sprite.scale.set(scale, scale * 0.9, 1);
      item.sprite.material.opacity = Math.sin(Math.pow(t, 0.75) * Math.PI) * 0.64 * laze;
    }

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
      const x = Math.cos(item.angle) * item.radius - t * 6.0;
      const z = Math.sin(item.angle) * item.radius;
      item.sprite.position.set(x, global.SHIELD_CONSTS.SEA_Y + 0.6 + t * 13.0, z);
      const s = N.lerp(3.8, 12.5, t);
      item.sprite.scale.set(s, s * 0.88, 1);
      item.sprite.material.opacity = Math.sin(t * Math.PI) * 0.48 * subSteam;
    }
  };

  global.ShieldEruption = ShieldEruption;
})(window);
