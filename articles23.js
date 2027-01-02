// photo
;(() => {
  "use strict";
  const ALBUM_API_KEY = "AIzaSyCnlza3LeY9oDCUVxQ0ag-11vigcjf6RV0";
  const ALBUM_DB_URL = "https://photos-fbb91-default-rtdb.europe-west1.firebasedatabase.app";
  const ALBUM_SNAP_KEY = "dimper_album_snap_v2";
  const ALBUM_REST_AUTH_KEY = "dimper_album_rest_auth_v1";
 const ALBUM_PENDING_KEY = "dimper_album_pending_v1";
  const ALBUM_PENDING_TTL = 72 * 60 * 60 * 1000;
  let _pendingAlbumMem = null;

  const persistPendingAlbum = (list) => {
    _pendingAlbumMem = list;
    try {
      if (list.length) localStorage.setItem(ALBUM_PENDING_KEY, JSON.stringify(list));
      else localStorage.removeItem(ALBUM_PENDING_KEY);
    } catch (e) {}
  };

  const readRawPendingAlbum = () => {
    if (_pendingAlbumMem !== null) return _pendingAlbumMem;
    try {
      const raw = localStorage.getItem(ALBUM_PENDING_KEY);
      if (!raw) return (_pendingAlbumMem = []);
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr) || !arr.length) return (_pendingAlbumMem = []);
      const now = Date.now();
      const valid = arr.filter(it => it && it.url && (now - (it.ts || 0) < ALBUM_PENDING_TTL));
      if (valid.length !== arr.length) persistPendingAlbum(valid);
      else _pendingAlbumMem = valid;
      return _pendingAlbumMem;
    } catch (e) { return (_pendingAlbumMem = []); }
  };

  const savePendingAlbumPhoto = (item) => {
    const list = readRawPendingAlbum().filter(x => x.id !== item.id && x.url !== item.url);
    list.unshift(item);
    persistPendingAlbum(list.slice(0, 6));
  };

  const dropPendingAlbumPhoto = (idOrUrl) => {
    const prev = readRawPendingAlbum();
    if (!prev.length) return;
    const next = prev.filter(x => x.id !== idOrUrl && x.url !== idOrUrl);
    if (next.length !== prev.length) persistPendingAlbum(next);
  };

const getBaseAlbumLimit = () => {
    const vw = window.innerWidth || 390;
    return vw <= 768 ? 1 : (vw <= 992 ? 2 : 3);
  };
  const getAlbumStepSize = () => {
    const vw = window.innerWidth || 390;
    return vw <= 768 ? 4 : (vw <= 992 ? 6 : 9);
  };
  const calcNextAlbumLimit = (curLimit, totalCount) => {
    const next = curLimit + getAlbumStepSize();
    const orphanAllowance = (window.innerWidth || 390) <= 768 ? 1 : 2;
    return (totalCount > next && (totalCount - next) <= orphanAllowance) ? totalCount : next;
  };
  const scrollAlbumIntoPlaceAfterCollapse = () => {
    const albumEl = document.getElementById("school-album");
    if (!albumEl) return;
    const r = albumEl.getBoundingClientRect();
    if (r.top >= 72) return;
    const targetY = Math.max(0, Math.round(r.top + window.scrollY - 74));
    const dist = Math.abs(window.scrollY - targetY);
    const noAnim = dist > 1100 || document.documentElement.classList.contains("a11y-no-animations");
    window.scrollTo({ top: targetY, behavior: noAnim ? "auto" : "smooth" });
  };
  const syncAlbumPagerButtons = (shownCount, totalCount) => {
    const btnMore = document.getElementById("btn-load-more");
    const wrap = btnMore?.parentElement;
    if (!btnMore || !wrap) return;

    let btnCollapse = document.getElementById("btn-album-collapse");
    if (!btnCollapse) {
      btnCollapse = document.createElement("button");
      btnCollapse.type = "button";
      btnCollapse.id = "btn-album-collapse";
      btnCollapse.style.display = "none";
      btnCollapse.addEventListener("click", (e) => {
        e.preventDefault();
        if (navigator.vibrate && window.matchMedia?.("(pointer: coarse)").matches) navigator.vibrate(10);
        window.collapseAlbumPhotos?.();
      });
      wrap.appendChild(btnCollapse);
    }

    const baseLimit = getBaseAlbumLimit();
    const remaining = Math.max(0, totalCount - shownCount);
    const hasMore = remaining > 0;
    const isExpanded = shownCount > baseLimit && totalCount > baseLimit;

    if (hasMore) {
      btnMore.textContent = (!isExpanded && remaining <= getAlbumStepSize())
        ? `Δείτε όλες τις αναμνήσεις (${totalCount}) 👇`
        : `Περισσότερες αναμνήσεις (+${remaining}) 👇`;
      btnMore.style.display = "inline-flex";
    } else {
      btnMore.style.display = "none";
    }

    if (isExpanded) {
      btnCollapse.textContent = hasMore ? "Σύμπτυξη ▴" : "Λιγότερες αναμνήσεις ▴";
      btnCollapse.style.display = "inline-flex";
    } else {
      btnCollapse.style.display = "none";
    }

    wrap.classList.toggle("has-actions", hasMore || isExpanded);
  };

  const getMergedAlbumViewPhotos = (viewId, allApproved, limit) => {
    let rawPending = readRawPendingAlbum();
    if (rawPending.length && Array.isArray(allApproved) && allApproved.length) {
      const appIds = new Set(allApproved.map(p => p.id).filter(Boolean));
      const appUrls = new Set(allApproved.map(p => p.url).filter(Boolean));
      const stillPending = rawPending.filter(m => !appIds.has(m.id) && !appUrls.has(m.url));
      if (stillPending.length !== rawPending.length) {
        persistPendingAlbum(stillPending);
        rawPending = stillPending;
      }
    }
    const myForTheme = [];
    for (let i = 0; i < rawPending.length; i++) {
      const m = rawPending[i];
      if (!viewId || m.themeId === viewId) {
        myForTheme.push({ id: m.id, url: m.url, caption: m.caption || "", angle: 0, _pending: true });
      }
    }
    const combined = myForTheme.length ? myForTheme.concat(allApproved) : allApproved;
    const hasMore = combined.length > limit;
    return {
      photos: hasMore ? combined.slice(0, limit) : combined,
      allPhotos: combined,
      hasMore
    };
  };
 let liteActiveThemeId = "";
  let liteCurrentViewId = "";
  let liteDbLimit = getBaseAlbumLimit();
  let liteUserExpanded = false;
  let liteUserPickedTheme = false;
let liteSnapTotal = 0;
  let liteSnapVer = 0;
  let liteSnapViewId = "";
  let liteSnapTs = 0;
  let liteLastSyncTs = 0;
  let currentLightboxIndex = 0;
  let lbTouchStartX = 0;
  let lbTouchStartY = 0;

const _isLowMemAlbum = Boolean(
    navigator.connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 4)
  );
  const ALB_LB_CACHE_MAX = _isLowMemAlbum ? 2 : 4;
  const _albLbCache = new Map();

  const preloadAlbumLbUrl = (url) => {
    if (!url || window._isNavLeaving?.()) return null;
    if (_albLbCache.has(url)) {
      const hit = _albLbCache.get(url);
      _albLbCache.delete(url);
      _albLbCache.set(url, hit);
      return hit;
    }
    while (_albLbCache.size >= ALB_LB_CACHE_MAX) {
      const oldestKey = _albLbCache.keys().next().value;
      const oldIm = _albLbCache.get(oldestKey);
      if (oldIm) { oldIm.onload = oldIm.onerror = null; oldIm.src = ""; }
      _albLbCache.delete(oldestKey);
    }
    const im = new Image();
    im.decoding = "async";
    im.src = url;
    _albLbCache.set(url, im);
    return im;
  };

  const clearAlbumLbCache = () => {
    _albLbCache.forEach(im => { im.onload = im.onerror = null; im.src = ""; });
    _albLbCache.clear();
  };
  window._onPageExit?.((isFinal) => { if (isFinal) clearAlbumLbCache(); });

 window._buildAlbumImgUrl = (url, angle, isLb = false) => {
    if (!url || !url.includes("/upload/")) return url || "";
    const vw = window.innerWidth || 390;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    let targetW;
    if (isLb) {
      targetW = vw <= 768 ? (_isLowMemAlbum ? 720 : 900) : (vw <= 1400 ? 1200 : 1440);
    } else if (vw > 992) {
      targetW = (_isLowMemAlbum || dpr <= 1.25) ? 260 : 340;
    } else if (vw > 768) {
      targetW = _isLowMemAlbum ? 320 : 380;
    } else {
      targetW = (_isLowMemAlbum || vw <= 360) ? 340 : 420;
    }
    const tx = `${angle ? `a_${angle},` : ""}c_limit,f_auto,q_auto,w_${targetW}`;
    if (/\/upload\/(?:[^/]+\/)*v\d+\//.test(url)) {
      return url
        .replace(/(\/upload\/(?:[^/]+\/)*?)(?:a_-?\d+,)?(?:c_limit,)?(?:f_auto,q_auto|q_auto,f_auto),w_\d+\/(v\d+\/)/, "$1$2")
        .replace(/(\/upload\/(?:[^/]+\/)*)(v\d+\/)/, `$1${tx}/$2`);
    }
    return url.replace(
      /\/upload\/(?:a_-?\d+,)?(?:c_limit,)?(?:f_auto,q_auto|q_auto,f_auto),w_\d+\/|\/upload\//,
      `/upload/${tx}/`
    );
  };

  window._syncAlbumSeason = (themeName = "") => {
    const box = document.getElementById("school-album");
    if (!box) return;
    const norm = String(themeName).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    let season = "";
    if (/χριστουγενν|γιορτ|πρωτοχρον|βασιλ|καλαντ|δεκεμβρ/.test(norm)) season = "festive";
    else if (/28η|25η|επετει|σημαι|πολυτεχν|ηρω/.test(norm)) season = "national";
    else if (/ανοιξ|πασχ|λουλουδ|πρωτομαγ|χελιδον|αποκρι|καθαρα/.test(norm)) season = "spring";
    else if (/καλοκαιρ|θαλασσ|αποχαιρετ|ιουν/.test(norm)) season = "summer";
    else if (/φθινοπωρ|αγιασμ|οκτωβρ|νοεμβρ|ελια|τρυγ/.test(norm)) season = "autumn";
    else if (/χειμων|χιον|ιανουαρ|φεβρουαρ/.test(norm)) season = "winter";
    else {
      const now = new Date();
      const m = now.getMonth() + 1, d = now.getDate();
      if (m === 12 || (m === 1 && d <= 7)) season = "festive";
      else if (m <= 2) season = "winter";
      else if (m <= 5) season = "spring";
      else if (m <= 8) season = "summer";
      else season = "autumn";
    }
    if (box.dataset.albumSeason !== season) box.dataset.albumSeason = season;
  };

 window.albumEscapeHTML = (str) => {
    if (!str) return "";
    return String(str).replace(/[&<>'"]/g, tag => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;"
    }[tag] || tag)).replace(/\n/g, "<br>");
  };

   window.openAlbumLightbox = function(index) {
    currentLightboxIndex = index;
    let lb = document.getElementById("album-dynamic-lightbox");

if (!lb) {
      lb = document.createElement("div");
      lb.id = "album-dynamic-lightbox";
      lb.style.cssText = "position: fixed !important; inset: 0 !important; width: 100% !important; height: 100% !important; background-color: #000000 !important; z-index: 2147483647 !important; display: none; justify-content: center !important; align-items: center !important; flex-direction: column; contain: strict; opacity: 0; transition: opacity 0.2s ease; touch-action: pan-x pan-y pinch-zoom !important; overscroll-behavior: none !important;";
      lb.innerHTML = `
        <div class="album-lb-topbar" onclick="event.stopPropagation()">
          <a id="album-lb-download" href="#" title="Λήψη φωτογραφίας" aria-label="Λήψη φωτογραφίας">📥</a>
          <span id="album-lb-counter"></span>
        </div>
      <button type="button" class="album-lb-close" aria-label="Κλείσιμο" onclick="window.closeAlbumLightbox()">&times;</button>
        <div class="lightbox-arrow1 is-prev" onclick="window.changeLightboxImage(-1, event)">&#10094;</div>
        <div style="position: relative; display: flex; flex-direction: column; align-items: center;">
          <img id="album-dynamic-img" src="" draggable="false" style="max-width: 85vw !important; max-height: 75vh !important; object-fit: contain; background-size: contain; background-position: center; background-repeat: no-repeat; border-radius: 8px; box-shadow: 0 10px 40px rgba(0,0,0,0.8); transition: transform 0.24s ease, opacity 0.18s ease; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;" onclick="event.stopPropagation()" />
         <div id="album-dynamic-caption" onclick="event.stopPropagation()" style="color: white; font-family: 'Playpen Sans', cursive; font-size: 22px; font-weight: 700; margin-top: 15px; text-shadow: 0 2px 5px rgba(0,0,0,0.8); text-align: center; max-width: 85vw; word-wrap: break-word;"></div>
         </div>
        <div class="lightbox-arrow1 is-next" onclick="window.changeLightboxImage(1, event)">&#10095;</div>
        `;
      lb.onclick = window.closeAlbumLightbox;
      lb.addEventListener("touchstart", e => {
        if ((e.touches && e.touches.length > 1) || window._isLbZoomed?.() || (window.visualViewport && window.visualViewport.scale > 1.01)) {
          lbTouchStartX = -1;
          return;
        }
        lbTouchStartX = e.changedTouches[0].clientX;
        lbTouchStartY = e.changedTouches[0].clientY;
      }, { passive: true });
      lb.addEventListener("touchmove", e => {
        if ((e.touches && e.touches.length > 1) || window._isLbZoomed?.()) lbTouchStartX = -1;
      }, { passive: true });
      lb.addEventListener("touchend", e => {
        if (lbTouchStartX < 0 || window._isLbZoomed?.() || (window.visualViewport && window.visualViewport.scale > 1.01)) return;
        if ((e.touches && e.touches.length > 0) || (e.changedTouches && e.changedTouches.length > 1)) return;
        if (lbTouchStartX < 30 || lbTouchStartX > window.innerWidth - 30) return;
        const diffX = lbTouchStartX - e.changedTouches[0].clientX;
        const diffY = lbTouchStartY - e.changedTouches[0].clientY;
        if (Math.abs(diffX) > 50 && Math.abs(diffX) > Math.abs(diffY)) {
          window.changeLightboxImage(diffX > 0 ? 1 : -1, e);
        } else if (Math.abs(diffY) > 50 && Math.abs(diffY) > Math.abs(diffX)) {
          window.closeAlbumLightbox();
        }
      }, { passive: true });
      document.body.appendChild(lb);
      window._attachLbZoom?.(lb, () => document.getElementById("album-dynamic-img"));
    }

   if (window.lightboxCloseTimer) clearTimeout(window.lightboxCloseTimer);
    window._ensureFullAlbumLite?.();
    window.updateLightboxContent();
    lb.style.setProperty("display", "flex", "important");
    window._modalBackGuard?.open("album-lb", () => window.closeAlbumLightbox(true), lb);
    setTimeout(() => {
      lb.style.opacity = "1";
      const img = document.getElementById("album-dynamic-img");
      const cap = document.getElementById("album-dynamic-caption");
     if (img) { img.style.opacity = "1"; img.style.transform = "scale(1)"; }
      if (cap) cap.style.opacity = "1";
    }, 20);
    document.body.classList.add("lb-active");
    document.body.style.setProperty("overflow", "hidden", "important");
    window.SliderManager?.pause();
  };

  window.changeLightboxImage = function(step, event) {
    if (event) event.stopPropagation();
    const list = window.albumPhotosList;
    if (!list || list.length <= 1) return;
    if (navigator.vibrate && window.matchMedia?.("(pointer: coarse)").matches) navigator.vibrate(10);
    currentLightboxIndex = (currentLightboxIndex + step + list.length) % list.length;

    const nextPhoto = list[currentLightboxIndex];
    const nextHighUrl = nextPhoto ? window._buildAlbumImgUrl(nextPhoto.url, nextPhoto.angle, true) : "";
    const cachedIm = nextHighUrl ? preloadAlbumLbUrl(nextHighUrl) : null;
    const readyNow = Boolean(cachedIm && cachedIm.complete && cachedIm.naturalWidth > 0);

    const img = document.getElementById("album-dynamic-img");
    const cap = document.getElementById("album-dynamic-caption");
    img.style.opacity = "0";
    cap.style.opacity = "0";
    img.style.transform = step > 0 ? "scale(0.96) translateX(16px)" : "scale(0.96) translateX(-16px)";
    img.onload = img.onerror = null;

    if (window.lightboxTimer) clearTimeout(window.lightboxTimer);
    window.lightboxTimer = setTimeout(() => {
      window.updateLightboxContent();
      const revealImage = () => {
        img.onload = img.onerror = null;
        img.style.backgroundImage = "none";
        img.style.opacity = "1";
        cap.style.opacity = "1";
        img.style.transform = "scale(1) translateX(0)";
      };
      if (img.complete && img.naturalWidth > 0) revealImage();
      else { img.onload = revealImage; img.onerror = revealImage; }
    }, readyNow ? 80 : 140);
  };

window.updateLightboxContent = function() {
    window._resetLbZoom?.(document.getElementById("album-dynamic-img"));
    const list = window.albumPhotosList || [];
  document.querySelectorAll(".lightbox-arrow1").forEach(arrow => {
      arrow.style.display = list.length > 1 ? "flex" : "none";
    });
    const cntEl = document.getElementById("album-lb-counter");
    if (cntEl) {
      cntEl.textContent = list.length > 1 ? `${currentLightboxIndex + 1} / ${list.length}` : "";
      cntEl.style.display = list.length > 1 ? "inline-flex" : "none";
    }

    const photo = list[currentLightboxIndex];
    if (!photo) return;
    const highResUrl = window._buildAlbumImgUrl(photo.url, photo.angle, true);
    const thumbUrl = window._buildAlbumImgUrl(photo.url, photo.angle, false);
    const cachedCur = preloadAlbumLbUrl(highResUrl);

  const currentImg = document.getElementById("album-dynamic-img");
    if (currentImg) {
      const isDecoded = Boolean(cachedCur && cachedCur.complete && cachedCur.naturalWidth > 0);
      const hasMountedThumb = !isDecoded && thumbUrl && currentLightboxIndex < (document.getElementById("masonry-grid")?.children.length || 0);
      currentImg.style.backgroundImage = hasMountedThumb ? `url("${thumbUrl}")` : "none";
      if (currentImg.getAttribute("src") !== highResUrl) currentImg.src = highResUrl;
      if (!isDecoded) {
        currentImg.addEventListener("load", function clearBg() {
          currentImg.removeEventListener("load", clearBg);
          currentImg.style.backgroundImage = "none";
        });
      }
    }

    const capEl = document.getElementById("album-dynamic-caption");
    if (capEl) capEl.innerHTML = photo.caption ? window.albumEscapeHTML(photo.caption) : "";

    const dlBtn = document.getElementById("album-lb-download");
    if (dlBtn) {
      dlBtn.textContent = "📥";
      let cleanUrl = highResUrl;
      let serverDlUrl = highResUrl;
      if (highResUrl.includes("res.cloudinary.com") && highResUrl.includes("/upload/")) {
        cleanUrl = highResUrl.replace(/\/f_auto\b/g, "/f_jpg").replace(/\bf_auto,/g, "f_jpg,");
        serverDlUrl = cleanUrl.replace("/upload/", "/upload/fl_attachment/");
      }
      const fileIdx = currentLightboxIndex + 1;
      dlBtn.href = serverDlUrl;
      dlBtn.onclick = async (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (dlBtn.dataset.busy === "1") return;
        if (navigator.vibrate) navigator.vibrate(12);
        const fallbackDl = () => {
          const a = document.createElement("a");
          a.href = serverDlUrl;
          a.download = `sxoliko-almpoum-${fileIdx}.jpg`;
          a.rel = "noopener";
          if (serverDlUrl === cleanUrl) a.target = "_blank";
          document.body.appendChild(a);
          a.click();
          a.remove();
        };
        if (/FBAN|FBAV|Instagram|Viber/i.test(navigator.userAgent)) { fallbackDl(); return; }
        dlBtn.dataset.busy = "1";
        dlBtn.textContent = "⏳";
        try {
          const r = await window._bgFetch(cleanUrl, { mode: "cors", credentials: "omit" }, 8000);
          if (!r.ok) throw new Error("HTTP");
          const blob = await r.blob();
          const bUrl = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = bUrl;
          a.download = `sxoliko-almpoum-${fileIdx}.jpg`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(bUrl), 12000);
          dlBtn.textContent = "✅";
        } catch (err) {
          fallbackDl();
          dlBtn.textContent = "📥";
        } finally {
          delete dlBtn.dataset.busy;
          setTimeout(() => { if (!dlBtn.dataset.busy) dlBtn.textContent = "📥"; }, 1300);
        }
      };
    }

    if (list.length > 1 && !navigator.connection?.saveData) {
      const nextPhoto = list[(currentLightboxIndex + 1) % list.length];
      if (nextPhoto?.url) preloadAlbumLbUrl(window._buildAlbumImgUrl(nextPhoto.url, nextPhoto.angle, true));
      if (!_isLowMemAlbum && list.length > 2) {
        const prevPhoto = list[(currentLightboxIndex - 1 + list.length) % list.length];
        if (prevPhoto?.url) preloadAlbumLbUrl(window._buildAlbumImgUrl(prevPhoto.url, prevPhoto.angle, true));
      }
    }
  };

window.closeAlbumLightbox = function(fromPop) {
    window._resetLbZoom?.(document.getElementById("album-dynamic-img"));
    if (fromPop !== true) window._modalBackGuard?.close("album-lb");
    if (window.lightboxTimer) clearTimeout(window.lightboxTimer);
    if (window.lightboxCloseTimer) clearTimeout(window.lightboxCloseTimer);
    const lb = document.getElementById("album-dynamic-lightbox");
    if (lb) {
      lb.style.opacity = "0";
      const img = document.getElementById("album-dynamic-img");
      if (img) img.style.transform = "scale(0.9)";
      window.lightboxCloseTimer = setTimeout(() => {
        if (lb.style.opacity !== "0") return;
        lb.style.setProperty("display", "none", "important");
        if (img) {
          img.onload = null;
          img.onerror = null;
          img.style.backgroundImage = "none";
          img.removeAttribute("src");
        }
        const cap = document.getElementById("album-dynamic-caption");
        if (cap) cap.textContent = "";
        clearAlbumLbCache();
      }, 300);
  } else {
      clearAlbumLbCache();
    }
    document.body.classList.remove("lb-active");
    document.body.style.removeProperty("overflow");
    window.SliderManager?.resume();
  };

  document.addEventListener("keydown", (event) => {
    const lb = document.getElementById("album-dynamic-lightbox");
    if (lb && lb.style.display === "flex" && lb.style.opacity === "1") {
      if (event.key === "Escape") { event.preventDefault(); window.closeAlbumLightbox(); }
      if (event.key === "ArrowRight") { event.preventDefault(); window.changeLightboxImage(1); }
      if (event.key === "ArrowLeft") { event.preventDefault(); window.changeLightboxImage(-1); }
    }
  });

const ALB_PARK_GIF = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  const isAlbumHiddenBySwitch = () => Boolean(
    document.body?.classList.contains("mob-gadgets-hidden") &&
    (document.body.classList.contains("mobile") || window.innerWidth <= 768)
  );
  const parkAlbumDomImages = () => {
    clearAlbumLbCache();
    const grid = document.getElementById("masonry-grid");
    if (!grid) return;
    const imgs = grid.querySelectorAll("img");
    for (let i = 0; i < imgs.length; i++) {
      const im = imgs[i];
      const cur = im.getAttribute("src") || "";
      if (cur && !cur.startsWith("data:")) {
        im.dataset.albParkedSrc = cur;
        im.src = ALB_PARK_GIF;
      }
    }
  };
  const unparkAlbumDomImages = () => {
    const grid = document.getElementById("masonry-grid");
    if (!grid) return;
    const imgs = grid.querySelectorAll("img[data-alb-parked-src]");
    for (let i = 0; i < imgs.length; i++) {
      const im = imgs[i];
      const real = im.dataset.albParkedSrc;
      delete im.dataset.albParkedSrc;
      if (real) im.src = real;
    }
  };

window._albCtx = {
    ALBUM_SNAP_KEY,
    isAlbumHiddenBySwitch,
    getLiteState: () => ({ liteActiveThemeId, liteCurrentViewId, liteDbLimit, liteUserExpanded, liteUserPickedTheme }),
    getLbIdx: () => currentLightboxIndex,
    setLbIdx: (i) => { currentLightboxIndex = i; },
    getMergedAlbumViewPhotos,
    dropPendingAlbumPhoto,
    savePendingAlbumPhoto,
    getBaseAlbumLimit,
    calcNextAlbumLimit,
    syncAlbumPagerButtons,
    scrollAlbumIntoPlaceAfterCollapse
  };
 const initSchoolAlbumApp = () => window._DP.load("ondemand").then(() => window._initSchoolAlbumApp?.());

  // --- ΚΡΥΣΤΑΛΛΙΝΟ ΣΥΡΤΑΡΙ / POPOVER ΣΥΛΛΟΓΗΣ ΑΛΜΠΟΥΜ (0 DOM στην εκκίνηση, 120fps για 20+ θέματα) ---
  (() => {
    const normGr = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ς/g, "σ").trim();
    const isCoarseEnv = () => Boolean(window.matchMedia?.("(pointer: coarse), (hover: none)").matches || window.innerWidth <= 768);

    let overlayEl = null, cardEl = null, headEl = null, totalBadgeEl = null;
    let searchWrapEl = null, searchInpEl = null, clearBtnEl = null, bodyEl = null;
    let isOpen = false, isPopoverMode = false, scrollCloseBound = false;

    const ensureTriggerNodes = () => {
      const sel = document.getElementById("theme-selector");
      if (!sel) return null;
      let trigBtn = document.getElementById("alb-theme-btn");
      if (!trigBtn && sel.parentNode) {
        trigBtn = document.createElement("button");
        trigBtn.type = "button";
        trigBtn.id = "alb-theme-btn";
        trigBtn.className = "alb-theme-btn";
        trigBtn.setAttribute("aria-haspopup", "dialog");
        trigBtn.setAttribute("aria-expanded", "false");
        trigBtn.innerHTML =
          '<span class="atb-ic" aria-hidden="true">🗂️</span>' +
          '<span class="atb-txt" id="alb-theme-btn-txt">Όλα τα Άλμπουμ</span>' +
          '<span class="atb-cnt" id="alb-theme-btn-cnt" hidden></span>' +
          '<span class="atb-arr" aria-hidden="true">▾</span>';
        trigBtn.addEventListener("click", (e) => window.openAlbumThemePicker(e));
        sel.after(trigBtn);
      }
      let backBtn = document.getElementById("alb-back-current-btn");
      if (!backBtn && trigBtn?.parentNode) {
        backBtn = document.createElement("button");
        backBtn.type = "button";
        backBtn.id = "alb-back-current-btn";
        backBtn.className = "alb-back-current-btn";
        backBtn.hidden = true;
        backBtn.innerHTML = '<span>🗂️ Αρχείο ·</span> <strong>↩ Επιστροφή στο Τρέχον</strong>';
        backBtn.addEventListener("click", (e) => window.returnToCurrentAlbum(e));
        trigBtn.after(backBtn);
      }
      return { sel, trigBtn, backBtn };
    };

    const readThemesState = () => {
      const sel = document.getElementById("theme-selector");
      if (!sel) return { sel: null, activeId: "", activeName: "", arch: [], selectedId: "", total: 0, canReturn: false };
      const curOpt = sel.querySelector(":scope > option");
      const activeId = curOpt ? curOpt.value : "";
      const activeName = curOpt ? curOpt.textContent.replace(/^✨\s*Τρέχον:\s*/i, "").trim() : "";
      const archNodes = sel.querySelectorAll("optgroup > option");
      const arch = [];
      for (let i = 0; i < archNodes.length; i++) {
        const o = archNodes[i];
        if (o.value && o.value !== activeId) {
          arch.push({ id: o.value, name: (o.textContent || "").trim() });
        }
      }
      const selectedId = sel.value || activeId || (arch[0]?.id || "");
      const total = (activeId ? 1 : 0) + arch.length;
      const canReturn = Boolean(activeId && selectedId && selectedId !== activeId);
      return { sel, activeId, activeName, arch, selectedId, total, canReturn };
    };

    const positionPopover = () => {
      if (!isOpen || !isPopoverMode || !cardEl) return;
      const trigBtn = document.getElementById("alb-theme-btn");
      if (!trigBtn) return;
      const vw = document.documentElement.clientWidth || window.innerWidth;
      const vh = window.innerHeight || document.documentElement.clientHeight;
      const r = trigBtn.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) { closePicker(); return; }
      const cardW = Math.min(370, vw - 24);
      const left = Math.max(12, Math.min(Math.round(r.left + r.width / 2 - cardW / 2), vw - cardW - 12));
      const spaceBelow = vh - r.bottom - 16;
      const spaceAbove = r.top - 16;

      cardEl.style.setProperty("--apk-left", `${left}px`);
      if (spaceBelow >= 260 || spaceBelow >= spaceAbove) {
        cardEl.style.setProperty("--apk-top", `${Math.round(Math.max(12, r.bottom + 8))}px`);
        cardEl.style.setProperty("--apk-bot", "auto");
        cardEl.style.setProperty("--apk-maxh", `${Math.max(190, Math.min(430, Math.floor(spaceBelow)))}px`);
      } else {
        cardEl.style.setProperty("--apk-top", "auto");
        cardEl.style.setProperty("--apk-bot", `${Math.round(Math.max(12, vh - r.top + 8))}px`);
        cardEl.style.setProperty("--apk-maxh", `${Math.max(190, Math.min(430, Math.floor(spaceAbove)))}px`);
      }
    };

    const bindPopoverWindowWatchers = (bind) => {
      if (bind === scrollCloseBound) return;
      scrollCloseBound = bind;
      const fn = bind ? "addEventListener" : "removeEventListener";
      window[fn]("scroll", closePickerOnScroll, { passive: true });
      window[fn]("resize", positionPopover, { passive: true });
    };
    function closePickerOnScroll() {
      if (isOpen && isPopoverMode) closePicker();
    }

    const applySearchFilter = () => {
      if (!bodyEl || !searchInpEl) return;
      const raw = searchInpEl.value;
      if (clearBtnEl) clearBtnEl.hidden = raw.length === 0;
      const q = normGr(raw);
      const items = bodyEl.querySelectorAll(".alb-pk-item");
      let visCur = 0, visArch = 0;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const hit = !q || (it._norm || "").includes(q);
        it.hidden = !hit;
        if (hit) {
          if (it.dataset.kind === "cur") visCur++;
          else visArch++;
        }
      }
      const curSec = bodyEl.querySelector('[data-sec="cur"]');
      const archSec = bodyEl.querySelector('[data-sec="arch"]');
      if (curSec) curSec.hidden = visCur === 0;
      if (archSec) archSec.hidden = visArch === 0;
      let emptyMsg = bodyEl.querySelector(".alb-pk-nohit");
      if (visCur + visArch === 0 && items.length > 0) {
        if (!emptyMsg) {
          emptyMsg = document.createElement("div");
          emptyMsg.className = "alb-pk-empty alb-pk-nohit";
          emptyMsg.textContent = "Δεν βρέθηκε άλμπουμ με αυτή τη λέξη.";
          bodyEl.appendChild(emptyMsg);
        }
        emptyMsg.hidden = false;
      } else if (emptyMsg) {
        emptyMsg.hidden = true;
      }
    };

    const makeItemBtn = (id, name, isLive, isSelected) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "alb-pk-item" + (isLive ? " is-live-theme" : "") + (isSelected ? " is-selected" : "");
      btn.dataset.tid = id;
      btn.dataset.kind = isLive ? "cur" : "arch";
      btn._norm = normGr(name);

      const left = document.createElement("span");
      left.className = "alb-pk-item-main";
      if (isLive) {
        const dot = document.createElement("span");
        dot.className = "alb-pk-dot";
        dot.setAttribute("aria-hidden", "true");
        const copy = document.createElement("span");
        copy.className = "alb-pk-copy";
        const ttl = document.createElement("span");
        ttl.className = "alb-pk-name";
        ttl.textContent = name;
        const sub = document.createElement("span");
        sub.className = "alb-pk-sub";
        sub.textContent = "Ανοιχτό για νέες φωτογραφίες";
        copy.append(ttl, sub);
        left.append(dot, copy);
      } else {
        const ttl = document.createElement("span");
        ttl.className = "alb-pk-name";
        ttl.textContent = name;
        left.appendChild(ttl);
      }

      const chk = document.createElement("span");
      chk.className = "alb-pk-chk";
      chk.setAttribute("aria-hidden", "true");
      chk.textContent = isSelected ? "✓" : "";
      btn.append(left, chk);
      return btn;
    };

    const populatePickerBody = (scrollSelected = true) => {
      if (!bodyEl) return;
      const st = readThemesState();
      if (totalBadgeEl) {
        totalBadgeEl.textContent = String(st.total);
        totalBadgeEl.hidden = st.total === 0;
      }
      if (searchWrapEl) {
        searchWrapEl.hidden = st.total < 6;
      }
      if (st.total === 0) {
        bodyEl.innerHTML = '<div class="alb-pk-empty">⏳ Φόρτωση συλλογής άλμπουμ...</div>';
        return;
      }

      const frag = document.createDocumentFragment();
      let selectedNode = null;

      if (st.activeId) {
        const secCur = document.createElement("div");
        secCur.className = "alb-pk-sec";
        secCur.dataset.sec = "cur";
        secCur.textContent = "ΕΝΕΡΓΟ ΘΕΜΑ";
        frag.appendChild(secCur);

        const isSel = st.selectedId === st.activeId;
        const curBtn = makeItemBtn(st.activeId, st.activeName || "Τρέχον Άλμπουμ", true, isSel);
        if (isSel) selectedNode = curBtn;
        frag.appendChild(curBtn);
      }

      if (st.arch.length > 0) {
        const secArch = document.createElement("div");
        secArch.className = "alb-pk-sec";
        secArch.dataset.sec = "arch";
        secArch.textContent = `ΑΡΧΕΙΟ ΠΑΛΑΙΟΤΕΡΩΝ (${st.arch.length})`;
        frag.appendChild(secArch);

        for (let i = 0; i < st.arch.length; i++) {
          const it = st.arch[i];
          const isSel = st.selectedId === it.id;
          const b = makeItemBtn(it.id, it.name, false, isSel);
          if (isSel) selectedNode = b;
          frag.appendChild(b);
        }
      } else if (st.activeId) {
        const note = document.createElement("div");
        note.className = "alb-pk-empty is-subtle";
        note.textContent = "Δεν υπάρχουν ακόμη παλαιότερα άλμπουμ στο αρχείο.";
        frag.appendChild(note);
      }

      bodyEl.replaceChildren(frag);
      if (searchInpEl && searchInpEl.value) applySearchFilter();
      if (scrollSelected && selectedNode) {
        window.requestAnimationFrame(() => {
          selectedNode.scrollIntoView({ block: "nearest" });
        });
      }
    };

    const closePicker = (fromPop = false) => {
      if (!isOpen || !overlayEl) return;
      const wasSheet = !isPopoverMode;
      isOpen = false;
      bindPopoverWindowWatchers(false);
      if (searchInpEl && document.activeElement === searchInpEl) searchInpEl.blur();
      overlayEl.classList.remove("is-open");
      if (cardEl) cardEl.style.transform = "";
      document.getElementById("alb-theme-btn")?.setAttribute("aria-expanded", "false");
      if (wasSheet && fromPop !== true) window._modalBackGuard?.close("alb-picker");
    };

    const ensureOverlayDOM = () => {
      if (overlayEl) return;
      overlayEl = document.createElement("div");
      overlayEl.id = "alb-picker-overlay";
      overlayEl.innerHTML =
        '<div class="alb-pk-card" role="dialog" aria-modal="true" aria-label="Συλλογή Άλμπουμ">' +
          '<div class="alb-pk-head">' +
            '<div class="alb-pk-title-wrap">' +
              '<span class="alb-pk-title">🗂️ Συλλογή Άλμπουμ</span>' +
              '<span class="alb-pk-badge" id="alb-pk-total">0</span>' +
            '</div>' +
            '<button type="button" class="alb-pk-close" aria-label="Κλείσιμο">✕</button>' +
          '</div>' +
          '<div class="alb-pk-search-wrap" id="alb-pk-search-wrap" hidden>' +
            '<input type="text" class="alb-pk-search" id="alb-pk-search" placeholder="🔍 Γρήγορη εύρεση άλμπουμ..." autocomplete="off" spellcheck="false" />' +
            '<button type="button" class="alb-pk-clear" id="alb-pk-clear" hidden aria-label="Καθαρισμός">✕</button>' +
          '</div>' +
          '<div class="alb-pk-body" id="alb-pk-body"></div>' +
        '</div>';
      document.body.appendChild(overlayEl);

      cardEl = overlayEl.firstElementChild;
      headEl = cardEl.querySelector(".alb-pk-head");
      totalBadgeEl = cardEl.querySelector("#alb-pk-total");
      searchWrapEl = cardEl.querySelector("#alb-pk-search-wrap");
      searchInpEl = cardEl.querySelector("#alb-pk-search");
      clearBtnEl = cardEl.querySelector("#alb-pk-clear");
      bodyEl = cardEl.querySelector("#alb-pk-body");

      overlayEl.addEventListener("touchmove", (e) => {
        if (e.target === overlayEl && e.cancelable) e.preventDefault();
      }, { passive: false });

      overlayEl.addEventListener("click", (e) => {
        if (e.target === overlayEl || e.target.closest(".alb-pk-close")) {
          e.preventDefault();
          closePicker();
          return;
        }
        const itemBtn = e.target.closest(".alb-pk-item");
        if (!itemBtn) return;
        e.preventDefault();
        const nextId = itemBtn.dataset.tid;
        const sel = document.getElementById("theme-selector");
        if (isCoarseEnv() && navigator.vibrate) navigator.vibrate(10);
        closePicker();
        if (sel && nextId && sel.value !== nextId) {
          sel.value = nextId;
          window._syncAlbumThemeUI?.();
          window.changeTheme?.();
        }
      });

      searchInpEl.addEventListener("input", applySearchFilter, { passive: true });
      searchInpEl.addEventListener("keydown", (e) => {
        if (e.key === "Escape") { e.preventDefault(); closePicker(); }
      });
      clearBtnEl.addEventListener("mousedown", (e) => e.preventDefault());
      clearBtnEl.addEventListener("click", (e) => {
        e.stopPropagation();
        searchInpEl.value = "";
        applySearchFilter();
        if (!isCoarseEnv()) searchInpEl.focus({ preventScroll: true });
      });

      // Swipe-down κλείσιμο αποκλειστικά στην κεφαλίδα του Bottom Sheet (0% παρεμβολή στο 120fps scroll της λίστας)
      let startY = 0, curY = 0, dragging = false, dragRaf = 0;
      headEl.addEventListener("touchstart", (e) => {
        if (isPopoverMode || e.touches.length > 1) return;
        if (dragRaf) { cancelAnimationFrame(dragRaf); dragRaf = 0; }
        startY = curY = e.touches[0].clientY;
        dragging = true;
        cardEl.style.transition = "none";
      }, { passive: true });

      headEl.addEventListener("touchmove", (e) => {
        if (!dragging) return;
        curY = e.touches[0].clientY;
        if (!dragRaf) {
          dragRaf = window.requestAnimationFrame(() => {
            dragRaf = 0;
            if (!dragging) return;
            const dy = Math.max(0, curY - startY);
            cardEl.style.transform = dy > 0 ? `translate3d(0, ${dy}px, 0)` : "";
          });
        }
      }, { passive: true });

      const endHeadSwipe = () => {
        if (dragRaf) { cancelAnimationFrame(dragRaf); dragRaf = 0; }
        if (!dragging) return;
        dragging = false;
        const dy = curY - startY;
        cardEl.style.transition = "";
        cardEl.style.transform = "";
        if (dy > 65) closePicker();
      };
      headEl.addEventListener("touchend", endHeadSwipe, { passive: true });
      headEl.addEventListener("touchcancel", endHeadSwipe, { passive: true });

     document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && isOpen) closePicker();
      });
      window.addEventListener("pagehide", () => closePicker(true));
      window.addEventListener("mobGadgetsVisibility", (e) => {
        if (e.detail?.hidden && isOpen) closePicker();
      });
    };

    window._syncAlbumThemeUI = () => {
      const nodes = ensureTriggerNodes();
      if (!nodes) return;
      const st = readThemesState();
      const cntEl = document.getElementById("alb-theme-btn-cnt");
      if (cntEl) {
        cntEl.textContent = st.total > 0 ? String(st.total) : "";
        cntEl.hidden = st.total === 0;
      }
      nodes.trigBtn?.classList.toggle("is-archive-view", st.canReturn);
      if (nodes.backBtn) nodes.backBtn.hidden = !st.canReturn;
      if (isOpen) populatePickerBody(false);
    };

    window.returnToCurrentAlbum = (ev) => {
      ev?.preventDefault();
      ev?.stopPropagation();
      const st = readThemesState();
      if (!st.sel || !st.activeId || st.sel.value === st.activeId) return;
      if (isCoarseEnv() && navigator.vibrate) navigator.vibrate(12);
      st.sel.value = st.activeId;
      window._syncAlbumThemeUI();
      window.changeTheme?.();
    };

    window.openAlbumThemePicker = (ev) => {
      ev?.preventDefault();
      ev?.stopPropagation();
      if (isOpen) { closePicker(); return; }
      if (isCoarseEnv() && navigator.vibrate) navigator.vibrate(10);

      ensureTriggerNodes();
      ensureOverlayDOM();

      if (readThemesState().total === 0) window._wakeAlbumLite?.();

      isPopoverMode = window.innerWidth > 768 && Boolean(window.matchMedia?.("(hover: hover) and (pointer: fine)").matches);
      overlayEl.classList.toggle("is-popover", isPopoverMode);

      if (searchInpEl) searchInpEl.value = "";
      if (clearBtnEl) clearBtnEl.hidden = true;
      populatePickerBody(true);

      isOpen = true;
      document.getElementById("alb-theme-btn")?.setAttribute("aria-expanded", "true");

      if (isPopoverMode) {
        positionPopover();
        bindPopoverWindowWatchers(true);
      } else {
        cardEl.style.removeProperty("--apk-left");
        cardEl.style.removeProperty("--apk-top");
        cardEl.style.removeProperty("--apk-bot");
        cardEl.style.removeProperty("--apk-maxh");
        window._modalBackGuard?.open("alb-picker", () => closePicker(true), overlayEl);
      }

      window.requestAnimationFrame(() => {
        overlayEl.classList.add("is-open");
        if (isPopoverMode && searchWrapEl && !searchWrapEl.hidden) {
          searchInpEl.focus({ preventScroll: true });
        }
      });
    };
  })();

  const bootSchoolAlbum = () => {
    const albumEl = document.getElementById("school-album");
    if (!albumEl || window._schoolAlbumBooted) return;
    window._syncAlbumSeason();

    let bootTask = null;
    const startNow = () => {
      if (bootTask) return bootTask;
      window._schoolAlbumBooted = true;
      bootTask = window.ensureFirebaseLoaded({ auth: true }).then(initSchoolAlbumApp);
      return bootTask;
    };

    const waitInitAndRun = (cb, tries = 0) => {
      if (window._schoolAlbumInitialized) { cb(); return; }
      if (tries < 25) setTimeout(() => waitInitAndRun(cb, tries + 1), 250);
    };

let restNeedsAuth = false;
    try {
      localStorage.removeItem("dimper_album_need_auth");
      restNeedsAuth = localStorage.getItem("dimper_album_need_auth_v2") === "1";
    } catch (e) {}

    const getRestAuthToken = async (forceRefresh = false) => {
      let stored = null;
      try { stored = JSON.parse(localStorage.getItem(ALBUM_REST_AUTH_KEY) || "null"); } catch (e) {}
      if (!forceRefresh && stored?.idToken && Date.now() < (stored.exp || 0) - 60000) {
        return stored.idToken;
      }
      if (stored?.refreshToken) {
        const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${ALBUM_API_KEY}`, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(stored.refreshToken)}`
        });
        if (r.ok) {
          const d = await r.json();
          const next = { idToken: d.id_token, refreshToken: d.refresh_token, exp: Date.now() + (parseInt(d.expires_in, 10) || 3600) * 1000 };
          try { localStorage.setItem(ALBUM_REST_AUTH_KEY, JSON.stringify(next)); } catch (e) {}
          return next.idToken;
        }
      }
      const r2 = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${ALBUM_API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnSecureToken: true })
      });
      if (!r2.ok) throw new Error("AUTH_REST_FAIL");
      const d2 = await r2.json();
      const next2 = { idToken: d2.idToken, refreshToken: d2.refreshToken, exp: Date.now() + (parseInt(d2.expiresIn, 10) || 3600) * 1000 };
      try { localStorage.setItem(ALBUM_REST_AUTH_KEY, JSON.stringify(next2)); } catch (e) {}
      return next2.idToken;
    };

const restGetJson = async (pathAndQuery, skipAuth = false) => {
      const fOpts = { cache: "no-store" };
      const fetchWithTimeout = (url) => window._bgFetch(url, fOpts, 5000);
      if (!restNeedsAuth || skipAuth) {
        const r0 = await fetchWithTimeout(ALBUM_DB_URL + pathAndQuery);
        if (r0.ok) return { ok: true, status: 200, data: await r0.json() };
        if (skipAuth) return { ok: false, status: r0.status, data: null };
        if (r0.status === 401 || r0.status === 403) {
          restNeedsAuth = true;
          try { localStorage.setItem("dimper_album_need_auth_v2", "1"); } catch (e) {}
        } else {
          return { ok: false, status: r0.status, data: null };
        }
      }
      let tok = await getRestAuthToken(false);
      const sep = pathAndQuery.includes("?") ? "&" : "?";
      let r1 = await fetchWithTimeout(`${ALBUM_DB_URL}${pathAndQuery}${sep}auth=${encodeURIComponent(tok)}`);
      if (r1.status === 401) {
        tok = await getRestAuthToken(true);
        r1 = await fetchWithTimeout(`${ALBUM_DB_URL}${pathAndQuery}${sep}auth=${encodeURIComponent(tok)}`);
      }
      return { ok: r1.ok, status: r1.status, data: r1.ok ? await r1.json() : null };
    };

  const verifyPendingAlbumLite = async (viewId = "") => {
      const list = readRawPendingAlbum();
      if (!list.length) return false;
      try { if (sessionStorage.getItem("dimper_alb_st_acl") === "0") return false; } catch (e) {}
      const now = Date.now();
      const targets = list.filter(m => m?.id && !String(m.id).startsWith("pend_") && (now - (m.ts || 0) > 5000));
      if (!targets.length) return false;
      let dropped = false;
      await Promise.all(targets.map(async (m) => {
        try {
          const r = await restGetJson(`/album_photos/${encodeURIComponent(m.id)}/status.json`, true);
          if (r.status === 401 || r.status === 403) {
            try { sessionStorage.setItem("dimper_alb_st_acl", "0"); } catch (e) {}
            return;
          }
          if (r.ok && r.data !== "pending" && (r.data !== "approved" || (viewId && m.themeId && m.themeId !== viewId))) {
            dropPendingAlbumPhoto(m.id);
            dropped = true;
          }
        } catch (e) {}
      }));
      return dropped;
    };
    if (window._albCtx) window._albCtx.verifyPendingAlbumLite = verifyPendingAlbumLite;

const fetchThemePhotosLite = async (viewId) => {
      const pendTask = verifyPendingAlbumLite(viewId);
      const q = `/album_photos.json?orderBy=%22theme_status%22&equalTo=${encodeURIComponent(`"${viewId}_approved"`)}`;
      let res = await restGetJson(q);
      if (res.status === 400) {
        res = await restGetJson("/album_photos.json");
        if (!res.ok) throw new Error("PHOTOS_REST_FAIL");
        await pendTask;
        const raw = res.data || {};
        return Object.keys(raw).sort().reverse()
          .filter(k => raw[k] && raw[k].theme_status === `${viewId}_approved`)
          .map(k => ({ ...raw[k], id: k }));
      }
      if (!res.ok) throw new Error("PHOTOS_REST_FAIL");
      await pendTask;
      const raw = res.data || {};
      return Object.keys(raw).sort().reverse().map(k => ({ ...raw[k], id: k }));
    };

  let liteNeedsPaintOnShow = false;
    const paintLitePhotos = (isLoadMore = false) => {
      if (window._schoolAlbumInitialized) return;
      if (isAlbumHiddenBySwitch()) {
        liteNeedsPaintOnShow = true;
        return;
      }
      liteNeedsPaintOnShow = false;
      const grid = document.getElementById("masonry-grid");
      if (!grid) return;
      const emptyState = document.getElementById("empty-state");
      const btnLoadMore = document.getElementById("btn-load-more");
   const uploadBtn = document.getElementById("btn-upload");
      if (uploadBtn) {
        uploadBtn.style.display = (Boolean(liteActiveThemeId) && liteCurrentViewId === liteActiveThemeId) ? "flex" : "none";
      }
      window._syncAlbumThemeUI?.();
    const allFetched = window.allFetchedAlbumPhotos || [];
      const mergedView = getMergedAlbumViewPhotos(liteCurrentViewId, allFetched, liteDbLimit);
      const hasMore = mergedView.hasMore;
      const photos = mergedView.photos;
      const fullAlbumList = mergedView.allPhotos;
      const lb = document.getElementById("album-dynamic-lightbox");
      if (lb && lb.style.display === "flex" && window.albumPhotosList?.[currentLightboxIndex]) {
        const curId = window.albumPhotosList[currentLightboxIndex].id;
        window.albumPhotosList = fullAlbumList;
        const newIdx = fullAlbumList.findIndex(p => p.id === curId);
        if (newIdx !== -1) {
          currentLightboxIndex = newIdx;
          window.updateLightboxContent();
        } else {
          window.closeAlbumLightbox();
        }
      } else {
        window.albumPhotosList = fullAlbumList;
      }

    const newIds = new Set(photos.map(p => p.id));
      const existingMap = new Map();
      Array.from(grid.children).forEach(el => {
        if (!newIds.has(el.dataset.id)) el.remove();
        else existingMap.set(el.dataset.id, el);
      });

   const baseLim = getBaseAlbumLimit();
      const bindPolaroidImgAr = (imEl, photoObj, isPendFlag) => {
        const captureAr = () => {
          if (imEl.naturalWidth > 10 && imEl.naturalHeight > 10) {
            const realAr = Math.round((imEl.naturalWidth / imEl.naturalHeight) * 1000) / 1000;
            imEl.setAttribute("width", "1200");
            imEl.setAttribute("height", String(Math.max(300, Math.round(1200 / realAr))));
            if (!isPendFlag && Math.abs((Number(photoObj.ar) || 0) - realAr) > 0.01) {
              photoObj.ar = realAr;
              scheduleLiteSnapArSync();
            }
          }
        };
        if (imEl.complete && imEl.naturalWidth > 10) captureAr();
        else imEl.addEventListener("load", captureAr, { once: true });
      };

      photos.forEach((photo, idx) => {
        if (!photo?.url) return;
        const isPend = Boolean(photo._pending);
        const optUrl = window._buildAlbumImgUrl(photo.url, photo.angle, false);
        const safeCap = photo.caption ? window.albumEscapeHTML(photo.caption) : "";
        const arVal = Number(photo.ar) > 0.2 ? Number(photo.ar) : (4 / 3);
        const dimH = Math.max(300, Math.round(1200 / arVal));
        const existingEl = existingMap.get(photo.id);

        if (existingEl) {
          existingEl.onclick = (e) => { e.stopPropagation(); window.openAlbumLightbox(idx); };
          existingEl.className = isPend ? "polaroid-item is-pending-polaroid" : "polaroid-item";
          const existingBadge = existingEl.querySelector(".polaroid-pending-badge");
          if (isPend && !existingBadge) {
            existingEl.insertAdjacentHTML("afterbegin", `<div class="polaroid-pending-badge">⏳ Σε αναμονή έγκρισης</div>`);
          } else if (!isPend && existingBadge) {
            existingBadge.remove();
          }
          const im = existingEl.querySelector("img");
          if (im) {
            delete im.dataset.albParkedSrc;
            if (Number(photo.ar) > 0.2) {
              im.setAttribute("width", "1200");
              im.setAttribute("height", String(dimH));
            }
            if (im.getAttribute("src") !== optUrl) {
              im.src = optUrl;
              bindPolaroidImgAr(im, photo, isPend);
            }
          }
          const capNode = existingEl.querySelector(".polaroid-caption");
          if (capNode) {
            if (!safeCap) capNode.remove();
            else if (capNode.innerHTML !== safeCap) capNode.innerHTML = safeCap;
          } else if (safeCap) {
            existingEl.insertAdjacentHTML("beforeend", `<div class="polaroid-caption">${safeCap}</div>`);
          }
          if (grid.children[idx] !== existingEl) grid.insertBefore(existingEl, grid.children[idx] || null);
        } else {
          const d = document.createElement("div");
          d.className = isPend ? "polaroid-item is-pending-polaroid" : "polaroid-item";
          d.dataset.id = photo.id;
          d.style.animationDelay = `${!isLoadMore ? idx * 0.08 : 0}s`;
          d.onclick = (e) => { e.stopPropagation(); window.openAlbumLightbox(idx); };
          const lazyAttr = (!isLoadMore && idx < baseLim) ? "" : ' loading="lazy"';
          d.innerHTML = `${isPend ? `<div class="polaroid-pending-badge">⏳ Σε αναμονή έγκρισης</div>` : ""}<img src="${optUrl}" width="1200" height="${dimH}"${lazyAttr} decoding="async" alt="Σχολική Ανάμνηση">${safeCap ? `<div class="polaroid-caption">${safeCap}</div>` : ""}`;
          const newIm = d.querySelector("img");
          if (newIm) {
            bindPolaroidImgAr(newIm, photo, isPend);
            if (isPend) {
              newIm.addEventListener("error", () => {
                dropPendingAlbumPhoto(photo.id);
                paintLitePhotos(false);
              }, { once: true });
            }
          }
          if (grid.children[idx]) grid.insertBefore(d, grid.children[idx]);
          else grid.appendChild(d);
        }
      });

    grid.dataset.cachedPainted = "1";
      if (photos.length > 0) {
        grid.style.display = "block";
        if (emptyState) emptyState.style.display = "none";
        syncAlbumPagerButtons(photos.length, Math.max(fullAlbumList.length, liteSnapTotal));
      } else {
        grid.style.display = "none";
        if (emptyState) {
          if (emptyState.dataset.originalHtml) emptyState.innerHTML = emptyState.dataset.originalHtml;
          emptyState.style.display = "block";
        }
        syncAlbumPagerButtons(0, 0);
      }
    };

let liteFullLoadedForView = "";
    let liteThemesMap = null;
    let liteSyncTask = null;
    let pendingForcePhotos = false;
    let isInitialReload = Boolean(performance.getEntriesByType?.("navigation")?.[0]?.type === "reload");

  let arSyncTimer = null;
    const saveLiteSnap = (photos, themeName) => {
      if (!liteCurrentViewId || liteCurrentViewId !== liteActiveThemeId) return;
      const selector = document.getElementById("theme-selector");
      liteSnapTs = Date.now();
      const snapPayload = JSON.stringify({
        ts: liteSnapTs,
        ver: liteSnapVer,
        activeId: liteActiveThemeId,
        viewId: liteCurrentViewId,
        themeName: themeName || document.getElementById("display-theme")?.innerText || "",
        selectorHtml: selector?.innerHTML || "",
        total: photos.length,
        photos: photos.slice(0, 15).map(p => ({ id: p.id, url: p.url, caption: p.caption || "", angle: p.angle || 0, ...(p.ar ? { ar: p.ar } : {}) }))
      });
      try {
        localStorage.removeItem("dimper_album_snap_v1");
        localStorage.setItem(ALBUM_SNAP_KEY, snapPayload);
      } catch (e) {}
    };
    const scheduleLiteSnapArSync = () => {
      if (arSyncTimer || window._schoolAlbumInitialized) return;
      arSyncTimer = setTimeout(() => {
        arSyncTimer = null;
        const list = window.allFetchedAlbumPhotos;
        if (Array.isArray(list) && list.length) {
          const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 120));
          idle(() => saveLiteSnap(list));
        }
      }, 500);
    };

 const syncAlbumLite = (forcePhotos = false) => {
      if (window._schoolAlbumBooted || isAlbumHiddenBySwitch()) return Promise.resolve();
      if (forcePhotos) pendingForcePhotos = true;
      if (liteSyncTask) return liteSyncTask;
    liteSyncTask = (async () => {
        try {
          const setRes = await restGetJson("/album_settings.json");
          if (isAlbumHiddenBySwitch()) { liteLastSyncTs = 0; return; }
          if (!setRes.ok) throw new Error("SETTINGS_REST_FAIL");
          const data = setRes.data;
          if (!data || !data.themes) return;

          liteLastSyncTs = Date.now();
          liteThemesMap = data.themes;
          const remoteVer = Number(data.ver) || 0;
          liteActiveThemeId = data.current_theme ? data.current_theme.id : "";
          let initialViewId = liteActiveThemeId;
          if (!initialViewId || !data.themes[initialViewId]) {
            const avail = Object.keys(data.themes).sort((a, b) => (data.themes[b].timestamp || 0) - (data.themes[a].timestamp || 0));
            if (!avail.length) return;
            initialViewId = avail[0];
          }
          if (!liteCurrentViewId || !liteUserPickedTheme || !data.themes[liteCurrentViewId]) {
            liteCurrentViewId = initialViewId;
            liteUserPickedTheme = false;
          }

          const selector = document.getElementById("theme-selector");
          if (selector) {
            let html = "";
            if (liteActiveThemeId && data.themes[liteActiveThemeId]) {
              html += `<option value="${liteActiveThemeId}">✨ Τρέχον: ${window.albumEscapeHTML(data.themes[liteActiveThemeId].name)}</option>`;
            }
            const archKeys = Object.keys(data.themes)
              .filter(k => k !== liteActiveThemeId)
              .sort((a, b) => (data.themes[b].timestamp || 0) - (data.themes[a].timestamp || 0));
            if (archKeys.length) {
              html += `<optgroup label="🗂️ Αρχείο (Παλαιότερα)">` +
                archKeys.map(k => `<option value="${k}">${window.albumEscapeHTML(data.themes[k].name)}</option>`).join("") +
                `</optgroup>`;
            }
            selector.innerHTML = html;
            selector.value = liteCurrentViewId;
          }
          const liteThemeName = data.themes[liteCurrentViewId]?.name || "";
          const dispEl = document.getElementById("display-theme");
          if (dispEl && liteThemeName) dispEl.innerText = liteThemeName;
          window._syncAlbumSeason(liteThemeName);
          window._syncAlbumThemeUI?.();

          const forceNow = Boolean(pendingForcePhotos || isInitialReload);
          pendingForcePhotos = false;
          isInitialReload = false;

       const canSkipPhotos = !forceNow &&
            remoteVer > 0 &&
            remoteVer === liteSnapVer &&
            (Date.now() - liteSnapTs < 86400000) &&
            liteCurrentViewId === liteSnapViewId &&
            document.getElementById("masonry-grid")?.dataset.cachedPainted === "1" &&
            (window.allFetchedAlbumPhotos?.length || 0) >= Math.min(liteDbLimit, liteSnapTotal || 0) &&
            readRawPendingAlbum().length === 0;

          if (canSkipPhotos) return;

          const prevArMap = new Map();
          (window.allFetchedAlbumPhotos || []).forEach(p => {
            if (p?.id && p.ar) prevArMap.set(`${p.id}_${p.angle || 0}`, p.ar);
          });
          const photos = await fetchThemePhotosLite(liteCurrentViewId);
          if (window._schoolAlbumInitialized) return;
          photos.forEach(p => {
            if (!p.ar) {
              const savedAr = prevArMap.get(`${p.id}_${p.angle || 0}`);
              if (savedAr) p.ar = savedAr;
            }
          });
          liteSnapVer = remoteVer;
          liteSnapViewId = liteCurrentViewId;
          window.allFetchedAlbumPhotos = photos;
          liteSnapTotal = 0;
          liteFullLoadedForView = liteCurrentViewId;
          paintLitePhotos(false);
          saveLiteSnap(photos, liteThemeName);
        } catch (err) {
          if (err?.name === "AbortError" && window._isNavLeaving?.()) return;
          if (isAlbumHiddenBySwitch()) { liteLastSyncTs = 0; return; }
          startNow();
        } finally {
          liteSyncTask = null;
        }
      })();
      return liteSyncTask;
    };

    // Προσωρινές ελαφριές συναρτήσεις (0 KB Firebase μέχρι να χρειαστεί ανέβασμα!)
    window.showMorePhotos = () => {
      const btnMore = document.getElementById("btn-load-more");
      if (!btnMore || btnMore.style.pointerEvents === "none") return;
      liteUserExpanded = true;
      const totalKnown = Math.max((window.allFetchedAlbumPhotos || []).length, liteSnapTotal);
      liteDbLimit = calcNextAlbumLimit(liteDbLimit, totalKnown);
      if (liteFullLoadedForView === liteCurrentViewId || (window.allFetchedAlbumPhotos?.length >= liteDbLimit)) {
        paintLitePhotos(true);
      } else {
        btnMore.textContent = "Φόρτωση... ⏳";
        btnMore.style.pointerEvents = "none";
        syncAlbumLite(true).finally(() => {
          btnMore.style.pointerEvents = "auto";
          paintLitePhotos(true);
        });
      }
    };

    window.collapseAlbumPhotos = () => {
      liteUserExpanded = false;
      liteDbLimit = getBaseAlbumLimit();
      paintLitePhotos(false);
      scrollAlbumIntoPlaceAfterCollapse();
    };

    let lastBaseColLimit = getBaseAlbumLimit();
    observeBodyResize?.(() => {
      const nextBase = getBaseAlbumLimit();
      if (nextBase === lastBaseColLimit) return;
      lastBaseColLimit = nextBase;
      if (!window._schoolAlbumInitialized && !liteUserExpanded) {
        liteDbLimit = nextBase;
        if (document.getElementById("masonry-grid")?.dataset.cachedPainted === "1") paintLitePhotos(false);
      }
    });

  window.changeTheme = async () => {
      const selector = document.getElementById("theme-selector");
      if (!selector) return;
      liteCurrentViewId = selector.value;
      liteUserPickedTheme = Boolean(liteActiveThemeId && liteCurrentViewId !== liteActiveThemeId);
      liteUserExpanded = false;
      liteDbLimit = getBaseAlbumLimit();
      liteSnapTotal = 0;
      window.allFetchedAlbumPhotos = [];
      const grid = document.getElementById("masonry-grid");
      if (grid) grid.innerHTML = "";
      const emptyState = document.getElementById("empty-state");
      if (emptyState) {
        if (!emptyState.dataset.originalHtml) emptyState.dataset.originalHtml = emptyState.innerHTML;
        emptyState.innerHTML = `<div style="text-align: center; padding: 40px; color: #666;"><span style="font-size: 40px;">⏳</span><br><br>Οι αναμνήσεις φορτώνουν...</div>`;
        emptyState.style.display = "block";
      }
      syncAlbumPagerButtons(0, 0);
   const uploadBtn = document.getElementById("btn-upload");
      if (uploadBtn) uploadBtn.style.display = (Boolean(liteActiveThemeId) && liteCurrentViewId === liteActiveThemeId) ? "flex" : "none";
      window._syncAlbumThemeUI?.();
    const dispEl = document.getElementById("display-theme");
      const optLabel = (selector.options[selector.selectedIndex]?.text || "").replace(/^✨\s*Τρέχον:\s*/, "");
      const chosenThemeName = liteThemesMap?.[liteCurrentViewId]?.name || optLabel;
      if (dispEl) dispEl.innerText = chosenThemeName;
      window._syncAlbumSeason(chosenThemeName);
   try {
        const photos = await fetchThemePhotosLite(liteCurrentViewId);
        window.allFetchedAlbumPhotos = photos;
        liteSnapViewId = liteCurrentViewId;
        liteFullLoadedForView = liteCurrentViewId;
        paintLitePhotos(false);
        saveLiteSnap(photos, chosenThemeName);
      } catch (e) {
        startNow().then(() => waitInitAndRun(() => window.changeTheme?.()));
      }
    };

    window.checkUploadLimit = () => {
      if (window.matchMedia("(pointer: coarse)").matches && navigator.vibrate) navigator.vibrate(50);
      window.ensureSwalLoaded?.();
      startNow();
      try {
        let localData = JSON.parse(localStorage.getItem("local_user_uploads") || "[]");
        if (!Array.isArray(localData)) localData = [];
        const recent = localData.filter(t => Date.now() - t < 86400000);
        if (recent.length >= 2) {
          waitInitAndRun(() => window.canUserUpload?.());
          return;
        }
      } catch (e) {}
      document.getElementById("file-upload")?.click();
    };

  window.uploadImage = (ev) => {
      const files = ev?.target?.files ? Array.from(ev.target.files) : [];
      if (!files.length) return;
      window.ensureSwalLoaded?.();
      startNow().then(() => waitInitAndRun(() => window.uploadImage?.({ target: { files } })));
    };

    // Drag & Drop υποστήριξη πριν καν φορτώσει το Firebase
    const dragOverlay = document.getElementById("drag-overlay");
    if (dragOverlay) {
      let dc = 0;
      ["dragenter", "dragover", "dragleave", "drop"].forEach(evName => {
        albumEl.addEventListener(evName, e => { if (!window._schoolAlbumInitialized) { e.preventDefault(); e.stopPropagation(); } });
      });
      albumEl.addEventListener("dragenter", () => { if (!window._schoolAlbumInitialized) { dc++; dragOverlay.classList.add("active"); } });
      albumEl.addEventListener("dragleave", () => { if (!window._schoolAlbumInitialized && --dc <= 0) { dc = 0; dragOverlay.classList.remove("active"); } });
    albumEl.addEventListener("drop", async (e) => {
        if (window._schoolAlbumInitialized) return;
        dc = 0;
        dragOverlay.classList.remove("active");
        const file = e.dataTransfer?.files?.[0];
        if (!file) return;
       if (liteActiveThemeId && liteCurrentViewId !== liteActiveThemeId) {
          const sw = await window.ensureSwalLoaded?.();
          if (sw) sw.fire({ icon: "warning", title: "Κλειδωμένο Άλμπουμ", text: "Δεν μπορείς να προσθέσεις φωτογραφίες στο Αρχείο!", confirmButtonColor: "#1e6cff" });
          else window._showSchoolToast?.("🗂️ <strong>Κλειδωμένο Άλμπουμ:</strong> Δεν μπορείς να προσθέσεις φωτογραφίες στο Αρχείο!", "warn", 4200);
          return;
        }
        window.ensureSwalLoaded?.();
        startNow().then(() => waitInitAndRun(() => window.uploadImage?.({ target: { files: [file] } })));
      });
    }

 // Άμεση ζωγραφική 0ms από τοπικό snapshot (μόνο όταν ο διακόπτης είναι ανοιχτός) + Αθόρυβος έλεγχος εγκυρότητας
    let snapHydrated = false;
    let liteNearArmed = false;
    let wasSwitchHidden = isAlbumHiddenBySwitch();

  const hydrateLiteSnapOnce = () => {
      if (snapHydrated || window._schoolAlbumInitialized) return;
      snapHydrated = true;
      try {
        const rawSnap = localStorage.getItem(ALBUM_SNAP_KEY);
        if (rawSnap) {
          const snap = JSON.parse(rawSnap);
          if (snap && (Date.now() - snap.ts < 2592000000) && Array.isArray(snap.photos)) {
            liteSnapTs = Number(snap.ts) || 0;
            liteActiveThemeId = snap.activeId || snap.viewId || "";
            liteCurrentViewId = liteActiveThemeId || snap.viewId || "";
            liteSnapVer = Number(snap.ver) || 0;
            liteSnapViewId = liteCurrentViewId;
            const dispEl = document.getElementById("display-theme");
            const selEl = document.getElementById("theme-selector");
            if (dispEl && snap.themeName) {
              dispEl.innerText = snap.themeName;
              window._syncAlbumSeason(snap.themeName);
            }
            if (selEl && snap.selectorHtml && !selEl.children.length) {
              selEl.innerHTML = snap.selectorHtml;
              if (liteCurrentViewId) selEl.value = liteCurrentViewId;
            }
            window.allFetchedAlbumPhotos = snap.photos;
            liteSnapTotal = Math.max(Number(snap.total) || 0, snap.photos.length);
            if (snap.total <= snap.photos.length) liteFullLoadedForView = liteCurrentViewId;
            paintLitePhotos(false);
          }
        }
      } catch (e) {}
    };

    const armLiteNearSync = () => {
      if (liteNearArmed || window._schoolAlbumBooted) return;
      liteNearArmed = true;
      observeNearStable(albumEl, () => {
        liteNearArmed = false;
        if (!isAlbumHiddenBySwitch() && !window._schoolAlbumBooted) {
          syncAlbumLite(false);
        }
      }, "200px");
    };

    const handleAlbumSwitchChange = () => {
      const hiddenNow = isAlbumHiddenBySwitch();
      if (hiddenNow === wasSwitchHidden) return;
      wasSwitchHidden = hiddenNow;
      if (hiddenNow) {
        parkAlbumDomImages();
        window._albCtx?.onFullSwitchChange?.(true);
        return;
      }
      unparkAlbumDomImages();
      if (window._schoolAlbumInitialized) {
        window._albCtx?.onFullSwitchChange?.(false);
        return;
      }
      if (!snapHydrated) hydrateLiteSnapOnce();
      else if (liteNeedsPaintOnShow) paintLitePhotos(false);
      window._syncAlbumThemeUI?.();
      if (!window._schoolAlbumBooted && (liteLastSyncTs === 0 || Date.now() - liteLastSyncTs > 60000)) {
        armLiteNearSync();
      }
    };

    if (!wasSwitchHidden) {
      hydrateLiteSnapOnce();
      window._syncAlbumThemeUI?.();
    }

    window._wakeAlbumLite = () => syncAlbumLite(false);
    window._ensureFullAlbumLite = () => {
      if (!window._schoolAlbumInitialized && liteCurrentViewId && liteFullLoadedForView !== liteCurrentViewId) {
        syncAlbumLite(true);
      }
    };

    window.addEventListener("mobGadgetsVisibility", handleAlbumSwitchChange);
    observeBodyResize?.(handleAlbumSwitchChange);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden || window._schoolAlbumBooted || isAlbumHiddenBySwitch() || Date.now() - liteLastSyncTs < 6000) return;
      const r = albumEl.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      if ((r.width > 0 || r.height > 0) && r.bottom >= -250 && r.top <= vh + 250) {
        syncAlbumLite(false);
      }
    });

   setTimeout(armLiteNearSync, 0);
  };

const queueAlbumBoot = () => {
    if (typeof scheduleBelowFold === "function") scheduleBelowFold(bootSchoolAlbum);
    else setTimeout(bootSchoolAlbum, 0);
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", queueAlbumBoot, { once: true });
  } else {
    setTimeout(queueAlbumBoot, 0);
  }
})();

;(() => {
  'use strict';
  const initInfiniteScroll = () => {

    // infinite
  
    if (document.getElementById('infinite-scroll-sentinel')) return;

   const path = window._initDocPath || window.location.pathname;
    if (path.match(/\/\d{4}\/\d{2}\/.*\.html/) || path.match(/\/p\/.*\.html/)) return;
  
  const postsContainer = document.querySelector('.widget.Blog') || document.querySelector('.blog-posts') || document.querySelector('#main') || document.querySelector('.main-inner');
    const loadMoreBtn = document.querySelector('.blog-pager-older-link a') || document.querySelector('.blog-pager-older-link');
    
    if (!postsContainer || !loadMoreBtn) return;

  // ΔΙΟΡΘΩΣΗ BUG 1: Αφαιρέθηκε το παγκόσμιο μπλοκάρισμα για να λειτουργούν τα πλαϊνά widgets.
    let isFetching = false;
    let resizeDebounceTimer; // ΝΕΑ ΔΙΟΡΘΩΣΗ: Παγκόσμιο χρονόμετρο για να μην συγκρούονται οι αναρτήσεις
    const originalBtnText = loadMoreBtn.innerHTML;
    loadMoreBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (!isFetching) loadNextPage();
    });
   // Τα στυλ του Infinite Scroll φορτώνουν πλέον από το ola214.min.css

  // 4. Δημιουργία αόρατου σημείου ελέγχου (Sentinel)
    const sentinel = document.createElement('div');
    sentinel.id = 'infinite-scroll-sentinel';
    sentinel.setAttribute('aria-hidden', 'true'); // Φιλικό προς Screen Readers
    sentinel.style.cssText = 'height: 1px; width: 100%; pointer-events: none; visibility: hidden; margin: 0; padding: 0; clear: both; grid-column: 1 / -1;';
    postsContainer.appendChild(sentinel);
    const endOfPosts = () => {

      // Προστασία πλοήγησης: Κρύβουμε αυστηρά ΜΟΝΟ το δοχείο των παλαιότερων αναρτήσεων 
        // ώστε να παραμείνει ορατό το κουμπί των "Νεότερων Αναρτήσεων" και της "Αρχικής".
        if (loadMoreBtn.parentElement && (loadMoreBtn.parentElement.classList.contains('blog-pager-older-link') || loadMoreBtn.parentElement.id === 'blog-pager-older-link')) {
            loadMoreBtn.parentElement.style.setProperty('display', 'none', 'important');
        }
        
        loadMoreBtn.style.setProperty('display', 'none', 'important');
        sentinel.remove();     // Διαγραφή από το DOM (Εξοικονόμηση πόρων)
        observer.disconnect(); // Σταματάμε να "ακούμε" το scroll
    };
let jsonCursorIso = '';
    let cachedDateFmt = null;
    const infTxtDec = document.createElement('textarea');
    const decodeInfEnt = (s) => {
        if (!s || !s.includes('&')) return s || '';
        infTxtDec.innerHTML = s;
        return infTxtDec.value;
    };
    const DAYS_INF = ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'];
    const MONTHS_INF = ['Ιανουαρίου', 'Φεβρουαρίου', 'Μαρτίου', 'Απριλίου', 'Μαΐου', 'Ιουνίου', 'Ιουλίου', 'Αυγούστου', 'Σεπτεμβρίου', 'Οκτωβρίου', 'Νοεμβρίου', 'Δεκεμβρίου'];

    const getInfDateFormatter = () => {
        if (cachedDateFmt) return cachedDateFmt;
        const sample = (postsContainer.querySelector('.mobile-date-outer:not(.fb-injected) .date-header')?.textContent || '').trim();
        const sNorm = sample.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (/^\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}$/.test(sample)) {
            const sep = sample.includes('-') ? '-' : (sample.includes('.') ? '.' : '/');
            cachedDateFmt = (d) => `${String(d.getDate()).padStart(2, '0')}${sep}${String(d.getMonth() + 1).padStart(2, '0')}${sep}${d.getFullYear()}`;
        } else {
            const hasWd = /κυριακ|δευτερ|τριτ|τεταρτ|πεμπτ|παρασκευ|σαββατ/.test(sNorm);
            const comma = sample.includes(',') ? ',' : '';
            cachedDateFmt = hasWd
                ? (d) => `${DAYS_INF[d.getDay()]}${comma} ${d.getDate()} ${MONTHS_INF[d.getMonth()]} ${d.getFullYear()}`
                : (d) => `${d.getDate()} ${MONTHS_INF[d.getMonth()]} ${d.getFullYear()}`;
        }
        return cachedDateFmt;
    };

    const commitNewPostsToDom = (fragment, postsArray, skipAnim) => {
        const rawCurrentPosts = postsContainer.querySelectorAll('.date-outer:not(.fb-injected), .post-outer:not(.fb-injected), article.post:not(.fb-injected), .post:not(.fb-injected), .mobile-date-outer:not(.fb-injected), .mobile-post-outer:not(.fb-injected)');
        const currentPostsArray = Array.from(rawCurrentPosts).filter(post => !post.parentElement.closest('.date-outer, .post-outer, article.post, .post, .mobile-date-outer, .mobile-post-outer'));
        const lastPost = currentPostsArray[currentPostsArray.length - 1];

      const normHdr = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/^(?:κυριακη|δευτερα|τριτη|τεταρτη|πεμπτη|παρασκευη|σαββατο)\s+/u, '').replace(/^0+(?=\d)/, '');
        const existingHdrs = postsContainer.querySelectorAll('.date-outer:not(.fb-injected) .date-header:not([data-dup-date="1"])');
        let runningDateNorm = existingHdrs.length ? normHdr(existingHdrs[existingHdrs.length - 1].textContent) : '';
        fragment.querySelectorAll('.date-header').forEach(hdr => {
            const curNorm = normHdr(hdr.textContent);
            if (!curNorm) return;
            if (curNorm === runningDateNorm) {
                hdr.dataset.dupDate = '1';
                hdr.style.setProperty('display', 'none', 'important');
            } else {
                runningDateNorm = curNorm;
            }
        });

        const pinnedFb = postsContainer.querySelector('.fb-injected[data-fb-outoforder="1"]');
        const pinRect = pinnedFb ? pinnedFb.getBoundingClientRect() : null;
        const pinPrevTop = (pinRect && pinRect.bottom > 0 && pinRect.top < window.innerHeight) ? pinRect.top : null;

        if (lastPost) lastPost.after(fragment);
        else postsContainer.insertBefore(fragment, sentinel);

        window._syncParentPostsOrder?.();
        window._dedupeBlogDateHeaders?.(postsContainer);

        if (pinPrevTop !== null && pinnedFb.isConnected) {
            const deltaY = pinnedFb.getBoundingClientRect().top - pinPrevTop;
            if (Math.abs(deltaY) > 1) {
                const htmlEl = document.documentElement;
                const prevBeh = htmlEl.style.scrollBehavior;
                htmlEl.style.scrollBehavior = 'auto';
                window.scrollBy(0, deltaY);
                htmlEl.style.scrollBehavior = prevBeh;
                if (pinnedFb.dataset.fbOutoforder === '1') window._armFbHashHold?.();
            }
        }

        if (!skipAnim) {
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    postsArray.forEach((post, index) => {
                        setTimeout(() => {
                            post.classList.remove('infinite-post-hidden');
                            post.classList.add('infinite-post-visible');
                            setTimeout(() => post.classList.remove('infinite-post-visible'), 1000);
                        }, index * 100);
                    });
                });
            });
        }

        document.dispatchEvent(new CustomEvent('newPostsLoaded', { detail: { posts: postsArray } }));
    };

    const loadNextMobileJson = async () => {
        const seenPaths = new Set();
        postsContainer.querySelectorAll('.mobile-post-outer .mobile-index-title a[href]').forEach(a => {
            try { seenPaths.add(new URL(a.href, window.location.origin).pathname); } catch (e) {}
        });

       if (!jsonCursorIso) {
            const abbrs = postsContainer.querySelectorAll('.mobile-date-outer:not(.fb-injected) abbr.published[title]');
            const rawIso = abbrs.length ? (abbrs[abbrs.length - 1].getAttribute('title') || '') : '';
            const ms = rawIso ? Date.parse(rawIso) : NaN;
            jsonCursorIso = !isNaN(ms) ? new Date(ms - 1000).toISOString() : rawIso;
        }
        if (!jsonCursorIso) return false;

     let labelPart = '';
        let labelQuery = '';
        if (path.startsWith('/search/label/')) {
            const rawLbl = path.slice('/search/label/'.length);
            if (rawLbl) {
                let decodedLbl = '';
                try {
                    decodedLbl = decodeURIComponent(rawLbl.replace(/\+/g, '%20'));
                } catch (e) {
                    decodedLbl = rawLbl.replace(/\+/g, ' ');
                }
                if (decodedLbl.includes('/')) {
                    labelQuery = `&q=${encodeURIComponent(`label:"${decodedLbl}"`)}`;
                } else {
                    labelPart = `/-/${encodeURIComponent(decodedLbl)}`;
                }
            }
        }

      const BATCH_REQ = 8;
        const base = window.location.hostname.includes('blogspot.') ? '' : 'https://dimperist.blogspot.com';
        const apiUrl = `${base}/feeds/posts/default${labelPart}?alt=json&orderby=published${labelQuery}&published-max=${encodeURIComponent(jsonCursorIso)}&max-results=${BATCH_REQ}`;
        const res = await window._bgFetch(apiUrl, {}, 8000);
        if (!res.ok) throw new Error(`Feed HTTP ${res.status}`);
        const data = await res.json();
        const rawEntries = data?.feed?.entry || [];

        if (!rawEntries.length) {
            endOfPosts();
            return true;
        }

        const entries = rawEntries.slice().sort((a, b) => (Date.parse(b.published?.$t || '') || 0) - (Date.parse(a.published?.$t || '') || 0));

        const keepM1 = Boolean(postsContainer.querySelector('.mobile-index-title a[href*="m=1"]')) || /(?:^|[?&])m=1(?:&|$)/.test(window.location.search);
        const fmtDate = getInfDateFormatter();
        const fragment = document.createDocumentFragment();
        const postsArray = [];
        let oldestIso = jsonCursorIso;
        let oldestBatchMs = Infinity;

        for (let i = 0; i < entries.length; i++) {
            const ent = entries[i];
            const pubIso = ent.published?.$t || '';
            const pubMs = pubIso ? Date.parse(pubIso) : NaN;
            if (!isNaN(pubMs) && pubMs < oldestBatchMs) {
                oldestBatchMs = pubMs;
                oldestIso = pubIso;
            } else if (pubIso && oldestBatchMs === Infinity) {
                oldestIso = pubIso;
            }

            const altHref = ent.link?.find(l => l.rel === 'alternate')?.href || '';
            if (!altHref) continue;
            let entPath = '';
            try { entPath = new URL(altHref, window.location.origin).pathname; } catch (e) { continue; }
            if (!entPath || seenPaths.has(entPath)) continue;
            seenPaths.add(entPath);

            const postUrl = (keepM1 && !/[?&]m=1(?:&|$)/.test(altHref))
                ? `${altHref}${altHref.includes('?') ? '&' : '?'}m=1`
                : altHref;
         const titleTxt = decodeInfEnt((ent.title?.$t || '').trim()) || 'Ανακοίνωση';
            const pubDate = pubIso ? new Date(pubIso) : new Date();
            const dateHdrTxt = isNaN(pubDate.getTime()) ? '' : fmtDate(pubDate);
            const rawHtml = ent.content?.$t || ent.summary?.$t || '';
          if (ent.content?.$t) {
                const bMap = window._dimperFastBodyMap || (window._dimperFastBodyMap = Object.create(null));
                const bKeys = Object.keys(bMap);
                if (bKeys.length >= 40 && !(entPath in bMap)) delete bMap[bKeys[0]];
                const entLabels = Array.isArray(ent.category) ? ent.category.map(c => c?.term).filter(Boolean) : [];
                bMap[entPath] = { html: ent.content.$t, title: titleTxt, labels: entLabels };
            }
            let rawThumb = ent.media$thumbnail?.url || '';
            if (!rawThumb && rawHtml) {
                const imRe = /<img\b[^>]*>/gi;
                let m;
                while ((m = imRe.exec(rawHtml)) !== null) {
                    if (/\b(?:width|height)\s*=\s*["']?1["']?(?:\s|>|\/)/i.test(m[0])) continue;
                    const sM = m[0].match(/\bsrc\s*=\s*["']([^"']+)["']/i);
                    if (sM?.[1] && !/tracker|feedburner|icon18_/i.test(sM[1])) { rawThumb = decodeInfEnt(sM[1]); break; }
                }
                if (!rawThumb) {
                    const ytM = rawHtml.match(/(?:youtube(?:-nocookie)?\.com\/(?:shorts\/|(?:v|e(?:mbed)?)\/|watch\?(?:[^"']*&)v=)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
                    if (ytM?.[1]) rawThumb = `https://i.ytimg.com/vi/${ytM[1]}/hqdefault.jpg`;
                }
            }

            const optThumb = rawThumb
                ? rawThumb
                    .replace(/\/(w\d+-h\d+|s\d+)[^\/]*\//, '/s240-c-rw/')
                    .replace(/=(?:[swh]\d+[^/?#]*|d)$/i, '=s240-c-rw')
                    .replace(/(ytimg\.com|youtube\.com)(\/vi\/[^\/]+)\/default\.jpg/i, '$1$2/hqdefault.jpg')
                : '';

            const plainTxt = rawHtml
                ? decodeInfEnt(
                    rawHtml
                        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
                        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
                        .replace(/<[^>]+>/g, ' ')
                  ).replace(/\s+/g, ' ').trim()
                : '';

         let snipTxt = plainTxt;
            let shortMeta = null;
            const hasFullEntryHtml = Boolean(ent.content?.$t);
            if (plainTxt.length > (hasFullEntryHtml ? 160 : 136)) {
                let cut = plainTxt.lastIndexOf(' ', 136);
                if (cut < 90) cut = 136;
                snipTxt = plainTxt.slice(0, cut).trim() + '…';
            } else if (hasFullEntryHtml && window._buildShortMobMeta) {
                shortMeta = window._buildShortMobMeta(entPath, rawHtml, Boolean(optThumb), snipTxt);
            } else if (window._seedShortMobMeta && snipTxt.length < 115) {
                const hasRichMedia = /<(?:img|iframe|video|audio|table|embed|object|svg|canvas|form|button|details)\b|smart-widget/i.test(rawHtml);
                window._seedShortMobMeta(entPath, { b: Boolean(optThumb || hasRichMedia), h: '' });
            }

            const outer = document.createElement('div');
            outer.className = 'mobile-date-outer date-outer';

            if (dateHdrTxt) {
                const dHdr = document.createElement('div');
                dHdr.className = 'date-header';
                const dSp = document.createElement('span');
                dSp.textContent = dateHdrTxt;
                dHdr.appendChild(dSp);
                outer.appendChild(dHdr);
            }

            const card = document.createElement('div');
            card.className = 'mobile-post-outer';

            if (pubIso) {
                const abbr = document.createElement('abbr');
                abbr.className = 'published';
                abbr.title = pubIso;
                abbr.style.display = 'none';
                card.appendChild(abbr);
            }

            const h3 = document.createElement('h3');
            h3.className = 'mobile-index-title entry-title';
            h3.setAttribute('itemprop', 'name');
            const tLink = document.createElement('a');
            tLink.href = postUrl;
            tLink.textContent = titleTxt;
            h3.appendChild(tLink);
            card.appendChild(h3);

            const arr = document.createElement('div');
            arr.className = 'mobile-index-arrow';
            arr.setAttribute('aria-hidden', 'true');
            arr.style.display = 'none';
            card.appendChild(arr);

            const contents = document.createElement('div');
            contents.className = 'mobile-index-contents';

            if (optThumb) {
                const thWrap = document.createElement('div');
                thWrap.className = 'mobile-index-thumbnail';
                const thA = document.createElement('a');
                thA.className = 'mobile-thumb-link';
                thA.href = postUrl;
                thA.tabIndex = -1;
                const imBox = document.createElement('div');
                imBox.className = 'Image';
                const imEl = document.createElement('img');
                imEl.alt = '';
                imEl.loading = 'lazy';
                imEl.decoding = 'async';
                imEl.dataset.fb = rawThumb;
                imEl.onerror = function() {
                    this.onerror = null;
                    if (this.dataset.fb && this.src !== this.dataset.fb) this.src = this.dataset.fb;
                };
                imEl.src = optThumb;
                imBox.appendChild(imEl);
                thA.appendChild(imBox);
                thWrap.appendChild(thA);
                contents.appendChild(thWrap);
            }

        const pBody = document.createElement('div');
            pBody.className = 'post-body';
            if (shortMeta?.h || snipTxt) {
                const snDiv = document.createElement('div');
                snDiv.className = 'mobile-snippet-text';
                if (shortMeta && !shortMeta.b) {
                    snDiv.style.cssText = 'display:block !important;-webkit-line-clamp:unset !important;max-height:none !important;overflow:visible !important;';
                }
                if (shortMeta?.h) {
                    snDiv.innerHTML = shortMeta.h;
                    tagEmojiListItems(snDiv);
                } else {
                    snDiv.textContent = snipTxt;
                }
                pBody.appendChild(snDiv);
            }
            contents.appendChild(pBody);
            card.appendChild(contents);

            const clr = document.createElement('div');
            clr.style.clear = 'both';
            card.appendChild(clr);

            outer.appendChild(card);
            postsArray.push(outer);
            fragment.appendChild(outer);
        }

     const oldestMs = Date.parse(oldestIso);
        jsonCursorIso = !isNaN(oldestMs)
            ? new Date(oldestMs - 1000).toISOString()
            : oldestIso;

        if (postsArray.length > 0) {
            commitNewPostsToDom(fragment, postsArray, true);
        }

      if (entries.length < BATCH_REQ || postsArray.length === 0) {
            endOfPosts();
        } else {
          const htmlSafeIso = jsonCursorIso.replace(/\.\d{3}Z$/, 'Z');
            const nextSynthetic = `${path}?updated-max=${encodeURIComponent(htmlSafeIso)}&by-date=true${keepM1 ? '&m=1' : ''}`;
            loadMoreBtn.innerHTML = originalBtnText;
            loadMoreBtn.href = nextSynthetic;
            if (loadMoreBtn.querySelector('a')) loadMoreBtn.querySelector('a').href = nextSynthetic;
            loadMoreBtn.setAttribute('data-safe-url', nextSynthetic);
        }
        return true;
    };

    let mobJsonDisabled = false;

  // 5. Βελτιστοποιημένη Φόρτωση με Async/Await & Αυτόματο Fallback σε HTML
    const loadNextPage = async () => {
        const currentHref = loadMoreBtn.getAttribute('data-safe-url') || loadMoreBtn.href || (loadMoreBtn.querySelector('a') ? loadMoreBtn.querySelector('a').href : null);
        if (isFetching || !currentHref) return;

        loadMoreBtn.setAttribute('data-safe-url', currentHref);
        isFetching = true;
        let hasError = false;
        observer.unobserve(sentinel);

        let nextUrl = currentHref;
        if (window.location.protocol === 'https:' && nextUrl.startsWith('http://')) {
            nextUrl = nextUrl.replace('http://', 'https://');
        }

        loadMoreBtn.classList.add('infinite-btn-loading');
        loadMoreBtn.innerHTML = '<span aria-live="polite" style="font-size:14px;line-height:1.4;display:inline-block;vertical-align:middle;">⏳ Φόρτωση επόμενων...</span>';

        const canUseMobJson = !mobJsonDisabled &&
            postsContainer.getElementsByClassName('mobile-post-outer').length > 0 &&
            (path === '/' || path === '' || path.startsWith('/search/label/')) &&
            !/[?&]q=/i.test(window.location.search);

        try {
            if (canUseMobJson) {
                try {
                    if (await loadNextMobileJson()) return;
                } catch (jsonErr) {
                    if (jsonErr?.name === 'AbortError' && window._isNavLeaving?.()) return;
                    mobJsonDisabled = true;
                }
            }

            const response = await window._bgFetch(nextUrl, {}, 10000);
            if (!response.ok) throw new Error(`Network response error: ${response.status}`);

            const html = await response.text();
            const doc = new DOMParser().parseFromString(html, "text/html");
            const newDocContainer = doc.querySelector('.widget.Blog') || doc.querySelector('.blog-posts') || doc.querySelector('#main') || doc.querySelector('.main-inner');
            const rawNewPosts = newDocContainer ? newDocContainer.querySelectorAll('.date-outer, .post-outer, article.post, .post, .mobile-date-outer, .mobile-post-outer') : [];
            const existingDomPaths = new Set();
            postsContainer.querySelectorAll('.post-title a[href], .mobile-index-title a[href], .entry-title a[href]').forEach(a => {
                try { existingDomPaths.add(new URL(a.href, window.location.origin).pathname); } catch (e) {}
            });
            const postsArray = Array.from(rawNewPosts).filter(post => {
                if (post.parentElement.closest('.date-outer, .post-outer, article.post, .post, .mobile-date-outer, .mobile-post-outer')) return false;
                const links = post.querySelectorAll('.post-title a[href], .mobile-index-title a[href], .entry-title a[href]');
                if (!links.length) return true;
                return Array.from(links).some(a => {
                    try { return !existingDomPaths.has(new URL(a.href, window.location.origin).pathname); }
                    catch (e) { return true; }
                });
            });

            if (postsArray.length > 0) {
                const skipAnim = window.innerWidth <= 768 || Boolean(window.matchMedia?.('(pointer: coarse)').matches) || document.documentElement.classList.contains('a11y-no-animations');
                const fragment = document.createDocumentFragment();

                postsArray.forEach(post => {
                    if (!skipAnim) post.classList.add('infinite-post-hidden');
            
                    post.querySelectorAll('script').forEach(oldScript => {
           
                    // ΝΕΑ ΔΙΟΡΘΩΣΗ: Έλεγχος για διπλότυπα εργαλεία ΟΧΙ ΜΟΝΟ στη ζωντανή σελίδα, 
                        // αλλά ΚΑΙ μέσα στο ίδιο το "πακέτο" των νέων άρθρων (fragment).
                        if (oldScript.src && (Array.from(document.scripts).some(s => s.src === oldScript.src) || Array.from(fragment.querySelectorAll('script')).some(s => s.src === oldScript.src))) {
                            oldScript.remove();
                            return;
                        }

                       const newScript = document.createElement('script');
                        Array.from(oldScript.attributes).forEach(attr => newScript.setAttribute(attr.name, attr.value));
              
                 if (newScript.src) {
                            newScript.async = false;
                            newScript.textContent = oldScript.textContent;
                        } else {
                            // Αναγνώριση του τύπου του script
                            const scriptType = (oldScript.getAttribute('type') || '').toLowerCase();
                            const isExecutableJS = !scriptType || scriptType === 'text/javascript' || scriptType === 'application/javascript' || scriptType === 'module';

                       if (isExecutableJS && oldScript.textContent.trim() !== '') {
                                // ΝΕΑ ΔΙΟΡΘΩΣΗ (BLOB): Μετατροπή των εσωτερικών scripts σε εικονικά εξωτερικά.
                                // Αναγκάζει τον browser να περιμένει να κατέβουν πρώτα οι βιβλιοθήκες!
                                const blob = new Blob([oldScript.textContent], { type: 'text/javascript' });
                                const blobUrl = URL.createObjectURL(blob);
                                newScript.src = blobUrl;
                                newScript.async = false; 
                                
                                // Απελευθέρωση της μνήμης (Memory Management) μόλις το script εκτελεστεί.
                                newScript.onload = () => URL.revokeObjectURL(blobUrl);
                                newScript.onerror = () => URL.revokeObjectURL(blobUrl);
                            } else {
                                // Τα JSON-LD (SEO) και τα HTML Templates παραμένουν άθικτα,
                                // και χωρίς τα άγκιστρα {} της αρχικής έκδοσης!
                                newScript.textContent = oldScript.textContent;
                            }
                    }
                        oldScript.parentNode.replaceChild(newScript, oldScript);
                    });

                    post.querySelectorAll('a[imageanchor="1"], a[href$=".jpg"], a[href$=".png"], a[href$=".jpeg"]').forEach(link => {
                        link.setAttribute('target', '_blank');
                        link.setAttribute('rel', 'noopener noreferrer');
                    });
                    
                   fragment.appendChild(post);
                });

            fragment.querySelectorAll('.mobile-index-thumbnail img').forEach(img => {
                    const ds = img.getAttribute('data-src');
                    const s = ds || img.getAttribute('src') || '';
                    if (!s || s.startsWith('data:')) return;
                    if (ds) img.removeAttribute('data-src');
                    if (!img.hasAttribute('loading')) img.setAttribute('loading', 'lazy');
                    const next = s
                        .replace(/\/(w\d+-h\d+|s\d+)[^\/]*\//, '/s240-c-rw/')
                        .replace(/=(?:[swh]\d+[^/?#]*|d)$/i, '=s240-c-rw')
                        .replace(/(ytimg\.com|youtube\.com)(\/vi\/[^\/]+)\/default\.jpg/i, '$1$2/hqdefault.jpg');
                  if (!img.dataset.fb) {
                        img.dataset.fb = s;
                        img.addEventListener('error', function onThumbErr() {
                            img.removeEventListener('error', onThumbErr);
                            if (img.dataset.fb && img.src !== img.dataset.fb) img.src = img.dataset.fb;
                        });
                    }
                    img.src = next;
                });

           upgradeYoutubeIframes(fragment);
              tagEmojiListItems(fragment);

                // ΔΙΟΡΘΩΣΗ BUG 5: Πλήρης κάλυψη WebP/srcset, YouTube Iframes, και Backgrounds
                fragment.querySelectorAll('img[data-src], img[data-original], img[b\\:lazy-src], img[data-srcset], source[data-srcset], iframe[data-src], [data-bg]').forEach(el => {
                    const realSrc = el.getAttribute('data-src') || el.getAttribute('data-original') || el.getAttribute('b:lazy-src');
                    const realSrcset = el.getAttribute('data-srcset');
                    const realBg = el.getAttribute('data-bg');

                    if (realSrc && el.tagName !== 'SOURCE') {
                        if ((el.tagName === 'IMG' || el.tagName === 'IFRAME') && !el.hasAttribute('loading')) {
                            el.setAttribute('loading', 'lazy');
                        }
                        el.src = realSrc;
                        el.removeAttribute('data-src'); el.removeAttribute('data-original'); el.removeAttribute('b:lazy-src');
                    }
                    if (realSrcset) {
                        el.srcset = realSrcset;
                        el.removeAttribute('data-srcset');
                    }
                    if (realBg) {
                        el.style.backgroundImage = `url('${realBg}')`;
                        el.removeAttribute('data-bg');
                    }
                    el.classList.remove('lazy', 'lazyload', 'lazy-hidden');
                    el.classList.add('lazyloaded');
                });

                fragment.querySelectorAll('img:not([loading]), iframe:not([loading])').forEach(el => {
                    el.setAttribute('loading', 'lazy');
                });
                fragment.querySelectorAll('.post-body img, .entry-content img').forEach(img => {
                    if (!img.hasAttribute('decoding')) img.setAttribute('decoding', 'async');
                    optimizePostImg(img);
                });

    if (typeof document.write === 'function' && !window.isDocWriteSafeguarded) {
                    document.write = function() { console.warn('Αποτράπηκε page wipe από καθυστερημένο document.write'); };
                    document.writeln = function() {};
                    window.isDocWriteSafeguarded = true;
                }

                commitNewPostsToDom(fragment, postsArray, skipAnim);

               setTimeout(() => {
                   postsArray.forEach(post => {
                       if (window.twttr && window.twttr.widgets && typeof window.twttr.widgets.load === 'function') window.twttr.widgets.load(post);
                       if (window.FB && window.FB.XFBML && typeof window.FB.XFBML.parse === 'function') window.FB.XFBML.parse(post);
                   });
                   if (window.instgrm && window.instgrm.Embeds && typeof window.instgrm.Embeds.process === 'function') window.instgrm.Embeds.process();
               }, 500);
                const newLink = doc.querySelector('.blog-pager-older-link a') || doc.querySelector('.blog-pager-older-link [href]') || doc.querySelector('.blog-pager-older-link');
                
                // Προσθήκη .getAttribute('href') για αποφυγή σφαλμάτων "about:blank" από τον DOMParser
                const newHref = newLink ? (newLink.getAttribute('href') || newLink.href || (newLink.querySelector('a') ? newLink.querySelector('a').getAttribute('href') || newLink.querySelector('a').href : null)) : null;

              if (newHref && newHref !== nextUrl) {
    
                    loadMoreBtn.innerHTML = originalBtnText; 

                    loadMoreBtn.href = newHref;
                    if (loadMoreBtn.querySelector('a')) loadMoreBtn.querySelector('a').href = newHref;
                    
                    // ΚΡΙΣΙΜΗ ΔΙΟΡΘΩΣΗ: Ενημερώνουμε το data-safe-url για να μην διαβάζει τα παλιά άρθρα!
                    loadMoreBtn.setAttribute('data-safe-url', newHref);
                    
                } else {
                    endOfPosts();
                }
            } else {
                endOfPosts();
            }

   } catch (error) {
            if (error?.name === 'AbortError' && window._isNavLeaving?.()) return;
            console.error("Infinite Scroll Error:", error);
            hasError = true; // Καταγράφουμε το σφάλμα
            // FAIL-SAFE / ERROR RECOVERY: Επιτρέπει στον χρήστη να ξαναπροσπαθήσει χωρίς να σπάσει η σελίδα
            loadMoreBtn.innerHTML = '<span style="font-size:14px;line-height:1.4;display:inline-block;vertical-align:middle;">⚠️ Σφάλμα σύνδεσης. Πατήστε για επανάληψη.</span>';
            
     } finally {
            // Εκτελείται ΠΑΝΤΑ (Επαναφορά μεταβλητών & CSS)
            loadMoreBtn.classList.remove('infinite-btn-loading');
     
            setTimeout(() => {
                isFetching = false;
                if (sentinel.parentNode && !hasError) observer.observe(sentinel);
            }, 500);
        }
    };

 let holdUntilUserScroll = false;
    let releaseBound = false;
    const unbindHold = () => {
        if (!releaseBound) return;
        releaseBound = false;
        window.removeEventListener('wheel', onUserScrollIntent);
        window.removeEventListener('touchmove', onUserScrollIntent);
        window.removeEventListener('keydown', onUserKeyIntent);
    };
    const onUserScrollIntent = () => {
        if (!holdUntilUserScroll) return;
        holdUntilUserScroll = false;
        window._fbHashHoldActive = false;
        unbindHold();
        if (!isFetching && sentinel.parentNode) {
            const margin = window.innerWidth <= 768 ? 600 : 1000;
            if (sentinel.getBoundingClientRect().top <= window.innerHeight + margin) {
                loadNextPage();
            }
        }
    };
    function onUserKeyIntent(e) {
        if (['ArrowDown', 'PageDown', ' ', 'End'].includes(e.key)) onUserScrollIntent();
    }
    window._armFbHashHold = () => {
        holdUntilUserScroll = true;
        window._fbHashHoldActive = true;
        if (!releaseBound) {
            releaseBound = true;
            window.addEventListener('wheel', onUserScrollIntent, { passive: true });
            window.addEventListener('touchmove', onUserScrollIntent, { passive: true });
            window.addEventListener('keydown', onUserKeyIntent, { passive: true });
        }
    };
    if (window._fbHashHoldActive) window._armFbHashHold();

    // 6. Τέλειος Intersection Observer
    const observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && !holdUntilUserScroll) {
            loadNextPage();
        }
    }, {
        rootMargin: window.innerWidth <= 768 ? '600px 0px' : '1000px 0px'
    });

 observer.observe(sentinel);
};

const bootInfiniteScroll = () => {
    const initPath = window._initDocPath || window.location.pathname;
    const isHome = initPath === '/' || initPath === '';
    const blogEl = document.getElementById('Blog1');
    if (isHome && window.innerWidth <= 768 && blogEl && !document.body?.classList.contains('mob-gadgets-hidden') && !window.location.hash.startsWith('#fb-post-')) {
        let booted = false;
        const runOnce = () => {
            if (booted) return;
            booted = true;
            initInfiniteScroll();
        };
        observeNearStable(blogEl, runOnce, '800px');
        window.addEventListener('hashchange', () => {
            if (window.location.hash.startsWith('#fb-post-')) runOnce();
        });
    } else {
        initInfiniteScroll();
    }
};

scheduleBelowFold(bootInfiniteScroll);
 })();

;(() => {
  'use strict';
  //reactionsneo
    // ==========================================
    // 1. CONFIGURATION & STATE
    // ==========================================
  const CONFIG = Object.freeze({
       SELECTORS: {
            // Αφαιρέθηκε το .date-outer διότι συγχωνεύει καταστροφικά τα άρθρα της ίδιας ημέρας
            ARTICLE_CONTAINER: '.post-outer, .post, article, .blog-post, .mobile-post-outer',
            POST_LINK: 'h3 a, .post-title a, .entry-title a, a[href*=".html"]',
            POST_BODY: '.post-body, .entry-content',
            READ_MORE_TRIGGER: '.jump-link, .mobile-index-arrow'
        },
        LABELS: {
            READ_MORE: '<span class="icon">🔍</span> ΔΙΑΒΑΣΤΕ ΠΕΡΙΣΣΟΤΕΡΑ',
            LOADING: '<span class="icon">⏳</span> ΦΟΡΤΩΣΗ...',
            CLOSE: '<span class="icon">✖</span> ΚΛΕΙΣΙΜΟ'
        },
    DEBOUNCE_MS: 250,
        // Αποθηκεύει το πραγματικό αρχικό URL & τίτλο για να τα επαναφέρει σωστά στο κλείσιμο!
      BASE_URL: (window._initDocPath || window.location.pathname) + (window._initDocSearch ?? window.location.search),
        BASE_TITLE: document.title
    });

    const Utils = {
        debounce: (func, wait) => {
            let timeout;
            return function executedFunction(...args) {
                const later = () => { clearTimeout(timeout); func(...args); };
                clearTimeout(timeout);
                timeout = setTimeout(later, wait);
            };
        },
      cleanString: (str) => {
            return str.replace(/["'«»“”‘’]/g, '').replace(/\s+/g, ' ').trim();
        },
      getTopArticles: (roots = null) => {
            if (Array.isArray(roots) && roots.length) {
                const found = [];
                roots.forEach(r => {
                    if (r.matches?.(CONFIG.SELECTORS.ARTICLE_CONTAINER)) found.push(r);
                    else r.querySelectorAll?.(CONFIG.SELECTORS.ARTICLE_CONTAINER).forEach(el => found.push(el));
                });
                return found.filter(el => !el.parentElement?.closest(CONFIG.SELECTORS.ARTICLE_CONTAINER));
            }
            return Array.from(document.querySelectorAll(CONFIG.SELECTORS.ARTICLE_CONTAINER))
                .filter(el => !el.parentElement?.closest(CONFIG.SELECTORS.ARTICLE_CONTAINER));
        },
 getPostPath: (container) => {
            try { 
                // [ΝΕΟ] Αν είναι άρθρο γονέων από τη Firebase, δίνουμε το δικό του ID για τα Emojis!
                if (container.dataset.firebaseId) {
                    return 'parent_post_' + container.dataset.firebaseId;
                }

             // 1. Δοκιμάζουμε ΠΡΩΤΑ να πάρουμε το ID από τον εξωτερικό τίτλο της κάρτας (ποτέ από links μέσα στο .post-body)
                const titleLink = Array.from(container.querySelectorAll('.post-title a[href], .entry-title a[href], .mobile-index-title a[href], h3 a[href]'))
                    .find(a => !a.closest(CONFIG.SELECTORS.POST_BODY));
                if (titleLink && titleLink.href) {
                    const url = new URL(titleLink.href, window.location.origin);
                    if (url.hostname === window.location.hostname || /(?:^|\.)dimperist\.blogspot\./i.test(url.hostname)) {
                        return url.pathname;
                    }
                }

      // Τότε δίνουμε το URL του browser, ΜΟΝΟ εφόσον η σελίδα φορτώθηκε εξαρχής ως μεμονωμένο άρθρο
                const initPath = window._initDocPath || window.location.pathname;
                if (initPath.includes('.html') && !/_archive\.html$/i.test(initPath) && container.querySelector(CONFIG.SELECTORS.POST_BODY)) {
                    return initPath;
                }

                // 3. Fallback ασφαλείας
                const anyLink = container.querySelector(CONFIG.SELECTORS.POST_LINK);
                if (anyLink && anyLink.href && !anyLink.closest(CONFIG.SELECTORS.POST_BODY)) {
                    const url = new URL(anyLink.href);
                    url.hash = '';
                    return url.pathname;
                }

                return null;
            } catch(e) { return null; }
        }
    };

  class LightboxEngine {
        constructor() {
            this.galleryData = [];
            this.currentIndex = 0;
            this.overlay = null;
            this.touchStartX = 0;
            this.loadSeq = 0;
            this.preloadMap = new Map();
            this.activeThumbEl = null;

            this.handleKeydown = this.handleKeydown.bind(this);
            this.close = this.close.bind(this);
            window._onPageExit?.((isFinal) => { if (isFinal) this.clearPreload(); });
        }

        preloadUrl(url) {
            if (!url || url.startsWith('data:') || window._isNavLeaving?.()) return null;
            if (this.preloadMap.has(url)) {
                const hit = this.preloadMap.get(url);
                this.preloadMap.delete(url);
                this.preloadMap.set(url, hit);
                return hit;
            }
            const maxCache = (typeof _isLowMemMedia !== 'undefined' && _isLowMemMedia) ? 2 : 3;
            while (this.preloadMap.size >= maxCache) {
                const oldestKey = this.preloadMap.keys().next().value;
                const oldIm = this.preloadMap.get(oldestKey);
                if (oldIm) { oldIm.onload = oldIm.onerror = null; oldIm.src = ''; }
                this.preloadMap.delete(oldestKey);
            }
            const im = new Image();
            im.decoding = 'async';
            im.src = url;
            this.preloadMap.set(url, im);
            return im;
        }

        clearPreload() {
            this.preloadMap.forEach(im => { im.onload = im.onerror = null; im.src = ''; });
            this.preloadMap.clear();
        }

       static toLbImg(url, isThumb = false, origW = 0, origH = 0) {
            if (!url || url.startsWith('data:')) return url;
            const isMob = window.innerWidth <= 868;
            let lbW = isMob ? (_isLowMemMedia ? 1080 : 1440) : 1600;
            let lbH = isMob ? (_isLowMemMedia ? 1920 : 2560) : 2600;
            if (origW > 0) lbW = Math.min(lbW, origW);
            if (origH > 0) lbH = Math.min(lbH, origH);

            if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
                const tr = isThumb
                    ? '/upload/c_fill,w_150,h_150,f_auto,q_auto/'
                    : `/upload/c_limit,w_${lbW},f_auto,q_auto/`;
                return url.replace(/\/upload\/(?:c_(?:limit|fill),(?:w_\d+,)?(?:h_\d+,)?f_auto,q_auto\/)?/, tr);
            }
            if (/(?:blogger\.googleusercontent\.com|bp\.blogspot\.com)/i.test(url)) {
                const spec = isThumb ? 's150-c-rw' : `w${lbW}-h${lbH}-rw`;
                if (/\/([swh]\d+(?:-[A-Za-z0-9_]+)*)\//.test(url)) {
                    return url.replace(/\/([swh]\d+(?:-[A-Za-z0-9_]+)*)\//, `/${spec}/`);
                }
                if (/=(?:[swh]\d+[^/?#]*|d)$/i.test(url)) {
                    return url.replace(/=(?:[swh]\d+[^/?#]*|d)$/i, `=${spec}`);
                }
                if (/\/img\/a\/[A-Za-z0-9_-]+$/i.test(url)) {
                    return `${url}=${spec}`;
                }
            }
            return url;
        }

    init(mediaNodes) {
            this.galleryData = [];
            mediaNodes.forEach((node) => {
                if (node.closest('.post-footer, .post-icons, .author-profile, [data-no-lightbox]')) return;
                const tag = node.tagName.toLowerCase();
             if (tag === 'img') {
                    const liteBtn = node.closest('.yt-lite-player[data-ytid]');
                    if (liteBtn) {
                        const yid = liteBtn.dataset.ytid;
                        const yex = liteBtn.dataset.ytparams || '';
                        this.galleryData.push({
                            type: 'video',
                            src: `https://www.youtube.com/embed/${yid}?autoplay=1&rel=0${yex}`,
                            thumb: `https://i.ytimg.com/vi/${yid}/hqdefault.jpg`,
                            el: node
                        });
                        return;
                    }
                const liveSrc = node.dataset.drawerSrc || node.dataset.parkedSrc || node.src;
                    const realSrc = node.dataset.origSrc || node.dataset.drawerSrc || node.dataset.parkedSrc || node.getAttribute('data-src') || node.getAttribute('data-original-src') || node.src;
                    if (realSrc.includes('tracker') || realSrc.includes('blank.gif') || realSrc.includes('resources.blogblog.com/img/icon')) return;
                    if (!node.dataset.drawerSrc && !node.dataset.parkedSrc && !node.hasAttribute('data-src') && !node.hasAttribute('data-original-src') && node.naturalWidth > 0 && node.naturalWidth < 40) return;

               let src = realSrc;
                    const pLink = node.closest('a');
                    if (pLink && pLink.href && (pLink.hasAttribute('imageanchor') || pLink.classList.contains('parent-post-img') || /\.(?:jpe?g|png|gif|webp|avif|bmp)(?:[?#]|$)/i.test(pLink.href) || /(?:googleusercontent\.com|bp\.blogspot\.com|cloudinary\.com)/i.test(pLink.href))) src = pLink.href;

                const capWrap = node.closest('.tr-caption-container, figure, .story-polaroid-card');
                    const capNode = capWrap ? capWrap.querySelector('.tr-caption, figcaption, .story-polaroid-cap') : null;
                    const caption = capNode ? capNode.textContent.replace(/\s+/g, ' ').trim() : '';

                   const rawThumb = (liveSrc && !liveSrc.startsWith('data:')) ? liveSrc : realSrc;
                    const oW = parseInt(node.getAttribute('data-original-width') || '0', 10);
                    const oH = parseInt(node.getAttribute('data-original-height') || '0', 10);
                    this.galleryData.push({
                        type: 'image',
                        src: LightboxEngine.toLbImg(src, false, oW, oH),
                        rawSrc: src,
                        thumb: LightboxEngine.toLbImg(rawThumb, true),
                        rawThumb: rawThumb,
                        caption: caption,
                        el: node
                    });
                    
                    // Απενεργοποίηση default link και Event Delegation trigger
                   
                    node.style.cursor = 'zoom-in';
                    node.dataset.lightboxIndex = this.galleryData.length - 1;
                    
        } else if (tag === 'iframe') {
                    let vidSrc = node.src.startsWith('//') ? 'https:' + node.src : node.src;
                    
                    // Αποκλεισμός εκπαιδευτικών εργαλείων (Forms, PDFs, Wordwall). Επιτρέπονται ΑΥΣΤΗΡΑ μόνο βίντεο πλατφόρμες.
                    if (!vidSrc.match(/youtube(?:-nocookie)?\.com|youtu\.be|vimeo\.com|dailymotion\.com/i)) return;
                    
           let thumbSrc = 'https://via.placeholder.com/150x100/333333/FFFFFF?text=VIDEO';
                    // ΔΙΟΡΘΩΣΗ: Προσθήκη υποστήριξης 'shorts' στη Regex και υποχρεωτική μετατροπή σε ασφαλές 'embed' URL
                    const ytMatch = vidSrc.match(/(?:youtube(?:-nocookie)?\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i);
                  if (ytMatch && ytMatch[1]) {
                        thumbSrc = `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`;
                        
                     let extraParams = "?autoplay=1&rel=0"; // Άμεση αναπαραγωγή & μόνο βίντεο του σχολείου
                        const timeMatch = vidSrc.match(/[?&](t|start)=([^&]+)/i);
                        const listMatch = vidSrc.match(/[?&]list=([^&]+)/i);
                        
                        // Μετατροπή μορφής 1m20s σε δευτερόλεπτα
                        if (timeMatch) {
                            let tStr = timeMatch[2], seconds = 0;
                            if (tStr.includes('m')) {
                                let parts = tStr.split('m');
                                seconds = parseInt(parts[0]) * 60 + parseInt(parts[1] || 0);
                            } else {
                                seconds = parseInt(tStr) || 0;
                            }
                            if (seconds > 0) extraParams += `&start=${seconds}`;
                        }
                        if (listMatch) extraParams += `&list=${listMatch[1]}`;
                        
                        vidSrc = `https://www.youtube.com/embed/${ytMatch[1]}${extraParams}`;
                    }
                    
                    this.galleryData.push({ type: 'video', src: vidSrc, thumb: thumbSrc, el: node });
                }
            });
        }

   // Η ΝΕΑ δυναμική μέθοδος open (The Patch)
        open(clickedElement) {
            // ΔΙΟΡΘΩΣΗ: Αποτροπή διπλού tap (το οποίο προκαλεί διπλό pushState και μολύνει / "σπάει" το ιστορικό)
            if (document.body.classList.contains('lb-active')) return;
            
            // 1. Βρίσκουμε ΟΛΟΚΛΗΡΟ το άρθρο (περίληψη + fetch) για να συλλέξουμε ΟΛΕΣ τις εικόνες
            const wrapper = clickedElement.closest(CONFIG.SELECTORS.ARTICLE_CONTAINER);
if (!wrapper) return;
// Στοχεύουμε ΜΟΝΟ το κυρίως κείμενο για να μην ρουφάει εικονίδια Share, Avatars ή Σχετικά Άρθρα
// Στοχεύουμε δυναμικά το κυρίως κείμενο χρησιμοποιώντας τον επιλογέα από το CONFIG
const bodySelectors = CONFIG.SELECTORS.POST_BODY.split(',').map(s => `${s.trim()} img, ${s.trim()} iframe`).join(', ');
const mediaNodes = Array.from(wrapper.querySelectorAll(`${bodySelectors}, .scrollable-article-area img, .scrollable-article-area iframe`));
            this.init(mediaNodes);

            if (this.galleryData.length === 0) return;

        // 3. Βρίσκουμε ποια ακριβώς εικόνα πατήθηκε για να ξεκινήσουμε από αυτή
            this.currentIndex = this.galleryData.findIndex(item => item.el === clickedElement);
            if (this.currentIndex === -1) return; // Ακύρωση ανοίγματος αν η εικόνα απορρίφθηκε από το φίλτρο

            document.querySelectorAll('.yt-lite-box.is-playing iframe, #yt-player, #yt-player-mobile, .post-body iframe[src*="youtube"], .scrollable-article-area iframe[src*="youtube"]').forEach(el => {
                if (el.tagName === 'IFRAME') pauseYtIframe(el);
            });

            // 4. Εμφάνιση
            this.buildDOM();
            this.bindEvents();
            this.updateMedia(true);
            
            window._modalBackGuard?.open('art-lb', () => this.close(true), this.overlay);
        }

        static buildDownloadUrls(rawSrc) {
            let cleanUrl = rawSrc || '';
            let serverDlUrl = cleanUrl;
            if (cleanUrl.includes('res.cloudinary.com') && cleanUrl.includes('/upload/')) {
                cleanUrl = cleanUrl.replace(/\/f_auto\b/g, '/f_jpg').replace(/\bf_auto,/g, 'f_jpg,');
                serverDlUrl = cleanUrl.replace('/upload/', '/upload/fl_attachment/');
            } else if (/(?:blogger\.googleusercontent\.com|bp\.blogspot\.com)/i.test(cleanUrl)) {
                cleanUrl = cleanUrl
                    .replace(/\/([swh]\d+(?:-[A-Za-z0-9_]+)*)-rw\//i, '/$1/')
                    .replace(/=([swh]\d+[^/?#]*?)-rw(?=$|[?#])/i, '=$1');
                serverDlUrl = cleanUrl
                    .replace(/\/([swh]\d+(?:-[A-Za-z0-9_]+)*)\//i, '/$1-d/')
                    .replace(/=([swh]\d+[^/?#]*?)(?=$|[?#])/i, '=$1-d');
            }
            return { cleanUrl, serverDlUrl };
        }

        buildDOM() {
            const existingOverlay = document.querySelector('.my-custom-lightbox');
            if (existingOverlay) existingOverlay.remove();

            this.overlay = document.createElement('div');
            this.overlay.className = 'my-custom-lightbox';
            const isMulti = this.galleryData.length > 1;

            let html = `<div class="my-lb-topbar">` +
                `<a href="#" class="my-custom-lightbox-download" title="Λήψη εικόνας" aria-label="Λήψη εικόνας">📥</a>` +
                (isMulti ? `<div class="my-custom-lightbox-counter"><span id="lb-current-idx">${this.currentIndex + 1}</span> / ${this.galleryData.length}</div>` : '') +
                `</div>` +
                `<div class="my-custom-lightbox-close">&times;</div>`;

            if (isMulti) {
                html += `<div class="my-custom-lightbox-prev">&#10094;</div><div class="my-custom-lightbox-next">&#10095;</div>`;
            }
            html += `<div class="my-custom-lightbox-img-container">` +
                `<img class="my-lb-media" alt="Εικόνα άρθρου" draggable="false" decoding="async">` +
                `<div class="my-custom-lightbox-caption" hidden></div>` +
                `</div>`;

            if (isMulti) {
                html += `<div class="my-custom-lightbox-thumbnails">`;
                this.galleryData.forEach((gItem, tIndex) => {
                    const videoClass = gItem.type === 'video' ? 'is-video-thumb' : '';
                    const safeFb = (gItem.rawThumb || '').replace(/"/g, '&quot;');
                    html += `<div class="thumb-wrapper ${videoClass}" data-index="${tIndex}"><img src="${gItem.thumb}" data-fb="${safeFb}" loading="lazy" decoding="async" class="my-lb-thumb" onerror="this.onerror=null;if(this.dataset.fb&&this.src!==this.dataset.fb)this.src=this.dataset.fb;"></div>`;
                });
                html += `</div>`;
            }

            this.overlay.innerHTML = html;
            this.containerDiv = this.overlay.querySelector('.my-custom-lightbox-img-container');
            this.imgEl = this.containerDiv.querySelector('img.my-lb-media');
            this.capEl = this.containerDiv.querySelector('.my-custom-lightbox-caption');
            this.vidEl = null;
            this.dlBtn = this.overlay.querySelector('.my-custom-lightbox-download');
            this.counterSpan = this.overlay.querySelector('#lb-current-idx');
            this.thumbEls = isMulti ? Array.from(this.overlay.querySelectorAll('.thumb-wrapper')) : [];
            this.activeThumbEl = null;

            this.imgEl.onerror = () => {
                const fb = this.imgEl.dataset.fb;
                if (fb && this.imgEl.src !== fb) {
                    this.imgEl.src = fb;
                    this.imgEl.style.opacity = '1';
                }
            };

            if (this.dlBtn) {
                this.dlBtn.addEventListener('click', async (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    if (this.dlBtn.dataset.busy === '1') return;
                    const item = this.galleryData[this.currentIndex];
                    if (!item || item.type !== 'image') return;
                    if (navigator.vibrate) navigator.vibrate(12);

                    const { cleanUrl, serverDlUrl } = LightboxEngine.buildDownloadUrls(item.src);
                    const fileIdx = this.currentIndex + 1;
                    const fallbackDl = () => {
                        const a = document.createElement('a');
                        a.href = serverDlUrl;
                        a.download = `dim-peristasis-${fileIdx}.jpg`;
                        a.rel = 'noopener';
                        if (serverDlUrl === cleanUrl) a.target = '_blank';
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                    };

                    if (/FBAN|FBAV|Instagram|Viber/i.test(navigator.userAgent)) {
                        fallbackDl();
                        return;
                    }

                    this.dlBtn.dataset.busy = '1';
                    this.dlBtn.textContent = '⏳';
                    try {
                        const res = await window._bgFetch(cleanUrl, { mode: 'cors', credentials: 'omit' }, 8000);
                        if (!res.ok) throw new Error('HTTP');
                        const blob = await res.blob();
                        const mime = (blob.type || '').toLowerCase();
                        const ext = mime.includes('png') ? 'png' : (mime.includes('gif') ? 'gif' : (mime.includes('webp') ? 'webp' : 'jpg'));
                        const bUrl = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = bUrl;
                        a.download = `dim-peristasis-${fileIdx}.${ext}`;
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                        setTimeout(() => URL.revokeObjectURL(bUrl), 12000);
                        this.dlBtn.textContent = '✅';
                    } catch (err) {
                        fallbackDl();
                        this.dlBtn.textContent = '📥';
                    } finally {
                        delete this.dlBtn.dataset.busy;
                        setTimeout(() => {
                            if (this.dlBtn && !this.dlBtn.dataset.busy) this.dlBtn.textContent = '📥';
                        }, 1300);
                    }
                });
            }

          document.body.classList.add("lb-active");
            document.body.appendChild(this.overlay);
            window._attachLbZoom?.(this.overlay, () => (this.imgEl && this.imgEl.style.display !== 'none' ? this.imgEl : null));
            requestAnimationFrame(() => this.overlay?.classList.add('show'));
        }

        updateMedia(isInitial = false) {
            if (!this.overlay || !this.containerDiv) return;
            window._resetLbZoom?.(this.imgEl);
            if (this.mediaTimeout) { clearTimeout(this.mediaTimeout); this.mediaTimeout = null; }
            const seq = ++this.loadSeq;
            const currentMedia = this.galleryData[this.currentIndex];
            if (!currentMedia) return;

            if (this.counterSpan) this.counterSpan.textContent = String(this.currentIndex + 1);
            if (this.thumbEls.length) {
                if (this.activeThumbEl) this.activeThumbEl.classList.remove('active');
                const nextThumb = this.thumbEls[this.currentIndex];
                if (nextThumb) {
                    nextThumb.classList.add('active');
                    this.activeThumbEl = nextThumb;
                    nextThumb.scrollIntoView({ behavior: isInitial ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
                }
            }

            const applyCaption = () => {
                if (!this.capEl) return;
                const cap = currentMedia.caption || '';
                this.capEl.textContent = cap;
                this.capEl.hidden = !cap;
            };

        if (currentMedia.type === 'video') {
                window._stopSchoolTts?.();
                const juke = document.getElementById('main-juke-player');
                if (juke && !juke.paused) { try { juke.pause(); } catch (e) {} }
                if (this.dlBtn) this.dlBtn.hidden = true;
                if (this.imgEl) { this.imgEl.style.display = 'none'; this.imgEl.removeAttribute('src'); }
                if (this.capEl) this.capEl.hidden = true;
                if (!this.vidEl) {
                    this.vidEl = document.createElement('iframe');
                    this.vidEl.className = 'my-lb-media';
                    this.vidEl.setAttribute('frameborder', '0');
                    this.vidEl.setAttribute('allow', 'autoplay; encrypted-media');
                    this.vidEl.setAttribute('allowfullscreen', '');
                    this.containerDiv.appendChild(this.vidEl);
                }
                this.vidEl.style.display = 'block';
                this.vidEl.src = currentMedia.src;
                this.containerDiv.style.opacity = '1';
                return;
            }

            if (this.vidEl) {
                this.vidEl.style.display = 'none';
                this.vidEl.removeAttribute('src');
            }
            this.imgEl.style.display = 'block';
            this.imgEl.dataset.fb = currentMedia.rawSrc || '';

            if (this.dlBtn) {
                this.dlBtn.hidden = false;
                if (!this.dlBtn.dataset.busy) this.dlBtn.textContent = '📥';
                this.dlBtn.href = LightboxEngine.buildDownloadUrls(currentMedia.src).serverDlUrl;
            }

            const cached = this.preloadUrl(currentMedia.src);
            const isReady = Boolean(cached && cached.complete && cached.naturalWidth > 0);

            const commitHighRes = () => {
                if (this.loadSeq !== seq || !this.overlay) return;
                if (this.imgEl.getAttribute('src') !== currentMedia.src) {
                    this.imgEl.src = currentMedia.src;
                }
                applyCaption();
                this.imgEl.style.opacity = '1';
                this.containerDiv.style.opacity = '1';
            };

            if (isReady) {
                if (isInitial) {
                    commitHighRes();
                } else {
                    this.imgEl.style.opacity = '0.18';
                    this.mediaTimeout = setTimeout(commitHighRes, 65);
                }
            } else {
                const quickPreview = currentMedia.rawThumb || '';
                if (quickPreview && this.imgEl.getAttribute('src') !== currentMedia.src) {
                    this.imgEl.src = quickPreview;
                    applyCaption();
                    this.imgEl.style.opacity = isInitial ? '0.88' : '0.68';
                } else if (!isInitial) {
                    this.imgEl.style.opacity = '0.42';
                }
                this.containerDiv.style.opacity = '1';

                if (cached) {
                    cached.addEventListener('load', commitHighRes, { once: true });
                    cached.addEventListener('error', () => {
                        if (this.loadSeq !== seq || !this.overlay) return;
                        this.imgEl.src = currentMedia.rawSrc || quickPreview || currentMedia.src;
                        applyCaption();
                        this.imgEl.style.opacity = '1';
                    }, { once: true });
                } else {
                    commitHighRes();
                }
            }

            const len = this.galleryData.length;
            if (len > 1 && !navigator.connection?.saveData) {
                const nextItem = this.galleryData[(this.currentIndex + 1) % len];
                if (nextItem?.type === 'image') this.preloadUrl(nextItem.src);
                if (!(typeof _isLowMemMedia !== 'undefined' && _isLowMemMedia) && len > 2) {
                    const prevItem = this.galleryData[(this.currentIndex - 1 + len) % len];
                    if (prevItem?.type === 'image') this.preloadUrl(prevItem.src);
                }
            }
        }

     bindEvents() {
            document.addEventListener('keydown', this.handleKeydown);

            this.overlay.addEventListener('touchstart', e => {
                if (
                    (e.touches && e.touches.length > 1) ||
                    window._isLbZoomed?.() ||
                    (window.visualViewport && window.visualViewport.scale > 1.01) ||
                    e.target.closest('.my-custom-lightbox-thumbnails, .my-custom-lightbox-caption')
                ) {
                    this.touchStartX = null;
                    return;
                }
                const cx = e.changedTouches[0].clientX;
                if (cx < 28 || cx > window.innerWidth - 28) {
                    this.touchStartX = null;
                    return;
                }
                this.touchStartX = cx;
                this.touchStartY = e.changedTouches[0].clientY;
            }, { passive: true });

            this.overlay.addEventListener('touchmove', e => {
                if ((e.touches && e.touches.length > 1) || window._isLbZoomed?.() || (window.visualViewport && window.visualViewport.scale > 1.01)) {
                    this.touchStartX = null;
                }
            }, { passive: true });

            this.overlay.addEventListener('touchend', e => {
                if (e.touches && e.touches.length > 0) return;
                if (this.touchStartX === null || (window.visualViewport && window.visualViewport.scale > 1.01)) {
                    this.touchStartX = null;
                    return;
                }
                if (e.changedTouches && e.changedTouches.length > 1) return;
                this.handleSwipe(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
            }, { passive: true });
        }
     handleKeydown(e) {
            // ΔΙΟΡΘΩΣΗ: Προσθήκη preventDefault() για να αποτραπεί η ακούσια οριζόντια κύλιση 
            // του βασικού άρθρου στο παρασκήνιο, όταν ο χρήστης αλλάζει φωτογραφίες.
            if (e.key === 'ArrowRight') { e.preventDefault(); this.navigate(1); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); this.navigate(-1); }
            if (e.key === 'Escape') { e.preventDefault(); this.close(); }
        }

     handleSwipe(touchEndX, touchEndY) {
            const swipeThreshold = 50;
            const diffX = touchEndX - this.touchStartX;
            const diffY = touchEndY - this.touchStartY;
            
            if (window.visualViewport && window.visualViewport.scale > 1.01) return;

            if (Math.abs(diffY) > Math.abs(diffX) * 1.5) {
                // Κλείσιμο του Lightbox αν ο χρήστης σύρει το δάχτυλο έντονα κάθετα (Standard Mobile UX)
                if (Math.abs(diffY) > swipeThreshold) this.close();
                return;
            }

            if (diffX < -swipeThreshold) this.navigate(1);
            if (diffX > swipeThreshold) this.navigate(-1);
        }

      navigate(direction) {
            if (this.galleryData.length <= 1) return;
            this.currentIndex += direction;
            if (this.currentIndex < 0) this.currentIndex = this.galleryData.length - 1;
            if (this.currentIndex >= this.galleryData.length) this.currentIndex = 0;
            this.updateMedia();
        }

close(isPopState = false) {
            if (!this.overlay) return;
            window._resetLbZoom?.(this.imgEl);
            if (isPopState !== true) window._modalBackGuard?.close('art-lb');
            this.loadSeq++;
            if (this.mediaTimeout) {
                clearTimeout(this.mediaTimeout);
                this.mediaTimeout = null;
            }
            const overlayToRemove = this.overlay;
            this.overlay = null;
            this.containerDiv = null;
            this.imgEl = null;
            this.capEl = null;
            this.vidEl = null;
            this.dlBtn = null;
            this.counterSpan = null;
            this.thumbEls = [];
            this.activeThumbEl = null;
            this.galleryData = [];

            overlayToRemove.classList.remove('show');
            document.body.classList.remove("lb-active");
            document.removeEventListener('keydown', this.handleKeydown);
            
            setTimeout(() => {
                overlayToRemove.querySelectorAll('img, iframe').forEach(m => m.removeAttribute('src'));
                if (overlayToRemove.parentNode) overlayToRemove.remove();
                this.clearPreload();
            }, 300);
        }
    }

 // Instantiation του κεντρικού Lightbox
    const AppLightbox = new LightboxEngine();
    window._seedShortMobMeta = (k, v) => ArticleEngine._saveShortMetaCache(k, v);
    window._buildShortMobMeta = (k, rawHtml, hasThumb, snipTxt) => {
        const meta = ArticleEngine.computeShortMobMeta(rawHtml, hasThumb, snipTxt);
        if (k) ArticleEngine._saveShortMetaCache(k, meta);
        return meta;
    };

    const DRAWER_PARK_GIF = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

const setPostExpanded = (node, expanded) => {
        if (!node) return;
        if (!expanded && node.classList.contains('is-expanded') && (!window._isCardTtsSpeaking || window._isCardTtsSpeaking(node))) {
            window._stopSchoolTts?.();
        }
        node.classList.toggle('is-expanded', expanded);
        const outer = node.closest('.post-outer');
        if (outer && outer !== node) outer.classList.toggle('is-expanded', expanded);
        if (node.classList.contains('post-outer')) {
            node.querySelector('.post')?.classList.toggle('is-expanded', expanded);
        }
    };

    const restoreDrawerImages = (wrapper) => {
        if (!wrapper) return;
        if (wrapper._ramTimer) {
            clearTimeout(wrapper._ramTimer);
            wrapper._ramTimer = null;
        }
        wrapper.querySelectorAll('img[data-drawer-src]').forEach(img => {
            img.decoding = 'async';
            img.src = img.dataset.drawerSrc;
            delete img.dataset.drawerSrc;
        });
    };

    const parkDrawerImages = (wrapper, immediate = false) => {
        if (!wrapper) return;
        if (wrapper._ramTimer) {
            clearTimeout(wrapper._ramTimer);
            wrapper._ramTimer = null;
        }
        const run = () => {
            wrapper._ramTimer = null;
            if (!wrapper.isConnected || wrapper.classList.contains('is-open')) return;
            if (document.body.classList.contains('lb-active')) {
                wrapper._ramTimer = setTimeout(run, 400);
                return;
            }
            wrapper.querySelectorAll('img').forEach(img => {
                if (img.dataset.drawerSrc || img.closest('.yt-lite-player')) return;
                const curSrc = img.getAttribute('src') || '';
                if (!curSrc || curSrc.startsWith('data:')) return;
                img.dataset.drawerSrc = curSrc;
                img.removeAttribute('srcset');
                img.src = DRAWER_PARK_GIF;
            });
        };
        if (immediate) run();
        else wrapper._ramTimer = setTimeout(run, 520);
    };

class ArticleEngine {
     static scan(roots = null) {
            const isIncremental = Boolean(Array.isArray(roots) && roots.length);
            const isHome = Boolean(window._isHomeFeedDoc);
            const blogNearTop = !isHome || document.body.classList.contains('mob-gadgets-hidden');
            const blogRoot = !isIncremental ? document.getElementById('Blog1') : null;
            const thumbsPreScanned = blogRoot?.dataset.thumbsScanned === '1';
            const inlinePreScanned = blogRoot?.dataset.inlineScanned === '1';

            Utils.getTopArticles(roots).forEach((post, postIdx) => {
                const inBlogRoot = Boolean(blogRoot && blogRoot.contains(post));
                const isMobCard = post.classList.contains('mobile-post-outer');

                if (!(inBlogRoot && thumbsPreScanned)) {
                    const mobThumb = post.querySelector('.mobile-index-thumbnail img');
                    const ds = mobThumb ? mobThumb.getAttribute('data-src') : null;
                    const thumbInFlight = !isIncremental && blogNearTop && postIdx < 2 && !ds;
                    if (mobThumb && !thumbInFlight) {
                        if (!mobThumb.hasAttribute('decoding')) mobThumb.setAttribute('decoding', 'async');
                        const s = ds || mobThumb.getAttribute('src') || '';
                        if (ds) mobThumb.removeAttribute('data-src');
                        if (ds || !mobThumb.complete || /\/s72(?:-c)?\//i.test(s) || /=s72(?:-c)?$/i.test(s) || /\/default\.jpg$/i.test(s)) {
                            const next = s
                                .replace(/\/(w\d+-h\d+|s\d+)[^\/]*\//, '/s240-c-rw/')
                                .replace(/=(?:[swh]\d+[^/?#]*|d)$/i, '=s240-c-rw')
                                .replace(/(ytimg\.com|youtube\.com)(\/vi\/[^\/]+)\/default\.jpg/i, '$1$2/hqdefault.jpg');
                            if (next && (ds || next !== s)) {
                                if (!mobThumb.dataset.fb) mobThumb.dataset.fb = s;
                                if (!mobThumb.dataset.fbBound) {
                                    mobThumb.dataset.fbBound = '1';
                                    mobThumb.addEventListener('error', function onThumbErr() {
                                        mobThumb.removeEventListener('error', onThumbErr);
                                        if (mobThumb.dataset.fb && mobThumb.src !== mobThumb.dataset.fb) mobThumb.src = mobThumb.dataset.fb;
                                    });
                                }
                                mobThumb.src = next;
                            }
                        }
                    }
                }

                if (!isMobCard) {
                    if (inBlogRoot && inlinePreScanned) {
                        wrapPostTables(post);
                    } else {
                        post.querySelectorAll('.post-body img, .entry-content img').forEach((img, imgIdx) => {
                            if (!img.hasAttribute('decoding')) img.setAttribute('decoding', 'async');
                            const isLazyTarget = isIncremental || !blogNearTop || postIdx > 0 || imgIdx > 0;
                            if (isLazyTarget && !img.hasAttribute('loading')) {
                                img.setAttribute('loading', 'lazy');
                            }
                            if (!img.complete) {
                                optimizePostImg(img);
                            }
                        });
                        upgradeYoutubeIframes(post);
                        tagEmojiListItems(post);
                        post.querySelectorAll('.post-body iframe, .entry-content iframe').forEach(ifr => {
                            const s = ifr.getAttribute('src') || '';
                            if (s && /^https?:\/\//i.test(s) && !ifr.hasAttribute('loading')) {
                                ifr.setAttribute('loading', 'lazy');
                            }
                        });
                    }
                }
                // GUARD: Αν έχει ήδη κλάση 'processed' ή βρει ήδη το κουμπί, σταμάτα!
                if (post.classList.contains('article-processed') || post.querySelector('.custom-read-more')) return;
                
             const linkElem = post.querySelector(CONFIG.SELECTORS.POST_LINK);
                const postBody = post.querySelector(CONFIG.SELECTORS.POST_BODY); // Χρήση του δυναμικού επιλογέα!
                if (!linkElem || !postBody) return;

            const moreTriggers = post.querySelectorAll(CONFIG.SELECTORS.READ_MORE_TRIGGER);
                
              // Αν ΔΕΝ υπάρχει κόψιμο στο άρθρο, το μαρκάρουμε ως ολοκληρωμένο και φεύγουμε.
                if (moreTriggers.length === 0) {
                    post.classList.add('article-processed');
                    return;
                }
                
            // Απόκρυψη ΟΛΩΝ των αυθεντικών κουμπιών για να μην υπάρχουν διπλότυπα
              // Απόκρυψη ΟΛΩΝ των αυθεντικών κουμπιών για να μην υπάρχουν διπλότυπα
                moreTriggers.forEach(trigger => trigger.style.display = 'none');

             // Κατάργηση της βίαιης μετακίνησης κόμβων γιατί εξαφανίζει τις διαφημίσεις! Μαρκάρουμε απευθείας το postBody.
                if (!postBody.classList.contains('summary-wrapper')) {
                    postBody.classList.add('summary-wrapper');
                }

                if (post.classList.contains('mobile-post-outer')) {
                    let snipBox = postBody.querySelector('.mobile-snippet-text');
                    if (!snipBox) {
                        snipBox = document.createElement('div');
                        snipBox.className = 'mobile-snippet-text';
                        const toWrap = Array.from(postBody.childNodes).filter(n => !(n.nodeType === 1 && n.matches?.('.smart-feedback-container, .custom-read-more, .fetched-content-wrapper')));
                        toWrap.forEach(n => snipBox.appendChild(n));
                        postBody.insertBefore(snipBox, postBody.firstChild);
                    }
                  const snipTxt = (snipBox.textContent || '').replace(/\s+/g, ' ').trim();
                    const hasThumb = Boolean(post.querySelector('.mobile-index-thumbnail img'));
                    let postPath = '';
                    try { postPath = new URL(linkElem.href, window.location.origin).pathname; } catch (e) {}
                    const cachedMeta = postPath ? ArticleEngine._readShortMetaCache()[postPath] : null;
                    const isTruncated = cachedMeta
                        ? false
                        : (snipTxt.length > 160 || (snipTxt.length >= 85 && /(?:…|\.{3})\s*$/.test(snipTxt)));

                    if (!isTruncated) {
                        const shouldShowBtnNow = cachedMeta ? Boolean(cachedMeta.b) : (hasThumb || snipTxt.length === 0);
                        if (shouldShowBtnNow) {
                            const btn = document.createElement('div');
                            btn.className = 'custom-read-more';
                            btn.dataset.url = linkElem.href;
                            btn.innerHTML = CONFIG.LABELS.READ_MORE;
                            postBody.appendChild(btn);
                        }
                        post.classList.add('article-processed');
                        ArticleEngine.hydrateShortMobileCard(post, postBody, snipBox, linkElem.href, hasThumb, snipTxt);
                        return;
                    }
                }

            // Δημιουργία Κουμπιού
                const btn = document.createElement('div');
                btn.className = 'custom-read-more';
                btn.dataset.url = linkElem.href;
                btn.innerHTML = CONFIG.LABELS.READ_MORE;
                postBody.appendChild(btn);
                
                // Σημειώνουμε το post ότι επεξεργάστηκε
                post.classList.add('article-processed');
            });
        }

   static _shortMetaMem = null;
        static _readShortMetaCache() {
            if (this._shortMetaMem) return this._shortMetaMem;
            this._shortMetaMem = {};
            try {
                const raw = sessionStorage.getItem('dimper_mob_snip_v1');
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && (Date.now() - parsed.ts < 600000) && parsed.map) this._shortMetaMem = parsed.map;
                }
            } catch (e) {}
            return this._shortMetaMem;
        }
      static _saveShortMetaCache(key, val) {
            const map = this._readShortMetaCache();
            const keys = Object.keys(map);
            if (keys.length >= 60) delete map[keys[0]];
            map[key] = val;
            try { sessionStorage.setItem('dimper_mob_snip_v1', JSON.stringify({ ts: Date.now(), map })); } catch (e) {}
        }
    static computeShortMobMeta(rawHtml, hasThumb, snipTxt) {
            const doc = new DOMParser().parseFromString(rawHtml || '', 'text/html');
            const hasCustomCode = Boolean(doc.querySelector('script, style, link[rel="stylesheet"]'));
            doc.querySelectorAll('script, style, noscript, a[name="more"], [id^="more-"], .jump-link').forEach(n => n.remove());

            const hasRichMedia = hasCustomCode || Boolean(doc.querySelector('img, iframe, video, audio, table, embed, object, svg, canvas, form, button, details, input, select, textarea, .smart-widget'));
            const previewClone = doc.body.cloneNode(true);
            previewClone.querySelectorAll('img, iframe, video, audio, table, embed, object, svg, canvas, form, button, details, input, select, textarea, .tr-caption, figcaption, .smart-widget').forEach(n => n.remove());
            previewClone.querySelectorAll('a').forEach(a => {
                if (a.hasAttribute('imageanchor') || !a.textContent.trim()) a.remove();
            });
            previewClone.querySelectorAll('div, p, span, b, strong, em, i, u, font').forEach(el => {
                if (!el.textContent.trim()) el.remove();
            });
            while (previewClone.firstChild && (previewClone.firstChild.nodeName === 'BR' || (previewClone.firstChild.nodeType === 3 && !previewClone.firstChild.nodeValue.trim()))) {
                previewClone.firstChild.remove();
            }
            while (previewClone.lastChild && (previewClone.lastChild.nodeName === 'BR' || (previewClone.lastChild.nodeType === 3 && !previewClone.lastChild.nodeValue.trim()))) {
                previewClone.lastChild.remove();
            }

         const ps = previewClone.querySelectorAll('p');
            ps.forEach((p, idx) => { p.style.margin = idx === ps.length - 1 ? '0' : '0 0 4px'; });

            const hasRichInline = Boolean(previewClone.querySelector('a[href], ul, ol, blockquote, strong, b'));
            const fullClean = Utils.cleanString(previewClone.textContent || '');
            const snipClean = Utils.cleanString((snipTxt || '').replace(/(?:…|\.{3})\s*$/, ''));
            const hasMoreText = fullClean.length > snipClean.length + 8;
            const richHtml = (!hasMoreText && hasRichInline && fullClean.length <= 220) ? previewClone.innerHTML.trim() : '';

            return {
                b: Boolean(hasThumb || hasRichMedia || hasMoreText || (hasRichInline && !richHtml)),
                h: richHtml
            };
        }

        static async hydrateShortMobileCard(post, postBody, snipBox, rawUrl, hasThumb, snipTxt) {
            let postPath = '';
            try { postPath = new URL(rawUrl, window.location.origin).pathname; } catch (e) { return; }
            if (!postPath) return;

            const applyMeta = (meta) => {
                if (!meta || !post.isConnected) return;
                if (snipBox && !post.classList.contains('is-expanded')) {
                    if (!meta.b) {
                        snipBox.style.cssText = 'display:block !important;-webkit-line-clamp:unset !important;max-height:none !important;overflow:visible !important;';
                    } else if (snipBox.style.length) {
                        snipBox.removeAttribute('style');
                    }
                    if (meta.h && snipBox.innerHTML !== meta.h) {
                        snipBox.innerHTML = meta.h;
                        if (typeof tagEmojiListItems === 'function') tagEmojiListItems(snipBox);
                    }
                }
             const existingBtn = postBody.querySelector('.custom-read-more');
                if (meta.b && !existingBtn) {
                    const btn = document.createElement('div');
                    btn.className = 'custom-read-more';
                    btn.dataset.url = rawUrl;
                    btn.innerHTML = CONFIG.LABELS.READ_MORE;
                    postBody.appendChild(btn);
                } else if (!meta.b && !post.classList.contains('is-expanded')) {
                    if (existingBtn) existingBtn.remove();
                    window._StoryFrame?.mountUnclampedMobReadBar?.(post);
                }
            };

            const cached = this._readShortMetaCache()[postPath];
            if (cached) { applyMeta(cached); return; }

            try {
                let rawHtml = window._dimperFastBodyMap?.[postPath]?.html || '';
                if (!rawHtml) {
                    let entry = null;
                    if (window._dimperFastFeedPromise) {
                        const fastJson = await window._dimperFastFeedPromise.catch(() => null);
                        entry = fastJson?.feed?.entry?.find(en => {
                            const h = en.link?.find(l => l.rel === 'alternate')?.href;
                            try { return h && new URL(h, window.location.origin).pathname === postPath; } catch (e) { return false; }
                        }) || null;
                    }
                    if (!entry) {
                        let decPath = postPath;
                        try { decPath = decodeURIComponent(postPath); } catch (e) {}
                        const r = await window._bgFetch(`/feeds/posts/default?alt=json&path=${encodeURIComponent(decPath)}`, {}, 4500);
                        if (r.ok) {
                            const d = await r.json();
                            const cand = d?.feed?.entry?.[0];
                            const candHref = cand?.link?.find(l => l.rel === 'alternate')?.href;
                            if (candHref && new URL(candHref, window.location.origin).pathname === postPath) entry = cand;
                        }
                    }
                    if (!entry) return;
                    rawHtml = entry.content?.$t || entry.summary?.$t || '';
                }

                const meta = ArticleEngine.computeShortMobMeta(rawHtml, hasThumb, snipTxt);
                this._saveShortMetaCache(postPath, meta);
                applyMeta(meta);
            } catch (e) {}
        }

        static async handleInteraction(btn) {
            // GUARD: Αν ο χρήστης πατήσει γρήγορα πολλές φορές, σταματάμε τα διπλά κλικ!
            if (btn.classList.contains('is-loading')) return;

            const post = btn.closest(CONFIG.SELECTORS.ARTICLE_CONTAINER);
            const wrapper = post.querySelector('.fetched-content-wrapper');
            const url = btn.dataset.url;

            // TOGGLE: Αν είναι ήδη ανοιχτό, κλείστο
          // TOGGLE: Αν είναι ήδη ανοιχτό, κλείστο
            if (btn.dataset.loaded === "true" && wrapper) {
                if (wrapper.classList.contains('is-open')) {
                    ArticleEngine.close(post, btn);
                } else {
                    ArticleEngine.armDrawerHistory(url);
                    ArticleEngine.open(post, btn, wrapper, url);
                }
                return;
            }

            ArticleEngine.armDrawerHistory(url);

            // FETCH: Αν δεν έχει φορτωθεί, φέρτο
            btn.classList.add('is-loading');
            btn.innerHTML = CONFIG.LABELS.LOADING;

       try {
              let fetchedBody = null;
                let doc = null;
                let fetchedTitle = '';
                let fetchedLabels = [];
                let postPath = '';
                try { postPath = new URL(url, window.location.origin).pathname; } catch (e) {}

                if (postPath && !postPath.startsWith('/p/')) {
                    let rawEntryHtml = '';
                    const memHit = window._dimperFastBodyMap?.[postPath];
                    if (memHit?.html) {
                        rawEntryHtml = memHit.html;
                        fetchedTitle = memHit.title || '';
                        if (Array.isArray(memHit.labels)) fetchedLabels = memHit.labels;
                    } else {
                        try {
                            if (window._dimperFastFeedPromise) {
                                const fastJson = await window._dimperFastFeedPromise.catch(() => null);
                                const hit = fastJson?.feed?.entry?.find(en => {
                                    const h = en.link?.find(l => l.rel === 'alternate')?.href;
                                    try { return h && new URL(h, window.location.origin).pathname === postPath; } catch (e) { return false; }
                                });
                                if (hit?.content?.$t) {
                                    rawEntryHtml = hit.content.$t;
                                    fetchedTitle = hit.title?.$t || '';
                                    if (Array.isArray(hit.category)) fetchedLabels = hit.category.map(c => c?.term).filter(Boolean);
                                }
                            }
                            if (!rawEntryHtml) {
                                let decPath = postPath;
                                try { decPath = decodeURIComponent(postPath); } catch (e) {}
                                const base = window.location.hostname.includes('blogspot.') ? '' : 'https://dimperist.blogspot.com';
                                const jRes = await window._bgFetch(`${base}/feeds/posts/default?alt=json&path=${encodeURIComponent(decPath)}`, {}, 5500);
                                if (jRes.ok) {
                                    const jData = await jRes.json();
                                    const cand = jData?.feed?.entry?.[0];
                                    const candHref = cand?.link?.find(l => l.rel === 'alternate')?.href;
                                    if (cand?.content?.$t && candHref && new URL(candHref, window.location.origin).pathname === postPath) {
                                        rawEntryHtml = cand.content.$t;
                                        fetchedTitle = cand.title?.$t || '';
                                        if (Array.isArray(cand.category)) fetchedLabels = cand.category.map(c => c?.term).filter(Boolean);
                                    }
                                }
                            }
                        } catch (e) {}
                    }
                    if (rawEntryHtml) {
                        const jDoc = new DOMParser().parseFromString(`<div class="post-body entry-content">${rawEntryHtml}</div>`, 'text/html');
                        fetchedBody = jDoc.body.firstElementChild;
                    }
                }

                if (!fetchedBody) {
                    const resp = await fetch(url);
                    if (!resp.ok) throw new Error("HTTP Status: " + resp.status);
                    const html = await resp.text();
                    doc = new DOMParser().parseFromString(html, 'text/html');
                    fetchedBody = doc.querySelector(CONFIG.SELECTORS.POST_BODY);
                }

                if (!fetchedBody) throw new Error("Δεν εντοπίστηκε περιεχόμενο.");

                if (post.classList.contains('mobile-post-outer')) {
                    fetchedBody.querySelectorAll('a[name="more"], [id^="more-"], .jump-link').forEach(n => n.remove());
                    upgradeYoutubeIframes(fetchedBody);
                    if (typeof tagEmojiListItems === 'function') tagEmojiListItems(fetchedBody);
                    const hasMedia = Boolean(fetchedBody.querySelector('img, iframe, video, audio, .yt-lite-box'));
                    post.classList.toggle('has-fetched-media', hasMedia);
             if (!hasMedia && !fetchedBody.querySelector('a[href], table, ul, ol, blockquote, form, button, details, script, style, link[rel="stylesheet"], svg, canvas, .smart-widget')) {
                        const snipEl = post.querySelector('.mobile-snippet-text');
                        const fClean = Utils.cleanString(fetchedBody.textContent || '');
                        const sClean = Utils.cleanString(snipEl?.textContent || '');
                      if (fClean.length <= sClean.length + 8) {
                            if (snipEl) {
                                if (fClean.length > sClean.length) {
                                    snipEl.textContent = (fetchedBody.textContent || '').replace(/\s+/g, ' ').trim();
                                }
                                snipEl.style.cssText = 'display:block !important;-webkit-line-clamp:unset !important;max-height:none !important;overflow:visible !important;';
                            }
                         try {
                                const p = new URL(url, window.location.origin).pathname;
                                if (p) ArticleEngine._saveShortMetaCache(p, { b: false, h: '' });
                            } catch (e) {}
                          btn.remove();
                            ArticleEngine.resetUrlIfClosed();
                            window._StoryFrame?.mountUnclampedMobReadBar?.(post);
                            window._onCardExpandedForTts?.(post);
                            return;
                        }
                    }
                } else {
                    ArticleEngine.processFetchedContent(fetchedBody, post.querySelector('.summary-wrapper'));
                    if (!fetchedBody.textContent.trim() && !fetchedBody.querySelector('img, iframe, video, audio, table, .yt-lite-box')) {
                        btn.remove();
                        ArticleEngine.resetUrlIfClosed();
                        window._onCardExpandedForTts?.(post);
                        return;
                    }
                }
         fetchedBody.querySelectorAll('img, iframe').forEach(el => {
                    const realSrc = el.getAttribute('data-src') || el.getAttribute('data-original-src');
                    if (realSrc && el.src !== realSrc) {
                        el.src = realSrc;
                        if (el.tagName.toLowerCase() === 'img') el.removeAttribute('srcset');
                    }
                    if (!el.hasAttribute('loading')) el.setAttribute('loading', 'lazy');
                    if (el.tagName.toLowerCase() === 'img' && !el.hasAttribute('decoding')) el.setAttribute('decoding', 'async');
                });

           const div = document.createElement('div');
                div.className = 'fetched-content-wrapper';
                div.innerHTML = `<div class="fetched-content-inner"><div class="scrollable-article-area">${fetchedBody.innerHTML}</div></div>`;
                const scrollArea = div.querySelector('.scrollable-article-area');
              if (scrollArea) wrapPostTables(scrollArea);
                scrollArea?.querySelectorAll('img').forEach(img => {
                    img.style.cursor = 'zoom-in';
                    optimizePostImg(img);
                });
              const usedStoryDrawer = Boolean(scrollArea && window._StoryFrame?.enhanceDrawer(post, scrollArea, url, doc, fetchedTitle, fetchedLabels));
              const hasFooterShare = Boolean(post.querySelector('.post-footer .modern-share-container, .post-footer .modern-mobile-share'));
                if (scrollArea && !usedStoryDrawer && !hasFooterShare) {
                    let cleanShareUrl = url;
                    try {
                        const cu = new URL(url, window.location.origin);
                        cu.searchParams.delete('m');
                        cu.hash = '';
                        cleanShareUrl = cu.toString();
                    } catch (e) {}
                    const titleNode = post.querySelector('.post-title, .entry-title, .mobile-index-title, h3') || doc?.querySelector('.post-title, .entry-title');
                    const shareTitle = (titleNode ? titleNode.textContent : (fetchedTitle || doc?.title || '')).replace(/\s+/g, ' ').trim();
                    const useMobShare = document.body.classList.contains('mobile') || post.classList.contains('mobile-post-outer') || window.innerWidth <= 768;

                    const shareWrap = document.createElement('div');
                    shareWrap.className = 'drawer-share-bar';
                    shareWrap.dataset.noPreview = '1';

                    if (useMobShare) {
                        const mobBar = document.createElement('div');
                        mobBar.className = 'modern-mobile-share';

                        const viberA = document.createElement('a');
                        viberA.className = 'mms-btn mms-viber';
                        viberA.dataset.mobShare = 'viber';
                        viberA.dataset.title = shareTitle;
                        viberA.dataset.url = cleanShareUrl;
                        viberA.href = `viber://forward?text=${encodeURIComponent((shareTitle ? shareTitle + ' - ' : '') + cleanShareUrl)}`;
                        viberA.textContent = '💜 Viber';

                        const shareB = document.createElement('button');
                        shareB.type = 'button';
                        shareB.className = 'mms-btn mms-share';
                        shareB.dataset.mobShare = 'share';
                        shareB.dataset.title = shareTitle;
                        shareB.dataset.url = cleanShareUrl;
                        shareB.textContent = '📤 Κοινοποίηση';

                        mobBar.append(viberA, shareB);
                        shareWrap.appendChild(mobBar);
                    } else {
                        const srcDesktopShare = post.querySelector('.post-footer .modern-share-container') || doc?.querySelector('.modern-share-container');
                        if (srcDesktopShare) {
                            shareWrap.appendChild(srcDesktopShare.cloneNode(true));
                        } else {
                            const encU = encodeURIComponent(cleanShareUrl);
                            const encT = encodeURIComponent(shareTitle);
                            const encVi = encodeURIComponent((shareTitle ? shareTitle + ' - ' : '') + cleanShareUrl);
                            shareWrap.innerHTML =
                                `<div class="modern-share-container">` +
                                `<span class="share-text-label">ΚΟΙΝΟΠΟΙΗΣΗ:</span>` +
                                `<a class="sh-btn fb" href="https://www.facebook.com/sharer/sharer.php?u=${encU}" onclick="window.open(this.href,'_blank','height=430,width=640');return false;" target="_blank" rel="noopener" title="Facebook"><svg viewBox="0 0 24 24"><path d="M12 2.04C6.5 2.04 2 6.53 2 12.06C2 17.06 5.66 21.21 10.44 21.96V14.96H7.9V12.06H10.44V9.85C10.44 7.34 11.93 5.96 14.22 5.96C15.31 5.96 16.45 6.15 16.45 6.15V8.62H15.19C13.95 8.62 13.56 9.39 13.56 10.18V12.06H16.34L15.89 14.96H13.56V21.96A10 10 0 0 0 22 12.06C22 6.53 17.5 2.04 12 2.04Z" fill="currentColor"/></svg></a>` +
                                `<a class="sh-btn x" href="https://twitter.com/intent/tweet?url=${encU}&text=${encT}" onclick="window.open(this.href,'_blank','height=430,width=640');return false;" target="_blank" rel="noopener" title="X (Twitter)"><svg viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" fill="currentColor"/></svg></a>` +
                               `<a class="sh-btn vi" data-mob-share="viber" data-no-mbg="1" data-title="${shareTitle.replace(/"/g, '&quot;')}" data-url="${cleanShareUrl.replace(/"/g, '&quot;')}" href="viber://forward?text=${encVi}" title="Viber"><svg viewBox="0 0 24 24"><path d="M19.3 5.4c-1.8-1.5-4-2.2-6.4-2.2-5.7 0-10.4 4.5-10.4 10.1 0 2.4.9 4.8 2.6 6.5.3.3.4.8.2 1.2l-1.1 3.4c-.2.5.3.9.8.7l3.6-1.5c.3-.1.7-.1 1.1 0 1 .3 2.1.5 3.2.5 5.7 0 10.4-4.5 10.4-10.1 0-3.3-1.4-6.3-4-8.6zM15 15.1c-.2.4-.9.9-1.3 1.1-.5.2-1.2.3-2.1-.2-1.2-.7-2.6-1.8-3.7-3-1-1.1-1.7-2.3-2-3.2-.2-.8-.1-1.3.1-1.7.3-.5.9-1 1.1-1.3.4-.4.8-.3 1.1.2.4.7 1.1 2.2 1.2 2.6.2.5 0 1-.2 1.3-.2.3-.5.5-.7.8-.3.3-.6.6-.3 1.1.4.7 1 1.4 1.7 2.1.7.6 1.4 1.1 2.2 1.5.5.2.9.1 1.2-.2.3-.3.5-.7.8-1 .4-.4 1-.2 1.5.1.5.3 2 1 2.4 1.2.2.2.3.5.1.9z" fill="currentColor"/></svg></a>` +
                                `<a class="sh-btn mail" href="mailto:?subject=${encT}&body=${encU}" title="Email"><svg viewBox="0 0 24 24"><path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" fill="currentColor"/></svg></a>` +
                                `</div>`;
                        }
                    }
                    scrollArea.appendChild(shareWrap);
                }

               // Προστασία διάταξης: Εισάγουμε το νέο κείμενο ΠΑΝΩ από το widget ψηφοφορίας και τις 4 γέφυρες
                const fbWidget = btn.parentNode.querySelector('.smart-feedback-container');
                const drawerBridges = btn.parentNode.querySelector(':scope > .story-bridges-box.is-drawer-bridges');
                if (fbWidget) {
                    btn.parentNode.insertBefore(div, fbWidget);
                } else if (drawerBridges) {
                    btn.parentNode.insertBefore(div, drawerBridges);
                } else {
                    btn.parentNode.insertBefore(div, btn);
                }
                btn.dataset.loaded = "true";

               const originalWrite = document.write;
                const originalWriteln = document.writeln;
                document.write = function() { console.warn('Αποτράπηκε document.write από widget'); };
                document.writeln = function() {};

                const executeScriptsSequentially = async () => {
                    const loadedSrcs = new Set(
                        Array.from(document.scripts)
                            .filter(s => s.src && !div.contains(s))
                            .map(s => s.src)
                    );
                    const scripts = Array.from(div.querySelectorAll('script'));
                    for (const oldScript of scripts) {
                        if (oldScript.src) {
                            if (loadedSrcs.has(oldScript.src)) {
                                oldScript.remove();
                                continue;
                            }
                            loadedSrcs.add(oldScript.src);
                        }

                        await new Promise(resolve => {
                            const newScript = document.createElement('script');
                            Array.from(oldScript.attributes).forEach(attr => newScript.setAttribute(attr.name, attr.value));
                            newScript.innerHTML = oldScript.innerHTML;

                            let resolved = false;
                            const safeResolve = () => { if (!resolved) { resolved = true; resolve(); } };
                            const fallbackTimeout = setTimeout(safeResolve, 4000);

                            if (newScript.hasAttribute('src')) {
                                newScript.onload = () => { clearTimeout(fallbackTimeout); safeResolve(); };
                                newScript.onerror = () => { clearTimeout(fallbackTimeout); safeResolve(); };
                            }

                            if (oldScript.parentNode) oldScript.parentNode.replaceChild(newScript, oldScript);
                            if (!newScript.hasAttribute('src')) { clearTimeout(fallbackTimeout); safeResolve(); }
                        });
                    }
                };

               const origDocAdd = document.addEventListener;
                const origWinAdd = window.addEventListener;
                const patchReady = document.readyState !== 'loading';
                if (patchReady) {
                    const wrapReady = (orig, ctx) => function(type, fn, opts) {
                        if (type === 'DOMContentLoaded' && typeof fn === 'function') {
                            setTimeout(() => { try { fn.call(ctx, new Event('DOMContentLoaded')); } catch (e) { console.error(e); } }, 0);
                            return;
                        }
                        return orig.call(this, type, fn, opts);
                    };
                    document.addEventListener = wrapReady(origDocAdd, document);
                    window.addEventListener = wrapReady(origWinAdd, window);
                }
                try {
                    await executeScriptsSequentially();
                } finally {
                    if (patchReady) {
                        document.addEventListener = origDocAdd;
                        window.addEventListener = origWinAdd;
                    }
                    document.write = originalWrite;
                    document.writeln = originalWriteln;
                }
                
           // Social Plugins & Embeds (Προσθήκη υποστήριξης για δυναμικά Tweets & Instagram)
                if (window.FB && window.FB.XFBML) window.FB.XFBML.parse(div);
                if (window.twttr && window.twttr.widgets) window.twttr.widgets.load(div);
                if (window.instgrm && window.instgrm.Embeds) window.instgrm.Embeds.process();

                // Άνοιγμα με μικρή καθυστέρηση για το CSS transition
                requestAnimationFrame(() => ArticleEngine.open(post, btn, div, url));

  } catch(err) {
                console.error("Article Fetch Error:", err);
                btn.classList.remove('is-loading'); 
                
             btn.innerHTML = '<span class="icon">🔄</span> ΑΝΑΚΑΤΕΥΘΥΝΣΗ...';
                if (ArticleEngine._pushedArtHistory && window.history.state && window.history.state.art) {
                    ArticleEngine._pushedArtHistory = false;
                    window._artHistoryArmed = false;
                    window.location.replace(url);
                } else {
                    window.location.href = url;
                }
                
                // Επαναφορά του αρχικού κειμένου λίγο μετά, ώστε αν ο χρήστης επιστρέψει 
                // με το πλήκτρο "Πίσω" (BFCache), το κουμπί να δείχνει ξανά σωστά!
                setTimeout(() => { btn.innerHTML = CONFIG.LABELS.READ_MORE; }, 1000);
            }
        }
static processFetchedContent(fetchedBody, summaryWrap) {
            let moreAnchor = fetchedBody.querySelector('a[name="more"], [id^="more-"]');
            if (!moreAnchor) {
                const cWalker = document.createTreeWalker(fetchedBody, NodeFilter.SHOW_COMMENT, null, false);
                while (cWalker.nextNode()) {
                    if (/^\s*more\b/i.test(cWalker.currentNode.nodeValue || '')) {
                        moreAnchor = cWalker.currentNode;
                        break;
                    }
                }
            }

            if (moreAnchor) {
                const cutRange = document.createRange();
                cutRange.setStart(fetchedBody, 0);
                cutRange.setEndBefore(moreAnchor);
                cutRange.deleteContents();
                moreAnchor.remove();

                fetchedBody.querySelectorAll('a[name="more"], [id^="more-"], .jump-link').forEach(n => n.remove());
                upgradeYoutubeIframes(fetchedBody);
                tagEmojiListItems(fetchedBody);

                let lead = fetchedBody.firstChild;
                while (lead) {
                    const next = lead.nextSibling;
                    if (lead.nodeType === 3 && !lead.nodeValue.trim()) {
                        lead.remove();
                    } else if (lead.nodeType === 1) {
                        while (lead.firstChild && (lead.firstChild.nodeName === 'BR' || (lead.firstChild.nodeType === 3 && !lead.firstChild.nodeValue.trim()))) {
                            lead.firstChild.remove();
                        }
                        if (lead.nodeName === 'BR' || (!lead.textContent.trim() && !lead.querySelector('img, iframe, video, audio, svg, input, button, table, embed, object, canvas, .yt-lite-box'))) {
                            lead.remove();
                        } else {
                            break;
                        }
                    } else {
                        break;
                    }
                    lead = next;
                }
                return;
            }

            // Fallback μόνο αν δεν υπάρχει άγκυρα more
            fetchedBody.querySelectorAll('.jump-link').forEach(n => n.remove());
            upgradeYoutubeIframes(fetchedBody);
            tagEmojiListItems(fetchedBody);
            const summaryYtIds = new Set(
                Array.from(summaryWrap.querySelectorAll('.yt-lite-box[data-ytid]'), el => el.dataset.ytid)
            );
            fetchedBody.querySelectorAll('.yt-lite-box[data-ytid]').forEach(box => {
                if (summaryYtIds.has(box.dataset.ytid)) {
                    summaryYtIds.delete(box.dataset.ytid);
                    box.remove();
                }
            });

   // Αλγόριθμος "Χειρουργικής Αφαίρεσης" TreeWalker
            const clone = summaryWrap.cloneNode(true);
            clone.querySelectorAll('.custom-read-more, .smart-feedback-container, .fetched-content-wrapper, script, style').forEach(el => el.remove());
            let summaryCleanText = clone.textContent.trim();
            let words = summaryCleanText.split(/\s+/);
            let textToMatch = words.join(' ');
            let cleanTextToMatch = Utils.cleanString(textToMatch);

            let walker = document.createTreeWalker(fetchedBody, NodeFilter.SHOW_TEXT, {
              acceptNode: function(node) {
                  if (node.parentNode && (node.parentNode.tagName === 'SCRIPT' || node.parentNode.tagName === 'STYLE')) {
                      return NodeFilter.FILTER_REJECT;
                  }
                  return NodeFilter.FILTER_ACCEPT;
              }
            }, false);
            let runningText = "";
            let nodesToRemove = [];
            let stopNow = false;

            while (walker.nextNode() && !stopNow) {
                let node = walker.currentNode;
                let nodeText = node.nodeValue;
                for (let i = 0; i < nodeText.length; i++) {
                    runningText += nodeText[i];
                    let currentCompare = Utils.cleanString(runningText);

                    if (cleanTextToMatch.startsWith(currentCompare)) {
                        continue;
                    } else {
                        node.nodeValue = nodeText.substring(i).replace(/^\s*(?:\.+|…)(?=\s|$)\s*/, '');
                        if (!node.nodeValue.trim()) nodesToRemove.push(node);
                        stopNow = true;
                        break;
                    }
                }
                if (!stopNow) nodesToRemove.push(node);
            }
            
         nodesToRemove.forEach(n => {
                const p = n.parentElement;
                if (n.parentNode) n.nodeValue = "";
                let cur = p;
                while (cur && cur !== fetchedBody) {
                    const nextP = cur.parentElement;
                    if (!cur.textContent.trim() && !cur.querySelector('img, iframe, video, audio, svg, input, button, .yt-lite-box')) {
                        cur.remove();
                        cur = nextP;
                    } else break;
                }
            });

      // Προστασία Media (Αφαίρεση διπλότυπων)
            const summaryMedia = Array.from(summaryWrap.querySelectorAll('img, iframe'));
            fetchedBody.querySelectorAll('img, iframe').forEach(m => {
                const getFilename = (url) => { try { return new URL(url).pathname.split('/').pop().split('=')[0]; } catch(e) { return url; } };
                
                const duplicateIndex = summaryMedia.findIndex(sm => {
                    if (sm.tagName !== m.tagName) return false;
                    const smSrc = sm.getAttribute('data-src') || sm.src;
                    const mSrc = m.getAttribute('data-src') || m.src;
                    if (!mSrc || mSrc.includes('data:image') || mSrc.includes('blank.gif')) return false;
                    
                    // Για iframes (πχ Google Forms) απαιτείται απόλυτη ταύτιση όλου του URL
                    if (m.tagName.toLowerCase() === 'iframe') return smSrc === mSrc;
                    return getFilename(smSrc) === getFilename(mSrc);
                });
                
               if (duplicateIndex !== -1) {
                    summaryMedia.splice(duplicateIndex, 1);
                    
                    const parentA = m.closest('a');
                    // ΔΙΟΡΘΩΣΗ: Αν η εικόνα ήταν μόνη της μέσα σε έναν σύνδεσμο, διαγράφουμε ολόκληρο 
                    // τον σύνδεσμο για να μην δημιουργηθούν αόρατα "νεκρά" σημεία και κενά.
                    if (parentA && parentA.children.length === 1 && parentA.textContent.trim() === '') {
                        parentA.remove();
                    } else {
                        m.remove();
                    }
                }
            });
          
        }

static _pushedArtHistory = false;
        static _ignoreArtPop = false;

        static toCleanShareUrl(rawUrl) {
            if (!rawUrl) return '';
            try {
                const u = new URL(rawUrl, window.location.origin);
                ['m', 'push', 'from', 'uid'].forEach(p => u.searchParams.delete(p));
                u.hash = '';
                return u.toString();
            } catch (e) {
                return rawUrl;
            }
        }

        static armDrawerHistory(artKey) {
            if (!artKey) return;
            const armed = Boolean(ArticleEngine._pushedArtHistory || window._artHistoryArmed);
            try {
                if (armed && window.history.state && window.history.state.art) {
                    if (window.history.state.art !== artKey) {
                        window.history.replaceState({ art: artKey }, '', CONFIG.BASE_URL);
                    }
                } else {
                    window.history.pushState({ art: artKey }, '', CONFIG.BASE_URL);
                }
                ArticleEngine._pushedArtHistory = true;
                window._artHistoryArmed = true;
            } catch (e) {}
        }

        static resetUrlIfClosed() {
            if (document.querySelector('.fetched-content-wrapper.is-open, .post.is-expanded.parent-post, .mobile-post-outer.is-expanded.parent-post')) return;
            window._activeOpenArticle = null;
            const armed = Boolean(ArticleEngine._pushedArtHistory || window._artHistoryArmed);
            if (armed && window.history.state && window.history.state.art) {
                ArticleEngine._pushedArtHistory = false;
                window._artHistoryArmed = false;
                ArticleEngine._ignoreArtPop = true;
                try {
                    window.history.back();
                } catch (e) {
                    ArticleEngine._ignoreArtPop = false;
                    window.history.replaceState(null, '', CONFIG.BASE_URL);
                }
                setTimeout(() => { ArticleEngine._ignoreArtPop = false; }, 350);
            } else if (window.location.pathname + window.location.search !== CONFIG.BASE_URL || window.location.hash.startsWith('#fb-post-')) {
                window.history.replaceState(null, '', CONFIG.BASE_URL);
            }
            ArticleEngine.syncDocTitle(null);
        }

        static syncDocTitle(openPost = null, rawUrl = '') {
            if (openPost) {
                const tEl = openPost.querySelector('.post-title, .mobile-index-title, .entry-title, h3');
                const artTitle = tEl ? tEl.textContent.replace(/\s+/g, ' ').trim() : '';
                const isParent = openPost.classList?.contains('parent-post') || Boolean(openPost.querySelector?.('.parent-post') || openPost.closest?.('.parent-post'));
                let shareUrl = '';
                if (isParent) {
                    const pHash = ArticleEngine.getParentHash(openPost);
                    if (pHash) shareUrl = `${window.location.origin}/${pHash}`;
                } else {
                    const cand = rawUrl || openPost.querySelector('.custom-read-more')?.dataset?.url || '';
                    shareUrl = ArticleEngine.toCleanShareUrl(cand);
                }
             const pTitle = artTitle || 'Η Φωνή σου!';
                window._activeOpenArticle = shareUrl
                    ? { url: shareUrl, title: isParent ? (pTitle.startsWith('👨‍👩‍👧‍👦') ? pTitle : `👨‍👩‍👧‍👦 ${pTitle}`) : (artTitle || document.title) }
                    : null;

                if (artTitle) {
                    const baseT = CONFIG.BASE_TITLE || '';
                    const schoolName = baseT.includes(' — ')
                        ? baseT.split(' — ').pop().trim()
                        : (baseT.split(':')[0].trim() || '12/Θ Δημοτικό Σχολείο Περίστασης');
                    document.title = `${artTitle} — ${schoolName}`;
                    return;
                }
            }
            if (!document.querySelector('.fetched-content-wrapper.is-open, .post.is-expanded.parent-post, .mobile-post-outer.is-expanded.parent-post')) {
                window._activeOpenArticle = null;
                if (CONFIG.BASE_TITLE) document.title = CONFIG.BASE_TITLE;
            }
        }

        static scrollOpenedIntoView(post, wrapper) {
            const cardEl = post?.classList?.contains('post-outer') ? (post.querySelector('.post') || post) : post;
            const noAnim = document.documentElement.classList.contains('a11y-no-animations');
            const beh = noAnim ? 'auto' : 'smooth';
            if (cardEl && (cardEl.classList.contains('mobile-post-outer') || cardEl.classList.contains('has-story-drawer'))) {
                const vh = window.innerHeight || document.documentElement.clientHeight;
                const tRect = cardEl.getBoundingClientRect();
                const wRect = wrapper ? wrapper.getBoundingClientRect() : tRect;
                const navOffset = 66;
                if (cardEl.classList.contains('mobile-post-outer') || window.innerWidth <= 768) {
                    if (tRect.top < 48 || tRect.top > vh * 0.42) {
                        window.scrollTo({ top: Math.max(0, Math.round(window.scrollY + tRect.top - navOffset)), behavior: beh });
                    }
                    return;
                }
                if (tRect.top < 48 && wRect.top < 48) {
                    window.scrollTo({ top: Math.max(0, Math.round(window.scrollY + wRect.top - navOffset)), behavior: beh });
                } else if (wRect.top > vh - 90) {
                    const wantY = Math.max(0, Math.round(window.scrollY + wRect.top - Math.round(vh * 0.36)));
                    window.scrollTo({ top: wantY, behavior: beh });
                }
                return;
            }
            wrapper?.scrollIntoView({ behavior: beh, block: 'nearest' });
        }

        static open(post, btn, wrapper, url) {
            restoreDrawerImages(wrapper);
            const mobSnip = post.querySelector('.mobile-snippet-text');
            if (mobSnip) {
                if (mobSnip.style.length) mobSnip.removeAttribute('style');
                mobSnip.hidden = true;
            }
            wrapper.classList.add('is-open');
            wrapper.querySelectorAll('iframe').forEach(ifr => {
                if (ifr.dataset.tempSrc && !ifr.hasAttribute('src')) ifr.setAttribute('src', ifr.dataset.tempSrc);
            });
            btn.classList.remove('is-loading');
            btn.innerHTML = CONFIG.LABELS.CLOSE;
            setPostExpanded(post, true);
            window._StoryFrame?.toggleDrawerMeta(post, true);
          ArticleEngine.armDrawerHistory(url);
            ArticleEngine.syncDocTitle(post, url);
            ArticleEngine.scrollOpenedIntoView(post, wrapper);
            window._onCardExpandedForTts?.(post);
        }

        static getParentHash(post) {
            const domId = post?.closest('.fb-injected')?.id || (post?.dataset?.firebaseId ? `fb-post-${post.dataset.firebaseId}` : '');
            return domId ? `#${domId}` : '';
        }

      static scrollCardIntoPlaceAfterClose(post) {
            const cardEl = post?.classList?.contains('post-outer') ? (post.querySelector('.post') || post) : post;
            if (!cardEl || !cardEl.isConnected) return;
            const r = cardEl.getBoundingClientRect();
            if (r.top >= 56) return;
            const targetY = Math.max(0, Math.round(r.top + window.scrollY - 68));
            const dist = Math.abs(window.scrollY - targetY);
            const noAnim = dist > 1100 || document.documentElement.classList.contains('a11y-no-animations');
            window.scrollTo({ top: targetY, behavior: noAnim ? 'auto' : 'smooth' });
        }

        static openLocal(post, btn, wrapper) {
            const mobSnip = wrapper ? post?.querySelector('.mobile-snippet-text') : null;
            if (mobSnip) mobSnip.hidden = true;
            if (wrapper) restoreDrawerImages(wrapper);
            window._StoryFrame?.toggleParentDrawer(post, wrapper, true);
            if (wrapper) {
                wrapper.style.display = 'block';
                wrapper.classList.add('is-open');
            }
            if (btn) btn.innerHTML = CONFIG.LABELS.CLOSE;
            setPostExpanded(post, true);

            const targetHash = ArticleEngine.getParentHash(post);
            if (targetHash) {
                if (window.location.hash === targetHash) {
                    const armed = Boolean(ArticleEngine._pushedArtHistory || window._artHistoryArmed);
                    if (!armed || !window.history.state || !window.history.state.art) {
                        try {
                            window.history.replaceState({ fbBase: 1 }, '', CONFIG.BASE_URL);
                            window.history.pushState({ art: targetHash }, '', CONFIG.BASE_URL + targetHash);
                            ArticleEngine._pushedArtHistory = true;
                            window._artHistoryArmed = true;
                        } catch (e) {}
                    } else {
                        ArticleEngine._pushedArtHistory = true;
                    }
                } else {
                    ArticleEngine.armDrawerHistory(targetHash);
                }
            }
         ArticleEngine.syncDocTitle(post);
            ArticleEngine.scrollOpenedIntoView(post, wrapper);
            window._onCardExpandedForTts?.(post);
        }

        static closeLocal(post, btn, isPopState = false, restoreScroll = !isPopState) {
            const wrapper = post?.querySelector('.local-content-wrapper');
            const mobSnip = wrapper ? post?.querySelector('.mobile-snippet-text') : null;
            if (mobSnip) mobSnip.hidden = false;
            if (wrapper) {
                unmountYoutubeBoxes(wrapper);
                wrapper.querySelectorAll('audio, video').forEach(media => media.pause());
                wrapper.style.display = 'none';
                wrapper.classList.remove('is-open');
                parkDrawerImages(wrapper, true);
            } else if (post) {
                unmountYoutubeBoxes(post);
                post.querySelectorAll('audio, video').forEach(media => media.pause());
            }
            if (btn) btn.innerHTML = CONFIG.LABELS.READ_MORE;
            setPostExpanded(post, false);
            window._StoryFrame?.toggleParentDrawer(post, wrapper, false);
            if (restoreScroll) ArticleEngine.scrollCardIntoPlaceAfterClose(post);

            const armed = Boolean(ArticleEngine._pushedArtHistory || window._artHistoryArmed);
            if (!isPopState && (window.location.hash.startsWith('#fb-post-') || (armed && window.history.state && window.history.state.art))) {
                if (armed && window.history.state && window.history.state.art) {
                    ArticleEngine._pushedArtHistory = false;
                    window._artHistoryArmed = false;
                    ArticleEngine._ignoreArtPop = true;
                    try {
                        window.history.back();
                    } catch (e) {
                        ArticleEngine._ignoreArtPop = false;
                        window.history.replaceState(null, '', CONFIG.BASE_URL);
                    }
                    setTimeout(() => { ArticleEngine._ignoreArtPop = false; }, 350);
                } else {
                    window.history.replaceState(null, '', CONFIG.BASE_URL);
                }
            }
            ArticleEngine.syncDocTitle(null);
        }

        static close(post, btn, isPopState = false, restoreScroll = !isPopState) {
            const mobSnip = post?.querySelector('.mobile-snippet-text');
            if (mobSnip) mobSnip.hidden = false;
            const wrapper = post?.querySelector('.fetched-content-wrapper');
            if (wrapper) {
                wrapper.classList.remove('is-open');
                unmountYoutubeBoxes(wrapper);
                wrapper.querySelectorAll('iframe').forEach(ifr => {
                    if (ifr.hasAttribute('src') && ifr.src.match(/youtube(?:-nocookie)?\.com|youtu\.be|vimeo\.com|dailymotion\.com|soundcloud\.com/i)) {
                        ifr.dataset.tempSrc = ifr.src;
                        const clone = ifr.cloneNode(true);
                        clone.removeAttribute('src');
                        ifr.parentNode.replaceChild(clone, ifr);
                    }
                });
                wrapper.querySelectorAll('audio, video').forEach(media => media.pause());
                parkDrawerImages(wrapper, wrapper.style.transition === 'none');
            }
            if (btn) btn.innerHTML = CONFIG.LABELS.READ_MORE;
            setPostExpanded(post, false);
            window._StoryFrame?.toggleDrawerMeta(post, false);
            if (restoreScroll) ArticleEngine.scrollCardIntoPlaceAfterClose(post);

            const armed = Boolean(ArticleEngine._pushedArtHistory || window._artHistoryArmed);
            if (!isPopState && ((armed && window.history.state && window.history.state.art) || window.location.pathname + window.location.search !== CONFIG.BASE_URL)) {
                if (armed && window.history.state && window.history.state.art) {
                    ArticleEngine._pushedArtHistory = false;
                    window._artHistoryArmed = false;
                    ArticleEngine._ignoreArtPop = true;
                    try {
                        window.history.back();
                    } catch (e) {
                        ArticleEngine._ignoreArtPop = false;
                        window.history.replaceState(null, '', CONFIG.BASE_URL);
                    }
                    setTimeout(() => { ArticleEngine._ignoreArtPop = false; }, 350);
                } else {
                    window.history.replaceState(null, '', CONFIG.BASE_URL);
                }
            }
            ArticleEngine.syncDocTitle(null);
        }

        static closeAllOpened(e) {
            const isPopState = Boolean(e && e.type === 'popstate');
            const activeArt = isPopState && e?.state?.art ? String(e.state.art) : '';
            const shouldRestore = Boolean(isPopState && !activeArt);
            document.querySelectorAll('.fetched-content-wrapper.is-open').forEach(wrapper => {
                const post = wrapper.closest(CONFIG.SELECTORS.ARTICLE_CONTAINER);
                const btn = post?.querySelector('.custom-read-more');

                if (wrapper.classList.contains('local-content-wrapper')) {
                    if (isPopState && activeArt && activeArt === ArticleEngine.getParentHash(post)) return;
                    ArticleEngine.closeLocal(post, btn, isPopState, shouldRestore);
                } else {
                    if (isPopState && activeArt && btn && btn.dataset.url && btn.dataset.url.split('#')[0] === activeArt.split('#')[0]) return;
                    ArticleEngine.close(post, btn, isPopState, shouldRestore);
                }
            });
            document.querySelectorAll('.post.is-expanded.parent-post.has-story-drawer, .mobile-post-outer.is-expanded.parent-post.has-story-drawer').forEach(card => {
                if (card.querySelector('.local-content-wrapper.is-open')) return;
                const post = card.closest('.post-outer') || card;
                if (isPopState && activeArt && activeArt === ArticleEngine.getParentHash(post)) return;
                ArticleEngine.closeLocal(post, null, isPopState, shouldRestore);
            });
            ArticleEngine.syncDocTitle(null);
        }
    }

class FeedbackEngine {
        static scan(roots = null) {
            if (!this.observer) {
               const runFetchForDiv = (div, obs) => {
                    if (div.dataset.rxLoaded === '1') return;
                    div.dataset.rxLoaded = '1';
                    obs.unobserve(div);
                    const safePostId = div.dataset.postid;
                    fetchPostReactionsLite(safePostId).then((d) => {
                        const sLove = div.querySelector('.count-love'); if (sLove && sLove.textContent === '-') sLove.textContent = d.love || 0;
                        const sFunny = div.querySelector('.count-funny'); if (sFunny && sFunny.textContent === '-') sFunny.textContent = d.funny || 0;
                        const sWow = div.querySelector('.count-wow'); if (sWow && sWow.textContent === '-') sWow.textContent = d.wow || 0;
                    });
                };

                this.observer = new IntersectionObserver((entries, obs) => {
                    entries.forEach(entry => {
                        const div = entry.target;
                        if (!entry.isIntersecting) {
                            if (div._rxWaitTimer) {
                                clearTimeout(div._rxWaitTimer);
                                div._rxWaitTimer = null;
                            }
                            return;
                        }
                        if (div.dataset.rxLoaded === '1') return;

                        loadReactionsSs();
                        if (_reactionsMemCache.has(div.dataset.postid) || performance.now() >= _fastScrollingUntil) {
                            runFetchForDiv(div, obs);
                        } else if (!div._rxWaitTimer) {
                            const waitCalm = () => {
                                div._rxWaitTimer = null;
                                if (div.dataset.rxLoaded === '1') return;
                                const r = div.getBoundingClientRect();
                                const vh = window.innerHeight || document.documentElement.clientHeight;
                                if (r.bottom < -200 || r.top > vh + 200) return;
                                if (performance.now() < _fastScrollingUntil) {
                                    div._rxWaitTimer = setTimeout(waitCalm, 140);
                                    return;
                                }
                                runFetchForDiv(div, obs);
                            };
                            div._rxWaitTimer = setTimeout(waitCalm, 180);
                        }
                    });
                }, { rootMargin: '200px' });
            }
            Utils.getTopArticles(roots).forEach(container => {
                if (container.querySelector('.smart-feedback-container')) return;

                const postId = Utils.getPostPath(container);
                if (!postId || postId === '/' || postId.length < 3) return;

             const safePostId = decodeURIComponent(postId).replace(/[\.\#\$\[\]\/]/g, '_');
                const target = container.querySelector(CONFIG.SELECTORS.POST_BODY);
                
                // ΠΡΟΣΤΑΣΙΑ: Αποτροπή έγχυσης Emojis σε μικρά Widgets της πλαϊνής στήλης!
                if (!target) return;
                
                let hasVoted = false;
                try { hasVoted = localStorage.getItem('feedback_' + safePostId); } catch(e) {}
                const div = document.createElement('div');
                div.className = `smart-feedback-container ${hasVoted ? 'voted' : ''}`;
                
                // Προσθήκη κενού προς τα κάτω για ωραία στοίχιση πάνω από το "Διαβάστε Περισσότερα"
                div.style.marginBottom = "15px"; 
                div.dataset.postid = safePostId;

                const btnStyle = hasVoted ? "opacity: 0.8; pointer-events: none;" : "";
                
                // Δημιουργούμε το div με παύλες αρχικά, μέχρι να τα φέρει το Lazy Load
                div.innerHTML = `
             <div class="smart-feedback-buttons" style="${btnStyle}" data-postid="${safePostId}">
                        <!-- Προσθήκη type="button" για αποτροπή ακούσιας ανανέωσης σελίδας (form submit) -->
                        <button type="button" class="smart-feedback-btn" data-type="love"><span>❤️</span><span class="count-love">-</span></button>
                        <button type="button" class="smart-feedback-btn" data-type="funny"><span>😂</span><span class="count-funny">-</span></button>
                        <button type="button" class="smart-feedback-btn" data-type="wow"><span>😮</span><span class="count-wow">-</span></button>
                    </div>`;
                
         const beforeNode = target.querySelector(':scope > .parent-post-share, :scope > .story-bridges-box, :scope > .custom-read-more');
                if (beforeNode) {
                    target.insertBefore(div, beforeNode);
                } else {
                    target.appendChild(div);
                }
                
                // Ξεκινάμε την παρακολούθηση (Lazy Load)
                this.observer.observe(div);
            });
        }

    static async handleReaction(btn) {
            const mainContainer = btn.closest('.smart-feedback-container');
            if (mainContainer.classList.contains('voted') || mainContainer.dataset.votingNow === "1") return;
            mainContainer.dataset.votingNow = "1";

            const db = await getReactionsDbAsync();
            delete mainContainer.dataset.votingNow;
            if (!db || mainContainer.classList.contains('voted')) return;

            // --- ΠΡΟΣΘΗΚΗ ΑΜΕΣΗΣ ΔΟΝΗΣΗΣ ΓΙΑ ΤΙΣ ΑΝΤΙΔΡΑΣΕΙΣ ---
            if (navigator.vibrate) navigator.vibrate(15);
            
            const btnContainer = btn.closest('.smart-feedback-buttons');
        
            const safePostId = btnContainer.dataset.postid;
            const type = btn.dataset.type;
            const spanCount = btn.querySelector('span:last-child');
            const emojiSymbol = btn.querySelector('span:first-child').innerText;
            
         // --- ΕΦΕ PARTICLES (Emojis που πετάγονται!) ---
         // --- ΕΦΕ PARTICLES (Emojis που πετάγονται!) ---
            const btnRect = btn.getBoundingClientRect();
            const startLeft = `${btnRect.left + 15}px`;
            const startTop = `${btnRect.top}px`;
            for (let i = 0; i < 4; i++) {
                const particle = document.createElement('div');
                particle.innerText = emojiSymbol;
                particle.style.cssText = `position:fixed;left:${startLeft};top:${startTop};font-size:24px;pointer-events:none;z-index:9999;will-change:transform,opacity;transition:transform 0.8s cubic-bezier(0.25, 1, 0.5, 1), opacity 0.8s ease;`;
                document.body.appendChild(particle);

                setTimeout(() => {
                    particle.style.transform = `translate3d(${(Math.random() - 0.5) * 60}px, -${Math.random() * 50 + 40}px, 0) scale(1.5)`;
                    particle.style.opacity = '0';
                }, 20);
                setTimeout(() => particle.remove(), 800);
            }
            // ----------------------------------------------

     spanCount.innerText = "..";
            btnContainer.style.pointerEvents = 'none'; 
            
         // ΑΜΕΣΟ (Σύγχρονο) κλείδωμα πριν φύγει το αίτημα δικτύου, για 100% προστασία από spamming
mainContainer.classList.add('voted');
mainContainer.dataset.justVoted = "true";

          const reactionRef = db.ref('reactions/' + safePostId + '/' + type);
            const totalRef = db.ref('stats/total_reactions');
            totalRef.transaction((currentTotal) => { return (currentTotal || 0) + 1; })
            .then(res => {
                if (res.committed) window.dispatchEvent(new CustomEvent('totalReactionSync', { detail: { newTotal: res.snapshot.val() } }));
            }).catch(() => {});

            reactionRef.transaction((currentCount) => { return (currentCount || 0) + 1; })
            .then((result) => {
                // Προστασία API: Ακύρωση του συγχρονισμού UI αν η Firebase απέρριψε την εγγραφή (αποτροπή ψευδούς reactionSync)
                if (!result.committed) throw new Error("Transaction not committed by Firebase");
                // Το νέο νούμερο που μόλις καταγράφηκε στη βάση
                const newCount = result.snapshot.val();
                spanCount.innerText = newCount;
                
              try { localStorage.setItem('feedback_' + safePostId, 'voted'); } catch(e) {}
                mainContainer.classList.add('voted');
                btnContainer.style.opacity = "0.8";

                // ΕΚΠΟΜΠΗ ΣΗΜΑΤΟΣ (Στέλνουμε το νέο αριθμό ώστε να τον ακούσει το Slider)
                window.dispatchEvent(new CustomEvent('reactionSync', {
                    detail: { safePostId, type, newCount }
                }));
            })
       .catch((error) => {
                console.error("Σφάλμα Firebase:", error);
                btnContainer.style.pointerEvents = 'auto'; 
                mainContainer.classList.remove('voted'); // Ξεκλείδωμα για να επιτραπεί η δοκιμή ξανά σε σφάλμα
                if (mainContainer.dataset) delete mainContainer.dataset.justVoted; // Απεγκλωβισμός του state για να συνεχίσει το Lazy Load!
                spanCount.innerText = "!";
        });
        }
    }

    // ==========================================
    // 6. PARENT POSTS ENGINE (Άρθρα Γονέων)
    // ==========================================
    class ParentPostsEngine {
        static cachedPosts = [];
        static isFetching = false;
        
        static appConfig = {
            apiKey: "AIzaSyBYFxqAvOo0T91L2bFrJ6kA_MnI4uR-sAA",
            databaseURL: "https://anartiseis-7cad1-default-rtdb.europe-west1.firebasedatabase.app"
        };

static expandIfCollapsed(targetEl) {
            if (!targetEl) return;
            const localWrapper = targetEl.querySelector('.local-content-wrapper');
            const localBtn = targetEl.querySelector('.custom-read-more.local-read-more');
            if (localWrapper && localBtn) {
                if (!localWrapper.classList.contains('is-open')) localBtn.click();
                return;
            }
            const postNode = targetEl.matches?.(CONFIG.SELECTORS.ARTICLE_CONTAINER)
                ? targetEl
                : targetEl.querySelector(CONFIG.SELECTORS.ARTICLE_CONTAINER);
            if (postNode && !postNode.classList.contains('is-expanded')) {
                document.querySelectorAll('.fetched-content-wrapper.is-open').forEach(w => {
                    const p = w.closest(CONFIG.SELECTORS.ARTICLE_CONTAINER);
                    if (p && !p.contains(postNode)) {
                        if (w.classList.contains('local-content-wrapper')) ArticleEngine.closeLocal(p, p.querySelector('.custom-read-more'), true);
                        else ArticleEngine.close(p, p.querySelector('.custom-read-more'), true);
                    }
                });
                document.querySelectorAll('.post.is-expanded.parent-post.has-story-drawer, .mobile-post-outer.is-expanded.parent-post.has-story-drawer').forEach(c => {
                    if (c.querySelector('.local-content-wrapper.is-open')) return;
                    const p = c.closest('.post-outer') || c;
                    if (!p.contains(postNode)) ArticleEngine.closeLocal(p, null, true);
                });
                ArticleEngine.openLocal(postNode, null, null);
            }
        }

      static scrollToHashPost() {
            if (!window.location.hash.startsWith('#fb-post-')) return false;
            const targetEl = document.getElementById(window.location.hash.slice(1));
            if (!targetEl) return false;
            this._hashScrolled = true;
            setTimeout(() => {
                this.expandIfCollapsed(targetEl);
                targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                setTimeout(() => {
                    const r = targetEl.getBoundingClientRect();
                    if (Math.abs(r.top) > 120) targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 450);
            }, 80);
            return true;
        }

     static init() {
            const p = window.location.pathname;
            if ((p !== '/' && p !== '') || /[?&]q=/i.test(window.location.search)) return;
            window._expandParentTarget = (el) => this.expandIfCollapsed(el);
            window._ensureParentHashInjected = () => {
                if (this.cachedPosts.length > 0) this.placePostsChronologically();
            };
            this.fetchAndInject();
            window.addEventListener('hashchange', () => {
                if (!window.location.hash.startsWith('#fb-post-') || window._parentNavInFlight === window.location.hash) return;
                this._hashScrolled = false;
                if (this.cachedPosts.length > 0) this.placePostsChronologically();
                if (!this._hashScrolled) this.scrollToHashPost();
            });
        }

       static escapeHTML(str) {
            if (!str) return "";
            // [ΝΕΟ] Αποκωδικοποίηση σε περίπτωση που η Φόρμα το έστειλε ήδη κωδικοποιημένο (αποφυγή διπλού escaping)
            let decoded = str.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
            // Ξανά κωδικοποίηση (Μέγιστη ασφάλεια αν κάποιος χάκερ παρακάμψει τη φόρμα)
            return decoded.replace(/[&<>'"]/g, tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag]));
        }

      static fetchAndInject() {
            if (this.isFetching) return;
            this.isFetching = true;

            SharedBlogData.getApprovedParentPosts().then(dataMap => {
                this.cachedPosts = [];
                if (dataMap && typeof dataMap === 'object') {
                    Object.keys(dataMap).forEach(key => {
                        this.cachedPosts.push({ id: key, ...dataMap[key] });
                    });
                    this.cachedPosts.sort((a, b) => b.timestamp - a.timestamp);
                }
                this.placePostsChronologically();
                this.isFetching = false;
            }).catch(e => {
                console.error("ParentPosts Fetch Error:", e);
                this.isFetching = false;
            });
        }

     static placePostsChronologically() {
            if (!this.cachedPosts || this.cachedPosts.length === 0) return;
            const blogContainer = document.querySelector('.widget.Blog') || document.querySelector('.blog-posts') || document.querySelector('#main');
            if (!blogContainer) return;

          const visibleBloggerPosts = Array.from(document.querySelectorAll('.date-outer:not(.fb-injected), .post-outer:not(.fb-injected), article.post:not(.fb-injected), .post:not(.fb-injected), .mobile-date-outer:not(.fb-injected), .mobile-post-outer:not(.fb-injected)'))
                .filter(post => !post.parentElement.closest('.date-outer, .post-outer, article.post, .post, .mobile-date-outer, .mobile-post-outer'));

            if (visibleBloggerPosts.length === 0) return;

      const grMonths = { 'ιαν': 0, 'φεβ': 1, 'μαρ': 2, 'απρ': 3, 'μαι': 4, 'μαϊ': 4, 'ιουν': 5, 'ιουλ': 6, 'αυγ': 7, 'σεπ': 8, 'οκτ': 9, 'νοε': 10, 'δεκ': 11 };
            const extractPostRange = (postEl, fallbackTime = 0) => {
                const timeEls = postEl.querySelectorAll('abbr.published');
                if (timeEls.length) {
                    const vals = [];
                    timeEls.forEach(tEl => {
                        const parsedIso = Date.parse(tEl.getAttribute('title') || tEl.innerText);
                        if (!isNaN(parsedIso) && parsedIso > 0) vals.push(parsedIso);
                    });
                    if (vals.length) return { max: Math.max(...vals), min: Math.min(...vals) };
                }
                const headerEl = postEl.querySelector('.date-header span, .date-header');
                if (headerEl) {
                    const txt = headerEl.textContent.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                    const mMatch = txt.match(/(\d{1,2})\s+([α-ω]+)\s+(\d{4})/);
                    if (mMatch) {
                        const mKey = mMatch[2].startsWith('ιουν') ? 'ιουν' : (mMatch[2].startsWith('ιουλ') ? 'ιουλ' : mMatch[2].slice(0, 3));
                        if (grMonths[mKey] !== undefined) {
                            const maxD = new Date(parseInt(mMatch[3], 10), grMonths[mKey], parseInt(mMatch[1], 10), 23, 59, 59).getTime();
                            const minD = new Date(parseInt(mMatch[3], 10), grMonths[mKey], parseInt(mMatch[1], 10), 0, 0, 0).getTime();
                            return { max: maxD, min: minD };
                        }
                    }
                    const sMatch = txt.match(/(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})/);
                    if (sMatch) {
                        let yr = parseInt(sMatch[3], 10);
                        if (yr < 100) yr += 2000;
                        const maxD = new Date(yr, parseInt(sMatch[2], 10) - 1, parseInt(sMatch[1], 10), 23, 59, 59).getTime();
                        const minD = new Date(yr, parseInt(sMatch[2], 10) - 1, parseInt(sMatch[1], 10), 0, 0, 0).getTime();
                        return { max: maxD, min: minD };
                    }
                }
                return { max: fallbackTime, min: fallbackTime };
            };

            let rollingTime = 0;
            const postTimes = [];
            const postMinTimes = [];
            visibleBloggerPosts.forEach(p => {
                const rng = extractPostRange(p, rollingTime);
                rollingTime = rng.min || rng.max;
                postTimes.push(rng.max);
                postMinTimes.push(rng.min);
            });

            let oldestTime = 0, newestTime = Date.now();
            const validMax = postTimes.filter(t => t > 0);
            const validMin = postMinTimes.filter(t => t > 0);

            if (validMax.length > 0) {
                newestTime = Math.max(...validMax);
                oldestTime = validMin.length > 0 ? Math.min(...validMin) : Math.min(...validMax);
            }

      const hasOlderLink = (document.querySelector('.blog-pager-older-link') && document.querySelector('.blog-pager-older-link').style.display !== 'none') || document.getElementById('infinite-scroll-sentinel') !== null;
            const isHomePage = Boolean(window._isHomeFeedDoc);
            const isMobFeed = blogContainer.getElementsByClassName('mobile-post-outer').length > 0;
            const wantedHashId = window.location.hash.startsWith('#fb-post-') ? window.location.hash.slice(1) : '';
            let hasNewInsertions = false;
            const insertedFbNodes = [];

            this.cachedPosts.forEach(fbPost => {
                const domId = 'fb-post-' + fbPost.id;
                const existingFbEl = document.getElementById(domId);
                if (existingFbEl) {
                    if (existingFbEl.dataset.fbOutoforder === '1') {
                        for (let i = 0; i < visibleBloggerPosts.length; i++) {
                            if (fbPost.timestamp > (postTimes[i] || 0)) {
                                visibleBloggerPosts[i].parentNode.insertBefore(existingFbEl, visibleBloggerPosts[i]);
                                delete existingFbEl.dataset.fbOutoforder;
                                hasNewInsertions = true;
                                break;
                            }
                        }
                        if (existingFbEl.dataset.fbOutoforder === '1' && (fbPost.timestamp >= oldestTime || !hasOlderLink)) {
                            const lastBPost = visibleBloggerPosts[visibleBloggerPosts.length - 1];
                            if (lastBPost && existingFbEl.previousElementSibling !== lastBPost) lastBPost.after(existingFbEl);
                            delete existingFbEl.dataset.fbOutoforder;
                            hasNewInsertions = true;
                        }
                    }
                    return;
                }
                const isHashTarget = (wantedHashId === domId);
                if (!isHashTarget && fbPost.timestamp < oldestTime && hasOlderLink) return;
                if (!isHomePage && !isHashTarget && fbPost.timestamp > newestTime) return;

                const dateStr = new Date(fbPost.timestamp).toLocaleDateString('el-GR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

            fbPost.imageUrl = (fbPost.imageUrl && /^https?:\/\//i.test(String(fbPost.imageUrl).trim()))
                    ? String(fbPost.imageUrl).trim().replace(/["<>]/g, '')
                    : '';
                const inlineImgUrl = (fbPost.imageUrl && fbPost.imageUrl.includes('/upload/'))
                    ? fbPost.imageUrl.replace(/\/upload\/(?:c_limit,w_\d+,f_auto,q_auto\/)?/, `/upload/c_limit,${window.innerWidth <= 768 ? (_isLowMemMedia ? 'w_800' : 'w_960') : 'w_1080'},f_auto,q_auto/`)
                    : fbPost.imageUrl;
                const imgHtml = fbPost.imageUrl ? `<a href="${fbPost.imageUrl}" class="parent-post-img"><img src="${inlineImgUrl}" data-src="${inlineImgUrl}" loading="lazy" decoding="async" style="max-width: 100%; border-radius: 8px; margin: 15px auto; display: block; box-shadow: 0 4px 10px rgba(0,0,0,0.1); cursor: zoom-in;"></a>` : '';

                const ytInfo = fbPost.youtubeUrl ? parseYtEmbedUrl(fbPost.youtubeUrl) : null;
                const ytHtml = ytInfo ? buildLiteYtBoxHtml(ytInfo, fbPost.title) : '';

               let safeContent = fbPost.content
                    ? String(fbPost.content).replace(/<!--[\s\S]*?-->|<\/?[a-z0-9]+:[^>]*>/gi, '')
                    : "";
                if (!/<(?:br|p|div)\b/i.test(safeContent)) {
                    safeContent = safeContent
                        .replace(/\r?\n/g, '<br>')
                        .replace(/(<\/?(?:ul|ol|li|table|tr|td|th|blockquote|h[1-6])\b[^>]*>)\s*(?:<br\s*\/?>\s*)+/gi, '$1')
                        .replace(/(?:<br\s*\/?>\s*)+(<\/(?:ul|ol|table|tr|blockquote)>)/gi, '$1');
                }

                safeContent = safeContent.replace(
                    /(<a\b[^>]*>[\s\S]*?<\/a>|<[^>]+>)|((?:https?:\/\/|www\.)[^\s<>"'`\[]+)/gi,
                    (match, htmlBlock, rawUrl) => {
                        if (htmlBlock) {
                            if (/^<a\b/i.test(htmlBlock)) {
                                return htmlBlock.replace(/\bhref=(["'])\s*www\./i, 'href=$1https://www.');
                            }
                            return htmlBlock;
                        }
                        let urlPart = rawUrl;
                        let nbspTail = "";
                        const nbspIdx = urlPart.toLowerCase().indexOf("&nbsp;");
                        if (nbspIdx !== -1) {
                            nbspTail = urlPart.slice(nbspIdx);
                            urlPart = urlPart.slice(0, nbspIdx);
                        }
                        let cleanUrl = urlPart.replace(/[.,;:!?'”»]+$/, '');
                        while (cleanUrl.endsWith(')')) {
                            const opens = (cleanUrl.match(/\(/g) || []).length;
                            const closes = (cleanUrl.match(/\)/g) || []).length;
                            if (closes > opens) cleanUrl = cleanUrl.slice(0, -1);
                            else break;
                        }
                        if (!cleanUrl || /^(?:https?:\/\/|www\.)$/i.test(cleanUrl)) return match;
                        const trail = urlPart.slice(cleanUrl.length) + nbspTail;
                        const fullHref = /^www\./i.test(cleanUrl) ? `https://${cleanUrl}` : cleanUrl;
                        return `<a href="${fullHref}">${cleanUrl}</a>${trail}`;
                    }
                );

                const balanceParentHtml = (fragStr) => {
                    if (!fragStr) return "";
                    const trimmed = fragStr.trim();
                    if (!trimmed.includes('<')) return trimmed;
                    const tpl = this._balTpl || (this._balTpl = document.createElement('template'));
                    tpl.innerHTML = trimmed;
                    const root = tpl.content;
                    root.querySelectorAll('script, style, link, meta, iframe, frame, frameset, object, embed, applet, form, input, button, select, textarea, base, head, title, noscript, svg, math, canvas, audio, video').forEach(s => s.remove());
                    Array.from(root.querySelectorAll('*')).forEach(el => {
                        const tag = el.tagName;
                        const rawHref = tag === 'A' ? (el.getAttribute('href') || '').trim() : '';
                        const rawSrc = tag === 'IMG' ? (el.getAttribute('src') || '').trim() : '';
                        const rawAlt = tag === 'IMG' ? (el.getAttribute('alt') || '') : '';
                        const colSpan = (tag === 'TD' || tag === 'TH') ? Math.min(12, Math.max(1, parseInt(el.getAttribute('colspan') || '1', 10) || 1)) : 1;
                        const rowSpan = (tag === 'TD' || tag === 'TH') ? Math.min(20, Math.max(1, parseInt(el.getAttribute('rowspan') || '1', 10) || 1)) : 1;

                        while (el.attributes.length > 0) el.removeAttribute(el.attributes[0].name);

                        if (tag === 'A') {
                            if (/^(?:https?:\/\/|mailto:|tel:)/i.test(rawHref)) {
                                el.setAttribute('href', rawHref);
                                el.setAttribute('target', '_blank');
                                el.setAttribute('rel', 'noopener noreferrer');
                                el.style.cssText = 'color:#1e6cff;text-decoration:underline;';
                            } else {
                                el.replaceWith(...el.childNodes);
                                return;
                            }
                        } else if (tag === 'IMG') {
                            if (/^https?:\/\//i.test(rawSrc)) {
                                el.setAttribute('src', rawSrc);
                                if (rawAlt) el.setAttribute('alt', rawAlt);
                                el.setAttribute('loading', 'lazy');
                                el.setAttribute('decoding', 'async');
                            } else {
                                el.remove();
                                return;
                            }
                        } else if (tag === 'TD' || tag === 'TH') {
                            if (colSpan > 1) el.setAttribute('colspan', String(colSpan));
                            if (rowSpan > 1) el.setAttribute('rowspan', String(rowSpan));
                        } else if (tag === 'H1') {
                            const h3 = document.createElement('h3');
                            h3.append(...el.childNodes);
                            el.replaceWith(h3);
                        }
                    });
                    root.querySelectorAll('ul, ol').forEach(l => l.classList.add('parent-post-list'));
                    root.querySelectorAll('li').forEach(li => {
                        const p = li.parentNode;
                        if (p && p.tagName !== 'UL' && p.tagName !== 'OL') {
                            while (li.previousElementSibling?.tagName === 'BR') li.previousElementSibling.remove();
                            const prev = li.previousElementSibling;
                            if (prev && prev.tagName === 'UL' && prev.classList.contains('parent-post-list')) {
                                prev.appendChild(li);
                            } else {
                                const ul = document.createElement('ul');
                                ul.className = 'parent-post-list';
                                p.insertBefore(ul, li);
                                ul.appendChild(li);
                            }
                        }
                    });
                    const out = tpl.innerHTML
                        .replace(/(?:<br\s*\/?>\s*)+(<ul\b)/gi, '$1')
                        .replace(/(<\/ul>)(?:\s*<br\s*\/?>)+/gi, '$1')
                        .trim();
                    tpl.innerHTML = '';
                    return out;
                };

                let firstPart = "", secondPart = "", hasMore = false;
                if (safeContent.includes('[READ_MORE]')) {
                    const parts = safeContent.split('[READ_MORE]');
                    const rawFirst = parts[0];
                    let rawSecond = parts.slice(1).join('');

                    const openInline = [];
                    const inlineRe = /<\/?(b|strong|i|em|u)\b[^>]*>/gi;
                    let im;
                    while ((im = inlineRe.exec(rawFirst)) !== null) {
                        const t = im[1].toLowerCase();
                        if (im[0].charCodeAt(1) === 47) {
                            const idx = openInline.lastIndexOf(t);
                            if (idx !== -1) openInline.splice(idx, 1);
                        } else if (!im[0].endsWith('/>')) {
                            openInline.push(t);
                        }
                    }
                    if (openInline.length && rawSecond.trim()) {
                        rawSecond = openInline.map(t => `<${t}>`).join('') + rawSecond;
                    }

                    firstPart = balanceParentHtml(rawFirst);
                    secondPart = balanceParentHtml(rawSecond);
                    hasMore = Boolean(secondPart.replace(/<br\s*\/?>|&nbsp;|\s+/gi, '') || /<(?:img|iframe|video|audio)\b/i.test(secondPart));
                } else {
                    firstPart = balanceParentHtml(safeContent);
                }

         const shareBarHtml = `
                  <div class="parent-post-share" data-no-tts="1" data-no-preview="1" data-fbid="${fbPost.id}" data-fbtitle="${this.escapeHTML(fbPost.title || 'Η Φωνή σου!')}">
                    <button type="button" class="pps-btn pps-viber" data-pshare="viber" title="Αποστολή στο Viber">💜 Viber</button>
                    <button type="button" class="pps-btn pps-share" data-pshare="share" title="Κοινοποίηση συνδέσμου">📤 Κοινοποίηση</button>
                    <button type="button" class="pps-btn pps-all" data-pshare="all" title="Όλες οι αναρτήσεις γονέων">👨‍👩‍👧‍👦 Όλες</button>
                  </div>`;

                const fbEl = document.createElement('div');
                fbEl.className = isMobFeed ? 'mobile-date-outer date-outer fb-injected' : 'date-outer fb-injected';
                fbEl.id = domId;

                if (isMobFeed) {
                    let rawTh = '';
                    let optTh = '';
                    let isExtThumb = false;
                    if (fbPost.imageUrl) {
                        rawTh = String(fbPost.imageUrl).trim();
                        if (rawTh.includes('res.cloudinary.com') && rawTh.includes('/upload/')) {
                            optTh = rawTh.replace(/\/upload\/(?:c_(?:limit|fill),(?:w_\d+,)?(?:h_\d+,)?f_auto,q_auto\/)?/, '/upload/c_fill,w_240,h_240,f_auto,q_auto/');
                        } else if (/(?:blogger\.googleusercontent\.com|bp\.blogspot\.com)/i.test(rawTh)) {
                            optTh = rawTh
                                .replace(/\/(w\d+-h\d+|s\d+)[^\/]*\//, '/s240-c-rw/')
                                .replace(/=(?:[swh]\d+[^/?#]*|d)$/i, '=s240-c-rw');
                        } else {
                            optTh = rawTh;
                            isExtThumb = true;
                        }
                    } else if (ytInfo?.id) {
                        rawTh = `https://i.ytimg.com/vi/${ytInfo.id}/hqdefault.jpg`;
                        optTh = `https://i.ytimg.com/vi_webp/${ytInfo.id}/hqdefault.webp`;
                        isExtThumb = true;
                    }

                    let mobThumbHtml = '';
                    if (optTh) {
                        const safeOptTh = optTh.replace(/"/g, '&quot;');
                        const safeRawTh = rawTh.replace(/"/g, '&quot;');
                        const extCls = isExtThumb ? ' class="is-ext-thumb"' : '';
                        mobThumbHtml =
                            `<div class="mobile-index-thumbnail">` +
                              `<a class="mobile-thumb-link" href="#${domId}" tabindex="-1">` +
                                `<div class="Image">` +
                                  `<img${extCls} src="${safeOptTh}" data-fb="${safeRawTh}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;if(this.dataset.fb&&this.src!==this.dataset.fb)this.src=this.dataset.fb;">` +
                                `</div>` +
                              `</a>` +
                            `</div>`;
                    }

                 const extractPlainParent = (htmlStr) => {
                        if (!htmlStr) return '';
                        const tpl = this._balTpl || (this._balTpl = document.createElement('template'));
                        tpl.innerHTML = htmlStr
                            .replace(/\[READ_MORE\]/g, ' ')
                            .replace(/<(?:br|\/p|\/div|\/li)\b[^>]*>/gi, ' ');
                        const txt = (tpl.content.textContent || '').replace(/\s+/g, ' ').trim();
                        tpl.innerHTML = '';
                        return txt;
                    };
                    const leadPlainTxt = hasMore ? extractPlainParent(firstPart) : '';
                    const plainParentTxt = leadPlainTxt || extractPlainParent(safeContent);

                    const isLongMobTxt = plainParentTxt.length > 145;
                    let mobSnipTxt = plainParentTxt;
                    if (isLongMobTxt) {
                        let cut = plainParentTxt.lastIndexOf(' ', 136);
                        if (cut < 90) cut = 136;
                        mobSnipTxt = plainParentTxt.slice(0, cut).trim() + '…';
                    } else if (hasMore && !leadPlainTxt && mobSnipTxt) {
                        let cut = mobSnipTxt.lastIndexOf(' ', 90);
                        if (cut < 45) cut = Math.min(90, mobSnipTxt.length);
                        mobSnipTxt = mobSnipTxt.slice(0, cut).trim() + '…';
                    }

                    const hasMobMedia = Boolean(fbPost.imageUrl || ytInfo);
                    const hasRichMobHtml = /<(?:a|ul|ol|table|blockquote)\b/i.test(safeContent);
                    const needsMobDrawer = Boolean(hasMobMedia || hasMore || isLongMobTxt || hasRichMobHtml);

                    const mobFullImgHtml = fbPost.imageUrl
                        ? `<a href="${fbPost.imageUrl}" class="parent-post-img"><img src="${DRAWER_PARK_GIF}" data-drawer-src="${inlineImgUrl}" decoding="async" alt=""></a>`
                        : '';
                    const fullMobBodyHtml = hasMore
                        ? `${firstPart}<div style="margin-top: 12px;">${secondPart}</div>`
                        : firstPart;

                    fbEl.innerHTML = `
                      <div class="date-header"><span>${dateStr}</span></div>
                      <div class="mobile-post-outer parent-post article-processed${hasMobMedia ? ' has-fetched-media' : ''}" data-firebase-id="${fbPost.id}">
                     <div class="mp-parent-head">
                          <span class="mp-parent-badge">👨‍👩‍👧‍👦 Η Φωνή σου!</span>
                          ${String(fbPost.author || '').trim() ? `<span class="mp-parent-author">Από: ${this.escapeHTML(String(fbPost.author).trim())}</span>` : ''}
                        </div>
                        <h3 class="mobile-index-title entry-title">
                          <a href="#${domId}">${this.escapeHTML(fbPost.title || 'Άρθρο Γονέα')}</a>
                        </h3>
                      <div class="mobile-index-contents">
                          ${mobThumbHtml}
                          <div class="post-body entry-content summary-wrapper">
                            ${needsMobDrawer
                              ? `${mobSnipTxt ? `<div class="mobile-snippet-text">${this.escapeHTML(mobSnipTxt)}</div>` : ''}` +
                                `<div class="fetched-content-wrapper local-content-wrapper" style="display:none;">` +
                                  `<div class="fetched-content-inner">` +
                                    `<div class="scrollable-article-area">` +
                                      `${mobFullImgHtml}` +
                                      `${ytHtml}` +
                                      `<div class="mp-parent-fulltext">${fullMobBodyHtml}</div>` +
                                    `</div>` +
                                  `</div>` +
                                `</div>` +
                                `${shareBarHtml.replace('parent-post-share', 'parent-post-share is-mob-drawer-share')}` +
                                `<div class="custom-read-more local-read-more">${CONFIG.LABELS.READ_MORE}</div>`
                              : `<div class="mobile-snippet-text" style="display:block !important;-webkit-line-clamp:unset !important;max-height:none !important;overflow:visible !important;">${firstPart}</div>`
                            }
                          </div>
                        </div>
                        <div style="clear: both;"></div>
                        ${!needsMobDrawer ? shareBarHtml : ''}
                      </div>
                    `;
                } else {
                    fbEl.innerHTML = `
                      <h2 class="date-header"><span>${dateStr}</span></h2>
                      <div class="date-posts">
                        <div class="post-outer parent-post article-processed" data-firebase-id="${fbPost.id}">
                         <div class="post hentry uncustomized-post-template" style="border-left: 5px solid #1e6cff !important; padding: 20px; background: rgba(30,108,255,0.02); border-radius: 12px; box-shadow: 0 5px 15px rgba(0,0,0,0.05); margin-bottom: 25px;">
                       <h3 class="post-title entry-title" style="margin-bottom: 10px; color: #1e6cff;">
                              <span style="font-weight:bold;">👨‍👩‍👧‍👦 ${this.escapeHTML(fbPost.title)}</span>
                            </h3>
                           <div class="post-header" style="margin-bottom: 10px;">
                              <div class="post-header-line-1" style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px;">
                                  ${String(fbPost.author || '').trim() ? `<span class="post-author" style="color: #555; font-weight: bold; font-size: 13px;">Από: ${this.escapeHTML(String(fbPost.author).trim())}</span>` : ''}
                                  <span class="post-labels">
                                    <span style="background: rgba(30,108,255,0.1); color: #1e6cff; padding: 4px 10px; border-radius: 12px; font-size: 12px; font-weight: bold; display: inline-block;">Η Φωνή σου!</span>
                                  </span>
                              </div>
                            </div>
                         <div class="post-body entry-content summary-wrapper" style="margin-top: 15px; font-size: 110%; line-height: 1.5;">
                                ${imgHtml}
                                ${ytHtml}
                                <div style="margin:0; word-break: break-word; overflow-wrap: anywhere;">${firstPart}</div>
                                ${hasMore ? `
                                <div class="fetched-content-wrapper local-content-wrapper" style="display:none;">
                                    <div class="fetched-content-inner">
                                        <div class="scrollable-article-area">
                                            <div style="margin-top: 15px; padding-top: 15px; border-top: 1px dashed #ddd; word-break: break-word; overflow-wrap: anywhere;">${secondPart}</div>
                                        </div>
                                    </div>
                                </div>
                                ` : ''}
                                ${shareBarHtml}
                                ${hasMore ? `<div class="custom-read-more local-read-more">${CONFIG.LABELS.READ_MORE}</div>` : ''}
                            </div>
                            <div style="clear: both;"></div>
                          </div>
                        </div>
                      </div>
                    `;
                }

           upgradeYoutubeIframes(fbEl);
            tagEmojiListItems(fbEl);
           const isOutOfOrderHash = Boolean(isHashTarget && fbPost.timestamp < oldestTime && hasOlderLink);
                if (isOutOfOrderHash) {
                    fbEl.dataset.fbOutoforder = '1';
                    window._fbHashHoldActive = true;
                    window._armFbHashHold?.();
                }

                let inserted = false;
                for (let i = 0; i < visibleBloggerPosts.length; i++) {
                    const bPost = visibleBloggerPosts[i];
                    const bpTime = postTimes[i] || 0;
                    if (fbPost.timestamp > bpTime) {
                        bPost.parentNode.insertBefore(fbEl, bPost);
                        inserted = true; break;
                    }
                }
                if (!inserted) {
                    const firstOut = !isOutOfOrderHash ? blogContainer.querySelector('.fb-injected[data-fb-outoforder="1"]') : null;
                    const sentinel = document.getElementById('infinite-scroll-sentinel');
                    const pager = document.querySelector('.blog-pager');
                    if (firstOut) firstOut.parentNode.insertBefore(fbEl, firstOut);
                    else if (sentinel) sentinel.parentNode.insertBefore(fbEl, sentinel);
                  else if (pager) pager.parentNode.insertBefore(fbEl, pager);
                    else blogContainer.appendChild(fbEl);
                }
                insertedFbNodes.push(fbEl);
                hasNewInsertions = true;
            });

       // Αν μπήκαν νέα άρθρα Firebase, βάζουμε Emojis & καθαρίζουμε τυχόν διπλές ημερομηνίες!
         if (hasNewInsertions) {
                if (insertedFbNodes.length) {
                    FeedbackEngine.scan(insertedFbNodes);
                    window._StoryFrame?.scanFeedReadBars?.(insertedFbNodes);
                }
                window._dedupeBlogDateHeaders?.(blogContainer);
             if (!this._hashScrolled && window.location.hash.startsWith('#fb-post-') && window._parentNavInFlight !== window.location.hash) {
                    const targetId = window.location.hash.slice(1);
                    if (document.getElementById(targetId)) {
                        this._hashScrolled = true;
                        runAfterIntro(() => {
                            setTimeout(() => {
                                const el = document.getElementById(targetId);
                                if (!el) return;
                             if (el.offsetParent === null && document.body.classList.contains('mob-gadgets-hidden')) {
                                    document.getElementById('mob-gadgets-switch-btn')?.click();
                                }
                                this.expandIfCollapsed(el);
                                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                setTimeout(() => {
                                    if (!el.isConnected) return;
                                    const r = el.getBoundingClientRect();
                                    if (Math.abs(r.top) > 120) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                }, 480);
                            }, 120);
                        });
                    }
                }
            }
        }
    }
 window._dedupeBlogDateHeaders = (rootEl) => {
        const root = rootEl || document.querySelector('.widget.Blog') || document.getElementById('Blog1');
        if (!root) return;
        let prevNorm = '';
        root.querySelectorAll('.date-header').forEach(hdr => {
            const curNorm = String(hdr.textContent || '')
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[^\p{L}\p{N}]+/gu, ' ')
                .trim()
                .replace(/^(?:κυριακη|δευτερα|τριτη|τεταρτη|πεμπτη|παρασκευη|σαββατο)\s+/u, '')
                .replace(/^0+(?=\d)/, '');
            if (!curNorm) return;
            if (curNorm === prevNorm) {
                if (hdr.dataset.dupDate !== '1') {
                    hdr.dataset.dupDate = '1';
                    hdr.style.setProperty('display', 'none', 'important');
                }
            } else {
                prevNorm = curNorm;
                if (hdr.dataset.dupDate === '1') {
                    delete hdr.dataset.dupDate;
                    hdr.style.removeProperty('display');
                }
            }
        });
  };

// Αυτόματο Παρκάρισμα Εικόνων σε Βαθύ Infinite Scroll (0.00px CLS, 0 κόστος σε απλές σελίδες <= 8 άρθρων)
  // Αυτόματο Παρκάρισμα Εικόνων σε Βαθύ Infinite Scroll & Μεγάλα Φωτορεπορτάζ (>12 φωτό, 0.00px CLS)
  const PostRamParker = (() => {
        const PARK_GIF = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
        let obs = null;
        let singleImgObs = null;
        let globalsBound = false;
        let trackedCount = 0;
        let lastVw = window.innerWidth || 0;

        const unlockImgBox = (img) => {
            if (!('parkHadW' in img.dataset)) return;
            if (img.dataset.parkHadW) img.style.setProperty('width', img.dataset.parkHadW, img.dataset.parkHadWPr || '');
            else img.style.removeProperty('width');
            if (img.dataset.parkHadH) img.style.setProperty('height', img.dataset.parkHadH, img.dataset.parkHadHPr || '');
            else img.style.removeProperty('height');
            delete img.dataset.parkHadW;
            delete img.dataset.parkHadWPr;
            delete img.dataset.parkHadH;
            delete img.dataset.parkHadHPr;
        };

        const restoreSingleImg = (img, forceUnlock = false) => {
            if (img._parkTimer) { clearTimeout(img._parkTimer); img._parkTimer = null; }
            if (!img.dataset.parkedSrc) return;
            const real = img.dataset.parkedSrc;
            delete img.dataset.parkedSrc;
            img.decoding = 'async';
            img.src = real;
            if (forceUnlock || (img.complete && img.naturalWidth > 1)) {
                unlockImgBox(img);
            } else {
                const done = () => unlockImgBox(img);
                img.addEventListener('load', done, { once: true });
                img.addEventListener('error', done, { once: true });
            }
        };

        const lockAndParkImg = (img) => {
            if (img.dataset.parkedSrc || !img.complete || img.naturalWidth < 64) return;
            if (img.closest('.fetched-content-wrapper, .yt-lite-player, #premium-lib-container, .pieria-mini-lib-widget, #school-album')) return;
            const curSrc = img.getAttribute('src') || '';
            if (!curSrc || curSrc.startsWith('data:')) return;
            const w = Math.round(img.offsetWidth);
            const h = Math.round(img.offsetHeight);
            if (w < 32 || h < 32) return;

            img.dataset.parkHadW = img.style.getPropertyValue('width');
            img.dataset.parkHadWPr = img.style.getPropertyPriority('width');
            img.dataset.parkHadH = img.style.getPropertyValue('height');
            img.dataset.parkHadHPr = img.style.getPropertyPriority('height');
            img.style.setProperty('width', `${w}px`, 'important');
            img.style.setProperty('height', `${h}px`, 'important');
            img.dataset.parkedSrc = curSrc;
            img.removeAttribute('srcset');
            img.src = PARK_GIF;
        };

        const restorePostImages = (root, forceUnlock = false) => {
            if (root._parkTimer) { clearTimeout(root._parkTimer); root._parkTimer = null; }
            root.querySelectorAll?.('img[data-parked-src]').forEach(img => restoreSingleImg(img, forceUnlock));
        };

        const bindGlobalRestore = () => {
            if (globalsBound) return;
            globalsBound = true;
            window.addEventListener('beforeprint', () => restorePostImages(document, true));
            window.addEventListener('resize', Utils.debounce(() => {
                const nw = window.innerWidth || 0;
                if (Math.abs(nw - lastVw) > 24) {
                    lastVw = nw;
                    restorePostImages(document, true);
                }
            }, 250), { passive: true });
        };

        const parkSingleArticleImg = (img) => {
            img._parkTimer = null;
            if (window._isNavLeaving?.()) return;
            if (document.body.classList.contains('lb-active') || _isPageScrollingNow || performance.now() < _fastScrollingUntil) {
                img._parkTimer = setTimeout(() => parkSingleArticleImg(img), 260);
                return;
            }
            const vh = window.innerHeight || document.documentElement.clientHeight;
            const r = img.getBoundingClientRect();
            if (r.bottom > -1500 && r.top < vh + 1500) return;

            const sched = window.requestIdleCallback || ((cb) => setTimeout(cb, 80));
            sched(() => {
                if (!img.isConnected || document.body.classList.contains('lb-active')) return;
                const rNow = img.getBoundingClientRect();
                const vhNow = window.innerHeight || document.documentElement.clientHeight;
                if (rNow.bottom > -1400 && rNow.top < vhNow + 1400) return;
                lockAndParkImg(img);
            });
        };

        const scanSingleLongArticle = () => {
            if (singleImgObs || !('IntersectionObserver' in window)) return;
            const imgs = Array.from(document.querySelectorAll('#Blog1 .post-body img, #Blog1 .entry-content img')).filter(img =>
                !img.closest('#Header1, #recent-slider, .yt-lite-player, #premium-lib-container, .pieria-mini-lib-widget, #school-album, .post-footer, [data-no-lightbox]')
            );
            if (imgs.length <= 12) return;
            bindGlobalRestore();
            singleImgObs = new IntersectionObserver((entries) => {
                entries.forEach(en => {
                    const img = en.target;
                    if (en.isIntersecting) {
                        restoreSingleImg(img);
                    } else if (!img._parkTimer) {
                        img._parkTimer = setTimeout(() => parkSingleArticleImg(img), 320);
                    }
                });
            }, { rootMargin: '1600px 0px 1600px 0px' });
            imgs.forEach(img => singleImgObs.observe(img));
        };

        const parkPostImages = (post) => {
            post._parkTimer = null;
            if (trackedCount <= 8 || window.innerWidth <= 768 || window._isNavLeaving?.()) return;
            if (post.classList.contains('is-expanded') || document.body.classList.contains('lb-active')) return;
            if (_isPageScrollingNow || performance.now() < _fastScrollingUntil) {
                post._parkTimer = setTimeout(() => parkPostImages(post), 240);
                return;
            }
            const vh = window.innerHeight || document.documentElement.clientHeight;
            const pr = post.getBoundingClientRect();
            if (pr.bottom > -2100 && pr.top < vh + 2100) return;

            const sched = window.requestIdleCallback || ((cb) => setTimeout(cb, 80));
            sched(() => {
                if (post.classList.contains('is-expanded') || document.body.classList.contains('lb-active')) return;
                const rNow = post.getBoundingClientRect();
                const vhNow = window.innerHeight || document.documentElement.clientHeight;
                if (rNow.bottom > -2000 && rNow.top < vhNow + 2000) return;
                post.querySelectorAll('.post-body img, .entry-content img').forEach(lockAndParkImg);
            });
        };

        const ensureObserver = () => {
            if (obs || !('IntersectionObserver' in window)) return;
            bindGlobalRestore();
            obs = new IntersectionObserver((entries) => {
                entries.forEach(en => {
                    const post = en.target;
                    if (en.isIntersecting) {
                        restorePostImages(post);
                    } else if (trackedCount > 8 && !post._parkTimer) {
                        post._parkTimer = setTimeout(() => parkPostImages(post), 320);
                    }
                });
            }, { rootMargin: '2400px 0px 2400px 0px' });
        };

     return {
            scan: (roots = null) => {
                const curDocP = window._initDocPath || window.location.pathname || '';
                if (curDocP.toLowerCase().endsWith('.html') && !/_archive\.html$/i.test(curDocP)) {
                    scanSingleLongArticle();
                    return;
                }
                if (window.innerWidth <= 768 || document.body?.classList.contains('mobile')) return;
                ensureObserver();
                if (!obs) return;
                Utils.getTopArticles(roots).forEach(post => {
                    if (post.dataset.ramWatched === '1' || post.classList.contains('mobile-post-outer')) return;
                    post.dataset.ramWatched = '1';
                    trackedCount++;
                    obs.observe(post);
                });
            }
   };
  })();

  const StoryFrameEngine = (() => {
        const EXCLUDED_POSTS = new Set([
            '/2026/05/11.html',
            '/2026/12/2-2.html',
            '/2025/10/blog-post_15.html',
            '/2025/10/blog-post_9.html',
            '/2026/04/23.html'
        ]);

     const ADVISORY_CHAIN = [
            ['/p/10_19.html', '10 Συμβουλές για τα «πρωτάκια»'],
            ['/p/blog-page_19.html', 'Αγάπη για το σχολείο… και στο σπίτι!'],
            ['/p/blog-page_29.html', 'Τρόποι να αγαπήσουν το διάβασμα'],
            ['/p/blog-page_20.html', 'Οργάνωση μελέτης του παιδιού'],
            ['/p/blog-page_64.html', 'Διάβασμα στο σπίτι'],
            ['/p/blog-page_56.html', 'Δραστηριότητες μαθησιακών δεξιοτήτων'],
            ['/p/blog-page_41.html', 'Ενθάρρυνση δημιουργικότητας παιδιών'],
            ['/p/blog-page_83.html', 'Η σημασία του παιχνιδιού'],
            ['/p/blog-page_13.html', 'Αυτόνομα και ανεξάρτητα παιδιά'],
            ['/p/10.html', '10 τρόποι για αυτοεκτίμηση'],
            ['/p/blog-page_43.html', 'Συναισθηματική ανάπτυξη'],
            ['/p/blog-page_32.html', 'Παιδικές φοβίες'],
            ['/p/blog-page_86.html', 'Το παιδί μου θυμώνει;'],
            ['/p/blog-page_98.html', 'Το παιδί μου αντιμιλά'],
            ['/p/blog-page_8.html', 'Όρια, όχι φράκτες'],
            ['/p/blog-page_1.html', 'Αόρατος Γονιός'],
            ['/p/blog-page_71.html', 'Γράμμα παιδιού προς τους γονείς'],
            ['/p/bullying.html', 'Σχολικός Εκφοβισμός'],
            ['/p/blog-page.html', 'Χρήση οθονών'],
            ['/p/blog-page_85.html', 'Σωστές διατροφικές συνήθειες'],
            ['/p/blog-page_59.html', 'Προστασία & σεισμοί']
        ];
        const ALLOWED_STATIC_PAGES = new Set(ADVISORY_CHAIN.map(x => x[0]));

const CUSTOM_CANVAS_SEL = '[data-smart-preview], [data-no-story-frame], .smart-widget, #pschCampusRoot, #rima-container, #premium-lib-container, #syllogos-hub, #dp-rules-part1, #dp-rules-part2, #psch-sched, #quantum-post-studio, .edy-container, #wall-root, .docs-center-wrapper, .enroll-safe-wrapper, #bento-v2, .contact-modern-wrapper, .school-404-card';
        const FORBIDDEN_MEDIA_SEL = 'iframe, video, audio, button, input, select, textarea, form, svg, canvas, details, .yt-lite-box, .yt-lite-player, .post-table-frame, table:not(.tr-caption-container)';
        const SKIP_BLOCK_SEL = 'script, style, noscript, ul, ol, blockquote, .smart-feedback-container, .custom-read-more, .fetched-content-wrapper, .drawer-share-bar, .parent-post-share, .story-bridges-box, .story-polaroid-stage, .story-polaroid-grid, .ai-page-helper-wrap, .campus-ctx-wrap, [data-no-lightbox], [data-no-polaroid]';
        const MONTHS_GR = ['Ιαν', 'Φεβ', 'Μαρ', 'Απρ', 'Μαΐ', 'Ιουν', 'Ιουλ', 'Αυγ', 'Σεπ', 'Οκτ', 'Νοε', 'Δεκ'];
        const CREST_SVG = '<svg class="story-school-crest" viewBox="0 0 28 28" aria-hidden="true"><path d="M14 2L4 6v7.5C4 20 8.3 24.8 14 26.5 19.7 24.8 24 20 24 13.5V6L14 2z" fill="#fdf6e3" stroke="#b58942" stroke-width="1.7"/><circle cx="14" cy="10.2" r="3" fill="#f3be4f"/><path d="M7.5 19.5c2.2-.8 4.5-.4 6.5.8 2-1.2 4.3-1.6 6.5-.8v-5.8c-2.2-.7-4.5-.3-6.5.9-2-1.2-4.3-1.6-6.5-.9v5.8z" fill="#5b8db8" stroke="#34597a" stroke-width="1.1" stroke-linejoin="round"/></svg>';
        const LEAF_L_SVG = '<svg class="story-bridges-leaf" viewBox="0 0 28 14" aria-hidden="true"><path d="M26 7H6M13 7c-2-3.5-6-4-9-2 1.5 3 5 4 9 2zm7 0c-1.5-3-4.8-3.6-7.5-1.8 1.2 2.6 4.2 3.3 7.5 1.8z" fill="#8fb085" stroke="#5d7855" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        const LEAF_R_SVG = '<svg class="story-bridges-leaf is-right" viewBox="0 0 28 14" aria-hidden="true"><path d="M26 7H6M13 7c-2-3.5-6-4-9-2 1.5 3 5 4 9 2zm7 0c-1.5-3-4.8-3.6-7.5-1.8 1.2 2.6 4.2 3.3 7.5 1.8z" fill="#8fb085" stroke="#5d7855" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        const IC_VIBER_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C6.8 3 3 6.4 3 10.8c0 2.4 1.2 4.5 3.2 5.9V21l3.7-2.1c.7.2 1.4.2 2.1.2 5.2 0 9-3.4 9-7.8S17.2 3 12 3z" fill="#7c52b8"/><path d="M15.4 14.6c-.5.4-1.1.7-1.7.5-1.9-.6-3.7-2.3-4.4-4.2-.2-.6.1-1.2.5-1.7.3-.3.7-.3 1 0l.8.9c.2.2.2.6 0 .8l-.4.5c.4.9 1.1 1.6 2 2l.5-.4c.2-.2.6-.2.8 0l.9.8c.3.3.3.7 0 .8z" fill="#ffffff"/></svg>';
        const IC_ARCHIVE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="15" rx="3" fill="#6aa57a" stroke="#2d633b" stroke-width="1.4"/><path d="M3 9.5h18" stroke="#ffffff" stroke-width="1.4"/><path d="M12 11.6l1.1 2.2 2.4.3-1.7 1.7.4 2.4-2.2-1.2-2.2 1.2.4-2.4-1.7-1.7 2.4-.3z" fill="#fde68a"/></svg>';
        const IC_BOOK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 6.5C6.3 5.4 9.3 5.8 12 7.4c2.7-1.6 5.7-2 8.5-.9v11.8c-2.8-1-5.8-.6-8.5.9-2.7-1.5-5.7-1.9-8.5-.9V6.5z" fill="#f7d08a" stroke="#8c5319" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 7.4v11.8" stroke="#8c5319" stroke-width="1.3"/></svg>';
        const IC_SCHOOL_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5L12 4l8 6.5V20H4v-9.5z" fill="#f6d89e" stroke="#355c7d" stroke-width="1.4" stroke-linejoin="round"/><path d="M2.5 11L12 3.5 21.5 11" fill="none" stroke="#c85a48" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><rect x="10" y="14" width="4" height="6" rx="1" fill="#6fa3d2" stroke="#355c7d" stroke-width="1.2"/></svg>';
        const IC_COMPASS_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="#e0f2fe" stroke="#2b5b84" stroke-width="1.4"/><polygon points="15.8,8.2 13.4,13.4 8.2,15.8 10.6,10.6" fill="#f59e0b" stroke="#2b5b84" stroke-width="1.1" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.3" fill="#ffffff"/></svg>';

      const CAN_STORY_TTS = ('SpeechSynthesisUtterance' in window) && ('speechSynthesis' in window);
        if (CAN_STORY_TTS) {
            document.addEventListener('pointerdown', (e) => {
                if (e.target.closest?.('.story-tts-pill')) {
                    try { window.speechSynthesis.getVoices(); } catch (err) {}
                }
            }, { passive: true });
          document.addEventListener('click', (e) => {
                const pill = e.target.closest?.('.story-tts-pill');
                if (!pill) return;
                e.preventDefault();
                e.stopImmediatePropagation();
                if (navigator.vibrate) navigator.vibrate(10);
                if (window._toggleCardTts) {
                    window._toggleCardTts(pill);
                } else {
                    const a11yTtsBtn = document.getElementById('a11y-btn-tts');
                    if (a11yTtsBtn) {
                        window._forceFullArticleTts = true;
                        a11yTtsBtn.click();
                    }
                }
            });
        }
    const hasVisibleText = (s) => /[^\s\u200B-\u200D\uFEFF]/.test(s || '');
        const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        const hasM1 = () => /(?:^|[?&])m=1(?:&|$)/.test(window._initDocSearch || window.location.search);
        const withM1 = (url) => {
            if (!hasM1()) return url;
            try {
                const u = new URL(url, window.location.origin);
                if (u.hostname === window.location.hostname && !u.searchParams.has('m')) {
                    u.searchParams.set('m', '1');
                    return u.toString();
                }
            } catch (e) {}
            return url;
        };

        const toCleanCanonical = (rawUrl) => {
            try {
                const u = new URL(rawUrl || window.location.href, window.location.origin);
                ['m', 'push', 'from', 'uid'].forEach(p => u.searchParams.delete(p));
                u.hash = '';
                return u.toString();
            } catch (e) {
                return rawUrl || window.location.href;
            }
        };

        const normPath = (rawUrl) => {
            try {
                const u = new URL(rawUrl, window.location.origin);
                if (u.hostname !== window.location.hostname && !/(?:^|\.)dimperist\.blogspot\./i.test(u.hostname)) return '';
                let p = u.pathname;
                try { p = decodeURIComponent(p); } catch (e) {}
                return (p.replace(/\/+$/, '') || '/').toLowerCase();
            } catch (e) {
                return '';
            }
        };

        const classifyUrl = (rawUrl) => {
            const p = normPath(rawUrl);
            if (!p) return null;
            if (ALLOWED_STATIC_PAGES.has(p)) return { path: p, isAdvisory: true };
            if (/^\/\d{4}\/\d{2}\/[^/]+\.html$/i.test(p) && !EXCLUDED_POSTS.has(p)) {
                return { path: p, isAdvisory: false };
            }
            return null;
        };

        const resolveCardEl = (node) => {
            if (!node) return null;
            return node.classList?.contains('post-outer') ? (node.querySelector('.post') || node) : node;
        };

        const detectThemeFromLabels = (labels) => {
            if (!labels.length) return '';
            const joined = labels.map(l => l.name)
                .join(' ')
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/ς/g, 'σ');
            if (/συλλογ|γονε|γιορτ|χριστουγεν|αποκρι|πασχ|θεατρ|μουσικ|πολιτισ|εικαστικ/.test(joined)) return 'rose';
            if (/εκδρομ|επισκεψ|αθλη|κολυμβ|ταξιδ|διαστημ|γεωγραφ|φυσικ|ρομποτ|erasmus|ευρωπ/.test(joined)) return 'sky';
            if (/δρασ|περιβαλ|κηπο|οικολογ|φυτ|δεντρ|ανακυκλ|εργαστηρ|δεξιοτ/.test(joined)) return 'nature';
            return '';
        };

        const extractPostDate = (cardEl, doc = null) => {
            const abbr = cardEl?.querySelector('abbr.published[title]') || doc?.querySelector('#Blog1 abbr.published[title]');
            const iso = abbr?.getAttribute('title') || '';
            if (iso) {
                const d = new Date(iso);
                if (!isNaN(d.getTime())) return `${d.getDate()} ${MONTHS_GR[d.getMonth()]} ${d.getFullYear()}`;
            }
            const hdr = cardEl?.closest('.date-outer')?.querySelector('.date-header') || doc?.querySelector('#Blog1 .date-header');
            return hdr ? hdr.textContent.replace(/\s+/g, ' ').trim() : '';
        };

        const extractPostLabels = (cardEl, targetPath, doc = null, extraLabels = null) => {
            const out = [];
            const seen = new Set();
            const tagNodes = cardEl?.querySelectorAll('.post-labels a[rel="tag"]') || [];
            const srcNodes = tagNodes.length ? tagNodes : (doc?.querySelectorAll('#Blog1 .post-labels a[rel="tag"]') || []);
            srcNodes.forEach(a => {
                const name = (a.textContent || '').replace(/\s+/g, ' ').trim();
                if (!name || seen.has(name)) return;
                seen.add(name);
                out.push({ name, href: withM1(a.href) });
            });
            if (!out.length && Array.isArray(extraLabels) && extraLabels.length) {
                extraLabels.forEach(raw => {
                    const clean = String(raw || '').replace(/\s+/g, ' ').trim();
                    if (!clean || seen.has(clean)) return;
                    seen.add(clean);
                    out.push({ name: clean, href: withM1(`/search/label/${encodeURIComponent(clean)}`) });
                });
            }
            if (!out.length && targetPath && window.SharedBlogData?.peekCachedPostsSummary) {
                const cached = window.SharedBlogData.peekCachedPostsSummary();
                const hit = Array.isArray(cached) ? cached.find(it => normPath(it[2]) === targetPath) : null;
                if (hit?.[4]) {
                    hit[4].split('|').filter(Boolean).forEach(name => {
                        const clean = name.trim();
                        if (!clean || seen.has(clean)) return;
                        seen.add(clean);
                        out.push({ name: clean, href: withM1(`/search/label/${encodeURIComponent(clean)}`) });
                    });
                }
            }
            return out;
        };

   const PURE_APP_PATHS = new Set([
            '/p/body-margin-0-background-color-000.html',
            '/p/pschcampusroot-pschcampusroot-box.html',
            '/p/blog-page_22.html',
            '/p/blog-page_93.html',
            '/p/blog-page_01.html',
            '/p/blog-page_597.html'
        ]);
        const PURE_APP_SEL = '#pschCampusRoot, #rima-container, #premium-lib-container, #quantum-post-studio, #p-content, #wall-root, .school-404-card';
        const SKIP_WORD_COUNT_SEL = 'script, style, noscript, iframe, svg, button, input, select, textarea, canvas, audio, video, abbr.published, [data-toc-skip="1"], [role="dialog"], .modal, [hidden], [aria-hidden="true"], [data-no-tts], .story-head-meta, .story-read-bar, .story-bridges-box, .parent-post-share, .mp-parent-head, .campus-ctx-wrap, .smart-feedback-container, .custom-read-more, .post-footer, .drawer-share-bar, .yt-lite-box, .ai-page-helper-wrap';

        const countCleanWords = (root, extraSkipSel = '') => {
            if (!root) return 0;
            const skipSel = extraSkipSel ? `${SKIP_WORD_COUNT_SEL}, ${extraSkipSel}` : SKIP_WORD_COUNT_SEL;
            let count = 0;
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
                acceptNode: (node) => {
                    const p = node.parentElement;
                    return (!p || p.closest(skipSel)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
                }
            });
            while (walker.nextNode()) {
                const m = walker.currentNode.nodeValue?.match(/[\p{L}\p{N}]+/gu);
                if (m) count += m.length;
            }
            return count;
        };

       const countHtmlStringWords = (rawHtml) => {
            if (!rawHtml) return 0;
            const clean = String(rawHtml)
                .replace(/<script[\s\S]*?<\/script>/gi, ' ')
                .replace(/<style[\s\S]*?<\/style>/gi, ' ')
                .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
                .replace(/<[^>]+>/g, ' ')
                .replace(/\b(?:https?:\/\/|www\.)\S+/gi, ' σύνδεσμος ')
                .replace(/&(?:nbsp|#160|[a-z0-9#]+);/gi, ' ');
            const m = clean.match(/[\p{L}\p{N}]+/gu);
            return m ? m.length : 0;
        };

        const formatReadMins = (words) => {
            const mins = Math.max(1, Math.round(words / 180));
            return mins === 1 ? '1 λεπτό' : `${mins} λεπτά`;
        };

        const mountOrSyncReadBar = (cardEl, words, modeCls, beforeNode = null) => {
            if (!cardEl || !(words >= 8)) return null;
            let bar = cardEl.querySelector(`:scope > .story-read-bar.${modeCls}`);
            if (bar) {
                const tSpan = bar.querySelector('.stt-time');
                if (tSpan) {
                    const nextTxt = `⏱️ ${formatReadMins(words)}`;
                    if (tSpan.textContent !== nextTxt) tSpan.textContent = nextTxt;
                } else if (!CAN_STORY_TTS) {
                    const bSpan = bar.querySelector('.story-readtime-badge');
                    if (bSpan) bSpan.textContent = `⏱️ ${formatReadMins(words)}`;
                }
                return bar;
            }
            const pillHtml = buildReadTtsHtml(words, cardEl);
            if (!pillHtml) return null;
            bar = document.createElement('div');
            bar.className = `story-read-bar ${modeCls}`;
            bar.dataset.noPreview = '1';
            bar.dataset.noTts = '1';
            bar.innerHTML = pillHtml;
            if (beforeNode && beforeNode.parentNode === cardEl) cardEl.insertBefore(bar, beforeNode);
            else cardEl.appendChild(bar);
            return bar;
        };

      const buildReadTtsHtml = (words, cardEl = null) => {
            if (!(words >= 8)) return '';
            const mins = Math.max(1, Math.round(words / 180));
            const timeLbl = mins === 1 ? '1 λεπτό' : `${mins} λεπτά`;
            if (!CAN_STORY_TTS) return `<span class="story-readtime-badge">⏱️ ${timeLbl}</span>`;
            const active = Boolean(cardEl ? window._isCardTtsSpeaking?.(cardEl) : window._isSchoolTtsSpeaking);
            return `<button type="button" class="story-tts-pill${active ? ' is-speaking' : ''}" aria-pressed="${active}" title="Φωνητική ανάγνωση άρθρου">` +
                `<span class="stt-time">⏱️ ${timeLbl}</span>` +
                `<span class="stt-sep" aria-hidden="true">·</span>` +
                `<span class="stt-ic" aria-hidden="true">${active ? '⏹️' : '🔊'}</span>` +
                `<span class="stt-tx">${active ? 'Διακοπή' : 'Ακρόαση'}</span>` +
            `</button>`;
        };

        const buildHeadMetaEl = (cardEl, info, doc = null, extraLabels = null, words = 0, preLabels = null) => {
            const labels = preLabels || (info.isAdvisory ? [] : extractPostLabels(cardEl, info.path, doc, extraLabels));
            const dateStr = info.isAdvisory ? '' : extractPostDate(cardEl, doc);

            if (info.isAdvisory) {
                cardEl.dataset.storyTheme = 'advisory';
            } else {
                const theme = detectThemeFromLabels(labels);
                if (theme) cardEl.dataset.storyTheme = theme;
            }

            const metaParts = [];
            if (info.isAdvisory) {
                metaParts.push('Συμβουλευτική Γονέων');
            } else {
                if (dateStr) metaParts.push(dateStr);
                labels.slice(0, 2).forEach(l => metaParts.push(l.name));
            }

            const homeHref = esc(withM1('/'));
            let crumbsHtml = `<a href="${homeHref}">Αρχική</a>`;
            if (info.isAdvisory) {
                crumbsHtml += `<span aria-hidden="true">›</span><a href="${esc(withM1('/p/blog-page_89.html'))}">Άρθρα &amp; Συμβουλές</a>`;
            } else if (labels.length) {
                labels.slice(0, 2).forEach(l => {
                    crumbsHtml += `<span aria-hidden="true">›</span><a href="${esc(l.href)}">${esc(l.name)}</a>`;
                });
            } else {
                crumbsHtml += `<span aria-hidden="true">›</span><a href="${esc(withM1('/p/blog-page_94.html'))}">Σχολικές Δράσεις</a>`;
            }

        const metaTxtHtml = metaParts.length ? `<span class="story-meta-txt">${esc(metaParts.join(' • '))}</span>` : '';
            const ttsHtml = buildReadTtsHtml(words, cardEl);

            const wrap = document.createElement('div');
            wrap.className = 'story-head-meta';
            wrap.dataset.noPreview = '1';
            wrap.dataset.noTts = '1';
            wrap.innerHTML =
                `<div class="story-school-brand notranslate" translate="no">${CREST_SVG}<span>12/Θ ΔΗΜΟΤΙΚΟ ΣΧΟΛΕΙΟ ΠΕΡΙΣΤΑΣΗΣ</span></div>` +
                ((metaTxtHtml || ttsHtml) ? `<div class="story-meta-line">${metaTxtHtml}${ttsHtml}</div>` : '') +
                `<nav class="story-head-crumbs" aria-label="Διαδρομή σελίδας">${crumbsHtml}</nav>`;
            return wrap;
        };

        const buildParentHeadMetaEl = (cardEl, words = 0) => {
            const dateStr = extractPostDate(cardEl, null);
            const authNode = cardEl?.querySelector('.mp-parent-author, .post-author');
            const authStr = authNode ? authNode.textContent.replace(/\s+/g, ' ').trim() : '';
            const metaParts = ['Η Φωνή σου!'];
            if (authStr) metaParts.push(authStr);
            if (dateStr) metaParts.push(dateStr);

            const crumbsHtml =
                `<a href="${esc(withM1('/'))}">Αρχική</a>` +
                `<span aria-hidden="true">›</span>` +
                `<a href="${esc(withM1('/p/blog-page_01.html'))}">Η Φωνή σου!</a>`;

            const ttsHtml = buildReadTtsHtml(words, cardEl);
            const wrap = document.createElement('div');
            wrap.className = 'story-head-meta is-drawer-meta';
            wrap.dataset.noPreview = '1';
            wrap.dataset.noTts = '1';
            wrap.innerHTML =
                `<div class="story-school-brand notranslate" translate="no">${CREST_SVG}<span>12/Θ ΔΗΜΟΤΙΚΟ ΣΧΟΛΕΙΟ ΠΕΡΙΣΤΑΣΗΣ</span></div>` +
                `<div class="story-meta-line"><span class="story-meta-txt">${esc(metaParts.join(' • '))}</span>${ttsHtml}</div>` +
                `<nav class="story-head-crumbs" aria-label="Διαδρομή ανάρτησης">${crumbsHtml}</nav>`;
            return wrap;
        };

        const IC_SHARE_AUX_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 16.1c-.8 0-1.4.3-2 .8L8.9 12.7c.1-.2.1-.5.1-.7s0-.5-.1-.7L16 7.2c.5.5 1.2.8 2 .8 1.7 0 3-1.3 3-3s-1.3-3-3-3-3 1.3-3 3c0 .2 0 .5.1.7L8 9.8C7.5 9.3 6.8 9 6 9c-1.7 0-3 1.3-3 3s1.3 3 3 3c.8 0 1.5-.3 2-.8l7.1 4.2c-.1.2-.1.4-.1.6 0 1.6 1.3 2.9 2.9 2.9s2.9-1.3 2.9-2.9-1.3-2.9-2.8-2.9z" fill="currentColor"/></svg>';

        const normBridgeStr = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ').trim();
        const BROAD_BRIDGE_LBL_RE = /^(?:δρασει|ανακοινωσ|σχολικ|νεα|εκδηλωσ)/;
        const BRIDGE_STOP_WORDS = new Set(['σχολειο', 'σχολειου', 'δημοτικο', 'δημοτικου', 'περιστασης', 'περισταση', 'μαθητες', 'μαθητριες', 'παιδια', 'παιδιων', 'ταξη', 'ταξης', 'ταξεις', 'απο', 'στη', 'στην', 'στο', 'στον', 'στα', 'στους', 'στις', 'για', 'των', 'του', 'της', 'και', 'μας', 'με', 'σε', 'τα', 'το', 'οι', 'τη', 'την', 'τον']);

        const getBridgeStems = (txt) => {
            const words = normBridgeStr(txt).split(/[^\p{L}\p{N}]+/u);
            const out = new Set();
            for (let i = 0; i < words.length; i++) {
                const w = words[i];
                if (w.length < 4 || BRIDGE_STOP_WORDS.has(w) || /^\d+$/.test(w)) continue;
                out.add(w.length > 5 ? w.slice(0, 5) : w);
            }
            return out;
        };

     const toLocalBlogHref = (raw) => {
            try {
                const u = new URL(raw, window.location.origin);
                if (u.hostname === window.location.hostname) {
                    return withM1(u.pathname + u.search + u.hash);
                }
                if (/(?:^|\.)dimperist\.blogspot\./i.test(u.hostname) && window.location.hostname.includes('blogspot.')) {
                    return withM1(u.pathname + u.search + u.hash);
                }
            } catch (e) {}
            return withM1(raw);
        };
      const pickRelatedPost = (currentPath, cleanTitle, labels, tuples) => {
            if (!Array.isArray(tuples) || !tuples.length) return null;
            const selfIdx = tuples.findIndex(it => it && normPath(it[2]) === currentPath);
            let curLbls = (labels || []).map(l => normBridgeStr(l.name)).filter(Boolean);
            if (!curLbls.length && selfIdx >= 0 && tuples[selfIdx][4]) {
                curLbls = tuples[selfIdx][4].split('|').map(normBridgeStr).filter(Boolean);
            }
            const titleStems = getBridgeStems(cleanTitle);
            let best = null;
            let bestScore = -1;
            for (let i = 0; i < tuples.length; i++) {
                const it = tuples[i];
                if (!it || !it[2] || it[2] === '#') continue;
                const p = normPath(it[2]);
                if (!p || p === currentPath || p === '/2026/06/12.html') continue;

                let sc = 0;
                let hasSpecific = false;
                if (curLbls.length && it[4]) {
                    const cLbls = it[4].split('|');
                    for (let c = 0; c < cLbls.length; c++) {
                        const nl = normBridgeStr(cLbls[c]);
                        if (nl && curLbls.includes(nl)) {
                            if (BROAD_BRIDGE_LBL_RE.test(nl)) sc += 3;
                            else { sc += 14; hasSpecific = true; }
                        }
                    }
                }
                if (titleStems.size && it[1]) {
                    const cStems = getBridgeStems(it[1]);
                    let hits = 0;
                    cStems.forEach(st => { if (titleStems.has(st)) hits++; });
                    if (hits > 0) sc += Math.min(12, hits * 4);
                }

                sc += (selfIdx >= 0)
                    ? (i > selfIdx ? Math.max(0.2, 2.4 - (i - selfIdx) * 0.08) : Math.max(0.1, 1.8 - (selfIdx - i) * 0.08))
                    : Math.max(0.1, 2.2 - i * 0.04);

                if (sc > bestScore) {
                    bestScore = sc;
                    best = {
                        url: toLocalBlogHref(it[2]),
                        title: String(it[1] || '').replace(/\s+/g, ' ').trim() || 'Σχολική Ανάρτηση',
                        kicker: (hasSpecific || sc >= 7) ? 'ΣΧΕΤΙΚΗ ΑΝΑΡΤΗΣΗ' : 'ΔΙΑΒΑΣΤΕ ΕΠΙΣΗΣ'
                    };
                }
            }
            return best;
        };

        const buildBridgesEl = (rawUrl, rawTitle, info = null, labels = []) => {
            const cleanUrl = toCleanCanonical(rawUrl);
            const cleanTitle = (rawTitle || document.title || '12/Θ Δ.Σ. Περίστασης').replace(/\s+/g, ' ').trim();
            const viberHref = `viber://forward?text=${encodeURIComponent((cleanTitle ? cleanTitle + ' - ' : '') + cleanUrl)}`;
            const actionsHref = toLocalBlogHref('https://dimperist.blogspot.com/p/blog-page_94.html');
            const libHref = toLocalBlogHref('https://dimperist.blogspot.com/p/blog-page_22.html');

            const curPath = info?.path || normPath(rawUrl);
            let slot4 = null;
            let needsAsyncPost = false;

           if (info?.isAdvisory) {
                const idx = ADVISORY_CHAIN.findIndex(x => x[0] === curPath);
                const nextAdv = ADVISORY_CHAIN[(idx >= 0 ? idx + 1 : 0) % ADVISORY_CHAIN.length];
                slot4 = {
                    url: toLocalBlogHref(nextAdv[0]),
                    kicker: 'ΣΧΕΤΙΚΟΣ ΟΔΗΓΟΣ',
                    title: nextAdv[1],
                    icon: IC_COMPASS_SVG,
                    ext: false
                };
            } else {
                const cached = window.SharedBlogData?.peekCachedPostsSummary?.();
                let hit = cached ? pickRelatedPost(curPath, cleanTitle, labels, cached) : null;
                if (!hit && window._dimperFastBodyMap) {
                    const fmap = window._dimperFastBodyMap;
                    const fPaths = Object.keys(fmap);
                    if (fPaths.length >= 2) {
                        const fastTuples = fPaths.map(fp => {
                            const it = fmap[fp];
                            const decT = String(it?.title || '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
                            return ['', decT, fp, '', Array.isArray(it?.labels) ? it.labels.join('|') : '', ''];
                        });
                        hit = pickRelatedPost(curPath, cleanTitle, labels, fastTuples);
                        if (!hit || hit.kicker !== 'ΣΧΕΤΙΚΗ ΑΝΑΡΤΗΣΗ') needsAsyncPost = true;
                    }
                }
                if (hit) {
                    slot4 = { url: hit.url, kicker: hit.kicker, title: hit.title, icon: IC_COMPASS_SVG, ext: false };
                } else {
                    needsAsyncPost = true;
                    slot4 = {
                        url: 'https://sites.google.com/view/dimper',
                        kicker: "ΤΑΞΕΙΣ Α'–ΣΤ'",
                        title: 'Η Γειτονιά των Τάξεων',
                        icon: IC_SCHOOL_SVG,
                        ext: true
                    };
                }
            }

            const extAttrs = slot4.ext ? ' target="_blank" rel="noopener noreferrer"' : '';
            const box = document.createElement('div');
            box.className = 'story-bridges-box drawer-share-bar';
            box.dataset.noPreview = '1';
            box.dataset.noLightbox = '1';
            box.dataset.noTts = '1';
            box.innerHTML =
                `<div class="story-bridges-head">${LEAF_L_SVG}<span>ΣΥΝΕΧΕΙΑ ΕΞΕΡΕΥΝΗΣΗΣ</span>${LEAF_R_SVG}</div>` +
                `<div class="story-bridges-grid">` +
                    `<div class="story-bridge-split">` +
                        `<a class="story-bridge-btn is-viber" href="${esc(viberHref)}" data-mob-share="viber" data-no-mbg="1" data-title="${esc(cleanTitle)}" data-url="${esc(cleanUrl)}">` +
                            `<span class="story-bridge-ic" aria-hidden="true">${IC_VIBER_SVG}</span>` +
                            `<span class="story-bridge-tx">Κοινοποίηση στο Viber</span>` +
                        `</a>` +
                        `<button type="button" class="story-bridge-aux" data-mob-share="share" data-no-mbg="1" data-title="${esc(cleanTitle)}" data-url="${esc(cleanUrl)}" title="Κοινοποίηση ή Αντιγραφή συνδέσμου" aria-label="Κοινοποίηση ή Αντιγραφή συνδέσμου">${IC_SHARE_AUX_SVG}</button>` +
                    `</div>` +
                    `<a class="story-bridge-btn is-actions" href="${esc(actionsHref)}">` +
                        `<span class="story-bridge-ic" aria-hidden="true">${IC_ARCHIVE_SVG}</span>` +
                        `<span class="story-bridge-tx">Αρχείο Σχολικών Δράσεων</span>` +
                    `</a>` +
                    `<a class="story-bridge-btn is-library" href="${esc(libHref)}">` +
                        `<span class="story-bridge-ic" aria-hidden="true">${IC_BOOK_SVG}</span>` +
                        `<span class="story-bridge-tx">Βιβλιοθήκη &amp; e-Books</span>` +
                    `</a>` +
                    `<a class="story-bridge-btn is-classes" data-story-dyn-bridge="1" href="${esc(slot4.url)}" title="${esc(slot4.title)}"${extAttrs}>` +
                        `<span class="story-bridge-ic" aria-hidden="true">${slot4.icon}</span>` +
                        `<span class="story-bridge-tx is-dyn-tx">` +
                            `<span class="story-bridge-kicker">${esc(slot4.kicker)}</span>` +
                            `<span class="story-bridge-sub">${esc(slot4.title)}</span>` +
                        `</span>` +
                    `</a>` +
                `</div>`;

         if (needsAsyncPost && window.SharedBlogData?.getFirstPostsPage) {
                const loadRelatedBridge = () => {
                    if (!box.isConnected || window._isNavLeaving?.()) return;
                    window.SharedBlogData.getFirstPostsPage().then(p1 => {
                        const dynBtn = box.querySelector('[data-story-dyn-bridge="1"]');
                        if (!dynBtn || !dynBtn.isConnected || !p1?.items?.length || window._isNavLeaving?.()) return;
                        const hit = pickRelatedPost(curPath, cleanTitle, labels, p1.items);
                        if (!hit) return;
                        dynBtn.href = hit.url;
                        dynBtn.title = hit.title;
                        dynBtn.removeAttribute('target');
                        dynBtn.removeAttribute('rel');
                        const icEl = dynBtn.querySelector('.story-bridge-ic');
                        const kkEl = dynBtn.querySelector('.story-bridge-kicker');
                        const sbEl = dynBtn.querySelector('.story-bridge-sub');
                        if (icEl) icEl.innerHTML = IC_COMPASS_SVG;
                        if (kkEl) kkEl.textContent = hit.kicker;
                        if (sbEl) sbEl.textContent = hit.title;
                    }).catch(() => {});
                };
                setTimeout(() => {
                    if (!box.isConnected || window._isNavLeaving?.()) return;
                    if (typeof observeNearStable === 'function') observeNearStable(box, loadRelatedBridge, '350px');
                    else loadRelatedBridge();
                }, 0);
            }

            return box;
        };

        const isImgHref = (a) => {
            if (!a) return true;
            if (a.hasAttribute('imageanchor') || a.classList.contains('parent-post-img')) return true;
            const raw = (a.getAttribute('href') || '').trim();
            if (!raw || raw === '#') return true;
            return /(?:googleusercontent\.com|bp\.blogspot\.com|cloudinary\.com)/i.test(raw) ||
                /\.(?:jpe?g|png|gif|webp|avif|bmp)(?:[?#]|$)/i.test(raw);
        };

      const readImgDims = (img) => {
            if (!img) return { w: 0, h: 0 };
            if (img.complete && img.naturalWidth > 10 && img.naturalHeight > 10) {
                return { w: img.naturalWidth, h: img.naturalHeight };
            }
            const ow = parseInt(img.getAttribute('data-original-width') || '0', 10);
            const oh = parseInt(img.getAttribute('data-original-height') || '0', 10);
            if (ow > 10 && oh > 10) return { w: ow, h: oh };
            const rawW = (img.getAttribute('width') || '').trim();
            const rawH = (img.getAttribute('height') || '').trim();
            if (!rawW.endsWith('%') && !rawH.endsWith('%')) {
                const aw = parseInt(rawW || '0', 10);
                const ah = parseInt(rawH || '0', 10);
                if (aw > 10 && ah > 10) return { w: aw, h: ah };
            }
            return { w: 0, h: 0 };
        };

        const hasInlineFloat = (node) => {
            if (!node || node.nodeType !== 1) return false;
            const fl = (node.style?.cssFloat || node.style?.float || node.getAttribute('align') || '').toLowerCase();
            return fl === 'left' || fl === 'right';
        };

        const isSmallFloatedClipart = (holderEl, img) => {
            if (!img) return false;
            const link = img.closest('a');
            const floated = hasInlineFloat(img) || hasInlineFloat(holderEl) || Boolean(link && holderEl?.contains(link) && hasInlineFloat(link));
            if (!floated) return false;
            const sw = (img.style?.width?.endsWith('px')) ? parseInt(img.style.width, 10) : 0;
            const { w } = readImgDims(img);
            const knownW = sw || parseInt(img.getAttribute('width') || '0', 10) || w;
            return knownW > 0 && knownW <= 220;
        };

        const isValidStoryImg = (img) => {
            if (!img || img.closest('[data-no-lightbox], [data-no-polaroid], .yt-lite-player, .yt-lite-box')) return false;
            const src = img.dataset.origSrc || img.dataset.drawerSrc || img.dataset.parkedSrc || img.getAttribute('data-src') || img.getAttribute('src') || '';
            if (!src || (src.startsWith('data:') && !img.dataset.origSrc && !img.dataset.drawerSrc && !img.dataset.parkedSrc)) return false;
            if (/tracker|blank\.gif|resources\.blogblog\.com|img\/icon|creativecommons\.org|licensebuttons\.net/i.test(src)) return false;

            const urlDim = src.match(/(?:\/|=)[sw](\d+)(?:-[A-Za-z0-9_]+)*(?:\/|$|[?#])/i);
            if (urlDim && parseInt(urlDim[1], 10) > 0 && parseInt(urlDim[1], 10) < 120) return false;

            const aw = parseInt(img.getAttribute('data-original-width') || img.getAttribute('width') || '0', 10);
            const ah = parseInt(img.getAttribute('data-original-height') || img.getAttribute('height') || '0', 10);
            if ((aw > 0 && aw < 120) || (ah > 0 && ah < 120)) return false;

            const sw = parseInt(img.style?.width || '0', 10);
            const sh = parseInt(img.style?.height || '0', 10);
            if ((img.style?.width?.endsWith('px') && sw > 0 && sw < 120) || (img.style?.height?.endsWith('px') && sh > 0 && sh < 120)) return false;

            if (img.complete && img.naturalWidth > 1 && (img.naturalWidth < 120 || img.naturalHeight < 120)) return false;
            return true;
        };

        const extractPhotoUnits = (el) => {
            if (!el || el.nodeType !== 1 || el.matches(SKIP_BLOCK_SEL)) return null;
            const tag = el.tagName;

            if ((tag === 'TABLE' && el.classList.contains('tr-caption-container')) || tag === 'FIGURE') {
                const imgs = el.querySelectorAll('img');
                if (imgs.length !== 1 || !isValidStoryImg(imgs[0]) || isSmallFloatedClipart(el, imgs[0])) return null;
                const link = imgs[0].closest('a');
                if (link && el.contains(link) && !isImgHref(link)) return null;
                const capNode = el.querySelector('.tr-caption, figcaption');
                const caption = capNode ? capNode.textContent.replace(/\s+/g, ' ').trim() : '';
                let capFrag = null;
                if (caption && capNode?.querySelector('a[href], strong, b, em, i')) {
                    capFrag = document.createDocumentFragment();
                    capNode.childNodes.forEach(n => capFrag.appendChild(n.cloneNode(true)));
                }
                return [{ media: (link && el.contains(link)) ? link : imgs[0], img: imgs[0], caption, capFrag }];
            }

            if (tag === 'IMG') {
                if (!isValidStoryImg(el) || isSmallFloatedClipart(el, el)) return null;
                return [{ media: el, img: el, caption: '', capFrag: null }];
            }

            if (tag === 'A') {
                if (!isImgHref(el) || el.querySelector(FORBIDDEN_MEDIA_SEL)) return null;
                if (hasVisibleText(el.textContent)) return null;
                const imgs = Array.from(el.querySelectorAll('img'));
                if (!imgs.length || !imgs.every(isValidStoryImg)) return null;
                if (imgs.length === 1 && isSmallFloatedClipart(el, imgs[0])) return null;
                return imgs.length === 1
                    ? [{ media: el, img: imgs[0], caption: '', capFrag: null }]
                    : imgs.map(im => ({ media: im, img: im, caption: '', capFrag: null }));
            }

            if (tag === 'DIV' || tag === 'P' || tag === 'CENTER' || tag === 'SPAN') {
                if (el.querySelector(FORBIDDEN_MEDIA_SEL)) return null;
                if (el.querySelector('table.tr-caption-container, figure')) {
                    const subUnits = [];
                    for (let c = el.firstChild; c; c = c.nextSibling) {
                        if (c.nodeType === 3) {
                            if (hasVisibleText(c.nodeValue)) return null;
                            continue;
                        }
                        if (c.nodeType !== 1 || c.tagName === 'BR') continue;
                        if (c.tagName === 'DIV' && c.style?.clear === 'both' && !c.children.length && !hasVisibleText(c.textContent)) continue;
                        const u = extractPhotoUnits(c);
                        if (!u || !u.length) return null;
                        subUnits.push(...u);
                    }
                    return subUnits.length ? subUnits : null;
                }
                if (hasVisibleText(el.textContent)) return null;
                const imgs = Array.from(el.querySelectorAll('img'));
                if (!imgs.length || !imgs.every(isValidStoryImg)) return null;
                if (imgs.length === 1 && isSmallFloatedClipart(el, imgs[0])) return null;
                const links = Array.from(el.querySelectorAll('a[href]'));
                if (!links.every(isImgHref)) return null;
                return imgs.map(im => {
                    const a = im.closest('a');
                    const ownLink = (a && el.contains(a) && a.querySelectorAll('img').length === 1) ? a : null;
                    return { media: ownLink || im, img: im, caption: '', capFrag: null };
                });
            }

            return null;
        };

const isMidSentenceInlineMedia = (node) => {
            if (node.tagName !== 'IMG' && node.tagName !== 'A') return false;
            const touchesInlineText = (dir) => {
                let sib = dir < 0 ? node.previousSibling : node.nextSibling;
                while (sib) {
                    if (sib.nodeType === 3) {
                        if (hasVisibleText(sib.nodeValue)) return true;
                    } else if (sib.nodeType === 1) {
                        if (/^(?:BR|DIV|P|TABLE|FIGURE|UL|OL|BLOCKQUOTE|H[1-6]|HR|SECTION|ARTICLE|CENTER)$/.test(sib.tagName)) return false;
                        if (hasVisibleText(sib.textContent)) return true;
                    }
                    sib = dir < 0 ? sib.previousSibling : sib.nextSibling;
                }
                return false;
            };
            if (node.tagName === 'A' && node.hasAttribute('imageanchor')) {
                return touchesInlineText(-1) && touchesInlineText(1);
            }
            return touchesInlineText(-1) || touchesInlineText(1);
        };

        const clearInlinePhotoFloat = (node) => {
            if (!node?.style) return;
            node.style.float = '';
            node.style.clear = '';
            node.style.margin = '';
            node.style.marginLeft = '';
            node.style.marginRight = '';
            node.style.marginTop = '';
            node.style.marginBottom = '';
        };

        const captureFloatSpec = (blockNode, mediaNode, imgNode) => {
            const pick = hasInlineFloat(mediaNode) ? mediaNode : (hasInlineFloat(imgNode) ? imgNode : (hasInlineFloat(blockNode) ? blockNode : null));
            if (!pick) return '';
            const fl = (pick.style?.cssFloat || pick.style?.float || pick.getAttribute('align') || '').toLowerCase();
            if (fl !== 'left' && fl !== 'right') return '';
            const mt = pick.style?.marginTop || '4px';
            const mr = pick.style?.marginRight || (fl === 'left' ? '16px' : '0px');
            const mb = pick.style?.marginBottom || '10px';
            const ml = pick.style?.marginLeft || (fl === 'right' ? '16px' : '0px');
            return `${fl}|${mt} ${mr} ${mb} ${ml}`;
        };

       const syncSummaryFloats = (cardEl, isOpen) => {
            cardEl?.querySelectorAll('[data-orig-float-spec]').forEach(el => {
                if (isOpen) {
                    clearInlinePhotoFloat(el);
                } else {
                    const [fl, mg] = (el.dataset.origFloatSpec || '').split('|');
                    if (fl) el.style.setProperty('float', fl, 'important');
                    if (mg) el.style.setProperty('margin', mg, 'important');
                }
            });
        };

      const applyGridAspect = (gridEl, units) => {
            if (units.length <= 1) return;
            let portraits = 0;
            let landscapes = 0;
            let wides = 0;
            units.forEach(({ img }) => {
                const { w, h } = readImgDims(img);
                if (w > 10 && h > 10) {
                    const r = w / h;
                    if (r < 0.88) portraits++;
                    else if (r > 1.12) {
                        landscapes++;
                        if (r > 1.58) wides++;
                    }
                }
            });
            const measured = portraits + landscapes;
            if (!measured) return;
            const portRatio = portraits / measured;
            const isPortraitDom = portraits > 0 && (landscapes === 0 || portRatio >= 0.72);
            const isMixed = !isPortraitDom && portraits > 0 && landscapes > 0 && portRatio >= 0.32;
            const isWideDom = !isPortraitDom && !isMixed && landscapes > 0 && (wides / landscapes) >= 0.6;
            gridEl.classList.toggle('is-portrait-grid', isPortraitDom);
            gridEl.classList.toggle('is-mixed-grid', isMixed);
            gridEl.classList.toggle('is-wide-grid', isWideDom);
        };

    const wirePolaroidDims = (gridEl, units) => {
            let aspectRaf = 0;
            const scheduleGridAspect = () => {
                if (aspectRaf) return;
                aspectRaf = window.requestAnimationFrame(() => {
                    aspectRaf = 0;
                    if (gridEl.isConnected) applyGridAspect(gridEl, units);
                });
            };
            units.forEach(({ img }) => {
                const stampIfKnown = () => {
                    const { w, h } = readImgDims(img);
                    if (w > 10 && h > 10) {
                        const curW = parseInt(img.getAttribute('width') || '0', 10);
                        if ((!curW && !img.getAttribute('height')) || (img.dataset.origSrc && w > curW)) {
                            img.setAttribute('width', String(w));
                            img.setAttribute('height', String(h));
                        }
                    }
                };
                stampIfKnown();
                if (!img.complete || img.naturalWidth <= 10) {
                    const onRealImgLoad = () => {
                        if (img.naturalWidth <= 10) return;
                        img.removeEventListener('load', onRealImgLoad);
                        stampIfKnown();
                        scheduleGridAspect();
                    };
                    img.addEventListener('load', onRealImgLoad);
                }
            });
            applyGridAspect(gridEl, units);
        };

        const groupLoosePhotos = (rootEl, isSummaryRoot = false) => {
            if (!rootEl || rootEl.dataset.storyPolaroids === '1') return;
            rootEl.dataset.storyPolaroids = '1';

            const walkContainer = (parentEl) => {
                const snapshot = Array.from(parentEl.childNodes);
                let group = [];
                let betweenSpacers = [];
                let trailingSpacers = [];

                const flushGroup = () => {
                    if (!group.length) {
                        betweenSpacers.length = 0;
                        trailingSpacers.length = 0;
                        return;
                    }
                    const allUnits = [];
                    group.forEach(g => g.units.forEach(u => allUnits.push({ ...u, srcBlock: g.block })));
                    const firstBlock = group[0].block;

                    if (allUnits.length > 0 && firstBlock.parentNode) {
                        const stageEl = document.createElement('div');
                        stageEl.className = 'story-polaroid-stage';
                        const gridEl = document.createElement('div');
                        gridEl.className = 'story-polaroid-grid' +
                            (allUnits.length === 1 ? ' is-single' : (allUnits.length === 2 ? ' is-pair' : ''));

                        if (isSummaryRoot && allUnits.length === 1 && !allUnits[0].caption) {
                            const floatSpec = captureFloatSpec(allUnits[0].srcBlock, allUnits[0].media, allUnits[0].img);
                            if (floatSpec) {
                                allUnits[0].media.dataset.origFloatSpec = floatSpec;
                                gridEl.classList.add('was-floated');
                            }
                        }

                        stageEl.appendChild(gridEl);
                        firstBlock.parentNode.insertBefore(stageEl, firstBlock);

                        allUnits.forEach(({ media, img, caption, capFrag }) => {
                            clearInlinePhotoFloat(media);
                            if (img !== media) clearInlinePhotoFloat(img);
                            img.style.cursor = (media.tagName === 'A' && !isImgHref(media)) ? 'pointer' : 'zoom-in';

                            const card = document.createElement('div');
                            card.className = caption ? 'story-polaroid-card' : 'story-polaroid-card is-no-cap';

                            const mediaBox = document.createElement('div');
                            mediaBox.className = 'story-polaroid-media';
                            mediaBox.appendChild(media);
                            card.appendChild(mediaBox);

                            if (caption) {
                                const capDiv = document.createElement('div');
                                capDiv.className = 'story-polaroid-cap';
                                if (capFrag) capDiv.appendChild(capFrag);
                                else capDiv.textContent = caption;
                                card.appendChild(capDiv);
                            }
                            gridEl.appendChild(card);
                        });

                        wirePolaroidDims(gridEl, allUnits);

                        group.forEach(g => {
                            if (g.block.parentNode && !gridEl.contains(g.block)) g.block.remove();
                        });
                        betweenSpacers.forEach(sp => { if (sp.parentNode) sp.remove(); });
                    }

                    group = [];
                    betweenSpacers = [];
                    trailingSpacers = [];
                };

                for (let i = 0; i < snapshot.length; i++) {
                    const node = snapshot[i];
                    if (!node.parentNode) continue;

                    if (node.nodeType === 3) {
                        if (!hasVisibleText(node.nodeValue)) {
                            if (group.length) trailingSpacers.push(node);
                            continue;
                        }
                        flushGroup();
                        continue;
                    }

                    if (node.nodeType !== 1) continue;

                    if (node.tagName === 'BR') {
                        if (group.length) trailingSpacers.push(node);
                        continue;
                    }

                    if (node.tagName === 'DIV' && node.style?.clear === 'both' && !node.children.length && !hasVisibleText(node.textContent)) {
                        if (group.length) trailingSpacers.push(node);
                        continue;
                    }

                    const units = isMidSentenceInlineMedia(node) ? null : extractPhotoUnits(node);
                    if (units && units.length) {
                        if (trailingSpacers.length) {
                            betweenSpacers.push(...trailingSpacers);
                            trailingSpacers = [];
                        }
                        group.push({ block: node, units });
                        continue;
                    }

                    flushGroup();

                    const disp = (node.style?.display || '').toLowerCase();
                    if ((node.tagName === 'DIV' || node.tagName === 'SECTION' || node.tagName === 'ARTICLE' || node.tagName === 'CENTER') &&
                        !/^(?:flex|inline-flex|grid|inline-grid|table)$/.test(disp) &&
                        !node.matches(SKIP_BLOCK_SEL) &&
                        !node.matches(CUSTOM_CANVAS_SEL) &&
                        node.querySelector('img')) {
                        walkContainer(node);
                    }
                }
                flushGroup();
            };

            walkContainer(rootEl);
        };

      const findLeadHeading = (root, depth = 0) => {
            if (!root || depth > 4) return null;
            for (let n = root.firstChild; n; n = n.nextSibling) {
                if (n.nodeType === 3) {
                    if (hasVisibleText(n.nodeValue)) return null;
                    continue;
                }
                if (n.nodeType !== 1) continue;
                if (/^(?:SCRIPT|STYLE|NOSCRIPT|BR|META|LINK)$/.test(n.tagName) || n.matches?.('.ai-page-helper-wrap, .campus-ctx-wrap')) continue;
                if (!hasVisibleText(n.textContent)) {
                    if (n.querySelector?.('img, iframe, video, audio, svg, canvas, table, figure')) return null;
                    continue;
                }
                if (/^H[1-3]$/.test(n.tagName)) return n;
                if (/^(?:DIV|SECTION|ARTICLE|HEADER|CENTER)$/.test(n.tagName)) {
                    return findLeadHeading(n, depth + 1);
                }
                return null;
            }
            return null;
        };

        const syncAdvisoryTitle = (cardEl, postBody, beforeAnchor) => {
            let titleEl = cardEl.querySelector(':scope > .post-title, :scope > .entry-title');
            const firstHeading = findLeadHeading(postBody);

            const normT = (s) => String(s || '')
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[^\p{L}\p{N}]+/gu, '');
            const hasOuterTitle = Boolean(titleEl && hasVisibleText(titleEl.textContent));

            if (!hasOuterTitle) {
                const rawFallback = firstHeading
                    ? firstHeading.textContent.replace(/\s+/g, ' ').trim()
                    : (document.title || '').split(' — ')[0].replace(/\s+/g, ' ').trim();
                if (rawFallback && rawFallback.length <= 160) {
                    if (!titleEl) {
                        titleEl = document.createElement('h1');
                        titleEl.className = 'post-title entry-title';
                        cardEl.insertBefore(titleEl, beforeAnchor || postBody);
                    }
                    titleEl.textContent = rawFallback;
                    if (firstHeading) {
                        firstHeading.style.display = 'none';
                        firstHeading.dataset.tocSkip = '1';
                    }
                }
            } else if (firstHeading) {
                const nHead = normT(firstHeading.textContent);
                if (nHead.length >= 3 && nHead === normT(titleEl.textContent)) {
                    firstHeading.style.display = 'none';
                    firstHeading.dataset.tocSkip = '1';
                }
            }
            return titleEl;
        };

     let fastFeedWordsSynced = false;

    return {
            initStandalone: () => {
                const rawInitPath = window._initDocPath || window.location.pathname || '';
                if (!rawInitPath.toLowerCase().endsWith('.html') || /_archive\.html$/i.test(rawInitPath)) return;

                const cleanP = normPath(rawInitPath);
                const info = classifyUrl(rawInitPath);
                const cardEl = document.querySelector('#Blog1 .post');
                const postBody = cardEl?.querySelector('.post-body, .entry-content');

                if (!info || !cardEl || !postBody || cardEl.querySelector(CUSTOM_CANVAS_SEL)) {
                    document.body?.classList.remove('is-story-page', 'is-story-advisory');
                    if (
                        cardEl && postBody &&
                        cardEl.dataset.storyCleanPill !== '1' &&
                        !PURE_APP_PATHS.has(cleanP) &&
                        !cardEl.querySelector(PURE_APP_SEL) &&
                        !document.querySelector('.school-404-card')
                    ) {
                        cardEl.dataset.storyCleanPill = '1';
                        const beforeBodyAnchor = cardEl.querySelector(':scope > .campus-ctx-wrap.is-top, :scope > .ai-page-helper-wrap.is-top') || postBody;
                        mountOrSyncReadBar(cardEl, countCleanWords(postBody), 'is-standalone-bar', beforeBodyAnchor);
                    }
                    return;
                }
                if (cardEl.dataset.storyStandalone === '1') return;
                cardEl.dataset.storyStandalone = '1';

                document.body.classList.add('is-story-page');
                document.body.classList.toggle('is-story-advisory', info.isAdvisory);

                const beforeBodyAnchor = cardEl.querySelector(':scope > .campus-ctx-wrap.is-top, :scope > .ai-page-helper-wrap.is-top') || postBody;
                const titleEl = info.isAdvisory
                    ? syncAdvisoryTitle(cardEl, postBody, beforeBodyAnchor)
                    : cardEl.querySelector(':scope > .post-title, :scope > .entry-title');

                if (titleEl && beforeBodyAnchor !== titleEl && (titleEl.compareDocumentPosition(beforeBodyAnchor) & Node.DOCUMENT_POSITION_PRECEDING)) {
                    cardEl.insertBefore(titleEl, beforeBodyAnchor);
                }

            const labels = info.isAdvisory ? [] : extractPostLabels(cardEl, info.path, null);
                if (!cardEl.querySelector(':scope > .story-head-meta')) {
                    const words = countCleanWords(postBody);
                    const headMeta = buildHeadMetaEl(cardEl, info, null, null, words, labels);
                    if (titleEl) cardEl.insertBefore(headMeta, titleEl);
                    else cardEl.insertBefore(headMeta, beforeBodyAnchor);
                }

                groupLoosePhotos(postBody, false);

                if (!cardEl.querySelector('.story-bridges-box')) {
                    const titleTxt = (titleEl?.textContent || document.title || '').replace(/\s+/g, ' ').trim();
                    const bridges = buildBridgesEl(window.location.href, titleTxt, info, labels);
                    postBody.after(bridges);
                }
            },

         enhanceDrawer: (postNode, scrollArea, url, doc = null, fetchedTitle = '', fetchedLabels = null) => {
                const cardEl = resolveCardEl(postNode);
                if (!cardEl || !scrollArea || cardEl.classList.contains('parent-post') || postNode?.classList?.contains('parent-post')) return false;

                const info = classifyUrl(url);
                if (!info || scrollArea.querySelector(CUSTOM_CANVAS_SEL) || cardEl.querySelector(CUSTOM_CANVAS_SEL)) {
                    const p = normPath(url);
                    if (!PURE_APP_PATHS.has(p) && !scrollArea.querySelector(PURE_APP_SEL) && !cardEl.querySelector(PURE_APP_SEL)) {
                        const isMobCard = cardEl.classList.contains('mobile-post-outer');
                        const summaryBody = !isMobCard ? cardEl.querySelector(':scope > .post-body') : null;
                        const totalWords = (summaryBody ? countCleanWords(summaryBody, '.fetched-content-wrapper') : 0) + countCleanWords(scrollArea);
                        if (isMobCard) {
                            const anchor = cardEl.querySelector(':scope > .mobile-index-contents') || null;
                            mountOrSyncReadBar(cardEl, totalWords, 'is-drawer-only', anchor);
                        } else {
                            const anchor = cardEl.querySelector(':scope > .post-header, :scope > .post-body') || null;
                            mountOrSyncReadBar(cardEl, totalWords, 'is-feed-bar', anchor);
                        }
                    }
                    return false;
                }

                cardEl.classList.add('has-story-drawer');

                const summaryBody = !cardEl.classList.contains('mobile-post-outer')
                    ? cardEl.querySelector(':scope > .post-body')
                    : null;
                const labels = info.isAdvisory ? [] : extractPostLabels(cardEl, info.path, doc, fetchedLabels);
             const titleEl = cardEl.querySelector(':scope > .post-title, :scope > .mobile-index-title, :scope > .entry-title, :scope > h3');
                if (!cardEl.querySelector(':scope > .story-head-meta')) {
                    const words = (summaryBody ? countCleanWords(summaryBody, '.fetched-content-wrapper') : 0) + countCleanWords(scrollArea);
                    const headMeta = buildHeadMetaEl(cardEl, info, doc, fetchedLabels, words, labels);
                    headMeta.classList.add('is-drawer-meta');
                    if (titleEl) cardEl.insertBefore(headMeta, titleEl);
                    else cardEl.insertBefore(headMeta, cardEl.firstChild);
                    if (summaryBody) {
                        const feedAnchor = cardEl.querySelector(':scope > .post-header') || summaryBody;
                        mountOrSyncReadBar(cardEl, words, 'is-feed-bar', feedAnchor);
                    }
                }

                if (summaryBody) groupLoosePhotos(summaryBody, true);

                groupLoosePhotos(scrollArea, false);

             if (!cardEl.querySelector('.story-bridges-box') && !scrollArea.querySelector('.story-bridges-box')) {
                    const titleTxt = (titleEl?.textContent || fetchedTitle || doc?.title || '').replace(/\s+/g, ' ').trim();
                    const bridges = buildBridgesEl(url, titleTxt, info, labels);
                    bridges.classList.add('is-drawer-bridges');
                    const fbWidget = cardEl.querySelector('.smart-feedback-container');
                    const readMoreBtn = cardEl.querySelector(':scope > .post-body > .custom-read-more, .custom-read-more');
                    if (fbWidget) fbWidget.after(bridges);
                    else if (readMoreBtn) readMoreBtn.before(bridges);
                    else scrollArea.appendChild(bridges);
                }
                return true;
            },

            toggleParentDrawer: (postNode, wrapper, isOpen) => {
                const outerPost = postNode?.classList?.contains('fb-injected')
                    ? (postNode.querySelector('.post-outer, .mobile-post-outer') || postNode)
                    : postNode;
                const cardEl = resolveCardEl(outerPost);
                if (!cardEl) return;
                const isParent = cardEl.classList.contains('parent-post') || Boolean(outerPost?.classList?.contains('parent-post') || outerPost?.closest?.('.parent-post'));
                if (!isParent) return;

                if (isOpen && cardEl.dataset.storyParentInit !== '1') {
                    cardEl.dataset.storyParentInit = '1';
                    cardEl.classList.add('has-story-drawer', 'parent-post');
                    cardEl.dataset.storyTheme = 'parents';

                    const titleEl = cardEl.querySelector(':scope > .post-title, :scope > .mobile-index-title, :scope > .entry-title, :scope > h3');
                    if (!cardEl.querySelector(':scope > .story-head-meta')) {
                        const wordsSrc = cardEl.classList.contains('mobile-post-outer')
                            ? (wrapper || cardEl.querySelector('.post-body'))
                            : cardEl.querySelector(':scope > .post-body');
                        const headMeta = buildParentHeadMetaEl(cardEl, countCleanWords(wordsSrc));
                        if (titleEl) cardEl.insertBefore(headMeta, titleEl);
                        else cardEl.insertBefore(headMeta, cardEl.firstChild);
                    }

                    const summaryBody = !cardEl.classList.contains('mobile-post-outer')
                        ? cardEl.querySelector(':scope > .post-body')
                        : null;
                    if (summaryBody) groupLoosePhotos(summaryBody, true);

                  if (wrapper) {
                        const scrollArea = wrapper.querySelector('.scrollable-article-area') || wrapper;
                        groupLoosePhotos(scrollArea, false);
                    } else if (!cardEl.querySelector('.custom-read-more.local-read-more')) {
                        const closeBtn = document.createElement('div');
                        closeBtn.className = 'custom-read-more local-read-more is-parent-close';
                        closeBtn.innerHTML = CONFIG.LABELS.CLOSE;
                        cardEl.appendChild(closeBtn);
                    }
                }

                if (!cardEl.classList.contains('has-story-drawer')) return;
                if (!wrapper) setPostExpanded(outerPost, isOpen);
                syncSummaryFloats(cardEl, isOpen);

                const titleSpan = cardEl.querySelector(':scope > .post-title > span');
                if (isOpen) {
                    if (cardEl.hasAttribute('style')) {
                        cardEl.dataset.origInlineStyle = cardEl.getAttribute('style') || '';
                        cardEl.removeAttribute('style');
                    }
                    if (titleSpan && titleSpan.hasAttribute('style')) {
                        titleSpan.dataset.origInlineStyle = titleSpan.getAttribute('style') || '';
                        titleSpan.removeAttribute('style');
                    }
                } else {
                    if ('origInlineStyle' in cardEl.dataset) {
                        if (cardEl.dataset.origInlineStyle) cardEl.setAttribute('style', cardEl.dataset.origInlineStyle);
                        delete cardEl.dataset.origInlineStyle;
                    }
                    if (titleSpan && ('origInlineStyle' in titleSpan.dataset)) {
                        if (titleSpan.dataset.origInlineStyle) titleSpan.setAttribute('style', titleSpan.dataset.origInlineStyle);
                        delete titleSpan.dataset.origInlineStyle;
                    }
                }
            },

       toggleDrawerMeta: (postNode, isOpen) => {
                const cardEl = resolveCardEl(postNode);
                if (!cardEl || !cardEl.classList.contains('has-story-drawer')) return;
                syncSummaryFloats(cardEl, isOpen);
                const headMeta = cardEl.querySelector(':scope > .story-head-meta');
                if (headMeta && !headMeta.classList.contains('is-drawer-meta')) headMeta.hidden = !isOpen;
            },

            mountUnclampedMobReadBar: (postNode) => {
                const cardEl = resolveCardEl(postNode);
                if (!cardEl || !cardEl.classList.contains('mobile-post-outer')) return;
                const pb = cardEl.querySelector('.post-body');
                const anchor = cardEl.querySelector(':scope > .mobile-index-contents') || null;
                mountOrSyncReadBar(cardEl, countCleanWords(pb), 'is-feed-bar', anchor);
            },

          scanFeedReadBars: (roots = null) => {
                const rawInitPath = window._initDocPath || window.location.pathname || '';
                if ((rawInitPath.toLowerCase().endsWith('.html') && !/_archive\.html$/i.test(rawInitPath)) || document.body?.classList.contains('is-single-item')) return;

                let sliderWordsMap = null;
                const getSliderCachedWords = (pPath) => {
                    if (!pPath) return 0;
                    if (!sliderWordsMap) {
                        sliderWordsMap = Object.create(null);
                        ['dimper_slider_v5', 'dimper_slider_rest_v5'].forEach(k => {
                            try {
                                const rawSl = sessionStorage.getItem(k);
                                if (!rawSl) return;
                                const entries = JSON.parse(rawSl)?.entries;
                                if (Array.isArray(entries)) {
                                    entries.forEach(ent => {
                                        const h = ent?.link?.[0]?.href;
                                        const txt = ent?._parsed?.text || ent?._rawHtml || '';
                                        if (h && txt) {
                                            try {
                                                const ep = new URL(h, window.location.origin).pathname;
                                                if (!sliderWordsMap[ep]) sliderWordsMap[ep] = countHtmlStringWords(txt);
                                            } catch (e) {}
                                        }
                                    });
                                }
                            } catch (e) {}
                        });
                    }
                    return sliderWordsMap[pPath] || 0;
                };

                let hasPendingFastMap = false;
                Utils.getTopArticles(roots).forEach(post => {
                    const cardEl = resolveCardEl(post);
                    if (!cardEl || cardEl.dataset.readBarScanned === '1') return;
                    const isMobCard = cardEl.classList.contains('mobile-post-outer');
                    const isParent = cardEl.classList.contains('parent-post') || post.classList.contains('parent-post');

                    if (isMobCard) {
                        cardEl.dataset.readBarScanned = '1';
                        if (isParent && !cardEl.querySelector('.local-content-wrapper')) {
                            const pb = cardEl.querySelector('.post-body');
                            const anchor = cardEl.querySelector(':scope > .mobile-index-contents') || null;
                            mountOrSyncReadBar(cardEl, countCleanWords(pb), 'is-feed-bar', anchor);
                        }
                        return;
                    }

                    cardEl.dataset.readBarScanned = '1';
                    const postBody = cardEl.querySelector(':scope > .post-body, :scope > .entry-content');
                    if (!postBody || cardEl.querySelector(PURE_APP_SEL)) return;

                    let postPath = '';
                    if (!isParent) {
                        const tLink = cardEl.querySelector(':scope > .post-title a[href], :scope > .entry-title a[href]');
                        const rawHref = tLink?.href || postBody.querySelector('.custom-read-more')?.dataset?.url || '';
                        if (rawHref) {
                            try { postPath = new URL(rawHref, window.location.origin).pathname; } catch (e) {}
                        }
                    }

                    const fastHit = postPath ? window._dimperFastBodyMap?.[postPath] : null;
                    let words = fastHit?.html
                        ? (fastHit.words || (fastHit.words = countHtmlStringWords(fastHit.html)))
                        : getSliderCachedWords(postPath);
                    const hasFullWords = words >= 8;
                    if (!hasFullWords) words = countCleanWords(postBody);
                    if (!(words >= 8) && postPath) {
                        const sumList = window.SharedBlogData?.peekCachedPostsSummary?.();
                        const normTarget = normPath(postPath);
                        const sumHit = Array.isArray(sumList) ? sumList.find(it => it && normPath(it[2]) === normTarget) : null;
                        if (sumHit?.[5]) words = countHtmlStringWords(sumHit[5]);
                    }
                    const anchor = isParent
                        ? postBody
                        : (cardEl.querySelector(':scope > .post-header') || postBody);

                    mountOrSyncReadBar(cardEl, words, 'is-feed-bar', anchor);

                    if (!isParent && !hasFullWords && postPath && postBody.querySelector('.custom-read-more:not(.local-read-more)')) {
                        cardEl.dataset.feedPostPath = postPath;
                        hasPendingFastMap = true;
                    }
                });

                if (hasPendingFastMap && !fastFeedWordsSynced && window._dimperFastFeedPromise) {
                    fastFeedWordsSynced = true;
                    window._dimperFastFeedPromise.then(fastJson => {
                        if (window._isNavLeaving?.()) return;
                        const entries = fastJson?.feed?.entry;
                        if (!Array.isArray(entries) || !entries.length) return;
                        const pendingByPath = new Map();
                        document.querySelectorAll('#Blog1 .post[data-feed-post-path]').forEach(cEl => {
                            const fp = cEl.dataset.feedPostPath;
                            if (fp) pendingByPath.set(fp, cEl);
                        });
                        if (!pendingByPath.size) return;
                        entries.forEach(ent => {
                            const h = ent.link?.find(l => l.rel === 'alternate')?.href;
                            if (!h || !ent.content?.$t) return;
                            try {
                                const ep = new URL(h, window.location.origin).pathname;
                                const cEl = pendingByPath.get(ep);
                                if (!cEl) return;
                                const w = countHtmlStringWords(ent.content.$t);
                                if (window._dimperFastBodyMap?.[ep]) window._dimperFastBodyMap[ep].words = w;
                                delete cEl.dataset.feedPostPath;
                                if (w >= 8) {
                                    const pb = cEl.querySelector(':scope > .post-body, :scope > .entry-content');
                                    const anc = cEl.querySelector(':scope > .post-header') || pb;
                                    mountOrSyncReadBar(cEl, w, 'is-feed-bar', anc);
                                }
                            } catch (e) {}
                        });
                    }).catch(() => {});
                }
            }
        };
  })();
  window._StoryFrame = StoryFrameEngine;

 const AppController = {
        init: () => {
            if (window._isHomeFeedDoc && window.location.hash.startsWith('#fb-post-')) {
                if (window.history.state && window.history.state.art) {
                    ArticleEngine._pushedArtHistory = true;
                    window._artHistoryArmed = true;
                } else {
                    const initHash = window.location.hash;
                    try {
                        window.history.replaceState({ fbBase: 1 }, '', CONFIG.BASE_URL);
                        window.history.pushState({ art: initHash }, '', CONFIG.BASE_URL + initHash);
                        ArticleEngine._pushedArtHistory = true;
                        window._artHistoryArmed = true;
                    } catch (e) {}
                }
            }

            // Αρχική Σάρωση
            ArticleEngine.scan();  // 1ο: Απομονώνει πρώτα την καθαρή περίληψη
            FeedbackEngine.scan();
            StoryFrameEngine.initStandalone();
            StoryFrameEngine.scanFeedReadBars();
            PostRamParker.scan();
            window._dedupeBlogDateHeaders();

        window._closeExpandedForParentNav = () => {
                const wasPushed = Boolean(ArticleEngine._pushedArtHistory || window._artHistoryArmed);
                ArticleEngine._pushedArtHistory = false;
                window._artHistoryArmed = false;
                let closedAny = false;
                document.querySelectorAll('.fetched-content-wrapper.is-open').forEach(wrapper => {
                    closedAny = true;
                    const post = wrapper.closest(CONFIG.SELECTORS.ARTICLE_CONTAINER);
                    const btn = post?.querySelector('.custom-read-more');
                    wrapper.style.transition = 'none';
                    if (wrapper.classList.contains('local-content-wrapper')) {
                        ArticleEngine.closeLocal(post, btn, true);
                    } else {
                        ArticleEngine.close(post, btn, true);
                    }
                    void wrapper.offsetHeight;
                    wrapper.style.transition = '';
                });
               document.querySelectorAll('.post.is-expanded.parent-post.has-story-drawer, .mobile-post-outer.is-expanded.parent-post.has-story-drawer').forEach(card => {
                    if (card.querySelector('.local-content-wrapper.is-open')) return;
                    closedAny = true;
                    ArticleEngine.closeLocal(card.closest('.post-outer') || card, null, true);
                });
                ArticleEngine.syncDocTitle(null);
                return Boolean(wasPushed || closedAny);
            };
            window._syncParentPostsOrder = () => {
                if (ParentPostsEngine.cachedPosts.length > 0) ParentPostsEngine.placePostsChronologically();
            };
            ParentPostsEngine.init();

            // Setup Global Events & Observers
            AppController.setupGlobalDelegation();
          document.addEventListener('newPostsLoaded', (ev) => {
                const newRoots = ev?.detail?.posts || null;
                ArticleEngine.scan(newRoots);
                FeedbackEngine.scan(newRoots);
                StoryFrameEngine.scanFeedReadBars(newRoots);
                PostRamParker.scan(newRoots);
                window._syncParentPostsOrder();
            });
            window.addEventListener('popstate', (e) => {
                if (document.body.classList.contains('lb-active')) {
                    AppLightbox.close(true);
                    return;
                }
                if (ArticleEngine._ignoreArtPop) {
                    ArticleEngine._ignoreArtPop = false;
                    return;
                }
                const nextArt = (e.state && e.state.art) ? String(e.state.art) : '';
                ArticleEngine._pushedArtHistory = Boolean(nextArt);
                window._artHistoryArmed = ArticleEngine._pushedArtHistory;
                ArticleEngine.closeAllOpened(e);

           if (nextArt) {
                    if (nextArt.startsWith('#fb-post-')) {
                        const fbEl = document.getElementById(nextArt.slice(1));
                        const lBtn = fbEl?.querySelector('.custom-read-more.local-read-more');
                        const lWrap = fbEl?.querySelector('.local-content-wrapper');
                        if (lBtn && lWrap) {
                            if (!lWrap.classList.contains('is-open')) {
                                ArticleEngine.openLocal(lBtn.closest(CONFIG.SELECTORS.ARTICLE_CONTAINER), lBtn, lWrap);
                            }
                        } else if (fbEl) {
                            const pNode = fbEl.querySelector(CONFIG.SELECTORS.ARTICLE_CONTAINER);
                            if (pNode && !pNode.classList.contains('is-expanded')) {
                                ArticleEngine.openLocal(pNode, null, null);
                            }
                        }
                    } else {
                        const btn = document.querySelector(`.custom-read-more[data-url="${nextArt}"]`);
                        if (btn) {
                            const wrapper = btn.closest(CONFIG.SELECTORS.ARTICLE_CONTAINER).querySelector('.fetched-content-wrapper');
                            if (!wrapper || !wrapper.classList.contains('is-open')) ArticleEngine.handleInteraction(btn);
                        }
                    }
                }
            });
            window.addEventListener('reactionSync', (e) => {
                const { safePostId, type, newCount } = e.detail;
                
                // ΣΥΓΧΡΟΝΙΣΜΟΣ ΤΟΠΙΚΗΣ ΜΝΗΜΗΣ: Αποθηκεύουμε την ψήφο ώστε το Feed να τη θυμάται μετά από Refresh/Navigation
                try { localStorage.setItem('feedback_' + safePostId, 'voted'); } catch(err) {}
                
                // Ψάχνουμε τα Emojis στα κλασικά άρθρα (Feed) και τα συγχρονίζουμε
                document.querySelectorAll('.smart-feedback-buttons').forEach(btnContainer => {
                    if (btnContainer.dataset.postid === safePostId) {
                     const mainContainer = btnContainer.closest('.smart-feedback-container');
                        if (mainContainer) {
                            mainContainer.classList.add('voted');
                            mainContainer.dataset.justVoted = "true"; // Αποτροπή διαγραφής της νέας ψήφου από το Lazy Load
                        }
                        btnContainer.style.pointerEvents = 'none';
                        btnContainer.style.opacity = '0.8';
                        
                     const countSpan = btnContainer.querySelector(`.smart-feedback-btn[data-type="${type}"] span:last-child`);
                        // Αλλάζουμε νούμερο μόνο αν δεν ψηφίζει ο χρήστης εκείνη τη στιγμή
                        if (countSpan && countSpan.innerText !== '..') {
                            countSpan.textContent = newCount;
                        }
                        const sLove = btnContainer.querySelector('.count-love');
                        const sFunny = btnContainer.querySelector('.count-funny');
                        const sWow = btnContainer.querySelector('.count-wow');
                        if ((sLove && sLove.textContent === '-') || (sFunny && sFunny.textContent === '-') || (sWow && sWow.textContent === '-')) {
                            fetchPostReactionsLite(safePostId).then((d) => {
                                if (sLove && sLove.textContent === '-') sLove.textContent = d.love || 0;
                                if (sFunny && sFunny.textContent === '-') sFunny.textContent = d.funny || 0;
                                if (sWow && sWow.textContent === '-') sWow.textContent = d.wow || 0;
                            });
                        }
                    }
                });
            });
        },

  setupGlobalDelegation: () => {
            const liveFetchedWrappers = document.getElementsByClassName('fetched-content-wrapper');
            const liveExpandedNodes = document.getElementsByClassName('is-expanded');

            // Προτεραιότητα στο ενεργό ανοιχτό άρθρο όταν πατιέται «Διαμοιρασμός -> Κοινοποίηση» από το Speed Dial
            document.addEventListener('click', (e) => {
                const activeArt = window._activeOpenArticle;
                if (!activeArt?.url) return;
                const shareBtn = e.target.closest?.('#btn-do-share');
                if (!shareBtn) return;
                e.preventDefault();
                e.stopImmediatePropagation();
                if (navigator.vibrate) navigator.vibrate(12);
                window._closeAllMenus?.();
                if (typeof window.toggleSpeedDial === 'function') window.toggleSpeedDial(true);

                const copyActiveUrl = () => {
                    const ta = document.createElement('textarea');
                    ta.value = activeArt.url;
                    ta.readOnly = true;
                    Object.assign(ta.style, { position: 'fixed', top: '-9999px', left: '-9999px', opacity: '0' });
                    document.body.appendChild(ta);
                    ta.select();
                    ta.setSelectionRange(0, 99999);
                    let ok = false;
                    try { ok = document.execCommand('copy'); } catch (err) {}
                    ta.remove();
                    if (ok) {
                        navigator.clipboard?.writeText?.(activeArt.url).catch(() => {});
                        window._showSchoolToast?.('✅ Ο σύνδεσμος του άρθρου αντιγράφηκε!', 'ok', 2600);
                    } else if (navigator.clipboard && window.isSecureContext) {
                        navigator.clipboard.writeText(activeArt.url).then(() => {
                            window._showSchoolToast?.('✅ Ο σύνδεσμος του άρθρου αντιγράφηκε!', 'ok', 2600);
                        }).catch(() => window._showCopyFallbackToast?.(activeArt.url));
                    } else {
                        window._showCopyFallbackToast?.(activeArt.url);
                    }
                };

                if (navigator.share && !/FBAN|FBAV|Instagram|Viber/i.test(navigator.userAgent || '')) {
                    navigator.share({ title: activeArt.title, url: activeArt.url }).catch(err => {
                        if (err?.name !== 'AbortError') copyActiveUrl();
                    });
                } else {
                    copyActiveUrl();
                }
            }, true);

            // ΕΝΑ ΚΑΙ ΜΟΝΑΔΙΚΟ click listener στο document!
            document.addEventListener('click', (e) => {
                
            // 1. Click σε Smart Feedback Button
                const feedbackBtn = e.target.closest('.smart-feedback-btn');
                if (feedbackBtn) {
                    // ΠΡΟΣΤΑΣΙΑ: Εκτέλεση μόνο αν το κλικ ανήκει στο Feed, αποτρέποντας crash αν το Slider χρησιμοποιεί την ίδια κλάση.
                    if (!feedbackBtn.closest('.smart-feedback-container')) return;
                    e.preventDefault(); e.stopPropagation();
                    FeedbackEngine.handleReaction(feedbackBtn);
                    return;
                }

         // 1β. Click σε Κοινοποίηση ή Viber ανάρτησης «Η Φωνή σου!»
                const pShareBtn = e.target.closest('.pps-btn[data-pshare]');
                if (pShareBtn) {
                    e.preventDefault(); e.stopPropagation();
                    if (navigator.vibrate) navigator.vibrate(10);
                    if (pShareBtn.dataset.pshare === 'all') {
                        window.openParentPostsModal?.();
                        return;
                    }
                    const wrap = pShareBtn.closest('.parent-post-share');
                    const fbId = wrap?.dataset.fbid || '';
                    const fbTitle = wrap?.dataset.fbtitle || 'Η Φωνή σου!';
                    const shareUrl = `${window.location.origin}/#fb-post-${fbId}`;
                    const ua = navigator.userAgent || '';

                    const showParentCopied = (reason = '') => {
                        clearTimeout(pShareBtn._cpTimer);
                        if (!pShareBtn.dataset.origLabel) pShareBtn.dataset.origLabel = pShareBtn.textContent.trim();
                        pShareBtn.textContent = '✅ Αντιγράφηκε!';
                        if (reason === 'webview') {
                            window._showSchoolToast?.('💜 Ο σύνδεσμος αντιγράφηκε — επικολλήστε τον απευθείας στο Viber!', 'ok', 3400);
                        } else if (reason === 'noapp') {
                            window._showSchoolToast?.('💜 Δεν βρέθηκε η εφαρμογή Viber — ο σύνδεσμος αντιγράφηκε για επικόλληση!', 'ok', 3400);
                        }
                        pShareBtn._cpTimer = setTimeout(() => {
                            pShareBtn.textContent = pShareBtn.dataset.origLabel || '📤 Κοινοποίηση';
                        }, 2000);
                    };

                    const copyFallback = (reason = '') => {
                        const ta = document.createElement('textarea');
                        ta.value = shareUrl;
                        ta.readOnly = true;
                        Object.assign(ta.style, { position: 'fixed', top: '-9999px', left: '-9999px', opacity: '0' });
                        document.body.appendChild(ta);
                        ta.select();
                        ta.setSelectionRange(0, 99999);
                        let ok = false;
                        try { ok = document.execCommand('copy'); } catch (err) {}
                        ta.remove();
                        if (ok) {
                            navigator.clipboard?.writeText?.(shareUrl).catch(() => {});
                            showParentCopied(reason);
                        } else if (navigator.clipboard && window.isSecureContext) {
                            navigator.clipboard.writeText(shareUrl).then(() => showParentCopied(reason)).catch(() => {
                                window._showCopyFallbackToast?.(shareUrl);
                            });
                        } else {
                            window._showCopyFallbackToast?.(shareUrl);
                        }
                    };

                    if (pShareBtn.dataset.pshare === 'viber') {
                        if (/FBAN|FBAV|Instagram/i.test(ua)) {
                            copyFallback('webview');
                            return;
                        }
                        const viberHref = `viber://forward?text=${encodeURIComponent(`👨‍👩‍👧‍👦 ${fbTitle} - ${shareUrl}`)}`;
                        const isTabletDevice = /iPad|Tablet|PlayBook|Silk/i.test(ua) ||
                            (/Android/i.test(ua) && !/Mobile/i.test(ua)) ||
                            (/Macintosh|X11; Linux/i.test(ua) && navigator.maxTouchPoints > 1);
                        const isFineDesktop = Boolean(
                            window.matchMedia?.('(hover: hover) and (pointer: fine)').matches &&
                            !/Android|iPhone|iPad|iPod|Mobile/i.test(ua)
                        );
                        if (!isFineDesktop && !isTabletDevice) {
                            window.location.href = viberHref;
                            return;
                        }
                        let appOpened = false;
                        const markOpened = () => { appOpened = true; };
                        window.addEventListener('blur', markOpened, { once: true });
                        window.addEventListener('pagehide', markOpened, { once: true });
                        document.addEventListener('visibilitychange', markOpened, { once: true });
                        window.location.href = viberHref;
                        setTimeout(() => {
                            window.removeEventListener('blur', markOpened);
                            window.removeEventListener('pagehide', markOpened);
                            document.removeEventListener('visibilitychange', markOpened);
                            if (!appOpened && !document.hidden) copyFallback('noapp');
                        }, 1050);
                        return;
                    }

                    if (navigator.share && !/FBAN|FBAV|Instagram|Viber/i.test(ua)) {
                        navigator.share({ title: `👨‍👩‍👧‍👦 ${fbTitle}`, url: shareUrl }).catch(err => {
                            if (err?.name !== 'AbortError') copyFallback();
                        });
                    } else {
                        copyFallback();
                    }
                    return;
                }

           // 1γ. Click σε Κοινοποίηση ή Viber ανάρτησης Κινητού και Γέφυρας Viber
                const mobShareEl = e.target.closest('[data-mob-share], #modern-mobile-share a');
                if (mobShareEl) {
                    e.preventDefault(); e.stopPropagation();
                    if (navigator.vibrate) navigator.vibrate(12);

                    const rawUrl = mobShareEl.getAttribute('data-url') || window.location.href;
                    let cleanUrl = rawUrl;
                    try {
                        const u = new URL(rawUrl, window.location.origin);
                        u.searchParams.delete('m');
                        cleanUrl = u.toString();
                    } catch (err) {}

                    const postTitle = (mobShareEl.getAttribute('data-title') || document.title || '12/Θ Δ.Σ. Περίστασης').trim();
                    const mode = mobShareEl.getAttribute('data-mob-share') || 'share';
                  const isRoundShBtn = mobShareEl.classList.contains('sh-btn');
                    const isIconAux = mobShareEl.classList.contains('story-bridge-aux') || isRoundShBtn;
                    const lblNode = mobShareEl.querySelector('.story-bridge-tx') || mobShareEl;

                    const showCopiedState = (fallbackReason = '') => {
                        clearTimeout(mobShareEl._cpTimer);
                        mobShareEl.classList.add('is-copied');
                        if (isIconAux) {
                            if (!isRoundShBtn) {
                                if (!mobShareEl.dataset.origHtml) mobShareEl.dataset.origHtml = mobShareEl.innerHTML;
                                mobShareEl.textContent = '✓';
                            }
                            const msg = fallbackReason === 'webview'
                                ? '💜 Ο σύνδεσμος αντιγράφηκε — επικολλήστε τον απευθείας στο Viber!'
                                : (fallbackReason ? '💜 Δεν βρέθηκε η εφαρμογή Viber — ο σύνδεσμος αντιγράφηκε για επικόλληση!' : '✅ Ο σύνδεσμος αντιγράφηκε στο πρόχειρο!');
                            window._showSchoolToast?.(msg, 'ok', fallbackReason ? 3400 : 2600);
                            mobShareEl._cpTimer = setTimeout(() => {
                                if (!isRoundShBtn && mobShareEl.dataset.origHtml) mobShareEl.innerHTML = mobShareEl.dataset.origHtml;
                                mobShareEl.classList.remove('is-copied');
                            }, 2200);
                            return;
                        }
                        if (!mobShareEl.dataset.origLabel) mobShareEl.dataset.origLabel = lblNode.textContent.trim();
                        lblNode.textContent = fallbackReason ? '✅ Αντιγράφηκε ο σύνδεσμος!' : '✅ Αντιγράφηκε!';
                        if (fallbackReason === 'webview') {
                            window._showSchoolToast?.('💜 Ο σύνδεσμος αντιγράφηκε — επικολλήστε τον απευθείας στο Viber!', 'ok', 3400);
                        } else if (fallbackReason) {
                            window._showSchoolToast?.('💜 Δεν βρέθηκε η εφαρμογή Viber — ο σύνδεσμος αντιγράφηκε για επικόλληση!', 'ok', 3400);
                        }
                        mobShareEl._cpTimer = setTimeout(() => {
                            lblNode.textContent = mobShareEl.dataset.origLabel || '📤 Κοινοποίηση';
                            mobShareEl.classList.remove('is-copied');
                        }, 2200);
                    };

                    const copySyncFallback = () => {
                        const ta = document.createElement('textarea');
                        ta.value = cleanUrl;
                        ta.readOnly = true;
                        Object.assign(ta.style, { position: 'fixed', top: '-9999px', left: '-9999px', opacity: '0' });
                        document.body.appendChild(ta);
                        ta.select();
                        ta.setSelectionRange(0, 99999);
                        let ok = false;
                        try { ok = document.execCommand('copy'); } catch (err) {}
                        ta.remove();
                        return ok;
                    };

                    const copyUrlSafe = (fallbackReason = '') => {
                        if (copySyncFallback()) {
                            navigator.clipboard?.writeText?.(cleanUrl).catch(() => {});
                            showCopiedState(fallbackReason);
                        } else if (navigator.clipboard && window.isSecureContext) {
                            navigator.clipboard.writeText(cleanUrl).then(() => showCopiedState(fallbackReason)).catch(() => {
                                window._showCopyFallbackToast?.(cleanUrl);
                            });
                        } else {
                            window._showCopyFallbackToast?.(cleanUrl);
                        }
                    };

                    const ua = navigator.userAgent || '';
                    const isMetaWebView = /FBAN|FBAV|Instagram/i.test(ua);

                    if (mode === 'viber') {
                        if (isMetaWebView) {
                            copyUrlSafe('webview');
                            return;
                        }
                        const viberHref = `viber://forward?text=${encodeURIComponent((postTitle ? postTitle + ' - ' : '') + cleanUrl)}`;
                        const isTabletDevice = /iPad|Tablet|PlayBook|Silk/i.test(ua) ||
                            (/Android/i.test(ua) && !/Mobile/i.test(ua)) ||
                            (/Macintosh|X11; Linux/i.test(ua) && navigator.maxTouchPoints > 1);
                        const isFineDesktop = Boolean(
                            window.matchMedia?.('(hover: hover) and (pointer: fine)').matches &&
                            !/Android|iPhone|iPad|iPod|Mobile/i.test(ua)
                        );
                        if (!isFineDesktop && !isTabletDevice) {
                            window.location.href = viberHref;
                            return;
                        }
                        let appOpened = false;
                        const markOpened = () => { appOpened = true; };
                        window.addEventListener('blur', markOpened, { once: true });
                        window.addEventListener('pagehide', markOpened, { once: true });
                        document.addEventListener('visibilitychange', markOpened, { once: true });
                        window.location.href = viberHref;
                        setTimeout(() => {
                            window.removeEventListener('blur', markOpened);
                            window.removeEventListener('pagehide', markOpened);
                            document.removeEventListener('visibilitychange', markOpened);
                            if (!appOpened && !document.hidden) copyUrlSafe('noapp');
                        }, 1050);
                        return;
                    }

                    const isRestrictedWebView = /FBAN|FBAV|Instagram|Viber/i.test(ua);
                    if (navigator.share && !isRestrictedWebView) {
                        navigator.share({ title: postTitle, url: cleanUrl }).catch(err => {
                            if (err?.name !== 'AbortError') copyUrlSafe();
                        });
                    } else {
                        copyUrlSafe();
                    }
                    return;
                }

         // 2. Click σε Read More Button ή σε Τίτλο Κάρτας Κινητού και Γονέων (Inline Άνοιγμα χωρίς Reload)
           const closeOtherOpenPosts = (exceptNode = null) => {
                    document.querySelectorAll('.fetched-content-wrapper.is-open').forEach(wrapper => {
                        const post = wrapper.closest(CONFIG.SELECTORS.ARTICLE_CONTAINER);
                        if (post && (!exceptNode || !post.contains(exceptNode))) {
                            if (wrapper.classList.contains('local-content-wrapper')) {
                                ArticleEngine.closeLocal(post, post.querySelector('.custom-read-more'), true);
                            } else {
                                ArticleEngine.close(post, post.querySelector('.custom-read-more'), true);
                            }
                        }
                    });
                    document.querySelectorAll('.post.is-expanded.parent-post.has-story-drawer, .mobile-post-outer.is-expanded.parent-post.has-story-drawer').forEach(card => {
                        if (card.querySelector('.local-content-wrapper.is-open')) return;
                        const post = card.closest('.post-outer') || card;
                        if (exceptNode && post.contains(exceptNode)) return;
                        ArticleEngine.closeLocal(post, null, true);
                    });
                };

            let readMoreBtn = e.target.closest('.custom-read-more');
                if (!readMoreBtn && e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                    const pcParentTitle = e.target.closest('.post-outer.parent-post :is(.post-title, .post-header)');
                    if (pcParentTitle) {
                        const pOuter = pcParentTitle.closest('.post-outer.parent-post');
                        const lBtn = pOuter?.querySelector('.custom-read-more.local-read-more');
                        if (lBtn) {
                            readMoreBtn = lBtn;
                        } else if (pOuter) {
                            e.preventDefault();
                            e.stopPropagation();
                            closeOtherOpenPosts(pOuter);
                            if (pOuter.classList.contains('is-expanded')) ArticleEngine.closeLocal(pOuter, null, false);
                            else ArticleEngine.openLocal(pOuter, null, null);
                            return;
                        }
                    }

               const mobCardLink = e.target.closest('.mobile-post-outer .mobile-index-title a[href], .mobile-post-outer a.mobile-thumb-link[href]');
                    if (mobCardLink) {
                        const mobCard = mobCardLink.closest('.mobile-post-outer');
                        const candidateBtn = mobCard?.querySelector('.custom-read-more');
                        if (candidateBtn) {
                            if (mobCard.classList.contains('is-expanded') && mobCardLink.classList.contains('mobile-thumb-link')) {
                                const thumbImg = mobCardLink.querySelector('img');
                                const rawThumbSrc = thumbImg?.dataset.fb || thumbImg?.currentSrc || thumbImg?.src;
                                if (rawThumbSrc && !rawThumbSrc.startsWith('data:') && window.LightboxManager?.open) {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    if (navigator.vibrate) navigator.vibrate(10);
                                    window.LightboxManager.open([rawThumbSrc], 0);
                                    return;
                                }
                            }
                            if (navigator.vibrate) navigator.vibrate(10);
                            readMoreBtn = candidateBtn;
                        } else if (!candidateBtn && (mobCardLink.getAttribute('href') || '').startsWith('#fb-post-')) {
                            e.preventDefault();
                            if (mobCard) {
                                if (navigator.vibrate) navigator.vibrate(10);
                                closeOtherOpenPosts(mobCard);
                                if (mobCard.classList.contains('is-expanded')) ArticleEngine.closeLocal(mobCard, null, false);
                                else ArticleEngine.openLocal(mobCard, null, null);
                            }
                            return;
                        }
                    }
                }

             if (readMoreBtn) {
                    e.preventDefault(); e.stopPropagation();
                    closeOtherOpenPosts(readMoreBtn);

                if (readMoreBtn.classList.contains('local-read-more')) {
                        const post = readMoreBtn.closest('.post-outer') || readMoreBtn.closest(CONFIG.SELECTORS.ARTICLE_CONTAINER);
                        const wrapper = post?.querySelector('.local-content-wrapper') || null;
                        const isOpenNow = wrapper ? wrapper.classList.contains('is-open') : Boolean(post?.classList.contains('is-expanded'));
                        if (isOpenNow) {
                            ArticleEngine.closeLocal(post, wrapper ? readMoreBtn : null, false);
                        } else {
                            ArticleEngine.openLocal(post, wrapper ? readMoreBtn : null, wrapper);
                        }
                        return;
                    }

                    ArticleEngine.handleInteraction(readMoreBtn);
                    return;
                }

        // 3. Click σε εικόνα ή βίντεο (Lightbox — πιάνει και το κενό δεξιά/αριστερά από κάθετη φωτογραφία μέσα στο <a> ή Polaroid)
                let lightboxImg = e.target.closest('.fetched-content-wrapper img, .post-body img, .entry-content img');
                if (!lightboxImg) {
                    const imgWrap = e.target.closest('.fetched-content-wrapper :is(a, .story-polaroid-media), .post-body :is(a, .story-polaroid-media), .entry-content :is(a, .story-polaroid-media)');
                    if (imgWrap && !imgWrap.closest('.mobile-index-thumbnail') && !/[^\s\u200B-\u200D\uFEFF]/.test(imgWrap.textContent || '')) {
                        const innerImgs = imgWrap.querySelectorAll('img');
                        if (innerImgs.length === 1) lightboxImg = innerImgs[0];
                    }
                }
                if (lightboxImg) {
                    if (lightboxImg.id === 'p-img-preview' || lightboxImg.id === 'modal-img' || lightboxImg.closest('#p-drop-zone, #p-preview-modal, #school-album, #premium-lib-container, .pieria-mini-lib-widget, .post-footer, .post-icons, .author-profile, [data-no-lightbox]')) return;
                  
                    const mobileCardLink = lightboxImg.closest('.mobile-post-outer > a');
                    const rawParentLink = lightboxImg.closest('a');
                    const parentLink = (rawParentLink && rawParentLink !== mobileCardLink) ? rawParentLink : null;

                    // Επιτρέπουμε στο Lightbox να ανοίγει τις φωτογραφίες άρθρων και γονέων
                    const isBloggerImage = parentLink && parentLink.href && (parentLink.hasAttribute('imageanchor') || parentLink.classList.contains('parent-post-img') || /\.(?:jpe?g|png|gif|webp|avif|bmp)(?:[?#]|$)/i.test(parentLink.href) || /(?:googleusercontent\.com|bp\.blogspot\.com|cloudinary\.com)/i.test(parentLink.href));
                  if (parentLink && parentLink.href) {
                        // Αν είναι εξωτερικό link Ή αν περιέχει εσωτερικό anchor link (εξαιρείται το απλό '#')
                        const isAnchor = parentLink.href.includes('#') && parentLink.getAttribute('href') !== '#';
                        if (!isBloggerImage || isAnchor) return; 
                    }

                    if (mobileCardLink && !lightboxImg.closest('.fetched-content-wrapper')) return;

                    e.preventDefault(); e.stopPropagation();
                    AppLightbox.open(lightboxImg); 
                    return;
                }
                
                // 4. Click μέσα στο Lightbox Navigation
                const lbNext = e.target.closest('.my-custom-lightbox-next');
                const lbPrev = e.target.closest('.my-custom-lightbox-prev');
                const lbClose = e.target.closest('.my-custom-lightbox-close');
                const lbThumb = e.target.closest('.thumb-wrapper');
                
                if (document.body.classList.contains('lb-active')) {
                    if (lbNext) { e.stopPropagation(); AppLightbox.navigate(1); }
                    else if (lbPrev) { e.stopPropagation(); AppLightbox.navigate(-1); }
                    else if (lbClose) { AppLightbox.close(); }
                    else if (lbThumb) { 
                        e.stopPropagation(); 
                        AppLightbox.currentIndex = parseInt(lbThumb.dataset.index, 10); 
                        AppLightbox.updateMedia(); 
                    }
                    // Click στο background κλείνει το lightbox
                    else if (e.target.classList.contains('my-custom-lightbox') || e.target.classList.contains('my-custom-lightbox-img-container')) {
                        AppLightbox.close();
                    }
                    return;
                }

        const mobOuterCardLink = e.target.closest('.mobile-post-outer > a');
              if (mobOuterCardLink) {
                  const innerContentLink = e.target.closest('.mobile-snippet-text a[href], .fetched-content-wrapper a[href]');
                  if (innerContentLink && innerContentLink !== mobOuterCardLink) {
                      if (e.defaultPrevented) {
                          e.stopPropagation();
                          return;
                      }
                      const rawH = innerContentLink.getAttribute('href') || '';
                      if (rawH && !rawH.startsWith('#') && !rawH.startsWith('javascript:')) {
                          e.preventDefault();
                          e.stopPropagation();
                          if (window._interceptVtourUrl?.(innerContentLink.href) || window._interceptCampusUrl?.(innerContentLink.href)) {
                              return;
                          }
                          if (innerContentLink.target === '_blank') {
                              window.open(innerContentLink.href, '_blank', 'noopener,noreferrer');
                          } else {
                              window.location.href = innerContentLink.href;
                          }
                          return;
                      }
                  }
                  if (e.target.closest('.fetched-content-wrapper, .smart-feedback-container') &&
                      !e.target.closest('button, input, select, textarea, label, summary')) {
                      e.preventDefault();
                  }
              }

    // 5. Smart Close Άρθρου (Click εκτός ανοιχτού άρθρου — O(1) έξοδος και πλήρης προστασία ανοιχτών Modals/Popups)
                if ((liveFetchedWrappers.length === 0 && liveExpandedNodes.length === 0) || !e.target.isConnected) return;
                if (document.documentElement.classList.contains('sis-modal-lock')) return;
                if (window.getSelection?.().toString().trim().length > 0) return;
                const openPosts = document.querySelectorAll('.post-outer.is-expanded, .mobile-post-outer.is-expanded, .post.is-expanded');
                if (openPosts.length > 0) {
                    const clickedInsideAny = Array.from(openPosts).some(p => p.contains(e.target));
                   const isProtectedUI = e.target.closest(
                        'a[href], button, input, select, textarea, label, summary, aside, .sidebar, .widget:not(#Blog1), .slider, #custom-lightbox, #mobile-speed-dial, #fab-overlay, #a11y-menu, #lib-options, #parents-options, #contact-options, #share-options, #search-pop, .sis-results-box, #sis-modal-overlay, #glassModal, #calendar-tooltip, #calendar-overlay, #album-dynamic-lightbox, .my-custom-lightbox, #juke-floating-pill, #smart-toc-wrapper, #a11y-reading-bar, #school-alert-bar, #dimper-push-toast, #smart-glossary-tooltip, .swal2-container, #tidio-chat, #scm-ov, #svt-ov, #alb-picker-overlay'
                    );
                    if (!clickedInsideAny && !isProtectedUI) {
                        ArticleEngine.closeAllOpened();
                    }
                }
            });
        }
    };

 // Boot App
   // Boot App
    const bootArticles = () => {
        const initPath = window._initDocPath || window.location.pathname;
        const isHome = initPath === '/' || initPath === '';
        const blogEl = document.getElementById('Blog1');
        if (isHome && window.innerWidth <= 768 && blogEl && !document.body?.classList.contains('mob-gadgets-hidden') && !window.location.hash.startsWith('#fb-post-')) {
            let booted = false;
            const runOnce = () => {
                if (booted) return;
                booted = true;
                AppController.init();
            };
            const wakeForParentHash = () => {
                runOnce();
                if (window._ensureParentHashInjected !== wakeForParentHash) {
                    window._ensureParentHashInjected?.();
                }
            };
            window._ensureParentHashInjected = wakeForParentHash;
            observeNearStable(blogEl, runOnce, "800px");
            window.addEventListener('hashchange', () => {
                if (window.location.hash.startsWith('#fb-post-')) {
                    runOnce();
                    setTimeout(() => document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 120);
                }
            });
        } else {
            AppController.init();
        }
    };
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bootArticles);
    } else {
        bootArticles();
    }

})();
;(() => {
  "use strict";
const closeAllMenus = (ex) => window._closeAllMenus?.(ex);
  const initAutoToC = () => {
    if (!window.location.pathname.endsWith('.html') || /_archive\.html$/i.test(window.location.pathname)) return;
    // ΕΞΑΙΡΕΣΕΙΣ: Σελίδες στις οποίες ΔΕΝ θα εμφανίζονται τα Περιεχόμενα
const excludedPages = [
      '/p/blog-page_93.html',
      '/p/pschcampusroot-pschcampusroot-box.html',
      '/p/body-margin-0-background-color-000.html',
      '/p/blog-page_22.html',
      '/p/blog-page_597.html',
      '/p/blog-page_01.html',
      '/2026/05/11.html',
      '/2026/12/2-2.html',
      '/2025/10/blog-post_15.html',
      '/2025/10/blog-post_9.html',
      '/2026/04/23.html'
    ];
    let currentUrl = window.location.href;
    try { currentUrl = decodeURIComponent(currentUrl); } catch (e) {}
    if (excludedPages.some(page => currentUrl.includes(page))) return;

    // ΠΡΟΣΘΗΚΗ: Αποτροπή δημιουργίας Χάρτη αν υπάρχουν πολλαπλά άρθρα (π.χ. στην Αρχική Σελίδα ή στις Ετικέτες)
    if (document.querySelectorAll('.post-body, .entry-content').length > 1) return;

    // 1. Βρίσκουμε το κυρίως άρθρο (Το .post-body στον Blogger)
    const article = document.querySelector('.post-body, .entry-content');
    if (!article || article.querySelector('[data-no-toc], .smart-widget, #pschCampusRoot, #rima-container, #premium-lib-container, #syllogos-hub, #psch-sched, #quantum-post-studio, .edy-container, #wall-root, .docs-center-wrapper, .enroll-safe-wrapper, #bento-v2, .contact-modern-wrapper, .school-404-card')) return;
  const rawHeadings = Array.from(article.querySelectorAll('h2, h3'));
    
  // Αφαιρέθηκε ο περιορισμός "offsetParent !== null". Επιτρέπει στο widget να εντοπίζει τίτλους
    // ακόμα κι αν το Blogger template καθυστερεί να δομήσει το layout ή αν υπάρχουν "Διαβάστε Περισσότερα".
    const headings = rawHeadings.filter(h => h.dataset.tocSkip !== '1' && !h.hidden && h.style.display !== 'none' && !h.closest('[hidden], details:not([open]), .smart-widget') && h.textContent.trim().length > 1);
    
    // 3. Ο ΚΑΝΟΝΑΣ ΤΗΣ ΣΙΩΠΗΣ: Κάτω από 3 τίτλους = Μικρό Άρθρο = Καμία ενέργεια!
    if (headings.length < 3) return;

    // 4. Δημιουργία DOM (Κουμπί & Πάνελ στα Δεξιά)
    const tocWrapper = document.createElement('div');
    tocWrapper.id = 'smart-toc-wrapper';
    tocWrapper.innerHTML = `
      <button id="smart-toc-trigger" title="Χάρτης Άρθρου">
        <span class="toc-icon">📑</span>
        <span class="toc-label">Περιεχόμενα</span>
      </button>
      <nav id="smart-toc-panel">
        <div class="toc-header">
          <span>Περιεχόμενα</span>
          <button id="smart-toc-close" title="Κλείσιμο">&times;</button>
        </div>
        <ul id="smart-toc-list"></ul>
      </nav>
    `;
    document.body.appendChild(tocWrapper);

    const tocList = document.getElementById('smart-toc-list');
    const panel = document.getElementById('smart-toc-panel');
    const trigger = document.getElementById('smart-toc-trigger');
    const closeBtn = document.getElementById('smart-toc-close');
    const tocLinks = [];

    // 5. Φτιάχνουμε τα links και βάζουμε "Άγκυρες" (IDs)
    headings.forEach((heading, index) => {
   if (!heading.id) {

        const safeName = heading.textContent.trim().toLowerCase().replace(/[^a-z0-9α-ωάέήίόύώϊϋΐΰ]+/g, '-').replace(/^-|-$/g, '');
        heading.id = safeName ? 'toc-' + safeName + '-' + index : 'smart-toc-heading-' + index;
      }

      const li = document.createElement('li');
      // Ξεχωρίζουμε τα h3 (Υποκεφάλαια) βάζοντας κλάση για css εσοχή
      if (heading.tagName.toLowerCase() === 'h3') {
        li.classList.add('toc-subitem');
      }

      const a = document.createElement('a');
      a.href = '#' + heading.id;
      a.textContent = heading.textContent.trim();
      
    // Ομαλό Σύρσιμο (Smooth Scroll)
      a.addEventListener('click', (e) => {
        e.preventDefault();
     // Ενημερώνουμε το URL hash αθόρυβα (ReplaceState), ώστε αν ο χρήστης κάνει 
        // Αντιγραφή του Link από την μπάρα, να σταλεί σωστά το συγκεκριμένο κεφάλαιο!
        if (window.history && window.history.replaceState) {
          // Αντικατάσταση με replaceState για να μην γεμίζει άσκοπα το ιστορικό του κουμπιού "Πίσω"
          try {
            window.history.replaceState(null, null, '#' + heading.id);
          } catch (err) { /* Ασπίδα Προστασίας από Fatal Error σε cross-origin iframes (e-class) */ }
        }

        // Υπολογισμός θέσης αφήνοντας 80px "αέρα" από πάνω
        const targetPos = heading.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top: targetPos, behavior: 'smooth' });
        
     // Στα κινητά & τάμπλετ κλείνουμε το μενού αμέσως μετά το κλικ για να φανεί το άρθρο
        if (window.innerWidth <= 868 || window.matchMedia('(pointer: coarse)').matches) {
           panel.classList.remove('is-open');
           tocWrapper.classList.remove('is-open');
        }
      });

      li.appendChild(a);
      tocList.appendChild(li);
      tocLinks.push({ link: a, heading: heading });
    });

 // 6. Λειτουργίες Ανοίγματος / Κλεισίματος
    const toggleToC = () => {
      closeAllMenus(panel);
      if ((window.innerWidth <= 868 || window.matchMedia('(pointer: coarse)').matches) && typeof window.toggleSpeedDial === 'function') {
         window.toggleSpeedDial(true);
      }
      panel.classList.toggle('is-open');
      tocWrapper.classList.toggle('is-open');
    };
    trigger.addEventListener('click', toggleToC);
    closeBtn.addEventListener('click', toggleToC);

  const handleTocOutsideClick = (e) => {
      if (panel.classList.contains('is-open') && !tocWrapper.contains(e.target)) {
        panel.classList.remove('is-open');
        tocWrapper.classList.remove('is-open');
      }
    };
    document.addEventListener('pointerdown', handleTocOutsideClick, { passive: true });

const observerOptions = {
      // ΔΙΟΡΘΩΣΗ: Πολύ αυστηρότερο κάτω όριο (-70%). Η ενεργή ζώνη ανάγνωσης περιορίζεται 
      // αποκλειστικά στο πάνω 30% της οθόνης. Αποτρέπει τη λανθασμένη επισήμανση (κλοπή) αν 
      // υπάρχουν πολλά μικρά κεφάλαια/ασκήσεις ορατά ταυτόχρονα.
      rootMargin: '-79px 0px -70% 0px', 
      threshold: 0
    };

 let visibleHeadings = new Set();
   const headingObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        entry.isIntersecting ? visibleHeadings.add(entry.target.id) : visibleHeadings.delete(entry.target.id);
      });

      if (visibleHeadings.size > 0) {
        // ΔΙΟΡΘΩΣΗ: Επιλογή ΠΑΝΤΑ του πρώτου ορατού τίτλου (ορθή ιεραρχική σειρά ανάγνωσης από πάνω προς τα κάτω)
        const activeItem = tocLinks.find(item => visibleHeadings.has(item.heading.id));
        if (activeItem) {
          tocLinks.forEach(item => item.link.classList.remove('toc-active'));
          activeItem.link.classList.add('toc-active');
        }
    } else {
        entries.forEach(entry => {
          if (!entry.isIntersecting && entry.boundingClientRect.top > 80) {
            const index = tocLinks.findIndex(item => item.heading.id === entry.target.id);
            if (index > 0) {
              tocLinks.forEach(item => item.link.classList.remove('toc-active'));
              tocLinks[index - 1].link.classList.add('toc-active');
            }
          }
        });
      }
    }, observerOptions);

  // Βάζουμε τον Κατάσκοπο να παρακολουθεί όλους τους τίτλους
    headings.forEach(h => headingObserver.observe(h));

if (window.location.hash) {
      // Αποκωδικοποίηση (decode) του URL ώστε τα Ελληνικά IDs να αναγνωρίζονται σωστά
      let targetId = '';
      try {
        targetId = decodeURIComponent(window.location.hash.substring(1));
      } catch (e) {
        // Fallback: Αν το URL έχει μολυνθεί από μη έγκυρους χαρακτήρες/trackers, αποφεύγουμε το crash
        targetId = window.location.hash.substring(1);
      }
      const targetHeading = document.getElementById(targetId);
      if (targetHeading && headings.includes(targetHeading)) {
        const doScroll = () => {
          const targetPos = targetHeading.getBoundingClientRect().top + window.scrollY - 80;
          window.scrollTo({ top: targetPos, behavior: 'smooth' });
        };
        // ΠΡΟΣΘΗΚΗ: Αναμονή εγγυημένης φόρτωσης (εικόνες/γραμματοσειρές) αλλιώς η θέση υπολογίζεται λάθος
      if (document.readyState === 'complete') {
          setTimeout(doScroll, 100);
        } else {
          window.addEventListener('load', () => setTimeout(doScroll, 100));
        }
      }
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initAutoToC, { once: true });
  else initAutoToC();
})();
