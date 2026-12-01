/* 3D-to-2D Projected Interactive Dutch Educational Hotspots & Popup Manager */
window.GlacierSim = window.GlacierSim || {};

(function (GS) {
  function createHotspotManager(camera, onSelectCallback) {
    const layer = document.getElementById('hotspots-layer');
    const popupEl = document.getElementById('hotspot-popup');
    const popupTitle = document.getElementById('popup-title');
    const popupText = document.getElementById('popup-text');
    const popupDetails = document.getElementById('popup-details');
    const popupClose = document.getElementById('popup-close');

    let hotspots = [];
    let visible = true;
    let activeId = null;

    const projVec = new THREE.Vector3();

    function closePopup() {
      activeId = null;
      popupEl.classList.add('hidden');
      hotspots.forEach((h) => h.el.classList.remove('selected'));
    }

    popupClose.addEventListener('click', closePopup);

    function openHotspot(h) {
      activeId = h.id;
      popupTitle.textContent = h.label;
      popupText.textContent = h.popup;
      popupDetails.textContent = h.details || '';
      popupEl.classList.remove('hidden');

      hotspots.forEach((item) => {
        item.el.classList.toggle('selected', item.id === h.id);
      });

      if (onSelectCallback) {
        onSelectCallback(h);
      }
    }

    function setHotspots(defs) {
      // Clear previous markers
      layer.innerHTML = '';
      hotspots = [];
      closePopup();

      defs.forEach((def) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'hotspot-marker';
        btn.innerHTML = `<span class="hotspot-pulse"></span><span>${def.label}</span>`;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (activeId === def.id) {
            closePopup();
          } else {
            openHotspot(item);
          }
        });
        layer.appendChild(btn);

        const item = {
          id: def.id,
          label: def.label,
          popup: def.popup,
          details: def.details || '',
          getPos: def.getPos,
          focusCam: def.focusCam || null,
          el: btn
        };
        hotspots.push(item);
      });
    }

    function setVisible(v) {
      visible = v;
      layer.classList.toggle('hidden', !v);
      if (!v) closePopup();
    }

    function update(viewportWidth, viewportHeight) {
      if (!visible) return;
      for (let i = 0; i < hotspots.length; i++) {
        const h = hotspots[i];
        const worldPos = h.getPos();
        if (!worldPos) {
          h.el.style.display = 'none';
          continue;
        }
        projVec.set(worldPos.x, worldPos.y, worldPos.z);
        projVec.project(camera);

        // Hide if behind camera
        if (projVec.z > 1.0 || projVec.z < -1.0) {
          h.el.style.display = 'none';
          continue;
        }

        const sx = (projVec.x * 0.5 + 0.5) * viewportWidth;
        const sy = (-projVec.y * 0.5 + 0.5) * viewportHeight;

        if (sx < -40 || sx > viewportWidth + 40 || sy < -40 || sy > viewportHeight + 40) {
          h.el.style.display = 'none';
          continue;
        }

        h.el.style.display = 'inline-flex';
        h.el.style.left = `${sx.toFixed(1)}px`;
        h.el.style.top = `${sy.toFixed(1)}px`;
      }
    }

    return {
      setHotspots,
      setVisible,
      isVisible: () => visible,
      closePopup,
      openById(id) {
        const found = hotspots.find((h) => h.id === id);
        if (found) openHotspot(found);
      },
      update
    };
  }

  GS.Hotspots = { createHotspotManager };
})(window.GlacierSim);
