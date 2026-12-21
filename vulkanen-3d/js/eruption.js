/* ==========================================================================
   js/eruption.js — Dynamische vulkanische deeltjessystemen:
   - Zachte gas- en stoompluim (Fase 1-2 & Fase 6-7 heropleving)
   - Drukopbouw-zwaveldampen (Fase 3)
   - Torenhoge Plinische eruptiekolom met parapluwolk (Fase 4)
   - Gloeiende vulkanische bommen / tefra (Fase 4)
   - Razendsnelle pyroclastische stromen over de hellingen (Fase 4)
   - Instortings- en asstofwolken langs de ringbreuk (Fase 5)
   ========================================================================== */

(function (global) {
  'use strict';

  const N = global.VolcanoNoise;

  function VolcanoEruption(scene, terrain, textures) {
    this.scene = scene;
    this.terrain = terrain;
    this.textures = textures;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.cutawayEnabled = true;
    this.stratoAshPulse = 0.0; // 0 = rustig/lavafase, 1 = actieve aswolk & neerdwarrelende aslaag in Fase 2

    this._buildSteamPlume();
    this._buildStratoAshfall();
    this._buildPlinianColumn();
    this._buildPyroclasticFlows();
    this._buildVolcanicBombs();
    this._buildCollapseDust();
  }

  /**
   * 1b. Neerdwarrelende vulkanische as (asregen) + donkere aspluim voor Fase 2 (Strato laagvorming),
   *     zodat leerlingen duidelijk zien hoe een nieuwe aslaag op de berg ontstaat.
   */
  VolcanoEruption.prototype._buildStratoAshfall = function () {
    // 1. Contrasterende bloemkool-aspluim uit de topkrater tijdens de asfase in Fase 2
    const puffCount = 34;
    this.stratoAshPuffs = [];
    for (let i = 0; i < puffCount; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.ashCloud,
        color: 0x3b3836,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      this.group.add(sp);
      this.stratoAshPuffs.push({
        sprite: sp,
        age: i / puffCount,
        speed: 0.22 + Math.random() * 0.14,
        angle: Math.random() * Math.PI * 2,
        spread: 0.42 + Math.random() * 0.72
      });
    }

    // 2. Vallende asdeeltjes (asregen) die als een lichte aslaag op de hele vulkaan neerdwarrelen
    const flakeCount = 260;
    const positions = new Float32Array(flakeCount * 3);
    this.ashFlakeMeta = [];
    for (let i = 0; i < flakeCount; i++) {
      // Verspreid over de 3 zichtbare kwadranten (NW, NE, SW) rond de vulkaan
      const ang = N.lerp(Math.PI * 0.52, Math.PI * 1.98, Math.random());
      const r = 4.0 + Math.random() * 44.0;
      this.ashFlakeMeta.push({
        x: Math.cos(ang) * r,
        z: Math.sin(ang) * r,
        age: Math.random(),
        speed: 0.26 + Math.random() * 0.22,
        driftX: (Math.random() - 0.35) * 4.0,
        driftZ: (Math.random() - 0.5) * 4.0
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xd8cfc2,
      map: this.textures.softParticle,
      size: 1.75,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    this.ashFlakesPoints = new THREE.Points(geo, mat);
    this.group.add(this.ashFlakesPoints);
  };

  VolcanoEruption.prototype.setStratoAshActivity = function (val) {
    this.stratoAshPulse = N.clamp(val, 0, 1);
  };

  /**
   * 1. Rustige gas- & stoompluim (fumarolen uit topkrater, nevenkrater en nieuwe kegel).
   */
  VolcanoEruption.prototype._buildSteamPlume = function () {
    const count = 34;
    this.steamSprites = [];

    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.plumePuff,
        color: 0xe9edf0,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      this.group.add(sp);
      this.steamSprites.push({
        sprite: sp,
        age: i / count,
        speed: 0.18 + Math.random() * 0.14,
        driftX: (Math.random() - 0.3) * 0.8,
        driftZ: (Math.random() - 0.5) * 0.6,
        isParasitic: i >= 26
      });
    }
  };

  /**
   * 2. Krachtige, donkere bloemkool-eruptiekolom + brede parapluwolk (Fase 4).
   *    Gebruikt de 3D-geschaduwde bloemkooltextuur voor sterk contrast tegen de heldere lucht!
   */
  VolcanoEruption.prototype._buildPlinianColumn = function () {
    const count = 112;
    this.plinianSprites = [];

    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.ashCloud,
        color: 0x3a3736,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      this.group.add(sp);
      this.plinianSprites.push({
        sprite: sp,
        age: i / count,
        speed: 0.22 + Math.random() * 0.15,
        angle: Math.random() * Math.PI * 2,
        radialBias: 0.35 + Math.random() * 0.80,
        spin: (Math.random() - 0.5) * 0.75,
        rot: Math.random() * Math.PI * 2,
        isUmbrellaRim: i >= 74
      });
    }
  };

  /**
   * 3. Pyroclastische stromen die langs de steile vulkaanflanken naar beneden razen (Fase 4).
   */
  VolcanoEruption.prototype._buildPyroclasticFlows = function () {
    const count = 72;
    this.pyroSprites = [];
    const flowAngles = [-2.35, -0.82, 2.38, 1.88, -1.58, 3.05];

    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.ashCloud,
        color: 0x453d39,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      this.group.add(sp);
      const baseAngle = flowAngles[i % flowAngles.length];
      this.pyroSprites.push({
        sprite: sp,
        age: (i / count + Math.random() * 0.15) % 1.0,
        speed: 0.34 + Math.random() * 0.18,
        angle: baseAngle + (Math.random() - 0.5) * 0.32,
        wiggle: (Math.random() - 0.5) * 2.2
      });
    }
  };

  /**
   * 4. Gloeiende vulkanische bommen & vonken uit de krater (Fase 4).
   */
  VolcanoEruption.prototype._buildVolcanicBombs = function () {
    const count = 44;
    const positions = new Float32Array(count * 3);
    this.bombMeta = [];

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speedH = 6.0 + Math.random() * 14.0;
      const speedV = 22.0 + Math.random() * 20.0;
      this.bombMeta.push({
        age: Math.random(),
        life: 1.4 + Math.random() * 1.1,
        vx: Math.cos(angle) * speedH,
        vz: Math.sin(angle) * speedH,
        vy: speedV
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffa63d,
      map: this.textures.softParticle,
      size: 2.8,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.bombsPoints = new THREE.Points(geo, mat);
    this.group.add(this.bombsPoints);
  };

  /**
   * 5. Opwaaiende stof- en aswolken rond de ringbreuk tijdens caldera-instorting (Fase 5).
   */
  VolcanoEruption.prototype._buildCollapseDust = function () {
    const count = 36;
    this.dustSprites = [];

    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.plumePuff,
        color: 0xa89f93,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      this.group.add(sp);
      // Verspreid vooral over de 3 zichtbare kwadranten (NW, NE, SW)
      const angle = N.lerp(Math.PI * 0.55, Math.PI * 1.95, i / count);
      this.dustSprites.push({
        sprite: sp,
        age: Math.random(),
        speed: 0.18 + Math.random() * 0.14,
        angle: angle,
        rOffset: (Math.random() - 0.5) * 4.5
      });
    }
  };

  VolcanoEruption.prototype.setCutaway = function (enabled) {
    this.cutawayEnabled = !!enabled;
  };

  VolcanoEruption.prototype.update = function (progress, dt) {
    const step = Math.min(dt || 0.016, 0.05);
    const ms = this.terrain.getMorphState(progress);
    const summitY = this.terrain.getElevationAtState(0, 0, ms);
    const paraY = this.terrain.getElevationAtState(
      global.VOLCANO_CONSTS.PARASITIC_X,
      global.VOLCANO_CONSTS.PARASITIC_Z,
      ms
    );

    // --- 1. Stoom- & gaspluim (Fasen 1-3 en 6-7) ---
    const steamStrength =
      (1.0 - ms.eruptionIntensity) *
      (0.55 * (1.0 - ms.collapse) + 0.35 * ms.inflation + 0.25 * ms.lakeFill * (1.0 - ms.resurgentGrowth) + 0.65 * ms.resurgentGrowth);

    for (let i = 0; i < this.steamSprites.length; i++) {
      const item = this.steamSprites[i];
      item.age = (item.age + step * item.speed * (1.0 + ms.inflation * 0.65)) % 1.0;

      if (item.isParasitic) {
        const paraAct = ms.parasiticGrowth * (1.0 - N.smoothstep(2.8, 3.8, ms.p));
        if (paraAct < 0.08) {
          item.sprite.visible = false;
          continue;
        }
        item.sprite.visible = true;
        const h = item.age * 11.5;
        item.sprite.position.set(
          global.VOLCANO_CONSTS.PARASITIC_X + item.age * 3.2 + item.driftX * item.age * 2.0,
          paraY + 0.8 + h,
          item.driftZ * item.age * 2.5
        );
        const s = N.lerp(2.2, 7.5, item.age);
        item.sprite.scale.set(s, s, 1);
        item.sprite.material.opacity = Math.sin(item.age * Math.PI) * 0.32 * paraAct;
        continue;
      }

      if (steamStrength < 0.04) {
        item.sprite.visible = false;
        continue;
      }

      item.sprite.visible = true;
      const t = item.age;
      const isResurgentSteam = ms.resurgentGrowth > 0.32;
      const riseH = (isResurgentSteam ? 14.0 : N.lerp(18.0, 29.0, ms.inflation)) * t;
      // Bij Fase 6 (rustig calderameer) lichte hydrothermale stoom bij de binnenwand
      const lakeOnly = ms.collapse > 0.7 && ms.resurgentGrowth < 0.2;
      const baseX = lakeOnly ? -12.0 : 0.0;
      const baseZ = lakeOnly ? -8.0 : 0.0;
      const baseY = lakeOnly ? ms.waterY + 0.8 : summitY + (isResurgentSteam ? 1.8 : 0.6);

      item.sprite.position.set(
        baseX + t * ((isResurgentSteam ? 5.5 : 8.5) + item.driftX * 3.5),
        baseY + riseH,
        baseZ + t * (item.driftZ * 4.0 - 2.0)
      );
      const scale = isResurgentSteam
        ? N.lerp(2.0, 7.6, t)
        : N.lerp(3.6, 15.5, t) * (0.85 + ms.inflation * 0.35);
      item.sprite.scale.set(scale, scale, 1);

      // Kleur verschuift van heldere stoom naar donkerdere zwavel/as-damp bij Fase 3
      const darkT = ms.inflation * 0.68;
      item.sprite.material.color.setRGB(
        N.lerp(0.92, 0.45, darkT),
        N.lerp(0.94, 0.43, darkT),
        N.lerp(0.96, 0.41, darkT)
      );
      item.sprite.material.opacity = Math.sin(t * Math.PI) * (isResurgentSteam ? 0.25 : 0.44) * steamStrength;
    }

    // --- 1b. Fase 2 (Strato) laagvorming: aspluim + neerdwarrelende asregen ---
    const inStratoPhase = 1.0 - N.smoothstep(0.55, 1.0, Math.abs(ms.p - 1.0));
    const ashDemo = inStratoPhase * this.stratoAshPulse;

    for (let i = 0; i < this.stratoAshPuffs.length; i++) {
      const item = this.stratoAshPuffs[i];
      if (ashDemo < 0.03) {
        item.sprite.visible = false;
        continue;
      }
      item.sprite.visible = true;
      item.age = (item.age + step * item.speed) % 1.0;
      const t = item.age;
      const rise = t * 24.0;
      const outR = (1.8 + Math.pow(t, 1.25) * 20.0) * item.spread;
      item.sprite.position.set(
        Math.cos(item.angle) * outR,
        summitY + 1.5 + rise - Math.pow(t, 2.2) * 5.0,
        Math.sin(item.angle) * outR
      );
      const sc = N.lerp(5.2, 18.5, t);
      item.sprite.scale.set(sc, sc * 0.88, 1);
      item.sprite.material.opacity = Math.sin(t * Math.PI) * 0.82 * ashDemo;
    }

    this.ashFlakesPoints.visible = ashDemo > 0.04;
    if (this.ashFlakesPoints.visible) {
      this.ashFlakesPoints.material.opacity = ashDemo * 0.82;
      const pos = this.ashFlakesPoints.geometry.attributes.position;
      for (let i = 0; i < this.ashFlakeMeta.length; i++) {
        const f = this.ashFlakeMeta[i];
        f.age = (f.age + step * f.speed) % 1.0;
        const t = f.age;
        const px = f.x + f.driftX * t;
        const pz = f.z + f.driftZ * t;
        const groundY = this.terrain.getElevationAtState(px, pz, ms);
        const py = N.lerp(summitY + 22.0, groundY + 0.4, t);
        pos.setXYZ(i, px, py, pz);
      }
      pos.needsUpdate = true;
    }

    // --- 2. Krachtige bloemkool-aswolk & brede parapluwolk (Fase 4) ---
    const erupt = ms.eruptionIntensity;
    for (let i = 0; i < this.plinianSprites.length; i++) {
      const item = this.plinianSprites[i];
      if (erupt < 0.02) {
        item.sprite.visible = false;
        continue;
      }
      item.sprite.visible = true;
      item.age = (item.age + step * item.speed) % 1.0;
      const t = item.age;

      let colH, spreadR, scale;
      if (item.isUmbrellaRim) {
        // Brede, dichte parapluwolk die hoog boven de vulkaan zijwaarts uitwaaiert
        const uT = t;
        colH = 31.0 + Math.sin(uT * Math.PI) * 8.5;
        spreadR = (8.0 + uT * 34.0) * item.radialBias;
        scale = N.lerp(14.0, 31.0, uT) * (0.72 + erupt * 0.36);
      } else {
        // Dichte, kolkende centrale bloemkoolzuil recht uit de krater
        colH = N.lerp(0.5, 36.0, Math.min(t / 0.72, 1.0)) + Math.max(0, t - 0.72) * 8.0;
        const topSpread = N.smoothstep(0.62, 1.0, t);
        spreadR = (2.2 + t * 6.2 + topSpread * 18.0) * item.radialBias;
        scale = N.lerp(8.5, 25.0, t) * (0.72 + erupt * 0.38);
      }

      const x = Math.cos(item.angle + t * item.spin) * spreadR + N.smoothstep(0.5, 1.0, t) * 5.0;
      const z = Math.sin(item.angle + t * item.spin) * spreadR - N.smoothstep(0.5, 1.0, t) * 2.5;
      item.sprite.position.set(x, summitY - 0.4 + colH, z);
      item.sprite.scale.set(scale, scale * (item.isUmbrellaRim ? 0.76 : 0.94), 1);
      item.sprite.material.rotation = item.rot + t * item.spin * 0.6;

      // Sterk contrast tegen de helderblauwe lucht:
      // Voet van de zuil gloeit vurig oranje-rood; kolom zelf is rijk donker houtskool/leigrijs
      const baseGlow = item.isUmbrellaRim ? 0.0 : 1.0 - N.smoothstep(0.0, 0.25, t);
      const topLight = item.isUmbrellaRim ? 0.34 : N.lerp(0.24, 0.36, t);
      item.sprite.material.color.setRGB(
        N.lerp(topLight, 0.98, baseGlow * 0.88),
        N.lerp(topLight * 0.98, 0.38, baseGlow * 0.88),
        N.lerp(topLight * 1.01, 0.12, baseGlow * 0.88)
      );
      const env = Math.sin(Math.pow(t, 0.68) * Math.PI);
      item.sprite.material.opacity = env * (item.isUmbrellaRim ? 0.86 : 0.94) * erupt;
    }

    // --- 3. Pyroclastische stromen over de hellingen (Fase 4 — dichter en contrastrijker) ---
    const pyroStrength =
      N.smoothstep(2.62, 3.05, ms.p) * (1.0 - N.smoothstep(3.55, 4.18, ms.p));
    for (let i = 0; i < this.pyroSprites.length; i++) {
      const item = this.pyroSprites[i];
      if (pyroStrength < 0.02) {
        item.sprite.visible = false;
        continue;
      }
      item.sprite.visible = true;
      item.age = (item.age + step * item.speed * 1.15) % 1.0;
      const t = item.age;

      const r = N.lerp(5.0, 52.0, t);
      const a = item.angle + Math.sin(t * 4.5) * 0.06;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const groundY = this.terrain.getElevationAtState(x, z, ms);

      const scale = N.lerp(7.5, 20.5, t);
      item.sprite.position.set(x, groundY + scale * 0.28, z);
      item.sprite.scale.set(scale, scale * 0.78, 1);

      const hotStart = 1.0 - N.smoothstep(0.0, 0.45, t);
      item.sprite.material.color.setRGB(
        N.lerp(0.28, 0.96, hotStart * 0.78),
        N.lerp(0.26, 0.36, hotStart * 0.78),
        N.lerp(0.25, 0.14, hotStart * 0.78)
      );
      item.sprite.material.opacity = Math.sin(t * Math.PI) * 0.88 * pyroStrength;
    }

    // --- 4. Vulkanische bommen & gloeiende vonken (Fase 4) ---
    this.bombsPoints.visible = erupt > 0.04;
    if (this.bombsPoints.visible) {
      this.bombsPoints.material.opacity = erupt * 0.92;
      const pos = this.bombsPoints.geometry.attributes.position;
      const g = 24.0;
      for (let i = 0; i < this.bombMeta.length; i++) {
        const b = this.bombMeta[i];
        b.age = (b.age + step / b.life) % 1.0;
        const t = b.age * b.life;
        const bx = b.vx * t;
        const bz = b.vz * t;
        const by = summitY + 1.5 + b.vy * t - 0.5 * g * t * t;
        pos.setXYZ(i, bx, by, bz);
      }
      pos.needsUpdate = true;
    }

    // --- 5. Instortingsstof rond de ringbreuk tijdens caldera-instorting (Fase 5) ---
    const collapseActivity =
      N.smoothstep(3.25, 3.85, ms.p) * (1.0 - N.smoothstep(4.25, 4.95, ms.p));
    for (let i = 0; i < this.dustSprites.length; i++) {
      const item = this.dustSprites[i];
      if (collapseActivity < 0.02) {
        item.sprite.visible = false;
        continue;
      }
      item.sprite.visible = true;
      item.age = (item.age + step * item.speed) % 1.0;
      const t = item.age;
      const r = this.terrain.getCalderaRadiusAtAngle(item.angle) + item.rOffset - t * 2.5;
      const x = Math.cos(item.angle) * r;
      const z = Math.sin(item.angle) * r;
      const gy = this.terrain.getElevationAtState(x, z, ms);

      item.sprite.position.set(x, gy + 1.5 + t * 14.0, z);
      const scale = N.lerp(6.5, 18.0, t);
      item.sprite.scale.set(scale, scale * 0.85, 1);
      item.sprite.material.opacity = Math.sin(t * Math.PI) * 0.55 * collapseActivity;
    }
  };

  global.VolcanoEruption = VolcanoEruption;
})(window);
