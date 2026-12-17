/* ==========================================================================
   GeoAtlas — De Geo (10e editie · havo/vwo) Hoofdstuk- & Paragraafnavigatie
   Leerjaar (Klas 1–3) → Hoofdstuk (H1–H8) → Paragraaf (§x.1–§x.4)
   ========================================================================== */

window.GeoGallery = (function () {
  'use strict';

  let onOpenModelCb = null;
  let onRouteChangeCb = null;

  let activeGradeId = 'klas-1';
  let activeChapterId = null;
  let onlyWithContent = false;
  let searchQuery = '';

  let gradeTabsEl = null;
  let filterWrapEl = null;
  let searchInputEl = null;
  let countEl = null;
  let contentEl = null;

  function getModelById(modelId) {
    if (!window.GEO_ATLAS_DATA || !window.GEO_ATLAS_DATA.models) return null;
    return window.GEO_ATLAS_DATA.models.find((m) => m.id === modelId) || null;
  }

  function resolveItem(ref) {
    if (!ref) return null;
    if (ref.type === 'model') {
      const m = getModelById(ref.id);
      if (!m) return null;
      return { kind: 'model', data: m };
    }
    if (ref.type === 'page') {
      const res = window.DE_GEO_CURRICULUM && window.DE_GEO_CURRICULUM.resources[ref.id];
      if (!res) return null;
      return { kind: 'page', data: res };
    }
    return null;
  }

  function renderModelCard(m, curriculumBadge) {
    return `
      <article class="model-card curriculum-item-card" data-model-card="${m.id}">
        <div class="card-media-wrap">
          <img class="card-media" src="${m.previewImage}" alt="Geologische maquette: ${m.title}" loading="lazy" />
          <span class="card-plate-tag">${curriculumBadge || m.plate}</span>
          ${m.workInProgress ? '<span class="card-wip-tag">Work in progress</span>' : ''}
        </div>
        <div class="card-body">
          <div class="card-meta-row">
            <span class="card-theme">${m.theme}</span>
            <span class="card-difficulty">${m.plate}</span>
          </div>
          <h4 class="card-title">${m.title}</h4>
          <p class="card-desc">${m.shortDesc}</p>
          ${m.workInProgress ? '<p class="card-wip-note">Work in progress — dit 3D-model is nog in ontwikkeling.</p>' : ''}
          <div class="card-footer">
            <span class="card-region" title="${m.region}">${m.region}</span>
            <button type="button" class="btn-open-model" data-open-model="${m.id}">
              Open 3D-model <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderPageResourceCard(res, curriculumBadge) {
    const graphicSvg = res.id === 'australieKaart'
      ? `
        <svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="320" height="200" fill="#122634" />
          <g opacity="0.22" stroke="#C9B28A" stroke-width="0.7">
            <line x1="0" y1="50" x2="320" y2="50" />
            <line x1="0" y1="100" x2="320" y2="100" stroke="#D96B59" stroke-dasharray="4 3" opacity="0.7" />
            <line x1="0" y1="150" x2="320" y2="150" />
            <line x1="80" y1="0" x2="80" y2="200" />
            <line x1="160" y1="0" x2="160" y2="200" />
            <line x1="240" y1="0" x2="240" y2="200" />
          </g>
          <!-- Australië met thematische lagen (woestijn, kustgroen, koraalrif) -->
          <path d="M88 74 L122 52 L154 48 L172 64 L196 42 L222 72 L238 110 L228 142 L204 156 L174 148 L150 134 L112 138 L84 128 L78 100 Z" fill="#E6C987" stroke="#F6E6C8" stroke-width="1.3" />
          <path d="M196 42 L222 72 L238 110 L228 142 L204 156 L192 146 L208 116 L200 76 Z" fill="#2E7D5E" opacity="0.88" />
          <path d="M84 128 L104 114 L112 138 Z" fill="#2E7D5E" opacity="0.82" />
          <path d="M214 48 Q242 74 248 104" stroke="#5CE1E6" stroke-width="4" stroke-linecap="round" stroke-dasharray="5 4" opacity="0.85" />
          <path d="M196 164 L212 162 L208 175 L198 174 Z" fill="#2E7D5E" stroke="#F6E6C8" stroke-width="1" />
          <!-- Oranje schaalvergelijking (Nederland) over de Outback -->
          <path d="M148 92 L158 88 L162 98 L154 106 L146 101 Z" fill="#D95F02" stroke="#FAF9F5" stroke-width="1.4" />
          <!-- Laag-icoon badges linksonder -->
          <g transform="translate(18, 162)">
            <rect x="0" y="0" width="14" height="14" rx="3" fill="#2E7D5E" />
            <rect x="20" y="0" width="14" height="14" rx="3" fill="#4FA3D9" />
            <rect x="40" y="0" width="14" height="14" rx="3" fill="#9E3B8A" />
            <rect x="60" y="0" width="14" height="14" rx="3" fill="#D95F02" />
          </g>
        </svg>
      `
      : res.id === 'australieH1'
      ? `
        <svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="320" height="200" fill="#122634" />
          <g opacity="0.22" stroke="#C9B28A" stroke-width="0.7">
            <line x1="0" y1="45" x2="320" y2="45" />
            <line x1="0" y1="100" x2="320" y2="100" />
            <line x1="0" y1="155" x2="320" y2="155" />
            <line x1="80" y1="0" x2="80" y2="200" />
            <line x1="160" y1="0" x2="160" y2="200" />
            <line x1="240" y1="0" x2="240" y2="200" />
          </g>
          <!-- Gestileerd Australië + Tasmanië -->
          <path d="M98 78 L128 58 L156 54 L172 68 L194 48 L216 74 L232 108 L224 136 L202 150 L176 144 L154 130 L118 134 L94 126 L88 102 Z" fill="#C98A54" stroke="#F6E6C8" stroke-width="1.4" opacity="0.92" />
          <path d="M196 160 L210 158 L207 170 L198 169 Z" fill="#C98A54" stroke="#F6E6C8" stroke-width="1.1" opacity="0.92" />
          <!-- Gestileerde liniaal & meting -->
          <line x1="160" y1="98" x2="218" y2="132" stroke="#FAF9F5" stroke-width="2" stroke-dasharray="4 3" />
          <circle cx="160" cy="98" r="4" fill="#214037" stroke="#FAF9F5" stroke-width="1.5" />
          <circle cx="218" cy="132" r="4.5" fill="#D96B59" stroke="#FAF9F5" stroke-width="1.5" />
          <!-- Noordpijl & schaalstok -->
          <g transform="translate(274, 24)" fill="#E8DEC9">
            <polygon points="10,4 15,20 10,16 5,20" />
            <text x="10" y="32" text-anchor="middle" font-size="9" font-family="IBM Plex Mono, monospace" fill="#E8DEC9">N</text>
          </g>
          <rect x="24" y="170" width="44" height="5" fill="#FAF9F5" />
          <rect x="68" y="170" width="44" height="5" fill="#C9B28A" />
        </svg>
      `
      : res.id === 'migratieEuropa'
      ? `
        <svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="320" height="200" fill="#122634" />
          <g opacity="0.2" stroke="#C9B28A" stroke-width="0.7">
            <line x1="0" y1="50" x2="320" y2="50" />
            <line x1="0" y1="100" x2="320" y2="100" />
            <line x1="0" y1="150" x2="320" y2="150" />
            <line x1="80" y1="0" x2="80" y2="200" />
            <line x1="160" y1="0" x2="160" y2="200" />
            <line x1="240" y1="0" x2="240" y2="200" />
          </g>
          <!-- Gestileerde Europa- & Middellandse Zee-silhouetten -->
          <path d="M98 46 L146 38 L194 42 L222 68 L198 92 L176 88 L158 106 L148 92 L120 96 L94 86 Z" fill="#214037" stroke="#85B89E" stroke-width="1.2" opacity="0.92" />
          <path d="M72 132 L134 126 L192 134 L240 132 L252 178 L66 178 Z" fill="#2A3E4A" stroke="#7A94A3" stroke-width="0.9" opacity="0.7" />
          <path d="M214 96 L284 94 L292 130 L216 126 Z" fill="#2A3E4A" stroke="#7A94A3" stroke-width="0.9" opacity="0.7" />
          <!-- Gestileerde migratie-pijlen richting Europa -->
          <path d="M62 162 C60 134, 72 114, 102 90" stroke="#A65E84" stroke-width="2.6" stroke-linecap="round" />
          <path d="M148 164 C146 138, 152 118, 154 96" stroke="#D96B59" stroke-width="3.2" stroke-linecap="round" />
          <path d="M256 122 C230 116, 208 106, 186 86" stroke="#E09B4B" stroke-width="2.8" stroke-linecap="round" />
          <path d="M262 64 C236 62, 214 66, 182 68" stroke="#5B9BB8" stroke-width="3.4" stroke-linecap="round" />
          <circle cx="102" cy="90" r="3.2" fill="#FAF9F5" />
          <circle cx="154" cy="96" r="3.5" fill="#FAF9F5" />
          <circle cx="186" cy="86" r="3.2" fill="#FAF9F5" />
          <circle cx="182" cy="68" r="3.4" fill="#FAF9F5" />
        </svg>
      `
      : `
        <svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="320" height="200" fill="#122634" />
          <g opacity="0.22" stroke="#C9B28A" stroke-width="0.8">
            <line x1="28" y1="40" x2="292" y2="40" />
            <line x1="28" y1="80" x2="292" y2="80" />
            <line x1="28" y1="120" x2="292" y2="120" />
            <line x1="28" y1="160" x2="292" y2="160" />
          </g>
          <!-- Gestileerde bevolkingspiramide + demografische transitiecurve -->
          <g fill="#C9B28A" opacity="0.88">
            <rect x="64" y="142" width="46" height="12" rx="1.5" />
            <rect x="72" y="126" width="38" height="12" rx="1.5" />
            <rect x="78" y="110" width="32" height="12" rx="1.5" />
            <rect x="85" y="94" width="25" height="12" rx="1.5" />
            <rect x="92" y="78" width="18" height="12" rx="1.5" />
            <rect x="99" y="62" width="11" height="12" rx="1.5" />
          </g>
          <g fill="#5B9BB8" opacity="0.9">
            <rect x="114" y="142" width="45" height="12" rx="1.5" />
            <rect x="114" y="126" width="37" height="12" rx="1.5" />
            <rect x="114" y="110" width="31" height="12" rx="1.5" />
            <rect x="114" y="94" width="25" height="12" rx="1.5" />
            <rect x="114" y="78" width="19" height="12" rx="1.5" />
            <rect x="114" y="62" width="12" height="12" rx="1.5" />
          </g>
          <path d="M188 64 C214 66, 224 114, 246 130 C262 142, 276 146, 290 148" stroke="#E8DEC9" stroke-width="2.4" stroke-linecap="round" />
          <path d="M188 70 C206 72, 214 134, 236 146 C256 154, 274 152, 290 150" stroke="#7AC29A" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="4 3" />
          <circle cx="246" cy="130" r="3.5" fill="#E8DEC9" />
          <circle cx="236" cy="146" r="3.5" fill="#7AC29A" />
        </svg>
      `;

    return `
      <article class="model-card curriculum-item-card page-resource-card" data-page-url="${res.url}">
        <div class="card-media-wrap page-resource-media">
          <div class="page-resource-graphic" aria-hidden="true">
            ${graphicSvg}
          </div>
          <span class="card-plate-tag">${curriculumBadge || res.badge}</span>
          <span class="card-data-tag">${res.tag || 'Live API'}</span>
        </div>
        <div class="card-body">
          <div class="card-meta-row">
            <span class="card-theme">${res.theme}</span>
            <span class="card-difficulty">${res.badge}</span>
          </div>
          <h4 class="card-title">${res.title}</h4>
          <p class="card-desc">${res.shortDesc}</p>
          <div class="card-footer">
            <span class="card-region" title="${res.region}">${res.region}</span>
            <a href="${res.url}" class="btn-open-model">
              ${res.ctaLabel || 'Open onderdeel'} <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </article>
    `;
  }

  function renderResolvedCard(resolved, badge) {
    if (!resolved) return '';
    if (resolved.kind === 'model') return renderModelCard(resolved.data, badge);
    if (resolved.kind === 'page') return renderPageResourceCard(resolved.data, badge);
    return '';
  }

  function bindCardEvents(rootEl) {
    rootEl.querySelectorAll('[data-open-model]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (onOpenModelCb) onOpenModelCb(btn.dataset.openModel);
      });
    });

    rootEl.querySelectorAll('[data-model-card]').forEach((card) => {
      card.addEventListener('click', () => {
        if (onOpenModelCb) onOpenModelCb(card.dataset.modelCard);
      });
    });

    rootEl.querySelectorAll('[data-page-url]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('a')) return;
        window.location.href = card.dataset.pageUrl;
      });
    });
  }

  function updateGradeTabsUI() {
    if (!gradeTabsEl || !window.DE_GEO_CURRICULUM) return;
    const curriculum = window.DE_GEO_CURRICULUM;
    gradeTabsEl.innerHTML = curriculum.grades.map((g) => {
      const count = curriculum.countGradeItems(g);
      const isActive = !searchQuery && g.id === activeGradeId;
      return `
        <button type="button" class="degeo-grade-tab ${isActive ? 'is-active' : ''}"
                data-grade-id="${g.id}" role="tab" aria-selected="${isActive}">
          <span class="grade-tab-label">${g.shortLabel}</span>
          <span class="grade-tab-count" title="${count} interactieve onderdelen in ${g.shortLabel}">${count}</span>
        </button>
      `;
    }).join('');
  }

  function renderSearchResults(q) {
    const curriculum = window.DE_GEO_CURRICULUM;
    const term = q.toLowerCase();
    const matches = [];

    curriculum.grades.forEach((grade) => {
      grade.chapters.forEach((chapter) => {
        const chHay = `${grade.shortLabel} ${chapter.code} ${chapter.title} ${chapter.theme} ${chapter.summary}`.toLowerCase();
        chapter.paragraphs.forEach((para) => {
          const resolvedItems = (para.items || []).map(resolveItem).filter(Boolean);
          const itemHay = resolvedItems.map((r) => `${r.data.title} ${r.data.subtitle || ''} ${r.data.shortDesc || ''} ${r.data.theme || ''} ${r.data.region || ''}`).join(' ').toLowerCase();
          const paraHay = `${para.code} ${para.title} ${chHay} ${itemHay}`.toLowerCase();
          if (paraHay.includes(term)) {
            matches.push({ grade, chapter, para, resolvedItems });
          }
        });
      });
    });

    if (countEl) {
      countEl.textContent = `${matches.length} ${matches.length === 1 ? 'paragraaf' : 'paragrafen'} gevonden`;
    }

    if (matches.length === 0) {
      contentEl.innerHTML = `
        <div class="gallery-empty">
          Geen hoofdstukken, paragrafen of modellen gevonden voor “${q}”.
        </div>
      `;
      return;
    }

    contentEl.innerHTML = `
      <div class="degeo-search-results">
        ${matches.map(({ grade, chapter, para, resolvedItems }) => `
          <div class="paragraph-block ${resolvedItems.length > 0 ? 'has-items' : 'is-empty'}">
            <div class="paragraph-head">
              <div class="paragraph-title-group">
                <button type="button" class="para-breadcrumb-btn" data-open-chapter="${chapter.id}" data-scroll-para="${para.id}">
                  ${grade.shortLabel} · ${chapter.code} ${chapter.title} →
                </button>
                <div class="paragraph-heading-row">
                  <span class="paragraph-code mono-note">${para.code}</span>
                  <h3 class="paragraph-title">${para.title}</h3>
                </div>
              </div>
              <span class="paragraph-status-pill ${resolvedItems.length > 0 ? 'has-content' : ''}">
                ${resolvedItems.length > 0
                  ? `${resolvedItems.length} ${resolvedItems.length === 1 ? 'onderdeel' : 'onderdelen'}`
                  : 'Binnenkort'}
              </span>
            </div>
            ${resolvedItems.length > 0
              ? `<div class="paragraph-cards-grid">${resolvedItems.map((r) => renderResolvedCard(r, `${grade.shortLabel} · ${chapter.code} ${para.code}`)).join('')}</div>`
              : `<p class="paragraph-empty-note">Nog geen 3D-model of databron gekoppeld aan deze paragraaf.</p>`}
          </div>
        `).join('')}
      </div>
    `;

    bindCardEvents(contentEl);
    contentEl.querySelectorAll('[data-open-chapter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        searchQuery = '';
        if (searchInputEl) searchInputEl.value = '';
        openChapter(btn.dataset.openChapter, btn.dataset.scrollPara || null, true);
      });
    });
  }

  function renderGradeOverview(grade) {
    const curriculum = window.DE_GEO_CURRICULUM;
    const chapters = onlyWithContent
      ? grade.chapters.filter((ch) => curriculum.countChapterItems(ch) > 0)
      : grade.chapters;

    const totalItems = curriculum.countGradeItems(grade);
    if (countEl) {
      countEl.textContent = `${chapters.length} ${chapters.length === 1 ? 'hoofdstuk' : 'hoofdstukken'} · ${totalItems} ${totalItems === 1 ? 'onderdeel' : 'onderdelen'}`;
    }

    if (chapters.length === 0) {
      contentEl.innerHTML = `
        <div class="gallery-empty">
          Er zijn nog geen modellen gekoppeld aan hoofdstukken in ${grade.shortLabel}. Schakel “Alle hoofdstukken” in om de volledige inhoudsopgave te bekijken.
        </div>
      `;
      return;
    }

    contentEl.innerHTML = `
      <div class="degeo-grade-intro">
        <div>
          <span class="mono-note degeo-edition-kicker">${grade.subtitle}</span>
          <h3 class="degeo-grade-title">${grade.title}</h3>
        </div>
        <p class="degeo-grade-desc">${grade.description}</p>
      </div>

      <div class="chapters-grid">
        ${chapters.map((ch) => {
          const itemCount = curriculum.countChapterItems(ch);
          const hasItems = itemCount > 0;
          return `
            <article class="chapter-card ${hasItems ? 'has-items' : ''}" data-chapter-card="${ch.id}">
              <div class="chapter-card-top">
                <div class="chapter-badge-row">
                  <span class="chapter-code-badge">${ch.code}</span>
                  <span class="chapter-theme-label">${ch.theme}</span>
                </div>
                <span class="chapter-count-pill ${hasItems ? 'is-populated' : ''}">
                  ${hasItems
                    ? `${itemCount} ${itemCount === 1 ? 'onderdeel' : 'onderdelen'}`
                    : `${ch.paragraphs.length} paragrafen`}
                </span>
              </div>

              <h4 class="chapter-card-title">${ch.title}</h4>
              <p class="chapter-card-summary">${ch.summary}</p>

              <ul class="chapter-para-preview" aria-label="Paragrafen van ${ch.code} ${ch.title}">
                ${ch.paragraphs.map((p) => {
                  const resolved = (p.items || []).map(resolveItem).filter(Boolean);
                  const paraHasItems = resolved.length > 0;
                  return `
                    <li>
                      <button type="button" class="para-preview-btn ${paraHasItems ? 'has-items' : ''}"
                              data-open-chapter="${ch.id}" data-scroll-para="${p.id}">
                        <span class="para-preview-dot" aria-hidden="true"></span>
                        <span class="para-preview-code mono-note">${p.code}</span>
                        <span class="para-preview-title">${p.title}</span>
                        ${paraHasItems
                          ? `<span class="para-preview-tags">${resolved.map((r) => `<span class="para-mini-tag">${r.data.title}</span>`).join('')}</span>`
                          : ''}
                      </button>
                    </li>
                  `;
                }).join('')}
              </ul>

              <div class="chapter-card-footer">
                <span class="mono-note">${grade.shortLabel} · Hoofdstuk ${ch.number}</span>
                <button type="button" class="btn-open-chapter" data-open-chapter="${ch.id}">
                  Open paragrafen <span aria-hidden="true">→</span>
                </button>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;

    contentEl.querySelectorAll('[data-open-chapter]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openChapter(btn.dataset.openChapter, btn.dataset.scrollPara || null, true);
      });
    });

    contentEl.querySelectorAll('[data-chapter-card]').forEach((card) => {
      card.addEventListener('click', () => {
        openChapter(card.dataset.chapterCard, null, true);
      });
    });
  }

  function renderChapterDetail(grade, chapter, scrollToParagraphId) {
    const curriculum = window.DE_GEO_CURRICULUM;
    const chIdx = grade.chapters.findIndex((c) => c.id === chapter.id);
    const prevCh = chIdx > 0 ? grade.chapters[chIdx - 1] : null;
    const nextCh = chIdx < grade.chapters.length - 1 ? grade.chapters[chIdx + 1] : null;
    const itemCount = curriculum.countChapterItems(chapter);

    if (countEl) {
      countEl.textContent = `${grade.shortLabel} · ${chapter.code} · ${chapter.paragraphs.length} paragrafen (${itemCount} ${itemCount === 1 ? 'onderdeel' : 'onderdelen'})`;
    }

    contentEl.innerHTML = `
      <div class="chapter-detail-view">
        <div class="chapter-detail-nav">
          <button type="button" class="btn-back-chapters" id="btn-back-chapters">
            <span aria-hidden="true">←</span> Alle hoofdstukken (${grade.shortLabel})
          </button>

          <div class="chapter-sibling-nav">
            <button type="button" class="sibling-ch-btn" id="btn-prev-chapter" ${prevCh ? `data-goto-ch="${prevCh.id}"` : 'disabled'}>
              ← ${prevCh ? `${prevCh.code} ${prevCh.title}` : 'Vorige'}
            </button>
            <button type="button" class="sibling-ch-btn" id="btn-next-chapter" ${nextCh ? `data-goto-ch="${nextCh.id}"` : 'disabled'}>
              ${nextCh ? `${nextCh.code} ${nextCh.title}` : 'Volgende'} →
            </button>
          </div>
        </div>

        <header class="chapter-detail-header">
          <div class="chapter-detail-kicker mono-note">
            ${curriculum.methodName} (${curriculum.edition}) · ${grade.shortLabel} · Hoofdstuk ${chapter.number} · ${chapter.theme}
          </div>
          <h3 class="chapter-detail-title">${chapter.code} · ${chapter.title}</h3>
          <p class="chapter-detail-summary">${chapter.summary}</p>

          <nav class="paragraph-jump-strip" aria-label="Ga direct naar paragraaf">
            ${chapter.paragraphs.map((p) => {
              const cnt = (p.items || []).length;
              return `
                <button type="button" class="para-jump-pill ${cnt > 0 ? 'has-items' : ''}" data-jump-para="${p.id}">
                  <span class="para-jump-dot" aria-hidden="true"></span>
                  <span class="mono-note">${p.code}</span>
                  <span>${p.title}</span>
                </button>
              `;
            }).join('')}
          </nav>
        </header>

        <div class="paragraphs-stack">
          ${chapter.paragraphs.map((p) => {
            const resolvedItems = (p.items || []).map(resolveItem).filter(Boolean);
            const hasItems = resolvedItems.length > 0;
            return `
              <section class="paragraph-block ${hasItems ? 'has-items' : 'is-empty'}" id="para-${p.id}" aria-labelledby="heading-${p.id}">
                <div class="paragraph-head">
                  <div class="paragraph-heading-row">
                    <span class="paragraph-code mono-note">${p.code}</span>
                    <h4 class="paragraph-title" id="heading-${p.id}">${p.title}</h4>
                  </div>
                  <span class="paragraph-status-pill ${hasItems ? 'has-content' : ''}">
                    ${hasItems
                      ? `${resolvedItems.length} ${resolvedItems.length === 1 ? 'onderdeel' : 'onderdelen'}`
                      : 'Nog geen model'}
                  </span>
                </div>

                ${hasItems
                  ? `<div class="paragraph-cards-grid">
                      ${resolvedItems.map((r) => renderResolvedCard(r, `${grade.shortLabel} · ${chapter.code} ${p.code}`)).join('')}
                    </div>`
                  : `<p class="paragraph-empty-note">Voor ${p.code} (${p.title}) is nog geen interactief 3D-model of databron toegevoegd.</p>`}
              </section>
            `;
          }).join('')}
        </div>
      </div>
    `;

    bindCardEvents(contentEl);

    const backBtn = document.getElementById('btn-back-chapters');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        showOverview(grade.id, true);
      });
    }

    contentEl.querySelectorAll('[data-goto-ch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openChapter(btn.dataset.gotoCh, null, true);
      });
    });

    contentEl.querySelectorAll('[data-jump-para]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(`para-${btn.dataset.jumpPara}`);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          target.classList.add('is-highlighted');
          setTimeout(() => target.classList.remove('is-highlighted'), 1400);
        }
      });
    });

    if (scrollToParagraphId) {
      requestAnimationFrame(() => {
        const target = document.getElementById(`para-${scrollToParagraphId}`);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          target.classList.add('is-highlighted');
          setTimeout(() => target.classList.remove('is-highlighted'), 1600);
        }
      });
    }
  }

  function render(scrollToParagraphId = null) {
    if (!contentEl || !window.DE_GEO_CURRICULUM) return;
    const curriculum = window.DE_GEO_CURRICULUM;

    updateGradeTabsUI();

    const trimmed = searchQuery.trim();
    if (trimmed.length > 0) {
      renderSearchResults(trimmed);
      return;
    }

    const grade = curriculum.grades.find((g) => g.id === activeGradeId) || curriculum.grades[0];
    if (activeChapterId) {
      const ch = grade.chapters.find((c) => c.id === activeChapterId);
      if (ch) {
        renderChapterDetail(grade, ch, scrollToParagraphId);
        return;
      }
      activeChapterId = null;
    }

    renderGradeOverview(grade);
  }

  function selectGrade(gradeId, pushHash = false) {
    if (!window.DE_GEO_CURRICULUM) return;
    const exists = window.DE_GEO_CURRICULUM.grades.some((g) => g.id === gradeId);
    if (!exists) return;
    activeGradeId = gradeId;
    activeChapterId = null;
    searchQuery = '';
    if (searchInputEl) searchInputEl.value = '';
    render();
    if (pushHash && onRouteChangeCb) {
      onRouteChangeCb(`#${gradeId}`);
    }
  }

  function showOverview(gradeId, pushHash = false) {
    if (gradeId) activeGradeId = gradeId;
    activeChapterId = null;
    render();
    if (pushHash && onRouteChangeCb) {
      onRouteChangeCb(`#${activeGradeId}`);
    }
  }

  function openChapter(chapterId, scrollToParagraphId = null, pushHash = false) {
    if (!window.DE_GEO_CURRICULUM) return;
    const found = window.DE_GEO_CURRICULUM.findChapter(chapterId);
    if (!found) return;
    activeGradeId = found.grade.id;
    activeChapterId = found.chapter.id;
    render(scrollToParagraphId);
    if (pushHash && onRouteChangeCb) {
      const nextHash = scrollToParagraphId
        ? `#paragraaf/${scrollToParagraphId}`
        : `#hoofdstuk/${chapterId}`;
      onRouteChangeCb(nextHash);
    }
  }

  function openParagraph(paragraphId, pushHash = false) {
    if (!window.DE_GEO_CURRICULUM) return;
    const found = window.DE_GEO_CURRICULUM.findParagraph(paragraphId);
    if (!found) return;
    openChapter(found.chapter.id, found.paragraph.id, pushHash);
  }

  function init(onOpenModel, onRouteChange) {
    onOpenModelCb = onOpenModel;
    onRouteChangeCb = onRouteChange || null;

    gradeTabsEl = document.getElementById('degeo-grade-tabs');
    filterWrapEl = document.getElementById('degeo-content-filter');
    searchInputEl = document.getElementById('degeo-search-input');
    countEl = document.getElementById('collection-count');
    contentEl = document.getElementById('models-gallery');

    if (!contentEl || !window.DE_GEO_CURRICULUM) return;

    if (gradeTabsEl) {
      gradeTabsEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-grade-id]');
        if (!btn) return;
        selectGrade(btn.dataset.gradeId, true);
      });
    }

    if (filterWrapEl) {
      filterWrapEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-content-mode]');
        if (!btn) return;
        onlyWithContent = btn.dataset.contentMode === 'populated';
        filterWrapEl.querySelectorAll('[data-content-mode]').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
        if (activeChapterId) activeChapterId = null;
        render();
      });
    }

    if (searchInputEl) {
      searchInputEl.addEventListener('input', () => {
        searchQuery = searchInputEl.value || '';
        render();
      });
    }

    render();
  }

  return {
    init,
    selectGrade,
    showOverview,
    openChapter,
    openParagraph
  };
})();
