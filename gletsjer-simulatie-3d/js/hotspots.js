/* 3D-to-2D Projected Interactive Dutch Educational Hotspots & Popup Manager */
window.GlacierSim = window.GlacierSim || {};

(function (GS) {
  function createHotspotManager(camera, onSelectCallback) {
    const layer = document.getElementById('hotspots-layer');
    const popupEl = document.getElementById('hotspot-popup');
    const popupTitle = document.getElementById('popup-title');
    const popupText = document.getElementById('popup-text');
    const popupDetails = document.getElementById('popup-details');
    const popupPhotoWrap = document.getElementById('popup-photo-wrap');
    const popupPhotoBtn = document.getElementById('popup-photo-btn');
    const popupPhotoImg = document.getElementById('popup-photo-img');
    const popupPhotoCaption = document.getElementById('popup-photo-caption');
    const popupClose = document.getElementById('popup-close');

    let hotspots = [];
    let visible = true;
    let activeId = null;
    let currentPopupPhoto = null;

    const projVec = new THREE.Vector3();

    function resolvePhotoSrc(photo) {
      if (!photo) return '';
      if (photo.key && GS.PHOTO_DATA_URIS && GS.PHOTO_DATA_URIS[photo.key]) {
        return GS.PHOTO_DATA_URIS[photo.key];
      }
      if (photo.key === 'retreat' && GS.RETREAT_PHOTO_DATA_URI) {
        return GS.RETREAT_PHOTO_DATA_URI;
      }
      return photo.src || '';
    }

    if (popupPhotoBtn) {
      popupPhotoBtn.addEventListener('click', () => {
        if (currentPopupPhoto && GS.openPhotoLightbox) {
          GS.openPhotoLightbox(
            resolvePhotoSrc(currentPopupPhoto),
            currentPopupPhoto.title || popupTitle.textContent,
            currentPopupPhoto.caption || '',
            !!currentPopupPhoto.contain
          );
        }
      });
    }

    function closePopup() {
      activeId = null;
      currentPopupPhoto = null;
      popupEl.classList.add('hidden');
      if (popupPhotoWrap) popupPhotoWrap.classList.add('hidden');
      hotspots.forEach((h) => h.el.classList.remove('selected'));
    }

    popupClose.addEventListener('click', closePopup);

    function openHotspot(h) {
      activeId = h.id;
      currentPopupPhoto = h.photo || null;
      popupTitle.textContent = h.label;
      popupText.textContent = h.popup;
      popupDetails.textContent = h.details || '';

      if (popupPhotoWrap && popupPhotoImg && popupPhotoCaption) {
        if (h.photo) {
          popupPhotoImg.src = resolvePhotoSrc(h.photo);
          popupPhotoImg.alt = h.photo.alt || h.label;
          popupPhotoCaption.textContent = h.photo.caption || '';
          if (popupPhotoBtn) {
            popupPhotoBtn.classList.toggle('is-diagram', !!h.photo.contain);
          }
          popupPhotoWrap.classList.remove('hidden');
        } else {
          popupPhotoWrap.classList.add('hidden');
        }
      }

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
          photo: def.photo || null,
          getPos: def.getPos,
          focusCam: def.focusCam || null,
          el: btn,
          lastVisible: false,
          lastX: -9999,
          lastY: -9999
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
          if (h.lastVisible) {
            h.el.style.display = 'none';
            h.lastVisible = false;
          }
          continue;
        }
        projVec.set(worldPos.x, worldPos.y, worldPos.z);
        projVec.project(camera);

        // Hide if behind camera
        if (projVec.z > 1.0 || projVec.z < -1.0) {
          if (h.lastVisible) {
            h.el.style.display = 'none';
            h.lastVisible = false;
          }
          continue;
        }

        const sx = Math.round(((projVec.x * 0.5 + 0.5) * viewportWidth) * 2) * 0.5;
        const sy = Math.round(((-projVec.y * 0.5 + 0.5) * viewportHeight) * 2) * 0.5;

        if (sx < -40 || sx > viewportWidth + 40 || sy < -40 || sy > viewportHeight + 40) {
          if (h.lastVisible) {
            h.el.style.display = 'none';
            h.lastVisible = false;
          }
          continue;
        }

        if (!h.lastVisible) {
          h.el.style.display = 'inline-flex';
          h.lastVisible = true;
        }
        if (sx !== h.lastX || sy !== h.lastY) {
          h.el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
          h.lastX = sx;
          h.lastY = sy;
        }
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
