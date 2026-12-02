(function () {
  const { layouts, comparePhases, motions, refs } = window.ELECTION_DATA;

  const thumbUrl = (driveId) => "https://lh3.googleusercontent.com/d/" + driveId + "=w960";
  const fullUrl = (driveId) => "https://lh3.googleusercontent.com/d/" + driveId + "=s0";
  const driveViewUrl = (driveId) => "https://drive.google.com/file/d/" + driveId + "/view";
  const drivePreviewUrl = (driveId) => "https://drive.google.com/file/d/" + driveId + "/preview";

  // ==================== PRESENTATION MODE ====================
  const presentBtn = document.getElementById("presentBtn");
  presentBtn.addEventListener("click", () => {
    document.body.classList.toggle("present-mode");
    const active = document.body.classList.contains("present-mode");
    presentBtn.textContent = active ? "退出寬螢幕" : "簡報寬螢幕";
    if (active && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (!active && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  });

  // ==================== SIDE-BY-SIDE COMPARISON ====================
  const phaseTabsEl = document.getElementById("phaseTabs");
  const compareGridEl = document.getElementById("compareGrid");
  let activePhaseId = comparePhases[1].id;

  function renderCompare() {
    phaseTabsEl.innerHTML = comparePhases
      .map(
        (p) =>
          `<button class="tab-btn ${p.id === activePhaseId ? "active" : ""}" data-phase="${p.id}" type="button">${p.label}</button>`
      )
      .join("");

    const phase = comparePhases.find((p) => p.id === activePhaseId);
    compareGridEl.innerHTML = phase.items
      .map(
        (it) => `
        <article class="compare-card">
          <div class="compare-img-wrap" data-open-file="${it.file}">
            <img src="${thumbUrl(it.driveId)}" alt="${it.title}" loading="lazy" referrerpolicy="no-referrer" />
            <span class="compare-channel-badge">${it.channel}</span>
          </div>
          <div class="compare-body">
            <h4>${it.title}</h4>
            <p>${it.desc}</p>
            <div class="verdict-chip">${it.verdict}</div>
          </div>
        </article>`
      )
      .join("");

    phaseTabsEl.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activePhaseId = btn.dataset.phase;
        renderCompare();
      });
    });

    compareGridEl.querySelectorAll("[data-open-file]").forEach((el) => {
      el.addEventListener("click", () => {
        const idx = layouts.findIndex((l) => l.file === el.dataset.openFile);
        if (idx >= 0) openLightbox(layouts, idx);
      });
    });
  }

  // ==================== 49-LAYOUT FILTERABLE GALLERY ====================
  const channels = ["全部", "東森 2026", "東森 2024", "TVBS 2026", "TVBS 2024", "三立 2024"];
  const cats = ["全部", "總統", "縣市長", "立委", "地圖版圖", "議員公投", "L型廣告", "開票前後"];
  let selChannel = "全部";
  let selCat = "全部";
  let searchQuery = "";
  let currentFiltered = [...layouts];

  const channelFiltersEl = document.getElementById("channelFilters");
  const catFiltersEl = document.getElementById("catFilters");
  const galleryGridEl = document.getElementById("galleryGrid");
  const galleryCountEl = document.getElementById("galleryCount");
  const searchInputEl = document.getElementById("searchInput");

  function renderFilters() {
    channelFiltersEl.innerHTML = channels
      .map(
        (ch) =>
          `<button class="filter-pill ${ch === selChannel ? "active" : ""}" data-ch="${ch}" type="button">${ch}</button>`
      )
      .join("");
    catFiltersEl.innerHTML = cats
      .map(
        (c) =>
          `<button class="filter-pill cat ${c === selCat ? "active" : ""}" data-cat="${c}" type="button">${c}</button>`
      )
      .join("");

    channelFiltersEl.querySelectorAll(".filter-pill").forEach((b) =>
      b.addEventListener("click", () => {
        selChannel = b.dataset.ch;
        renderFilters();
        renderGallery();
      })
    );
    catFiltersEl.querySelectorAll(".filter-pill").forEach((b) =>
      b.addEventListener("click", () => {
        selCat = b.dataset.cat;
        renderFilters();
        renderGallery();
      })
    );
  }

  function renderGallery() {
    const q = searchQuery.trim().toLowerCase();
    currentFiltered = layouts.filter((item) => {
      const okCh = selChannel === "全部" || item.channel === selChannel;
      const okCat = selCat === "全部" || item.cat === selCat;
      const okQ =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.analysis.toLowerCase().includes(q) ||
        item.channel.toLowerCase().includes(q);
      return okCh && okCat && okQ;
    });

    galleryCountEl.textContent = `顯示 ${currentFiltered.length} / ${layouts.length} 套鏡面（直連 Google 雲端無損 1080p 原圖，點擊全螢幕檢視）`;

    galleryGridEl.innerHTML = currentFiltered
      .map(
        (item, i) => `
        <article class="gallery-card" data-gidx="${i}">
          <div class="gallery-thumb">
            <img src="${thumbUrl(item.driveId)}" alt="${item.title}" loading="lazy" referrerpolicy="no-referrer" />
            <div class="gallery-tag-top">
              <span class="g-badge">${item.channel}</span>
              <span class="g-badge red">${item.cat}</span>
            </div>
          </div>
          <div class="gallery-info">
            <h4>${item.title}</h4>
            <p>${item.desc}</p>
          </div>
        </article>`
      )
      .join("");

    galleryGridEl.querySelectorAll(".gallery-card").forEach((card) => {
      card.addEventListener("click", () => {
        openLightbox(currentFiltered, Number(card.dataset.gidx));
      });
    });
  }

  searchInputEl.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderGallery();
  });

  document.querySelectorAll("[data-jump-channel]").forEach((el) => {
    el.addEventListener("click", () => {
      selChannel = el.dataset.jumpChannel;
      selCat = "全部";
      renderFilters();
      renderGallery();
      document.getElementById("gallery").scrollIntoView({ behavior: "smooth" });
    });
  });

  // ==================== MOTION & REFERENCE VIDEOS (GOOGLE DRIVE HD IFRAME) ====================
  function renderVideoGrid(containerId, items, darkCard) {
    const el = document.getElementById(containerId);
    el.innerHTML = items
      .map(
        (v) => `
        <article class="video-card ${darkCard ? "bento-dark" : "bento-light"}" style="border:1px solid ${darkCard ? "rgba(255,255,255,.12)" : "rgba(17,18,22,.1)"}">
          <div class="video-player-wrap">
            <iframe src="${drivePreviewUrl(v.driveId)}" allow="autoplay; fullscreen" allowfullscreen loading="lazy" title="${v.title}"></iframe>
          </div>
          <div class="video-meta">
            <div class="video-meta-top">
              <h4>${v.title}</h4>
              <div style="display:flex; gap:6px; align-items:center;">
                ${v.tag ? `<span class="g-badge red">${v.tag}</span>` : ""}
                <span class="g-badge">${v.duration}</span>
                <a class="drive-open-link" href="${driveViewUrl(v.driveId)}" target="_blank" rel="noopener">雲端原檔 ↗</a>
              </div>
            </div>
            <p>${v.desc}</p>
            <div class="takeaway-box">${v.takeaway}</div>
          </div>
        </article>`
      )
      .join("");
  }

  // ==================== LIGHTBOX (100% UNCOMPRESSED =s0 PNG) ====================
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lbImg");
  const lbTags = document.getElementById("lbTags");
  const lbTitle = document.getElementById("lbTitle");
  const lbDesc = document.getElementById("lbDesc");
  const lbAnalysis = document.getElementById("lbAnalysis");
  const lbCounter = document.getElementById("lbCounter");

  let lbList = [];
  let lbIndex = 0;

  function renderLightbox() {
    const item = lbList[lbIndex];
    if (!item) return;
    lbImg.referrerPolicy = "no-referrer";
    lbImg.src = fullUrl(item.driveId);
    lbImg.alt = item.title;
    lbTags.innerHTML = `
      <span class="g-badge">${item.channel}</span>
      <span class="g-badge red">${item.cat}</span>
      <span class="g-badge" style="background:#272830">${item.phase}</span>
      <a class="drive-open-link" href="${driveViewUrl(item.driveId)}" target="_blank" rel="noopener">雲端無損原圖 ↗</a>
    `;
    lbTitle.textContent = item.title;
    lbDesc.textContent = item.desc;
    lbAnalysis.textContent = item.analysis;
    lbCounter.textContent = `第 ${lbIndex + 1} / ${lbList.length} 張（原生無壓縮 1080p PNG｜鍵盤 ← / → 切換，ESC 關閉）`;
  }

  function openLightbox(list, idx) {
    lbList = list;
    lbIndex = idx;
    renderLightbox();
    lb.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lb.classList.remove("open");
    document.body.style.overflow = "";
  }

  document.getElementById("lbClose").addEventListener("click", closeLightbox);
  document.getElementById("lbPrev").addEventListener("click", () => {
    lbIndex = (lbIndex - 1 + lbList.length) % lbList.length;
    renderLightbox();
  });
  document.getElementById("lbNext").addEventListener("click", () => {
    lbIndex = (lbIndex + 1) % lbList.length;
    renderLightbox();
  });
  lb.addEventListener("click", (e) => {
    if (e.target === lb) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") {
      lbIndex = (lbIndex - 1 + lbList.length) % lbList.length;
      renderLightbox();
    }
    if (e.key === "ArrowRight") {
      lbIndex = (lbIndex + 1) % lbList.length;
      renderLightbox();
    }
  });

  renderCompare();
  renderFilters();
  renderGallery();
  renderVideoGrid("motionGrid", motions, true);
  renderVideoGrid("refGrid", refs, false);
})();
