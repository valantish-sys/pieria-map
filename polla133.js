// photo
;(() => {
  "use strict";
  let activeId = null;
  let activeClose = null;
  let activeContainer = null;
  let ignoreNextPop = false;

  window.addEventListener("popstate", (e) => {
    if (ignoreNextPop) {
      ignoreNextPop = false;
      e.stopImmediatePropagation();
      return;
    }
    if (activeId) {
      const fn = activeClose;
      activeId = null;
      activeClose = null;
      activeContainer = null;
      e.stopImmediatePropagation();
      fn?.(true);
    }
  }, true);

  window.addEventListener("pageshow", (e) => {
    if (e.persisted && activeId) {
      const fn = activeClose;
      activeId = null;
      activeClose = null;
      activeContainer = null;
      fn?.(true);
    }
  });

  document.addEventListener("click", (e) => {
    if (!activeId || !activeContainer) return;
    const link = e.target.closest?.("a[href]");
    if (!link || !activeContainer.contains(link)) return;
   const rawHref = link.getAttribute("href") || "";
    if (
      !rawHref ||
      rawHref.startsWith("#") ||
      rawHref.startsWith("javascript:") ||
      (link.target && link.target !== "_self") ||
      link.hasAttribute("download") ||
      link.matches?.("#album-lb-download, #lightbox-download, .my-custom-lightbox-download, [data-no-mbg]") ||
      e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey
    ) return;

   e.preventDefault();
    const dest = link.href;
    const isSamePageParent = dest.includes("#fb-post-") && (window.location.pathname === "/" || window.location.pathname === "");
    const fn = activeClose;
    const wasGuarded = Boolean(window.history.state && window.history.state._mbg === activeId);
    activeId = null;
    activeClose = null;
    activeContainer = null;
    fn?.(true);
    if (isSamePageParent && window._navigateToParentHash) {
      e.stopImmediatePropagation();
      window._navigateToParentHash(dest, wasGuarded);
      return;
    }
    if (wasGuarded) window.location.replace(dest);
    else window.location.href = dest;
  }, true);
  window._modalBackGuard = {
    open: (id, closeFn, containerEl = null) => {
      if (activeId === id) {
        activeClose = closeFn;
        activeContainer = containerEl;
        return;
      }
      const hadOther = Boolean(activeId && window.history.state && window.history.state._mbg === activeId);
      if (activeId && activeId !== id) activeClose?.(true);
      activeId = id;
      activeClose = closeFn;
      activeContainer = containerEl;
      try {
        const prev = (window.history.state && typeof window.history.state === "object") ? window.history.state : {};
        if (hadOther) window.history.replaceState({ ...prev, _mbg: id }, "");
        else window.history.pushState({ ...prev, _mbg: id }, "");
      } catch (err) {}
    },
    close: (id) => {
      if (activeId !== id) return;
      activeId = null;
      activeClose = null;
      activeContainer = null;
      if (window.history.state && window.history.state._mbg === id) {
        ignoreNextPop = true;
        try { window.history.back(); } catch (err) { ignoreNextPop = false; }
        setTimeout(() => { ignoreNextPop = false; }, 350);
      }
    },
  navigateTo: (id, dest) => {
      const isSamePageParent = String(dest || "").includes("#fb-post-") && (window.location.pathname === "/" || window.location.pathname === "");
      const fn = activeId === id ? activeClose : null;
      const wasGuarded = Boolean(window.history.state && window.history.state._mbg === id);
      if (activeId === id) {
        activeId = null;
        activeClose = null;
        activeContainer = null;
      }
      fn?.(true);
      if (isSamePageParent && window._navigateToParentHash) {
        window._navigateToParentHash(dest, wasGuarded);
        return;
      }
      if (wasGuarded) window.location.replace(dest);
      else window.location.href = dest;
    }
  };
})();

;(() => {
  "use strict";
  const inFlightCtrls = new Set();
  const exitHooks = new Set();
  let leavingPage = false;
  let resetTimer = null;

  window._isNavLeaving = () => leavingPage;
  window._onPageExit = (fn) => { if (typeof fn === "function") exitHooks.add(fn); };
  window._trackBgCtrl = (ctrl) => {
    if (ctrl) inFlightCtrls.add(ctrl);
    return ctrl;
  };

  window._bgFetch = (url, opts = {}, timeoutMs = 0) => {
    if (leavingPage) return Promise.reject(new DOMException("PageLeaving", "AbortError"));
    const ctrl = new AbortController();
    inFlightCtrls.add(ctrl);
    const timer = timeoutMs > 0 ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    if (opts.signal) {
      if (opts.signal.aborted) ctrl.abort();
      else opts.signal.addEventListener("abort", () => ctrl.abort(), { once: true });
    }
    return fetch(url, { ...opts, signal: ctrl.signal }).finally(() => {
      if (timer) clearTimeout(timer);
      inFlightCtrls.delete(ctrl);
    });
  };

  window._abortBgRequests = (isFinalUnload = false) => {
    if (window.isUploadingPhoto) return;
    leavingPage = true;
    clearTimeout(resetTimer);
    inFlightCtrls.forEach(c => { try { c.abort(); } catch (e) {} });
    inFlightCtrls.clear();
    exitHooks.forEach(fn => { try { fn(isFinalUnload); } catch (e) {} });
    if (!isFinalUnload) {
      resetTimer = setTimeout(() => { leavingPage = false; }, 2500);
    }
  };

 document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.("a[href]");
    if (!a || a.hasAttribute("download")) return;
    const tgt = (a.getAttribute("target") || "").toLowerCase();
    if (tgt && tgt !== "_self") return;
    const raw = (a.getAttribute("href") || "").trim();
    if (!raw || raw.startsWith("#") || /^(?:javascript|mailto|tel|viber|sms):/i.test(raw)) return;
    let destUrl;
    try {
      destUrl = new URL(raw, window.location.origin);
      if (destUrl.origin === window.location.origin && destUrl.pathname === window.location.pathname && destUrl.search === window.location.search) return;
      if (/\.(?:jpe?g|png|gif|webp|pdf|docx?|xlsx?|pptx?|zip|rar)(?:[?#]|$)/i.test(destUrl.pathname)) return;
    } catch (err) { return; }
  setTimeout(() => {
      if (!e.defaultPrevented) window._abortBgRequests(false);
    }, 0);
  }, false);

  window.addEventListener("pagehide", (e) => {
    window._abortBgRequests(!e.persisted);
  });

  window.addEventListener("pageshow", () => {
    clearTimeout(resetTimer);
    leavingPage = false;
  });
})();

;(() => {
  "use strict";
  if (window.location.pathname !== "/") return;
  const preApplyHiddenGadgets = () => {
    if (document.body?.classList.contains("mob-gadgets-hidden")) return;
    try {
      if (sessionStorage.getItem("mgs_tab_hidden") !== "1") return;
    } catch (e) { return; }
    const mainSection = document.getElementById("main");
    if (!mainSection || !document.body) return;
    mainSection.querySelectorAll(".school-stats-wrapper, .fb-pro-v1, #school-album, .callout-action").forEach(el => {
      el.closest(".widget")?.classList.add("mgs-keep-visible");
    });
    document.body.classList.add("mob-gadgets-hidden");
  };
 if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", preApplyHiddenGadgets, { once: true });
  } else {
    preApplyHiddenGadgets();
  }
})();

;(() => {
  "use strict";
  const tryMountAdminNavbar = () => {
    const adminWrap = document.querySelector(".item-control.blog-admin");
    if (!adminWrap || document.getElementById("navbar-iframe")) return true;
    if (window.getComputedStyle(adminWrap).display === "none") return false;

    let container = document.getElementById("navbar-iframe-container");
    if (!container) {
      const sec = document.getElementById("navbar") || adminWrap;
      sec.innerHTML = '<div class="widget Navbar" id="Navbar1"><div id="navbar-iframe-container"></div></div>';
      container = document.getElementById("navbar-iframe-container");
    }
    if (!document.getElementById("admin-navbar-css")) {
      const st = document.createElement("style");
      st.id = "admin-navbar-css";
      st.textContent = "#navbar-iframe-container{height:30px}#navbar-iframe{width:100%;height:30px;border:0;display:block}";
      document.head.appendChild(st);
    }
    loadExternalScriptOnce("https://apis.google.com/js/platform.js").then((ok) => {
      if (!ok || !window.gapi?.load) return;
      window.gapi.load("gapi.iframes:gapi.iframes.style.bubble", () => {
        if (window.gapi?.iframes?.getContext && !document.getElementById("navbar-iframe")) {
          window.gapi.iframes.getContext().openChild({
            url: `https://www.blogger.com/navbar/1767272915114010290?origin=${window.location.origin}`,
            where: container,
            id: "navbar-iframe"
          });
        }
      });
    });
    return true;
  };

 const bootAdminNavbar = () => {
    const run = () => {
      const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 300));
      idle(() => {
        if (!tryMountAdminNavbar()) setTimeout(tryMountAdminNavbar, 1200);
      });
    };
    if (document.readyState === "complete") run();
    else window.addEventListener("load", run, { once: true });
  };
  bootAdminNavbar();
})();

// photo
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

  const getMergedAlbumViewPhotos = (viewId, allApproved, limit) => {
    const hasMore = allApproved.length > limit;
    const approvedSlice = hasMore ? allApproved.slice(0, limit) : allApproved;
    let rawPending = readRawPendingAlbum();
    if (!rawPending.length) return { photos: approvedSlice, hasMore };

    if (Array.isArray(allApproved) && allApproved.length) {
      const appIds = new Set(allApproved.map(p => p.id).filter(Boolean));
      const appUrls = new Set(allApproved.map(p => p.url).filter(Boolean));
      const stillPending = rawPending.filter(m => !appIds.has(m.id) && !appUrls.has(m.url));
      if (stillPending.length !== rawPending.length) {
        persistPendingAlbum(stillPending);
        rawPending = stillPending;
      }
    }
    if (!rawPending.length) return { photos: approvedSlice, hasMore };

    const myForTheme = [];
    for (let i = 0; i < rawPending.length; i++) {
      const m = rawPending[i];
      if (!viewId || m.themeId === viewId) {
        myForTheme.push({ id: m.id, url: m.url, caption: m.caption || "", angle: 0, _pending: true });
      }
    }
    return { photos: myForTheme.length ? myForTheme.concat(approvedSlice) : approvedSlice, hasMore };
  };
  let liteActiveThemeId = "";
  let liteCurrentViewId = "";
 let liteDbLimit = window.innerWidth <= 768 ? 1 : 3;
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
      lb.style.cssText = "position: fixed !important; top: 0 !important; left: 0 !important; width: 100% !important; height: 100% !important; background: rgba(0,0,0,0.92) !important; z-index: 2147483647 !important; display: none; justify-content: center !important; align-items: center !important; flex-direction: column; opacity: 0; transition: opacity 0.3s ease; touch-action: pan-x pan-y pinch-zoom !important; overscroll-behavior: none !important;";
      lb.innerHTML = `
        <div class="album-lb-topbar" onclick="event.stopPropagation()">
          <a id="album-lb-download" href="#" title="Λήψη φωτογραφίας" aria-label="Λήψη φωτογραφίας">📥</a>
          <span id="album-lb-counter"></span>
        </div>
        <span style="position: absolute; top: 20px; right: 30px; color: white; font-size: 50px; cursor: pointer; text-shadow: 0 2px 10px rgba(0,0,0,0.8); transition: color 0.2s; z-index: 10; line-height: 1;" onmouseover="this.style.color='#e74c3c'" onmouseout="this.style.color='white'" onclick="window.closeAlbumLightbox()">&times;</span>
        <div class="lightbox-arrow1" style="position: absolute; left: 10px; color: white; font-size: 50px; cursor: pointer; padding: 20px; z-index: 10; user-select: none; text-shadow: 0 2px 5px rgba(0,0,0,0.5);" onclick="window.changeLightboxImage(-1, event)">&#10094;</div>
        <div style="position: relative; display: flex; flex-direction: column; align-items: center;">
          <img id="album-dynamic-img" src="" draggable="false" style="max-width: 85vw !important; max-height: 75vh !important; object-fit: contain; background-size: contain; background-position: center; background-repeat: no-repeat; border-radius: 8px; box-shadow: 0 10px 40px rgba(0,0,0,0.8); transition: transform 0.24s ease, opacity 0.18s ease; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;" onclick="event.stopPropagation()" />
          <div id="album-dynamic-caption" onclick="event.stopPropagation()" style="color: white; font-family: 'Caveat', cursive; font-size: 32px; margin-top: 15px; text-shadow: 0 2px 5px rgba(0,0,0,0.8); text-align: center; max-width: 85vw; word-wrap: break-word;"></div>
        </div>
        <div class="lightbox-arrow1" style="position: absolute; right: 10px; color: white; font-size: 50px; cursor: pointer; padding: 20px; z-index: 10; user-select: none; text-shadow: 0 2px 5px rgba(0,0,0,0.5);" onclick="window.changeLightboxImage(1, event)">&#10095;</div>
      `;
      lb.onclick = window.closeAlbumLightbox;
      lb.addEventListener("touchstart", e => {
        if ((e.touches && e.touches.length > 1) || (window.visualViewport && window.visualViewport.scale > 1.01)) {
          lbTouchStartX = -1;
          return;
        }
        lbTouchStartX = e.changedTouches[0].clientX;
        lbTouchStartY = e.changedTouches[0].clientY;
      }, { passive: true });
      lb.addEventListener("touchmove", e => {
        if (e.touches && e.touches.length > 1) lbTouchStartX = -1;
      }, { passive: true });
      lb.addEventListener("touchend", e => {
        if (lbTouchStartX < 0 || (window.visualViewport && window.visualViewport.scale > 1.01)) return;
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
    }

    if (window.lightboxCloseTimer) clearTimeout(window.lightboxCloseTimer);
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
    const list = window.albumPhotosList || [];
    document.querySelectorAll(".lightbox-arrow1").forEach(arrow => {
      arrow.style.display = list.length > 1 ? "block" : "none";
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
      currentImg.style.backgroundImage = (!isDecoded && thumbUrl) ? `url("${thumbUrl}")` : "none";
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

  const initSchoolAlbumApp = () => {
    // Τρέχει ΑΥΣΤΗΡΑ μόνο όταν χρειαστεί ανέβασμα φωτογραφίας (ή fallback)
    if (!document.getElementById("school-album") || window._schoolAlbumInitialized) return;

    const retries = (initSchoolAlbumApp._retries || 0) + 1;
    initSchoolAlbumApp._retries = retries;
    if (typeof firebase === "undefined" || typeof firebase.database !== "function" || (typeof firebase.auth !== "function" && retries <= 6)) {
      if (retries <= 20) setTimeout(initSchoolAlbumApp, 300);
      return;
    }
    window._schoolAlbumInitialized = true;

    // --- 2. ΤΑ ΚΛΕΙΔΙΑ FIREBASE (Επώνυμο App για μηδενική σύγκρουση) ---
    const firebaseConfigPub = {
      apiKey: "AIzaSyCnlza3LeY9oDCUVxQ0ag-11vigcjf6RV0",
      authDomain: "photos-fbb91.firebaseapp.com",
      databaseURL: "https://photos-fbb91-default-rtdb.europe-west1.firebasedatabase.app",
      projectId: "photos-fbb91",
      storageBucket: "photos-fbb91.firebasestorage.app",
      messagingSenderId: "564601708050",
      appId: "1:564601708050:web:7b75eed88836803bd902cb"
    };

    const albumApp = firebase.apps.find(a => a.name === "SchoolAlbumApp")
      || firebase.initializeApp(firebaseConfigPub, "SchoolAlbumApp");
    const dbPub = firebase.database(albumApp);
    const authPub = typeof firebase.auth === "function" ? firebase.auth(albumApp) : null;

    let currentUserUid = null;

    // --- ΑΟΡΑΤΗ ΣΥΝΔΕΣΗ Ή "GUEST" FALLBACK ---
    const getGuestUid = () => {
      try {
        let uid = localStorage.getItem("guest_fallback_uid");
        if (!uid) {
          uid = "guest_" + Date.now();
          localStorage.setItem("guest_fallback_uid", uid);
        }
        return uid;
      } catch (e) {
        return "guest_" + Date.now();
      }
    };

    let authPromise = new Promise((resolve) => {
      if (!authPub) {
        currentUserUid = getGuestUid();
        resolve(currentUserUid);
        return;
      }

      let fallbackTimer = setTimeout(() => {
        if (!currentUserUid) {
          currentUserUid = getGuestUid();
          resolve(currentUserUid);
        }
      }, 10000);

      authPub.setPersistence(firebase.auth.Auth.Persistence.LOCAL)
    .catch(() => authPub.setPersistence(firebase.auth.Auth.Persistence.NONE))
    .then(() => {
      authPub.onAuthStateChanged(user => {
        if (user) {
          clearTimeout(fallbackTimer);
          // Ελέγχουμε αν είχαμε μπει ως επισκέπτες λόγω καθυστέρησης του Firefox
          let wasGuest = (currentUserUid && currentUserUid.startsWith("guest_"));
          currentUserUid = user.uid;
          resolve(user.uid);
          
          // ΜΑΓΙΚΟ: Αν ο Firefox μόλις τώρα ταυτοποιήθηκε στο παρασκήνιο, φορτώνουμε ξανά αυτόματα!
          if (wasGuest && typeof initAlbumSettings === "function") {
             initAlbumSettings();
          }
        } else {
          authPub.signInAnonymously().catch(err => {
            clearTimeout(fallbackTimer);
            if (!currentUserUid) {
               currentUserUid = getGuestUid();
               resolve(currentUserUid);
            }
          });
        }
      });
    })
    .catch(err => {
       clearTimeout(fallbackTimer);
       if (!currentUserUid) {
          currentUserUid = getGuestUid();
          resolve(currentUserUid);
       }
    });
});

let activeThemeId = liteActiveThemeId || "";
let currentViewId = liteCurrentViewId || "";
let currentDbLimit = Math.max(liteDbLimit, (window.innerWidth <= 768 ? 1 : 3) + (window._pendingAlbumMore ? (window.innerWidth <= 768 ? 4 : 9) : 0));
delete window._pendingAlbumMore;
let activeQuery = null;
let newPhotoListener = null;
// --- 🛡️ ΑΝΑΒΑΘΜΙΣΜΕΝΟΣ ΜΗΧΑΝΙΣΜΟΣ ΑΣΦΑΛΕΙΑΣ ΦΟΡΤΩΣΗΣ (WATCHDOG 2.0) ---
let loadingWatchdog = null;
let stuckWatchdog = null; // Νέο χρονόμετρο για ολικό κόλλημα

window.startWatchdog = function() {
  clearTimeout(loadingWatchdog);
  clearTimeout(stuckWatchdog);
  
  loadingWatchdog = setTimeout(() => {
    console.warn("Η σύνδεση καθυστερεί ή κόπηκε. Ενεργοποίηση Watchdog 2.0...");
    
   // ⚡ ΑΥΤΟΜΑΤΟ ΗΛΕΚΤΡΟΣΟΚ ΣΤΟ ΠΑΡΑΣΚΗΝΙΟ (Μόνο στη βάση του Άλμπουμ!)
    if (dbPub) {
        console.log("Αυτόματο κλείσιμο και άνοιγμα σύνδεσης...");
        dbPub.goOffline();
        setTimeout(() => dbPub.goOnline(), 500);
    }
    
    const grid = document.getElementById("masonry-grid");
    const emptyState = document.getElementById("empty-state");
    const btnLoadMore = document.getElementById("btn-load-more");
    const uploadBtn = document.getElementById("btn-upload");
    
  // 🌟 ΕΞΥΠΝΗ ΠΡΟΣΤΑΣΙΑ: Αν ο χρήστης βλέπει ΗΔΗ φωτογραφίες, ΔΕΝ καταστρέφουμε το UI!
 // 🌟 ΕΞΥΠΝΗ ΠΡΟΣΤΑΣΙΑ: Αν ο χρήστης βλέπει ΗΔΗ φωτογραφίες, ΔΕΝ καταστρέφουμε το UI!
    if (grid && grid.children.length > 0 && ((window.allFetchedAlbumPhotos && window.allFetchedAlbumPhotos.length > 0) || grid.dataset.cachedPainted === "1")) {
        window.ensureSwalLoaded?.().then(() => {
            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    title: 'Αργή Σύνδεση ⏳',
                    text: 'Ο συγχρονισμός καθυστερεί, αλλά μπορείτε να δείτε τις φορτωμένες αναμνήσεις.',
                    icon: 'warning',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 4000
                });
            }
        });
        return; // Σταματάμε εδώ για να μη σβήσουμε τις φωτογραφίες!
    }
    
    // Αν η σελίδα είναι άδεια, κρύβουμε τα στοιχεία
    if (grid) grid.style.display = "none";
    if (btnLoadMore) btnLoadMore.style.display = "none";
    if (uploadBtn) uploadBtn.style.display = "none";
    
    if (emptyState) {
      if (!emptyState.dataset.originalHtml) emptyState.dataset.originalHtml = emptyState.innerHTML;
      emptyState.style.display = "block";
      
      // Διαγνωστικός έλεγχος ίντερνετ
      const isOffline = !navigator.onLine;
      
      emptyState.innerHTML = `
        <div style="text-align: center; padding: 30px 20px; border: 2px dashed ${isOffline ? '#e74c3c' : '#f39c12'}; border-radius: 12px; background: #fffdf5; max-width: 480px; margin: 0 auto; box-shadow: 0 4px 15px rgba(0,0,0,0.05);">
          <style>
            @keyframes pulseWatchdog { 0% { transform: scale(1); opacity: 0.8; } 50% { transform: scale(1.15); opacity: 1; } 100% { transform: scale(1); opacity: 0.8; } }
          </style>
          <div style="font-size: 45px; margin-bottom: 15px; animation: pulseWatchdog 1.5s infinite ease-in-out;">
            ${isOffline ? '📡' : '🦊'}
          </div>
          <h3 style="color: #333; margin: 0 0 10px 0; font-family: sans-serif; font-size: 19px;">
            ${isOffline ? 'Εκτός Σύνδεσης!' : 'Η σύνδεση καθυστερεί...'}
          </h3>
          <p style="color: #666; font-size: 14px; margin-bottom: 20px; font-family: sans-serif; line-height: 1.5;">
            ${isOffline 
              ? 'Φαίνεται πως δεν έχεις πρόσβαση στο internet αυτή τη στιγμή. Έλεγξε το δίκτυό σου.' 
              : 'Ο browser σου ελέγχει αυστηρά τη σύνδεση ή κάποιο Adblocker την καθυστερεί.<br><b>Η προσπάθεια συνεχίζεται!</b>'}
          </p>
          
          <!-- ΦΑΣΗ 2: Κουμπιά απεγκλωβισμού -->
          <div id="watchdog-recovery" style="display: ${isOffline ? 'block' : 'none'}; margin-top: 15px; border-top: 1px solid #eee; padding-top: 20px;">
             <p style="font-size: 13px; color: #888; margin-bottom: 12px;">Αν η σελίδα έχει κολλήσει εντελώς:</p>
             <button id="btn-watchdog-retry" onclick="window.forceRetryConnection()" style="background: #1e6cff; color: white; border: none; padding: 10px 20px; border-radius: 8px; font-size: 14px; font-weight: bold; cursor: pointer; margin-right: 10px; box-shadow: 0 4px 10px rgba(30,108,255,0.3); transition: 0.2s;">
               ⚡ Επανασύνδεση
             </button>
             <button onclick="window.location.reload(true)" style="background: white; color: #333; border: 1px solid #ccc; padding: 10px 20px; border-radius: 8px; font-size: 14px; font-weight: bold; cursor: pointer; transition: 0.2s;">
               🔄 Ανανέωση
             </button>
          </div>
        </div>
      `;

      // Αν δεν είναι offline, εμφανίζουμε τα κουμπιά μετά από +7 δευτερόλεπτα (Σύνολο 15s)
      if (!isOffline) {
        stuckWatchdog = setTimeout(() => {
          const recoveryDiv = document.getElementById("watchdog-recovery");
          if (recoveryDiv) recoveryDiv.style.display = "block";
        }, 15000); 
      }
    }
  }, 8000); 
};

window.stopWatchdog = function() {
  clearTimeout(loadingWatchdog); 
  clearTimeout(stuckWatchdog);
  
// Επαναφορά του original empty state HTML (Αν η σύνδεση πέτυχε ενώ έδειχνε το watchdog)
  const emptyState = document.getElementById("empty-state");
  // ΔΙΟΡΘΩΣΗ: Ελέγχουμε τόσο για την αλεπού (αργή σύνδεση) όσο και για τον δορυφόρο (απώλεια σύνδεσης)
  if (emptyState && emptyState.dataset.originalHtml && (emptyState.innerHTML.includes("🦊") || emptyState.innerHTML.includes("📡"))) {
      emptyState.innerHTML = emptyState.dataset.originalHtml;
  }
};

// 🌟 ΝΕΑ ΣΥΝΑΡΤΗΣΗ: Χειροκίνητη επαναφορά (Soft Reset / Απεγκλωβισμός)
window.forceRetryConnection = function() {
    const btn = document.getElementById('btn-watchdog-retry');
    if(btn) {
        btn.innerHTML = 'Προσπάθεια... ⏳';
        btn.style.opacity = '0.7';
        btn.style.pointerEvents = 'none'; // Αποτρέπουμε τα spam clicks
    }

    if (!navigator.onLine) {
        setTimeout(() => {
            if(btn) {
                btn.innerHTML = 'Αποτυχία. Ελέγξτε το Ίντερνετ 📡';
                btn.style.background = '#e74c3c';
                btn.style.opacity = '1';
                btn.style.pointerEvents = 'auto';
            }
        }, 1000);
        return;
    }

 // Κρίσιμο: "Σκοτώνουμε" τις παλιές "κολλημένες" συνδέσεις για να ξεμπουκώσουν τα WebSockets
    if (activeQuery) activeQuery.off();
    if (dbPub) dbPub.ref("album_settings").off();
    
    // ⚡ ΜΑΓΙΚΟ ΚΟΛΠΟ ΓΙΑ ΑΡΓΑ PC: Κλείνουμε και ξανανοίγουμε βίαια ΜΟΝΟ τη σύνδεση του Άλμπουμ!
    if (dbPub) {
        dbPub.goOffline(); // Κόβουμε τη νεκρή γραμμή 🔌
        
        // Δίνουμε στο PC μισό δευτερόλεπτο να πάρει "ανάσα"
        setTimeout(() => {
            dbPub.goOnline(); // Ανοίγουμε μια ολοκαίνουρια γραμμή! ⚡
            
            // Ξανακαλούμε τη βάση από το 0!
            if (typeof initAlbumSettings === "function") {
                initAlbumSettings();
            }
        }, 500);
    } else {
        // Fallback (αν δεν φορτώσει η βιβλιοθήκη)
        if (typeof initAlbumSettings === "function") {
            initAlbumSettings();
        }
    }
    
    // Αν η βάση δεν απαντήσει ούτε τώρα μετά από 5 δευτερόλεπτα, προτρέπουμε σε Ανανέωση
    setTimeout(() => {
        if (document.getElementById('btn-watchdog-retry')) {
            const retryBtn = document.getElementById('btn-watchdog-retry');
            retryBtn.innerHTML = '🔄 Ανανέωση Σελίδας';
            retryBtn.style.background = '#e74c3c';
            retryBtn.style.opacity = '1';
            retryBtn.style.pointerEvents = 'auto';
            
            // Το κουμπί γίνεται Hard Reload και καθαρίζει την cache της συγκεκριμένης σελίδας
            retryBtn.onclick = () => window.location.reload(true);
        }
    }, 5000);
};

// --- 1. ΔΙΟΡΘΩΣΗ ΓΙΑ ΤΟ ΚΟΛΛΗΜΑ ΤΗΣ ΑΡΧΙΚΗΣ ΦΟΡΤΩΣΗΣ ---
const initAlbumSettings = () => {
  window.startWatchdog();
  // ΔΙΟΡΘΩΣΗ: Κλείνουμε τυχόν παλιό listener για να αποτρέψουμε memory leak σε περίπτωση επανάκλησης!
  dbPub.ref("album_settings").off("value");
  dbPub.ref("album_settings").on("value", snap => {
    const data = snap.val();
    
    // ΔΙΟΡΘΩΣΗ: Πρέπει να σταματάει το χρονόμετρο ΑΜΕΣΩΣ αν το άλμπουμ έρθει άδειο!
  if(!data || !data.themes) {
      window.stopWatchdog();
      return;
    }
    
    // Fallback: Αν το ενεργό άλμπουμ διεγράφη, δείχνουμε το πιο πρόσφατο από το αρχείο
  activeThemeId = data.current_theme ? data.current_theme.id : null;
    
    // ΠΡΟΣΘΗΚΗ: Τοπική μεταβλητή για το UI. Το activeThemeId παραμένει null ώστε να κρυφτεί το κουμπί Upload!
    let initialViewId = activeThemeId; 
    if (!initialViewId) {
      const available = Object.keys(data.themes).sort((a,b) => data.themes[b].timestamp - data.themes[a].timestamp);
      if(available.length > 0) initialViewId = available[0];
      else { window.stopWatchdog(); return; }
    }
    
    if(!currentViewId) currentViewId = initialViewId;
    const selector = document.getElementById("theme-selector");
    if (!selector) {
      window.stopWatchdog();
      return; 
    }
    
   selector.innerHTML = "";
    if(data.themes[activeThemeId]) {
      // 🛡️ ΣΟΒΑΡΗ ΔΙΟΡΘΩΣΗ 5: Προστασία από "σπάσιμο" της HTML αν το όνομα του άλμπουμ έχει < ή εισαγωγικά!
      selector.innerHTML += `<option value="${activeThemeId}">✨ Τρέχον: ${window.albumEscapeHTML(data.themes[activeThemeId].name)}</option>`;
    }
    
    let archiveGroup = `<optgroup label="🗂️ Αρχείο (Παλαιότερα)">`;
    let hasArchive = false;
    
    const sortedThemes = Object.keys(data.themes)
      .filter(key => key !== activeThemeId)
      .sort((a, b) => data.themes[b].timestamp - data.themes[a].timestamp);

   sortedThemes.forEach(key => {
      archiveGroup += `<option value="${key}">${window.albumEscapeHTML(data.themes[key].name)}</option>`;
      hasArchive = true;
    });
    
    archiveGroup += `</optgroup>`;
    if(hasArchive) selector.innerHTML += archiveGroup;

 if (!data.themes || !data.themes[currentViewId]) {
       currentViewId = initialViewId; // Ασφαλής μετάβαση στο πιο πρόσφατο διαθέσιμο θέμα
   }
  selector.value = currentViewId;
   const curThemeName = data.themes[currentViewId]?.name || "";
   const displayTheme = document.getElementById("display-theme");
   if (displayTheme && curThemeName) displayTheme.innerText = curThemeName;
   window._syncAlbumSeason(curThemeName);

   window.loadPhotos();
  }, (error) => {
    // ΝΕΑ ΠΡΟΣΘΗΚΗ: Αν η βάση αρνηθεί την πρόσβαση, σταματάμε αμέσως το 15άρι Watchdog!
    console.error("Σφάλμα πρόσβασης Firebase:", error);
    window.stopWatchdog();
  }); // Εδώ κλείνει το .on της Firebase
};

// Περιμένουμε το DOM να είναι έτοιμο ΚΑΙ το Auth να ολοκληρωθεί!
const startAppSafely = async () => {
  await authPromise; // <-- ΠΡΟΣΘΗΚΗ: Το script "φρενάρει" εδώ μέχρι να τελειώσει το Auth!
  initAlbumSettings();
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startAppSafely);
} else {
  startAppSafely();
}
// --- ΑΛΛΑΓΗ ΘΕΜΑΤΟΣ ΑΠΟ ΤΟ MENU ---
window.changeTheme = function() {
  const selector = document.getElementById("theme-selector");
  if (!selector) return;

  currentViewId = selector.value;
 currentDbLimit = window.innerWidth <= 768 ? 1 : 3; // Επαναφορά ορίου φόρτωσης
  window.allFetchedAlbumPhotos = []; 
  
// 🛡️ ΣΟΒΑΡΗ ΔΙΟΡΘΩΣΗ 4: Ακαριαίο καθάρισμα του DOM. Αλλιώς βλέπει "φαντάσματα" του παλιού άλμπουμ όσο περιμένει!
  const grid = document.getElementById("masonry-grid");
  if (grid) grid.innerHTML = "";
  
  // ΔΙΟΡΘΩΣΗ: Εμφάνιση loading state όσο αναμένουμε τα νέα δεδομένα από τη Firebase
  const emptyState = document.getElementById("empty-state");
  if (emptyState) {
      if (!emptyState.dataset.originalHtml) emptyState.dataset.originalHtml = emptyState.innerHTML;
      emptyState.innerHTML = `<div style="text-align: center; padding: 40px; color: #666;"><span style="font-size: 40px; animation: pulseWatchdog 1.5s infinite ease-in-out;">⏳</span><br><br>Οι αναμνήσεις φορτώνουν...</div>`;
      emptyState.style.display = "block";
  }
  
  const btnLoadMore = document.getElementById("btn-load-more");
  if (btnLoadMore) btnLoadMore.style.display = "none"; // Αποτροπή κλικ κατά την εναλλαγή θέματος

  // Κρύβουμε το κουμπί ανέβασματος αν βλέπουμε παλιό (αρχειοθετημένο) άλμπουμ
  const btn = document.getElementById("btn-upload");
  if (btn) {
    if (currentViewId === activeThemeId) {
        btn.style.display = "flex";
    } else {
        btn.style.display = "none";
    }
  }
  
dbPub.ref("album_settings/themes/" + currentViewId).once("value", snap => {
    const displayTheme = document.getElementById("display-theme");
    if (snap.exists()) {
      const tName = snap.val().name || "";
      if (displayTheme) displayTheme.innerText = tName;
      window._syncAlbumSeason(tName);
    }
  });
  
  window.loadPhotos();
};
window.allFetchedAlbumPhotos = []; // Αποθήκη μνήμης (cache)

window.loadPhotos = function(isLoadMore = false) {
  if (isLoadMore) {
    window.renderPhotos(true);
    return;
  }
  window.startWatchdog();
  if (activeQuery) activeQuery.off();
  if (newPhotoListener) { newPhotoListener.off(); newPhotoListener = null; } 

// 🚀 Το απόλυτο Query: Φέρνει ΜΟΝΟ όσες ανήκουν στο άλμπουμ ΚΑΙ είναι εγκεκριμένες (90% οικονομία δεδομένων)!
  activeQuery = dbPub.ref("album_photos").orderByChild("theme_status").equalTo(currentViewId + "_approved");

  activeQuery.on("value", snap => {
      let allFetched = [];
      snap.forEach(child => {
          let photoData = child.val(); photoData.id = child.key;
          allFetched.push(photoData); // Έφυγε το if, γιατί το Firebase μας έφερε ΗΔΗ τα σωστά!
      });
      
      let newFetched = allFetched.reverse();
      
      // ΔΙΟΡΘΩΣΗ: Προστασία από live "κλοπή" φωτογραφίας
      if (window.allFetchedAlbumPhotos && window.allFetchedAlbumPhotos.length > 0) {
          let diff = newFetched.length - window.allFetchedAlbumPhotos.length;
          if (diff > 0) currentDbLimit += diff;
      }

      window.allFetchedAlbumPhotos = newFetched;
      window.renderPhotos(false); 
  }, (error) => {
      // ⚠️ ΠΡΟΣΘΗΚΗ: Πιάνουμε το σφάλμα και κλείνουμε αμέσως το Watchdog!
      console.warn("Αναμονή ταυτοποίησης για τις φωτογραφίες...");
      window.stopWatchdog();
  });
}

// 2. ΝΕΑ ΣΥΝΑΡΤΗΣΗ: Αστραπιαία εμφάνιση 
// 2. ΝΕΑ ΣΥΝΑΡΤΗΣΗ: Αστραπιαία εμφάνιση 
window.renderPhotos = function(isLoadMore) {
  window.stopWatchdog();
  const grid = document.getElementById("masonry-grid");
  if (!grid) return;
  const emptyState = document.getElementById("empty-state");
  const btnLoadMore = document.getElementById("btn-load-more");

const uploadBtn = document.getElementById("btn-upload");
  if (uploadBtn) {
    uploadBtn.style.display = (Boolean(activeThemeId) && currentViewId === activeThemeId) ? "flex" : "none";
  }

let allFetched = window.allFetchedAlbumPhotos || [];
 const mergedView = getMergedAlbumViewPhotos(currentViewId, allFetched, currentDbLimit);
 let hasMore = mergedView.hasMore;
 let photos = mergedView.photos;
 if (photos.length > 0) grid.dataset.cachedPainted = "1";
 
 // 🛡️ Αποτροπή Αποσυγχρονισμού. Αν ανέβει νέα φώτο Live όσο το Lightbox είναι ανοιχτό,
 // διορθώνουμε τον δείκτη αλλιώς ο χρήστης θα κάνει swipe σε λάθος φωτογραφίες!
let lb = document.getElementById('album-dynamic-lightbox');
 if (lb && lb.style.display === 'flex' && window.albumPhotosList && window.albumPhotosList[currentLightboxIndex]) {
     let currentViewingId = window.albumPhotosList[currentLightboxIndex].id;
     window.albumPhotosList = photos; // Σωστό: Μόνο όσες είναι ορατές στο grid
   let newIndex = window.albumPhotosList.findIndex(p => p.id === currentViewingId);
     if (newIndex !== -1) {
        currentLightboxIndex = newIndex;
        window.updateLightboxContent(); 
     } else {
        window.closeAlbumLightbox();
     }
 } else {
     window.albumPhotosList = photos; // Σωστό: Μόνο όσες είναι ορατές στο grid
 }
 
const newIdSet = new Set(photos.map(p => p.id));
  const existingMap = new Map();
  Array.from(grid.children).forEach(el => {
    if (!newIdSet.has(el.dataset.id)) el.remove();
    else existingMap.set(el.dataset.id, el);
  });

  photos.forEach((photo, index) => {
    if (!photo || !photo.url) return;
    const isPend = Boolean(photo._pending);
    const optimizedUrl = window._buildAlbumImgUrl(photo.url, photo.angle, false);
    const safeCaption = photo.caption ? window.albumEscapeHTML(photo.caption) : "";
    const existingEl = existingMap.get(photo.id);

    if (existingEl) {
      existingEl.onclick = (e) => { e.stopPropagation(); window.openAlbumLightbox(index); };
      existingEl.className = isPend ? "polaroid-item is-pending-polaroid" : "polaroid-item";

      const existingBadge = existingEl.querySelector(".polaroid-pending-badge");
      if (isPend && !existingBadge) {
        existingEl.insertAdjacentHTML("afterbegin", `<div class="polaroid-pending-badge">⏳ Σε αναμονή έγκρισης</div>`);
      } else if (!isPend && existingBadge) {
        existingBadge.remove();
      }

      const existingImg = existingEl.querySelector("img");
      if (existingImg && existingImg.getAttribute("src") !== optimizedUrl) {
        existingImg.src = optimizedUrl;
      }

      const existingCaption = existingEl.querySelector(".polaroid-caption");
      if (existingCaption) {
        if (!safeCaption) existingCaption.remove();
        else if (existingCaption.innerHTML !== safeCaption) existingCaption.innerHTML = safeCaption;
      } else if (safeCaption) {
        existingEl.insertAdjacentHTML("beforeend", `<div class="polaroid-caption">${safeCaption}</div>`);
      }

      if (grid.children[index] !== existingEl) grid.insertBefore(existingEl, grid.children[index] || null);
    } else {
      const newDiv = document.createElement("div");
      newDiv.className = isPend ? "polaroid-item is-pending-polaroid" : "polaroid-item";
      newDiv.dataset.id = photo.id;
      newDiv.style.animationDelay = `${!isLoadMore ? index * 0.08 : 0}s`;
      newDiv.onclick = (e) => { e.stopPropagation(); window.openAlbumLightbox(index); };
      newDiv.innerHTML = `${isPend ? `<div class="polaroid-pending-badge">⏳ Σε αναμονή έγκρισης</div>` : ""}<img src="${optimizedUrl}" loading="lazy" decoding="async" alt="Σχολική Ανάμνηση">${safeCaption ? `<div class="polaroid-caption">${safeCaption}</div>` : ""}`;
    if (isPend) {
        newDiv.querySelector("img")?.addEventListener("error", () => {
          dropPendingAlbumPhoto(photo.id);
          window.renderPhotos(false);
        }, { once: true });
      }

      if (grid.children[index]) grid.insertBefore(newDiv, grid.children[index]);
      else grid.appendChild(newDiv);
    }
  });

if (photos.length > 0) {
    if (grid) grid.style.display = "block";
    if (emptyState) emptyState.style.display = "none";
    if (btnLoadMore) btnLoadMore.style.display = hasMore ? "block" : "none";
  } else {
    if (grid) grid.style.display = "none";
    if (emptyState) {
        if (emptyState.dataset.originalHtml) emptyState.innerHTML = emptyState.dataset.originalHtml;
        emptyState.style.display = "block";
    }
    if (btnLoadMore) btnLoadMore.style.display = "none";
  }

if (!isLoadMore && currentViewId && currentViewId === activeThemeId) {
    const snapPayload = JSON.stringify({
      ts: Date.now(),
      activeId: activeThemeId,
      viewId: currentViewId,
      themeName: document.getElementById("display-theme")?.innerText || "",
      selectorHtml: document.getElementById("theme-selector")?.innerHTML || "",
      total: allFetched.length,
      photos: allFetched.slice(0, 15).map(p => ({ id: p.id, url: p.url, caption: p.caption || "", angle: p.angle || 0 }))
    });
    try {
      localStorage.setItem(ALBUM_SNAP_KEY, snapPayload);
    } catch (e) {}
  }
  if (btnLoadMore && btnLoadMore.style.pointerEvents === "none") {
    btnLoadMore.innerText = "Δείτε όλες τις αναμνήσεις 👇";
    btnLoadMore.style.pointerEvents = "auto";
    btnLoadMore.style.opacity = "1";
  }

  if (typeof window._pendingAlbumLbIdx === "number") {
    const idx = window._pendingAlbumLbIdx;
    delete window._pendingAlbumLbIdx;
    if (window.albumPhotosList && window.albumPhotosList[idx]) window.openAlbumLightbox(idx);
  }
  }

window.showMorePhotos = function() {
  const btnLoadMore = document.getElementById("btn-load-more");
  // ΔΙΟΡΘΩΣΗ: Προστασία αν λείπει το κουμπί ή από "Spam" κλικ
  if (!btnLoadMore || btnLoadMore.style.pointerEvents === "none") return;

  btnLoadMore.innerText = "Φόρτωση... ⏳";
  btnLoadMore.style.pointerEvents = "none";
  btnLoadMore.style.opacity = "0.7";
  
  currentDbLimit += window.innerWidth <= 768 ? 4 : 9; 
  window.loadPhotos(true); 
  
  setTimeout(() => { 
    btnLoadMore.innerText = "Δείτε όλες τις αναμνήσεις 👇"; 
    btnLoadMore.style.pointerEvents = "auto";
    btnLoadMore.style.opacity = "1";
  }, 400); 
}

window.canUserUpload = async function() {
  await window.ensureSwalLoaded?.();
  if (!currentUserUid) {
    let authDone = false;
    authPromise.then(() => authDone = true);

    // Εμφανίζουμε τη φόρτωση ΜΟΝΟ αν αργήσει η σύνδεση πάνω από 200ms
    // ΔΙΟΡΘΩΣΗ: Αποθήκευση του timer και ακύρωση για αποτροπή SweetAlert Freeze
    let loadingTimer = setTimeout(() => {
      if (!authDone && !currentUserUid) {
        Swal.fire({ 
          title: 'Ασφαλής σύνδεση...', 
          text: 'Γίνεται προετοιμασία...', 
          allowOutsideClick: false,
          allowEscapeKey: false,
          showConfirmButton: false,
          didOpen: () => { Swal.showLoading(); } 
        });
      }
   }, 200);
  
    await authPromise;
    clearTimeout(loadingTimer);
    Swal.close();
  }
  
  if (!currentUserUid) return false;
  
  const now = Date.now();
  const ONE_DAY = 24 * 60 * 60 * 1000;
  let timestamps = [];
  
 // 1. Τοπικός έλεγχος (Η Ασπίδα προστασίας για Firefox)
  try {
    let localData = JSON.parse(localStorage.getItem('local_user_uploads') || '[]');
    if (!Array.isArray(localData)) localData = []; // Βαλβίδα ασφαλείας!
    timestamps = localData.filter(time => now - time < ONE_DAY);
    localStorage.setItem('local_user_uploads', JSON.stringify(timestamps));
  } catch(e) {
    timestamps = [];
  }

// Αν έχει πιάσει το όριο τοπικά, προσπερνάμε τη χρονοβόρα κλήση στη βάση για να μην "παγώσει" η οθόνη
  if (timestamps.length < 2) {
    try {
      if (currentUserUid && !currentUserUid.startsWith("guest_")) {
     
        const snap = await Promise.race([
        dbPub.ref(`user_uploads/${currentUserUid}`).orderByValue().startAt(Date.now() - ONE_DAY).once('value'),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000))
      ]);
      let needsSync = false;
      if (snap.exists()) {
        snap.forEach(child => {
          let time = child.val();
          if (now - time < ONE_DAY && !timestamps.includes(time)) {
            timestamps.push(time);
            needsSync = true;
          }
        });
      }
      // Ενημερώνουμε την τοπική μνήμη αν βρήκαμε νέα uploads στον Server (Συγχρονισμός)
      if (needsSync) {
        try { localStorage.setItem('local_user_uploads', JSON.stringify(timestamps)); } catch(e) {}
      }
    }
  } catch (e) {
    console.warn("Το Firebase μπλοκαρίστηκε. Συνεχίζουμε βασιζόμενοι μόνο στο τοπικό ιστορικό.");
  }
    } 
  
  // 3. Τελικός Έλεγχος
  if (timestamps.length >= 2) {
    const oldestUpload = Math.min(...timestamps);
    const unlockTime = oldestUpload + ONE_DAY;
    
    let timerInterval;
    Swal.fire({
      icon: 'info',
      title: 'Τα λέμε αργότερα! ⏳',
      html: `Έχεις ήδη μοιραστεί 2 φωτογραφίες σήμερα.<br>Μπορείς να ανεβάσεις ξανά σε:<br>
             <div id="swal-countdown" style="font-size: 24px; font-weight: 800; color: #1e6cff; margin-top: 15px;">Υπολογισμός...</div>`,
      confirmButtonColor: '#1e6cff',
      didOpen: () => {
        timerInterval = setInterval(() => {
          const timeLeft = unlockTime - Date.now();
          if (timeLeft <= 0) {
            clearInterval(timerInterval);
            Swal.close();
          } else {
            const hours = Math.floor((timeLeft / (1000 * 60 * 60)) % 24);
            const minutes = Math.floor((timeLeft / 1000 / 60) % 60);
            const seconds = Math.floor((timeLeft / 1000) % 60);
           const cdEl = document.getElementById('swal-countdown');
            if (cdEl) cdEl.innerText = `${hours}ώ ${minutes}λ ${seconds}δ`;
          }
        }, 1000);
      },
      willClose: () => clearInterval(timerInterval)
    });
    return false;
  }
  
  return true;
}

window.checkUploadLimit = function() {
  window.ensureSwalLoaded?.();
  const isMobile = window.matchMedia("(pointer: coarse)").matches || window.innerWidth <= 768;
  if (isMobile && navigator.vibrate) navigator.vibrate(50);

  // ΔΙΟΡΘΩΣΗ: Τοπικός έλεγχος ΠΡΙΝ ανοίξει η συλλογή. 
  // Αν έχει πιάσει το όριο, δείχνει το popup χωρίς να τον βάζει να ψάχνει άδικα!
try {
    let localData = JSON.parse(localStorage.getItem('local_user_uploads') || '[]');
    if (!Array.isArray(localData)) localData = []; // Προστασία από TypeError
    let recentUploads = localData.filter(time => Date.now() - time < 24 * 60 * 60 * 1000);
    if (recentUploads.length >= 2) {
      window.canUserUpload(); // Εμφανίζει το popup με την αντίστροφη μέτρηση
      return; // Ακυρώνει το κλικ, δεν ανοίγει η συλλογή αρχείων!
    }
  } catch(e) {}

 // Ακαριαίο click για να μην μπλοκάρεται από το iOS Safari
  document.getElementById('file-upload')?.click();
};
// ΠΡΟΣΘΗΚΗ: Καθολική μεταβλητή κλειδώματος
window.isUploadingPhoto = false;

window.uploadImage = async function(event) {
  // Κλείδωμα για προστασία από πολλαπλά Drag & Drop ή γρήγορα κλικ
  if (window.isUploadingPhoto) return;
  window.isUploadingPhoto = true;

  const file = event.target.files[0];
  if(!file) { window.isUploadingPhoto = false; return; }
  
// Μεταφορά του ελέγχου εδώ! (Ο έλεγχος γίνεται αφού ανοίξει η συλλογή και διαλέξει αρχείο)
  const isAllowed = await window.canUserUpload();
  if (!isAllowed) {
    document.getElementById('file-upload').value = '';
    window.isUploadingPhoto = false; // Ξεκλείδωμα
    return;
  }

  if (!activeThemeId && dbPub) {
    try {
      const thSnap = await Promise.race([
        dbPub.ref("album_settings/current_theme/id").once("value"),
        new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 4000))
      ]);
      if (thSnap?.val()) {
        activeThemeId = thSnap.val();
        if (!currentViewId) currentViewId = activeThemeId;
      }
    } catch (e) {}
  }
  if (!activeThemeId) {
    Swal.fire({ icon: 'warning', title: 'Μισό λεπτό! ⏳', text: 'Το άλμπουμ συγχρονίζεται ακόμα. Δοκιμάστε ξανά σε 2 δευτερόλεπτα!', confirmButtonColor: '#1e6cff' });
    document.getElementById('file-upload').value = '';
    window.isUploadingPhoto = false;
    return;
  }
  
  // Έλεγχος αρχείου ΠΡΙΝ το pop-up!
  if(!file.type.startsWith('image/')) {
    Swal.fire({ icon: 'warning', title: 'Λάθος Αρχείο', text: 'Παρακαλώ επιλέξτε μόνο εικόνες (jpg, png κλπ).', confirmButtonColor: '#1e6cff' });
    document.getElementById('file-upload').value = '';
    window.isUploadingPhoto = false; // <--- ΠΡΟΣΘΗΚΗ ΕΔΩ
    return;
  }

  // Δημιουργία τοπικού URL για άμεση προεπισκόπηση
  const previewUrl = URL.createObjectURL(file);

  const { value: userCaption, isConfirmed } = await Swal.fire({
    title: 'Η Polaroid σου! ✨',
    html: `
      <div style="background: #fff; padding: 12px 12px 35px 12px; border-radius: 4px; box-shadow: 0 8px 20px rgba(0,0,0,0.15); max-width: 260px; margin: 10px auto 20px auto; transform: rotate(-2deg); position: relative;">
        <div style="position: absolute; top: -15px; left: 50%; transform: translateX(-50%); font-size: 26px; z-index: 3; filter: drop-shadow(0 3px 3px rgba(0,0,0,0.3));">📌</div>
        <img src="${previewUrl}" style="width: 100%; height: 200px; object-fit: cover; border-radius: 2px; display: block; background: #f4f4f4;">
        <div id="live-caption" style="font-family: 'Caveat', cursive; font-size: 24px; color: #333; text-align: center; margin-top: 10px; min-height: 28px; line-height: 1.2; word-wrap: break-word;"></div>
      </div>
  
      <!-- 🛡️ Προσθήκη Enter/Return για κινητά. Χωρίς αυτό, το μπλε Enter του πληκτρολογίου δεν κάνει απολύτως τίποτα! -->
    <input id="swal-input-caption" class="swal2-input" placeholder="Γράψε αν θέλεις μια λεζάντα! ✍️" maxlength="50" oninput="document.getElementById('live-caption').innerHTML = window.albumEscapeHTML(this.value)" onkeydown="if(event.key === 'Enter') Swal.clickConfirm()" autocomplete="off">
    `,
    showCancelButton: true,
    allowOutsideClick: false,
    confirmButtonText: 'Ανέβασμα 🚀',
    cancelButtonText: 'Ακύρωση',
    confirmButtonColor: '#1e6cff',
    cancelButtonColor: '#e74c3c',
    preConfirm: () => document.getElementById('swal-input-caption').value
  });

  URL.revokeObjectURL(previewUrl);

  if (!isConfirmed) {
    document.getElementById('file-upload').value = '';
    window.isUploadingPhoto = false;
    return; 
  }
  
  // Πανέμορφο loading pop-up
  Swal.fire({
    title: 'Ανεβαίνει...',
    html: 'Παρακαλώ περιμένετε ⏳',
    allowOutsideClick: false,
    allowEscapeKey: false, // 🛡️ ΣΟΒΑΡΗ ΔΙΟΡΘΩΣΗ 7: Κλείδωμα του ESC για να μην κλείνουν το loading "σπάζοντας" τη ροή!
    showConfirmButton: false,
    didOpen: () => { Swal.showLoading(); }
  });
  
// 🛡️ ΣΟΒΑΡΗ ΔΙΟΡΘΩΣΗ 8: Πρόληψη μόνιμου "παγώματος" σε παλιά iPhone που δεν υποστηρίζουν createImageBitmap
  if (typeof window.createImageBitmap !== "function") {
      Swal.fire({ icon: 'error', title: 'Παλιά Συσκευή', text: 'Ο περιηγητής σας είναι πολύ παλιός. Δοκιμάστε από άλλη συσκευή.', confirmButtonColor: '#e74c3c' });
      document.getElementById('file-upload').value = '';
    window.isUploadingPhoto = false; // <--- ΠΡΟΣΘΗΚΗ ΕΔΩ
      return;
  }

 // Το createImageBitmap σέβεται αυτόματα την περιστροφή EXIF της κάμερας!
  window.createImageBitmap(file).then(img => {
      const canvas = document.createElement("canvas");
      const MAX_DIM = 1200;
      let width = img.width; let height = img.height;
      if (width > height && width > MAX_DIM) { 
          height = Math.round(height * (MAX_DIM / width)); 
          width = MAX_DIM; 
      } else if (height >= width && height > MAX_DIM) { 
          width = Math.round(width * (MAX_DIM / height)); 
          height = MAX_DIM; 
      }
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext("2d");
      
     ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      
    ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      
      ctx.drawImage(img, 0, 0, width, height);
      if (typeof img.close === "function") img.close();
      
canvas.toBlob(blob => {
        canvas.width = 0; canvas.height = 0;
        if (!blob) {
            Swal.fire({ icon: 'error', title: 'Σφάλμα Μνήμης', text: 'Η εικόνα είναι πολύ βαριά. Δοκιμάστε άλλη.', confirmButtonColor: '#e74c3c' });
          window.isUploadingPhoto = false; // <--- ΠΡΟΣΘΗΚΗ ΕΔΩ
            return;
        }
        const formData = new FormData();
        formData.append("file", blob, "photo.jpg"); // 🛡️ Αλλαγή σε JPG
  
        
        // ⚠️ ΒΑΛΕ ΕΔΩ ΤΟ URL ΤΟΥ WORKER ΠΟΥ ΕΦΤΙΑΞΕΣ ΣΤΟ CLOUDFLARE ⚠️
        const WORKER_URL = "https://school-album-uploader.valantish.workers.dev";


        const uploadAbort = new AbortController();
      
        const uploadTimeout = setTimeout(() => uploadAbort.abort(), 45000);

        // Χτυπάμε τον Worker μας, ΟΧΙ το Cloudinary!
        fetch(WORKER_URL, {
          method: "POST",
          body: formData,
          signal: uploadAbort.signal
        })
        .then(response => { clearTimeout(uploadTimeout); return response.json(); })
        .then(data => {
          if(data.secure_url) {
    
         const firebasePushPromise = dbPub.ref("album_photos").push({
              url: data.secure_url,
              caption: userCaption || "",
              theme_id: activeThemeId,
              status: "pending",
              theme_status: activeThemeId + "_pending", // <--- ΝΕΟ ΠΕΔΙΟ
              timestamp: Date.now()
            });

         
           // 🛡️ ΣΟΒΑΡΗ ΔΙΟΡΘΩΣΗ 2: Αφαίρεση του Promise.race! Το Firebase κάνει αυτόματο background sync.
            let isUploadSlow = false;
            let slowUploadTimer = setTimeout(() => {
                isUploadSlow = true;
                Swal.fire({ icon: 'info', title: 'Αργό Ίντερνετ ⏳', text: 'Η φωτογραφία ανεβαίνει με ασφάλεια στο παρασκήνιο...', confirmButtonColor: '#f39c12' });
              window.isUploadingPhoto = false;
            }, 10000);

            firebasePushPromise.then(() => {
                clearTimeout(slowUploadTimer);
      
            // 1. Σπάσιμο του κλειδιού για να μην το διαβάζουν αυτόματα τα ρομποτάκια (scrapers)
            const k1 = "50fa03f9-";
            const k2 = "5c1e-4e99-";
            const k3 = "867e-fdb1b1886565";
            
            // 2. Τοπικός έλεγχος (Rate limit) με localStorage για να μπλοκάρει φθηνά spam scripts
           // 2. Τοπικός έλεγχος (Rate limit) με localStorage για να μπλοκάρει φθηνά spam scripts
            const emailKey = 'web3forms_emails_sent';
            const today = new Date().toDateString();
            let emailData = { date: today, count: 0 };
            
            try {
                let stored = localStorage.getItem(emailKey);
                if (stored) {
                    let parsed = JSON.parse(stored);
                    if (parsed.date === today) emailData.count = parsed.count;
                }
            } catch (e) {
                console.warn("Το localStorage είναι κλειδωμένο (Emails).");
            }
            
           // Επιτρέπουμε το πολύ 3 emails τη μέρα από τον ίδιο browser
            if (emailData.count < 3) {
                // ΔΙΟΡΘΩΣΗ: Ακαριαία αύξηση και αποθήκευση ΠΡΙΝ το request για προστασία από spam,
                // και αφαίρεση του setTimeout για να μην ακυρωθεί η αποστολή αν ο χρήστης φύγει.
                emailData.count++;
                try { localStorage.setItem(emailKey, JSON.stringify(emailData)); } catch(e) {}
                
                fetch('https://api.web3forms.com/submit', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                    body: JSON.stringify({
                        access_key: k1 + k2 + k3,
                        subject: "Νέα Φωτογραφία στο Άλμπουμ! 📸",
                        from_name: "Σχολικό Blog",
                        message: `Γεια σου! Κάποιος μόλις ανέβασε μια νέα φωτογραφία.\n\nΛεζάντα: "${userCaption || "Χωρίς Λεζάντα"}".\nLink προεπισκόπησης: ${data.secure_url}\n\nΜπες στην κρυφή σελίδα διαχειριστή για να την εγκρίνεις ή να τη διαγράψεις.`,
                        botcheck: false
                    })
                }).catch(error => console.log("Το email ειδοποίησης απέτυχε:", error));
            } else {
                console.warn("Anti-Spam: Αποτράπηκε αποστολή υπερβολικών emails από τη συσκευή σου.");
            }
            // --- ΤΕΛΟΣ WEB3FORMS ---
            
          
         // Καταγραφή ανεβάσματος στον Server (Firebase) ΚΑΙ Τοπικά (για τον Firefox)
            const uploadTime = Date.now();
            if (currentUserUid && !currentUserUid.startsWith("guest_")) {
                dbPub.ref(`user_uploads/${currentUserUid}`).push(uploadTime).catch(() => {});
            }
            
            try {
                let localUploads = JSON.parse(localStorage.getItem('local_user_uploads') || '[]');
                if (!Array.isArray(localUploads)) localUploads = []; // Βαλβίδα ασφαλείας
                localUploads.push(uploadTime);
                localStorage.setItem('local_user_uploads', JSON.stringify(localUploads));
            } catch(e) {}

            savePendingAlbumPhoto({
                id: firebasePushPromise.key || ("pend_" + uploadTime),
                url: data.secure_url,
                caption: userCaption || "",
                themeId: activeThemeId,
                ts: uploadTime
            });
            if (currentViewId === activeThemeId) window.renderPhotos(false);
        
            Swal.fire({
                icon: 'success',
                title: isUploadSlow ? 'Επιτέλους ανέβηκε! 📸' : 'Η ανάμνηση στάλθηκε! 📸',
                text: 'Καρφιτσώθηκε ήδη στον πίνακά σου με ένδειξη «Σε αναμονή έγκρισης» και μόλις εγκριθεί θα τη βλέπουν όλοι!',
                confirmButtonColor: '#2ecc71'
            });
              window.isUploadingPhoto = false;
            
            }).catch(err => {
                clearTimeout(slowUploadTimer);
                Swal.fire({ icon: 'error', title: 'Σφάλμα Αποθήκευσης', text: 'Χάθηκε η σύνδεση με τη βάση δεδομένων. Δοκιμάστε ξανά!', confirmButtonColor: '#e74c3c' });
              window.isUploadingPhoto = false;
            });
          } else {
            Swal.fire({ icon: 'error', title: 'Σφάλμα', text: 'Αποτυχία ανεβάσματος (Cloudflare). Δοκιμάστε ξανά.', confirmButtonColor: '#e74c3c' });
            window.isUploadingPhoto = false;
          }
        })
        .catch(err => {
          clearTimeout(uploadTimeout);
          let errorMsg = err.name === 'AbortError' ? 'Αργή σύνδεση! Το ανέβασμα ακυρώθηκε.' : 'Υπήρξε πρόβλημα δικτύου. Δοκιμάστε ξανά.';
          Swal.fire({ icon: 'error', title: 'Σφάλμα', text: errorMsg, confirmButtonColor: '#e74c3c' });
          window.isUploadingPhoto = false;
        });
   
}, "image/jpeg", 0.85);
      
      // 🛡️ ΣΟΒΑΡΗ ΔΙΟΡΘΩΣΗ 1: Καθαρίζουμε το input ΜΟΝΟ αφού διαβαστεί η εικόνα!
      document.getElementById('file-upload').value = '';
      
 }).catch(err => {
      console.error("Σφάλμα ανάγνωσης εικόνας:", err);
      Swal.fire({ icon: 'error', title: 'Σφάλμα Εικόνας', text: 'Το αρχείο δεν μπορεί να διαβαστεί. Δοκιμάστε άλλη φωτογραφία.', confirmButtonColor: '#e74c3c' });
      document.getElementById('file-upload').value = ''; // 🛡️ Καθάρισμα και σε περίπτωση σφάλματος
    window.isUploadingPhoto = false;
  });
}

// --- DRAG & DROP ΜΗΧΑΝΙΣΜΟΣ ---
const initDragAndDrop = () => {
  const albumBox = document.getElementById('school-album');
  const dragOverlay = document.getElementById('drag-overlay');
  
  if (albumBox && dragOverlay) {
    // ΔΙΟΡΘΩΣΗ: Μπλοκάρισμα της πλοήγησης ΜΟΝΟ όταν όντως υπάρχει το κουτί του άλμπουμ
    window.addEventListener('dragover', e => e.preventDefault(), false);
    window.addEventListener('drop', e => e.preventDefault(), false);
    // 1. Αποτρέπουμε τον browser να ανοίξει τη φώτο...
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
      albumBox.addEventListener(eventName, e => { e.preventDefault(); e.stopPropagation(); });
    });

   let dragCounter = 0;
    
    albumBox.addEventListener('dragenter', () => {
      dragCounter++;
      dragOverlay.classList.add('active');
    });
    
    albumBox.addEventListener('dragover', () => dragOverlay.classList.add('active'));

   albumBox.addEventListener('dragleave', () => {
      dragCounter--;
      if (dragCounter <= 0) {
        dragCounter = 0;
        dragOverlay.classList.remove('active');
      }
    });

    albumBox.addEventListener('drop', () => {
      dragCounter = 0;
      dragOverlay.classList.remove('active');
    });

   albumBox.addEventListener('drop', async e => {
      const file = e.dataTransfer.files[0];
      if (!file) return;

    if (currentViewId !== activeThemeId) {
        await window.ensureSwalLoaded?.();
        Swal.fire({ icon: 'warning', title: 'Κλειδωμένο Άλμπουμ', text: 'Δεν μπορείς να προσθέσεις φωτογραφίες στο Αρχείο!', confirmButtonColor: '#1e6cff' });
        return;
      }

      if (!file.type.startsWith('image/')) {
        await window.ensureSwalLoaded?.();
        Swal.fire({ icon: 'warning', title: 'Όπα!', text: 'Ρίξε μόνο εικόνες!', confirmButtonColor: '#1e6cff' });
        return;
      }
      const fakeEvent = { target: { files: [file] } };
      window.uploadImage(fakeEvent);
    });
  }
};

initDragAndDrop();
  }; // Τέλος initSchoolAlbumApp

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
    try { restNeedsAuth = localStorage.getItem("dimper_album_need_auth") === "1"; } catch (e) {}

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

const restGetJson = async (pathAndQuery, bypassCache = false) => {
      const fOpts = bypassCache ? { cache: "no-store" } : {};
      const fetchWithTimeout = (url) => window._bgFetch(url, fOpts, 5000);
      if (!restNeedsAuth) {
        const r0 = await fetchWithTimeout(ALBUM_DB_URL + pathAndQuery);
        if (r0.ok) return { ok: true, status: 200, data: await r0.json() };
        if (r0.status === 401 || r0.status === 403) {
          restNeedsAuth = true;
          try { localStorage.setItem("dimper_album_need_auth", "1"); } catch (e) {}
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

    const fetchThemePhotosLite = async (viewId) => {
      const hasMyPend = readRawPendingAlbum().some(m => m.themeId === viewId);
      const q = `/album_photos.json?orderBy=%22theme_status%22&equalTo=${encodeURIComponent(`"${viewId}_approved"`)}`;
      let res = await restGetJson(q, hasMyPend);
      if (res.status === 400) {
        res = await restGetJson("/album_photos.json", hasMyPend);
        if (!res.ok) throw new Error("PHOTOS_REST_FAIL");
        const raw = res.data || {};
        return Object.keys(raw).sort().reverse()
          .filter(k => raw[k] && raw[k].theme_status === `${viewId}_approved`)
          .map(k => ({ ...raw[k], id: k }));
      }
      if (!res.ok) throw new Error("PHOTOS_REST_FAIL");
      const raw = res.data || {};
      return Object.keys(raw).sort().reverse().map(k => ({ ...raw[k], id: k }));
    };

    const paintLitePhotos = (isLoadMore = false) => {
      if (window._schoolAlbumInitialized) return;
      const grid = document.getElementById("masonry-grid");
      if (!grid) return;
      const emptyState = document.getElementById("empty-state");
      const btnLoadMore = document.getElementById("btn-load-more");
    const uploadBtn = document.getElementById("btn-upload");
      if (uploadBtn) {
        uploadBtn.style.display = (Boolean(liteActiveThemeId) && liteCurrentViewId === liteActiveThemeId) ? "flex" : "none";
      }

      const allFetched = window.allFetchedAlbumPhotos || [];
      const mergedView = getMergedAlbumViewPhotos(liteCurrentViewId, allFetched, liteDbLimit);
      const hasMore = mergedView.hasMore;
      const photos = mergedView.photos;
      window.albumPhotosList = photos;

    const newIds = new Set(photos.map(p => p.id));
      const existingMap = new Map();
      Array.from(grid.children).forEach(el => {
        if (!newIds.has(el.dataset.id)) el.remove();
        else existingMap.set(el.dataset.id, el);
      });

      photos.forEach((photo, idx) => {
        if (!photo?.url) return;
        const isPend = Boolean(photo._pending);
        const optUrl = window._buildAlbumImgUrl(photo.url, photo.angle, false);
        const safeCap = photo.caption ? window.albumEscapeHTML(photo.caption) : "";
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
          if (im && im.getAttribute("src") !== optUrl) im.src = optUrl;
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
          d.innerHTML = `${isPend ? `<div class="polaroid-pending-badge">⏳ Σε αναμονή έγκρισης</div>` : ""}<img src="${optUrl}" loading="lazy" decoding="async" alt="Σχολική Ανάμνηση">${safeCap ? `<div class="polaroid-caption">${safeCap}</div>` : ""}`;
        if (isPend) {
            d.querySelector("img")?.addEventListener("error", () => {
              dropPendingAlbumPhoto(photo.id);
              paintLitePhotos(false);
            }, { once: true });
          }
          if (grid.children[idx]) grid.insertBefore(d, grid.children[idx]);
          else grid.appendChild(d);
        }
      });

      grid.dataset.cachedPainted = "1";
      if (photos.length > 0) {
        grid.style.display = "block";
        if (emptyState) emptyState.style.display = "none";
        if (btnLoadMore) btnLoadMore.style.display = hasMore ? "block" : "none";
      } else {
        grid.style.display = "none";
        if (emptyState) {
          if (emptyState.dataset.originalHtml) emptyState.innerHTML = emptyState.dataset.originalHtml;
          emptyState.style.display = "block";
        }
        if (btnLoadMore) btnLoadMore.style.display = "none";
      }
    };

    let liteFullLoadedForView = "";
    let liteThemesMap = null;

    const syncAlbumLite = async () => {
      if (window._schoolAlbumBooted) return;
      try {
        const setRes = await restGetJson("/album_settings.json");
        if (!setRes.ok) throw new Error("SETTINGS_REST_FAIL");
        const data = setRes.data;
        if (!data || !data.themes) return;

        liteThemesMap = data.themes;
        liteActiveThemeId = data.current_theme ? data.current_theme.id : "";
        let initialViewId = liteActiveThemeId;
        if (!initialViewId || !data.themes[initialViewId]) {
          const avail = Object.keys(data.themes).sort((a, b) => (data.themes[b].timestamp || 0) - (data.themes[a].timestamp || 0));
          if (!avail.length) return;
          initialViewId = avail[0];
        }
        if (!liteCurrentViewId || !data.themes[liteCurrentViewId]) liteCurrentViewId = initialViewId;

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

        const photos = await fetchThemePhotosLite(liteCurrentViewId);
        if (window._schoolAlbumInitialized) return;
        window.allFetchedAlbumPhotos = photos;
        liteFullLoadedForView = liteCurrentViewId;
        paintLitePhotos(false);

        if (liteCurrentViewId === liteActiveThemeId) {
          const snapPayload = JSON.stringify({
            ts: Date.now(),
            activeId: liteActiveThemeId,
            viewId: liteCurrentViewId,
            themeName: data.themes[liteCurrentViewId]?.name || "",
            selectorHtml: selector?.innerHTML || "",
            total: photos.length,
            photos: photos.slice(0, 15).map(p => ({ id: p.id, url: p.url, caption: p.caption || "", angle: p.angle || 0 }))
          });
          try {
            localStorage.removeItem("dimper_album_snap_v1");
            localStorage.setItem(ALBUM_SNAP_KEY, snapPayload);
          } catch (e) {}
        }
      } catch (err) {
        startNow();
      }
    };

    // Προσωρινές ελαφριές συναρτήσεις (0 KB Firebase μέχρι να χρειαστεί ανέβασμα!)
  window.showMorePhotos = () => {
      const btnMore = document.getElementById("btn-load-more");
      if (!btnMore || btnMore.style.pointerEvents === "none") return;
      liteDbLimit += window.innerWidth <= 768 ? 4 : 9;
      if (liteFullLoadedForView === liteCurrentViewId || (window.allFetchedAlbumPhotos?.length > liteDbLimit)) {
        paintLitePhotos(true);
      } else {
        btnMore.innerText = "Φόρτωση... ⏳";
        btnMore.style.pointerEvents = "none";
        syncAlbumLite().finally(() => {
          btnMore.innerText = "Δείτε όλες τις αναμνήσεις 👇";
          btnMore.style.pointerEvents = "auto";
        });
      }
    };

    window.changeTheme = async () => {
      const selector = document.getElementById("theme-selector");
      if (!selector) return;
      liteCurrentViewId = selector.value;
      liteDbLimit = window.innerWidth <= 768 ? 1 : 3;
      window.allFetchedAlbumPhotos = [];
      const grid = document.getElementById("masonry-grid");
      if (grid) grid.innerHTML = "";
      const emptyState = document.getElementById("empty-state");
      if (emptyState) {
        if (!emptyState.dataset.originalHtml) emptyState.dataset.originalHtml = emptyState.innerHTML;
        emptyState.innerHTML = `<div style="text-align: center; padding: 40px; color: #666;"><span style="font-size: 40px;">⏳</span><br><br>Οι αναμνήσεις φορτώνουν...</div>`;
        emptyState.style.display = "block";
      }
      const btnMore = document.getElementById("btn-load-more");
      if (btnMore) btnMore.style.display = "none";
     const uploadBtn = document.getElementById("btn-upload");
      if (uploadBtn) uploadBtn.style.display = (Boolean(liteActiveThemeId) && liteCurrentViewId === liteActiveThemeId) ? "flex" : "none";
    const dispEl = document.getElementById("display-theme");
      const optLabel = (selector.options[selector.selectedIndex]?.text || "").replace(/^✨\s*Τρέχον:\s*/, "");
      const chosenThemeName = liteThemesMap?.[liteCurrentViewId]?.name || optLabel;
      if (dispEl) dispEl.innerText = chosenThemeName;
      window._syncAlbumSeason(chosenThemeName);
      try {
        const photos = await fetchThemePhotosLite(liteCurrentViewId);
        window.allFetchedAlbumPhotos = photos;
        liteFullLoadedForView = liteCurrentViewId;
        paintLitePhotos(false);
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
          await window.ensureSwalLoaded?.();
          window.Swal?.fire({ icon: "warning", title: "Κλειδωμένο Άλμπουμ", text: "Δεν μπορείς να προσθέσεις φωτογραφίες στο Αρχείο!", confirmButtonColor: "#1e6cff" });
          return;
        }
        window.ensureSwalLoaded?.();
        startNow().then(() => waitInitAndRun(() => window.uploadImage?.({ target: { files: [file] } })));
      });
    }

    // Άμεση ζωγραφική από τοπικό snapshot αν υπάρχει
    let snapFresh = false;
    try {
      const rawSnap = localStorage.getItem(ALBUM_SNAP_KEY);
      if (rawSnap) {
        const snap = JSON.parse(rawSnap);
        if (snap && (Date.now() - snap.ts < 86400000) && Array.isArray(snap.photos)) {
          liteActiveThemeId = snap.activeId || snap.viewId || "";
          liteCurrentViewId = snap.viewId || "";
          const dispEl = document.getElementById("display-theme");
          const selEl = document.getElementById("theme-selector");
      if (dispEl && snap.themeName) {
            dispEl.innerText = snap.themeName;
            window._syncAlbumSeason(snap.themeName);
          }
          if (selEl && snap.selectorHtml && !selEl.children.length) {
            selEl.innerHTML = snap.selectorHtml;
            if (snap.viewId) selEl.value = snap.viewId;
          }
          window.allFetchedAlbumPhotos = snap.photos;
          if (snap.total <= snap.photos.length) liteFullLoadedForView = liteCurrentViewId;
          paintLitePhotos(false);
          const btnMore = document.getElementById("btn-load-more");
          if (btnMore) btnMore.style.display = snap.total > liteDbLimit ? "block" : "none";
        snapFresh = (Date.now() - snap.ts < 300000) && readRawPendingAlbum().length === 0;
        }
      }
    } catch (e) {}

 if (snapFresh) return;

    setTimeout(() => {
      observeNearStable(albumEl, syncAlbumLite, "200px");
    }, 0);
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


// ==========================================
// 2. Η ΚΟΙΝΗ ΣΥΝΔΕΣΗ FIREBASE 8.10.1 (Έξω από τα κουτιά)
// ==========================================
const reactionsFirebaseConfig = {
  apiKey: "AIzaSyCttOvFgyR8YjqKH7eXdTppKhpk8yZwZ1E",
  authDomain: "blogreactions-67b67.firebaseapp.com",
  databaseURL: "https://blogreactions-67b67-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "blogreactions-67b67",
  storageBucket: "blogreactions-67b67.firebasestorage.app",
  messagingSenderId: "277069394931",
  appId: "1:277069394931:web:ddda8ab07bcf106dec1886"
};

const _extScriptPromises = {};
const loadExternalScriptOnce = (src, ordered = false) => {
  if (_extScriptPromises[src]) return _extScriptPromises[src];
  const existing = Array.from(document.scripts).find(s => s.src === src);
  if (existing) {
    _extScriptPromises[src] = new Promise((resolve) => {
      if (existing.dataset.loaded === "1") return resolve(true);
      existing.addEventListener("load", () => { existing.dataset.loaded = "1"; resolve(true); }, { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      setTimeout(() => resolve(true), 1200);
    });
    return _extScriptPromises[src];
  }
  _extScriptPromises[src] = new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = !ordered;
    s.onload = () => { s.dataset.loaded = "1"; resolve(true); };
    s.onerror = () => { delete _extScriptPromises[src]; resolve(false); };
    document.head.appendChild(s);
  });
  return _extScriptPromises[src];
};

window.ensureFirebaseLoaded = async ({ auth = false } = {}) => {
  const tasks = [];
  if (typeof window.firebase === "undefined") {
    tasks.push(loadExternalScriptOnce("https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js", true));
  }
  if (typeof window.firebase === "undefined" || typeof window.firebase.database !== "function") {
    tasks.push(loadExternalScriptOnce("https://www.gstatic.com/firebasejs/8.10.1/firebase-database.js", true));
  }
  if (auth && (typeof window.firebase === "undefined" || typeof window.firebase.auth !== "function")) {
    tasks.push(loadExternalScriptOnce("https://www.gstatic.com/firebasejs/8.10.1/firebase-auth.js", true));
  }
  if (tasks.length) await Promise.all(tasks);
  return typeof window.firebase !== "undefined" ? window.firebase : null;
};

let _reactionsDb = null;
const getReactionsDb = () => {
  if (_reactionsDb) return _reactionsDb;
  if (typeof firebase === "undefined" || typeof firebase.database !== "function") return null;
  const app = firebase.apps.find(a => a.name === "BlogReactionsApp")
    || firebase.initializeApp(reactionsFirebaseConfig, "BlogReactionsApp");
  _reactionsDb = firebase.database(app);
  return _reactionsDb;
};

const getReactionsDbAsync = async () => {
  if (_reactionsDb) return _reactionsDb;
  await window.ensureFirebaseLoaded();
  return getReactionsDb();
};

let _lastReactionsReset = 0;
const resetReactionsDbSafely = (db) => {
  const now = Date.now();
  if (!db || now - _lastReactionsReset < 15000) return false;
  _lastReactionsReset = now;
  db.goOffline();
  setTimeout(() => db.goOnline(), 1000);
  return true;
};

const _reactionsMemCache = new Map();
const _inflightReactions = new Map();
const REACTIONS_SS_KEY = "dimper_reactions_cache_v1";
let _reactionsSsLoaded = false;

const loadReactionsSs = () => {
  if (_reactionsSsLoaded) return;
  _reactionsSsLoaded = true;
  try {
    const raw = sessionStorage.getItem(REACTIONS_SS_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    const now = Date.now();
    Object.keys(parsed || {}).forEach(k => {
      if (parsed[k] && now - parsed[k].ts < 180000) {
        _reactionsMemCache.set(k, parsed[k].d);
      }
    });
  } catch (e) {}
};

const saveReactionsCache = (safePostId, data) => {
  const clean = {
    love: Number(data?.love) || 0,
    funny: Number(data?.funny) || 0,
    wow: Number(data?.wow) || 0
  };
  _reactionsMemCache.set(safePostId, clean);
  try {
    const obj = {};
    const now = Date.now();
    _reactionsMemCache.forEach((val, key) => { obj[key] = { ts: now, d: val }; });
    sessionStorage.setItem(REACTIONS_SS_KEY, JSON.stringify(obj));
  } catch (e) {}
  return clean;
};

const fetchPostReactionsLite = (safePostId) => {
  if (!safePostId) return Promise.resolve({ love: 0, funny: 0, wow: 0 });
  loadReactionsSs();
  if (_reactionsMemCache.has(safePostId)) {
    return Promise.resolve(_reactionsMemCache.get(safePostId));
  }
  if (_inflightReactions.has(safePostId)) {
    return _inflightReactions.get(safePostId);
  }
 const p = (async () => {
    try {
      const res = await window._bgFetch(
        `${reactionsFirebaseConfig.databaseURL}/reactions/${encodeURIComponent(safePostId)}.json`,
        {},
        3500
      );
      if (res.ok) {
        const json = await res.json();
        return saveReactionsCache(safePostId, json || {});
      }
    } catch (e) {
      if (e?.name === "AbortError" || window._isNavLeaving?.()) return { love: 0, funny: 0, wow: 0 };
    }
    try {
      if (window._isNavLeaving?.()) return { love: 0, funny: 0, wow: 0 };
      const db = await getReactionsDbAsync();
      if (db) {
        const snap = await db.ref("reactions/" + safePostId).once("value");
        return saveReactionsCache(safePostId, snap?.val() || {});
      }
    } catch (e) {}
    return { love: 0, funny: 0, wow: 0 };
  })().finally(() => {
    _inflightReactions.delete(safePostId);
  });
  _inflightReactions.set(safePostId, p);
  return p;
};

window.addEventListener("reactionSync", (e) => {
  const { safePostId, type, newCount } = e.detail || {};
  if (!safePostId || !type) return;
  loadReactionsSs();
  const prev = _reactionsMemCache.get(safePostId) || { love: 0, funny: 0, wow: 0 };
  saveReactionsCache(safePostId, { ...prev, [type]: Number(newCount) || 0 });
});
let _swalPromise = null;
window.ensureSwalLoaded = () => {
  if (typeof window.Swal !== "undefined") return Promise.resolve(window.Swal);
  if (_swalPromise) return _swalPromise;
  _swalPromise = new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/sweetalert2@11";
    s.async = true;
    s.onload = () => resolve(window.Swal);
    s.onerror = () => { _swalPromise = null; resolve(null); };
    document.head.appendChild(s);
  });
  return _swalPromise;
};

const checkParentFormDeps = () => {
  if (window.location.pathname.includes("blog-page_01") || document.getElementById("p-content") || document.getElementById("p-submit-btn")) {
    window.ensureSwalLoaded();
    window.ensureFirebaseLoaded();
  }
};
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", checkParentFormDeps, { once: true });
} else {
  checkParentFormDeps();
}


const _bodyResizeCbs = new Set();
let _sharedBodyRo = null;
let _bodyRoTimer = null;
const observeBodyResize = (cb) => {
  if (!("ResizeObserver" in window) || !document.body) return;
  _bodyResizeCbs.add(cb);
  if (!_sharedBodyRo) {
    _sharedBodyRo = new ResizeObserver(() => {
      clearTimeout(_bodyRoTimer);
      _bodyRoTimer = setTimeout(() => {
        _bodyResizeCbs.forEach(fn => fn());
      }, 180);
    });
    _sharedBodyRo.observe(document.body);
  }
};

const _belowFoldQueue = [];
let _belowFoldScheduled = false;
const _flushBelowFold = () => {
  const startTs = performance.now();
  while (_belowFoldQueue.length > 0 && (performance.now() - startTs < 4)) {
    const fn = _belowFoldQueue.shift();
    if (fn) { try { fn(); } catch (e) { console.error(e); } }
  }
  if (_belowFoldQueue.length > 0) {
    window.requestAnimationFrame(() => setTimeout(_flushBelowFold, 0));
  } else {
    _belowFoldScheduled = false;
  }
};
const scheduleBelowFold = (fn) => {
  _belowFoldQueue.push(fn);
  if (!_belowFoldScheduled) {
    _belowFoldScheduled = true;
    const kick = () => runAfterLibCss(() => window.requestAnimationFrame(() => setTimeout(_flushBelowFold, 0)));
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", kick, { once: true });
    } else {
      kick();
    }
  }
};

let _lastScrollEvtTs = 0;
let _lastScrollPosY = window.scrollY || 0;
let _fastScrollingUntil = 0;
let _isPageScrollingNow = false;
let _globalScrollIdleTimer = null;
let _lastIdleScheduleTs = 0;
const _scrollStateCbs = new Set();
const onGlobalScrollState = (cb) => { _scrollStateCbs.add(cb); };

window.addEventListener("scroll", () => {
  const now = performance.now();
  if (_isPageScrollingNow && (now - _lastScrollEvtTs < 16)) return;
  const y = window.scrollY || 0;
  const dt = now - _lastScrollEvtTs;
  if (dt > 0 && dt < 120 && (Math.abs(y - _lastScrollPosY) / dt) > 1.5) {
    _fastScrollingUntil = now + 180;
  }
  _lastScrollEvtTs = now;
  _lastScrollPosY = y;

  if (!_isPageScrollingNow) {
    _isPageScrollingNow = true;
    _scrollStateCbs.forEach(fn => fn(true));
  }
  if (!_globalScrollIdleTimer || now - _lastIdleScheduleTs > 90) {
    _lastIdleScheduleTs = now;
    clearTimeout(_globalScrollIdleTimer);
    _globalScrollIdleTimer = setTimeout(() => {
      _globalScrollIdleTimer = null;
      _isPageScrollingNow = false;
      _scrollStateCbs.forEach(fn => fn(false));
    }, 170);
  }
}, { passive: true });

const _stableBootQueue = [];
let _stableBootRaf = null;
const _drainStableBootQueue = () => {
  _stableBootRaf = null;
  const fn = _stableBootQueue.shift();
  if (fn) { try { fn(); } catch (e) { console.error(e); } }
  if (_stableBootQueue.length > 0) {
    _stableBootRaf = window.requestAnimationFrame(_drainStableBootQueue);
  }
};
const enqueueWidgetBoot = (fn) => {
  if (window._isNavLeaving?.()) return;
  _stableBootQueue.push(fn);
  if (!_stableBootRaf) _stableBootRaf = window.requestAnimationFrame(_drainStableBootQueue);
};

window._onPageExit?.((isFinal) => {
  if (!isFinal) return;
  _belowFoldQueue.length = 0;
  _belowFoldScheduled = false;
  _stableBootQueue.length = 0;
  if (_stableBootRaf) { cancelAnimationFrame(_stableBootRaf); _stableBootRaf = null; }
  if (_reactionsDb) { try { _reactionsDb.goOffline(); } catch (e) {} }
});

const observeNearStable = (elements, bootFn, rootMargin = "350px") => {
  const list = (Array.isArray(elements) ? elements : [elements]).filter(Boolean);
  if (!list.length) return;
  if (!("IntersectionObserver" in window)) {
    enqueueWidgetBoot(bootFn);
    return;
  }
  const marginPx = parseInt(rootMargin, 10) || 350;
  let booted = false;
  let dwellTimer = null;

  const isStillNear = () => {
    const vh = window.innerHeight || document.documentElement.clientHeight;
    return list.some(el => {
      const r = el.getBoundingClientRect();
      return (r.width > 0 || r.height > 0) && r.bottom >= -marginPx && r.top <= vh + marginPx;
    });
  };

  const scheduleCheck = (delay) => {
    if (dwellTimer) return;
    dwellTimer = setTimeout(() => {
      dwellTimer = null;
      if (booted || !isStillNear()) return;
      if (performance.now() < _fastScrollingUntil) {
        scheduleCheck(120);
        return;
      }
      booted = true;
      obs.disconnect();
      enqueueWidgetBoot(bootFn);
    }, delay);
  };

  const obs = new IntersectionObserver((entries) => {
    if (booted) return;
    if (entries.some(e => e.isIntersecting)) {
      if (performance.now() < _fastScrollingUntil) {
        scheduleCheck(160);
      } else {
        booted = true;
        clearTimeout(dwellTimer);
        obs.disconnect();
        enqueueWidgetBoot(bootFn);
      }
    } else if (dwellTimer && !isStillNear()) {
      clearTimeout(dwellTimer);
      dwellTimer = null;
    }
  }, { rootMargin: `${marginPx}px 0px` });

  list.forEach(el => obs.observe(el));
};

const _isLowMemMedia = Boolean(
  navigator.connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 4)
);

const optimizePostImg = (img) => {
  if (!img || img.dataset.webpOpt === "1") return;
  if (img.closest("#Header1, #recent-slider, #school-album, #premium-lib-container, .pieria-mini-lib-widget, .mobile-index-thumbnail, .yt-lite-player")) return;
  img.dataset.webpOpt = "1";
  const raw = img.getAttribute("src") || "";
  if (!raw || raw.startsWith("data:") || /\.gif(?:[?#]|$)/i.test(raw) || /-rw(?:\/|$|\?)/i.test(raw)) return;
  if (!/(?:blogger\.googleusercontent\.com|bp\.blogspot\.com)/i.test(raw)) return;

  const isMob = window.innerWidth <= 768;
  const origW = parseInt(img.getAttribute("data-original-width") || "0", 10);
  const origH = parseInt(img.getAttribute("data-original-height") || "0", 10);
  const attrW = parseInt(img.getAttribute("width") || "0", 10);
  const attrH = parseInt(img.getAttribute("height") || "0", 10);
  const whMatch = raw.match(/(?:\/|=)w(\d+)-h(\d+)/i);
  const urlW = whMatch ? parseInt(whMatch[1], 10) : 0;
  const urlH = whMatch ? parseInt(whMatch[2], 10) : 0;

  const knownW = origW || attrW || urlW;
  const knownH = origH || attrH || urlH;
  const isTinyInline = attrW > 0 && attrW < 200 && (!knownH || knownH <= knownW * 1.2);
  const isLandscape = knownW > 0 && knownH > 0 && knownW > knownH * 1.05;
  const isPortrait = knownW > 0 && knownH > 0 && knownH >= knownW * 1.05;

  let maxW = isMob
    ? (isLandscape ? (_isLowMemMedia ? 720 : 800) : (_isLowMemMedia ? 820 : 1040))
    : (isLandscape ? 1080 : 1120);
  let maxH = isMob
    ? (_isLowMemMedia ? 1480 : 1880)
    : 1980;

  if (origW > 0) maxW = Math.min(maxW, origW);
  if (origH > 0) maxH = Math.min(maxH, origH);

  const hasFullLink = Boolean(
    !isTinyInline &&
    img.closest('a[href*="/s1600"], a[href*="=s1600"], a[href*="/s2048"], a[href*="=s2048"], a[href*="=d"]')
  );
  const canUpgradePortrait = !isTinyInline && isPortrait && (origW >= 600 || hasFullLink);
  const isCropFlag = (r) => /(?:^|-)[cpn](?=-|$)/i.test(r || "");

  let next = raw;

  if (/\/s(\d+)(-[^\/]+)?\//.test(raw)) {
    next = raw.replace(/\/s(\d+)(-[^\/]+)?\//, (_, nStr, rest = "") => {
      const n = parseInt(nStr, 10) || maxW;
      if (isCropFlag(rest) || isTinyInline) return `/s${Math.min(n, maxW)}${rest}-rw/`;
      const w = canUpgradePortrait ? maxW : Math.min(n, maxW);
      return `/w${w}-h${maxH}${rest}-rw/`;
    });
  } else if (/\/w(\d+)-h(\d+)(-[^\/]+)?\//.test(raw)) {
    next = raw.replace(/\/w(\d+)-h(\d+)(-[^\/]+)?\//, (_, wStr, hStr, rest = "") => {
      const w = parseInt(wStr, 10) || maxW;
      const h = parseInt(hStr, 10) || maxH;
      if (isCropFlag(rest) || isTinyInline) {
        if (w > maxW) return `/w${maxW}-h${Math.max(1, Math.round(h * (maxW / w)))}${rest}-rw/`;
        return `/w${w}-h${h}${rest}-rw/`;
      }
      const targetW = (canUpgradePortrait && w < maxW) ? maxW : Math.min(w, maxW);
      const targetH = Math.min(maxH, Math.max(1, Math.round(h * (targetW / w))));
      return `/w${targetW}-h${targetH}${rest}-rw/`;
    });
  } else if (/=s(\d+)([^/?#]*)$/i.test(raw)) {
    next = raw.replace(/=s(\d+)([^/?#]*)$/i, (_, nStr, rest = "") => {
      const n = parseInt(nStr, 10) || maxW;
      if (isCropFlag(rest) || isTinyInline) return `=s${Math.min(n, maxW)}${rest}-rw`;
      const w = canUpgradePortrait ? maxW : Math.min(n, maxW);
      return `=w${w}-h${maxH}${rest}-rw`;
    });
  } else if (/=w(\d+)-h(\d+)([^/?#]*)$/i.test(raw)) {
    next = raw.replace(/=w(\d+)-h(\d+)([^/?#]*)$/i, (_, wStr, hStr, rest = "") => {
      const w = parseInt(wStr, 10) || maxW;
      const h = parseInt(hStr, 10) || maxH;
      if (isCropFlag(rest) || isTinyInline) {
        if (w > maxW) return `=w${maxW}-h${Math.max(1, Math.round(h * (maxW / w)))}${rest}-rw`;
        return `=w${w}-h${h}${rest}-rw`;
      }
      const targetW = (canUpgradePortrait && w < maxW) ? maxW : Math.min(w, maxW);
      const targetH = Math.min(maxH, Math.max(1, Math.round(h * (targetW / w))));
      return `=w${targetW}-h${targetH}${rest}-rw`;
    });
  } else if (/=w(\d+)([^/?#]*)$/i.test(raw)) {
    next = raw.replace(/=w(\d+)([^/?#]*)$/i, (_, wStr, rest = "") => {
      const w = parseInt(wStr, 10) || maxW;
      const targetW = (canUpgradePortrait && w < maxW) ? maxW : Math.min(w, maxW);
      return `=w${targetW}-h${maxH}${rest}-rw`;
    });
  } else if (/=d$/i.test(raw)) {
    next = raw.replace(/=d$/i, `=w${maxW}-h${maxH}-rw`);
  } else if (/\/img\/a\/[A-Za-z0-9_-]+$/i.test(raw)) {
    next = `${raw}=w${maxW}-h${maxH}-rw`;
  }

  if (next !== raw) {
    if (!img.dataset.origSrc) img.dataset.origSrc = raw;
    if (img.hasAttribute("srcset")) img.removeAttribute("srcset");
    img.addEventListener("error", function onErr() {
      img.removeEventListener("error", onErr);
      if (img.dataset.origSrc && img.src !== img.dataset.origSrc) img.src = img.dataset.origSrc;
    });
    img.src = next;
  }
};

const parseYtEmbedUrl = (rawUrl) => {
  if (!rawUrl) return null;
  const m = String(rawUrl).match(/(?:youtube(?:-nocookie)?\.com\/(?:shorts\/|(?:v|e(?:mbed)?)\/|live\/|watch\?(?:[^#]*&)?v=)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&/#]|$)/i);
  if (!m || !m[1] || m[1] === "videoseries" || m[1] === "live_stream") return null;
  const id = m[1];
  const isShort = /\/shorts\//i.test(rawUrl);
  let extra = "";
  try {
    const u = new URL(rawUrl, window.location.origin);
    const sp = u.searchParams;
    const list = sp.get("list");
    if (list) extra += "&list=" + encodeURIComponent(list);
    const tRaw = sp.get("start") || sp.get("t") || "";
    if (tRaw) {
      let sec = 0;
      const hm = tRaw.match(/(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i);
      if (/[hms]/i.test(tRaw) && hm) {
        sec = (parseInt(hm[1] || 0, 10) * 3600) + (parseInt(hm[2] || 0, 10) * 60) + parseInt(hm[3] || 0, 10);
      } else {
        sec = parseInt(tRaw, 10) || 0;
      }
      if (sec > 0) extra += "&start=" + sec;
    }
    const end = parseInt(sp.get("end") || "0", 10);
    if (end > 0) extra += "&end=" + end;
  } catch (e) {}
  return { id, isShort, extra };
};

const buildLiteYtInnerHtml = (id, extra = "", label = "Αναπαραγωγή βίντεο") => {
  const safeLabel = String(label || "Αναπαραγωγή βίντεο").replace(/[&<>"]/g, "");
  return `<button type="button" class="yt-lite-player" data-ytid="${id}" data-ytparams="${extra}" aria-label="${safeLabel}">` +
    `<img src="https://i.ytimg.com/vi_webp/${id}/hqdefault.webp" data-ytfb="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;if(this.dataset.ytfb&&this.src!==this.dataset.ytfb)this.src=this.dataset.ytfb;">` +
    `<span class="yt-lite-play" aria-hidden="true"></span>` +
    `</button>`;
};

const buildLiteYtBoxHtml = (ytInfo, label = "") => {
  if (!ytInfo?.id) return "";
  return `<div class="yt-lite-box${ytInfo.isShort ? " is-short" : ""}" data-ytid="${ytInfo.id}" data-ytparams="${ytInfo.extra || ""}" data-ytitle="${String(label || "").replace(/[&<>"]/g, "")}" data-no-lightbox="1">` +
    buildLiteYtInnerHtml(ytInfo.id, ytInfo.extra || "", label) +
    `</div>`;
};

const upgradeYoutubeIframes = (root) => {
  if (!root?.querySelectorAll) return;
  root.querySelectorAll("iframe").forEach(ifr => {
    if (ifr.closest("#video-widget-box, #video-widget-box-mobile, #custom-lightbox, .my-custom-lightbox, .yt-lite-box")) return;
    const rawSrc = ifr.getAttribute("data-src") || ifr.getAttribute("src") || "";
    const info = parseYtEmbedUrl(rawSrc);
    if (!info) return;

    const wAttr = parseInt(ifr.getAttribute("width") || "0", 10);
    const hAttr = parseInt(ifr.getAttribute("height") || "0", 10);
    if (wAttr > 0 && hAttr > wAttr * 1.15) info.isShort = true;

    const label = ifr.getAttribute("title") || "Αναπαραγωγή βίντεο";
    const box = document.createElement("div");
    box.className = `yt-lite-box${info.isShort ? " is-short" : ""}`;
    box.dataset.ytid = info.id;
    box.dataset.ytparams = info.extra || "";
    box.dataset.ytitle = label;
    box.dataset.noLightbox = "1";
    box.innerHTML = buildLiteYtInnerHtml(info.id, info.extra || "", label);

   const p = ifr.parentElement;
    const pStyle = p ? (p.getAttribute("style") || "") : "";
    const isRatioWrap = Boolean(
      p && p.tagName === "DIV" && p.children.length === 1 && !p.textContent.trim() &&
      (/(?:padding-(?:bottom|top)|aspect-ratio)\s*:/i.test(pStyle))
    );
    (isRatioWrap ? p : ifr).replaceWith(box);
  });
};

const _leadEmojiRe = /^(?:[\p{Extended_Pictographic}\p{Emoji_Presentation}\u2600-\u27BF]|[\u{1F1E6}-\u{1F1FF}]{2}|[0-9#*]\uFE0F?\u20E3)/u;
const _firstLiText = (node) => {
  for (let c = node.firstChild; c; c = c.nextSibling) {
    if (c.nodeType === 3) {
      if (c.nodeValue && /\S/.test(c.nodeValue)) return c.nodeValue.trimStart();
    } else if (c.nodeType === 1 && c.tagName !== "UL" && c.tagName !== "OL" && c.tagName !== "SCRIPT" && c.tagName !== "STYLE") {
      const t = _firstLiText(c);
      if (t) return t;
    }
  }
  return "";
};
const wrapPostTables = (root) => {
  if (!root?.querySelectorAll || root.classList?.contains("mobile-snippet-text")) return;
  const tables = root.querySelectorAll("table:not(.tr-caption-container):not(.fc-scrollgrid-sync-table)");
  for (let i = 0; i < tables.length; i++) {
    const tbl = tables[i];
    const parent = tbl.parentElement;
    if (!parent || parent.classList.contains("post-table-scroll") || tbl.getAttribute("role") === "presentation") continue;
    if (tbl.closest(".tr-caption-container, .smart-widget, #premium-lib-container, #rima-container, #calendar-container, #calendar-container-mobile, [data-no-table-wrap]")) continue;

    let maxCols = 0;
    const rows = tbl.rows;
    for (let r = 0; r < rows.length && r < 4; r++) {
      let cSum = 0;
      const cells = rows[r].cells;
      for (let c = 0; c < cells.length; c++) cSum += (cells[c].colSpan || 1);
      if (cSum > maxCols) maxCols = cSum;
    }

    const wrap = document.createElement("div");
    wrap.className = maxCols >= 3 ? "post-table-scroll is-wide-table" : "post-table-scroll";
    parent.insertBefore(wrap, tbl);
    wrap.appendChild(tbl);
  }
};

const tagEmojiListItems = (root) => {
  if (!root?.querySelectorAll) return;
  const items = root.querySelectorAll("ul > li");
  for (let i = 0; i < items.length; i++) {
    const li = items[i];
    if (li.classList.contains("li-emoji")) continue;
    const txt = _firstLiText(li);
    if (txt && _leadEmojiRe.test(txt)) li.classList.add("li-emoji");
  }
  wrapPostTables(root);
};
let _ytLiteBoxObs = null;
const pauseYtIframe = (ifr) => {
  if (!ifr?.contentWindow) return;
  try { ifr.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', "*"); } catch (e) {}
};

const unmountYoutubeBoxes = (root) => {
  if (!root?.querySelectorAll) return;
  root.querySelectorAll(".yt-lite-box.is-playing").forEach(box => {
    _ytLiteBoxObs?.unobserve(box);
    box.querySelectorAll("iframe").forEach(ifr => {
      ifr.removeAttribute("src");
      ifr.remove();
    });
    box.classList.remove("is-playing");
    if (box.dataset.ytid) {
      box.innerHTML = buildLiteYtInnerHtml(box.dataset.ytid, box.dataset.ytparams || "", box.dataset.ytitle || "");
    }
  });
};

document.addEventListener("click", (e) => {
  const btn = e.target.closest?.(".yt-lite-box > .yt-lite-player");
  if (!btn) return;
  e.preventDefault();
  e.stopPropagation();

  const box = btn.parentElement;
  const id = btn.dataset.ytid || box?.dataset.ytid;
  if (!box || !id) return;
  const extra = btn.dataset.ytparams || box.dataset.ytparams || "";

  document.querySelectorAll(".yt-lite-box.is-playing iframe, #yt-player, #yt-player-mobile").forEach(el => {
    if (el.tagName === "IFRAME") pauseYtIframe(el);
  });
  const juke = document.getElementById("main-juke-player");
  if (juke && !juke.paused) { try { juke.pause(); } catch (err) {} }

  const ifr = document.createElement("iframe");
  ifr.src = `https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&enablejsapi=1${extra}`;
  ifr.title = btn.getAttribute("aria-label") || "Βίντεο YouTube";
  ifr.setAttribute("frameborder", "0");
  ifr.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share");
  ifr.setAttribute("allowfullscreen", "");
  box.classList.add("is-playing");
  btn.replaceWith(ifr);

  if ("IntersectionObserver" in window) {
    if (!_ytLiteBoxObs) {
      _ytLiteBoxObs = new IntersectionObserver((entries) => {
        entries.forEach(en => {
          if (!en.isIntersecting) {
            const activeIfr = en.target.querySelector("iframe");
            if (activeIfr) pauseYtIframe(activeIfr);
          }
        });
      }, { threshold: 0.12 });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          document.querySelectorAll(".yt-lite-box.is-playing iframe").forEach(pauseYtIframe);
        }
      });
    }
    _ytLiteBoxObs.observe(box);
  }
}, true);

const runAfterLibCss = (fn) => {
  if (!document.getElementById("premium-lib-container") || !document.documentElement.classList.contains("lib-css-wait")) {
    fn();
    return;
  }
  const mo = new MutationObserver(() => {
    if (!document.documentElement.classList.contains("lib-css-wait")) {
      mo.disconnect();
      fn();
    }
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  setTimeout(() => { mo.disconnect(); fn(); }, 3000);
};

const runAfterIntro = (fn) => {
  const ov = document.getElementById("epic-intro-overlay");
  if (!ov) {
    fn();
    return;
  }
  let done = false;
  let introWasShown = document.body.classList.contains("is-in-intro") || ov.style.display !== "none";
  const finish = () => {
    if (done) return;
    done = true;
    mo.disconnect();
    clearTimeout(failSafe);
    fn();
  };
  const check = () => {
    const cur = document.getElementById("epic-intro-overlay");
    if (!cur) { finish(); return; }
    const shownNow = document.body.classList.contains("is-in-intro") || cur.style.display !== "none";
    if (shownNow) introWasShown = true;
    else if (introWasShown) finish();
  };
  const mo = new MutationObserver(check);
  mo.observe(document.body, { childList: true, attributes: true, attributeFilter: ["class"] });
  mo.observe(ov, { attributes: true, attributeFilter: ["style", "class", "aria-hidden"] });
  const failSafe = setTimeout(() => {
    if (!introWasShown) finish();
  }, 3500);
};
const SharedBlogData = (() => {
  let forcePostsVerify = false;
  const purgeTransientPostCaches = () => {
    [
      "dimper_slider_v4", "dimper_slider_rest_v4", "dimper_ticker_v1",
      "dimper_auto_alert_v1", "dimper_dimofi_v3", "dimper_eksipnes_v2",
      "dimper_syndesmoi_v2", "dimper_stc_pool_v1", "dimper_stc_card_v3",
      "dimper_mob_snip_v1"
    ].forEach(k => { try { sessionStorage.removeItem(k); } catch (e) {} });
  };
  try {
    if (performance.getEntriesByType?.("navigation")?.[0]?.type === "reload") {
      sessionStorage.removeItem("dimper_parent_posts_v1");
      purgeTransientPostCaches();
      forcePostsVerify = true;
    } else if ((window.location.pathname === "/" || window.location.pathname === "") && !/[?&](?:updated-max|q)=/i.test(window.location.search)) {
      const checkDomNewest = () => {
        const topLink = document.querySelector("#Blog1 .date-outer:not(.fb-injected) .post-title a[href], #Blog1 .mobile-post-outer .mobile-index-title a[href]");
        if (!topLink?.href) return;
        let topPath = "";
        try { topPath = new URL(topLink.href, window.location.origin).pathname; } catch (e) { return; }
        if (!topPath || topPath.includes("/2026/06/12.html")) return;
        let stale = false;
        try {
          const rawSl = sessionStorage.getItem("dimper_slider_v4");
          if (rawSl) {
            const pSl = JSON.parse(rawSl);
            if (Array.isArray(pSl?.entries) && pSl.entries.length && !pSl.entries.some(en => en.link?.some(l => l.href && l.href.includes(topPath)))) {
              stale = true;
            }
          }
          const rawPs = localStorage.getItem("dimper_posts_sum_v3") || sessionStorage.getItem("dimper_posts_sum_v3");
          if (rawPs) {
            const pPs = JSON.parse(rawPs);
            if (Array.isArray(pPs?.items) && pPs.items.length && !pPs.items.some(it => it[2] && it[2].includes(topPath))) {
              stale = true;
            }
          }
        } catch (e) {}
        if (stale) {
          window._dimperFastFeedPromise = null;
          purgeTransientPostCaches();
          forcePostsVerify = true;
        }
      };
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", checkDomNewest, { once: true });
      else checkDomNewest();
    }
  } catch (e) {}
  let parentPromise = null;
  let booksPromise = null;
  let actionsPoolPromise = null;
  let memActionsPool = null;
  let firstPagePromise = null;
  let memFirstPage = null;
  let postsSumPromise = null;
  let memPosts = null;
  let memPostsUpd = "";
  let memPostsTs = 0;
  let postsFreshChecking = false;
  let oldPostsCleaned = false;
  const POSTS_KEY = "dimper_posts_sum_v3";
  const txtDec = document.createElement("textarea");
  const readPostsCache = () => {
    if (memPosts) return { items: memPosts, upd: memPostsUpd, ts: memPostsTs };
    if (!oldPostsCleaned) {
      oldPostsCleaned = true;
      try {
        sessionStorage.removeItem("dimper_posts_sum_v1");
        sessionStorage.removeItem("dimper_posts_sum_v2");
        localStorage.removeItem("dimper_posts_sum_v1");
        localStorage.removeItem("dimper_posts_sum_v2");
      } catch (e) {}
    }
    try {
      const raw = localStorage.getItem(POSTS_KEY) || sessionStorage.getItem(POSTS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.items) && parsed.items.length) {
        memPosts = parsed.items;
        memPostsUpd = parsed.upd || "";
        memPostsTs = parsed.ts || 0;
        return { items: memPosts, upd: memPostsUpd, ts: memPostsTs };
      }
    } catch (e) {}
    return null;
  };

 let postsPersistQueued = false;
  const flushPostsCacheNow = () => {
    if (!postsPersistQueued || !memPosts) return;
    postsPersistQueued = false;
    const payload = JSON.stringify({ ts: memPostsTs, upd: memPostsUpd, items: memPosts });
    try {
      localStorage.setItem(POSTS_KEY, payload);
    } catch (e) {
      try { sessionStorage.setItem(POSTS_KEY, payload); } catch (e2) {}
    }
  };
  window.addEventListener("pagehide", flushPostsCacheNow);

  const writePostsCache = (items, upd) => {
    memPosts = items;
    memPostsUpd = upd || "";
    memPostsTs = Date.now();
    if (postsPersistQueued) return;
    postsPersistQueued = true;
    const sched = window.requestIdleCallback
      ? (cb) => window.requestIdleCallback(cb, { timeout: 2000 })
      : (cb) => setTimeout(cb, 120);
    sched(flushPostsCacheNow);
  };

const decodeEntities = (str) => {
    if (!str || !str.includes("&")) return str || "";
    txtDec.innerHTML = str;
    return txtDec.value;
  };

  let memParentMap = null;
  let memParentTs = 0;
  let memParentTuples = null;
  let memParentTuplesRef = null;

  const readParentMapCache = () => {
    if (memParentMap && (Date.now() - memParentTs < 180000)) return memParentMap;
    try {
      const raw = sessionStorage.getItem("dimper_parent_posts_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (Date.now() - parsed.ts < 180000) && parsed.map && typeof parsed.map === "object") {
          memParentMap = parsed.map;
          memParentTs = parsed.ts;
          return memParentMap;
        }
      }
    } catch (e) {}
    return null;
  };

  const buildParentTuples = (dataMap) => {
    if (!dataMap || typeof dataMap !== "object") return [];
    if (dataMap === memParentTuplesRef && memParentTuples) return memParentTuples;
    const hasM1 = /(?:^|[?&])m=1(?:&|$)/.test(window.location.search);
    const homePrefix = hasM1 ? "/?m=1" : "/";
    const keys = Object.keys(dataMap);
    const list = [];
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const p = dataMap[key];
      if (!p || typeof p !== "object") continue;
      const ts = Number(p.timestamp) || 0;
      if (ts <= 0) continue;
      const d = new Date(ts);
      if (isNaN(d.getTime())) continue;
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const cleanTitle = decodeEntities(String(p.title || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim() || "Άρθρο Γονέα";
      let thumb = "";
      if (p.imageUrl) {
        const rawImg = String(p.imageUrl).trim();
        if (rawImg.includes("res.cloudinary.com") && rawImg.includes("/upload/")) {
          thumb = rawImg.replace(/\/upload\/(?:c_(?:limit|fill),(?:w_\d+,)?(?:h_\d+,)?f_auto,q_auto\/)?/, "/upload/c_fill,w_150,h_150,f_auto,q_auto/");
        } else {
          thumb = rawImg
            .replace(/\/(s\d+|w\d+-h\d+)[^\/]*\//, "/s150-c-rw/")
            .replace(/=(?:s\d+|w\d+-h\d+)[^\/]*$/, "=s150-c-rw");
        }
      } else if (p.youtubeUrl) {
        const yt = parseYtEmbedUrl(p.youtubeUrl);
        if (yt?.id) thumb = `https://i.ytimg.com/vi/${yt.id}/hqdefault.jpg`;
      }
      list.push({ ts, tup: [dateStr, `👨‍👩‍👧‍👦 ${cleanTitle}`, `${homePrefix}#fb-post-${key}`, thumb] });
    }
    list.sort((a, b) => b.ts - a.ts);
    memParentTuplesRef = dataMap;
    memParentTuples = list.map(x => x.tup);
    return memParentTuples;
  };

  return {
    getApprovedParentPosts: () => {
      const cachedMap = readParentMapCache();
      if (cachedMap) return Promise.resolve(cachedMap);
      if (parentPromise) return parentPromise;
      const KEY = "dimper_parent_posts_v1";

      let wasAborted = false;
      parentPromise = window._bgFetch(
        'https://anartiseis-7cad1-default-rtdb.europe-west1.firebasedatabase.app/parent_posts.json?orderBy="status"&equalTo="approved"',
        {},
        3500
      )
        .then(r => {
          if (!r.ok) throw new Error("HTTP");
          return r.json();
        })
        .then(data => {
          if (data === null) {
            memParentMap = {};
            memParentTs = Date.now();
            try { sessionStorage.setItem(KEY, JSON.stringify({ ts: memParentTs, map: {} })); } catch (e) {}
            return memParentMap;
          }
          if (data && typeof data === "object" && !data.error) {
            memParentMap = data;
            memParentTs = Date.now();
            try { sessionStorage.setItem(KEY, JSON.stringify({ ts: memParentTs, map: data })); } catch (e) {}
            return data;
          }
          return null;
        })
        .catch(err => {
          if (err?.name === "AbortError" || window._isNavLeaving?.()) wasAborted = true;
          return null;
        })
        .finally(() => {
          if (wasAborted) parentPromise = null;
          else setTimeout(() => { parentPromise = null; }, 5000);
        });

      return parentPromise;
    },

    peekCachedParentTuples: () => {
      const map = readParentMapCache();
      return map ? buildParentTuples(map) : null;
    },

    getApprovedParentTuples: () => SharedBlogData.getApprovedParentPosts().then(buildParentTuples),

    getBooksJson: () => {
      if (booksPromise) return booksPromise;
      const KEY = "dimper_books_json_v1";
      try {
        const raw = sessionStorage.getItem(KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && (Date.now() - parsed.ts < 1800000) && Array.isArray(parsed.data)) {
            return Promise.resolve(parsed.data);
          }
        }
      } catch (e) {}

      const cacheVer = Math.floor(Date.now() / 86400000);
      booksPromise = window._bgFetch(`https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/vivliothiki2.json?v=${cacheVer}`)
        .then(r => { if (!r.ok) throw new Error("HTTP"); return r.json(); })
        .then(data => {
          if (Array.isArray(data)) {
            try { sessionStorage.setItem(KEY, JSON.stringify({ ts: Date.now(), data })); } catch (e) {}
            return data;
          }
          throw new Error("Invalid JSON");
        })
        .catch(err => { booksPromise = null; throw err; });

      return booksPromise;
    },

    getActionsPool: () => {
      if (memActionsPool && memActionsPool.length) return Promise.resolve(memActionsPool);
      if (actionsPoolPromise) return actionsPoolPromise;

      const POOL_KEY = "dimper_stc_pool_v1";
      const LABELS_KEY = "dimper_stc_labels_v1";
      try { sessionStorage.removeItem("dimper_scratch_v2"); } catch (e) {}

      const cachedPosts = readPostsCache()?.items;
      if (cachedPosts && cachedPosts.length) {
        const fromShared = cachedPosts.filter(tup => {
          const normCats = (tup[4] || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
          return normCats.includes("δρασει") && tup[3];
        }).map(tup => ({ d: tup[0], t: tup[1], u: tup[2], i: tup[3], s: tup[5] || "" }));
        if (fromShared.length > 0) {
          memActionsPool = fromShared;
          return Promise.resolve(fromShared);
        }
      }

      try {
        const rawPool = sessionStorage.getItem(POOL_KEY);
        if (rawPool) {
          const parsedP = JSON.parse(rawPool);
          if (parsedP && (Date.now() - parsedP.ts < 1800000) && Array.isArray(parsedP.items) && parsedP.items.length) {
            memActionsPool = parsedP.items;
            return Promise.resolve(memActionsPool);
          }
        }
      } catch (e) {}

     actionsPoolPromise = (async () => {
        const base = window.location.hostname.includes("blogspot.") ? "" : "https://dimperist.blogspot.com";
        let actionLabels = null;
        try {
          const rawLbl = sessionStorage.getItem(LABELS_KEY);
          if (rawLbl) {
            const parsedLbl = JSON.parse(rawLbl);
            if (parsedLbl && (Date.now() - parsedLbl.ts < 1800000) && Array.isArray(parsedLbl.labels) && parsedLbl.labels.length) {
              actionLabels = parsedLbl.labels;
            }
          }
        } catch (e) {}

        if (!actionLabels) {
          try {
            const catRes = await fetch(`${base}/feeds/posts/summary?alt=json&max-results=1`);
            if (catRes.ok) {
              const catData = await catRes.json();
              const found = (catData.feed?.category || [])
                .map(c => c.term)
                .filter(term => term && term.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes("δρασει"));
              if (found.length) {
                actionLabels = found;
                try { sessionStorage.setItem(LABELS_KEY, JSON.stringify({ ts: Date.now(), labels: found })); } catch (e) {}
              }
            }
          } catch (e) {}
          if (!actionLabels?.length) actionLabels = ["Δράσεις 14-25"];
        }

        const mapEntry = (ent) => {
          const rawSum = ent.summary?.$t || ent.content?.$t || "";
          const snip = rawSum
            ? decodeEntities(rawSum.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim().slice(0, 140)
            : "";
          return {
            d: ent.published?.$t || "",
            t: decodeEntities((ent.title?.$t || "").trim()) || "Χωρίς Τίτλο",
            u: ent.link?.find(l => l.rel === "alternate")?.href || "#",
            i: ent.media$thumbnail?.url || "",
            s: snip
          };
        };

        const fetchLabelEntries = async (lbl, extraParams = "") => {
          const url = lbl.includes("/")
            ? `${base}/feeds/posts/summary?alt=json&q=${encodeURIComponent(`label:"${lbl}"`)}&max-results=150${extraParams}`
            : `${base}/feeds/posts/summary/-/${encodeURIComponent(lbl)}?alt=json&max-results=150${extraParams}`;
          try {
            const r = await fetch(url);
            if (!r.ok) return [];
            const j = await r.json();
            return j?.feed?.entry || [];
          } catch (e) {
            return [];
          }
        };

        const targetLabels = actionLabels.slice(0, 6);
        const batchLists = await Promise.all(targetLabels.map(lbl => fetchLabelEntries(lbl)));
        let entries = [];
        const cutoffMs = Date.now() - 300 * 86400000;
        const oldTasks = [];

        batchLists.forEach((list, idx) => {
          if (!list.length) return;
          entries = entries.concat(list);
          const hasOldEnough = list.some(en => Date.parse(en.published?.$t || "") < cutoffMs);
          if (list.length >= 150 && !hasOldEnough) {
            oldTasks.push(fetchLabelEntries(targetLabels[idx], `&published-max=${encodeURIComponent(new Date(cutoffMs).toISOString())}`));
          }
        });

        if (oldTasks.length) {
          const oldLists = await Promise.all(oldTasks);
          oldLists.forEach(list => { if (list.length) entries = entries.concat(list); });
        }

        const seenU = new Set();
        const mapped = entries.map(mapEntry).filter(it => {
          if (!it.d || it.u === "#" || seenU.has(it.u)) return false;
          seenU.add(it.u);
          return true;
        });

        const withPics = mapped.filter(it => it.i);
        let finalPool = withPics.length > 0 ? withPics : mapped;

        if (!finalPool.length) {
          const p1 = await SharedBlogData.getFirstPostsPage().catch(() => null);
          if (p1?.items?.length) {
            const actItems = p1.items.filter(tup => {
              const nc = (tup[4] || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
              return nc.includes("δρασει") && tup[3];
            });
            const srcItems = actItems.length ? actItems : p1.items.filter(tup => tup[3]);
            finalPool = srcItems.map(tup => ({ d: tup[0], t: tup[1], u: tup[2], i: tup[3], s: tup[5] || "" }));
          }
        }

        if (finalPool.length) {
          memActionsPool = finalPool;
          try { sessionStorage.setItem(POOL_KEY, JSON.stringify({ ts: Date.now(), items: finalPool })); } catch (e) {}
        }
        return finalPool;
      })().finally(() => { actionsPoolPromise = null; });

      return actionsPoolPromise;
    },

    peekCachedPostsSummary: () => readPostsCache()?.items || null,

    getLastPostsUpdated: () => readPostsCache()?.upd || "",

    invalidatePosts: () => {
      firstPagePromise = null;
      memFirstPage = null;
      postsSumPromise = null;
      memPosts = null;
      memPostsUpd = "";
      memPostsTs = 0;
      try {
        localStorage.removeItem(POSTS_KEY);
        sessionStorage.removeItem(POSTS_KEY);
      } catch (e) {}
    },

 notifyLatestPostUrl: (rawHref) => {
      if (!rawHref) return;
      let p = "";
      try { p = new URL(rawHref, window.location.origin).pathname; } catch (e) { return; }
      if (!p || p.includes("/2026/06/12.html")) return;
      const cached = readPostsCache();
      if (cached?.items?.length && !cached.items.some(it => it[2] && it[2].includes(p))) {
        purgeTransientPostCaches();
        forcePostsVerify = true;
        SharedBlogData.getAllPostsSummary();
      }
    },

   getFirstPostsPage: (bypassCache = false) => {
      if (!bypassCache) {
        const fullCached = readPostsCache();
        if (fullCached && fullCached.items.length) {
          if (forcePostsVerify || Date.now() - fullCached.ts >= 300000) SharedBlogData.getAllPostsSummary();
          return Promise.resolve({
            total: fullCached.items.length,
            upd: fullCached.upd,
            items: fullCached.items,
            complete: true
          });
        }
        if (!forcePostsVerify && memFirstPage && (Date.now() - memFirstPage.ts < 300000)) {
          return Promise.resolve(memFirstPage);
        }
      }
      if (firstPagePromise) return firstPagePromise;

    const base = window.location.hostname.includes("blogspot.") ? "" : "https://dimperist.blogspot.com";
      const cbParam = (bypassCache || forcePostsVerify) ? `&_cb=${Date.now()}` : "";
      firstPagePromise = window._bgFetch(`${base}/feeds/posts/summary?alt=json&max-results=150&start-index=1${cbParam}`)
        .then(r => {
          if (!r.ok) throw new Error("Feed error");
          return r.json();
        })
        .then(d1 => {
          const feedUpd = d1.feed?.updated?.$t || "";
          const total = parseInt(d1.feed?.openSearch$totalResults?.$t || "0", 10);
          const entries = d1.feed?.entry || [];
          const items = [];
          for (let i = 0; i < entries.length; i++) {
            const e = entries[i];
            const dateStr = e.published?.$t ? e.published.$t.split("T")[0] : "";
            if (dateStr.length < 10) continue;
            const rawTitle = decodeEntities((e.title?.$t || "").trim()) || "Χωρίς τίτλο";
            const linkObj = e.link?.find(l => l.rel === "alternate");
            const url = linkObj ? linkObj.href : "#";
            const thumb = e.media$thumbnail?.url
              ? e.media$thumbnail.url
                  .replace(/\/(s\d+|w\d+-h\d+)[^\/]*\//, "/s150-c-rw/")
                  .replace(/=(?:s\d+|w\d+-h\d+)[^\/]*$/, "=s150-c-rw")
              : "";
            const cats = Array.isArray(e.category) ? e.category.map(c => c.term).filter(Boolean).join("|") : "";
            const rawSum = (e.summary && e.summary.$t) ? e.summary.$t : ((e.content && e.content.$t) ? e.content.$t : "");
            const snip = rawSum
              ? decodeEntities(rawSum.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim().slice(0, 180)
              : "";
            items.push([dateStr, rawTitle, url, thumb, cats, snip]);
          }
          const complete = total <= items.length || total <= 150;
          memFirstPage = { ts: Date.now(), total, upd: feedUpd, items, complete };
          if (complete && items.length) writePostsCache(items, feedUpd);
          return memFirstPage;
        })
        .finally(() => { firstPagePromise = null; });

      return firstPagePromise;
    },

    getAllPostsSummary: () => {
      const extractItems = (entries) => {
        const out = [];
        if (!Array.isArray(entries)) return out;
        for (let i = 0; i < entries.length; i++) {
          const e = entries[i];
          const dateStr = e.published?.$t ? e.published.$t.split("T")[0] : "";
          if (dateStr.length < 10) continue;
          const rawTitle = decodeEntities((e.title?.$t || "").trim()) || "Χωρίς τίτλο";
          const linkObj = e.link?.find(l => l.rel === "alternate");
          const url = linkObj ? linkObj.href : "#";
          const thumb = e.media$thumbnail?.url
            ? e.media$thumbnail.url
                .replace(/\/(s\d+|w\d+-h\d+)[^\/]*\//, "/s150-c-rw/")
                .replace(/=(?:s\d+|w\d+-h\d+)[^\/]*$/, "=s150-c-rw")
            : "";
          const cats = Array.isArray(e.category) ? e.category.map(c => c.term).filter(Boolean).join("|") : "";
          const rawSum = (e.summary && e.summary.$t) ? e.summary.$t : ((e.content && e.content.$t) ? e.content.$t : "");
          const snip = rawSum
            ? decodeEntities(rawSum.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim().slice(0, 180)
            : "";
          out.push([dateStr, rawTitle, url, thumb, cats, snip]);
        }
        return out;
      };

    const fetchNetworkPosts = () => {
        if (postsSumPromise) return postsSumPromise;
        postsSumPromise = (async () => {
          const base = window.location.hostname.includes("blogspot.") ? "" : "https://dimperist.blogspot.com";
          const p1 = await SharedBlogData.getFirstPostsPage(true);
          const feedUpd = p1.upd || "";
          const total = p1.total || 0;
          let all = [...p1.items];

          if (total > 150 && !p1.complete) {
            const cb = Math.floor(Date.now() / 60000);
            const tasks = [];
           for (let start = 151; start <= total && start <= 2500; start += 150) {
              tasks.push(
                window._bgFetch(`${base}/feeds/posts/summary?alt=json&max-results=150&start-index=${start}&_cb=${cb}`)
                  .then(r => (r.ok ? r.json() : null))
                  .catch(() => null)
              );
            }
            const pages = await Promise.all(tasks);
            pages.forEach(pg => {
              if (pg?.feed?.entry) all = all.concat(extractItems(pg.feed.entry));
            });
          }

          const seen = new Set();
          const deduped = all.filter(it => {
            const k = it[2] !== "#" ? it[2] : `${it[0]}_${it[1]}`;
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          });

       if (deduped.length) {
            forcePostsVerify = false;
            memActionsPool = null;
            writePostsCache(deduped, feedUpd);
            window.dispatchEvent(new CustomEvent("sharedPostsUpdated", { detail: deduped }));
          }
          return deduped;
        })()
          .catch(err => { throw err; })
          .finally(() => { postsSumPromise = null; });

        return postsSumPromise;
      };

      const cached = readPostsCache();
      if (cached && cached.items.length) {
        if ((forcePostsVerify || Date.now() - cached.ts >= 300000) && !postsFreshChecking && !postsSumPromise) {
          const urgentVerify = forcePostsVerify;
          postsFreshChecking = true;
          const schedCheck = urgentVerify
            ? (cb) => setTimeout(cb, 40)
            : (window.requestIdleCallback || ((cb) => setTimeout(cb, 1200)));
          schedCheck(async () => {
            try {
              const base = window.location.hostname.includes("blogspot.") ? "" : "https://dimperist.blogspot.com";
              const cb = urgentVerify ? Date.now() : Math.floor(Date.now() / 60000);
              const r = await fetch(`${base}/feeds/posts/summary?alt=json&max-results=1&_cb=${cb}`);
              if (r.ok) {
                const d = await r.json();
                const latestUpd = d?.feed?.updated?.$t || "";
                const ageHours = (Date.now() - cached.ts) / 3600000;
                forcePostsVerify = false;
                if ((latestUpd && latestUpd !== cached.upd) || ageHours > 24) {
                  purgeTransientPostCaches();
                  await fetchNetworkPosts();
                } else if (memPosts) {
                  writePostsCache(memPosts, latestUpd || cached.upd);
                }
              }
          } catch (e) {} finally {
              postsFreshChecking = false;
            }
          });
        }
        return Promise.resolve(cached.items);
      }

      return fetchNetworkPosts();
    }
  };
})();
window.SharedBlogData = SharedBlogData;

let _navParentTimer = null;
window._navigateToParentHash = (rawUrl, replaceState = false) => {
  if (!rawUrl || (window.location.pathname !== "/" && window.location.pathname !== "")) return false;
  const hashIdx = String(rawUrl).indexOf("#fb-post-");
  if (hashIdx === -1) return false;
  clearTimeout(_navParentTimer);
  const targetHash = String(rawUrl).slice(hashIdx);
  const postId = targetHash.slice(1);
  const destUrl = (window.location.pathname || "/") + window.location.search + targetHash;
  if (replaceState || (window.location.pathname + window.location.search + window.location.hash !== destUrl)) {
    try { window.history[replaceState ? "replaceState" : "pushState"](null, "", destUrl); } catch (e) {}
  }
  const scrollAccurately = (elPost) => {
    elPost.scrollIntoView({ behavior: "smooth", block: "start" });
    _navParentTimer = setTimeout(() => {
      if (!elPost.isConnected || window._isNavLeaving?.()) return;
      if (Math.abs(elPost.getBoundingClientRect().top) > 120) {
        elPost.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 440);
  };
  const existingEl = document.getElementById(postId);
  if (existingEl) {
    scrollAccurately(existingEl);
    return true;
  }
  try { window.dispatchEvent(new HashChangeEvent("hashchange")); }
  catch (e) { window.dispatchEvent(new Event("hashchange")); }
  let tries = 0;
  const scrollWhenReady = () => {
    if (window._isNavLeaving?.() || window.location.hash !== targetHash) return;
    const elPost = document.getElementById(postId);
    if (elPost) scrollAccurately(elPost);
    else if (++tries < 35) _navParentTimer = setTimeout(scrollWhenReady, 100);
  };
  scrollWhenReady();
  return true;
};

;(() => {
  "use strict";
  if (document.getElementById("premium-lib-container")) return;
  const CONSUMER_SEL = "#calendar-container, #calendar-container-mobile, #cal-archive-widget, #slider-content-desktop, #slider-content-mobile, #stc-widget, #stc-widget-mobile, #smart-hub, #smart-hub-mobile, #smart-hub2, #mobi-glass-wrapper, #desk-glass-wrapper";
  const runWarmCache = () => {
    if (!document.querySelector(CONSUMER_SEL)) return;
    const sched = window.requestIdleCallback
      ? (cb) => window.requestIdleCallback(cb, { timeout: 3500 })
      : (cb) => setTimeout(cb, 1400);
    setTimeout(() => sched(() => SharedBlogData.peekCachedPostsSummary()), 800);
  };
  if (document.readyState === "complete") runWarmCache();
  else window.addEventListener("load", runWarmCache, { once: true });
})();

;(() => {
  "use strict";
  // slide83
  // slide83
  const IS_HOME_DOC = window.location.pathname === "/" || window.location.pathname === "";
  const HOME_BASE_URL = (window.location.pathname || "/") + window.location.search;
  const FEED_BASE = window.location.hostname.includes("blogspot.") ? "" : "https://dimperist.blogspot.com";
  const CONFIG = Object.freeze({
    feedUrlFast: `${FEED_BASE}/feeds/posts/default?alt=json&max-results=12`,
    feedUrlRest: `${FEED_BASE}/feeds/posts/default?alt=json&start-index=13&max-results=94`,
    pinnedPostPath: "/2026/06/12.html",
    scriptUrl: "https://script.google.com/macros/s/AKfycbx2gHWrrA3A0MjsQLz30e3NFSpr6BzorfRf08ZR_v5of87VcgQjNSJJ_Re0ivyZYcLTxA/exec",
    reactionHideDelay: 5400,
    sliderNormalDuration: 5000,
    sliderPinnedDuration: 8000,
    welcomeIntervalDays: 15
  });

  const DEFAULT_IMAGES = Object.freeze([
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjFiu4dVYlPwxK3xtwKSurxCvPBaryI-jgcqysrU2BrKHbxlVOOKiZUT-v7wTK8UbMCfzNUjbA7aNk1e51z093ft3yC6_GkBbHu4I1-3DaxdfK-gbuzazZ0HNSBjrJ2gM_4GBBrRyFabK23uIZmXwgaezpRieBPTBWCE4pCm6kal9nAGG_5wAOsbIR7_Q8/s320/Gemini_Generated_Image_kj2jlbkj2jlbkj2j.png",
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEicnwcf5MtSIS5zph5DxV7oJnr5y7Boimib6Wpq4NGfyLvr7xCU6bU3muKSFERVBVYj0BzVBzI0JORWKuJkbLo4YrCE9S4Efu2Q3MyvOtMtX7ZfIyoZGQ5kqQLHh3ZvjQfaP6xx-RYwEshSLmLnsQxGKnbJnNmJVbVi4JaG-SvM-knJzZWTZ7Y7XreDlME/s320/Gemini_Generated_Image_y8h9zxy8h9zxy8h9.png",
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhRiqsHKDiJK_tfJo5VAqpx_s1wASZGYnSNQDfhhFEDYNowBmPGAfUQMjlTTsJSK8Rvg_aL7RSiCgc7Edx6z8W-UnB3jS_8Z5BtW2-K7gkr4dUlOCt7Q1b-n4xGJk86OzxPsWFyymq0AuIEKNcaDKp36RcnUxdcQyF-JtQDQuojBqc_2okh9-w0Bd9o1aM/s320/Gemini_Generated_Image_pa075bpa075bpa07.png",
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh98wnzkmN_Kry_Uvi_NfprZD7n9yq85Pn-ywWbjNMNQ6X7opEGMo3p5C3L5hX9qTRIEXFaRux56pMptwV7Zg-n9nNSWcfpmYBxZ2TfS2ojJHc5gZjd-IZ5ki2jGu8FIcRKUzFSulm8Ac-pVIIe9HTRxHgSg4eso3TjvxW8tAZByBYZNVLFft7EBo7T-H0/s320/Gemini_Generated_Image_ox9wwxox9wwxox9w.png"
  ]);

  const STATE = {
    isTouchDevice: false,
    isPausedByTitle: false,
    isDragging: false,
    wasDragged: false
  };

const REGEX = Object.freeze({

   YT: /(?:embed\/|v=|youtu\.be\/|vi\/|\/v\/|e\/|shorts\/|live\/|watch\?v=)([^#\&\?]{11})/,
    YT_IMG: /img\.youtube\.com\/vi\/([a-zA-Z0-9_-]{11})/,
    IMG_SIZE: /\/([swh]\d+(?:-[A-Za-z0-9_]+)*)\//,
    FB: /facebook\.com\/(?:plugins\/video|video)/
  });

  const PASSIVE = { passive: true };

 const hasFinePointer = window.matchMedia?.('(any-pointer: fine)').matches;
  const onMouseReturn = (e) => {
    if (e.pointerType === 'mouse') {
      STATE.isTouchDevice = false;
      window.removeEventListener('pointermove', onMouseReturn, PASSIVE);
    }
  };
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') {
      STATE.isTouchDevice = true;
      if (hasFinePointer) window.addEventListener('pointermove', onMouseReturn, PASSIVE);
    } else if (e.pointerType === 'mouse') {
      STATE.isTouchDevice = false;
      window.removeEventListener('pointermove', onMouseReturn, PASSIVE);
    }
  }, PASSIVE);

// Haptic Unlocker μόνο σε πραγματικό click (0 [Intervention] warnings στο πρώτο scroll κινητού)
  window.addEventListener('click', () => {
    if (navigator.vibrate) navigator.vibrate(2);
  }, { once: true, passive: true });

 // ==========================================
  // 2. UTILS & HELPERS
  // ==========================================
  
 const fallbackLogic = function(e) {
    if (e?.type === 'error' && /-rw(\/|$)/.test(this.src)) {
      this.src = this.src.replace(/-rw(\/|$)/, '$1');
      return;
    }
    if (this.src.includes('maxresdefault.jpg') && (this.naturalWidth <= 120 || e?.type === 'error')) {
      this.src = this.src.replace('maxresdefault.jpg', 'hqdefault.jpg');
    }
  };

  const Utils = {
    getRandomImg: () => DEFAULT_IMAGES[Math.floor(Math.random() * DEFAULT_IMAGES.length)],

upscaleImgUrl: (url, desktopSize = '/s1200-rw/') => {
      const targetUrl = (!url || REGEX.FB.test(url)) ? Utils.getRandomImg() : url;
      if (targetUrl.includes('img.youtube.com')) return targetUrl.replace('hqdefault.jpg', 'maxresdefault.jpg');
      const isLb = desktopSize === '/s1600-rw/' || desktopSize === '/s1080-rw/';
      const isMob = window.innerWidth <= 868;
      const wNum = isLb
        ? (isMob ? (_isLowMemMedia ? 1080 : 1440) : 1600)
        : (isMob ? (_isLowMemMedia ? 760 : 880) : 1200);
      const hNum = isLb
        ? (isMob ? (_isLowMemMedia ? 1920 : 2560) : 2600)
        : (isMob ? 1350 : 1600);
      if (targetUrl.includes('res.cloudinary.com') && targetUrl.includes('/upload/')) {
        return targetUrl.replace(/\/upload\/(?:c_limit,w_\d+,f_auto,q_auto\/)?/, `/upload/c_limit,w_${wNum},f_auto,q_auto/`);
      }
      if (REGEX.IMG_SIZE.test(targetUrl)) {
        return targetUrl.replace(REGEX.IMG_SIZE, `/w${wNum}-h${hNum}-rw/`);
      }
      if (/(?:blogger\.googleusercontent\.com|bp\.blogspot\.com)/i.test(targetUrl)) {
        if (/=(?:[swh]\d+[^/?#]*|d)$/i.test(targetUrl)) {
          return targetUrl.replace(/=(?:[swh]\d+[^/?#]*|d)$/i, `=w${wNum}-h${hNum}-rw`);
        }
        if (/\/img\/a\/[A-Za-z0-9_-]+$/i.test(targetUrl)) {
          return `${targetUrl}=w${wNum}-h${hNum}-rw`;
        }
      }
      return targetUrl;
    },

    getThumbnailUrl: (url) => {
      if (!url || url.includes('facebook.com')) return url;
      if (url.includes('img.youtube.com')) return url.replace('maxresdefault.jpg', 'hqdefault.jpg');
      if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
        return url.replace(/\/upload\/(?:c_limit,w_\d+,f_auto,q_auto\/)?/, '/upload/c_fill,w_150,h_150,f_auto,q_auto/');
      }
      if (REGEX.IMG_SIZE.test(url)) return url.replace(REGEX.IMG_SIZE, '/s150-c-rw/');
      if (/(?:blogger\.googleusercontent\.com|bp\.blogspot\.com)/i.test(url)) {
        if (/=(?:[swh]\d+[^/?#]*|d)$/i.test(url)) {
          return url.replace(/=(?:[swh]\d+[^/?#]*|d)$/i, '=s150-c-rw');
        }
        if (/\/img\/a\/[A-Za-z0-9_-]+$/i.test(url)) {
          return `${url}=s150-c-rw`;
        }
      }
      return url;
    },

    // --- Η ΔΙΟΡΘΩΣΗ: Απλά καλεί την εξωτερική συνάρτηση ---
    handleImageFallback: (imgEl) => {
      imgEl.onload = fallbackLogic;
      imgEl.onerror = fallbackLogic;
    },

   _txtDec: document.createElement('textarea'),
    _decodeEnt: (s) => {
      if (!s || !s.includes('&')) return s || '';
      Utils._txtDec.innerHTML = s;
      return Utils._txtDec.value;
    },

    extractData: (htmlStr) => {
      if (!htmlStr) return { imgs: [Utils.getRandomImg()], text: "", widgetHtml: null };

      // Χρήση DOMParser ΜΟΝΟ αν η ανάρτηση περιέχει διαδραστικό .smart-widget
      if (htmlStr.includes('smart-widget')) {
        const doc = new DOMParser().parseFromString(htmlStr, 'text/html');
        let widgetHtml = null;
        const widgetNode = doc.querySelector('.smart-widget');
        if (widgetNode) {
          widgetHtml = widgetNode.innerHTML;
          widgetNode.remove();
        }
        const imgs = Array.from(doc.images)
          .filter(img => img.getAttribute('width') !== '1' && img.getAttribute('height') !== '1' && !img.src.includes('tracker') && !img.src.includes('feedburner'))
          .map(img => img.src)
          .filter(Boolean);
        doc.querySelectorAll('iframe').forEach(iframe => {
          const src = iframe.src || '';
          const match = src.match(REGEX.YT);
          if (match?.[1]) imgs.push(`https://img.youtube.com/vi/${match[1]}/hqdefault.jpg`);
          else if (REGEX.FB.test(src)) imgs.push(src);
        });
        doc.querySelectorAll('style, script').forEach(el => el.remove());
        doc.querySelectorAll('a').forEach(a => {
          const txt = a.textContent.trim();
          if (txt) a.replaceWith(`[[[${txt}]]]`);
        });
        doc.querySelectorAll('br, p, div, h1, h2, h3, h4, li, blockquote').forEach(el => {
          el.insertAdjacentText('afterend', ' ');
        });
        const fullText = (doc.body.textContent || "").replace(/\s+/g, ' ').trim();
        return { imgs: imgs.length ? imgs : [Utils.getRandomImg()], text: fullText, widgetHtml };
      }

      // Υπερ-γρήγορη εξαγωγή χωρίς κατασκευή DOM δέντρου (0ms RAM/CPU)
      const cleanHtml = htmlStr
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ');

      const imgs = [];
      const imgTagRe = /<img\b[^>]*>/gi;
      let m;
      while ((m = imgTagRe.exec(cleanHtml)) !== null) {
        const tag = m[0];
        if (/\bwidth\s*=\s*["']?1["']?(?:\s|>|\/)/i.test(tag) || /\bheight\s*=\s*["']?1["']?(?:\s|>|\/)/i.test(tag)) continue;
        const srcM = tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
        if (srcM?.[1] && !srcM[1].includes('tracker') && !srcM[1].includes('feedburner')) {
          imgs.push(Utils._decodeEnt(srcM[1]));
        }
      }

      const ifrRe = /<iframe\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi;
      while ((m = ifrRe.exec(cleanHtml)) !== null) {
        const src = Utils._decodeEnt(m[1]);
        const ytM = src.match(REGEX.YT);
        if (ytM?.[1]) imgs.push(`https://img.youtube.com/vi/${ytM[1]}/hqdefault.jpg`);
        else if (REGEX.FB.test(src)) imgs.push(src);
      }

      const withLinks = cleanHtml.replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, (_, inner) => {
        const t = Utils._decodeEnt(inner.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
        return t ? ` [[[${t}]]] ` : ' ';
      });
      const fullText = Utils._decodeEnt(withLinks.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

      return {
        imgs: imgs.length ? imgs : [Utils.getRandomImg()],
        text: fullText,
        widgetHtml: null
      };
    },

   buildSafeTextNodes: (text, containerEl) => {
      containerEl.textContent = ''; 
      
      let safeText = text || '';
      
      // 1. Μετράμε πόσα [[[ άνοιξαν και πόσα ]]] έκλεισαν στο συγκεκριμένο κομμάτι κειμένου
      const openCount = (safeText.match(/\[\[\[/g) || []).length;
      const closeCount = (safeText.match(/\]\]\]/g) || []).length;

      // 2. Αν λείπει το κλείσιμο (γιατί κόπηκε από το "..." του slider)
      if (openCount > closeCount) {
        if (safeText.endsWith('...')) {
          safeText = safeText.slice(0, -3) + ']]]...';
        } else {
          safeText += ']]]';
        }
      } 
      // 3. Αν λείπει το άνοιγμα (γιατί είναι η συνέχεια του link στο επόμενο slide κειμένου)
      else if (closeCount > openCount) {
        safeText = '[[[' + safeText;
      }

      // 4. Προχωράμε κανονικά στον διαχωρισμό (τώρα πια είναι ασφαλές και ισορροπημένο)
      const parts = safeText.split(/\[\[\[(.*?)\]\]\]/g);
      const fragment = document.createDocumentFragment();
      
      parts.forEach((part, idx) => {
        if (!part) return;
        if (idx % 2 === 1) { 
          const span = Object.assign(document.createElement('span'), { className: 'fake-link', textContent: part });
          fragment.appendChild(span);
        } else {
          // Καθαρίζουμε αθόρυβα τυχόν σπασμένα brackets αν ξέμειναν ποτέ σε απλό κείμενο
          const cleanPart = part.replace(/\[\[\[|\]\]\]/g, '');
          fragment.appendChild(document.createTextNode(cleanPart));
        }
      });
      
      containerEl.appendChild(fragment);
    },

    forceReflow: (el) => { void el.offsetWidth; },

    throttle: (func, limit) => {
      let inThrottle;
      return function(...args) {
        if (!inThrottle) {
          func.apply(this, args);
          inThrottle = true;
          setTimeout(() => { inThrottle = false; }, limit);
        }
      };
    }
  };

const NavManager = {
    init: () => {
      const nav = document.getElementById('main-pill-nav') || document.querySelector('#HTML1 nav');
      if (!nav) return;

      const track = nav.querySelector('.nav-scroll-track');
      const navSearchBtn = document.getElementById('nav-search-btn');
      const sPop = document.getElementById('search-pop');
      const isCoarseEnv = () => Boolean(STATE.isTouchDevice || window.matchMedia?.('(pointer: coarse), (hover: none)').matches);

      let spacer = document.getElementById('nav-flow-spacer');
      if (!spacer && nav.parentNode) {
        spacer = document.createElement('div');
        spacer.id = 'nav-flow-spacer';
        spacer.setAttribute('aria-hidden', 'true');
        spacer.style.cssText = 'display:none;width:100%;margin:0;padding:0;border:0;pointer-events:none;flex-shrink:0;';
        nav.parentNode.insertBefore(spacer, nav);
      }
      document.body.classList.add('has-nav-spacer');

      // 1. Φωτισμός ενεργής σελίδας / κατηγορίας
      const curPath = window.location.pathname;
      if (curPath === '/' || curPath === '') {
        nav.querySelector('.nav-home')?.classList.add('is-current');
      } else {
        nav.querySelectorAll('a[href]').forEach(a => {
          try {
            const u = new URL(a.href, window.location.origin);
            if (u.hostname === window.location.hostname && u.pathname === curPath) {
              a.classList.add('is-current');
              a.closest('.dropdown')?.querySelector(':scope > button')?.classList.add('is-current');
            }
          } catch (err) {}
        });
      }

      // 2. Έλεγχος ανεπαίσθητου «σβησίματος» & ομαλού αγγίγματος στην κυλιόμενη μπάρα
     // 2. Έλεγχος ανεπαίσθητου «σβησίματος» & ομαλού αγγίγματος στην κυλιόμενη μπάρα
      let edgeRaf = null;
      let needTrackRecalc = true;
      let cachedMaxLeft = 0;
      let hasScrollL = false;
      let hasScrollR = false;

      const applyScrollEdges = () => {
        if (!track) return;
        const sl = track.scrollLeft;
        const nextL = sl > 8;
        const nextR = cachedMaxLeft > 8 && sl < cachedMaxLeft - 8;
        if (nextL !== hasScrollL) { hasScrollL = nextL; nav.classList.toggle('has-scroll-left', nextL); }
        if (nextR !== hasScrollR) { hasScrollR = nextR; nav.classList.toggle('has-scroll-right', nextR); }
      };
      const updateScrollEdges = () => {
        if (!track) return;
        cachedMaxLeft = Math.max(0, track.scrollWidth - track.clientWidth);
        applyScrollEdges();
      };
      const onTrackScroll = () => {
        if (edgeRaf) return;
        edgeRaf = window.requestAnimationFrame(() => {
          edgeRaf = null;
          if (needTrackRecalc) { needTrackRecalc = false; updateScrollEdges(); }
          else applyScrollEdges();
        });
      };
      const scheduleScrollEdges = () => {
        needTrackRecalc = true;
        onTrackScroll();
      };

      let touchStartScrollLeft = 0;
      let trackWasDragged = false;
      let dragResetTimer = null;
      if (track) {
        track.addEventListener('scroll', onTrackScroll, PASSIVE);
        if ('ResizeObserver' in window) {
          new ResizeObserver(scheduleScrollEdges).observe(track);
        } else {
          window.addEventListener('resize', scheduleScrollEdges, PASSIVE);
        }
        document.fonts?.ready?.then(scheduleScrollEdges).catch(() => {});

        track.addEventListener('touchstart', () => {
          clearTimeout(dragResetTimer);
          touchStartScrollLeft = track.scrollLeft;
          trackWasDragged = false;
        }, PASSIVE);
        track.addEventListener('touchmove', () => {
          if (Math.abs(track.scrollLeft - touchStartScrollLeft) > 14) trackWasDragged = true;
        }, PASSIVE);
        const clearDragSoon = () => {
          clearTimeout(dragResetTimer);
          dragResetTimer = setTimeout(() => { trackWasDragged = false; }, 320);
        };
        track.addEventListener('touchend', clearDragSoon, PASSIVE);
        track.addEventListener('touchcancel', clearDragSoon, PASSIVE);

        window.requestAnimationFrame(() => {
          const activePill = track.querySelector(':scope > .is-current, :scope > .dropdown > .is-current');
          if (activePill && track.scrollWidth > track.clientWidth + 8) {
            const targetLeft = activePill.offsetLeft - (track.clientWidth / 2) + (activePill.offsetWidth / 2);
            track.scrollLeft = Math.max(0, targetLeft);
          }
          updateScrollEdges();
        });
      }

      // 3. Βοηθητικά για υπομενού & μικρό συννεφάκι αναζήτησης (#search-pop)
    // 3. Βοηθητικά για υπομενού & μικρό συννεφάκι αναζήτησης (#search-pop)
      const dropdownItems = Array.from(nav.querySelectorAll('.dropdown'), dd => ({
        dd,
        btn: dd.querySelector(':scope > button')
      }));
      let anyDropdownDirty = false;

      const closeAllDropdowns = (addForceClose = false, exceptDd = null) => {
        if (!anyDropdownDirty && !addForceClose) return;
        dropdownItems.forEach(({ dd, btn }) => {
          if (dd === exceptDd) return;
          dd.classList.remove('is-open');
          delete dd.dataset.dismissable;
          btn?.setAttribute('aria-expanded', 'false');
          if (addForceClose) dd.classList.add('force-closed');
        });
        anyDropdownDirty = Boolean(exceptDd && (exceptDd.classList.contains('is-open') || exceptDd.dataset.dismissable));
        if (addForceClose) {
          setTimeout(() => {
            dropdownItems.forEach(({ dd }) => {
              if (dd.classList.contains('force-closed') && !dd.matches(':hover')) {
                dd.classList.remove('force-closed');
              }
            });
          }, 160);
        }
      };

   let kbGuardUntil = 0;
      const isTypingInNavSearch = () => Boolean(
        sPop &&
        sPop.classList.contains('is-open') &&
        sPop.classList.contains('nav-anchor-pos') &&
        (Date.now() < kbGuardUntil || (isCoarseEnv() && sPop.contains(document.activeElement)))
      );

      let lastPopTop = -1, lastPopRight = -1;
      const syncSearchExpandState = () => {
        if (!sPop) return false;
        const inp = sPop.querySelector('input[type="search"], input[type="text"]');
        const hasText = Boolean(inp && inp.value.trim().length > 0);
        const focusedCoarse = Boolean(isCoarseEnv() && sPop.contains(document.activeElement));
        const shouldExpand = hasText || focusedCoarse;
        if (sPop.classList.contains('is-searching') !== shouldExpand) {
          sPop.classList.toggle('is-searching', shouldExpand);
        }
        return shouldExpand;
      };

      const positionNavSearchPop = () => {
        if (!sPop || !navSearchBtn) return;
        const expanded = syncSearchExpandState();
        const vv = window.visualViewport;
        const vw = document.documentElement.clientWidth || window.innerWidth;
        const vh = vv ? vv.height : window.innerHeight;
        const vvTop = vv ? vv.offsetTop : 0;
        const popH = sPop.offsetHeight || 56;
        const navRect = nav.getBoundingClientRect();
        const btnRect = navSearchBtn.getBoundingClientRect();

        const reserveBelow = expanded
          ? Math.min(250, Math.max(145, Math.round(vh * 0.56)))
          : 16;
        const minTop = Math.round(vvTop + 8);
        const maxTop = Math.max(minTop, Math.round(vvTop + vh - popH - reserveBelow));
        const rawTop = Math.round(Math.max(4, navRect.bottom) + 8);
        const topPx = Math.max(minTop, Math.min(rawTop, maxTop));

        if (topPx !== lastPopTop) {
          lastPopTop = topPx;
          sPop.style.setProperty('--nav-pop-top', `${topPx}px`);
        }

        if (vw > 640) {
          const maxExpandedW = Math.min(Math.round(vw * 0.92), 395);
          const rightPx = Math.max(12, Math.min(Math.round(vw - btnRect.right), vw - maxExpandedW - 12));
          if (rightPx !== lastPopRight) {
            lastPopRight = rightPx;
            sPop.style.setProperty('--nav-pop-right', `${rightPx}px`);
          }
        }

        const visRes = sPop.querySelector('.sis-results-box.is-visible');
        if (visRes) {
          const spaceBelow = Math.max(105, Math.min(340, Math.floor(vvTop + vh - (topPx + popH) - 12)));
          visRes.style.maxHeight = `${spaceBelow}px`;
        }
      };

      let vvListenersBound = false;
      const onVvChange = () => {
        if (!sPop?.classList.contains('is-open') || !sPop.classList.contains('nav-anchor-pos')) return;
        if (isCoarseEnv()) kbGuardUntil = Date.now() + 450;
        positionNavSearchPop();
      };
      const bindSearchViewport = (bind) => {
        if (bind === vvListenersBound) return;
        vvListenersBound = bind;
        if (bind) {
          window.addEventListener('resize', onVvChange, PASSIVE);
          if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', onVvChange, PASSIVE);
            window.visualViewport.addEventListener('scroll', onVvChange, PASSIVE);
          }
        } else {
          window.removeEventListener('resize', onVvChange, PASSIVE);
          if (window.visualViewport) {
            window.visualViewport.removeEventListener('resize', onVvChange, PASSIVE);
            window.visualViewport.removeEventListener('scroll', onVvChange, PASSIVE);
          }
        }
      };

   if (sPop && sPop.parentElement !== document.body) {
        document.body.appendChild(sPop);
        sPop.classList.add('nav-anchor-pos');
      }

      let shrinkSearchTimer = null;
      const closeNavSearchPop = () => {
        if (!sPop || !sPop.classList.contains('is-open') || !sPop.classList.contains('nav-anchor-pos')) return;
        bindSearchViewport(false);
        kbGuardUntil = 0;
        lastPopTop = lastPopRight = -1;
        nav.classList.remove('has-search-open');
        sPop.classList.remove('is-open');
        if (navSearchBtn?.classList.contains('is-active')) navSearchBtn.classList.remove('is-active');
        sPop.querySelector('input')?.blur();
      };

      if (sPop && navSearchBtn) {
        let searchWasOpenOnPress = false;
        let navTouchStartY = 0;
        navSearchBtn.addEventListener('pointerdown', () => {
          searchWasOpenOnPress = sPop.classList.contains('is-open') && sPop.classList.contains('nav-anchor-pos');
        }, PASSIVE);

        nav.addEventListener('touchstart', (e) => {
          navTouchStartY = e.touches[0]?.clientY || 0;
        }, PASSIVE);
        nav.addEventListener('touchmove', (e) => {
          if (sPop.classList.contains('is-open') && sPop.classList.contains('nav-anchor-pos')) {
            if (Math.abs((e.touches[0]?.clientY || 0) - navTouchStartY) > 14) closeNavSearchPop();
          }
        }, PASSIVE);

        new MutationObserver(() => {
          const isOpen = sPop.classList.contains('is-open');
          const isMob = sPop.classList.contains('mobile-pos');
          const hasAnchor = sPop.classList.contains('nav-anchor-pos');
          clearTimeout(shrinkSearchTimer);
          if (!isOpen || isMob) {
            bindSearchViewport(false);
            lastPopTop = lastPopRight = -1;
            nav.classList.remove('has-search-open');
            if (isMob && hasAnchor) sPop.classList.remove('nav-anchor-pos');
            if (navSearchBtn.classList.contains('is-active')) navSearchBtn.classList.remove('is-active');
            if (sPop.classList.contains('is-searching')) {
              shrinkSearchTimer = setTimeout(() => {
                if (!sPop.classList.contains('is-open')) sPop.classList.remove('is-searching');
              }, 230);
            }
            return;
          }
          nav.classList.toggle('has-search-open', isOpen && hasAnchor);
          bindSearchViewport(isOpen && hasAnchor);
        }).observe(sPop, { attributes: true, attributeFilter: ['class'] });

        sPop.addEventListener('focusin', () => {
          if (sPop.classList.contains('is-open') && sPop.classList.contains('nav-anchor-pos')) {
            kbGuardUntil = Date.now() + 750;
            positionNavSearchPop();
          }
        }, PASSIVE);
        sPop.addEventListener('focusout', () => {
          if (sPop.classList.contains('is-open') && sPop.classList.contains('nav-anchor-pos') && isCoarseEnv()) {
            kbGuardUntil = Date.now() + 550;
            setTimeout(() => {
              if (sPop.classList.contains('is-open') && sPop.classList.contains('nav-anchor-pos')) {
                positionNavSearchPop();
              }
            }, 120);
          }
        }, PASSIVE);
        sPop.addEventListener('input', () => {
          if (sPop.classList.contains('is-open') && sPop.classList.contains('nav-anchor-pos')) {
            if (isCoarseEnv()) kbGuardUntil = Date.now() + 550;
            positionNavSearchPop();
          }
        }, PASSIVE);

        navSearchBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (trackWasDragged) {
            trackWasDragged = false;
            searchWasOpenOnPress = false;
            return;
          }
          if (navigator.vibrate) navigator.vibrate(10);

          closeAllDropdowns(true);
          document.getElementById('a11y-menu')?.classList.remove('is-open');
          document.getElementById('lib-options')?.classList.remove('show');
          document.getElementById('contact-options')?.classList.remove('show');
          document.getElementById('share-options')?.classList.remove('show');
          document.getElementById('smart-toc-panel')?.classList.remove('is-open');
          document.getElementById('smart-toc-wrapper')?.classList.remove('is-open');
          if (document.getElementById('main-master-fab')?.classList.contains('is-open')) {
            window.toggleSpeedDial?.(true);
          }

          const wasOpenFromNav = searchWasOpenOnPress || (sPop.classList.contains('is-open') && sPop.classList.contains('nav-anchor-pos'));
          searchWasOpenOnPress = false;
          if (wasOpenFromNav) {
            closeNavSearchPop();
            return;
          }

     kbGuardUntil = Date.now() + 450;
          window._ensureInstantSearch?.();
          sPop.classList.remove('mobile-pos');
          sPop.classList.add('nav-anchor-pos');
          positionNavSearchPop();
          nav.classList.add('has-search-open');
          sPop.classList.add('is-open');
          navSearchBtn.classList.add('is-active');

          const inp = sPop.querySelector('input[type="search"], input[type="text"]');
          if (inp && !window.matchMedia('(pointer: coarse)').matches) {
            inp.focus({ preventScroll: true });
            setTimeout(() => inp.focus({ preventScroll: true }), 80);
          }
        });
      }

    // 4. Sticky πλοήγηση στο Scroll (μηδενικό layout shift με αντιγραφή margins στο spacer)
      let ticking = false;
      let lastScrollY = Math.max(0, window.scrollY);
      let wasScrolled = false;
      let isNavHidden = false;
      let cachedNavH = 0;
      let cachedMarginTop = '4px';
      let cachedMarginBottom = '8px';
      let metricsRaf = null;

      const cacheNavBoxMetrics = () => {
        if (wasScrolled || nav.offsetHeight <= 0) return;
        cachedNavH = nav.offsetHeight;
        const cs = window.getComputedStyle(nav);
        cachedMarginTop = cs.marginTop || '0px';
        cachedMarginBottom = cs.marginBottom || '0px';
      };
      const scheduleNavMetrics = () => {
        if (metricsRaf) return;
        metricsRaf = window.requestAnimationFrame(() => {
          metricsRaf = null;
          cacheNavBoxMetrics();
          updateScrollEdges();
        });
      };
      scheduleNavMetrics();

      observeBodyResize(scheduleNavMetrics);
      new MutationObserver(scheduleNavMetrics)
        .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

      const setNavHidden = (hidden) => {
        if (isNavHidden === hidden) return;
        isNavHidden = hidden;
        nav.classList.toggle('nav-hidden-active', hidden);
      };

      window.addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(() => {
          const currentScrollY = Math.max(0, window.scrollY);
          const isScrolled = currentScrollY > 350;
          const typingSearch = isTypingInNavSearch();

        if (isScrolled !== wasScrolled) {
            if (isScrolled && spacer) {
              if (!cachedNavH) cacheNavBoxMetrics();
              spacer.style.height = `${cachedNavH || nav.offsetHeight}px`;
              spacer.style.marginTop = cachedMarginTop;
              spacer.style.marginBottom = cachedMarginBottom;
              spacer.style.display = 'block';
            } else if (spacer) {
              spacer.style.display = 'none';
            }
            wasScrolled = isScrolled;
            nav.classList.toggle('nav-fixed', isScrolled);
            if (!('ResizeObserver' in window)) scheduleScrollEdges();
            lastScrollY = currentScrollY;
          }

          if (typingSearch) {
            setNavHidden(false);
            lastScrollY = currentScrollY;
            positionNavSearchPop();
            ticking = false;
            return;
          }

          const diffY = currentScrollY - lastScrollY;
          if (isScrolled) {
            if (diffY > 8) {
              closeAllDropdowns(false);
              closeNavSearchPop();
              setNavHidden(true);
              lastScrollY = currentScrollY;
            } else if (diffY < -8) {
              closeAllDropdowns(false);
              setNavHidden(false);
              lastScrollY = currentScrollY;
            }
          } else {
            setNavHidden(false);
            if (Math.abs(diffY) > 12) {
              closeAllDropdowns(false);
              lastScrollY = currentScrollY;
            }
          }

          if (sPop?.classList.contains('is-open') && sPop.classList.contains('nav-anchor-pos')) {
            const nr = nav.getBoundingClientRect();
            if (isNavHidden || nr.bottom < 8) closeNavSearchPop();
            else positionNavSearchPop();
          }

          ticking = false;
        });
      }, PASSIVE);

    // 5. Αλληλεπίδραση με τα Dropdowns (Touch, Desktop Ποντίκι & Πληκτρολόγιο)
      let hasNavInteraction = false;
      const canHoverFine = Boolean(window.matchMedia?.('(any-hover: hover), (any-pointer: fine)').matches);
      (canHoverFine ? ['mouseenter', 'touchstart', 'focusin'] : ['touchstart', 'focusin']).forEach(evt =>
        nav.addEventListener(evt, () => { hasNavInteraction = true; }, PASSIVE)
      );

    if (canHoverFine) {
        dropdownItems.forEach(({ dd, btn }) => {
          dd.addEventListener('mouseenter', () => {
            if (isCoarseEnv() || (sPop?.classList.contains('is-open') && sPop.classList.contains('nav-anchor-pos'))) return;
            dd._hoverTs = Date.now();
            closeAllDropdowns(false, dd);
            if (nav.contains(document.activeElement) && !dd.contains(document.activeElement)) {
              document.activeElement.blur();
            }
          }, PASSIVE);

          dd.addEventListener('mouseleave', () => {
            dd.classList.remove('force-closed');
            delete dd.dataset.dismissable;
            if (!isCoarseEnv()) {
              dd.classList.remove('is-open');
              btn?.setAttribute('aria-expanded', 'false');
            }
          }, PASSIVE);

          dd.addEventListener('focusout', (e) => {
            if (!isCoarseEnv() && e.relatedTarget && !dd.contains(e.relatedTarget)) {
              dd.classList.remove('is-open');
              btn?.setAttribute('aria-expanded', 'false');
            }
          });
        });

        nav.querySelectorAll('.nav-scroll-track > a, .nav-scroll-track > button').forEach(el => {
          el.addEventListener('mouseenter', () => {
            if (!isCoarseEnv()) closeAllDropdowns(false);
          }, PASSIVE);
        });
      }

      nav.addEventListener('click', (e) => {
        if (trackWasDragged) {
          e.preventDefault();
          e.stopPropagation();
          trackWasDragged = false;
          return;
        }

        const dropBtn = e.target.closest('.dropdown > button');
        if (dropBtn && nav.contains(dropBtn)) {
          e.preventDefault();
          e.stopPropagation();
          hasNavInteraction = true;
          closeNavSearchPop();

          const dd = dropBtn.parentElement;
          const isKeyboardClick = e.detail === 0;

          if (isCoarseEnv() || isKeyboardClick) {
            const wasOpen = dd.classList.contains('is-open');
            closeAllDropdowns(true);

            if (wasOpen) {
              if (!isKeyboardClick) dropBtn.blur();
            } else {
              dd.classList.remove('force-closed');
              dd.classList.add('is-open');
              dropBtn.setAttribute('aria-expanded', 'true');
              anyDropdownDirty = true;
              if (track && cachedMaxLeft > 8) {
                const centerLeft = dropBtn.offsetLeft - (track.clientWidth / 2) + (dropBtn.offsetWidth / 2);
                track.scrollTo({ left: Math.max(0, centerLeft), behavior: 'smooth' });
              }
            }
          } else {
            // Desktop κλικ με ποντίκι: το 1ο γρήγορο κλικ μετά το hover το κρατάει ανοιχτό, το επόμενο το κλείνει/ανοίγει
            closeAllDropdowns(false, dd);
            if (dd.classList.contains('force-closed')) {
              dd.classList.remove('force-closed');
              dd.dataset.dismissable = '1';
              dropBtn.setAttribute('aria-expanded', 'true');
              anyDropdownDirty = true;
            } else if (dd.dataset.dismissable === '1' || (Date.now() - (dd._hoverTs || 0) > 600)) {
              dd.classList.add('force-closed');
              delete dd.dataset.dismissable;
              dropBtn.setAttribute('aria-expanded', 'false');
              dropBtn.blur();
            } else {
              dd.dataset.dismissable = '1';
              dropBtn.setAttribute('aria-expanded', 'true');
              anyDropdownDirty = true;
            }
          }
          return;
        }

        if (e.target.closest('.dropdown-content a')) {
          closeAllDropdowns(true);
        }
      });

      nav.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
          const dropBtn = e.target.closest('.dropdown > button');
          if (dropBtn) {
            e.preventDefault();
            const dd = dropBtn.parentElement;
            closeAllDropdowns(false, dd);
            dd.classList.remove('force-closed');
            dd.classList.add('is-open');
            dropBtn.setAttribute('aria-expanded', 'true');
            anyDropdownDirty = true;
            dd.querySelector('.dropdown-content a')?.focus();
          }
        }
      });

      document.addEventListener('pointerdown', (e) => {
        if (sPop?.classList.contains('is-open') && sPop.classList.contains('nav-anchor-pos') && !sPop.contains(e.target) && !nav.contains(e.target)) {
          kbGuardUntil = 0;
          closeNavSearchPop();
        }
        if (!hasNavInteraction || nav.contains(e.target)) return;
        hasNavInteraction = false;
        closeAllDropdowns(true);
        if (nav.contains(document.activeElement)) document.activeElement.blur();
      }, PASSIVE);

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          closeAllDropdowns(true);
          closeNavSearchPop();
        }
      });
    }
  };

  // ==========================================
  // 4. REACTIONS MANAGER (FIREBASE EDITION)
  // ==========================================
const ReactionsManager = {
    observer: new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const rDiv = entry.target;
          observer.unobserve(rDiv);
          rDiv.dataset.fetched = 'true';

          const postId = rDiv.dataset.postid;
          if (!postId) return;
          const safePostId = postId.replace(/[\.\#\$\[\]\/]/g, '_');

          fetchPostReactionsLite(safePostId).then((d) => {
            if (rDiv.classList.contains('is-voting')) return;
            const sLove = rDiv.querySelector('.count-love'); if (sLove) sLove.textContent = d.love || 0;
            const sFunny = rDiv.querySelector('.count-funny'); if (sFunny) sFunny.textContent = d.funny || 0;
            const sWow = rDiv.querySelector('.count-wow'); if (sWow) sWow.textContent = d.wow || 0;
          });
        }
      });
    }, { rootMargin: '50px 0px', threshold: 0.1 }),
    
  handleVote: async (btn) => {
      const rDiv = btn.closest('.floating-reactions');
      if (!rDiv || rDiv.classList.contains('is-voting') || rDiv.classList.contains('voted')) return;

      const postId = rDiv.dataset.postid;
      if (!postId) return;
      const safePostId = postId.replace(/[\.\#\$\[\]\/]/g, '_');
      const type = btn.dataset.type;
      const countSpan = btn.querySelector('span:last-child');
      const prevCount = countSpan.textContent; 

      rDiv.classList.add('is-voting', 'voted');
      rDiv.style.pointerEvents = 'none';
      countSpan.textContent = "..";

      const db = await getReactionsDbAsync();
      if (!db) {
        rDiv.classList.remove('is-voting', 'voted');
        rDiv.style.pointerEvents = 'auto';
        countSpan.textContent = prevCount;
        return;
      }
      
      const reactionRef = db.ref('reactions/' + safePostId + '/' + type);
      const totalRef = db.ref('stats/total_reactions');
      
      reactionRef.transaction((currentCount) => (currentCount || 0) + 1)
      .then((txResult) => {
        // 1. Ενημέρωση UI με ασφάλεια 
        try { localStorage.setItem(`feedback_${safePostId}`, 'voted'); } catch(e) {}
        rDiv.classList.remove('is-voting');
        countSpan.textContent = txResult.snapshot?.val() ?? ((parseInt(prevCount, 10) || 0) + 1);
        window.dispatchEvent(new CustomEvent('reactionSync', { detail: { safePostId, type, newCount: countSpan.textContent } }));
        if (navigator.vibrate) navigator.vibrate(20);

       // --- Εφέ με τα Particles ---
        const emojis = { love: '❤️', funny: '😂', wow: '😮' };
        for (let i = 0; i < 5; i++) {
          const particle = document.createElement('span');
          particle.textContent = emojis[type] || '✨';
          particle.className = 'reaction-particle';
          particle.style.left = `calc(50% + ${(Math.random() - 0.5) * 40}px)`;
          particle.style.animationDelay = `${Math.random() * 0.15}s`;
          btn.appendChild(particle);
          setTimeout(() => particle.remove(), 1400);
        }

      totalRef.transaction((currentTotal) => (currentTotal || 0) + 1).catch(console.warn);
      })
      .catch((error) => {
        // Μπαίνει εδώ μόνο αν αποτύχει η ψήφος του post
        console.error("Σφάλμα Firebase:", error);
        rDiv.classList.remove('is-voting', 'voted');
        rDiv.style.pointerEvents = 'auto';
        countSpan.textContent = prevCount; // Επαναφορά σε περίπτωση που πέσει το ίντερνετ
      });
    }
  };

  // ==========================================
  // 5. LIGHTBOX MANAGER
  // ==========================================
  const LightboxManager = {
    el: document.getElementById('custom-lightbox'),
    img: document.getElementById('lightbox-img'),
    video: document.getElementById('lightbox-video'),
    counter: document.querySelector('.lightbox-counter'),
    download: document.getElementById('lightbox-download'),
    thumbnailsCont: document.querySelector('.lightbox-thumbnails'),
    images: [],
   index: 0,
  videoInterval: null,
    swipeTimeout: null, // Αποθήκευση του timeout
    closeTimeout: null, // ΝΕΟ: Αποθήκευση του χρονομέτρου κλεισίματος
    lastFocus: null,
    
   init: () => {
      const LM = LightboxManager;
      if (!LM.el) return;
      
      Utils.handleImageFallback(LM.img); // ΝΕΟ: Εφαρμογή της ομαλής υποβάθμισης και στη μεγάλη εικόνα του Lightbox
      LM.el.setAttribute("role", "dialog");
      LM.el.setAttribute("aria-label", "Προβολή Εικόνων");
      document.querySelector('.lightbox-close')?.setAttribute("aria-label", "Κλείσιμο");
      document.querySelector('.lightbox-prev')?.setAttribute("aria-label", "Προηγούμενη εικόνα");
      document.querySelector('.lightbox-next')?.setAttribute("aria-label", "Επόμενη εικόνα");

      document.querySelector('.lightbox-close')?.addEventListener('click', LM.close);
      document.querySelector('.lightbox-next')?.addEventListener('click', (e) => { e.stopPropagation(); LM.next(); });
      document.querySelector('.lightbox-prev')?.addEventListener('click', (e) => { e.stopPropagation(); LM.prev(); });
      LM.el.addEventListener('click', (e) => { if (e.target === LM.el) LM.close(); });
      
      LM.thumbnailsCont?.addEventListener('click', (e) => {
        const thumbBtn = e.target.closest('.thumb-img');
        if (thumbBtn) {
          e.stopPropagation();
          LM.index = parseInt(thumbBtn.dataset.index, 10);
          LM.update();
        }
      });

    // --- Ενοποιημένο Swipe (Αριστερά/Δεξιά & Κάτω με rAF + GPU translate3d) ---
   // --- Ενοποιημένο Swipe (Αριστερά/Δεξιά & Κάτω με rAF + GPU translate3d & 100% ελεύθερο Pinch-Zoom) ---
      let startX = 0, startY = 0, currentX = 0, currentY = 0, isSwipingDown = false, multiTouch = false, dragRaf = null;
      const resetDragStyles = () => {
        cancelAnimationFrame(dragRaf);
        dragRaf = null;
        const activeMedia = LM.video && LM.video.style.display !== 'none' ? LM.video : LM.img;
        if (activeMedia) { activeMedia.style.transition = ''; activeMedia.style.transform = ''; }
        LM.el.style.transition = '';
        LM.el.style.backgroundColor = '';
      };

      LM.el.addEventListener('touchstart', e => {
        if (e.touches.length > 1 || (window.visualViewport && window.visualViewport.scale > 1.01)) {
          multiTouch = true;
          isSwipingDown = false;
          resetDragStyles();
          return;
        }
        const tx = e.touches[0].clientX;
        if (e.target.closest('.lightbox-thumbnails') || tx < 28 || tx > window.innerWidth - 28) {
          multiTouch = true;
          isSwipingDown = false;
          return;
        }
        multiTouch = false;
        clearTimeout(LM.swipeTimeout);
        cancelAnimationFrame(dragRaf);
        dragRaf = null;
        startX = tx;
        startY = e.touches[0].clientY;
        currentX = startX; currentY = startY;
        isSwipingDown = false;

        LM.img.style.transition = 'none';
        if (LM.video) LM.video.style.transition = 'none';
        LM.el.style.transition = 'background-color 0s';
      }, PASSIVE);

      LM.el.addEventListener('touchmove', e => {
        if (e.touches.length > 1 || (window.visualViewport && window.visualViewport.scale > 1.01)) {
          if (!multiTouch) {
            multiTouch = true;
            isSwipingDown = false;
            resetDragStyles();
          }
          return;
        }
        if (multiTouch) return;
        currentX = e.touches[0].clientX;
        currentY = e.touches[0].clientY;

        const diffX = Math.abs(currentX - startX);
        const diffY = currentY - startY;

        if (diffY > 18 && diffY > diffX * 1.25) isSwipingDown = true;

        if (isSwipingDown && !dragRaf) {
          dragRaf = window.requestAnimationFrame(() => {
            dragRaf = null;
            if (multiTouch || !isSwipingDown) return;
            const safeDiffY = Math.max(0, currentY - startY);
            const opacity = Math.max(0.2, 0.92 - (safeDiffY / window.innerHeight) * 1.5);
            LM.el.style.backgroundColor = `rgba(0, 0, 0, ${opacity})`;

            const activeMedia = LM.video.style.display !== 'none' ? LM.video : LM.img;
            if (activeMedia) activeMedia.style.transform = `translate3d(0, ${safeDiffY}px, 0) scale(${1 - (safeDiffY / 2500)})`;
          });
        }
      }, PASSIVE);

      LM.el.addEventListener('touchend', (e) => {
        if (e.touches.length > 0) return;
        if (multiTouch || (e.changedTouches && e.changedTouches.length > 1) || (window.visualViewport && window.visualViewport.scale > 1.01)) {
          multiTouch = false;
          isSwipingDown = false;
          resetDragStyles();
          return;
        }

        cancelAnimationFrame(dragRaf);
        dragRaf = null;
        const activeMedia = LM.video.style.display !== 'none' ? LM.video : LM.img;

        if (startX === currentX && startY === currentY) {
          if (activeMedia) activeMedia.style.transition = '';
          LM.el.style.transition = '';
          return;
        }

        const diffX = startX - currentX;
        const diffY = currentY - startY;

        if (activeMedia) activeMedia.style.transition = 'transform 0.3s cubic-bezier(0.25, 1, 0.5, 1)';
        LM.el.style.transition = 'background-color 0.3s ease';

        if (isSwipingDown && diffY > 120 && diffY > Math.abs(diffX)) {
          LM.close();
        } else {
          if (Math.abs(diffX) > 50 && Math.abs(diffX) > Math.abs(diffY)) {
            diffX > 0 ? LM.next() : LM.prev();
          }
          LM.el.style.backgroundColor = '';
          if (activeMedia) activeMedia.style.transform = '';
        }

        LM.swipeTimeout = setTimeout(() => {
          if (activeMedia) activeMedia.style.transition = '';
          LM.el.style.transition = '';
        }, 300);
      });

      LM.el.addEventListener('touchcancel', () => {
        cancelAnimationFrame(dragRaf);
        dragRaf = null;
        clearTimeout(LM.swipeTimeout);
        const activeMedia = LM.video.style.display !== 'none' ? LM.video : LM.img;
        if (activeMedia) {
          activeMedia.style.transition = 'transform 0.3s cubic-bezier(0.25, 1, 0.5, 1)';
          activeMedia.style.transform = '';
        }
        LM.el.style.transition = 'background-color 0.3s ease';
        LM.el.style.backgroundColor = '';

        LM.swipeTimeout = setTimeout(() => {
          if (activeMedia) activeMedia.style.transition = '';
          LM.el.style.transition = '';
        }, 300);
      }, PASSIVE);
      
    document.addEventListener('keydown', (e) => {
        if (!LM.el.classList.contains('active') || e.repeat) return;
        if (e.key === 'Escape') LM.close();
        else if (e.key === 'ArrowRight') LM.next();
        else if (e.key === 'ArrowLeft') LM.prev();
      });
    },
    
  open: (imgs, startIndex = 0) => { // Προσθήκη παραμέτρου startIndex
      const LM = LightboxManager;
      
      clearTimeout(LM.closeTimeout); // ΔΙΟΡΘΩΣΗ 1ου γύρου: Ακύρωση της προηγούμενης εκκαθάρισης αν ο χρήστης βιαστεί

      // ΝΕΟ (ΔΙΟΡΘΩΣΗ 2ου γύρου): Καθαρισμός των styles σε περίπτωση που άνοιξε νέα εικόνα αμέσως μετά από swipe down
      if (LM.img) LM.img.style.transform = '';
      if (LM.video) LM.video.style.transform = '';
      LM.el.style.backgroundColor = '';
      
      LM.lastFocus = document.activeElement; 
      document.body.classList.add('lb-active');
      document.body.style.overflow = 'hidden';
      
   if (window.SliderManager) {
        window.SliderManager.pause();
        window.SliderManager.setProgress?.(0);
      }
      const lbTargetSize = window.innerWidth <= 868 ? '/s1080-rw/' : '/s1600-rw/';
      LM.images = imgs.map(img => img.includes('facebook.com') ? img : Utils.upscaleImgUrl(img, lbTargetSize));
      LM.index = startIndex;
      LM.thumbnailsCont.innerHTML = '';
      
      const fragment = document.createDocumentFragment();
      LM.images.forEach((src, idx) => {
        const thumbBtn = Object.assign(document.createElement('button'), {
          className: 'thumb-img',
          'aria-label': `Προβολή εικόνας ${idx + 1}`
        });
        thumbBtn.dataset.index = idx;
        thumbBtn.style.cssText = 'padding:0; border:none; background-color:transparent; overflow:hidden;';
        
        const match = src.match(REGEX.YT);
        const isFb = REGEX.FB.test(src);
        const videoId = (match?.[1] && !isFb) ? match[1] : null;
        
        const thumbUrl = videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` 
                       : isFb ? Utils.getRandomImg() 
                       : Utils.getThumbnailUrl(src); 
        
        const imgInner = Object.assign(document.createElement('img'), {
          src: thumbUrl,
          alt: `Thumbnail ${idx + 1}`,
          loading: "lazy" // Native browser performance
        });
        imgInner.style.cssText = 'width:100%; height:100%; object-fit:cover; pointer-events:none;';
        
        thumbBtn.appendChild(imgInner);
        fragment.appendChild(thumbBtn);

        if (!videoId && !isFb && idx < 3) {
            const preImg = new Image();
            preImg.src = src;
        }
      });
    const isMulti = LM.images.length > 1;
      if (isMulti && LM.thumbnailsCont) LM.thumbnailsCont.appendChild(fragment);
      LM.el.querySelectorAll('.lightbox-prev, .lightbox-next').forEach(b => { b.style.display = isMulti ? '' : 'none'; });
      if (LM.counter) LM.counter.style.display = isMulti ? '' : 'none';
   if (LM.thumbnailsCont) {
        if (isMulti) LM.thumbnailsCont.style.removeProperty('display');
        else LM.thumbnailsCont.style.setProperty('display', 'none', 'important');
      }

      LM.update();
      LM.el.classList.add('active');
      window._modalBackGuard?.open('slider-lb', () => LM.close(true), LM.el);
    },
    
   close: (fromPop) => {
      const LM = LightboxManager;
      if (fromPop !== true) window._modalBackGuard?.close('slider-lb');
      LM.el.classList.remove('active');
      document.body.classList.remove('lb-active');
      document.body.style.overflow = '';
      
      LM.closeTimeout = setTimeout(() => {
        if (LM.el.classList.contains('active')) return;
        LM.images = [];
        LM.el.style.backgroundColor = '';
        LM.img.style.transform = '';
        LM.img.removeAttribute('src');
        if (LM.thumbnailsCont) LM.thumbnailsCont.innerHTML = '';
        if (LM.video) {
          LM.video.style.transform = '';
          LM.video.removeAttribute('src');
        }
      }, 300);

      clearInterval(LM.videoInterval);
      LM.lastFocus?.focus({ preventScroll: true });
      window.SliderManager?.resume();
    },
    
    next: () => { 
      if (navigator.vibrate) navigator.vibrate(10); 
      LightboxManager.index = (LightboxManager.index + 1) % LightboxManager.images.length; 
      LightboxManager.update(); 
    },
    
    prev: () => { 
      if (navigator.vibrate) navigator.vibrate(10); 
      LightboxManager.index = (LightboxManager.index - 1 + LightboxManager.images.length) % LightboxManager.images.length; 
      LightboxManager.update(); 
    },
    
    update: () => {
      const LM = LightboxManager;
      if (!LM.images.length) return;
      
      const currentSrc = LM.images[LM.index];
      const ytMatch = currentSrc.match(REGEX.YT_IMG);
      const isFb = REGEX.FB.test(currentSrc);
      
   if (ytMatch?.[1]) {
        LM.img.style.display = 'none'; 
        LM.video.style.display = 'block';
        // Προσθήκη &rel=0 ώστε να προτείνονται βίντεο ΑΥΣΤΗΡΑ από το κανάλι του σχολείου
        LM.video.src = `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`;
        LM.download.style.display = 'none';
      } else if (isFb) {
        LM.img.style.display = 'none'; 
        LM.video.style.display = 'block';
        LM.video.src = currentSrc;
        LM.download.style.display = 'none';
   } else {
        LM.video.style.display = 'none';
        LM.video.removeAttribute('src');
        LM.img.style.display = 'block';
        LM.img.src = currentSrc;
        LM.download.style.display = 'block';
        LM.download.textContent = '📥';

        let cleanUrl = currentSrc;
        let serverDlUrl = currentSrc;
        if (currentSrc.includes('res.cloudinary.com') && currentSrc.includes('/upload/')) {
          cleanUrl = currentSrc.replace(/\/f_auto\b/g, '/f_jpg').replace(/\bf_auto,/g, 'f_jpg,');
          serverDlUrl = cleanUrl.replace('/upload/', '/upload/fl_attachment/');
        } else if (/(?:blogger\.googleusercontent\.com|bp\.blogspot\.com)/i.test(currentSrc)) {
          cleanUrl = currentSrc
            .replace(/\/([swh]\d+(?:-[hcp]\d+)*)-rw\//i, '/$1/')
            .replace(/=([swh]\d+[^/?#]*?)-rw(?=$|[?#])/i, '=$1');
          serverDlUrl = cleanUrl
            .replace(/\/([swh]\d+(?:-[hcp]\d+)*)\//i, '/$1-d/')
            .replace(/=([swh]\d+[^/?#]*?)(?=$|[?#])/i, '=$1-d');
        }

        const dlIdx = LM.index + 1;
        LM.download.href = serverDlUrl;

        LM.download.onclick = async (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (LM.isDownloading) return;
          if (navigator.vibrate) navigator.vibrate(12);

          const triggerFallback = () => {
            const a = document.createElement('a');
            a.href = serverDlUrl;
            a.download = `dim-peristasis-${dlIdx}.jpg`;
            a.rel = 'noopener';
            if (serverDlUrl === cleanUrl) a.target = '_blank';
            document.body.appendChild(a);
            a.click();
            a.remove();
          };

          if (/FBAN|FBAV|Instagram|Viber/i.test(navigator.userAgent)) {
            triggerFallback();
            return;
          }

          LM.isDownloading = true;
          LM.download.textContent = '⏳';
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 8000);

          try {
            const res = await fetch(cleanUrl, { mode: 'cors', credentials: 'omit', signal: ctrl.signal });
            clearTimeout(timer);
            if (!res.ok) throw new Error('HTTP');
            const blob = await res.blob();
            const mime = (blob.type || '').toLowerCase();
            const ext = mime.includes('png') ? 'png' : (mime.includes('gif') ? 'gif' : (mime.includes('webp') ? 'webp' : 'jpg'));
            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = `dim-peristasis-${dlIdx}.${ext}`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(blobUrl), 12000);
            LM.download.textContent = '✅';
          } catch (err) {
            clearTimeout(timer);
            triggerFallback();
            LM.download.textContent = '📥';
          } finally {
            LM.isDownloading = false;
            setTimeout(() => {
              if (!LM.isDownloading && LM.download) LM.download.textContent = '📥';
            }, 1300);
          }
        };
      }
      
      if (LM.counter) LM.counter.textContent = `${LM.index + 1} από ${LM.images.length}`;
      
      LM.thumbnailsCont?.querySelectorAll('.thumb-img').forEach((thumb, idx) => {
        const isActive = idx === LM.index;
        thumb.classList.toggle('active', isActive);
        if (isActive) thumb.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      });
    }
  };
  window.LightboxManager = LightboxManager;

  // ==========================================
window.SliderManager = {
    container: document.getElementById('recent-slider'),
    progressBar: null,
    progressAnim: null,
    progressRaf: null,
    slides: [],
    index: 0,
    interval: null,
    touch: { startX: 0, startY: 0, endX: 0, endY: 0 },
    arrowTimeout: null,
    dragFlagTimer: null,
    firstArrow: null,
   isInViewport: true,
    isIntroBlocking: false,
    isScrollingPaused: false,
    scrollIdleTimer: null,
    reactionsHidden: false,
    cleanupTimeout: null,

    canAutoPlay: (ignoreHover = false) => {
      const SM = window.SliderManager;
      if (!SM.slides || SM.slides.length <= 1) return false;
      if (!SM.isInViewport || document.hidden || SM.isIntroBlocking) return false;
      if (STATE.isPausedByTitle) return false;
      if (document.body.classList.contains('lb-active')) return false;
      if (document.documentElement.classList.contains('a11y-no-animations')) return false;
      if (!ignoreHover && !STATE.isTouchDevice && SM.container?.matches(':hover')) return false;
      return true;
    },

    getSlideDuration: () => {
      const SM = window.SliderManager;
      const isPinned = SM.slides[SM.index]?.el?.classList.contains('pinned-contain');
      return isPinned ? CONFIG.sliderPinnedDuration : CONFIG.sliderNormalDuration;
    },

    setProgress: (scale) => {
      const SM = window.SliderManager;
      if (!SM.progressBar) return;
      if (SM.progressAnim) {
        SM.progressAnim.cancel();
        SM.progressAnim = null;
      }
      cancelAnimationFrame(SM.progressRaf);
      SM.progressRaf = null;
      SM.progressBar.style.transition = 'none';
      SM.progressBar.style.transform = `scaleX(${scale})`;
    },

    watchIntro: () => {
      const SM = window.SliderManager;
      const ov = document.getElementById('epic-intro-overlay');
      if (!ov) {
        SM.isIntroBlocking = false;
        return;
      }
      SM.isIntroBlocking = true;
      let introWasShown = document.body.classList.contains('is-in-intro') || ov.style.display !== 'none';
    const unblock = () => {
        if (!SM.isIntroBlocking) return;
        SM.isIntroBlocking = false;
        mo.disconnect();
        clearTimeout(failSafeTimer);
        SM.setAnimationsPaused(SM.slides[SM.index]?.el, !SM.isInViewport || SM.isScrollingPaused);
        SM.resume();
      };
      const checkState = () => {
        const curOv = document.getElementById('epic-intro-overlay');
        if (!curOv) { unblock(); return; }
        const shownNow = document.body.classList.contains('is-in-intro') || curOv.style.display !== 'none';
        if (shownNow) introWasShown = true;
        else if (introWasShown) unblock();
      };
      const mo = new MutationObserver(checkState);
      mo.observe(document.body, { childList: true, attributes: true, attributeFilter: ['class'] });
      mo.observe(ov, { attributes: true, attributeFilter: ['style', 'class', 'aria-hidden'] });
      const failSafeTimer = setTimeout(() => {
        if (!introWasShown) unblock();
      }, 3500);
    },

  setAnimationsPaused: (slideEl, paused) => {
      if (!slideEl) return;
      const img = slideEl.querySelector('img');
      if (img) img.style.animationPlayState = paused ? 'paused' : '';
    },
    applyReactionsVisibility: (slideEl) => {
      const r = slideEl?.querySelector('.floating-reactions');
      if (r) r.classList.toggle('hidden-reactions', window.SliderManager.reactionsHidden);
    },

init: async () => {
      const SM = window.SliderManager;
      if (!SM.container) return;

      // Στη σελίδα «Τόπος & Ιστορία» αφήνουμε 100% τη RAM/CPU στους δύο διαδραστικούς χάρτες
      if (document.getElementById('rima-container') || window.location.pathname.includes('/p/blog-page_93.html')) {
        SM.container.style.display = 'none';
        return;
      }

      // Στη σελίδα της Ψηφιακής Βιβλιοθήκης περιμένει ήσυχα μέχρι (και αν) πατηθεί «Κλασική Προβολή»
      if (document.getElementById('premium-lib-container') && SM.container.offsetParent === null) {
        if ('ResizeObserver' in window) {
          const ro = new ResizeObserver(() => {
            if (SM.container.offsetParent !== null) {
              ro.disconnect();
              SM.init();
            }
          });
          ro.observe(SM.container);
        }
        return;
      }

    try {
        const SLIDER_CACHE_KEY = 'dimper_slider_v4';
        const SLIDER_REST_KEY = 'dimper_slider_rest_v4';
        try {
          sessionStorage.removeItem('dimper_slider_v1');
          sessionStorage.removeItem('dimper_slider_v2');
          sessionStorage.removeItem('dimper_slider_v3');
        } catch (e) {}
       const ensureParsed = (ent) => {
          if (!ent._parsed) {
            ent._parsed = Utils.extractData(ent._rawHtml || ent.content?.$t || ent.summary?.$t || "");
          }
          delete ent._rawHtml;
          delete ent.content;
          delete ent.summary;
          return ent;
        };

        const toCompact = (ent, lazy = false) => {
          const raw = ent._rawHtml || ent.content?.$t || ent.summary?.$t || "";
          return {
            isParentPost: ent.isParentPost || false,
            firebaseId: ent.firebaseId || "",
            title: { $t: ent.title?.$t || "" },
            published: { $t: ent.published?.$t || "" },
            link: ent.link?.filter(l => l.rel === "alternate") || [],
            _parsed: ent._parsed || (lazy ? null : Utils.extractData(raw)),
            ...(lazy && !ent._parsed ? { _rawHtml: raw } : {})
          };
        };

        const persistSliderCache = (partialFlag, list) => {
          if (!list.length) return;
          const runSave = () => {
            try {
              list.forEach(ensureParsed);
              sessionStorage.setItem(SLIDER_CACHE_KEY, JSON.stringify({ ts: Date.now(), partial: partialFlag, entries: list }));
            } catch (e) {}
          };
          const sched = window.requestIdleCallback || ((cb) => setTimeout(cb, 120));
          sched(runSave, { timeout: 1500 });
        };

      const mapParentPosts = (fbData) => {
          if (!fbData || typeof fbData !== 'object' || fbData.error) return [];
          return Object.keys(fbData).map(key => {
            const post = fbData[key];
            if (!post || typeof post !== 'object') return null;
            let safeContent = post.content ? String(post.content).replace(/<o:p>.*?<\/o:p>/g, '') : "";
            if (!/<[a-z][\s\S]*>/i.test(safeContent)) safeContent = safeContent.replace(/\n/g, '<br>');
            safeContent = safeContent.replace(/\[READ_MORE\]/g, ' ').replace(/<li>/gi, ' • ');

            let mediaHtml = "";
            if (post.imageUrl) {
              mediaHtml = `<img src="${post.imageUrl}" /> <br> `;
            } else if (post.youtubeUrl) {
              const ym = String(post.youtubeUrl).match(REGEX.YT);
              if (ym?.[1]) mediaHtml = `<iframe src="https://www.youtube.com/embed/${ym[1]}"></iframe> <br> `;
            }

          const hasM1 = /(?:^|[?&])m=1(?:&|$)/.test(window.location.search);
            const cleanTitle = Utils._decodeEnt(post.title || '').trim() || 'Άρθρο Γονέα';
            return toCompact({
              isParentPost: true,
              firebaseId: key,
              title: { $t: `👨‍👩‍👧‍👦 ${cleanTitle}` },
              content: { $t: mediaHtml + safeContent },
              published: { $t: new Date(post.timestamp || 0).toISOString() },
              link: [{ rel: "alternate", href: `${hasM1 ? "/?m=1" : "/"}#fb-post-${key}` }]
            });
          }).filter(Boolean);
        };

        const now = Date.now();
        let lastSeen = null;
        try { lastSeen = localStorage.getItem('welcome_post_last_seen'); } catch (e) {}
        const daysInMs = CONFIG.welcomeIntervalDays * 24 * 60 * 60 * 1000;
        const shouldShowWelcome = !lastSeen || (now - parseInt(lastSeen, 10) > daysInMs);
        if (shouldShowWelcome) {
          try { localStorage.setItem('welcome_post_last_seen', now.toString()); } catch (e) {}
        }

     const fetchPinnedEntry = async () => {
          try {
            const sData = window._dimperPinnedPromise
              ? await window._dimperPinnedPromise
              : await fetch(`${FEED_BASE}/feeds/posts/default?alt=json&path=${CONFIG.pinnedPostPath}`).then(r => (r.ok ? r.json() : null));
            window._dimperPinnedPromise = null;
            const fetchedEntry = sData?.feed?.entry?.[0];
            const href = fetchedEntry?.link?.find(l => l.rel === "alternate")?.href || "";
            return (fetchedEntry && href.includes(CONFIG.pinnedPostPath)) ? toCompact(fetchedEntry) : null;
          } catch (e) {
            window._dimperPinnedPromise = null;
            return null;
          }
        };

        const applyWelcomeRule = async (list, preFetchedPinned) => {
          const pinnedIndex = list.findIndex(entry =>
            entry.link?.some(l => l.rel === "alternate" && l.href.includes(CONFIG.pinnedPostPath))
          );
          if (shouldShowWelcome) {
            if (pinnedIndex > 0) {
              list.unshift(list.splice(pinnedIndex, 1)[0]);
            } else if (pinnedIndex === -1) {
              const pinEnt = preFetchedPinned !== undefined ? preFetchedPinned : await fetchPinnedEntry();
              if (pinEnt) list.unshift(pinEnt);
            }
          } else if (pinnedIndex !== -1) {
            list.splice(pinnedIndex, 1);
          }
          return list;
        };

    const appendTailEntries = (pool) => {
          const existingHrefs = new Set();
          SM.slides.forEach(s => { if (s.href) existingHrefs.add(s.href); });
          pool.forEach(ent => {
            const h = ent.link?.[0]?.href || "";
            if (h.includes(CONFIG.pinnedPostPath) || (h && existingHrefs.has(h))) return;
            if (h) existingHrefs.add(h);
            SM.slides.push({
              entry: ent,
              href: h,
              pubMs: new Date(ent.published?.$t || 0).getTime(),
              idx: SM.slides.length,
              el: null,
              imgs: null,
              chunks: null
            });
          });
        };

        const wireRestLoader = () => {
          let restLoaded = false;
          let idleHydrateId = null;

          const tryHydrateCachedRest = () => {
            try {
              const rawRestCache = sessionStorage.getItem(SLIDER_REST_KEY);
              if (!rawRestCache) return false;
              const parsedRest = JSON.parse(rawRestCache);
              if (parsedRest && (Date.now() - parsedRest.ts < 300000) && Array.isArray(parsedRest.entries) && parsedRest.entries.length) {
                restLoaded = true;
                SM.loadRest = null;
                appendTailEntries(parsedRest.entries);
                return true;
              }
            } catch (e) {}
            return false;
          };

          try {
            if (sessionStorage.getItem(SLIDER_REST_KEY)) {
              const sched = window.requestIdleCallback || ((cb) => setTimeout(cb, 700));
              idleHydrateId = sched(() => { if (!restLoaded) tryHydrateCachedRest(); }, { timeout: 2000 });
            }
          } catch (e) {}

          SM.loadRest = async () => {
            if (restLoaded) return;
            if (idleHydrateId && window.cancelIdleCallback) cancelIdleCallback(idleHydrateId);
            if (tryHydrateCachedRest()) return;
            restLoaded = true;
            SM.loadRest = null;
            try {
              const [restRes, fbRaw] = await Promise.all([
                fetch(CONFIG.feedUrlRest),
                SharedBlogData.getApprovedParentPosts()
              ]);
              if (!restRes.ok) return;
              const restData = await restRes.json();
              const rawRest = restData.feed?.entry || [];
              const allFbRest = mapParentPosts(fbRaw);
              const bloggerRest = [];
              const schedIdle = window.requestIdleCallback || ((cb) => setTimeout(cb, 50));

              let cursor = 0;
              const parseChunk = () => {
                const end = Math.min(cursor + 15, rawRest.length);
                for (; cursor < end; cursor++) {
                  bloggerRest.push(toCompact(rawRest[cursor]));
                }
                if (cursor < rawRest.length) {
                  schedIdle(parseChunk);
                  return;
                }

                const seenRest = new Set();
                const restSorted = [...bloggerRest, ...allFbRest]
                  .sort((a, b) => new Date(b.published?.$t || 0) - new Date(a.published?.$t || 0))
                  .filter(ent => {
                    const h = ent.link?.[0]?.href || "";
                    if (h.includes(CONFIG.pinnedPostPath) || (h && seenRest.has(h))) return false;
                    if (h) seenRest.add(h);
                    return true;
                  });

                try {
                  sessionStorage.setItem(SLIDER_REST_KEY, JSON.stringify({ ts: Date.now(), entries: restSorted }));
                } catch (e) {}

                appendTailEntries(restSorted);
              };
              schedIdle(parseChunk);
            } catch (e) {}
          };
        };

        let cachedEntries = null;
        let cachedPartial = false;
        try {
          const cachedRaw = sessionStorage.getItem(SLIDER_CACHE_KEY);
          if (cachedRaw) {
            const parsed = JSON.parse(cachedRaw);
            if (parsed && (Date.now() - parsed.ts < 300000) && Array.isArray(parsed.entries) && parsed.entries.length) {
              cachedEntries = parsed.entries;
              cachedPartial = Boolean(parsed.partial);
            }
          }
        } catch (e) {}

        if (cachedEntries) {
          const initialCached = await applyWelcomeRule([...cachedEntries]);
          SM.buildDOM(initialCached);
          if (cachedPartial) wireRestLoader();
          return;
        }

       // ΦΑΣΗ 1: Αστραπιαία εμφάνιση Blogger διαφανειών χωρίς να μπλοκάρεται από τη Firebase
        const fastFeedReq = (window._dimperFastFeedPromise || (window._dimperFastFeedPromise = fetch(CONFIG.feedUrlFast).then(r => {
          if (!r.ok) throw new Error("HTTP");
          return r.json();
        }).catch(err => {
          window._dimperFastFeedPromise = null;
          throw err;
        }))).then(json => {
          setTimeout(() => { window._dimperFastFeedPromise = null; window._dimperPinnedPromise = null; }, 5000);
          return json;
        });

        const fbReq = SharedBlogData.getApprovedParentPosts();
        let fbImmediate = undefined;
        fbReq.then(d => { fbImmediate = d; });

        const [fastData, pinnedEntry] = await Promise.all([
          fastFeedReq,
          shouldShowWelcome ? fetchPinnedEntry() : Promise.resolve(null)
        ]);

    const bloggerFast = (fastData.feed?.entry || []).map(ent => toCompact(ent, true));
        if (bloggerFast[0]?.link?.[0]?.href) SharedBlogData.notifyLatestPostUrl?.(bloggerFast[0].link[0].href);
        if (!bloggerFast.length && fbImmediate === undefined) {
          fbImmediate = await fbReq;
        }

        const oldestFastMs = bloggerFast.length >= 12
          ? new Date(bloggerFast[bloggerFast.length - 1].published?.$t || 0).getTime()
          : 0;

        const stage1List = [...bloggerFast];
        if (fbImmediate !== undefined) {
          const recentFbNow = mapParentPosts(fbImmediate).filter(e => new Date(e.published?.$t || 0).getTime() >= oldestFastMs);
          stage1List.push(...recentFbNow);
          stage1List.sort((a, b) => new Date(b.published?.$t || 0) - new Date(a.published?.$t || 0));
          persistSliderCache(bloggerFast.length >= 12, stage1List);
        }

        const initialSlides = await applyWelcomeRule([...stage1List], pinnedEntry);
        SM.buildDOM(initialSlides);

        if (fbImmediate === undefined) {
          fbReq.then(fbData => {
            const recentFb = mapParentPosts(fbData).filter(e => new Date(e.published?.$t || 0).getTime() >= oldestFastMs);
            if (recentFb.length) {
              stage1List.push(...recentFb);
              stage1List.sort((a, b) => new Date(b.published?.$t || 0) - new Date(a.published?.$t || 0));
              const existingHrefs = new Set(initialSlides.map(e => e.link?.[0]?.href).filter(Boolean));
              const wasSingle = SM.slides.length <= 1;
              recentFb.forEach(fbEnt => {
                const h = fbEnt.link?.[0]?.href || "";
                if (h && existingHrefs.has(h)) return;
                if (h) existingHrefs.add(h);
                initialSlides.push(fbEnt);
                const fbMs = new Date(fbEnt.published?.$t || 0).getTime();
                let insIdx = Math.min(SM.index + 1, SM.slides.length);
                while (insIdx < SM.slides.length && (SM.slides[insIdx].pubMs || 0) > fbMs) {
                  insIdx++;
                }
              SM.slides.splice(insIdx, 0, {
                  entry: fbEnt,
                  href: h,
                  pubMs: fbMs,
                  idx: insIdx,
                  el: null,
                  imgs: null,
                  chunks: null
                });
              });
              if (wasSingle && SM.slides.length > 1 && SM.isInViewport && !STATE.isPausedByTitle) {
                SM.resume();
              }
            }
            persistSliderCache(bloggerFast.length >= 12, stage1List);
          });
        }

        if (bloggerFast.length >= 12) {
          wireRestLoader();
        }
      } catch (e) {
        SM.container.innerHTML = '<div class="no-images">Σφάλμα φόρτωσης αναρτήσεων.</div>';
      }
    },

    buildDOM: (entries) => {
      const SM = window.SliderManager;
      if (!entries.length) {
        SM.container.innerHTML = '<div class="no-images">Δεν βρέθηκαν αναρτήσεις.</div>';
        return;
      }

      SM.container.innerHTML = '';
      SM.slides = entries.map((entry, idx) => ({
        entry,
        href: entry.link?.find(l => l.rel === "alternate")?.href || "",
        pubMs: new Date(entry.published?.$t || 0).getTime(),
        idx,
        el: null,
        imgs: null,
        chunks: null
      }));

      const fragment = document.createDocumentFragment();
      SM.progressBar = Object.assign(document.createElement('div'), { id: 'progress-bar' });
      SM.progressBar.style.cssText = 'width:100%; transform-origin:left center; transform:scaleX(0); will-change:transform;';
      fragment.appendChild(SM.progressBar);

      const navArrows = document.createElement('div');
      navArrows.innerHTML = `
        <button class="slider-arrow left" aria-label="Προηγούμενη ανακοίνωση" data-action="prev-slide">&#10094;</button>
        <button class="slider-arrow right" aria-label="Επόμενη ανακοίνωση" data-action="next-slide">&#10095;</button>
      `;
      SM.firstArrow = navArrows.firstElementChild;
      while (navArrows.firstChild) fragment.appendChild(navArrows.firstChild);

      SM.container.appendChild(fragment);

      // Χτίζουμε άμεσα ΜΟΝΟ την 1η διαφάνεια για 100% προτεραιότητα στην αρχική εικόνα
      SM.index = 0;
      const firstSlide = SM.ensureSlide(0).el;
      firstSlide.classList.add("active");
      firstSlide.setAttribute("aria-hidden", "false");
      firstSlide.removeAttribute("inert");

    // Μόλις φορτώσει η 1η εικόνα (και αφού κλείσει τυχόν Intro), προετοιμάζουμε τις γειτονικές σε idle χρόνο
      let neighborsPreloaded = false;
      const preloadInitialNeighbors = () => {
        if (neighborsPreloaded || SM.slides.length <= 1) return;
        neighborsPreloaded = true;
        runAfterIntro(() => {
          const scheduleIdle = window.requestIdleCallback || ((cb) => setTimeout(cb, 60));
          scheduleIdle(() => {
            SM.ensureSlide(1 % SM.slides.length);
            if (SM.slides.length > 2) SM.ensureSlide(SM.slides.length - 1);
          });
        });
      };
     const firstImg = firstSlide.querySelector('img');
      if (!firstImg || firstImg.complete) {
        preloadInitialNeighbors();
      } else {
        firstImg.addEventListener('load', preloadInitialNeighbors, { once: true });
        firstImg.addEventListener('error', preloadInitialNeighbors, { once: true });
        setTimeout(preloadInitialNeighbors, 4500);
      }

   SM.watchIntro();
      SM.setupEvents();
      SM.setAnimationsPaused(firstSlide, !SM.isInViewport || SM.isIntroBlocking);
      if (STATE.isTouchDevice || window.innerWidth <= 768 || window.matchMedia?.('(pointer: coarse)').matches) SM.showArrows();
      SM.resume();
    },

    ensureSlide: (idx) => {
      const SM = window.SliderManager;
      const item = SM.slides[idx];
      if (!item || item.el) return item;

      const { entry } = item;
      const chunkSize = (window.innerWidth > 900) ? 330 : 68;
    const href = entry.link?.find(l => l.rel === "alternate")?.href || "#";
      const title = Utils._decodeEnt(entry.title?.$t || "Άρθρο");
      const isPinned = href.includes(CONFIG.pinnedPostPath);

  const postContent = entry._rawHtml || entry.content?.$t || entry.summary?.$t || "";
      const { imgs, text: fullText, widgetHtml } = entry._parsed || (entry._parsed = Utils.extractData(postContent));
      delete entry._rawHtml;

      const textChunks = [];
      if (!fullText) {
        textChunks.push("Δεν υπάρχει κείμενο σε αυτή την ανακοίνωση.");
      } else if (fullText.length <= chunkSize) {
        textChunks.push(fullText);
      } else {
        let i = 0;
        while (i < fullText.length) {
          if (i + chunkSize >= fullText.length) {
            textChunks.push(fullText.substring(i).trim()); break;
          }
          const sliceEnd = i + chunkSize;
          const lastSpace = fullText.lastIndexOf(' ', sliceEnd);

          if (lastSpace > i) {
            textChunks.push(fullText.substring(i, lastSpace).trim() + "...");
            i = lastSpace + 1;
          } else {
            textChunks.push(fullText.substring(i, sliceEnd).trim() + "...");
            i = sliceEnd;
          }
        }
      }

      const slide = Object.assign(document.createElement(widgetHtml ? 'div' : 'a'), {
        draggable: false,
        className: `slide ${isPinned ? "pinned-contain" : ""}`
      });
      if (!widgetHtml) {
        slide.href = href;
        slide.rel = "noopener";
      }
      slide.setAttribute("aria-hidden", "true");
      slide.setAttribute("inert", "");
      slide.ondragstart = (e) => e.preventDefault();

      const imgEl = Object.assign(document.createElement("img"), {
        alt: title,
        draggable: false,
        src: Utils.upscaleImgUrl(imgs[0])
      });
      Utils.handleImageFallback(imgEl);
      imgEl.ondragstart = (e) => e.preventDefault();

      if (idx === 0) {
        imgEl.setAttribute("fetchpriority", "high");
      } else {
        imgEl.decoding = "async";
      }
      slide.appendChild(imgEl);

      if (widgetHtml) {
        let safeHtml = widgetHtml;
        const uid = 'w_' + Math.floor(Math.random() * 10000) + '_';

        const idMatches = safeHtml.match(/id="([^"]+)"/g);
        if (idMatches) {
          const uniqueIds = [...new Set(idMatches.map(m => m.split('"')[1]))];
          uniqueIds.forEach(oldId => {
            const regexId = new RegExp(`id="${oldId}"`, 'g');
            const regexFor = new RegExp(`for="${oldId}"`, 'g');
            const regexHref = new RegExp(`href="#${oldId}"`, 'g');
            const regexCss = new RegExp(`#${oldId}(?=[\\s\\:\\,\\[\\{>~\\.\\+\\)]|$)`, 'g');

            safeHtml = safeHtml.replace(regexId, `id="${uid}${oldId}"`)
                               .replace(regexFor, `for="${uid}${oldId}"`)
                               .replace(regexHref, `href="#${uid}${oldId}"`)
                               .replace(regexCss, `#${uid}${oldId}`);
          });
        }

        const nameMatches = safeHtml.match(/name="([^"]+)"/g);
        if (nameMatches) {
          const uniqueNames = [...new Set(nameMatches.map(m => m.split('"')[1]))];
          uniqueNames.forEach(oldName => {
            safeHtml = safeHtml.replace(new RegExp(`name="${oldName}"`, 'g'), `name="${uid}${oldName}"`);
          });
        }

        const widgetOverlay = Object.assign(document.createElement("div"), { className: "widget-overlay" });
        widgetOverlay.innerHTML = safeHtml;
        widgetOverlay.style.cssText = "position: absolute; top: 0; left: 0; right: 0; bottom: 35px; background: rgba(255, 255, 255, 0.95); z-index: 10; overflow-y: auto; overflow-x: hidden; padding: 15px; pointer-events: auto; display: flex; flex-direction: column; border-radius: 10px 10px 0 0;";
        slide.appendChild(widgetOverlay);
      } else {
        if (!isPinned && idx < 6) {
          slide.appendChild(Object.assign(document.createElement("div"), {
            className: "new-badge", textContent: "Νέα"
          }));
        }
        const hasVideo = imgs.some(src => src.includes('img.youtube.com') || REGEX.FB.test(src));
        if (imgs.length >= 2 || hasVideo) {
          const zoomBtn = Object.assign(document.createElement("button"), {
            className: "zoom-icon",
            innerHTML: hasVideo ? "▶️" : "🔍"
          });
          zoomBtn.setAttribute("aria-label", hasVideo ? "Αναπαραγωγή βίντεο" : "Προβολή εικόνων");
          zoomBtn.dataset.action = "zoom";
          zoomBtn.style.cssText = 'border:none; outline:none;';
          slide.appendChild(zoomBtn);
        }
      }

   const caption = Object.assign(document.createElement("div"), { className: "slide-title" });
      if (widgetHtml) caption.style.zIndex = "20";
      caption.appendChild(Object.assign(document.createElement("strong"), { textContent: title }));

      if (!widgetHtml) {
        const descContainer = Object.assign(document.createElement("div"), { className: "slide-desc-container" });
        const descEl = Object.assign(document.createElement("div"), { className: "slide-desc" });
        Utils.buildSafeTextNodes(textChunks[0], descEl);
        descContainer.appendChild(descEl);

        if (textChunks.length > 1) {
          const paginationControls = Object.assign(document.createElement("div"), { className: "snippet-pagination" });
          paginationControls.dataset.current = "0";
          paginationControls.innerHTML = `
            <button class="snippet-btn disabled" aria-label="Προηγούμενο κείμενο" data-action="prev-snippet">&#10094;</button>
            <button class="snippet-btn" aria-label="Επόμενο κείμενο" data-action="next-snippet">&#10095;</button>
          `;
          descContainer.appendChild(paginationControls);

          let textStartX = 0, textStartY = 0;
          descContainer.addEventListener('touchstart', (e) => {
            textStartX = e.touches[0].clientX;
            textStartY = e.touches[0].clientY;
          }, PASSIVE);
       descContainer.addEventListener('touchend', (e) => {
            const diffX = textStartX - e.changedTouches[0].clientX;
            const diffY = textStartY - e.changedTouches[0].clientY;
            if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY)) {
              const action = diffX > 0 ? "next-snippet" : "prev-snippet";
              const btn = descContainer.querySelector(`[data-action="${action}"]`);
              if (btn && !btn.classList.contains('disabled')) {
                btn.click();
              }
              STATE.wasDragged = true;
              clearTimeout(SM.dragFlagTimer);
              SM.dragFlagTimer = setTimeout(() => { STATE.wasDragged = false; }, 400);
              e.stopPropagation();
            }
          }, PASSIVE);
        }
        caption.appendChild(descContainer);
      }

   let postId = "";
      if (entry.isParentPost) {
        postId = 'parent_post_' + entry.firebaseId;
      } else {
        postId = (href && href !== "#") ? new URL(href, window.location.origin).pathname : "";
        if (postId.includes('%')) {
          try { postId = decodeURIComponent(postId); } catch (e) {}
        }
      }

      if (postId?.length > 3) {
        const safePostId = postId.replace(/[\.\#\$\[\]\/]/g, '_');
        let isVoted = false;
        try { isVoted = localStorage.getItem(`feedback_${safePostId}`); } catch(e) {}
        const reactDiv = Object.assign(document.createElement("div"), { className: `floating-reactions ${isVoted ? 'voted' : ''}` });
        reactDiv.dataset.postid = postId;

        reactDiv.innerHTML = `
          <button class="floating-btn" data-type="love" aria-label="Αγαπώ"><span>❤️</span><span class="count-love">0</span></button>
          <button class="floating-btn" data-type="funny" aria-label="Αστείο"><span>😂</span><span class="count-funny">0</span></button>
          <button class="floating-btn" data-type="wow" aria-label="Ουάου"><span>😮</span><span class="count-wow">0</span></button>
        `;
        if (idx === 0) ReactionsManager.observer.observe(reactDiv);
        if (widgetHtml) reactDiv.style.zIndex = "20";
        slide.appendChild(reactDiv);
      }

      slide.appendChild(caption);
      SM.container.insertBefore(slide, SM.firstArrow);

      item.el = slide;
      item.imgs = imgs;
      item.chunks = textChunks;
      item.entry = null;
      return item;
    },

   resetProgress: (ignoreHover = false) => {
      const SM = window.SliderManager;
      if (!SM.progressBar) return;
      if (!SM.canAutoPlay(ignoreHover)) {
        SM.setProgress(STATE.isPausedByTitle ? 1 : 0);
        return;
      }

      const dur = SM.getSlideDuration();
      SM.setProgress(0);

      if (typeof SM.progressBar.animate === 'function') {
        SM.progressAnim = SM.progressBar.animate(
          [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
          { duration: dur, easing: 'linear', fill: 'forwards' }
        );
      } else {
        SM.progressRaf = window.requestAnimationFrame(() => {
          SM.progressRaf = window.requestAnimationFrame(() => {
            SM.progressRaf = null;
            if (!SM.canAutoPlay(ignoreHover)) return;
            SM.progressBar.style.transition = `transform ${dur / 1000}s linear`;
            SM.progressBar.style.transform = 'scaleX(1)';
          });
        });
      }
    },

    changeSlide: (newIndex, ignoreHover = false) => {
      const SM = window.SliderManager;
      if (STATE.isPausedByTitle) {
        SM.setProgress(1);
        return;
      }
      if (newIndex === SM.index) {
        SM.resume(ignoreHover);
        return;
      }

      clearTimeout(SM.cleanupTimeout);
      const oldSlide = SM.slides[SM.index];
      if (oldSlide?.el) {
        SM.setAnimationsPaused(oldSlide.el, false);
        oldSlide.el.querySelectorAll('video, audio').forEach(media => media.pause());
        oldSlide.el.querySelectorAll('iframe').forEach(ifr => {
          const currentSrc = ifr.src;
          if (/(youtube\.com|youtu\.be|vimeo\.com|facebook\.com)/.test(currentSrc)) {
            ifr.src = '';
            ifr.src = currentSrc;
          }
        });

        if (oldSlide.chunks && oldSlide.chunks.length > 1) {
          const controls = oldSlide.el.querySelector('.snippet-pagination');
          if (controls && controls.dataset.current !== "0") {
            controls.dataset.current = "0";
            Utils.buildSafeTextNodes(oldSlide.chunks[0], oldSlide.el.querySelector('.slide-desc'));
            controls.querySelector('[data-action="prev-snippet"]').classList.add('disabled');
            controls.querySelector('[data-action="next-snippet"]').classList.remove('disabled');
          }
        }

        oldSlide.el.classList.remove("active", "title-expanded");
        oldSlide.el.setAttribute("aria-hidden", "true");
        oldSlide.el.setAttribute("inert", "");
      }

      const restoreSlideImg = (slideEl) => {
        const im = slideEl?.querySelector('img');
        if (im?.dataset.parkedSrc) {
          im.src = im.dataset.parkedSrc;
          delete im.dataset.parkedSrc;
        }
      };

      SM.index = newIndex;
      const wasBuilt = Boolean(SM.slides[SM.index]?.el);
      const nextSlide = SM.ensureSlide(SM.index);
      restoreSlideImg(nextSlide.el);
      const wasHidden = nextSlide.el.style.contentVisibility === 'hidden';
      if (wasHidden) nextSlide.el.style.contentVisibility = '';
      if (!wasBuilt || wasHidden) Utils.forceReflow(nextSlide.el);

    SM.applyReactionsVisibility(nextSlide.el);
      SM.setAnimationsPaused(nextSlide.el, !SM.isInViewport || SM.isIntroBlocking || SM.isScrollingPaused);
      nextSlide.el.classList.add("active");
      nextSlide.el.setAttribute("aria-hidden", "false");
      nextSlide.el.removeAttribute("inert");

      const reactDiv = nextSlide.el.querySelector('.floating-reactions');
      if (reactDiv && !reactDiv.dataset.fetched) {
        ReactionsManager.observer.observe(reactDiv);
      }

      const len = SM.slides.length;
      const preloadNext = (newIndex + 1) % len;
      const preloadNext2 = (newIndex + 2) % len;
      const preloadPrev = (newIndex - 1 + len) % len;
      const scheduleIdle = window.requestIdleCallback || ((cb) => setTimeout(cb, 60));
      scheduleIdle(() => {
        [preloadNext, preloadPrev, preloadNext2].forEach(idx => {
          const s = SM.ensureSlide(idx);
          if (s?.el) {
            restoreSlideImg(s.el);
            if (idx === preloadNext || idx === preloadPrev) {
              s.el.style.contentVisibility = '';
            }
          }
        });
      });

    SM.cleanupTimeout = setTimeout(() => {
        const curLen = SM.slides.length;
        if (!curLen) return;
        const keepVis = new Set([SM.index, (SM.index + 1) % curLen, (SM.index - 1 + curLen) % curLen]);
        const keepImg = new Set([SM.index, (SM.index + 1) % curLen, (SM.index + 2) % curLen, (SM.index - 1 + curLen) % curLen]);
        const parkRam = curLen > 4;
        SM.slides.forEach((s, idx) => {
          if (!s.el) return;
          if (!keepVis.has(idx)) {
            s.el.style.contentVisibility = 'hidden';
          }
          if (parkRam && !keepImg.has(idx)) {
            const im = s.el.querySelector('img');
            const curSrc = im?.getAttribute('src');
            if (curSrc && !curSrc.startsWith('data:')) {
              im.removeAttribute('fetchpriority');
              im.dataset.parkedSrc = curSrc;
              im.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
            }
          }
        });
      }, 900);

      if (SM.loadRest && newIndex >= Math.max(2, SM.slides.length - 5)) SM.loadRest();
      SM.resume(ignoreHover);
    },

    next: (manual = false) => {
      const SM = window.SliderManager;
      if (STATE.isPausedByTitle && !manual) return;
      if (manual) {
        STATE.isPausedByTitle = false;
        SM.slides[SM.index]?.el?.classList.remove('title-expanded');
        SM.showArrows();
      }
      const ignoreHover = STATE.isTouchDevice || !SM.container.matches(':hover');
      SM.changeSlide((SM.index + 1) % SM.slides.length, ignoreHover);
    },

    prev: (manual = false) => {
      const SM = window.SliderManager;
      if (STATE.isPausedByTitle && !manual) return;
      if (manual) {
        STATE.isPausedByTitle = false;
        SM.slides[SM.index]?.el?.classList.remove('title-expanded');
        SM.showArrows();
      }
      if (SM.loadRest && SM.index <= 1) SM.loadRest();
      const ignoreHover = STATE.isTouchDevice || !SM.container.matches(':hover');
      SM.changeSlide((SM.index - 1 + SM.slides.length) % SM.slides.length, ignoreHover);
    },

    pause: () => {
      const SM = window.SliderManager;
      clearTimeout(SM.interval);
      SM.interval = null;
      SM.setProgress(STATE.isPausedByTitle ? 1 : 0);
    },

   resume: (ignoreHover = false) => {
      const SM = window.SliderManager;
      clearTimeout(SM.interval);
      SM.interval = null;
      if (!SM.canAutoPlay(ignoreHover)) {
        SM.setProgress(STATE.isPausedByTitle ? 1 : 0);
        return;
      }
      const dur = SM.getSlideDuration();
      SM.resetProgress(ignoreHover);
      const scheduleAdvance = (delay) => {
        clearTimeout(SM.interval);
        SM.interval = setTimeout(() => {
          if (SM.isScrollingPaused || performance.now() < _fastScrollingUntil) {
            scheduleAdvance(220);
            return;
          }
          SM.next(false);
        }, delay);
      };
      scheduleAdvance(dur);
    },

    showArrows: () => {
      const SM = window.SliderManager;
      SM.container.classList.add('show-arrows');
      clearTimeout(SM.arrowTimeout);
      SM.arrowTimeout = setTimeout(() => SM.container.classList.remove('show-arrows'), 3000);
    },

    handleSwipe: () => {
      const SM = window.SliderManager;
      if (SM.touch.endX === 0 || (SM.touch.startX === 0 && SM.touch.startY === 0)) {
        STATE.wasDragged = false;
        return false;
      }

      const diffX = SM.touch.startX - SM.touch.endX;
      const diffY = SM.touch.startY - SM.touch.endY;
      let swiped = false;

      if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY)) {
        STATE.wasDragged = true;
        clearTimeout(SM.dragFlagTimer);
        SM.dragFlagTimer = setTimeout(() => { STATE.wasDragged = false; }, 400);
        swiped = true;
        if (navigator.vibrate) navigator.vibrate(10);
        diffX > 0 ? SM.next(true) : SM.prev(true);
      } else {
        STATE.wasDragged = false;
      }

      SM.touch.endX = 0; SM.touch.endY = 0;
      return swiped;
    },

  setupEvents: () => {
      const SM = window.SliderManager;
      if (SM._eventsBound) return;
      SM._eventsBound = true;

      SM.container.style.touchAction = 'pan-y';

    onGlobalScrollState((scrolling) => {
        if (SM.isScrollingPaused === scrolling) return;
        SM.isScrollingPaused = scrolling;
        if (!SM.isInViewport || SM.isIntroBlocking || document.hidden) return;
        SM.setAnimationsPaused(SM.slides[SM.index]?.el, scrolling);
      });

      let hideTimer;
      const resetReactions = () => {
        clearTimeout(hideTimer);
        SM.reactionsHidden = false;
        SM.applyReactionsVisibility(SM.slides[SM.index]?.el);
        hideTimer = setTimeout(() => {
          SM.reactionsHidden = true;
          SM.applyReactionsVisibility(SM.slides[SM.index]?.el);
        }, CONFIG.reactionHideDelay);
      };
      if (STATE.isTouchDevice || window.innerWidth <= 768 || window.matchMedia?.('(pointer: coarse)').matches) {
        resetReactions();
      }
      SM.container.addEventListener('touchstart', resetReactions, PASSIVE);

      if ('IntersectionObserver' in window) {
        const viewportObserver = new IntersectionObserver((entries) => {
          const visible = entries[0]?.isIntersecting ?? true;
          if (visible === SM.isInViewport) return;
          SM.isInViewport = visible;

    SM.setAnimationsPaused(SM.slides[SM.index]?.el, !visible || SM.isIntroBlocking || SM.isScrollingPaused);

          if (!visible) {
            SM.pause();
          } else {
            if (STATE.isTouchDevice || window.innerWidth <= 768 || window.matchMedia?.('(pointer: coarse)').matches) SM.showArrows();
            SM.resume();
          }
        }, { threshold: 0.05 });
        viewportObserver.observe(SM.container);
      }

      SM.container.addEventListener('click', (e) => {
        if (STATE.wasDragged) {
          e.preventDefault(); e.stopPropagation();
          STATE.wasDragged = false;
          clearTimeout(SM.dragFlagTimer);
          return;
        }

        if (e.target.closest('.widget-overlay')) {
          STATE.isPausedByTitle = true;
          SM.pause();
          if (!e.target.closest('a, button, input, label, select, textarea, summary, details, audio, video')) {
            e.preventDefault();
          }
          return;
        }

        const target = e.target.closest('.floating-btn, [data-action="zoom"], .slider-arrow, .snippet-btn');

        if (target) {
          e.preventDefault(); e.stopPropagation();

          if (target.classList.contains('floating-btn')) {
            ReactionsManager.handleVote(target);
          } else if (target.dataset.action === 'zoom') {
            const slideObj = SM.slides.find(s => s.el === target.closest('.slide'));
            if (slideObj) {
              const isPlayBtn = target.innerHTML.includes('▶️');
              const vIdx = isPlayBtn ? slideObj.imgs.findIndex(src => src.includes('img.youtube.com') || REGEX.FB.test(src)) : 0;
              LightboxManager.open(slideObj.imgs, Math.max(0, vIdx));
            }
          } else if (target.classList.contains('slider-arrow')) {
            STATE.isPausedByTitle = false;
            if (navigator.vibrate) navigator.vibrate(10);
            target.dataset.action === 'prev-slide' ? SM.prev(true) : SM.next(true);
          } else if (target.classList.contains('snippet-btn') && !target.classList.contains('disabled')) {
            const slideObj = SM.slides.find(s => s.el === target.closest('.slide'));
            if (!slideObj) return;

            STATE.isPausedByTitle = true;
            slideObj.el.classList.add('title-expanded');
            SM.pause();

            const controls = target.closest('.snippet-pagination');
            const descEl = target.closest('.slide-desc-container').querySelector('.slide-desc');
            let curr = parseInt(controls.dataset.current, 10);

            if (target.dataset.action === 'prev-snippet' && curr > 0) curr--;
            else if (target.dataset.action === 'next-snippet' && curr < slideObj.chunks.length - 1) curr++;

            controls.dataset.current = curr;
            Utils.buildSafeTextNodes(slideObj.chunks[curr], descEl);
            controls.querySelector('[data-action="prev-snippet"]').classList.toggle('disabled', curr === 0);
            controls.querySelector('[data-action="next-snippet"]').classList.toggle('disabled', curr === slideObj.chunks.length - 1);
          }
          return;
        }

        const caption = e.target.closest('.slide-title');
        if (caption && (STATE.isTouchDevice || window.innerWidth <= 868 || window.matchMedia?.('(pointer: coarse), (hover: none)').matches)) {
          const slideEl = caption.closest('.slide');
          if (!STATE.isPausedByTitle || !slideEl?.classList.contains('title-expanded')) {
            e.preventDefault(); e.stopPropagation();
            STATE.isPausedByTitle = true;
            slideEl?.classList.add('title-expanded');
            SM.pause();
            return;
          }
        }

    const parentSlideLink = e.target.closest('a.slide[href*="#fb-post-"]');
        if (parentSlideLink && IS_HOME_DOC && window._navigateToParentHash?.(parentSlideLink.href)) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, true);

      document.addEventListener('click', (e) => {
        if (STATE.isPausedByTitle && !e.target.closest('#recent-slider .slide-title') && !e.target.closest('#recent-slider .widget-overlay')) {
          STATE.isPausedByTitle = false;
          SM.slides[SM.index]?.el?.classList.remove('title-expanded');
          SM.resume(true);
        }
      });

      const trigArr = Utils.throttle(() => SM.showArrows(), 500);
      SM.container.addEventListener('mousemove', () => { if (!STATE.isTouchDevice) trigArr(); }, PASSIVE);
      SM.container.addEventListener('mousedown', (e) => { if (!e.target.closest('.slider-arrow')) trigArr(); }, PASSIVE);

      SM.container.addEventListener('mouseenter', () => {
        if (STATE.isTouchDevice) return;
        SM.pause();
        SM.showArrows();
      });

      SM.container.addEventListener('mouseleave', () => {
        if (STATE.isTouchDevice || document.body.classList.contains('lb-active')) return;
        if (STATE.isDragging) {
          STATE.isDragging = false;
          const swiped = SM.handleSwipe();
          if (!swiped) SM.resume(true);
        } else {
          SM.resume(true);
        }
      });

      SM.container.addEventListener('touchstart', e => {
        STATE.isTouchDevice = true;
        STATE.wasDragged = false;
        clearTimeout(SM.dragFlagTimer);

        if (e.target.closest('.widget-overlay, .slide-desc-container, .snippet-pagination')) {
          SM.touch.startX = 0;
          SM.touch.startY = 0;
          SM.touch.endX = 0;
          SM.touch.endY = 0;
          STATE.isPausedByTitle = true;
          SM.pause();
          return;
        }

        SM.touch.startX = e.touches[0].clientX;
        SM.touch.startY = e.touches[0].clientY;
        SM.touch.endX = 0;
        SM.touch.endY = 0;
        SM.showArrows();
        SM.pause();
      }, PASSIVE);

      SM.container.addEventListener('touchmove', e => {
        if (SM.touch.startX === 0 && SM.touch.startY === 0) return;
        SM.touch.endX = e.touches[0].clientX;
        SM.touch.endY = e.touches[0].clientY;
      }, PASSIVE);

      SM.container.addEventListener('touchend', () => {
        if (SM.touch.startX === 0 && SM.touch.startY === 0) return;
        const swiped = SM.handleSwipe();
        SM.touch.startX = 0;
        SM.touch.startY = 0;
        if (!swiped) SM.resume(true);
      }, PASSIVE);

      SM.container.addEventListener('touchcancel', () => {
        STATE.isDragging = false;
        SM.touch.startX = 0;
        SM.touch.startY = 0;
        SM.touch.endX = 0;
        SM.touch.endY = 0;
        SM.resume(true);
      }, PASSIVE);

      SM.container.addEventListener('mousedown', e => {
        if (e.button !== 0 || STATE.isTouchDevice || e.target.closest('.slide-title, .widget-overlay, .slider-arrow, [data-action="zoom"], .floating-btn')) return;
        STATE.isPausedByTitle = false;
        SM.slides[SM.index]?.el?.classList.remove('title-expanded');
        STATE.wasDragged = false;
        clearTimeout(SM.dragFlagTimer);
        STATE.isDragging = true;
        SM.touch.startX = e.clientX;
        SM.touch.startY = e.clientY;
        SM.touch.endX = 0;
        SM.touch.endY = 0;
        SM.pause();
      });

      SM.container.addEventListener('mousemove', e => {
        if (STATE.isDragging) { SM.touch.endX = e.clientX; SM.touch.endY = e.clientY; }
      });

      SM.container.addEventListener('mouseup', () => {
        if (!STATE.isDragging) return;
        STATE.isDragging = false;
        const swiped = SM.handleSwipe();
        if (!swiped) SM.resume();
      });

      document.addEventListener('keydown', e => {
        if (document.body.classList.contains('lb-active') || e.repeat) return;
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) || document.activeElement?.isContentEditable) return;

        if (SM.container.matches(':hover') || SM.container.contains(document.activeElement)) {
          if (e.key === 'ArrowLeft') { e.preventDefault(); SM.prev(true); }
          else if (e.key === 'ArrowRight') { e.preventDefault(); SM.next(true); }
        }
      });

   document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          SM.pause();
          SM.setAnimationsPaused(SM.slides[SM.index]?.el, true);
        } else {
          SM.setAnimationsPaused(SM.slides[SM.index]?.el, !SM.isInViewport || SM.isIntroBlocking || SM.isScrollingPaused);
          SM.resume();
        }
      });

      window.addEventListener('blur', () => {
        setTimeout(() => {
          const activeEl = document.activeElement;
          if (activeEl && activeEl.tagName === 'IFRAME' && SM.container.contains(activeEl)) {
            STATE.isPausedByTitle = true;
            SM.pause();
          }
        }, 50);
      });

  // --- ΕΔΩ ΤΟΠΟΘΕΤΕΙΣ ΤΟΝ ΑΚΡΟΑΤΗ ---
      window.addEventListener('reactionSync', (e) => {
          const { safePostId, type, newCount } = e.detail;
          // Ψάχνουμε όλα τα reactions στο slider
          document.querySelectorAll('.floating-reactions').forEach(rDiv => {
             const currentPostId = rDiv.dataset.postid;
              
              // ΠΡΟΣΘΗΚΗ: Αν λείπει το data-postid, προχωράμε στο επόμενο χωρίς να βγάλει σφάλμα
              if (!currentPostId) return; 
              
              // Το κάνουμε και αυτό "safe" για να τα συγκρίνουμε σωστά!
              const currentSafePostId = currentPostId.replace(/[\.\#\$\[\]\/]/g, '_');
              
              if (currentSafePostId === safePostId) {
                  rDiv.classList.add('voted');
                  const countSpan = rDiv.querySelector(`.count-${type}`);
                  if (countSpan) countSpan.textContent = newCount;
              }
          });
      });

    } // <--- ΕΔΩ ΚΛΕΙΝΕΙ Η ΣΥΝΑΡΤΗΣΗ setupEvents
  }; // <--- ΕΔΩ ΚΛΕΙΝΕΙ ΟΛΟ ΤΟ window.SliderManager

const bootCoreModules = () => {
    NavManager.init();
    LightboxManager.init();
    runAfterLibCss(() => window.SliderManager?.init());
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootCoreModules);
  } else {
    bootCoreModules();
  }

})();


;(() => {
  "use strict";
// eidisispernane1
const startTicker = () => runAfterLibCss(() => {
  (async function initNewsTicker() {
    const config = {
      blogUrl: "https://dimperist.blogspot.com",
      maxPosts: 6,
      containerId: "unique-top-ticker-scroll", 
      fallbackLink: "#"
    };

  const tickerContainer = document.getElementById(config.containerId);
    const tickerOuter = document.getElementById("unique-top-ticker-outer"); 
    if (!tickerContainer || !tickerOuter) return;

    if (document.getElementById("premium-lib-container") && tickerOuter.offsetParent === null) {
      if ("ResizeObserver" in window) {
        const ro = new ResizeObserver(() => {
          if (tickerOuter.offsetParent !== null) {
            ro.disconnect();
            initNewsTicker();
          }
        });
        ro.observe(tickerOuter);
      }
      return;
    }

  try {
      const TICKER_CACHE_KEY = 'dimper_ticker_v1';
      let entries = null;
      try {
        const rawTicker = sessionStorage.getItem(TICKER_CACHE_KEY);
        if (rawTicker) {
          const parsedTicker = JSON.parse(rawTicker);
          if (parsedTicker && (Date.now() - parsedTicker.ts < 300000) && Array.isArray(parsedTicker.entries) && parsedTicker.entries.length) {
            entries = parsedTicker.entries;
          }
        }
      } catch (e) {}

    if (!entries && window._dimperFastFeedPromise) {
        try {
          const fastData = await window._dimperFastFeedPromise;
          if (fastData?.feed?.entry?.length) {
            entries = fastData.feed.entry.slice(0, config.maxPosts).map(ent => ({
              title: { $t: ent.title?.$t || "Χωρίς τίτλο" },
              link: ent.link?.filter(l => l.rel === "alternate") || []
            }));
            if (entries.length) {
              try { sessionStorage.setItem(TICKER_CACHE_KEY, JSON.stringify({ ts: Date.now(), entries })); } catch (e) {}
            }
          }
        } catch (e) {}
      }

      if (!entries) {
        const timestamp = Math.floor(Date.now() / 300000);
        const base = window.location.hostname.includes('blogspot.') ? '' : config.blogUrl;
        const feedUrl = `${base}/feeds/posts/summary?alt=json&max-results=${config.maxPosts}&_cb=${timestamp}`;
        const response = await fetch(feedUrl);
        if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
        const data = await response.json();
        entries = (data?.feed?.entry || []).map(ent => ({
          title: { $t: ent.title?.$t || "Χωρίς τίτλο" },
          link: ent.link?.filter(l => l.rel === "alternate") || []
        }));
        if (entries.length) {
          try { sessionStorage.setItem(TICKER_CACHE_KEY, JSON.stringify({ ts: Date.now(), entries })); } catch (e) {}
        }
      }

    if (!entries || !entries.length) {
        tickerContainer.textContent = "Δεν βρέθηκαν αναρτήσεις.";
        if (tickerOuter) tickerOuter.classList.add("ticker-loaded"); 
        return;
      }

     const txtDecoder = document.createElement("textarea");
      const baseNodes = entries.map((entry, idx) => {
        const rawTitle = entry.title?.$t || "Χωρίς τίτλο";
        let title = rawTitle;
        if (rawTitle.includes("&")) {
          txtDecoder.innerHTML = rawTitle;
          title = txtDecoder.value;
        }
        const altLink = entry.link?.find(l => l.rel === "alternate");
        const anchor = document.createElement("a");
        anchor.href = altLink?.href || config.fallbackLink;
        anchor.className = "unique-top-ticker-link";

        if (idx === 0) {
          anchor.innerHTML = `<span style="color: #ff0000; margin-right: 8px;">⭐</span> `;
          anchor.appendChild(document.createTextNode(title));
        } else {
          anchor.textContent = title;
        }
        return anchor;
      });

      let currentRepeats = 1;
      const mountTickerSets = (repeats) => {
        const halfA = document.createDocumentFragment();
        const halfB = document.createDocumentFragment();
        for (let r = 0; r < repeats; r++) {
          baseNodes.forEach(node => {
            const c1 = node.cloneNode(true);
            if (r > 0) {
              c1.setAttribute("aria-hidden", "true");
              c1.setAttribute("tabindex", "-1");
            }
            halfA.appendChild(c1);

            const c2 = node.cloneNode(true);
            c2.setAttribute("aria-hidden", "true");
            c2.setAttribute("tabindex", "-1");
            halfB.appendChild(c2);
          });
        }
        tickerContainer.replaceChildren(halfA, halfB);
      };
      mountTickerSets(1);

      await Promise.race([
        document.fonts.ready,
        new Promise(resolve => setTimeout(resolve, 600))
      ]);

      let lastWidth = -1;
      let hasStarted = false;

      const measureSingleSetWidth = () => {
        const firstCloneIndex = tickerContainer.children.length / 2;
        const originalFirst = tickerContainer.children[0];
        const cloneFirst = tickerContainer.children[firstCloneIndex];
        return (originalFirst && cloneFirst)
          ? (cloneFirst.getBoundingClientRect().left - originalFirst.getBoundingClientRect().left)
          : (tickerContainer.scrollWidth / 2);
      };

      const applyTickerMath = () => {
        const outerWidth = tickerOuter.clientWidth;
        if (!outerWidth || outerWidth === lastWidth) return;
        lastWidth = outerWidth;

        if (hasStarted) {
          tickerContainer.style.animation = 'none';
          void tickerOuter.offsetWidth;
        }

        let singleSetWidth = measureSingleSetWidth();
        if (singleSetWidth > 0 && singleSetWidth < outerWidth + 80 && currentRepeats < 6) {
          const singleUnitW = singleSetWidth / currentRepeats;
          currentRepeats = Math.min(6, Math.ceil((outerWidth + 80) / singleUnitW));
          mountTickerSets(currentRepeats);
          singleSetWidth = measureSingleSetWidth();
        }

        const speed = 60;
        const loopDuration = singleSetWidth / speed;
        const entranceDuration = outerWidth / speed;

        tickerOuter.style.setProperty('--start-pos', `${outerWidth}px`);

        if (!hasStarted) {
          tickerContainer.style.animation = `
            ticker-entrance ${entranceDuration}s linear forwards, 
            ticker-loop ${loopDuration}s linear ${entranceDuration}s infinite
          `;
          hasStarted = true;
        } else {
          tickerContainer.style.animation = `ticker-loop ${loopDuration}s linear infinite`;
        }

      syncTickerPlayState();

        if (!tickerOuter.classList.contains("ticker-loaded")) {
          tickerOuter.classList.add("ticker-loaded");
        }
      };

      let isTickerVisible = true;
      let isTickerScrolling = false;
      let tickerScrollTimer = null;
      function syncTickerPlayState() {
        const paused = !isTickerVisible || isTickerScrolling || document.hidden;
        tickerContainer.style.animationPlayState = paused ? "paused" : "";
      }

      if ("IntersectionObserver" in window) {
        new IntersectionObserver((obsEntries) => {
          isTickerVisible = Boolean(obsEntries[0]?.isIntersecting);
          syncTickerPlayState();
        }, { threshold: 0 }).observe(tickerOuter);
      }

    onGlobalScrollState((scrolling) => {
        if (isTickerScrolling === scrolling) return;
        isTickerScrolling = scrolling;
        if (isTickerVisible && !document.hidden) syncTickerPlayState();
      });

      document.addEventListener("visibilitychange", syncTickerPlayState);

      tickerContainer.addEventListener("scroll", () => {
        if (tickerContainer.scrollLeft > 0) {
          tickerContainer.scrollLeft = 0;
        }
      });

      let resizeTimer;
      const resizeObserver = new ResizeObserver(() => {
        if (!hasStarted) return;
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          requestAnimationFrame(applyTickerMath);
        }, 150);
      });
      resizeObserver.observe(tickerOuter);

      runAfterIntro(() => {
        requestAnimationFrame(applyTickerMath);
      });

   } catch (error) {
     console.error("News Ticker Error:", error);
      tickerContainer.textContent = "Προσωρινή αδυναμία φόρτωσης ειδήσεων.";
      if (tickerOuter) tickerOuter.classList.add("ticker-loaded"); 
    }
  })();
});

// Αν η σελίδα έχει ήδη φορτώσει, τρέξε το αμέσως! Αλλιώς περίμενε το κλασικό σήμα (DOMContentLoaded).
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startTicker);
} else {
  startTicker();
}
})();

// 6megalaeikonidi
;(() => {
  'use strict';
  const initWidget = () => {

  // ==========================================
  // 1. Ρυθμίσεις & Σταθερές
  // ==========================================
  const CONFIG = {
    BP_MOBILE_LARGE: 9999,
    FAB_HIDE_DELAY: 5000,
    TTS_LANG: 'el-GR'
  };

  // ==========================================
  // 2. DOM Caching
  // ==========================================
  const el = id => document.getElementById(id);
  
  const DOM = {
    html: document.documentElement,
    body: document.body,
    sPop: el('search-pop'),
    aMenu: el('a11y-menu'),
    libMenu: el('lib-options'),
    contactMenu: el('contact-options'),
shareMenu: el('share-options'),
    gtContainer: el('google_translate_element'),
    aTts: el('a11y-btn-tts'),
    aTranslate: el('a11y-btn-translate'),
    aReset: el('a11y-btn-reset'),
    aPrint: el('a11y-btn-print'),
    aClose: el('a11y-close-btn'),
    aBtns: document.querySelectorAll('.a11y-grid button[data-class]'),
    speedDialBtn: el('main-master-fab'),
    speedDialMenu: el('sub-fabs-menu'),
    overlay: el('fab-overlay')
  };

  // ==========================================
  // 3. Βοηθητικές Συναρτήσεις
  // ==========================================
  const safeBind = (id, event, cb, opts = false) => {
    const node = typeof id === 'string' ? el(id) : id;
    node?.addEventListener(event, cb, opts);
  };

const closeAllMenus = (exceptNode = null) => {
    const menus = [
      { node: DOM.sPop, cls: 'is-open' },
      { node: DOM.aMenu, cls: 'is-open' },
      { node: DOM.libMenu, cls: 'show' },
      { node: DOM.contactMenu, cls: 'show' },
      { node: DOM.shareMenu, cls: 'show' }
    ];
 menus.forEach(({ node, cls }) => {
      if (node && node !== exceptNode && node.classList.contains(cls)) {
        node.classList.remove(cls);
        if (node === DOM.aMenu) {
          const ll = document.getElementById('a11y-lang-list');
          if (ll) ll.style.display = 'none';
          DOM.aTranslate?.classList.remove('is-active');
          DOM.aMenu.scrollTop = 0;
        }
        const inputField = node.querySelector('input');
        if (inputField) inputField.blur();
      }
    });
    
    // ΠΡΟΣΘΗΚΗ: Κλείσιμο του Χάρτη Άρθρου για αποφυγή Overlap στα κινητά!
    const tocPanel = document.getElementById('smart-toc-panel');
    if (tocPanel && tocPanel !== exceptNode) {
      tocPanel.classList.remove('is-open');
      document.getElementById('smart-toc-wrapper')?.classList.remove('is-open');
    }
  };

 if (DOM.speedDialMenu) {
    Object.assign(DOM.speedDialMenu.style, {
      position: 'absolute',
      left: '0',
      right: '0',
      bottom: 'calc(100% + 15px)',
      top: 'auto',
      marginBottom: '0',
      alignItems: 'center'
    });
    DOM.speedDialMenu.addEventListener('click', (e) => {
      if (e.target.closest('a[target="_blank"]')) {
        setTimeout(() => window.toggleSpeedDial(true), 60);
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && DOM.speedDialMenu.classList.contains('is-open')) {
        window.toggleSpeedDial(true);
      }
    });
  }

  window.toggleSpeedDial = (forceClose = false) => {
    if(!DOM.speedDialMenu || !DOM.speedDialBtn || !DOM.overlay) return;
    const isOpening = !DOM.speedDialMenu.classList.contains('is-open') && !forceClose;
    if (isOpening) {
      const btnRect = DOM.speedDialBtn.getBoundingClientRect();
      const openDown = (btnRect.top + btnRect.height / 2) < (window.innerHeight * 0.52);
      DOM.speedDialMenu.style.top = openDown ? 'calc(100% + 15px)' : 'auto';
      DOM.speedDialMenu.style.bottom = openDown ? 'auto' : 'calc(100% + 15px)';
      DOM.speedDialMenu.style.flexDirection = openDown ? 'column' : 'column-reverse';
    }
    DOM.speedDialMenu.classList.toggle('is-open', isOpening);
    DOM.speedDialBtn.classList.toggle('is-open', isOpening);
    DOM.overlay.classList.toggle('is-active', isOpening);
  };

 const toggleMenu = (e, menuNode, isMobile, activeCls = 'is-open') => {
    e?.preventDefault();
    e?.stopPropagation();
    if (menuNode === DOM.sPop) window._ensureInstantSearch?.();
    
    closeAllMenus(menuNode);
    if (isMobile) window.toggleSpeedDial(true); // Κλείνει το speed dial αν ανοίξει υπο-μενού
    
if (menuNode) {
      if (isMobile && menuNode === DOM.sPop) menuNode.classList.remove('nav-anchor-pos');
      menuNode.classList.toggle('mobile-pos', isMobile);
      const isOpening = menuNode.classList.toggle(activeCls);
      
 // ΠΡΟΣΘΗΚΗ: Έξυπνο Auto-Focus στο πεδίο κειμένου
      const inputField = menuNode.querySelector('input[type="text"], input[type="search"]');
      if (isOpening) {
        if (inputField) {
            // ΔΙΟΡΘΩΣΗ: Ακύρωση Auto-Focus σε συσκευές αφής (Tablet/Κινητά) για αποφυγή βίαιου Zoom και ανοίγματος πληκτρολογίου
            if (!window.matchMedia('(pointer: coarse)').matches) {
                inputField.focus({ preventScroll: true }); 
                setTimeout(() => inputField.focus({ preventScroll: true }), 100); 
            }
        }
      } else if (inputField) {
        inputField.blur(); // ΔΙΟΡΘΩΣΗ: Απεγκλωβισμός πληκτρολογίου αν πατήσει το κουμπί για κλείσιμο
      }
    }
  };

  // ==========================================
  // 4. Events & Listeners
  // ==========================================

 safeBind('search-fab', 'click', (e) => toggleMenu(e, DOM.sPop, true));
  safeBind('search-fab-mob', 'click', (e) => toggleMenu(e, DOM.sPop, true)); // ΠΡΟΣΘΗΚΗ: Ενεργοποιεί την αναζήτηση στα κινητά!
  
  safeBind('a11y-fab', 'click', (e) => toggleMenu(e, DOM.aMenu, false));
  safeBind('a11y-fab-mob', 'click', (e) => toggleMenu(e, DOM.aMenu, true));
 safeBind(DOM.aClose, 'click', () => {
    if (!DOM.aMenu) return;
    DOM.aMenu.classList.remove('is-open');
    const ll = document.getElementById('a11y-lang-list');
    if (ll) ll.style.display = 'none';
    DOM.aTranslate?.classList.remove('is-active');
    DOM.aMenu.scrollTop = 0;
  });

  safeBind('lib-fab', 'click', (e) => toggleMenu(e, DOM.libMenu, false, 'show'));
  safeBind('lib-fab-mob', 'click', (e) => toggleMenu(e, DOM.libMenu, true, 'show'));

// Speed Dial Events
  safeBind('main-master-fab', 'click', () => {
    // --- ΠΡΟΣΘΗΚΗ ΔΟΝΗΣΗΣ (Haptic Feedback) ---
    if (navigator.vibrate) navigator.vibrate(10); // Ελαφρύ "τακ" 10ms
    
    closeAllMenus(); // ΠΡΟΣΘΗΚΗ: Κλείνει οποιοδήποτε άλλο μενού ήδη εμφανίζεται στην οθόνη
    window.toggleSpeedDial();
    
 const t = el('fab-welcome-tooltip');
    if (t) {
      t.classList.remove('show-tooltip');
      try { localStorage.setItem('has_seen_school_menu_tooltip', 'true'); } catch (e) {}
    }
  });

  safeBind('fab-overlay', 'click', () => {
    window.toggleSpeedDial(true);
    closeAllMenus();
  });

// Share Event
  const handleShare = async (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    
    // ΠΡΟΣΘΗΚΗ: Καθαρισμός του Blogger mobile tracker (?m=1) από το URL πριν κοινοποιηθεί
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete('m');
    const shareData = { title: document.title, url: cleanUrl.toString() };

    // Σύγχρονη εκτέλεση του fallback (ΠΡΙΝ τα await) αλλιώς το iOS Safari μπλοκάρει
    // την αντιγραφή θεωρώντας ότι χάθηκε το "User Gesture Context"!
  if (!navigator.share && (!navigator.clipboard || !window.isSecureContext)) {
      const textarea = document.createElement('textarea');
      textarea.value = shareData.url;
      textarea.readOnly = true; // Αποτρέπει το άνοιγμα του πληκτρολογίου στα iPhone/iPad
      Object.assign(textarea.style, { position: 'fixed', top: '-9999px', left: '-9999px', opacity: '0' });
      DOM.body.appendChild(textarea);
      textarea.select();
      textarea.setSelectionRange(0, 99999);
      try {
        document.execCommand('copy');
        alert('Ο σύνδεσμος αντιγράφηκε στο πρόχειρο!');
      } catch (copyErr) {
        console.error('Αποτυχία αντιγραφής:', copyErr);
      } finally {
        textarea.remove();
      }
      return;
    }

  try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareData.url);
        alert('Ο σύνδεσμος αντιγράφηκε στο πρόχειρο!');
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Share Error:', err);
        // ΠΡΟΣΘΗΚΗ: Δίχτυ ασφαλείας. Αν το Web Share API καταρρεύσει στο Desktop, κάνουμε Fallback σε αντιγραφή!
        if (navigator.clipboard && window.isSecureContext) {
            try {
                await navigator.clipboard.writeText(shareData.url);
                alert('Ο σύνδεσμος αντιγράφηκε στο πρόχειρο (εναλλακτική μέθοδος)!');
            } catch (copyErr) { console.error('Clipboard Fallback Error:', copyErr); }
        }
      }
    }
  };
    
  // 1. Το κουμπί (Speed Dial) πλέον ανοίγει το Νέο Μενού:
  safeBind('share-master-fab', 'click', (e) => toggleMenu(e, DOM.shareMenu, false, 'show'));
  safeBind('share-master-fab-mob', 'click', (e) => toggleMenu(e, DOM.shareMenu, true, 'show'));

  // 2. Το κουμπί "Κοινοποίηση" ΜΕΣΑ στο μενού εκτελεί το Share:
  safeBind('btn-do-share', 'click', (e) => {
    DOM.shareMenu?.classList.remove('show');
    handleShare(e);
  });
// Τα στυλ εκτύπωσης βρίσκονται πλέον μόνιμα στο ola214.min.css (0 style recalculation στην εκκίνηση)
  safeBind('btn-do-print', 'click', (e) => {
    e?.preventDefault(); 
    DOM.shareMenu?.classList.remove('show'); // Απλό κλείσιμο του UI
    window.print(); 
  });

safeBind(DOM.aPrint, 'click', (e) => {
    e?.preventDefault();
    DOM.aMenu?.classList.remove('is-open');
    window.print(); 
  });

let syncRulerListeners = null;
  const syncReadingBar = (active) => {
    let bar = document.getElementById('a11y-reading-bar');
    if (!active) {
      if (bar) bar.hidden = true;
      return;
    }
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'a11y-reading-bar';
      bar.innerHTML =
        '<span class="arb-label">📖 Λειτουργία Ανάγνωσης</span>' +
        '<button type="button" class="arb-exit-btn">✕ Έξοδος</button>';
      bar.querySelector('.arb-exit-btn').addEventListener('click', () => {
        const rBtn = document.querySelector('.a11y-grid button[data-class="a11y-reading-mode"]');
        if (rBtn) applySetting(rBtn, 'a11y-reading-mode', 'a11y-reading', false);
        else {
          DOM.html.classList.remove('a11y-reading-mode');
          try { localStorage.removeItem('a11y-reading'); } catch (e) {}
          bar.hidden = true;
        }
      });
      document.body.insertBefore(bar, document.body.firstChild);
    }
    bar.hidden = false;
  };
  const applySetting = (btn, cls, key, active) => {
    DOM.html.classList.toggle(cls, active);
    btn.classList.toggle('is-active', active);
    try { active ? localStorage.setItem(key, 'true') : localStorage.removeItem(key); } catch (e) {}
    if (cls === 'a11y-ruler' && syncRulerListeners) syncRulerListeners();
    if (cls === 'a11y-reading-mode') syncReadingBar(active);
  };

DOM.aBtns?.forEach(btn => {
    const { class: cls, key } = btn.dataset;
    if (!cls || !key) return;
    let isSaved = false;
    try { isSaved = localStorage.getItem(key) === 'true'; } catch (e) {}
    if (isSaved) applySetting(btn, cls, key, true);
    // ΔΙΟΡΘΩΣΗ: Αποτροπή βίαιης ανανέωσης της σελίδας (refresh) αν το widget έχει μπει μέσα σε φόρμα
    safeBind(btn, 'click', (e) => {
        e?.preventDefault();
        applySetting(btn, cls, key, !DOM.html.classList.contains(cls));
    });
  });

safeBind(DOM.aReset, 'click', (e) => {
    e?.preventDefault();
    DOM.aBtns?.forEach(btn => applySetting(btn, btn.dataset.class, btn.dataset.key, false));
    
   // ΠΡΟΣΘΗΚΗ: Επανεκκίνηση των JavaScript Animations που είχαν παγώσει
    if (window.SliderManager) window.SliderManager.resume(true);
    ['custom-post-slider-mobile', 'custom-post-slider-desktop'].forEach(id => {
      document.getElementById(id)?.dispatchEvent(new Event('a11y-anim-sync'));
    });
    document.querySelectorAll('marquee').forEach(m => m.start());

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      if (window.ttsKeepAlive) clearInterval(window.ttsKeepAlive); // <-- ΠΡΟΣΘΗΚΗ ΕΔΩ
    }
    if (DOM.aTts) {
      DOM.aTts.classList.remove('is-active');
      const ttsIcon = DOM.aTts.querySelector('.icon');
      if (ttsIcon) ttsIcon.innerHTML = '🔊';
    }
    
  // Επαναφορά της μετάφρασης
    const langListReset = document.getElementById('a11y-lang-list');
    if (langListReset) {
      langListReset.style.display = 'none';
      DOM.aTranslate?.classList.remove('is-active');
     const realCombo = document.querySelector('select.goog-te-combo');
      if (realCombo && realCombo.value) {
        // ΠΡΟΣΘΗΚΗ: Καθαρίζει ριζικά τα cookies και κάνει ασφαλές reload 
        applyLang('el');
      } else if (realCombo) {
        realCombo.value = '';
        realCombo.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
      }
    }
  });


const isTtsSupported = 'SpeechSynthesisUtterance' in window;

 // Προστασία: Ακύρωση της φωνής αν ο χρήστης αλλάξει σελίδα, για αποφυγή ανάγνωσης στο παρασκήνιο
  if (isTtsSupported) {
    window.addEventListener('pagehide', () => window.speechSynthesis.cancel());
    
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
          window.speechSynthesis.cancel();
          // ΠΡΟΣΘΗΚΗ: Χειροκίνητη επαναφορά του εικονιδίου σε 🔊, καθώς το onend αγνοείται στο background
          if (window.ttsKeepAlive) clearInterval(window.ttsKeepAlive);
          if (DOM.aTts) {
              DOM.aTts.classList.remove('is-active');
              const btnIcon = DOM.aTts.querySelector('.icon');
              if (btnIcon) btnIcon.innerHTML = '🔊';
          }
      }
    });
  }

safeBind(DOM.aTts, 'click', (e) => {
    e?.preventDefault(); // Προστασία από ακούσιο refresh σελίδας
    if (!isTtsSupported) { alert('Η λειτουργία δεν υποστηρίζεται σε αυτή την εφαρμογή/περιηγητή.'); return; }
    const btnIcon = DOM.aTts.querySelector('.icon');
    
    // Ελέγχουμε ΚΑΙ αν βρίσκεται σε αναμονή (pending), αλλιώς ένα διπλό κλικ σε αργό 
    // κινητό θα προσθέσει πολλαπλές φωνές στην ουρά που θα παίξουν όλες μαζί!
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
      if (window.ttsKeepAlive) clearInterval(window.ttsKeepAlive); 
      DOM.aTts.classList.remove('is-active');
      if (btnIcon) btnIcon.innerHTML = '🔊';
      return;
    }
const speech = new SpeechSynthesisUtterance();
    // ΠΡΟΣΘΗΚΗ: Αποθήκευση στο window για την αποτροπή της βίαιης διαγραφής (Garbage Collection)
    window.currentSpeechUtterance = speech; 
    
const activeLang = document.querySelector('select.goog-te-combo')?.value;
    speech.lang = activeLang ? activeLang : CONFIG.TTS_LANG;
    
const extractCleanPostText = (postContainer, bodyNode) => {
    const titleEl = postContainer?.querySelector('.post-title, .entry-title, .mobile-index-title');
    const titleTxt = titleEl ? titleEl.textContent.replace(/\s+/g, ' ').trim() : '';
    const clone = (bodyNode || postContainer).cloneNode(true);
    clone.querySelectorAll('.smart-feedback-container, .custom-read-more, .post-footer, .post-share-buttons, #modern-mobile-share, .yt-lite-box, script, style, noscript, iframe, svg, button, [hidden]').forEach(n => n.remove());
    clone.querySelectorAll('.fetched-content-wrapper:not(.is-open)').forEach(n => n.remove());
    const bodyTxt = (clone.innerText || clone.textContent || '').replace(/\s+/g, ' ').trim();
    return titleTxt && !bodyTxt.startsWith(titleTxt) ? `${titleTxt}. ${bodyTxt}` : bodyTxt;
  };

  let textToRead = '';
  const selectedTxt = window.getSelection?.().toString().trim() || '';

  if (selectedTxt.length >= 4) {
    textToRead = selectedTxt;
  } else {
    const openDrawer = document.querySelector('.fetched-content-wrapper.is-open');
    if (openDrawer) {
      const parentPost = openDrawer.closest('.post-outer, .post, article, .mobile-post-outer');
      const bodyEl = parentPost?.querySelector('.post-body, .entry-content') || openDrawer;
      textToRead = extractCleanPostText(parentPost, bodyEl);
    } else {
      const postBodies = Array.from(document.querySelectorAll('.post-body, .entry-content'));
      const articles = postBodies.length > 0 ? postBodies : Array.from(document.querySelectorAll('article'));

      if (articles.length === 1) {
        const parentPost = articles[0].closest('.post-outer, .post, article, .mobile-post-outer');
        textToRead = extractCleanPostText(parentPost, articles[0]);
      } else if (articles.length > 1) {
        const vh = window.innerHeight || document.documentElement.clientHeight;
        const visibleFull = articles.filter(b => {
          const card = b.closest('.post-outer, .post, article, .mobile-post-outer') || b;
          if (card.querySelector('.custom-read-more')) return false;
          const r = card.getBoundingClientRect();
          return r.height > 0 && r.top < vh * 0.65 && r.bottom > vh * 0.22;
        });
        if (visibleFull.length === 1) {
          const parentPost = visibleFull[0].closest('.post-outer, .post, article, .mobile-post-outer');
          textToRead = extractCleanPostText(parentPost, visibleFull[0]);
        } else {
          alert('Πατήστε πρώτα «Διαβάστε περισσότερα» (ή τον τίτλο) στο άρθρο που θέλετε να ακούσετε, ή μαρκάρετε ένα κείμενο.');
          return;
        }
      }
    }
  }

  if (!textToRead || !textToRead.trim()) {
    alert('Δεν βρέθηκε κείμενο άρθρου για ανάγνωση σε αυτή τη σελίδα.');
    return;
  }

  const jukeAudio = document.getElementById('main-juke-player');
  if (jukeAudio && !jukeAudio.paused) { try { jukeAudio.pause(); } catch (err) {} }

  speech.text = textToRead;
    
  // Όταν τελειώσει Ή διακοπεί βίαια η ανάγνωση, το κουμπί επανέρχεται στην αρχική του μορφή
    const resetTtsUI = () => {
      if (window.ttsKeepAlive) clearInterval(window.ttsKeepAlive);
      DOM.aTts.classList.remove('is-active');
      if (btnIcon) btnIcon.innerHTML = '🔊';
    };
    speech.onend = resetTtsUI;
    speech.onerror = resetTtsUI; // ΠΡΟΣΘΗΚΗ: Αποτροπή μόνιμου μπλοκαρίσματος αν αποτύχει η φωνή

    // Ξεκινάμε την ανάγνωση και αλλάζουμε το εικονίδιο σε Stop
    window.speechSynthesis.speak(speech);
    DOM.aTts.classList.add('is-active');
   if (btnIcon) btnIcon.innerHTML = '⏹️';
   
// ΔΙΟΡΘΩΣΗ: Bypass στο Desktop Chrome 15s Timeout Bug (Ποτέ σε Android γιατί το pause() κόβει μόνιμα την ανάγνωση)
   if (window.ttsKeepAlive) clearInterval(window.ttsKeepAlive);
   
   const isDesktopChromium = /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor) && !/Android|Mobile/i.test(navigator.userAgent);
   if (isDesktopChromium) {
     window.ttsKeepAlive = setInterval(() => {
       if (window.speechSynthesis.speaking) {
        // Προστασία: Αν ο χρήστης έκανε χειροκίνητα παύση, ΜΗΝ το ξεπαγώνεις με το ζόρι!
         if (!window.speechSynthesis.paused) {
           window.speechSynthesis.pause();
           window.speechSynthesis.resume();
         }
       } else {
         clearInterval(window.ttsKeepAlive);
         // ΠΡΟΣΘΗΚΗ: Επαναφορά της εμφάνισης του κουμπιού αν η φωνή διακόπηκε απροσδόκητα
         if (DOM.aTts) {
           DOM.aTts.classList.remove('is-active');
           const btnIcon = DOM.aTts.querySelector('.icon');
           if (btnIcon) btnIcon.innerHTML = '🔊';
         }
       }
     }, 14000);
   }
  });
  
// --- ΝΕΟΣ ΜΗΧΑΝΙΣΜΟΣ GOOGLE TRANSLATE (Φόρτωση On-Demand) ---
  window.googleTranslateElementInit_custom = () => {
    new window.google.translate.TranslateElement({
      pageLanguage: 'el',
      autoDisplay: false
    }, 'google_translate_element_custom');
  };

  const loadGoogleTranslateOnce = () => {
    if (window._gtScriptLoaded) return;
    window._gtScriptLoaded = true;

    if (!document.getElementById('google_translate_element_custom')) {
      const gtCustomDiv = document.createElement('div');
      gtCustomDiv.id = 'google_translate_element_custom';
      gtCustomDiv.style.display = 'none';
      document.body.appendChild(gtCustomDiv);
    }

    const gtScript = document.createElement('script');
    gtScript.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit_custom";
    gtScript.async = true;
    document.body.appendChild(gtScript);
  };

  // Φορτώνει αυτόματα στην εκκίνηση ΜΟΝΟ αν υπάρχει ήδη ενεργή μετάφραση σε ξένη γλώσσα
  if ((/(?:^|;\s*)googtrans=\/[^;]+/.test(document.cookie) && !/(?:^|;\s*)googtrans=\/el\/el(?:;|$)/.test(document.cookie)) || window.location.hash.includes('googtrans')) {
    loadGoogleTranslateOnce();
  }

 // 2. Συνάρτηση που εφαρμόζει τη γλώσσα (με έξυπνη αναμονή και σωστή επαναφορά)
const applyLang = (lang, retryCount = 0) => {
  if (!lang) return;

if (lang === 'el') {
    // 1. Καθαρίζουμε το cookie του Google Translate σε όλα τα επίπεδα domain (π.χ. ΚΑΙ στο .blogspot.com)
    document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    const hostParts = location.hostname.split('.');
    while (hostParts.length >= 2) {
        const dom = hostParts.join('.');
        document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; domain=" + dom + "; path=/;";
        document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; domain=." + dom + "; path=/;";
        hostParts.shift();
    }
    
const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete('googtrans'); 
    
    let safeHash = cleanUrl.hash;
    if (safeHash.includes('googtrans')) safeHash = '';
    
    // 3. Επαναφόρτωση με το καθαρό πλέον url
    window.location.assign(cleanUrl.pathname + cleanUrl.search + safeHash);
    return;
  }

// --- ΔΙΑΧΕΙΡΙΣΗ ΓΙΑ ΤΙΣ ΥΠΟΛΟΙΠΕΣ ΓΛΩΣΣΕΣ ---
  loadGoogleTranslateOnce();
  const combo = document.querySelector("select.goog-te-combo");
  if (combo) {
    combo.value = lang;
    combo.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
    
    const langList = document.getElementById('a11y-lang-list');
    if (langList) langList.style.display = 'none';
    if (typeof DOM !== 'undefined' && DOM.aTranslate) {
      DOM.aTranslate.classList.remove('is-active');
    }
  } else {
    if (retryCount < 15) setTimeout(() => applyLang(lang, retryCount + 1), 400);
  }
};

  // 3. Εμφάνιση / Απόκρυψη του custom μενού
 // 3. Εμφάνιση / Απόκρυψη του custom μενού
  const handleTranslate = (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    
    const langList = document.getElementById('a11y-lang-list');
    if (!langList) return;
    
    const isHidden = langList.style.display !== 'block';
    if (isHidden) loadGoogleTranslateOnce();
    langList.style.display = isHidden ? 'block' : 'none';
    DOM.aTranslate?.classList.toggle('is-active', isHidden);
    if (isHidden && DOM.aMenu) {
      requestAnimationFrame(() => {
        const anchorTop = DOM.aTranslate ? (DOM.aTranslate.offsetTop - 10) : (langList.offsetTop - 16);
        DOM.aMenu.scrollTo({ top: Math.max(0, anchorTop), behavior: 'smooth' });
      });
    }
  };
  safeBind(DOM.aTranslate, 'click', handleTranslate);

  // 4. Διαχείριση κλικ στις σημαίες
  const langListMenu = document.getElementById('a11y-lang-list');
  if (langListMenu) {
    langListMenu.addEventListener('click', (e) => {
      const btn = e.target.closest('button.a11y-lang-btn');
      if (btn) {
        e.preventDefault();
        applyLang(btn.dataset.lang);
      }
    });
  }

const handleGlobalOutsideClick = (e) => {
    const dialOpen = Boolean(DOM.speedDialMenu?.classList.contains('is-open'));
    if (!dialOpen &&
        !DOM.aMenu?.classList.contains('is-open') &&
        !DOM.sPop?.classList.contains('is-open') &&
        !DOM.contactMenu?.classList.contains('show') &&
        !DOM.libMenu?.classList.contains('show') &&
        !DOM.shareMenu?.classList.contains('show')) return;

    const t = e.target;
    if (dialOpen && t.id !== 'fab-overlay' && !t.closest('#mobile-speed-dial')) {
      window.toggleSpeedDial(true);
    }
    if (DOM.aMenu?.classList.contains('is-open') && !DOM.aMenu.contains(t) && !t.closest('#a11y-fab, #a11y-fab-mob')) {
      DOM.aMenu.classList.remove('is-open');
      const langList = document.getElementById('a11y-lang-list');
      if (langList) langList.style.display = 'none';
      if (DOM.aTranslate) DOM.aTranslate.classList.remove('is-active');
    }
 if (DOM.sPop?.classList.contains('is-open') && !DOM.sPop.contains(t) && !t.closest('#search-fab, #search-fab-mob, #nav-search-btn')) {
      DOM.sPop.classList.remove('is-open');
      const inputField = DOM.sPop.querySelector('input');
      if (inputField) inputField.blur();
    }
    if (DOM.contactMenu?.classList.contains('show') && !DOM.contactMenu.contains(t) && !t.closest('#contact-master-fab, #contact-master-fab-mob')) DOM.contactMenu.classList.remove('show');
    if (DOM.libMenu?.classList.contains('show') && !DOM.libMenu.contains(t) && !t.closest('#lib-fab, #lib-fab-mob')) DOM.libMenu.classList.remove('show');
    if (DOM.shareMenu?.classList.contains('show') && !DOM.shareMenu.contains(t) && !t.closest('#share-master-fab, #share-master-fab-mob')) DOM.shareMenu.classList.remove('show');
  };

  document.addEventListener('pointerdown', handleGlobalOutsideClick, { passive: true });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (DOM.speedDialMenu?.classList.contains('is-open')) window.toggleSpeedDial(true);
      closeAllMenus();
    }
  });

 const distToggle = DOM.contactMenu?.querySelector('.distance-learning-toggle');
  const distTitle = distToggle?.querySelector('.main-title');
  if (distToggle && distTitle) {
    distTitle.setAttribute('role', 'button');
    distTitle.setAttribute('tabindex', '0');
    distTitle.setAttribute('aria-expanded', 'false');
    const toggleDistMenu = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const openNow = distToggle.classList.toggle('is-open');
      distTitle.setAttribute('aria-expanded', String(openNow));
      if (openNow && DOM.contactMenu.classList.contains('mobile-pos')) {
        setTimeout(() => distTitle.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
      }
    };
    distTitle.addEventListener('click', toggleDistMenu);
    distTitle.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') toggleDistMenu(ev);
    });
  }

  DOM.contactMenu?.addEventListener('click', (e) => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const deskRow = e.target.closest('.menu-opt.desk-only');
    if (!deskRow || (window.getSelection && window.getSelection().toString().trim().length > 0)) return;
    const rawTxt = deskRow.dataset.copyVal || deskRow.textContent.replace(/[📞📧✅]|Αντιγράφηκε!?/g, '').trim();
    if (!rawTxt) return;
    deskRow.dataset.copyVal = rawTxt;
    navigator.clipboard?.writeText(rawTxt).then(() => {
      clearTimeout(deskRow._cpTimer);
      if (!deskRow.dataset.origHtml) deskRow.dataset.origHtml = deskRow.innerHTML;
      deskRow.innerHTML = `${deskRow.dataset.origHtml} <span style="font-size:12px;color:#059669;margin-left:auto;font-weight:800;">✅ Αντιγράφηκε</span>`;
      deskRow._cpTimer = setTimeout(() => {
        if (deskRow.dataset.origHtml) deskRow.innerHTML = deskRow.dataset.origHtml;
      }, 1500);
    }).catch(() => {});
  });

  // Απόκρυψη αιωρούμενων κουμπιών (+, Ραδιόφωνο, Περιεχόμενα) όσο είναι ανοιχτό το πληκτρολόγιο κινητού (0% CPU σε scroll)
  const isTextEntryNode = (node) => {
    if (!node || node.disabled || node.readOnly) return false;
    if (node.tagName === 'TEXTAREA' || node.isContentEditable) return true;
    if (node.tagName === 'INPUT') {
      return !/^(?:button|submit|reset|checkbox|radio|file|range|color|hidden|image)$/i.test(node.type || 'text');
    }
    return false;
  };
  let kbBaseMaxH = Math.max(window.innerHeight || 0, window.visualViewport?.height || 0);
  let kbBlurTimer = null;
  let kbVvBound = false;

  const syncKbState = () => {
    if (!isTextEntryNode(document.activeElement)) {
      document.body.classList.remove('kb-open');
      return;
    }
    const curH = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    if (curH > kbBaseMaxH) kbBaseMaxH = curH;
    document.body.classList.toggle('kb-open', (kbBaseMaxH - curH) > 105);
  };

  const bindKbViewport = (bind) => {
    if (bind === kbVvBound || !window.visualViewport) return;
    kbVvBound = bind;
    window.visualViewport[bind ? 'addEventListener' : 'removeEventListener']('resize', syncKbState, bind ? { passive: true } : undefined);
  };

  window.addEventListener('orientationchange', () => {
    setTimeout(() => {
      kbBaseMaxH = Math.max(window.innerHeight || 0, window.visualViewport?.height || 0);
    }, 250);
  }, { passive: true });

  document.addEventListener('focusin', (ev) => {
    if (!window.matchMedia?.('(pointer: coarse), (max-width: 900px)').matches) return;
    if (!isTextEntryNode(ev.target)) return;
    clearTimeout(kbBlurTimer);
    if (!document.body.classList.contains('kb-open')) {
      kbBaseMaxH = Math.max(kbBaseMaxH, window.innerHeight || 0, window.visualViewport?.height || 0);
    }
    document.body.classList.add('kb-open');
    bindKbViewport(true);
  }, { passive: true });

  document.addEventListener('focusout', () => {
    if (!document.body.classList.contains('kb-open') && !kbVvBound) return;
    clearTimeout(kbBlurTimer);
    kbBlurTimer = setTimeout(() => {
      if (!isTextEntryNode(document.activeElement)) {
        document.body.classList.remove('kb-open');
        bindKbViewport(false);
        kbBaseMaxH = Math.max(window.innerHeight || 0, window.visualViewport?.height || 0);
      }
    }, 90);
  }, { passive: true });

  let wakeMobileFab = null;

 // ==========================================
  // 7. Auto-hide στο Scroll (Έξυπνη Εμφάνιση / Απόκρυψη)
  // ==========================================
  const initMobileFabs = () => {
    const speedDialWrapper = el('mobile-speed-dial');
    if (!speedDialWrapper) return;

    // Αν υπάρχει ποντίκι, σταματάμε εδώ και δεν εξαφανίζεται
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      speedDialWrapper.classList.remove('fabs-hidden');
      return;
    }

let hideTimeout = null;
    let lastTimerReset = 0;
    let isVisible = true;
    let ticking = false;
    let lastScrollY = Math.max(0, window.scrollY || document.documentElement.scrollTop);
    let isHiddenByScrollDown = false;
    const welcomeTipEl = el('fab-welcome-tooltip');

    let cachedMaxScroll = 0;
    let isFabDisplayed = true;
    let maxScrollRaf = null;
    const refreshMaxScroll = (checkDisp = false) => {
      if (maxScrollRaf) return;
      maxScrollRaf = window.requestAnimationFrame(() => {
        maxScrollRaf = null;
        if (checkDisp) isFabDisplayed = window.getComputedStyle(speedDialWrapper).display !== 'none';
        if (isFabDisplayed) {
          cachedMaxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        }
      });
    };
    refreshMaxScroll(true);
    window.addEventListener('resize', () => refreshMaxScroll(true), { passive: true });
    observeBodyResize(() => refreshMaxScroll(false));

    const setVisibility = (show) => {
      if (!show && DOM.speedDialBtn?.classList.contains('is-pressed')) return;

      if (DOM.speedDialMenu?.classList.contains('is-open') ||
          DOM.shareMenu?.classList.contains('show') || 
          DOM.libMenu?.classList.contains('show') || 
          DOM.contactMenu?.classList.contains('show') ||
          DOM.sPop?.classList.contains('is-open') ||
          DOM.aMenu?.classList.contains('is-open')) {
          return; 
      }

      if (!show && welcomeTipEl && welcomeTipEl.classList.contains('show-tooltip')) return;

      if (isVisible === show) return; 
      isVisible = show;
      speedDialWrapper.classList.toggle('fabs-hidden', !show);
    };

    const scheduleAutoHide = (force = false) => {
      const now = performance.now();
      if (!force && hideTimeout && (now - lastTimerReset < 400)) return;
      lastTimerReset = now;
      clearTimeout(hideTimeout);
      hideTimeout = setTimeout(() => {
        hideTimeout = null;
        setVisibility(false);
      }, CONFIG.FAB_HIDE_DELAY);
    };

   const handleActivity = (e) => {
      if (!isFabDisplayed || window.innerWidth > CONFIG.BP_MOBILE_LARGE) return;
      if (!ticking) {
        window.requestAnimationFrame(() => {
          if (e && e.type === 'scroll') {
            const rawY = Math.max(0, window.scrollY || document.documentElement.scrollTop);
            if (rawY >= cachedMaxScroll - 15) {
              cachedMaxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
            }
            const maxScroll = cachedMaxScroll;
            const currentScrollY = Math.min(rawY, maxScroll);
            const delta = currentScrollY - lastScrollY;
            
            if (delta > 10) {
              isHiddenByScrollDown = true; 
              setVisibility(false);
              if (hideTimeout) { clearTimeout(hideTimeout); hideTimeout = null; }
              lastScrollY = currentScrollY;
            } else if (delta < -10) {
              isHiddenByScrollDown = false; 
              setVisibility(true);
              scheduleAutoHide(false);
              lastScrollY = currentScrollY;
            }

            if (currentScrollY <= 10 || (maxScroll > 0 && currentScrollY >= maxScroll - 10)) {
              isHiddenByScrollDown = false;
              setVisibility(true);
              scheduleAutoHide(false);
            }
          } else {
            if (e && e.type === 'click') {
              isHiddenByScrollDown = false; 
            } else if (isHiddenByScrollDown) {
              ticking = false;
              return; 
            }

            setVisibility(true);
            scheduleAutoHide(true);
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    const opts = { passive: true };
    ['scroll', 'click'].forEach(evt => window.addEventListener(evt, handleActivity, opts));
    wakeMobileFab = () => {
      isHiddenByScrollDown = false;
      setVisibility(true);
      scheduleAutoHide(true);
    };

    scheduleAutoHide(true);
  };
  initMobileFabs();
  // ==========================================
  // ΝΕΟ: ΜΑΓΝΗΤΙΚΟ DRAGGABLE SPEED DIAL (AssistiveTouch) - ΔΙΟΡΘΩΜΕΝΟ
  // ==========================================
  const initDraggableDial = () => {
    const dialWrapper = el('mobile-speed-dial');
    const mainBtn = el('main-master-fab');
    if (!dialWrapper || !mainBtn) return;

    if (!window.matchMedia('(pointer: coarse)').matches) return;

  let isDragging = false, hasMoved = false;
    let startX = 0, startY = 0, initialLeft = 0, initialTop = 0;
    let maxDragLeft = 0, maxDragTop = 0, dialDragRaf = null, pendingLeft = 0, pendingTop = 0;
    let dragResetTimer;

    mainBtn.addEventListener('touchstart', (e) => {
      clearTimeout(dragResetTimer);
      cancelAnimationFrame(dialDragRaf);
      dialDragRaf = null;
      mainBtn.classList.add('is-pressed'); 
      wakeMobileFab?.();
      
      if (DOM.speedDialMenu?.classList.contains('is-open')) return;

      const touch = e.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;

     const rect = dialWrapper.getBoundingClientRect();
      initialLeft = rect.left;
      initialTop = rect.top;
      maxDragLeft = Math.max(10, window.innerWidth - rect.width - 10);
      maxDragTop = Math.max(10, window.innerHeight - rect.height - 10);

      hasMoved = false;
      isDragging = false;
    }, { passive: true });

    // 2. Όσο το κουνάει το δάχτυλο
    mainBtn.addEventListener('touchmove', (e) => {
      if (DOM.speedDialMenu?.classList.contains('is-open')) return;

      const touch = e.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      
      if (!hasMoved && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
        hasMoved = true;
        isDragging = true;
        document.querySelectorAll('iframe').forEach(ifr => ifr.style.pointerEvents = 'none');
        
        dialWrapper.style.setProperty('transition', 'none', 'important'); 
        dialWrapper.style.setProperty('bottom', 'auto', 'important');
        dialWrapper.style.setProperty('right', 'auto', 'important');
      }

      if (e.cancelable) e.preventDefault(); 
      
      if (isDragging) {
        pendingLeft = Math.max(10, Math.min(initialLeft + dx, maxDragLeft));
        pendingTop = Math.max(10, Math.min(initialTop + dy, maxDragTop));
        if (!dialDragRaf) {
          dialDragRaf = window.requestAnimationFrame(() => {
            dialDragRaf = null;
            if (!isDragging) return;
            dialWrapper.style.setProperty('left', `${pendingLeft}px`, 'important');
            dialWrapper.style.setProperty('top', `${pendingTop}px`, 'important');
          });
        }
      }
    }, { passive: false });

const handleDragEnd = () => {
      cancelAnimationFrame(dialDragRaf);
      dialDragRaf = null;
      mainBtn.classList.remove('is-pressed');
      wakeMobileFab?.();
      if (!isDragging) {
        dialWrapper.style.transition = ''; 
        return;
      }
      document.querySelectorAll('iframe').forEach(ifr => ifr.style.pointerEvents = '');
      dialWrapper.style.setProperty('transition', 'transform 0.8s ease, opacity 0.8s ease, left 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), top 0.4s ease', 'important');

      const rect = dialWrapper.getBoundingClientRect();
      const screenW = window.innerWidth;
      const screenH = window.innerHeight; // Μετράει το ύψος ΕΚΕΙΝΗ τη στιγμή, σταθερά
      
      const isMobile = window.innerWidth <= 768;
      const paddingX = isMobile ? 9 : 15;
      const paddingBottom = isMobile ? 12 : 55;

      const centerX = rect.left + (rect.width / 2);
      const isRight = centerX > screenW / 2;
      
      const snapX = isRight ? screenW - rect.width - paddingX : paddingX;
      
      // Υπολογίζουμε πού είναι το "πάτωμα"
      const maxTop = screenH - rect.height - paddingBottom;
      const snapY = Math.max(80, Math.min(rect.top, maxTop));

      dialWrapper.style.setProperty('left', `${snapX}px`, 'important');
      dialWrapper.style.setProperty('top', `${snapY}px`, 'important');

      dialWrapper.classList.toggle('is-snapped-right', isRight);

      // ΣΗΜΑΝΤΙΚΟ: Αποθηκεύουμε στη μνήμη αν το έριξε τέρμα κάτω (με 2px ανοχή)
      const isSnappedToBottom = (snapY >= maxTop - 2);
      
      // Υπολογίζουμε το πραγματικό bottom με βάση το ΣΤΑΘΕΡΟ screenH (όχι αυτό μετά από 400ms)
      const finalBottom = screenH - snapY - rect.height;

   // Ενοποίηση των timers για να αποφευχθεί το race condition σε απανωτά αγγίγματα
      dragResetTimer = setTimeout(() => {
          isDragging = false; 
          hasMoved = false;
          
          if (!isDragging) { // Ο έλεγχος παραμένει για ασφάλεια
            dialWrapper.style.setProperty('transition', 'transform 0.8s ease, opacity 0.8s ease', 'important');
            
            // ΠΡΟΣΘΗΚΗ: Καθαρισμός του inline transition μετά το τέλος της κίνησης, 
            // ώστε να μην καταστρέφονται μόνιμα τα μελλοντικά CSS animations του μενού
            setTimeout(() => {
                if (!isDragging) dialWrapper.style.removeProperty('transition');
            }, 850);
            
            if (isSnappedToBottom) {
                dialWrapper.style.removeProperty('top');
                dialWrapper.style.removeProperty('bottom');
            } else if (snapY > screenH / 2) {
                // 2. Το άφησε κάπου στη μέση αλλά στο κάτω μισό; 
                dialWrapper.style.setProperty('top', 'auto', 'important');
                dialWrapper.style.setProperty('bottom', `${finalBottom}px`, 'important');
            }
          }
      }, 400);
    }; // Τέλος της handleDragEnd

    // Εφαρμογή ΚΑΙ στη φυσιολογική λήξη (touchend) ΚΑΙ στη βίαιη διακοπή (touchcancel)!
    mainBtn.addEventListener('touchend', handleDragEnd);
    mainBtn.addEventListener('touchcancel', handleDragEnd);

    mainBtn.addEventListener('click', (e) => {
      if (hasMoved || isDragging) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true); 
    
  // ΔΙΟΡΘΩΣΗ: Αν ο χρήστης περιστρέψει τη συσκευή (ακόμα και σε Tablet με σταθερό viewport 1100px), σβήνουμε τα καρφωμένα pixels
    let initialDeviceWidth = window.innerWidth;
    let initialIsPortrait = window.matchMedia('(orientation: portrait)').matches;
    const handleDeviceRotate = () => {
      const nowPortrait = window.matchMedia('(orientation: portrait)').matches;
      if (window.innerWidth === initialDeviceWidth && nowPortrait === initialIsPortrait) return;
      initialDeviceWidth = window.innerWidth;
      initialIsPortrait = nowPortrait;

      if (!isDragging && dialWrapper.style.left) {
        dialWrapper.style.removeProperty('left');
        dialWrapper.style.removeProperty('top');
        dialWrapper.style.removeProperty('bottom');
        dialWrapper.style.removeProperty('right');
        dialWrapper.classList.remove('is-snapped-right');
      }
    };
    window.addEventListener('resize', handleDeviceRotate, { passive: true });
    window.addEventListener('orientationchange', handleDeviceRotate, { passive: true });
  };
  initDraggableDial();
// --- Έλεγχος και Εμφάνιση Tooltip ΜΙΑ ΦΟΡΑ (Αφού ολοκληρωθεί τυχόν Intro) ---
const tooltip = el('fab-welcome-tooltip');
  const tooltipKey = 'has_seen_school_menu_tooltip';
  const hasSeenTip = () => { try { return Boolean(localStorage.getItem(tooltipKey)); } catch (e) { return true; } };
  const markSeenTip = () => { try { localStorage.setItem(tooltipKey, 'true'); } catch (e) {} };

  if (tooltip && !hasSeenTip()) {
    runAfterIntro(() => {
      if (hasSeenTip()) return;
      wakeMobileFab?.();

      setTimeout(() => {
        if (!DOM.speedDialMenu?.classList.contains('is-open') && !hasSeenTip()) {
          wakeMobileFab?.();
          tooltip.classList.add('show-tooltip');
          markSeenTip();
        }
      }, 2000);

      setTimeout(() => {
        tooltip.classList.remove('show-tooltip');
        markSeenTip();
      }, 12000);
    });
  }
// --- Χάρακας Ανάγνωσης (Mouse Tracker - Ενεργός ΜΟΝΟ όταν ανάβει ο Χάρακας) ---
  const rulerMask = document.getElementById('reading-ruler-mask');
  let tickingRuler = false;
  let rulerBound = false;

 const updateRuler = (e) => {
    if (rulerMask && !tickingRuler) {
      const y = e.touches ? e.touches[0].clientY : e.clientY;
      window.requestAnimationFrame(() => {
        rulerMask.style.transform = `translate3d(0, ${y}px, 0) translateY(-50%)`;
        tickingRuler = false;
      });
      tickingRuler = true;
    }
  };
  syncRulerListeners = () => {
    const shouldBind = Boolean(rulerMask && DOM.html.classList.contains('a11y-ruler'));
    if (shouldBind === rulerBound) return;
    rulerBound = shouldBind;
    if (shouldBind) {
      document.addEventListener('mousemove', updateRuler, { passive: true });
      document.addEventListener('touchmove', updateRuler, { passive: true });
    } else {
      document.removeEventListener('mousemove', updateRuler);
      document.removeEventListener('touchmove', updateRuler);
    }
  };
  syncRulerListeners();

// ==========================================
  // ΕΞΥΠΝΟ ΛΕΞΙΚΟ (WIKIPEDIA API & SMART SELECTION)
  // ==========================================
  let glossaryTooltip = document.getElementById('smart-glossary-tooltip');
  
  // ΠΡΟΣΘΗΚΗ: Δυναμική δημιουργία του δοχείου αν λείπει από το HTML, αποτρέποντας το "σκάσιμο" της Javascript
  if (!glossaryTooltip) {
      glossaryTooltip = document.createElement('div');
      glossaryTooltip.id = 'smart-glossary-tooltip';
      document.body.appendChild(glossaryTooltip);
  }
  
  // ΦΙΛΤΡΟ ΑΚΑΤΑΛΛΗΛΩΝ ΛΕΞΕΩΝ (Μαύρη Λίστα - Ελέγχει ΜΟΝΟ τη Βικιπαίδεια)
  const forbiddenWords = [
   // --- 1. ΤΗΛΕΟΠΤΙΚΑ ΚΑΝΑΛΙΑ & REALITY SHOWS ---
    "mega", "ant1", "skai", "alphatv", "starchannel", "opentv",
    "survivor", "masterchef", "gntm", "my style rocks", "power of love",
    "big brother", "the bachelor", "shopping star", "first dates",

    // --- 2. POP CULTURE, SOCIAL MEDIA & TRAPPERS (Αποσπούν την προσοχή) ---
    "tiktok", "instagram", "facebook", "trapper", "τραπερ",
    "snik", "σνικ", "light", "λαιτ", "trannos", "τραννος", "fy", 
    "ιλουμινατι", "μασον",

    // --- 4. ΒΙΑ, ΕΓΚΛΗΜΑ, ΟΥΣΙΕΣ & ΤΖΟΓΟΣ (Ρίζες) ---
    "ναρκωτικ", "κοκαι", "ηρωιν", "χασισ", "μαριχουαν",
    "αυτοκτον", // πιάνει: αυτοκτονία
    "δολοφον",  // πιάνει: δολοφόνος
    

    // --- 5. ΕΝΗΛΙΚΟ / ΣΕΞΟΥΑΛΙΚΟ ΠΕΡΙΕΧΟΜΕΝΟ & ΚΑΤΑΧΡΗΣΕΙΣ (Ρίζες) ---
   "πορνο", "πορνε", "πορνη",     // πιάνει: πορνό, πορνογραφία
    "ερωτικ",   // πιάνει: ερωτικός (μπλοκάρει "ερωτικές ταινίες" κλπ)

    "στριπτ",   // πιάνει: στριπτίζ
    "εσκορτ",   // πιάνει: escort
  ];

  // Βοηθητική: Αφαιρεί τόνους για σωστότερο έλεγχο
  const removeAccents = (str) => {
    return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  };

 const closeGlossary = () => {
    if (glossaryTooltip) glossaryTooltip.classList.remove('is-visible');
    currentWordRequested = ''; // ΠΡΟΣΘΗΚΗ: Καθαρισμός της μνήμης ώστε να ακυρωθούν οι καθυστερημένες αναζητήσεις (fetch)
  };

 // Βοηθητική: Ελέγχει αν το κείμενο που έστειλε η Βικιπαίδεια είναι καθαρό
  const textIsSafe = (text) => {
    if (!text) return true;
    const cleanText = removeAccents(text.toLowerCase());
    return !forbiddenWords.some(badWord => {
      // Χρήση ορίων λέξης (\b) για λατινικούς όρους ώστε να μην μπλοκάρονται π.χ. τα "Megabyte"
      if (/^[a-z]+$/.test(badWord)) {
        return new RegExp(`\\b${badWord}\\b`, 'i').test(cleanText);
      }
      return cleanText.includes(badWord);
    });
  };

let currentWordRequested = '';
  let glossaryTimeout; // ΠΡΟΣΘΗΚΗ: Κεντρική μεταβλητή για το χρονόμετρο

  const fetchDefinition = async (word, x, y) => {
    clearTimeout(glossaryTimeout); // ΠΡΟΣΘΗΚΗ: Ακύρωση του κλεισίματος από προηγούμενες αναζητήσεις

    // ΔΙΟΡΘΩΣΗ 6: Καταγράφουμε ποια λέξη ζήτησε ο χρήστης ΤΩΡΑ
    currentWordRequested = word;

    // Έλεγχος οθόνης αφής (για να πάει 70px πιο πάνω)
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    const offset = isTouch ? 70 : 10;

 // ΝΕΟΣ ΜΗΧΑΝΙΣΜΟΣ: Ενημερώνει το κείμενο ΚΑΙ υπολογίζει τα όρια της οθόνης
    const updateTooltip = (htmlContent) => {
      glossaryTooltip.innerHTML = htmlContent;
      glossaryTooltip.classList.add('is-visible');

      // 1. Μετράει πόσο χώρο πιάνει το συννεφάκι
      const tWidth = glossaryTooltip.offsetWidth;
      const minX = (tWidth / 2) + 15; 
      const maxX = window.innerWidth - (tWidth / 2) - 15;
      
      const safeX = Math.max(minX, Math.min(x, maxX));

      glossaryTooltip.style.left = `${safeX}px`;
      glossaryTooltip.style.top = `${y - offset}px`; 
      glossaryTooltip.style.transform = `translate(-50%, -100%)`;
    };

    // Ξεκινάει δείχνοντας την αναζήτηση...
  // Μετατροπή ειδικών συμβόλων (όπως <, >) ώστε να μην εκληφθούν ως HTML κώδικας
    const safeWord = word.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    // Ξεκινάει δείχνοντας την αναζήτηση...
    updateTooltip(`<span class="glossary-loading">⏳ Ψάχνω για "${safeWord}"...</span>`);

    try {
      // 1η προσπάθεια: Ακριβής εύρεση
      const exactRes = await fetch(`https://el.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(word)}`);
      
      if (exactRes.ok) {
        const data = await exactRes.json();
        
        // ΔΙΟΡΘΩΣΗ 6: Αν εν τω μεταξύ μάρκαρε άλλη λέξη, ακυρώνουμε την 1η απάντηση
        if (currentWordRequested !== word) return;

       if (data.extract) {
          // ΔΙΟΡΘΩΣΗ: Προσθήκη προστασίας των συμβόλων ΚΑΙ στην πρώτη (βασική) απάντηση της Wikipedia
          const safeTitleExact = data.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
          const safeExtractExact = data.extract.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

          if (!textIsSafe(data.extract) || !textIsSafe(data.title)) {
             updateTooltip(`<span class="glossary-error">🛡️ Το περιεχόμενο αποκλείστηκε από το σχολικό φίλτρο.</span>`);
             glossaryTimeout = setTimeout(closeGlossary, 4000);
             return;
          }
          // Φορτώνει το κανονικό κείμενο και κεντράρει ξανά σωστά!
          updateTooltip(`<span class="glossary-title">${safeTitleExact}</span>${safeExtractExact}`);
          return;
        }
      }

      // 2η προσπάθεια: Αναζήτηση
      const searchRes = await fetch(`https://el.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(word)}&utf8=&format=json&origin=*`);
      const searchData = await searchRes.json();
      
      // ΔΙΟΡΘΩΣΗ 6: Αν εν τω μεταξύ μάρκαρε άλλη λέξη, ακυρώνουμε τη 2η απάντηση
      if (currentWordRequested !== word) return;

   if (searchData.query && searchData.query.search.length > 0) {
        const bestMatch = searchData.query.search[0];
        // ΑΣΦΑΛΗΣ ΜΕΘΟΔΟΣ: Χρήση DOMParser για να μην εκτελεστεί τυχόν κακόβουλος κώδικας (XSS)
        const parser = new DOMParser();
        const doc = parser.parseFromString(bestMatch.snippet, 'text/html');
        let cleanText = doc.body.textContent || doc.body.innerText || "";
        
        // ΔΙΟΡΘΩΣΗ: Επανα-μετατροπή των συμβόλων ΠΡΙΝ την εισαγωγή στο DOM για αποφυγή σφάλματος HTML/XSS
        cleanText = cleanText.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const safeTitle = bestMatch.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        
        if (!textIsSafe(cleanText) || !textIsSafe(bestMatch.title)) {
           updateTooltip(`<span class="glossary-error">🛡️ Το περιεχόμενο αποκλείστηκε από το σχολικό φίλτρο.</span>`);
           glossaryTimeout = setTimeout(closeGlossary, 4000);
           return;
        }

        updateTooltip(`<span class="glossary-title">${safeTitle}</span>${cleanText}...`);
  } else {
        updateTooltip(`<span class="glossary-error">❌ Δεν βρέθηκε εξήγηση για "${safeWord}".</span>`);
        glossaryTimeout = setTimeout(closeGlossary, 3000);
      }
    } catch (err) {
      // ΠΡΟΣΘΗΚΗ: Αν στο μεταξύ ο χρήστης ζήτησε άλλη λέξη, ακυρώνουμε το "ξεκάρφωτο" μήνυμα λάθους της προηγούμενης!
      if (currentWordRequested !== word) return;
      
      updateTooltip(`<span class="glossary-error">⚠️ Σφάλμα σύνδεσης.</span>`);
      glossaryTimeout = setTimeout(closeGlossary, 3000);
    }
  };

const handleSelection = () => {
    if (!document.documentElement.classList.contains('a11y-glossary')) return;

    const activeEl = document.activeElement;
    if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable)) return;

    const selection = window.getSelection();
    
    // ΔΙΟΡΘΩΣΗ: Αποτροπή αναζήτησης αν ο χρήστης μαρκάρει κείμενο ΜΕΣΑ στα λειτουργικά μενού του widget!
    if (selection.rangeCount > 0 && selection.anchorNode) {
      const targetNode = selection.anchorNode.nodeType === 3 ? selection.anchorNode.parentNode : selection.anchorNode;
      if (targetNode.closest && targetNode.closest('#smart-toc-wrapper, #a11y-menu, #search-pop, #contact-options, #mobile-speed-dial, #share-options, #lib-options')) return;
    }
    
    // Αποτροπή νέας αναζήτησης αν ο χρήστης μαρκάρει κείμενο ΜΕΣΑ στο ήδη ανοιχτό συννεφάκι!
    if (selection.rangeCount > 0 && glossaryTooltip && glossaryTooltip.contains(selection.anchorNode)) return;
 let word = selection.toString().trim();
    // ΠΡΟΣΘΗΚΗ: Συμπερίληψη των τυπογραφικών εισαγωγικών (“ ” ‘ ’)
    word = word.replace(/^[.,:;"'«»()!\?“”‘’]+|[.,:;"'«»()!\?“”‘’]+$/g, '');

if (word.length >= 3 && word.length <= 30 && word.split(/\s+/).length <= 2) {
      if (selection.rangeCount === 0) return; 
    const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      const x = rect.left + (rect.width / 2);
      const y = rect.top;

      fetchDefinition(word, x, y);
    } else if (word.length > 0) {
      // ΠΡΟΣΘΗΚΗ: Κλείσιμο του Λεξικού αν ο χρήστης διευρύνει την επιλογή του δημιουργώντας μεγάλη/άκυρη φράση (Ghost Tooltip Fix)
      closeGlossary();
    }
    // Η αποεπιλογή του κειμένου (word.length === 0) λόγω αγγίγματος ΜΕΣΑ στο συννεφάκι, 
    // συνεχίζει εσκεμμένα να ΜΗΝ προκαλεί βίαιο κλείσιμο!
  };

 // Η ΛΥΣΗ ΓΙΑ ΤΑ ΚΙΝΗΤΑ: Ακούμε την αλλαγή επιλογής μόνο όταν το Λεξικό είναι ενεργό!
  let selectionTimeout;
  document.addEventListener('selectionchange', () => {
    if (!DOM.html.classList.contains('a11y-glossary')) return;
    clearTimeout(selectionTimeout);
    selectionTimeout = setTimeout(handleSelection, 600); 
  });

 const handleCloseClick = (e) => {
    if (!glossaryTooltip || !glossaryTooltip.classList.contains('is-visible')) return;
    if (!glossaryTooltip.contains(e.target)) closeGlossary();
  };
  document.addEventListener('pointerdown', handleCloseClick, { passive: true });
const applySliderPatch = (forceResume = false) => {
    if (window.SliderManager) {
      // ΔΙΟΡΘΩΣΗ: Έλεγχος αν η συνάρτηση resume υπάρχει πραγματικά πριν πειραχτεί (αποφυγή TypeError)
      if (!window.SliderManager._a11yPatched && typeof window.SliderManager.resume === 'function') {
        const originalResume = window.SliderManager.resume;
        window.SliderManager.resume = function(force) {
          if (document.documentElement.classList.contains('a11y-no-animations')) return;
          originalResume.call(this, force);
        };
        window.SliderManager._a11yPatched = true;
      }
   // ΠΡΟΣΘΗΚΗ: Το resume() γίνεται ΜΟΝΟ αν το ζήτησε ρητά ο χρήστης. Αλλιώς ξεπαγώνει βίαια το Slider ενώ το παιδί το στοχεύει.
      if (document.documentElement.classList.contains('a11y-no-animations')) {
         // ΔΙΟΡΘΩΣΗ: Ασφαλής κλήση για να μην παγώσει όλη η σελίδα σε περίπτωση καθυστέρησης φόρτωσης του Slider
         if (typeof window.SliderManager.pause === 'function') window.SliderManager.pause();
      } else if (forceResume === true) {
         if (typeof window.SliderManager.resume === 'function') window.SliderManager.resume(true);
      }
    }
  };
const syncPopularSlidersAnim = () => {
    ['custom-post-slider-mobile', 'custom-post-slider-desktop'].forEach(id => {
      document.getElementById(id)?.dispatchEvent(new Event('a11y-anim-sync'));
    });
  };

  setTimeout(() => {
    applySliderPatch(false);
    if (document.documentElement.classList.contains('a11y-no-animations')) {
      syncPopularSlidersAnim();
      document.querySelectorAll('marquee').forEach(m => m.stop());
    }
  }, 1500);

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('#smart-btn-animations');
    if (btn) {
      setTimeout(() => {
        const isPaused = document.documentElement.classList.contains('a11y-no-animations');
        applySliderPatch(true);
        syncPopularSlidersAnim();
        document.querySelectorAll('marquee').forEach(m => {
          isPaused ? m.stop() : m.start();
        });
      }, 50);
    }
  });

 // ==========================================
  // ΝΕΟ: ΕΞΥΠΝΗ ΠΡΟΕΠΙΣΚΟΠΗΣΗ ΣΥΝΔΕΣΜΩΝ (Wikipedia Cards + Live Βιβλιοθήκη + Διαδραστικά)
  // ==========================================
const initLinkPreviews = () => {
    // 1. Λειτουργεί ΜΟΝΟ σε συσκευές με ποντίκι (Desktop/Laptop)
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    let previewBox = null;
    const ensurePreviewBox = () => {
      if (previewBox) return previewBox;
      if (!document.getElementById('smart-link-preview-styles')) {
        const slpStyle = document.createElement('style');
        slpStyle.id = 'smart-link-preview-styles';
        slpStyle.textContent = `
        #smart-link-preview {
          width: 325px !important;
          max-width: calc(100vw - 24px) !important;
          height: auto !important;
          min-height: 0 !important;
          max-height: none !important;
          padding: 0 !important;
          background: #ffffff !important;
          border-radius: 12px !important;
          box-shadow: 0 12px 30px rgba(15, 23, 42, 0.18), 0 2px 6px rgba(15, 23, 42, 0.08) !important;
          border: 1px solid rgba(15, 23, 42, 0.1) !important;
          overflow: hidden !important;
          box-sizing: border-box !important;
          pointer-events: none !important;
        }
        .slp-media {
          width: 100%;
          height: 155px;
          background: #f1f5f9;
          overflow: hidden;
          border-bottom: 1px solid rgba(15, 23, 42, 0.06);
        }
        .slp-media img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center top;
          display: block;
        }
        /* Ειδική βιτρίνα 4 εξωφύλλων για τη Βιβλιοθήκη */
        .slp-shelf {
          display: flex;
          justify-content: center;
          align-items: flex-end;
          gap: 10px;
          padding: 16px 14px 10px;
          background: linear-gradient(180deg, #faf5eb 0%, #efe4d2 100%);
          border-bottom: 6px solid #7c4d2b;
          box-shadow: inset 0 -4px 8px rgba(0, 0, 0, 0.08);
        }
        .slp-shelf img {
          width: 58px;
          height: 82px;
          object-fit: cover;
          border-radius: 3px 6px 6px 3px;
          border-left: 3px solid #d6c7b2;
          box-shadow: -3px 4px 8px rgba(0, 0, 0, 0.28);
          background: #fff;
          display: block;
        }
        /* Ειδική βιτρίνα Μεμονωμένου Βιβλίου (?book=...) */
        .slp-book-showcase {
          display: flex;
          justify-content: center;
          align-items: center;
          height: 165px;
          padding: 12px;
          background: linear-gradient(135deg, #efe6d5 0%, #e0f2fe 100%);
          border-bottom: 1px solid rgba(15, 23, 42, 0.08);
          box-sizing: border-box;
        }
        .slp-book-showcase img {
          height: 140px;
          width: auto;
          max-width: 80%;
          object-fit: contain;
          border-radius: 3px 8px 8px 3px;
          box-shadow: -4px 6px 14px rgba(0, 0, 0, 0.28);
          background: #fff;
        }
        .slp-body {
          padding: 12px 14px;
          text-align: left;
        }
        .slp-badge {
          display: inline-block;
          margin-bottom: 5px;
          padding: 2px 8px;
          font-size: 11px;
          font-weight: 700;
          border-radius: 999px;
          background: #eef2ff;
          color: #4338ca;
        }
        .slp-title {
          margin: 0 0 6px 0 !important;
          font-size: 14.5px !important;
          font-weight: 700 !important;
          line-height: 1.35 !important;
          color: #0f172a !important;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .slp-excerpt {
          margin: 0 !important;
          font-size: 13px !important;
          line-height: 1.45 !important;
          color: #475569 !important;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .slp-status {
          padding: 12px 14px;
          font-size: 13px;
          color: #64748b;
          text-align: center;
        }
    `;
        document.head.appendChild(slpStyle);
      }
      previewBox = document.createElement('div');
      previewBox.id = 'smart-link-preview';
      document.body.appendChild(previewBox);
      return previewBox;
    };

    const LIB_JSON_URL = "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/vivliothiki2.json";
    let libBooksMemory = null;

    const previewCache = new Map();
    let hoverTimer;
    let hidePreviewTimer;
    let currentLink = null;
    let activeController = null;

    const escapeHtml = (str) => (str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    const createLibSlug = (text) => String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\p{L}0-9]+/gu, '-')
      .replace(/(^-|-$)+/g, '');

   const getLibraryBooks = async () => {
      if (libBooksMemory) return libBooksMemory;
      try {
        const data = await SharedBlogData.getBooksJson();
        if (Array.isArray(data)) {
          libBooksMemory = data.filter(b => b && b.title && b.book_url);
          return libBooksMemory;
        }
      } catch (e) {}
      return null;
    };

  const positionBox = (linkEl) => {
      if (!linkEl || !previewBox) return;
      const rect = linkEl.getBoundingClientRect();
      const boxW = previewBox.offsetWidth || 325;
      const boxH = previewBox.offsetHeight || 130;

      let leftPos = rect.left + window.scrollX;
      if (rect.left + boxW + 20 > window.innerWidth) {
        leftPos = window.scrollX + window.innerWidth - boxW - 20;
      }
      leftPos = Math.max(window.scrollX + 10, leftPos);

      let topPos = rect.bottom + window.scrollY + 10;
      if (rect.bottom + boxH + 20 > window.innerHeight) {
        topPos = rect.top + window.scrollY - boxH - 10;
      }
      topPos = Math.max(window.scrollY + 10, topPos);

      previewBox.style.left = `${leftPos}px`;
      previewBox.style.top = `${topPos}px`;
    };

    const extractPreviewData = async (htmlText, targetUrl, signal) => {
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlText, 'text/html');
      const u = new URL(targetUrl, window.location.origin);

      // 1. ΚΑΘΟΛΙΚΟΣ ΑΝΑΓΝΩΣΤΗΣ ΓΙΑ ΟΛΕΣ ΤΙΣ ΔΙΑΔΡΑΣΤΙΚΕΣ ΕΦΑΡΜΟΓΕΣ ([data-smart-preview])
      const customMeta = doc.querySelector('[data-smart-preview]');
      if (customMeta) {
        const fallbackTitle = doc.querySelector('.post-title, .entry-title')?.textContent.trim() || doc.title;
        return {
          title: customMeta.getAttribute('data-title') || fallbackTitle,
          image: customMeta.getAttribute('data-image') || '',
          badge: customMeta.getAttribute('data-badge') || '✨ Διαδραστική Εφαρμογή',
          excerpt: customMeta.getAttribute('data-desc') || 'Πατήστε για να ανοίξετε τη διαδραστική εφαρμογή.'
        };
      }

      // 2. ΖΩΝΤΑΝΗ ΠΡΟΕΠΙΣΚΟΠΗΣΗ ΓΙΑ ΤΗ ΨΗΦΙΑΚΗ ΒΙΒΛΙΟΘΗΚΗ & ΜΕΜΟΝΩΜΕΝΑ ΒΙΒΛΙΑ (?book=...)
      if (doc.getElementById('premium-lib-container')) {
        const books = await getLibraryBooks(signal);
        const bookSlug = u.searchParams.get('book');

        // 2α. Σύνδεσμος προς συγκεκριμένο βιβλίο (?book=...)
        if (bookSlug && books && books.length > 0) {
          const foundBook = books.find(b => createLibSlug(b.title) === bookSlug);
          if (foundBook) {
            return {
              title: foundBook.title,
              singleBookCover: foundBook.image_url || '',
              badge: '📖 Πρόταση Βιβλίου',
              excerpt: 'Πατήστε για να ανοίξετε απευθείας το παραμύθι στη Ψηφιακή Βιβλιοθήκη του σχολείου μας.'
            };
          }
        }

        // 2β. Σύνδεσμος προς την κεντρική Ψηφιακή Βιβλιοθήκη (4 εξώφυλλα + καταμέτρηση)
        const pageTitle = doc.querySelector('.post-title, .entry-title')?.textContent.trim() || 'Γωνιά Ανάγνωσης — Ψηφιακή Βιβλιοθήκη';
        if (books && books.length > 0) {
          const withCovers = books.filter(b => b.image_url && /^https?:\/\//i.test(b.image_url));
          const pool = [...withCovers];
          const shelfCovers = [];
          const pickCount = Math.min(4, pool.length);
          for (let i = 0; i < pickCount; i++) {
            const j = i + Math.floor(Math.random() * (pool.length - i));
            [pool[i], pool[j]] = [pool[j], pool[i]];
            shelfCovers.push(pool[i].image_url);
          }
          return {
            title: pageTitle,
            shelfCovers,
            badge: `📚 ${books.length} Παιδικά Βιβλία`,
            excerpt: 'Εξερευνήστε τη συλλογή παραμυθιών του σχολείου μας σε 5 μαγικά περιβάλλοντα ανάγνωσης.'
          };
        }

        return {
          title: pageTitle,
          image: '',
          badge: '📚 Ψηφιακή Βιβλιοθήκη',
          excerpt: 'Περιηγηθείτε στη συλλογή παιδικών βιβλίων και παραμυθιών του σχολείου μας σε 5 διαδραστικά περιβάλλοντα ανάγνωσης.'
        };
      }

      // 3. ΣΕΛΙΔΑ ΚΑΤΗΓΟΡΙΑΣ / ΕΤΙΚΕΤΑΣ (/search/label/...)
      const postBodies = doc.querySelectorAll('.post-body, .entry-content');
      if (u.pathname.includes('/search/label/') || postBodies.length > 1) {
        let labelName = '';
        if (u.pathname.includes('/search/label/')) {
          try {
            labelName = decodeURIComponent(u.pathname.split('/search/label/')[1] || '').replace(/\+/g, ' ');
          } catch (e) {}
        }
        const title = labelName ? `Κατηγορία: ${labelName}` : (doc.title || 'Αρχείο Άρθρων');
        const postTitles = Array.from(doc.querySelectorAll('.post-title, .entry-title'))
          .map(el => el.textContent.trim())
          .filter(Boolean)
          .slice(0, 3);

        const excerpt = postTitles.length > 0
          ? 'Περιλαμβάνει: • ' + postTitles.join(' • ')
          : 'Πατήστε για να δείτε όλες τις αναρτήσεις αυτής της ενότητας.';

        return { title, badge: '🏷️ Ενότητα Άρθρων', image: '', excerpt };
      }

      // 4. ΚΑΝΟΝΙΚΟ ΑΡΘΡΟ Ή ΣΤΑΤΙΚΗ ΣΕΛΙΔΑ
      const postBody = postBodies[0];
      const titleEl = doc.querySelector('.post-title, .entry-title, h1.post-title, h2.post-title, h3.post-title');
      let title = titleEl
        ? titleEl.textContent.trim()
        : (doc.querySelector('meta[property="og:title"]')?.getAttribute('content')?.trim() || doc.title.trim());

      let anchorSectionText = '';
      if (u.hash && u.hash.length > 1) {
        try {
          const targetId = decodeURIComponent(u.hash.substring(1));
          const headingEl = doc.getElementById(targetId);
          if (headingEl) {
            title = `${headingEl.textContent.trim()} — ${title}`;
            let next = headingEl.nextElementSibling;
            const chunks = [];
            while (next && !/^H[1-3]$/.test(next.tagName) && chunks.join(' ').length < 180) {
              chunks.push(next.textContent.trim());
              next = next.nextElementSibling;
            }
            anchorSectionText = chunks.join(' ');
          }
        } catch (e) {}
      }

      let image = '';
      if (postBody) {
        const imgs = Array.from(postBody.querySelectorAll('img'));
        const validImg = imgs.find(img => {
          const src = img.getAttribute('data-src') || img.getAttribute('src') || '';
          if (!src || src.startsWith('data:') || /emoji|icon|1x1|pixel/i.test(src)) return false;
          const w = parseInt(img.getAttribute('width') || '999', 10);
          const h = parseInt(img.getAttribute('height') || '999', 10);
          return w > 60 && h > 60;
        });

        if (validImg) {
          image = validImg.getAttribute('data-src') || validImg.getAttribute('src') || '';
        } else {
          const yt = postBody.querySelector('iframe[src*="youtube.com/embed/"], iframe[src*="youtube-nocookie.com/embed/"]');
          if (yt) {
            const m = yt.src.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
            if (m) image = `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`;
          }
        }
      }

      let rawText = anchorSectionText;
      if (!rawText && postBody) {
        const clone = postBody.cloneNode(true);
        clone.querySelectorAll('script, style, noscript, iframe, button, input, select, nav, aside, form, svg, canvas, .post-footer, [hidden], [style*="display: none"], [style*="display:none"]').forEach(n => n.remove());
        rawText = clone.textContent || '';
      }

      let excerpt = rawText.replace(/\s+/g, ' ').trim();
      if (excerpt.length > 165) {
        excerpt = excerpt.slice(0, 165).replace(/\s+\S*$/, '') + '…';
      }

      if (!excerpt) {
        if (postBody?.querySelector('iframe[src*="drive.google.com"], iframe[src*=".pdf"], embed, object')) {
          excerpt = '📄 Περιέχει ενσωματωμένο έγγραφο ή ανακοίνωση.';
        } else if (!image) {
          excerpt = 'Πατήστε για προβολή της σελίδας.';
        }
      }

      return { title: title || 'Προεπισκόπηση', image, excerpt };
    };

   // Αυτόματη μετατροπή βαριών εικόνων Blogger/Google σε ελαφριές μικρογραφίες (π.χ. w400)
    const toBloggerThumb = (rawUrl, width = 400) => {
      if (!rawUrl) return '';
      try {
        const u = new URL(rawUrl, window.location.origin);
        if (window.location.protocol === 'https:' && u.protocol === 'http:') {
          u.protocol = 'https:';
        }
        if (!/(^|\.)(blogspot\.com|blogger\.googleusercontent\.com|googleusercontent\.com|ggpht\.com)$/i.test(u.hostname)) {
          return u.toString();
        }
        if (/=([swh]\d+[^/]*|d)$/i.test(u.pathname)) {
          u.pathname = u.pathname.replace(/=([swh]\d+[^/]*|d)$/i, `=w${width}`);
          return u.toString();
        }
        if (/\/img\/a\/[^/=]+$/i.test(u.pathname)) {
          u.pathname = `${u.pathname}=w${width}`;
          return u.toString();
        }
        if (/\/([swh]\d+(?:-[A-Za-z0-9_]+)*)\/([^/]+)$/i.test(u.pathname)) {
          u.pathname = u.pathname.replace(/\/([swh]\d+(?:-[A-Za-z0-9_]+)*)\/([^/]+)$/i, `/w${width}/$2`);
          return u.toString();
        }
        return u.toString();
      } catch (e) {
        return rawUrl;
      }
    };

    const buildImgTag = (origUrl, width) => {
      const thumbUrl = toBloggerThumb(origUrl, width);
      const fbAttr = thumbUrl !== origUrl ? ` data-fallback="${escapeHtml(origUrl)}"` : '';
      return `<img src="${escapeHtml(thumbUrl)}"${fbAttr} alt="" decoding="async">`;
    };

  const renderCard = (data, linkEl) => {
      ensurePreviewBox();
      const safeTitle = escapeHtml(data.title);
      const safeExcerpt = escapeHtml(data.excerpt);
      const safeBadge = data.badge ? `<span class="slp-badge">${escapeHtml(data.badge)}</span>` : '';

      let topVisualHtml = '';

      if (Array.isArray(data.shelfCovers) && data.shelfCovers.length > 0) {
        const imgsHtml = data.shelfCovers
          .filter(u => /^(https?:)?\/\//i.test(u))
          .map(u => buildImgTag(u, 200))
          .join('');
        if (imgsHtml) topVisualHtml = `<div class="slp-shelf">${imgsHtml}</div>`;
      } else if (data.singleBookCover && /^(https?:)?\/\//i.test(data.singleBookCover)) {
        topVisualHtml = `<div class="slp-book-showcase">${buildImgTag(data.singleBookCover, 320)}</div>`;
      } else if (data.image && /^(https?:)?\/\//i.test(data.image)) {
        topVisualHtml = `<div class="slp-media">${buildImgTag(data.image, 400)}</div>`;
      }

      previewBox.innerHTML = `
        ${topVisualHtml}
        <div class="slp-body">
          ${safeBadge}
          <div class="slp-title">${safeTitle}</div>
          ${safeExcerpt ? `<p class="slp-excerpt">${safeExcerpt}</p>` : ''}
        </div>
      `;

      // Προστασία: Δοκιμάζει πρώτα το αρχικό URL αν αποτύχει η μικρογραφία, αλλιώς αφαιρεί την εικόνα
      previewBox.querySelectorAll('img').forEach(imgEl => {
        imgEl.addEventListener('error', () => {
          if (imgEl.dataset.fallback) {
            const fb = imgEl.dataset.fallback;
            delete imgEl.dataset.fallback;
            imgEl.src = fb;
            return;
          }
          const parent = imgEl.parentElement;
          imgEl.remove();
          if (parent && parent.children.length === 0) parent.remove();
          if (currentLink === linkEl) positionBox(linkEl);
        });
      });

    positionBox(linkEl);
      previewBox.classList.add('is-visible');
      bindSlpScroll(true);
    };

    let slpScrollBound = false;
    const hidePreview = () => {
      clearTimeout(hoverTimer);
      clearTimeout(hidePreviewTimer);
    if (activeController) {
        activeController.abort();
        activeController = null;
      }
      if (previewBox) previewBox.classList.remove('is-visible');
      bindSlpScroll(false);
    };
    function bindSlpScroll(active) {
      if (active === slpScrollBound) return;
      slpScrollBound = active;
      window[active ? 'addEventListener' : 'removeEventListener']('scroll', hidePreview, { passive: true });
    }

    document.addEventListener('mouseover', (e) => {
      const link = e.target.closest('.post-body a, .entry-content a');
      if (!link) return;
      // Εξαίρεση της Βιβλιοθήκης και κάθε μελλοντικής εφαρμογής με [data-no-preview]
      if (link.closest('#lib-sanctuary-bar, #premium-lib-container, #lib-app-rail, [data-no-preview]')) return;
      if (e.relatedTarget && link.contains(e.relatedTarget)) return;

      const url = link.href;
      if (typeof url !== 'string' || !url) return;

      let isSamePageAnchor = false;
      try {
        const cUrl = new URL(window.location.href);
        const lUrl = new URL(url);
        isSamePageAnchor = cUrl.pathname === lUrl.pathname && cUrl.search === lUrl.search && cUrl.origin === lUrl.origin;
      } catch (err) {
        isSamePageAnchor = url.split('#')[0].split('?')[0] === window.location.href.split('#')[0].split('?')[0];
      }

      const isOnlyImage = link.children.length > 0 && link.textContent.trim() === '';

      if (
        link.hostname !== window.location.hostname ||
        isSamePageAnchor ||
        isOnlyImage ||
        url.match(/\.(jpeg|jpg|gif|png|webp|svg|pdf|zip|rar|doc|docx|xls|xlsx|ppt|pptx|mp3|mp4)(?:[\?#].*)?$/i)
      ) {
        return;
      }

      if (currentLink && currentLink !== link) {
        hidePreview();
      }

      currentLink = link;
      clearTimeout(hoverTimer);
      clearTimeout(hidePreviewTimer);

      hoverTimer = setTimeout(async () => {
        if (currentLink !== link) return;

        if (previewCache.has(url)) {
          renderCard(previewCache.get(url), link);
          return;
        }

    ensurePreviewBox();
        previewBox.innerHTML = `<div class="slp-status">⏳ Φόρτωση προεπισκόπησης...</div>`;
        positionBox(link);
        previewBox.classList.add('is-visible');
        bindSlpScroll(true);

     try {
          if (activeController) activeController.abort();
          activeController = window._trackBgCtrl(new AbortController());

          const fetchUrl = new URL(url, window.location.origin);
          if (window.location.protocol === 'https:' && fetchUrl.protocol === 'http:') {
            fetchUrl.protocol = 'https:';
          }

          const res = await fetch(fetchUrl.toString(), { signal: activeController.signal });
          if (!res.ok) throw new Error('Fetch failed');

          const htmlText = await res.text();
          if (currentLink !== link) return;

          const data = await extractPreviewData(htmlText, url, activeController.signal);
          if (currentLink !== link) return;

          previewCache.set(url, data);
          renderCard(data, link);
        } catch (err) {
          if (err.name !== 'AbortError' && previewBox) {
            previewBox.classList.remove('is-visible');
          }
        }
      }, 500);
    });

    document.addEventListener('click', (e) => {
      if (e.target.closest('.post-body a, .entry-content a')) hidePreview();
    }, { passive: true });

    document.addEventListener('mouseout', (e) => {
      const link = e.target.closest('.post-body a, .entry-content a');
      if (!link) return;
      if (e.relatedTarget && link.contains(e.relatedTarget)) return;

      clearTimeout(hoverTimer);
      hidePreviewTimer = setTimeout(() => {
        currentLink = null;
        hidePreview();
      }, 150);
    });
  };

  initLinkPreviews();
  // ΝΕΟ: ΕΞΥΠΝΟΣ ΔΥΝΑΜΙΚΟΣ ΧΑΡΤΗΣ ΑΡΘΡΟΥ (Auto-ToC με ScrollSpy)
  // ==========================================
const initAutoToC = () => {
    if (!window.location.pathname.endsWith('.html')) return;
    // ΕΞΑΙΡΕΣΕΙΣ: Σελίδες στις οποίες ΔΕΝ θα εμφανίζονται τα Περιεχόμενα
    const excludedPages = [
      '/p/blog-page_93.html',
      // Πρόσθεσε εδώ και άλλες σελίδες, μία σε κάθε γραμμή, π.χ.:
      // '/p/blog-page_12.html',
      // '/2026/05/kapoio-arthro.html',
    ];
    let currentUrl = window.location.href;
    try { currentUrl = decodeURIComponent(currentUrl); } catch (e) {}
    if (excludedPages.some(page => currentUrl.includes(page))) return;

    // ΠΡΟΣΘΗΚΗ: Αποτροπή δημιουργίας Χάρτη αν υπάρχουν πολλαπλά άρθρα (π.χ. στην Αρχική Σελίδα ή στις Ετικέτες)
    if (document.querySelectorAll('.post-body, .entry-content').length > 1) return;

    // 1. Βρίσκουμε το κυρίως άρθρο (Το .post-body στον Blogger)
    const article = document.querySelector('.post-body, .entry-content');
    if (!article) return;
  const rawHeadings = Array.from(article.querySelectorAll('h2, h3'));
    
    // Αφαιρέθηκε ο περιορισμός "offsetParent !== null". Επιτρέπει στο widget να εντοπίζει τίτλους 
    // ακόμα κι αν το Blogger template καθυστερεί να δομήσει το layout ή αν υπάρχουν "Διαβάστε Περισσότερα".
    const headings = rawHeadings.filter(h => h.textContent.trim().length > 1);
    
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

const initInstantSearch = () => {
    const INPUT_SEL = 'input[type="search"], input[type="text"], input:not([type="hidden"]):not([type="submit"]):not([type="button"])';
    const sPop = DOM.sPop || el('search-pop');
    const rawTargets = [];

    const bindUnifiedSearchUI = (hostRoot, formEl, fInput, isPopup) => {
      if (formEl.dataset.unifiedBound) return;
      formEl.dataset.unifiedBound = '1';
      const initMode = formEl.dataset.searchMode || 'blog';
      formEl.dataset.searchMode = initMode;
      hostRoot.dataset.searchMode = initMode;

      const iconEl = formEl.querySelector('.wiki-search-icon');
      const subBtn = formEl.querySelector('.wiki-search-btn');

      let shell = isPopup ? hostRoot : formEl.closest('.uni-search-card');
      if (isPopup) hostRoot.classList.add('uni-search-card');
      let tabs = shell?.querySelector('.uni-search-tabs');
      if (!shell || !tabs) {
        if (!isPopup) {
          shell = document.createElement('div');
          shell.className = 'uni-search-card';
          formEl.parentNode.insertBefore(shell, formEl);
        }
        tabs = document.createElement('div');
        tabs.className = 'uni-search-tabs';
        tabs.innerHTML =
          '<button type="button" class="uni-search-tab is-active" data-smode="blog">🏫 Στο Σχολείο</button>' +
          '<button type="button" class="uni-search-tab" data-smode="wiki">🌐 Στη Wikipedia</button>';
        shell.insertBefore(tabs, formEl);
        if (!isPopup) shell.appendChild(formEl);
      }

      let clearBtn = formEl.querySelector('.wiki-clear-btn');
      if (!clearBtn) {
        clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'wiki-clear-btn';
        clearBtn.setAttribute('aria-label', 'Καθαρισμός αναζήτησης');
        clearBtn.title = 'Καθαρισμός';
        clearBtn.textContent = '✕';
        fInput.after(clearBtn);
      }
      clearBtn.hidden = !fInput.value;

      const syncClearBtn = () => { clearBtn.hidden = fInput.value.length === 0; };
      fInput.addEventListener('input', syncClearBtn, { passive: true });
      fInput.addEventListener('focus', syncClearBtn, { passive: true });

      clearBtn.addEventListener('mousedown', (e) => e.preventDefault());
      clearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        fInput.value = '';
        clearBtn.hidden = true;
        hostRoot._sisApi?.close();
        if (isPopup) fInput.dispatchEvent(new Event('input', { bubbles: true }));
        fInput.focus({ preventScroll: true });
      });

      fInput.setAttribute('placeholder', 'Αναζήτηση στο σχολείο...');

      tabs.addEventListener('click', (e) => {
        e.stopPropagation();
        const btn = e.target.closest('.uni-search-tab');
        if (!btn) return;
        const mode = btn.dataset.smode === 'wiki' ? 'wiki' : 'blog';
        if (hostRoot.dataset.searchMode === mode) return;
        hostRoot.dataset.searchMode = mode;
        formEl.dataset.searchMode = mode;

        tabs.querySelectorAll('.uni-search-tab').forEach(b => b.classList.toggle('is-active', b === btn));
        if (mode === 'wiki') {
          hostRoot._sisApi?.close();
          formEl.setAttribute('action', 'https://el.wikipedia.org/w/index.php');
          formEl.setAttribute('target', '_blank');
          fInput.setAttribute('name', 'search');
          fInput.setAttribute('placeholder', 'Αναζήτηση στη Wikipedia...');
          if (iconEl) iconEl.textContent = '🌐';
          if (subBtn) subBtn.textContent = 'Ψάξε';
        } else {
          formEl.setAttribute('action', '/search');
          formEl.removeAttribute('target');
          fInput.setAttribute('name', 'q');
          fInput.setAttribute('placeholder', 'Αναζήτηση στο σχολείο...');
          if (iconEl) iconEl.textContent = '🔍';
          if (subBtn) subBtn.textContent = 'Αναζήτηση';
          if (fInput.value.trim().length >= 2) {
            window._ensureInstantSearch?.();
            if (isPopup) hostRoot._sisApi?.refresh?.();
            else hostRoot._sisApi?.openInline?.();
          }
        }
        syncClearBtn();
        if (!window.matchMedia('(pointer: coarse)').matches) fInput.focus({ preventScroll: true });
      });
    };

    if (sPop) {
      let popForm = sPop.querySelector('form');
      if (popForm && !popForm.classList.contains('wiki-glass-search')) {
        popForm.className = 'wiki-glass-search';
        popForm.setAttribute('action', '/search');
        popForm.removeAttribute('style');
        popForm.innerHTML =
          '<span class="wiki-search-icon">🔍</span>' +
          '<input type="text" name="q" class="wiki-search-input" placeholder="Αναζήτηση στο σχολείο..." required="required" autocomplete="off" spellcheck="false"/>' +
          '<button type="button" class="wiki-clear-btn" aria-label="Καθαρισμός αναζήτησης" title="Καθαρισμός" hidden="hidden">✕</button>' +
          '<button type="submit" class="wiki-search-btn">Αναζήτηση</button>';
      }
      const popInput = sPop.querySelector(INPUT_SEL);
      if (popForm && popInput) {
        bindUnifiedSearchUI(sPop, popForm, popInput, true);
        rawTargets.push({ rootEl: sPop, inputEl: popInput, isPopup: true });
      }
    }

    document.querySelectorAll('form.wiki-glass-search').forEach(formEl => {
      if (sPop && sPop.contains(formEl)) return;
      const actionUrl = (formEl.getAttribute('action') || '').toLowerCase();
      if (actionUrl.includes('wikipedia.org') || (actionUrl.startsWith('http') && !actionUrl.includes(window.location.hostname))) return;
      const fInput = formEl.querySelector(INPUT_SEL);
      if (!fInput) return;
      bindUnifiedSearchUI(formEl, formEl, fInput, false);
      rawTargets.push({ rootEl: formEl, inputEl: fInput, isPopup: false });
    });

  if (!rawTargets.length) return;

    let sisBooted = false;
    let openModalApi = null;
    const bootInstantSearchCore = () => {
      if (sisBooted) return;
      sisBooted = true;

    if (!document.getElementById('smart-instant-search-styles')) {
      const sisStyle = document.createElement('style');
      sisStyle.id = 'smart-instant-search-styles';
      sisStyle.textContent = `
        #search-pop.is-open {
          overflow: visible !important;
        }
        #search-pop:not(.is-open) .sis-results-box {
          display: none !important;
          pointer-events: none !important;
        }
        .sis-results-box {
          display: none;
          position: absolute;
          top: calc(100% + 8px);
          left: 0;
          z-index: 99999;
          background: #ffffff !important;
          border-radius: 12px !important;
          box-shadow: 0 14px 34px rgba(15, 23, 42, 0.22), 0 2px 8px rgba(15, 23, 42, 0.1) !important;
          border: 1px solid rgba(15, 23, 42, 0.12) !important;
          overflow-x: hidden !important;
          overflow-y: auto !important;
          -webkit-overflow-scrolling: touch;
          overscroll-behavior: contain;
          box-sizing: border-box !important;
          text-align: left !important;
          padding: 6px !important;
        }
        .sis-results-box.sis-inline-results {
          position: absolute !important;
          margin: 0 !important;
        }
        .sis-results-box.is-visible {
          display: block !important;
        }
        .sis-results-box a.sis-item {
          display: flex !important;
          align-items: center !important;
          justify-content: space-between !important;
          gap: 10px !important;
          padding: 9px 10px !important;
          margin: 0 !important;
          border-radius: 8px !important;
          text-decoration: none !important;
          background: transparent !important;
          border: none !important;
          transition: background 0.15s ease !important;
          box-sizing: border-box !important;
          width: 100% !important;
        }
        .sis-results-box a.sis-item:hover,
        .sis-results-box a.sis-item.is-active {
          background: #f1f5f9 !important;
        }
        .sis-results-box .sis-title {
          flex: 1 1 auto !important;
          min-width: 0 !important;
          font-size: 13.5px !important;
          font-weight: 600 !important;
          line-height: 1.35 !important;
          color: #0f172a !important;
          display: -webkit-box !important;
          -webkit-line-clamp: 2 !important;
          -webkit-box-orient: vertical !important;
          overflow: hidden !important;
          word-break: break-word !important;
        }
        .sis-results-box mark.sis-hl {
          background: #fef08a !important;
          color: #0f172a !important;
          padding: 0 2px !important;
          border-radius: 3px !important;
          font-weight: 700 !important;
        }
        .sis-results-box .sis-badge {
          flex: 0 0 auto !important;
          font-size: 11px !important;
          font-weight: 700 !important;
          padding: 3px 7px !important;
          border-radius: 999px !important;
          white-space: nowrap !important;
          line-height: 1.2 !important;
        }
        .sis-results-box .sis-badge-page {
          background: #eef2ff !important;
          color: #4338ca !important;
        }
        .sis-results-box .sis-badge-book {
          background: #fef3c7 !important;
          color: #b45309 !important;
        }
        .sis-results-box .sis-badge-post {
          background: #f1f5f9 !important;
          color: #475569 !important;
        }
        .sis-results-box button.sis-more {
          display: block !important;
          width: 100% !important;
          margin-top: 4px !important;
          padding: 9px 10px !important;
          border: none !important;
          border-top: 1px solid rgba(15, 23, 42, 0.08) !important;
          border-radius: 0 0 8px 8px !important;
          font-family: inherit !important;
          font-size: 12.5px !important;
          font-weight: 700 !important;
          color: #2563eb !important;
          text-align: center !important;
          background: transparent !important;
          cursor: pointer !important;
          box-sizing: border-box !important;
        }
        .sis-results-box button.sis-more:hover,
        .sis-results-box button.sis-more.is-active {
          background: #eff6ff !important;
        }
        .sis-results-box .sis-status {
          padding: 12px 10px !important;
          font-size: 13px !important;
          color: #64748b !important;
          text-align: center !important;
        }
       /* Αναδυόμενο Παράθυρο Όλων των Αποτελεσμάτων με Φίλτρα (0% Blur GPU κατά το άνοιγμα πληκτρολογίου) */
        #sis-modal-overlay {
          position: fixed !important;
          inset: 0 !important;
          z-index: 100050 !important;
          background: rgba(15, 23, 42, 0.68) !important;
          backdrop-filter: none !important;
          -webkit-backdrop-filter: none !important;
          display: none;
          align-items: flex-start;
          justify-content: center;
          padding: 5vh 14px 20px !important;
          box-sizing: border-box !important;
        }
        #sis-modal-overlay.is-open {
          display: flex !important;
        }
        #sis-modal-overlay .sis-modal-card {
          width: 100% !important;
          max-width: 650px !important;
          max-height: 86vh !important;
          max-height: 86dvh !important;
          background: #ffffff !important;
          border-radius: 16px !important;
          box-shadow: 0 24px 50px rgba(15, 23, 42, 0.3) !important;
          border: 1px solid rgba(15, 23, 42, 0.12) !important;
          display: flex !important;
          flex-direction: column !important;
          overflow: hidden !important;
          box-sizing: border-box !important;
          text-align: left !important;
        }
        #sis-modal-overlay .sis-modal-head {
          display: flex !important;
          align-items: center !important;
          gap: 10px !important;
          padding: 12px 14px !important;
          border-bottom: 1px solid rgba(15, 23, 42, 0.08) !important;
          background: #ffffff !important;
          flex-shrink: 0 !important;
        }
        #sis-modal-overlay .sis-modal-icon {
          font-size: 16px !important;
          flex: 0 0 auto !important;
          line-height: 1 !important;
        }
        #sis-modal-overlay input.sis-modal-input {
          flex: 1 1 auto !important;
          min-width: 0 !important;
          border: 1px solid #cbd5e1 !important;
          border-radius: 10px !important;
          padding: 8px 12px !important;
          font-family: inherit !important;
          font-size: 16px !important; /* 16px: Αποτρέπει το αυτόματο zoom στο iOS Safari */
          font-weight: 600 !important;
          color: #0f172a !important;
          background: #f8fafc !important;
          outline: none !important;
          box-sizing: border-box !important;
        }
        #sis-modal-overlay input.sis-modal-input:focus {
          border-color: #2563eb !important;
          background: #ffffff !important;
        }
        #sis-modal-overlay button.sis-modal-close {
          flex: 0 0 auto !important;
          width: 36px !important;
          height: 36px !important;
          border: none !important;
          border-radius: 50% !important;
          background: #f1f5f9 !important;
          color: #334155 !important;
          font-size: 22px !important;
          line-height: 1 !important;
          cursor: pointer !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          padding: 0 !important;
        }
        #sis-modal-overlay button.sis-modal-close:hover {
          background: #e2e8f0 !important;
          color: #0f172a !important;
        }
        #sis-modal-overlay .sis-modal-tabs {
          display: flex !important;
          align-items: center !important;
          gap: 6px !important;
          padding: 10px 14px !important;
          background: #f8fafc !important;
          border-bottom: 1px solid rgba(15, 23, 42, 0.08) !important;
          overflow-x: auto !important;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
          flex-shrink: 0 !important;
          user-select: none;
        }
        #sis-modal-overlay .sis-modal-tabs::-webkit-scrollbar {
          display: none;
        }
        #sis-modal-overlay button.sis-tab {
          flex: 0 0 auto !important;
          padding: 6px 12px !important;
          border-radius: 999px !important;
          border: 1px solid rgba(15, 23, 42, 0.12) !important;
          background: #ffffff !important;
          color: #475569 !important;
          font-family: inherit !important;
          font-size: 12.5px !important;
          font-weight: 700 !important;
          cursor: pointer !important;
          white-space: nowrap !important;
          transition: background 0.15s ease, color 0.15s ease !important;
        }
        #sis-modal-overlay button.sis-tab:hover {
          background: #f1f5f9 !important;
        }
        #sis-modal-overlay button.sis-tab.is-active {
          background: #2563eb !important;
          border-color: #2563eb !important;
          color: #ffffff !important;
        }
        #sis-modal-overlay .sis-modal-body {
          flex: 1 1 auto !important;
          overflow-y: auto !important;
          overflow-x: hidden !important;
          -webkit-overflow-scrolling: touch;
          overscroll-behavior: contain;
          padding: 8px 10px 12px !important;
        }
        #sis-modal-overlay a.sis-modal-item {
          display: flex !important;
          align-items: center !important;
          justify-content: space-between !important;
          gap: 12px !important;
          padding: 11px 12px !important;
          margin: 0 !important;
          border-radius: 10px !important;
          border-bottom: 1px solid rgba(15, 23, 42, 0.05) !important;
          text-decoration: none !important;
          background: transparent !important;
          box-sizing: border-box !important;
          width: 100% !important;
        }
       .sis-results-box a.sis-item,
        .sis-results-box button.sis-more,
        #sis-modal-overlay a.sis-modal-item,
        #sis-modal-overlay button.sis-tab,
        #sis-modal-overlay button.sis-modal-close,
        #sis-modal-overlay button.sis-modal-loadmore {
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }
        #sis-modal-overlay a.sis-modal-item:hover,
        #sis-modal-overlay a.sis-modal-item.is-active {
          background: #f1f5f9 !important;
        }
        #sis-modal-overlay .sis-modal-item .sis-title {
          flex: 1 1 auto !important;
          min-width: 0 !important;
          font-size: 14px !important;
          font-weight: 600 !important;
          line-height: 1.4 !important;
          color: #0f172a !important;
          word-break: break-word !important;
        }
        #sis-modal-overlay mark.sis-hl {
          background: #fef08a !important;
          color: #0f172a !important;
          padding: 0 2px !important;
          border-radius: 3px !important;
          font-weight: 700 !important;
        }
        #sis-modal-overlay .sis-badge {
          flex: 0 0 auto !important;
          font-size: 11px !important;
          font-weight: 700 !important;
          padding: 3px 8px !important;
          border-radius: 999px !important;
          white-space: nowrap !important;
          line-height: 1.2 !important;
        }
       #sis-modal-overlay .sis-badge-page { background: #eef2ff !important; color: #4338ca !important; }
        #sis-modal-overlay .sis-badge-book { background: #fef3c7 !important; color: #b45309 !important; }
        #sis-modal-overlay .sis-badge-post { background: #f1f5f9 !important; color: #475569 !important; }
        .sis-results-box .sis-badge-parent,
        #sis-modal-overlay .sis-badge-parent { background: #dbeafe !important; color: #1d4ed8 !important; }
        #sis-modal-overlay .sis-modal-empty {
          padding: 28px 14px !important;
          text-align: center !important;
          font-size: 14px !important;
          color: #64748b !important;
        }
        #sis-modal-overlay button.sis-modal-loadmore {
          display: block !important;
          width: 100% !important;
          margin-top: 8px !important;
          padding: 10px 12px !important;
          border: 1px solid rgba(37, 99, 235, 0.25) !important;
          border-radius: 10px !important;
          background: #eff6ff !important;
          color: #1d4ed8 !important;
          font-family: inherit !important;
          font-size: 13px !important;
          font-weight: 700 !important;
          cursor: pointer !important;
        }
        @media (max-width: 600px) {
          #sis-modal-overlay { padding: 12px 10px !important; }
          #sis-modal-overlay .sis-modal-card {
            max-height: 90vh !important;
            max-height: 90dvh !important;
            border-radius: 14px !important;
          }
        }
        html body #search-pop.mobile-pos {
          max-width: calc(100vw - 32px) !important;
          box-sizing: border-box !important;
        }
        html body #search-pop.mobile-pos .wiki-search-input {
          min-width: 0 !important;
        }
        @media (min-width: 769px) and (max-width: 1024px) and (pointer: fine) {
          html body #search-pop.mobile-pos {
            bottom: 145px !important;
          }
        }
        @media (min-width: 768px) and (max-width: 1500px) and (pointer: coarse) {
          html body #search-pop.mobile-pos {
            bottom: 165px !important;
            transform: translateY(20px) !important;
          }
          html body #search-pop.mobile-pos.is-open {
            transform: translateY(0) !important;
          }
        }
        @media screen and (min-width: 900px) and (max-width: 1500px) and (pointer: coarse) and (orientation: portrait) {
          .sis-results-box .sis-title { font-size: 17px !important; }
          .sis-results-box .sis-badge { font-size: 13px !important; }
          .sis-results-box button.sis-more, .sis-results-box .sis-status { font-size: 15px !important; }
          #sis-modal-overlay .sis-modal-item .sis-title { font-size: 17px !important; }
          #sis-modal-overlay .sis-badge { font-size: 13px !important; }
          #sis-modal-overlay button.sis-tab { font-size: 14.5px !important; padding: 8px 14px !important; }
        }
       html.sis-modal-lock, body.sis-modal-lock {
          overflow: hidden !important;
        }
        @media print {
          #smart-instant-results, .sis-results-box, #sis-modal-overlay { display: none !important; }
        }
      `;
      document.head.appendChild(sisStyle);
    }

    const searchInstances = [];
    const refreshActiveSearches = () => {
      searchInstances.forEach(inst => inst.refresh());
    };

  const CACHE_KEY = 'smart_blog_search_v4';
    try {
      localStorage.removeItem('smart_blog_search_v1');
      localStorage.removeItem('smart_blog_search_v2');
      localStorage.removeItem('smart_blog_search_v3');
    } catch (e) {}
   const LIB_JSON_URL = 'https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/vivliothiki2.json';
    const FRESH_CHECK_MS = 5 * 60 * 1000;
    const BATCH_SIZE = 150;
    const MAX_POSTS_CAP = 2500;
    const MAX_SHOW = 6;
    const MONTHS_EL = ['Ιαν', 'Φεβ', 'Μαρ', 'Απρ', 'Μαΐ', 'Ιουν', 'Ιουλ', 'Αυγ', 'Σεπ', 'Οκτ', 'Νοέ', 'Δεκ'];

    let indexItems = [];
    let isIndexing = false;
    let loadPromise = null;
    let lastFreshCheck = 0;
    let cachedMetaMem = null;

    const escapeHtml = (str) => String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    const normGreek = (str) => (str
      ? String(str).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ')
      : '');

    // ΒΕΛΤΙΣΤΟΠΟΙΗΣΗ: Άμεση έξοδος σε κενά πεδία & εκτέλεση βαριού regex μόνο όταν όντως υπάρχει παύλα/απόστροφο
    const buildSearchable = (str) => {
      if (!str) return '';
      const g = normGreek(str);
      const fused = /[-'’ʼ‐‑‒–—]/.test(g)
        ? g.match(/[\p{L}\p{N}]+(?:[-'’ʼ‐‑‒–—][\p{L}\p{N}]+)+/gu)
        : null;
      const spaced = g.replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim();
      if (!fused) return spaced;
      const compactExtra = fused.map(w => w.replace(/[-'’ʼ‐‑‒–—]+/g, '')).join(' ');
      return `${spaced} ${compactExtra}`;
    };

    const createLibSlug = (text) => String(text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\p{L}0-9]+/gu, '-')
      .replace(/(^-|-$)+/g, '');

    const stripHtml = (raw) => {
      if (!raw) return '';
      return String(raw)
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/\s+/g, ' ')
        .trim();
    };

    const toRelativeHref = (rawUrl) => {
      if (!rawUrl) return '';
      try {
        const u = new URL(rawUrl, window.location.origin);
        u.searchParams.delete('m');
        return u.hostname === window.location.hostname
          ? (u.pathname + u.search + u.hash)
          : u.toString();
      } catch (e) {
        return rawUrl;
      }
    };

    const formatPostDate = (isoStr) => {
      if (!isoStr) return { badge: 'Άρθρο', day: 0 };
      const d = new Date(isoStr);
      if (isNaN(d.getTime())) return { badge: 'Άρθρο', day: 0 };
      return {
        badge: `${MONTHS_EL[d.getMonth()]} ${d.getFullYear()}`,
        day: Math.floor(d.getTime() / 86400000)
      };
    };

    const computeBooksSig = (booksArr) => {
      if (!Array.isArray(booksArr) || !booksArr.length) return '0';
      const valid = booksArr.filter(b => b && b.title && b.book_url);
      if (!valid.length) return '0';
      return `${valid.length}:${valid[0].title}:${valid[valid.length - 1].title}`;
    };

   // Αποθηκεύει μόνο μοναδικές, προ-κανονικοποιημένες λέξεις κειμένου (~45% οικονομία στο localStorage)
    const compactBodyWords = (rawStr, nTitle, nLabels) => {
      const s = buildSearchable(rawStr);
      if (!s) return '';
      const skip = new Set(`${nTitle} ${nLabels}`.split(' ').filter(Boolean));
      const uniq = new Set();
      const words = s.split(' ');
      for (let i = 0; i < words.length; i++) {
        if (words[i] && !skip.has(words[i])) uniq.add(words[i]);
      }
      return Array.from(uniq).join(' ');
    };

 // Tuple v3: [type, title, href, badge, nTitle, nLabels, nBody, day] — 0 διπλά rawTuple στη RAM
    const hydrateTuple = (t) => {
      const nTitle = t[4] || '';
      const nLabels = t[5] || '';
      const nBody = t[6] || '';
      return {
        type: t[0],
        title: t[1],
        href: t[2],
        badge: t[3],
        day: t[7] || 0,
        nTitle,
        nLabels,
        nAll: `${nTitle} ${nLabels} ${nBody}`.trim()
      };
    };
    const hydrateTuples = (tuples) => tuples.map(hydrateTuple);

    const yieldToMain = () => new Promise(resolve => setTimeout(resolve, 0));

    let pendingSearchCacheObj = null;
    const flushSearchCacheNow = () => {
      if (!pendingSearchCacheObj) return;
      const toSave = pendingSearchCacheObj;
      pendingSearchCacheObj = null;
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(toSave)); } catch (e) {}
    };
    window.addEventListener('pagehide', flushSearchCacheNow);

    const detectLibraryPageFallback = (pageTuples) => {
      if (document.getElementById('premium-lib-container')) {
        return window.location.pathname;
      }
      const matchPage = pageTuples.find(p => {
        const nt = p[4] || '';
        return nt.includes('βιβλιοθηκ') || nt.includes('γωνια αναγνωση') || nt.includes('library');
      });
      if (matchPage) {
        return matchPage[2].split('?')[0].split('#')[0];
      }
      const domLibLinks = Array.from(document.querySelectorAll('#lib-options a[href*="/p/"]'));
      const preferredDomLink = domLibLinks.find(a => {
        const txt = normGreek(`${a.textContent} ${a.getAttribute('href') || ''}`);
        return txt.includes('βιβλιοθηκ') || txt.includes('γωνια') || txt.includes('lib');
      }) || domLibLinks[0];

      return preferredDomLink?.href ? toRelativeHref(preferredDomLink.href).split('?')[0].split('#')[0] : '';
    };

  let buildPromise = null;

  const buildPostTuplesFromSummary = async (items, maybeYield) => {
      const postsMap = new Map();
      if (!Array.isArray(items)) return [];
      for (let i = 0; i < items.length; i++) {
        const tup = items[i];
        const rawTitle = tup[1] || '';
        const href = toRelativeHref(tup[2] || '');
        if (!rawTitle || !href || href === '#' || postsMap.has(href)) continue;
        const { badge, day } = formatPostDate(tup[0]);
        const nTitle = buildSearchable(rawTitle);
        const nLabels = buildSearchable((tup[4] || '').replace(/\|/g, ' '));
        const nBody = compactBodyWords(tup[5] || '', nTitle, nLabels);
        postsMap.set(href, [3, rawTitle, href, badge, nTitle, nLabels, nBody, day]);
        if ((i & 31) === 31) await maybeYield();
      }
      return Array.from(postsMap.values());
    };

  const buildParentPostTuples = (parentMap) => {
      if (!parentMap || typeof parentMap !== 'object') return [];
      const hasM1 = /(?:^|[?&])m=1(?:&|$)/.test(window.location.search);
      const homePrefix = hasM1 ? '/?m=1' : '/';
      const out = [];
      const keys = Object.keys(parentMap);
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        const p = parentMap[key];
        if (!p || typeof p !== 'object') continue;
        const cleanTitle = stripHtml(p.title || '').trim() || 'Άρθρο Γονέα';
        const href = `${homePrefix}#fb-post-${key}`;
        const day = p.timestamp ? Math.floor(Number(p.timestamp) / 86400000) : 0;
        const nTitle = buildSearchable(cleanTitle);
        const nLabels = buildSearchable(`η φωνη σου γονεισ ${stripHtml(p.author || '')}`);
        const cleanBody = stripHtml(String(p.content || '').replace(/\[READ_MORE\]/g, ' ')).slice(0, 800);
        const nBody = compactBodyWords(cleanBody, nTitle, nLabels);
        out.push([4, cleanTitle, href, '👨‍👩‍👧‍👦 Φωνή σου', nTitle, nLabels, nBody, day]);
      }
      return out;
    };

    window.addEventListener('sharedPostsUpdated', async (ev) => {
      if (!indexItems.length || isIndexing || !Array.isArray(ev.detail)) return;
      let sliceStart = performance.now();
      const maybeYield = async () => {
        if (performance.now() - sliceStart > 10) {
          await yieldToMain();
          sliceStart = performance.now();
        }
      };
      const postTuples = await buildPostTuplesFromSummary(ev.detail, maybeYield);
      const hydratedPosts = postTuples.map(hydrateTuple);
      indexItems = [...indexItems.filter(it => it.type !== 3), ...hydratedPosts];
      refreshActiveSearches();
    });

    const buildFullIndex = () => {
      if (buildPromise) return buildPromise;
      isIndexing = true;

      buildPromise = (async () => {
        try {
          const pagesTask = fetch(`/feeds/pages/summary?alt=json&max-results=150`)
            .then(r => (r.ok ? r.json().then(data => ({ ok: true, data })) : { ok: false, data: null }))
            .catch(() => ({ ok: false, data: null }));
          const booksTask = SharedBlogData.getBooksJson()
            .then(data => ({ ok: true, data }))
            .catch(() => ({ ok: false, data: null }));
        const postsTask = SharedBlogData.getAllPostsSummary()
            .then(items => ({ ok: true, items }))
            .catch(() => ({ ok: false, items: null }));
          const parentsTask = SharedBlogData.getApprovedParentPosts()
            .then(map => ({ ok: true, map }))
            .catch(() => ({ ok: false, map: null }));

          const [pagesRes, booksRes, postsRes, parentsRes] = await Promise.all([pagesTask, booksTask, postsTask, parentsTask]);

          if (!pagesRes.ok && !booksRes.ok && !postsRes.ok && indexItems.length > 0) {
            return;
          }

          let fallbackStored = [];
          if (!pagesRes.ok || !booksRes.ok) {
            try {
              const rawPrev = localStorage.getItem(CACHE_KEY);
              if (rawPrev) fallbackStored = JSON.parse(rawPrev)?.items || [];
            } catch (e) {}
          }

          let sliceStart = performance.now();
          const maybeYield = async () => {
            if (performance.now() - sliceStart > 10) {
              await yieldToMain();
              sliceStart = performance.now();
            }
          };

          let detectedLibPath = '';
          let pageTuples = [];
          const pagesUpdated = pagesRes.data?.feed?.updated?.$t || cachedMetaMem?.gUpd || '';

          if (pagesRes.ok) {
            const pEntries = pagesRes.data?.feed?.entry || [];
            for (let i = 0; i < pEntries.length; i++) {
              const entry = pEntries[i];
              const linkObj = Array.isArray(entry?.link) ? entry.link.find(l => l.rel === 'alternate') : null;
              const title = (entry?.title?.$t || '').trim();
              if (!linkObj?.href || !title) continue;
              const href = toRelativeHref(linkObj.href);
            const rawHtml = entry.content?.$t || entry.summary?.$t || '';
              if (!detectedLibPath && (href.includes('/p/blog-page_22.html') || rawHtml.includes('premium-lib-container') || rawHtml.includes('vivliothiki2.json'))) {
                detectedLibPath = href.split('?')[0].split('#')[0];
              }
              const nTitle = buildSearchable(title);
              const nBody = compactBodyWords(stripHtml(rawHtml).slice(0, 1200), nTitle, '');
              pageTuples.push([1, title, href, '📌 Σελίδα', nTitle, '', nBody, 0]);
              if ((i & 7) === 7) await maybeYield();
            }
          } else {
            pageTuples = fallbackStored.filter(t => t[0] === 1);
          }

          if (!detectedLibPath) {
            detectedLibPath = detectLibraryPageFallback(pageTuples);
          }

          let bookTuples = [];
          let booksSig = cachedMetaMem?.bSig || '0';
          if (booksRes.ok && Array.isArray(booksRes.data)) {
            booksSig = computeBooksSig(booksRes.data);
            for (let i = 0; i < booksRes.data.length; i++) {
              const b = booksRes.data[i];
              if (!b || !b.title || !b.book_url) continue;
              const title = String(b.title).trim();
              const slug = createLibSlug(title);
              const sep = detectedLibPath.includes('?') ? '&' : '?';
              const href = detectedLibPath ? `${detectedLibPath}${sep}book=${slug}` : b.book_url;
              const nTitle = buildSearchable(title);
              const nLabels = buildSearchable([b.author, b.category].filter(Boolean).join(' '));
              bookTuples.push([2, title, href, '📖 Βιβλίο', nTitle, nLabels, '', 0]);
              if ((i & 31) === 31) await maybeYield();
            }
          } else {
            bookTuples = fallbackStored.filter(t => t[0] === 2);
          }

       const postTuples = postsRes.ok
            ? await buildPostTuplesFromSummary(postsRes.items, maybeYield)
            : [];
          const parentTuples = parentsRes.ok ? buildParentPostTuples(parentsRes.map) : [];

          const staticTuples = [...pageTuples, ...bookTuples];
          const allTuples = [...staticTuples, ...parentTuples, ...postTuples];
          if (!allTuples.length && indexItems.length > 0) return;

          const hydrated = new Array(allTuples.length);
          for (let i = 0; i < allTuples.length; i++) {
            hydrated[i] = hydrateTuple(allTuples[i]);
            if ((i & 127) === 127) await maybeYield();
          }

          indexItems = hydrated;
          lastFreshCheck = Date.now();

          const isStaticComplete = pagesRes.ok && booksRes.ok;
          cachedMetaMem = {
            ts: isStaticComplete ? lastFreshCheck : 0,
            gUpd: pagesRes.ok ? pagesUpdated : '',
            bSig: booksRes.ok ? booksSig : '0'
          };

          if (staticTuples.length > 0) {
            pendingSearchCacheObj = {
              ...cachedMetaMem,
              items: staticTuples
            };
            const sched = window.requestIdleCallback
              ? (cb) => window.requestIdleCallback(cb, { timeout: 2200 })
              : (cb) => setTimeout(cb, 150);
            sched(flushSearchCacheNow);
          }
        } finally {
          isIndexing = false;
          buildPromise = null;
          refreshActiveSearches();
        }
      })();

      return buildPromise;
    };

    const checkFreshnessInBackground = async (meta) => {
      if (!meta || isIndexing || Date.now() - lastFreshCheck < FRESH_CHECK_MS) return;
      lastFreshCheck = Date.now();
      try {
        const ageHours = (Date.now() - (meta.ts || 0)) / 3600000;
        const gRes = await fetch('/feeds/pages/summary?alt=json&max-results=1').then(r => (r.ok ? r.json() : null)).catch(() => null);
        const latestPageUpd = gRes?.feed?.updated?.$t || '';

        if (!isIndexing && ((latestPageUpd && latestPageUpd !== meta.gUpd) || ageHours > 24)) {
          await buildFullIndex();
        }
      } catch (e) {}
    };

    const ensureIndexLoaded = () => {
      if (indexItems.length > 0) {
        if (cachedMetaMem && Date.now() - lastFreshCheck >= FRESH_CHECK_MS) {
          checkFreshnessInBackground(cachedMetaMem);
        }
        return Promise.resolve();
      }
      if (loadPromise) return loadPromise;

      loadPromise = (async () => {
        try {
          const raw = localStorage.getItem(CACHE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
              isIndexing = true;
              let sliceStart = performance.now();
              const maybeYield = async () => {
                if (performance.now() - sliceStart > 10) {
                  await yieldToMain();
                  sliceStart = performance.now();
                }
              };
            const [postSummary, parentMap] = await Promise.all([
                SharedBlogData.getAllPostsSummary().catch(() => []),
                SharedBlogData.getApprovedParentPosts().catch(() => null)
              ]);
              const postTuples = await buildPostTuplesFromSummary(postSummary, maybeYield);
              const parentTuples = buildParentPostTuples(parentMap);
              const combined = [...parsed.items, ...parentTuples, ...postTuples];
              const hydrated = new Array(combined.length);
              for (let i = 0; i < combined.length; i++) {
                hydrated[i] = hydrateTuple(combined[i]);
                if ((i & 127) === 127) await maybeYield();
              }
              indexItems = hydrated;
              lastFreshCheck = parsed.ts || 0;
              cachedMetaMem = {
                ts: parsed.ts || 0,
                gUpd: parsed.gUpd || '',
                bSig: parsed.bSig || '0'
              };
              isIndexing = false;
              refreshActiveSearches();
              checkFreshnessInBackground(cachedMetaMem);
              return;
            }
          }
        } catch (e) {
          isIndexing = false;
        }
        await buildFullIndex();
      })().finally(() => {
        loadPromise = null;
      });

      return loadPromise;
    };

   const highlightTitle = (title, tokens) => {
      const chars = Array.from(String(title || ''));
      if (!chars.length || !tokens.length) return escapeHtml(title);

      let normStr = '';
      const normToOrig = [];
      chars.forEach((ch, idx) => {
        const n = ch.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ');
        for (let k = 0; k < n.length; k++) {
          normStr += n[k];
          normToOrig.push(idx);
        }
      });

      // Συμπυκνωμένος χάρτης για φωτισμό όρων όπως "e-class" ακόμα κι αν ο χρήστης γράψει "eclass"
      let compactStr = '';
      const compactToOrig = [];
      for (let i = 0; i < normStr.length; i++) {
        const c = normStr[i];
        const isJoiner = /[-'’ʼ‐‑‒–—]/.test(c);
        if (isJoiner && i > 0 && i < normStr.length - 1 && /[\p{L}\p{N}]/u.test(normStr[i - 1]) && /[\p{L}\p{N}]/u.test(normStr[i + 1])) {
          continue;
        }
        compactStr += c;
        compactToOrig.push(normToOrig[i]);
      }

      const hit = new Uint8Array(chars.length);
      tokens.forEach(tok => {
        if (!tok) return;
        let from = 0;
        let matchedDirect = false;
        while (from <= normStr.length - tok.length) {
          const pos = normStr.indexOf(tok, from);
          if (pos === -1) break;
          const validSingle = tok.length > 1 || pos === 0 || !/[\p{L}\p{N}]/u.test(normStr[pos - 1]);
          if (validSingle) {
            matchedDirect = true;
            for (let p = pos; p < pos + tok.length; p++) {
              hit[normToOrig[p]] = 1;
            }
          }
          from = pos + 1;
        }

        if (!matchedDirect && tok.length >= 2) {
          let cFrom = 0;
          while (cFrom <= compactStr.length - tok.length) {
            const cPos = compactStr.indexOf(tok, cFrom);
            if (cPos === -1) break;
            const startOrig = compactToOrig[cPos];
            const endOrig = compactToOrig[cPos + tok.length - 1];
            for (let origIdx = startOrig; origIdx <= endOrig; origIdx++) {
              hit[origIdx] = 1;
            }
            cFrom = cPos + 1;
          }
        }
      });

      let out = '';
      let i = 0;
      while (i < chars.length) {
        const isHit = hit[i];
        let j = i + 1;
        while (j < chars.length && hit[j] === isHit) j++;
        const slice = escapeHtml(chars.slice(i, j).join(''));
        out += isHit ? `<mark class="sis-hl">${slice}</mark>` : slice;
        i = j;
      }
      return out;
    };

  // Εγγενής έλεγχος αρχής λέξης χωρίς regex (τα nTitle/nAll περιέχουν ήδη μόνο γράμματα, αριθμούς και μονά κενά)
    const hasWordStart = (haystack, needle) => (
      Boolean(haystack && needle) && (haystack.startsWith(needle) || haystack.includes(' ' + needle))
    );

    const matchToken = (haystack, tok) => (
      tok.length === 1 ? hasWordStart(haystack, tok) : haystack.includes(tok)
    );

  const getBadgeCls = (type) => (
      type === 1 ? 'sis-badge-page' : (type === 2 ? 'sis-badge-book' : (type === 4 ? 'sis-badge-parent' : 'sis-badge-post'))
    );

    // Κοινή μηχανή ταύτισης & βαθμολόγησης (Στατικές Σελίδες πρώτες + έξυπνο ταίριασμα Β-1/Β1 & e-class/eclass)
    const computeSearchMatches = (rawVal) => {
      const trimmed = String(rawVal || '').trim();
      const normRaw = normGreek(trimmed);
      const cleanQ = normRaw.replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim();
      const compactQ = normRaw.replace(/[-'’ʼ‐‑‒–—]+/g, '').replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim();

     const rawChunks = normRaw
        .replace(/[^\p{L}\p{N}\s'’ʼ‐‑‒–—-]+/gu, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean);

      const groups = [];
      const tokens = [];

      for (let c = 0; c < rawChunks.length; c++) {
        const parts = rawChunks[c].split(/[-'’ʼ‐‑‒–—]+/).filter(Boolean);
        if (!parts.length) continue;
        const fused = parts.join('');
        groups.push({ fused, parts: parts.length > 1 ? parts : null });
        tokens.push(fused);
        if (parts.length > 1) {
          parts.forEach(p => { if (p.length >= 2) tokens.push(p); });
        }
      }

      if (!groups.length) {
        return { trimmed, tokens: [], all: [], pages: [], books: [], posts: [] };
      }

      const todayDays = Math.floor(Date.now() / 86400000);
      const matches = [];

      for (let i = 0; i < indexItems.length; i++) {
        const it = indexItems[i];
        let allMatched = true;
        for (let gIdx = 0; gIdx < groups.length; gIdx++) {
          const g = groups[gIdx];
          const ok = g.parts
            ? (matchToken(it.nAll, g.fused) || g.parts.every(p => matchToken(it.nAll, p)))
            : matchToken(it.nAll, g.fused);
          if (!ok) {
            allMatched = false;
            break;
          }
        }
        if (!allMatched) continue;

        let score = 10;
        let titleHit = false;

        if ((cleanQ && it.nTitle.includes(cleanQ)) || (compactQ && it.nTitle.includes(compactQ))) {
          score += 120;
          titleHit = true;
          if ((cleanQ && it.nTitle.startsWith(cleanQ)) || (compactQ && it.nTitle.startsWith(compactQ))) {
            score += 60;
          }
        }

        for (let gIdx = 0; gIdx < groups.length; gIdx++) {
          const tok = groups[gIdx].fused;
          const parts = groups[gIdx].parts;
          if (hasWordStart(it.nTitle, tok) || (parts && parts.every(p => hasWordStart(it.nTitle, p)))) {
            score += 50;
            titleHit = true;
          } else if (it.nTitle.includes(tok) || (parts && parts.every(p => matchToken(it.nTitle, p)))) {
            score += 30;
            titleHit = true;
          } else if (it.nLabels.includes(tok) || (parts && parts.every(p => matchToken(it.nLabels, p)))) {
            score += 20;
          } else {
            score += 5;
          }
        }

     if ((it.type === 3 || it.type === 4) && it.day > 0) {
          const ageDays = Math.max(0, todayDays - it.day);
          score += Math.max(0, 18 - Math.floor(ageDays / 60));
        }

        matches.push({ item: it, score, titleHit });
      }

      matches.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return (b.item.day || 0) - (a.item.day || 0);
      });

      const titlePages = [];
      const bodyPagesLead = [];
      const bodyPagesRest = [];
      const otherItems = [];
      const books = [];
      const posts = [];

      for (let i = 0; i < matches.length; i++) {
        const m = matches[i];
        if (m.item.type === 1) {
          if (m.titleHit) titlePages.push(m);
          else if (bodyPagesLead.length < 2) bodyPagesLead.push(m);
          else bodyPagesRest.push(m);
        } else {
          otherItems.push(m);
          if (m.item.type === 2) books.push(m);
          else posts.push(m);
        }
      }

      return {
        trimmed,
        tokens,
        all: [...titlePages, ...bodyPagesLead, ...otherItems, ...bodyPagesRest],
        pages: [...titlePages, ...bodyPagesLead, ...bodyPagesRest],
        books,
        posts
      };
    };

    // --- ΑΝΑΔΥΟΜΕΝΟ ΠΑΡΑΘΥΡΟ ΟΛΩΝ ΤΩΝ ΑΠΟΤΕΛΕΣΜΑΤΩΝ ΜΕ ΦΙΛΤΡΑ (Λύση 2) ---
    // --- ΑΝΑΔΥΟΜΕΝΟ ΠΑΡΑΘΥΡΟ ΟΛΩΝ ΤΩΝ ΑΠΟΤΕΛΕΣΜΑΤΩΝ ΜΕ ΦΙΛΤΡΑ (Λύση 2) ---
    const modalOverlay = document.createElement('div');
    modalOverlay.id = 'sis-modal-overlay';
    modalOverlay.setAttribute('data-no-preview', 'true');
    modalOverlay.innerHTML = `
      <div class="sis-modal-card" role="dialog" aria-modal="true" aria-label="Αποτελέσματα Αναζήτησης">
        <div class="sis-modal-head">
          <span class="sis-modal-icon">🔎</span>
          <input type="search" class="sis-modal-input" placeholder="Αναζήτηση σε σελίδες, βιβλία & άρθρα..." autocomplete="off" spellcheck="false" />
          <button type="button" class="sis-modal-close" title="Κλείσιμο">&times;</button>
        </div>
        <div class="sis-modal-tabs">
          <button type="button" class="sis-tab is-active" data-tab="all">Όλα (0)</button>
          <button type="button" class="sis-tab" data-tab="pages">📌 Σελίδες (0)</button>
          <button type="button" class="sis-tab" data-tab="books">📖 Βιβλία (0)</button>
          <button type="button" class="sis-tab" data-tab="posts">📰 Άρθρα (0)</button>
        </div>
        <div class="sis-modal-body"></div>
      </div>
    `;
    document.body.appendChild(modalOverlay);

    const modalCard = modalOverlay.querySelector('.sis-modal-card');
    const modalInput = modalOverlay.querySelector('.sis-modal-input');
    const modalCloseBtn = modalOverlay.querySelector('.sis-modal-close');
    const modalTabsWrap = modalOverlay.querySelector('.sis-modal-tabs');
    const modalTabs = Array.from(modalOverlay.querySelectorAll('button.sis-tab'));
    const modalBody = modalOverlay.querySelector('.sis-modal-body');

   const MODAL_CHUNK = 100;
    let activeTab = 'all';
    let visibleLimit = MODAL_CHUNK;
    let modalActiveIdx = -1;
    let modalVpTicking = false;
    let lastSourceInput = null;

    // ΔΙΟΡΘΩΣΗ iOS Safari & Android: Προσαρμόζει δυναμικά το Modal πάνω από το εικονικό πληκτρολόγιο
    const syncModalViewport = () => {
      if (!modalOverlay.classList.contains('is-open')) return;
      const vv = window.visualViewport;
      if (!vv) return;
      modalOverlay.style.setProperty('top', `${Math.round(vv.offsetTop)}px`, 'important');
      modalOverlay.style.setProperty('height', `${Math.round(vv.height)}px`, 'important');
      modalOverlay.style.setProperty('bottom', 'auto', 'important');

      const isCompactH = vv.height < 520;
      if (isCompactH) {
        modalOverlay.style.setProperty('padding-top', '8px', 'important');
        modalOverlay.style.setProperty('padding-bottom', '8px', 'important');
      } else {
        modalOverlay.style.removeProperty('padding-top');
        modalOverlay.style.removeProperty('padding-bottom');
      }
      const availH = Math.max(160, Math.round(vv.height - (isCompactH ? 16 : 40)));
      modalCard.style.setProperty('max-height', `${availH}px`, 'important');
    };

    // Αποτροπή κύλισης της πίσω σελίδας στο iOS Safari όταν ο χρήστης σέρνει το δάχτυλο εκτός της λίστας
    modalOverlay.addEventListener('touchmove', (e) => {
      if (!e.target.closest('.sis-modal-body, .sis-modal-tabs')) {
        if (e.cancelable) e.preventDefault();
      }
    }, { passive: false });

    const resetModalTabCounts = () => {
      modalTabs.forEach(btn => {
        const t = btn.dataset.tab;
        const labelBase = t === 'all' ? 'Όλα' : (t === 'pages' ? '📌 Σελίδες' : (t === 'books' ? '📖 Βιβλία' : '📰 Άρθρα'));
        btn.textContent = `${labelBase} (0)`;
        btn.classList.toggle('is-active', t === activeTab);
      });
    };

    const renderModalResults = (resetScroll = true) => {
      const trimmed = String(modalInput.value || '').trim();
      modalActiveIdx = -1;

      if (indexItems.length === 0 && isIndexing) {
        modalBody.innerHTML = `<div class="sis-modal-empty">⏳ Προετοιμασία πλήρους καταλόγου...</div>`;
        return;
      }

      if (trimmed.length < 2) {
        resetModalTabCounts();
        const promptMsg = trimmed.length === 1
          ? 'Πληκτρολογήστε τουλάχιστον 2 χαρακτήρες για αναζήτηση.'
          : 'Πληκτρολογήστε μια λέξη για αναζήτηση.';
        modalBody.innerHTML = `<div class="sis-modal-empty">${promptMsg}</div>`;
        return;
      }

      const res = computeSearchMatches(trimmed);
      if (!res.tokens.length) {
        resetModalTabCounts();
        modalBody.innerHTML = `<div class="sis-modal-empty">Πληκτρολογήστε μια λέξη για αναζήτηση.</div>`;
        return;
      }

      const counts = {
        all: res.all.length,
        pages: res.pages.length,
        books: res.books.length,
        posts: res.posts.length
      };

      modalTabs.forEach(btn => {
        const t = btn.dataset.tab;
        const labelBase = t === 'all' ? 'Όλα' : (t === 'pages' ? '📌 Σελίδες' : (t === 'books' ? '📖 Βιβλία' : '📰 Άρθρα'));
        btn.textContent = `${labelBase} (${counts[t] || 0})`;
        btn.classList.toggle('is-active', t === activeTab);
      });

      const currentList = res[activeTab] || res.all;

      if (currentList.length === 0) {
        const msg = res.all.length > 0
          ? 'Δεν υπάρχουν αποτελέσματα σε αυτή την κατηγορία — επιλέξτε άλλη καρτέλα πιο πάνω.'
          : `Δεν βρέθηκαν αποτελέσματα για «${escapeHtml(trimmed)}».`;
        modalBody.innerHTML = `<div class="sis-modal-empty">${msg}</div>`;
        return;
      }

      const slice = currentList.slice(0, visibleLimit);
      const rowsHtml = slice.map(({ item }) => `
        <a class="sis-modal-item" href="${escapeHtml(item.href)}">
          <span class="sis-title">${highlightTitle(item.title, res.tokens)}</span>
          <span class="sis-badge ${getBadgeCls(item.type)}">${escapeHtml(item.badge)}</span>
        </a>
      `).join('');

      const remaining = currentList.length - slice.length;
      const loadMoreHtml = remaining > 0
        ? `<button type="button" class="sis-modal-loadmore">Εμφάνιση υπολοίπων (${remaining}) &darr;</button>`
        : '';

      modalBody.innerHTML = rowsHtml + loadMoreHtml;
      if (resetScroll) modalBody.scrollTop = 0;
    };

  let modalVpBound = false;
    const scheduleModalViewport = () => {
      if (!modalOverlay.classList.contains('is-open') || modalVpTicking) return;
      modalVpTicking = true;
      window.requestAnimationFrame(() => {
        modalVpTicking = false;
        syncModalViewport();
      });
    };
    const bindModalVp = (active) => {
      if (active === modalVpBound) return;
      modalVpBound = active;
      const fn = active ? 'addEventListener' : 'removeEventListener';
      const opt = active ? { passive: true } : undefined;
      window[fn]('resize', scheduleModalViewport, opt);
      window.visualViewport?.[fn]('resize', scheduleModalViewport, opt);
      window.visualViewport?.[fn]('scroll', scheduleModalViewport, opt);
    };

 const closeResultsModal = (fromPop) => {
      if (!modalOverlay.classList.contains('is-open')) return;
      if (fromPop !== true) window._modalBackGuard?.close('sis-modal');
      modalOverlay.classList.remove('is-open');
      bindModalVp(false);
      modalInput.blur();
      DOM.html.classList.remove('sis-modal-lock');
      DOM.body.classList.remove('sis-modal-lock');
      modalOverlay.style.removeProperty('top');
      modalOverlay.style.removeProperty('height');
      modalOverlay.style.removeProperty('bottom');
      modalOverlay.style.removeProperty('padding-top');
      modalOverlay.style.removeProperty('padding-bottom');
      modalCard.style.removeProperty('max-height');
      modalActiveIdx = -1;
    };

    const openResultsModal = (initialQuery, srcInput = null) => {
      const q = String(initialQuery ?? '').trim();
      lastSourceInput = srcInput;
      srcInput?.blur();
      searchInstances.forEach(inst => inst.close());
      if (sPop) sPop.classList.remove('is-open');

      DOM.html.classList.add('sis-modal-lock');
      DOM.body.classList.add('sis-modal-lock');

      activeTab = 'all';
      visibleLimit = MODAL_CHUNK;
      modalInput.value = q;
      modalOverlay.classList.add('is-open');
      window._modalBackGuard?.open('sis-modal', () => closeResultsModal(true), modalOverlay);
      bindModalVp(true);
      syncModalViewport();
      const p = ensureIndexLoaded();
      renderModalResults(true);
      p.then(() => {
        if (modalOverlay.classList.contains('is-open')) renderModalResults(false);
      });

     if (!window.matchMedia('(pointer: coarse)').matches) {
        setTimeout(() => {
          modalInput.focus({ preventScroll: true });
          const len = modalInput.value.length;
          try { modalInput.setSelectionRange(len, len); } catch (e) {}
        }, 40);
      }
    };
    openModalApi = openResultsModal;

    searchInstances.push({
      refresh: () => {
        if (modalOverlay.classList.contains('is-open')) renderModalResults(false);
      },
      close: () => {}
    });

    modalCloseBtn.addEventListener('click', closeResultsModal);
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeResultsModal();
    });

    modalTabsWrap.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('button.sis-tab');
      if (!tabBtn) return;
      activeTab = tabBtn.dataset.tab || 'all';
      visibleLimit = MODAL_CHUNK;
      renderModalResults(true);
    });

  let modalInputTimer;
    modalInput.addEventListener('input', () => {
      clearTimeout(modalInputTimer);
      visibleLimit = MODAL_CHUNK;
      if (lastSourceInput) {
        lastSourceInput.value = modalInput.value;
        const srcClear = lastSourceInput.parentElement?.querySelector('.wiki-clear-btn');
        if (srcClear) srcClear.hidden = lastSourceInput.value.length === 0;
      }
      modalInputTimer = setTimeout(() => renderModalResults(true), 60);
    });

    modalInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeResultsModal();
        return;
      }

      const modalItems = Array.from(modalBody.querySelectorAll('a.sis-modal-item, button.sis-modal-loadmore'));
      if (e.key === 'ArrowDown' && modalItems.length) {
        e.preventDefault();
        modalActiveIdx = (modalActiveIdx + 1) % modalItems.length;
        modalItems.forEach((elIt, idx) => elIt.classList.toggle('is-active', idx === modalActiveIdx));
        modalItems[modalActiveIdx].scrollIntoView({ block: 'nearest' });
        return;
      }
      if (e.key === 'ArrowUp' && modalItems.length) {
        e.preventDefault();
        modalActiveIdx = modalActiveIdx <= 0 ? modalItems.length - 1 : modalActiveIdx - 1;
        modalItems.forEach((elIt, idx) => elIt.classList.toggle('is-active', idx === modalActiveIdx));
        modalItems[modalActiveIdx].scrollIntoView({ block: 'nearest' });
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        if (modalActiveIdx >= 0 && modalItems[modalActiveIdx]) {
          if (modalItems[modalActiveIdx].tagName === 'BUTTON') {
            visibleLimit += MODAL_CHUNK;
            renderModalResults(false);
         } else {
            const targetHref = modalItems[modalActiveIdx].href;
            if (window._modalBackGuard?.navigateTo) {
              window._modalBackGuard.navigateTo('sis-modal', targetHref);
            } else {
              closeResultsModal(true);
              window.location.href = targetHref;
            }
          }
        } else if (window.matchMedia('(pointer: coarse)').matches) {
          modalInput.blur();
        }
      }
    });

    modalBody.addEventListener('click', (e) => {
      const moreBtn = e.target.closest('button.sis-modal-loadmore');
      if (moreBtn) {
        e.preventDefault();
        visibleLimit += MODAL_CHUNK;
        renderModalResults(false);
        return;
      }
 const modalLink = e.target.closest('a.sis-modal-item');
      if (modalLink && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
        closeResultsModal(true);
        if (modalLink.href.includes('#fb-post-') && window._navigateToParentHash?.(modalLink.href)) {
          e.preventDefault();
        }
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modalOverlay.classList.contains('is-open')) {
        closeResultsModal();
      }
    });

    window.addEventListener('pagehide', () => closeResultsModal(true));
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) closeResultsModal(true);
    });

    // Ενιαίος ελεγκτής τόσο για το #search-pop όσο και για τη μόνιμη μπάρα .wiki-glass-search (HTML26)
    const setupSearchInstance = ({ rootEl, inputEl, isPopup }) => {
      inputEl.setAttribute('autocomplete', 'off');
      inputEl.setAttribute('spellcheck', 'false');

      const resultsBox = document.createElement('div');
      if (isPopup) resultsBox.id = 'smart-instant-results';
      resultsBox.className = isPopup ? 'sis-results-box' : 'sis-results-box sis-inline-results';
      resultsBox.setAttribute('role', 'listbox');
      (isPopup ? rootEl : document.body).appendChild(resultsBox);

     let localActiveIdx = -1;
      let localAnimTimer;
      let isInlineOpen = false;
      let posTicking = false;
      let touchInteractionUntil = 0;

      // Αποτρέπει το πρόωρο blur μόνο πάνω σε αποτελέσματα/κουμπιά ώστε να σέρνεται ελεύθερα το scrollbar!
      resultsBox.addEventListener('mousedown', (e) => {
        if (e.target.closest('a, button')) e.preventDefault();
      });
      resultsBox.addEventListener('touchstart', () => {
        touchInteractionUntil = Date.now() + 450;
      }, { passive: true });

      const isOpenNow = () => (isPopup ? rootEl.classList.contains('is-open') : isInlineOpen);

    let dropVpBound = false;
      const bindDropdownVp = (active) => {
        if (active === dropVpBound) return;
        dropVpBound = active;
        const fn = active ? 'addEventListener' : 'removeEventListener';
        const opt = active ? { passive: true } : undefined;
        window[fn]('resize', scheduleDropdownPosition, opt);
        window[fn]('scroll', scheduleDropdownPosition, opt);
        window.visualViewport?.[fn]('resize', scheduleDropdownPosition, opt);
        window.visualViewport?.[fn]('scroll', scheduleDropdownPosition, opt);
      };

      const hideResults = () => {
        resultsBox.classList.remove('is-visible');
        bindDropdownVp(false);
        localActiveIdx = -1;
      };

      const closeInstance = () => {
        isInlineOpen = false;
        hideResults();
      };

      const updateDropdownPosition = () => {
        if (!isOpenNow() || !resultsBox.classList.contains('is-visible')) return;
        if (Date.now() < touchInteractionUntil) return;

        const rect = rootEl.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) {
          closeInstance();
          return;
        }

        const vw = document.documentElement.clientWidth || window.innerWidth;
        const vv = window.visualViewport;
        const viewTop = vv ? vv.offsetTop : 0;
        const viewBottom = vv ? (vv.offsetTop + vv.height) : window.innerHeight;
        const spaceBelow = viewBottom - rect.bottom - 12;
        const spaceAbove = rect.top - viewTop - 12;

       if (isPopup) {
          const popW = rootEl.offsetWidth || rect.width;
          const isMobLayout = rootEl.classList.contains('mobile-pos');
          const isNavAnchor = rootEl.classList.contains('nav-anchor-pos');

          if (isNavAnchor || (isMobLayout && popW >= 240)) {
            resultsBox.style.width = '100%';
            resultsBox.style.left = '0px';
            resultsBox.style.right = 'auto';
          } else {
            const targetW = Math.max(popW, Math.min(360, vw - 20));
            resultsBox.style.width = `${targetW}px`;
            let offsetLeft = 0;
            if (rect.left + targetW > vw - 10) {
              offsetLeft = (vw - 10) - (rect.left + targetW);
            }
            if (rect.left + offsetLeft < 10) {
              offsetLeft = 10 - rect.left;
            }
            resultsBox.style.left = `${offsetLeft}px`;
            resultsBox.style.right = 'auto';
          }

       if (isNavAnchor || spaceBelow >= 170 || spaceBelow >= spaceAbove) {
            resultsBox.style.top = 'calc(100% + 8px)';
            resultsBox.style.bottom = 'auto';
            resultsBox.style.maxHeight = `${Math.max(105, Math.min(340, Math.floor(spaceBelow)))}px`;
          } else {
            resultsBox.style.bottom = 'calc(100% + 8px)';
            resultsBox.style.top = 'auto';
            resultsBox.style.maxHeight = `${Math.max(95, Math.min(340, Math.floor(spaceAbove)))}px`;
          }
        } else {
          const bodyMoved = window.getComputedStyle(document.body).position !== 'static';
          const bRect = bodyMoved ? document.body.getBoundingClientRect() : { left: -window.scrollX, top: -window.scrollY };
          const targetW = Math.max(Math.round(rect.width), Math.min(340, vw - 20));
          const clampedVpLeft = Math.max(10, Math.min(Math.round(rect.left), vw - targetW - 10));
          resultsBox.style.width = `${targetW}px`;
          resultsBox.style.left = `${clampedVpLeft - Math.round(bRect.left)}px`;
          resultsBox.style.right = 'auto';
          resultsBox.style.bottom = 'auto';
          if (spaceBelow >= 170 || spaceBelow >= spaceAbove) {
            resultsBox.style.top = `${Math.round(rect.bottom - bRect.top) + 8}px`;
            resultsBox.style.maxHeight = `${Math.max(110, Math.min(340, Math.floor(spaceBelow)))}px`;
          } else {
            resultsBox.style.maxHeight = `${Math.max(95, Math.min(340, Math.floor(spaceAbove)))}px`;
            const boxH = resultsBox.offsetHeight || 180;
            resultsBox.style.top = `${Math.max(8, Math.round(rect.top - bRect.top) - boxH - 8)}px`;
          }
        }
      };

      const scheduleDropdownPosition = () => {
        if (!isOpenNow() || !resultsBox.classList.contains('is-visible') || posTicking) return;
        posTicking = true;
        window.requestAnimationFrame(() => {
          posTicking = false;
          updateDropdownPosition();
        });
      };

    const renderSearch = (rawVal) => {
        if (rootEl.dataset?.searchMode === 'wiki') {
          hideResults();
          return;
        }
        const trimmed = String(rawVal || '').trim();
        if (!isOpenNow() || trimmed.length < 2) {
          hideResults();
          return;
        }

      if (indexItems.length === 0 && isIndexing) {
          resultsBox.innerHTML = `<div class="sis-status">⏳ Προετοιμασία αναζήτησης...</div>`;
          resultsBox.classList.add('is-visible');
          bindDropdownVp(true);
          updateDropdownPosition();
          return;
        }

        const res = computeSearchMatches(trimmed);
        if (!res.tokens.length) {
          hideResults();
          return;
        }

        const orderedMatches = res.all;
        const topMatches = orderedMatches.slice(0, MAX_SHOW);
        const safeRaw = escapeHtml(trimmed);

        if (topMatches.length === 0) {
          resultsBox.innerHTML = `<div class="sis-status">Δεν βρέθηκαν αποτελέσματα για «${safeRaw}»</div>`;
        } else {
          const rowsHtml = topMatches.map(({ item }) => `
            <a class="sis-item" role="option" href="${escapeHtml(item.href)}">
              <span class="sis-title">${highlightTitle(item.title, res.tokens)}</span>
              <span class="sis-badge ${getBadgeCls(item.type)}">${escapeHtml(item.badge)}</span>
            </a>
          `).join('');

          const btnLabel = orderedMatches.length > MAX_SHOW
            ? `Δείτε όλα τα αποτελέσματα (${orderedMatches.length}) &rarr;`
            : `Προβολή με φίλτρα κατηγορίας (${orderedMatches.length}) &rarr;`;

          resultsBox.innerHTML = `${rowsHtml}<button type="button" class="sis-more">${btnLabel}</button>`;
        }

       localActiveIdx = -1;
        resultsBox.classList.add('is-visible');
        bindDropdownVp(true);
        updateDropdownPosition();
      };

  const handleTriggerFullModal = (e) => {
        if (rootEl.dataset?.searchMode === 'wiki') {
          if (!inputEl.value.trim()) {
            e.preventDefault();
            inputEl.focus();
        } else if (isPopup) {
            setTimeout(() => rootEl.classList.remove('is-open'), 80);
          }
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        if (inputEl.value.trim().length >= 2) {
          openResultsModal(inputEl.value, inputEl);
        } else {
          inputEl.focus();
        }
      };

      const searchForm = rootEl.tagName === 'FORM' ? rootEl : rootEl.querySelector('form');
      if (searchForm) {
        searchForm.addEventListener('submit', handleTriggerFullModal);
      } else {
        rootEl.querySelectorAll('button[type="submit"], input[type="submit"]').forEach(subBtn => {
          subBtn.addEventListener('click', handleTriggerFullModal);
        });
      }

     const instanceApi = {
        refresh: () => {
          if (isOpenNow() && inputEl.value.trim().length >= 2) renderSearch(inputEl.value);
        },
        openInline: () => {
          if (isPopup || rootEl.dataset?.searchMode === 'wiki') return;
          isInlineOpen = true;
          if (inputEl.value.trim().length >= 1) ensureIndexLoaded();
          renderSearch(inputEl.value);
        },
        close: closeInstance
      };
      rootEl._sisApi = instanceApi;
      searchInstances.push(instanceApi);

      let inputTimer;
      inputEl.addEventListener('input', () => {
        clearTimeout(inputTimer);
        if (rootEl.dataset?.searchMode === 'wiki') { closeInstance(); return; }
        searchInstances.forEach(other => { if (other !== instanceApi) other.close(); });
        if (!isPopup) {
          isInlineOpen = true;
          closeAllMenus();
        }
        if (inputEl.value.trim().length >= 1) ensureIndexLoaded();
        inputTimer = setTimeout(() => renderSearch(inputEl.value), 60);
      });

      inputEl.addEventListener('focus', () => {
        if (rootEl.dataset?.searchMode === 'wiki') { closeInstance(); return; }
        searchInstances.forEach(other => { if (other !== instanceApi) other.close(); });
        if (!isPopup) {
          isInlineOpen = true;
          closeAllMenus();
        }
        if (inputEl.value.trim().length >= 1) ensureIndexLoaded();
        if (inputEl.value.trim().length >= 2) renderSearch(inputEl.value);
      });

      inputEl.addEventListener('keydown', (e) => {
        if (rootEl.dataset?.searchMode === 'wiki') {
          if (e.key === 'Escape') inputEl.blur();
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          closeInstance();
          if (isPopup) closeAllMenus();
          inputEl.blur();
          return;
        }

        if (e.key === 'Enter') {
          const navEls = resultsBox.classList.contains('is-visible')
            ? Array.from(resultsBox.querySelectorAll('a.sis-item, button.sis-more'))
            : [];

          e.preventDefault();
          e.stopPropagation();

          if (localActiveIdx >= 0 && navEls[localActiveIdx]) {
            if (navEls[localActiveIdx].tagName === 'BUTTON') {
              openResultsModal(inputEl.value, inputEl);
            } else {
              window.location.href = navEls[localActiveIdx].href;
            }
          } else if (inputEl.value.trim().length >= 2) {
            openResultsModal(inputEl.value, inputEl);
          }
          return;
        }

        if (!resultsBox.classList.contains('is-visible')) return;
        const navEls = Array.from(resultsBox.querySelectorAll('a.sis-item, button.sis-more'));
        if (!navEls.length) return;

        if (e.key === 'ArrowDown') {
          e.preventDefault();
          localActiveIdx = (localActiveIdx + 1) % navEls.length;
          navEls.forEach((elItem, idx) => elItem.classList.toggle('is-active', idx === localActiveIdx));
          navEls[localActiveIdx].scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          localActiveIdx = localActiveIdx <= 0 ? navEls.length - 1 : localActiveIdx - 1;
          navEls.forEach((elItem, idx) => elItem.classList.toggle('is-active', idx === localActiveIdx));
          navEls[localActiveIdx].scrollIntoView({ block: 'nearest' });
        }
      });

      resultsBox.addEventListener('click', (e) => {
        const moreBtn = e.target.closest('button.sis-more');
        if (moreBtn) {
          e.preventDefault();
          e.stopPropagation();
          openResultsModal(inputEl.value, inputEl);
          return;
        }
   const clickedLink = e.target.closest('a.sis-item');
        if (clickedLink && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
          if (isPopup) rootEl.classList.remove('is-open');
          closeInstance();
          if (clickedLink.href.includes('#fb-post-') && window._navigateToParentHash?.(clickedLink.href)) {
            e.preventDefault();
          }
        }
      });

      if (isPopup) {
        rootEl.addEventListener('transitionend', updateDropdownPosition);

       const popObserver = new MutationObserver(() => {
          clearTimeout(localAnimTimer);
          if (rootEl.classList.contains('is-open')) {
            searchInstances.forEach(other => { if (other !== instanceApi) other.close(); });
            window.requestAnimationFrame(updateDropdownPosition);
            localAnimTimer = setTimeout(updateDropdownPosition, 260);
            if (inputEl.value.trim().length >= 1) {
              ensureIndexLoaded().then(() => {
                if (rootEl.classList.contains('is-open') && inputEl.value.trim().length >= 2) {
                  renderSearch(inputEl.value);
                }
              });
            }
          } else {
            hideResults();
          }
        });
        popObserver.observe(rootEl, { attributes: true, attributeFilter: ['class'] });

        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && !modalOverlay.classList.contains('is-open') && rootEl.classList.contains('is-open')) {
            closeInstance();
            closeAllMenus();
          }
        });
      } else {
        const handleOutsideInline = (e) => {
          if (!isInlineOpen) return;
          const t = e.target;
          if (!rootEl.contains(t) && !resultsBox.contains(t)) {
            closeInstance();
          }
        };
        document.addEventListener('mousedown', handleOutsideInline, true);
        document.addEventListener('touchstart', handleOutsideInline, { capture: true, passive: true });
      }

      if (document.activeElement === inputEl) {
        if (!isPopup) isInlineOpen = true;
        if (inputEl.value.trim().length >= 1) ensureIndexLoaded();
      }
    };

      rawTargets.forEach(setupSearchInstance);
    };

    window._ensureInstantSearch = bootInstantSearchCore;

['search-fab', 'search-fab-mob', 'search-trigger-lib', 'nav-search-btn'].forEach(id => {
      const btn = el(id);
      if (btn) {
        btn.addEventListener('pointerenter', bootInstantSearchCore, { once: true, passive: true });
        btn.addEventListener('touchstart', bootInstantSearchCore, { once: true, passive: true });
      }
    });

  rawTargets.forEach(({ rootEl, inputEl, isPopup }) => {
      if (!isPopup) {
        const warmEl = rootEl.closest('.uni-search-card') || rootEl;
        ['pointerenter', 'touchstart', 'focusin'].forEach(evt => {
          warmEl.addEventListener(evt, bootInstantSearchCore, { once: true, passive: true });
        });
     rootEl.addEventListener('submit', (e) => {
          if (rootEl.dataset?.searchMode === 'wiki') return;
          if (!sisBooted) {
            bootInstantSearchCore();
            if (inputEl.value.trim().length >= 2 && openModalApi) {
              e.preventDefault();
              e.stopPropagation();
              openModalApi(inputEl.value, inputEl);
            }
          }
        });
      } else {
        inputEl.addEventListener('focus', bootInstantSearchCore, { once: true, passive: true });
      }
    });
  };

// Απευθείας κλήση, αφού το initWidget τρέχει πλέον με ασφάλεια μετά το DOM
    initInstantSearch();
    initAutoToC();
  };

  // Εγγυημένη σύνδεση των κουμπιών αφού φορτώσει πλήρως η σελίδα
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWidget);
  } else {
    initWidget();
  }
})();

// ==========================================
// 8. Global Συναρτήσεις HTML onclick
// ==========================================
window.toggleContactMenu = (e, isMobile) => {
  e?.stopPropagation();
document.getElementById('lib-options')?.classList.remove('show');
  
 const sPop = document.getElementById('search-pop');
  if (sPop && sPop.classList.contains('is-open')) {
      sPop.classList.remove('is-open');
      const inputField = sPop.querySelector('input');
      if (inputField) inputField.blur();
  }
document.getElementById('a11y-menu')?.classList.remove('is-open');
  document.getElementById('share-options')?.classList.remove('show');
  
  // ΠΡΟΣΘΗΚΗ: Άμεσο κλείσιμο του Χάρτη Άρθρου για αποφυγή επικάλυψης (overlap) στα κινητά
  document.getElementById('smart-toc-panel')?.classList.remove('is-open');
  document.getElementById('smart-toc-wrapper')?.classList.remove('is-open');

  if(isMobile && typeof window.toggleSpeedDial === 'function') window.toggleSpeedDial(true);

  const contactMenu = document.getElementById('contact-options');
  contactMenu?.classList.toggle('mobile-pos', isMobile);
  contactMenu?.classList.toggle('show');
};


window.handleSearchFromLib = (e) => {
  e?.preventDefault();
  e?.stopPropagation();
  document.getElementById('lib-options')?.classList.remove('show');
  document.getElementById('contact-options')?.classList.remove('show');
  document.getElementById('a11y-menu')?.classList.remove('is-open');
  document.getElementById('share-options')?.classList.remove('show');
  
  // ΠΡΟΣΘΗΚΗ: Άμεσο κλείσιμο του Χάρτη Άρθρου για αποφυγή επικάλυψης (overlap) στα κινητά
  document.getElementById('smart-toc-panel')?.classList.remove('is-open');
  document.getElementById('smart-toc-wrapper')?.classList.remove('is-open');

const sPop = document.getElementById('search-pop');
  if (sPop) {
    window._ensureInstantSearch?.();
    sPop.classList.remove('nav-anchor-pos');
    document.getElementById('nav-search-btn')?.classList.remove('is-active');
    const isMobile = true;
    sPop.classList.toggle('mobile-pos', isMobile);
    sPop.classList.add('is-open');
    
    // ΠΡΟΣΘΗΚΗ: Ίδια λογική Auto-Focus
    const inputField = sPop.querySelector('input[type="text"], input[type="search"]');
   if (inputField) {
            // ΔΙΟΡΘΩΣΗ: Ακύρωση Auto-Focus στα κινητά (iOS) για αποφυγή βίαιου Zoom
            if (!window.matchMedia('(pointer: coarse)').matches) {
                inputField.focus({ preventScroll: true }); 
                setTimeout(() => inputField.focus({ preventScroll: true }), 100); 
            }
        }
    
    if(isMobile && typeof window.toggleSpeedDial === 'function') window.toggleSpeedDial(true);
  }
};
window.triggerContactMenu = (e) => {
  e?.preventDefault();

  const isMobile = true;
  
  window.toggleContactMenu(e, isMobile);
};

;(() => {
  'use strict';
  // stoixia
  const initStoixiaModule = () => {
    const statsWrapper = document.querySelector('.school-stats-wrapper');
    const modalOverlay = document.getElementById('glassModal');
    if (!statsWrapper && !modalOverlay) return;

    statsWrapper?.closest('.widget')?.classList.add('stats-widget-clean');

    const BOOKS_CNT_KEY = 'dimper_books_cnt_v1';
    const REMOTE_STATS_KEY = 'dimper_school_stats_v1';
    const LIB_FALLBACK_URL = 'https://dimperist.blogspot.com/p/blog-page_22.html';
    const _txtDec = document.createElement('textarea');
    const decodeEnt = (s) => {
      if (!s || !s.includes('&')) return s || '';
      _txtDec.innerHTML = s;
      return _txtDec.value;
    };

    const modalData = {
      "Τμήματα": {
        icon: "🏫🗺️",
        text: "Περιηγηθείτε στην ιστορία του σχολείου, της Περίστασης και της Πιερίας μέσα από τους διαδραστικούς χάρτες ή γνωρίστε το σχολείο μας!",
        primaryBtn: "Χάρτες & Ιστορία 🗺️",
        destPill: "Χάρτες & Τάξεις ↗",
        themeColor: "#3b82f6"
      },
      "Μαθητές/τριες": {
        icon: "👧👦🌟",
        text: "Ανακαλύψτε τις δράσεις, τις γιορτές και τις δημιουργίες των παιδιών ή μεταβείτε απευθείας στις πιο πρόσφατες:",
        primaryBtn: "Όλες οι Δράσεις 🚀",
        destPill: "Δράσεις ↗",
        themeColor: "#f97316"
      },
      "Εκπαιδευτικοί": {
        icon: "👩‍🏫👨‍🏫💡",
        text: "Γνωρίστε το προσωπικό του σχολείου μας και διαβάστε χρήσιμα άρθρα για την υγεία, την ψυχολογία και το παιχνίδι.",
        primaryBtn: "Εκπαιδευτικοί 👩‍🏫",
        secondaryBtn: { text: "Άρθρα & Συμβουλές 📖", url: "https://dimperist.blogspot.com/p/blog-page_89.html" },
        destPill: "Προσωπικό ↗",
        themeColor: "#10b981"
      },
      "Βιβλιοθήκη": {
        icon: "📚🪄",
        text: "Επιλέξτε πώς θέλετε να ταξιδέψετε στον κόσμο της σχολικής μας βιβλιοθήκης:",
        primaryBtn: "Ψηφιακή Βιβλιοθήκη 📖",
        destPill: "e-Books ↗",
        themeColor: "#8b5cf6"
      },
    "Υλικό": {
        icon: "📝🦉",
        text: "Χρήσιμο εκπαιδευτικό υλικό, φύλλα εργασίας, διαδραστικές εφαρμογές και βοηθήματα για όλες τις τάξεις (Α'–Στ').",
        primaryBtn: "Εκπαιδευτικό Υλικό 🚀",
        destPill: "Αρχεία ↗",
        themeColor: "#0ea5e9"
      }
    };

    const getOrthodoxEaster = (year) => {
      const a = year % 19, b = year % 4, c = year % 7;
      const d = (19 * a + 15) % 30;
      const e = (2 * b + 4 * c + 6 * d + 6) % 7;
      const dt = new Date(year, 2, 22);
      dt.setDate(dt.getDate() + d + e + 13);
      return dt;
    };

    const readCachedBooksCount = () => {
      try {
        const rawSs = sessionStorage.getItem('dimper_books_json_v1');
        if (rawSs) {
          const parsed = JSON.parse(rawSs);
          if (Array.isArray(parsed?.data)) {
            const cnt = parsed.data.filter(b => b && b.title && b.book_url).length;
            if (cnt > 0) {
              localStorage.setItem(BOOKS_CNT_KEY, String(cnt));
              return cnt;
            }
          }
        }
        const savedCnt = parseInt(localStorage.getItem(BOOKS_CNT_KEY) || '0', 10);
        if (savedCnt > 10) return savedCnt;
      } catch (e) {}
      return 0;
    };

    /* --- 1. ΕΜΠΛΟΥΤΙΣΜΟΣ ΚΑΡΤΩΝ, ΠΡΑΓΜΑΤΙΚΟΙ ΑΡΙΘΜΟΙ & IDLE SYNC --- */
    const enhanceStatCards = () => {
      if (!statsWrapper) return;
      let remoteStats = null;
      try {
        const rawRem = localStorage.getItem(REMOTE_STATS_KEY);
        if (rawRem) remoteStats = JSON.parse(rawRem)?.stats || null;
      } catch (e) {}

      const items = statsWrapper.querySelectorAll('.stat-link, .stat-glass-card');
      let libNumEl = null;

      items.forEach(item => {
        if (item.classList.contains('stat-glass-card') && item.querySelector('.stat-split-container')) return;
        const labelEl = item.querySelector('.stat-label');
        const numEl = item.querySelector('.stat-number');
        const label = labelEl?.textContent.trim() || '';
        const meta = modalData[label];

        if (meta?.destPill && labelEl && !item.querySelector('.stat-dest-pill')) {
          const pill = document.createElement('span');
          pill.className = 'stat-dest-pill';
          pill.textContent = meta.destPill;
          labelEl.after(pill);
        }

        if (!numEl) return;
        if (label === 'Τμήματα' && remoteStats?.classes) {
          numEl.setAttribute('data-target', String(remoteStats.classes));
          numEl.textContent = String(remoteStats.classes);
        } else if (label === 'Μαθητές/τριες' && remoteStats?.students) {
          numEl.setAttribute('data-target', String(remoteStats.students));
          numEl.textContent = String(remoteStats.students);
        } else if (label === 'Εκπαιδευτικοί' && remoteStats?.teachers) {
          numEl.setAttribute('data-target', String(remoteStats.teachers));
          numEl.textContent = String(remoteStats.teachers);
        } else if (label === 'Βιβλιοθήκη') {
          libNumEl = numEl;
          const exactBooks = Number(remoteStats?.books) || readCachedBooksCount();
          if (exactBooks > 0) {
            numEl.setAttribute('data-target', String(exactBooks));
            numEl.removeAttribute('data-suffix');
            numEl.textContent = String(exactBooks);
          } else {
            numEl.setAttribute('data-target', '350');
            numEl.setAttribute('data-suffix', '+');
            numEl.textContent = '350+';
          }
        } else if (label === 'Υλικό') {
          const matText = remoteStats?.material || "Α'–Στ'";
          numEl.dataset.static = '1';
          numEl.removeAttribute('data-target');
          numEl.textContent = matText;
        }
      });

      // Αθόρυβος συγχρονισμός σε idle χρόνο (0ms στην αρχική φόρτωση)
   // Παθητική ενημέρωση βιβλίων (0 έξτρα κλήσεις δικτύου / 0 KB RAM αν δεν ανοιχτεί η Βιβλιοθήκη)
      if (libNumEl && !readCachedBooksCount() && window.SharedBlogData?.getBooksJson && !SharedBlogData._booksCntHooked) {
        SharedBlogData._booksCntHooked = true;
        const origGetBooks = SharedBlogData.getBooksJson;
        SharedBlogData.getBooksJson = () => origGetBooks().then(arr => {
          if (Array.isArray(arr)) {
            const cnt = arr.filter(b => b && b.title && b.book_url).length;
            if (cnt > 0) {
              try { localStorage.setItem(BOOKS_CNT_KEY, String(cnt)); } catch (e) {}
              if (libNumEl.isConnected) {
                libNumEl.setAttribute('data-target', String(cnt));
                libNumEl.removeAttribute('data-suffix');
                if (libNumEl.dataset.counted === '1') libNumEl.textContent = String(cnt);
              }
            }
          }
          return arr;
        });
      }

      // Έλεγχος απομακρυσμένων αριθμών μόνο 1 φορά το 24ωρο, μετά το πλήρες load & εκτός saveData
      if (!navigator.connection?.saveData) {
        const runRemoteStatsSync = () => {
          try {
            const prevRem = JSON.parse(localStorage.getItem(REMOTE_STATS_KEY) || 'null');
            if (prevRem && (Date.now() - (prevRem.ts || 0) < 86400000)) return;
          } catch (e) {}

          fetch('https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/live.json')
            .then(r => (r.ok ? r.json() : null))
            .then(data => {
              if (!data) return;
              if (data.radarMessages) {
                try { sessionStorage.setItem('dimper_live_radar_v1', JSON.stringify({ ts: Date.now(), msgs: data.radarMessages })); } catch (e) {}
              }
              const st = (data.schoolStats && typeof data.schoolStats === 'object') ? data.schoolStats : null;
              try { localStorage.setItem(REMOTE_STATS_KEY, JSON.stringify({ ts: Date.now(), stats: st })); } catch (e) {}
              if (!st) return;
              const liveMap = { 'Τμήματα': st.classes, 'Μαθητές/τριες': st.students, 'Εκπαιδευτικοί': st.teachers, 'Βιβλιοθήκη': st.books };
              items.forEach(it => {
                const lbl = it.querySelector('.stat-label')?.textContent.trim();
                const nEl = it.querySelector('.stat-number');
                if (!nEl || !lbl) return;
                if (lbl === 'Υλικό' && st.material) nEl.textContent = String(st.material);
                else if (liveMap[lbl]) {
                  nEl.setAttribute('data-target', String(liveMap[lbl]));
                  nEl.removeAttribute('data-suffix');
                  if (nEl.dataset.counted === '1') nEl.textContent = String(liveMap[lbl]);
                }
              });
            })
            .catch(() => {});
        };

        const queueAfterLoad = () => {
          const sched = window.requestIdleCallback
            ? (cb) => window.requestIdleCallback(cb, { timeout: 6000 })
            : (cb) => setTimeout(cb, 2500);
          setTimeout(() => sched(runRemoteStatsSync), 3500);
        };
        if (document.readyState === 'complete') queueAfterLoad();
        else window.addEventListener('load', queueAfterLoad, { once: true });
      }
    };

    /* --- 2. ΕΟΡΤΑΣΤΙΚΟΣ & ΣΧΟΛΙΚΟΣ ΧΑΙΡΕΤΙΣΜΟΣ --- */
    const initDynamicGreeting = () => {
      const noticeEl = document.querySelector('.stats-notice');
      if (!noticeEl) return;

      const now = new Date();
      const m = now.getMonth() + 1;
      const d = now.getDate();
      const dow = now.getDay();
      const hour = now.getHours();
      const easter = getOrthodoxEaster(now.getFullYear());
      const diffEaster = Math.round((Date.UTC(now.getFullYear(), m - 1, d) - Date.UTC(easter.getFullYear(), easter.getMonth(), easter.getDate())) / 86400000);

      let html = '';
      if ((m === 12 && d >= 24) || (m === 1 && d <= 7)) {
        html = '🎄✨ <strong>Καλές Γιορτές & Καλή Χρονιά!</strong> Πατήστε στις κάρτες για εξερεύνηση';
      } else if (m === 10 && d === 28) {
        html = '🇬🇷 <strong>Χρόνια Πολλά · 28η Οκτωβρίου!</strong> Εξερευνήστε το σχολείο στις κάρτες';
      } else if (m === 11 && d === 17) {
        html = '🕊️ <strong>17η Νοεμβρίου · Ημέρα Μνήμης</strong> · Εξερευνήστε το σχολείο στις κάρτες';
      } else if (m === 1 && d === 30) {
        html = '📖 <strong>Χρόνια Πολλά · Τριών Ιεραρχών!</strong> Εξερευνήστε το σχολείο στις κάρτες';
      } else if (m === 3 && d === 25) {
        html = '🇬🇷 <strong>Χρόνια Πολλά · 25η Μαρτίου!</strong> Εξερευνήστε το σχολείο στις κάρτες';
      } else if (m === 5 && d === 1) {
        html = '🌸 <strong>Καλό Μήνα & Καλή Πρωτομαγιά!</strong> Εξερευνήστε το σχολείο στις κάρτες';
      } else if (m === 9 && d === 11) {
        html = '🔔🎒 <strong>Καλή Σχολική Χρονιά!</strong> Εξερευνήστε το σχολείο στις κάρτες';
      } else if (diffEaster === -48) {
        html = '🪁 <strong>Καλή Σαρακοστή!</strong> Εξερευνήστε το σχολείο πατώντας στις κάρτες';
      } else if (diffEaster >= -8 && diffEaster <= 7) {
        html = '🕯️🌷 <strong>Καλό Πάσχα!</strong> Εξερευνήστε το σχολείο πατώντας στις κάρτες';
      } else if (diffEaster === 50) {
        html = '🕊️ <strong>Χρόνια Πολλά · Αγίου Πνεύματος!</strong> Πατήστε στις κάρτες';
      } else if ((m === 6 && d >= 16) || m === 7 || m === 8 || (m === 9 && d <= 10)) {
        html = '☀️🌊 <strong>Καλό Καλοκαίρι!</strong> Εξερευνήστε το σχολείο πατώντας στις κάρτες';
      } else if (dow === 0 || dow === 6) {
        const wkLead = m === 12 ? '🎄 Καλό γιορτινό Σαββατοκύριακο!' : '🎈 Καλό Σαββατοκύριακο!';
        html = `<strong>${wkLead}</strong> Πατήστε στις κάρτες για εξερεύνηση`;
      } else {
        let greeting = 'Καλό βράδυ', emoji = '🌙';
        if (hour >= 5 && hour < 12) { greeting = 'Καλημέρα'; emoji = '☀️'; }
        else if (hour >= 12 && hour < 17) { greeting = 'Καλό μεσημέρι'; emoji = '🍎'; }
        else if (hour >= 17 && hour < 21) { greeting = 'Καλό απόγευμα'; emoji = '☕'; }
        const fest = m === 12 ? ' 🎄' : '';
        html = `${emoji} <strong>${greeting}!${fest}</strong> Εξερευνήστε το σχολείο πατώντας στις κάρτες`;
      }

      noticeEl.innerHTML = html;
    };

    /* --- 3. ΣΒΕΛΤΟΙ ΜΕΤΡΗΤΕΣ (~750ms, Χωρίς εμφάνιση μηδενικών πριν φανούν) --- */
    const initCounters = () => {
      if (!statsWrapper) return;
      const counters = Array.from(statsWrapper.querySelectorAll('.stat-number')).filter(c => c.dataset.static !== '1');
      if (!counters.length) return;

      const noAnim = () => (
        document.documentElement.classList.contains('a11y-no-animations') ||
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      );

      if (noAnim() || !('IntersectionObserver' in window)) {
        counters.forEach(el => {
          const t = parseInt(el.getAttribute('data-target'), 10) || 0;
          const sfx = el.getAttribute('data-suffix') || '';
          if (t > 0) el.textContent = t + sfx;
          el.dataset.counted = '1';
        });
        return;
      }

      const easeOutQuart = t => 1 - Math.pow(1 - t, 4);
      const activeItems = [];
      let rafRunning = false;

      const tickAll = (now) => {
        for (let i = activeItems.length - 1; i >= 0; i--) {
          const it = activeItems[i];
          if (!it.start) it.start = now;
          const progress = Math.min((now - it.start) / it.duration, 1);
          const val = progress < 1 ? Math.round(it.target * easeOutQuart(progress)) : it.target;
          if (val !== it.lastVal || progress >= 1) {
            it.lastVal = val;
            it.el.textContent = val + it.suffix;
          }
          if (progress >= 1) {
            it.el.dataset.counted = '1';
            activeItems.splice(i, 1);
          }
        }
        if (activeItems.length > 0) requestAnimationFrame(tickAll);
        else rafRunning = false;
      };

   const startAllCounters = () => {
        const skip = noAnim();
        counters.forEach(el => {
          const target = parseInt(el.getAttribute('data-target'), 10) || 0;
          const suffix = el.getAttribute('data-suffix') || '';
          if (target <= 0 || skip) {
            if (target > 0) el.textContent = target + suffix;
            el.dataset.counted = '1';
            return;
          }
          el.textContent = '0' + suffix;
          activeItems.push({ el, target, suffix, duration: target > 100 ? 800 : 640, start: 0, lastVal: -1 });
        });
        if (activeItems.length > 0 && !rafRunning) {
          rafRunning = true;
          requestAnimationFrame(tickAll);
        }
      };

      const observer = new IntersectionObserver((entries, obs) => {
        if (!entries[0]?.isIntersecting) return;
        obs.disconnect();
        startAllCounters();
      }, { threshold: 0.1 });

      runAfterIntro(() => observer.observe(statsWrapper));
    };

    /* --- 4. ΠΛΟΥΣΙΟ MODAL (3 Επιλογές Βιβλιοθήκης, Τμήματα & 2 Πρόσφατες Δράσεις) --- */
    const collectLibraryLinks = (cardUrl) => {
      const out = [];
      const seen = new Set();
      const addLink = (rawHref, rawText, isBlank = false) => {
        if (!rawHref) return;
        const h = rawHref.trim();
        if (!h || h === '#' || h.startsWith('javascript:')) return;
        let normKey = h;
        let external = isBlank;
        try {
          const u = new URL(h, window.location.origin);
          normKey = u.origin + u.pathname.replace(/\/$/, '') + u.search;
          if (u.hostname !== window.location.hostname) external = true;
        } catch (e) {}
        if (seen.has(normKey)) return;
        seen.add(normKey);
        const cleanLabel = (rawText || '').replace(/\s+/g, ' ').trim();
        if (cleanLabel) out.push({ url: h, text: cleanLabel, blank: external });
      };

      document.querySelectorAll('#main-pill-nav .dropdown.library .dropdown-content a[href], #lib-options a[href]').forEach(a => {
        if (a.id?.includes('search') || a.getAttribute('onclick')) return;
        addLink(a.getAttribute('href'), a.textContent, a.target === '_blank');
      });

      if (cardUrl && cardUrl !== '#') addLink(cardUrl, 'Ψηφιακή Βιβλιοθήκη 📖');
      addLink(LIB_FALLBACK_URL, 'Δωρεάν Παιδικά e-Books 📚');
      return out.slice(0, 3);
    };

    const findSchoolSecondLink = (primaryUrl) => {
      let primPath = '';
      try { primPath = new URL(primaryUrl || '', window.location.origin).pathname; } catch (e) {}
      const candidates = Array.from(document.querySelectorAll('#main-pill-nav .dropdown.school .dropdown-content a[href]'));
      const preferred = candidates.find(a => {
        try {
          const u = new URL(a.href, window.location.origin);
          if (u.pathname === primPath) return false;
          return /ταξ|μαθητ|τμημ|σχολει|χωρ/i.test(a.textContent.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
        } catch (e) { return false; }
      }) || candidates.find(a => {
        try { return new URL(a.href, window.location.origin).pathname !== primPath; } catch (e) { return false; }
      });
      return preferred ? { text: preferred.textContent.replace(/\s+/g, ' ').trim(), url: preferred.href } : null;
    };

    const getRecentActions = () => {
      const items = [];
      const seen = new Set();
      const pushPost = (title, href) => {
        if (!title || !href || href === '#' || href.includes('/2026/06/12.html') || href.includes('#fb-post-')) return;
        if (seen.has(href)) return;
        seen.add(href);
        items.push({ title: decodeEnt(title).replace(/\s+/g, ' ').trim(), url: href });
      };

      if (Array.isArray(window.SliderManager?.slides)) {
        for (let i = 0; i < window.SliderManager.slides.length && items.length < 2; i++) {
          const s = window.SliderManager.slides[i];
          const t = s.el?.querySelector('.slide-title strong')?.textContent || s.entry?.title?.$t || '';
          pushPost(t, s.href);
        }
      }
      if (items.length < 2 && window.SharedBlogData?.peekCachedPostsSummary) {
        const cached = SharedBlogData.peekCachedPostsSummary();
        if (Array.isArray(cached)) {
          for (let i = 0; i < cached.length && items.length < 2; i++) {
            pushPost(cached[i][1], cached[i][2]);
          }
        }
      }
      return items.slice(0, 2);
    };

    const initModal = () => {
      if (!modalOverlay) return;
      document.body.appendChild(modalOverlay);

      const modalBox = modalOverlay.querySelector('.glass-modal-box');
      const modalIcon = document.getElementById('modalIcon');
      const modalText = document.getElementById('modalText');
      const modalBtn = document.getElementById('modalBtn');
      const modalBtn2 = document.getElementById('modalBtn2');
      const actionsWrap = modalBtn?.parentElement || modalOverlay.querySelector('.glass-modal-actions');

      let modalExtra = document.getElementById('modalExtra');
      if (!modalExtra && actionsWrap) {
        modalExtra = document.createElement('div');
        modalExtra.id = 'modalExtra';
        modalExtra.className = 'glass-modal-extra';
        actionsWrap.parentNode.insertBefore(modalExtra, actionsWrap);
      }

      let modalBtn3 = document.getElementById('modalBtn3');
      if (!modalBtn3 && actionsWrap) {
        modalBtn3 = document.createElement('a');
        modalBtn3.id = 'modalBtn3';
        modalBtn3.className = 'glass-modal-btn';
        modalBtn3.style.display = 'none';
        actionsWrap.appendChild(modalBtn3);
      }

   let lastFocusedElement = null;
      let activeModalLabel = '';

      const applyBtn = (btnEl, cfg) => {
        if (!btnEl) return;
        if (cfg && cfg.url && cfg.url !== '#') {
          btnEl.setAttribute('href', cfg.url);
          btnEl.textContent = cfg.text || 'Δείτε εδώ 🚀';
          if (cfg.blank) {
            btnEl.setAttribute('target', '_blank');
            btnEl.setAttribute('rel', 'noopener noreferrer');
          } else {
            btnEl.removeAttribute('target');
            btnEl.removeAttribute('rel');
          }
          btnEl.style.display = 'inline-flex';
        } else {
          btnEl.removeAttribute('href');
          btnEl.style.display = 'none';
        }
      };

      const renderRecentLinksIntoExtra = (posts) => {
        if (!modalExtra) return;
        if (!posts || !posts.length) {
          modalExtra.classList.remove('has-items');
          modalExtra.textContent = '';
          return;
        }
        modalExtra.textContent = '';
        const lbl = document.createElement('div');
        lbl.className = 'gm-extra-label';
        lbl.textContent = '✨ Τελευταίες Δράσεις & Νέα';
        modalExtra.appendChild(lbl);

        posts.forEach(p => {
          const a = document.createElement('a');
          a.className = 'gm-recent-link';
          a.href = p.url;
          const tSpan = document.createElement('span');
          tSpan.textContent = p.title;
          const arrSpan = document.createElement('span');
          arrSpan.textContent = '↗';
          a.append(tSpan, arrSpan);
          modalExtra.appendChild(a);
        });
        modalExtra.classList.add('has-items');
      };

   const unlockBodyScroll = () => {
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
      };

      const openModal = (label, url, triggerElement) => {
        const data = modalData[label];
        if (!data || modalOverlay.classList.contains('active')) return;

        activeModalLabel = label;
        lastFocusedElement = triggerElement;
        if (modalIcon) modalIcon.textContent = data.icon;
        if (modalText) modalText.textContent = data.text;
        renderRecentLinksIntoExtra(null);
        actionsWrap?.classList.remove('is-stacked');

        if (label === 'Βιβλιοθήκη') {
          const libLinks = collectLibraryLinks(url);
          actionsWrap?.classList.toggle('is-stacked', libLinks.length >= 3);
          applyBtn(modalBtn, libLinks[0] || { text: data.primaryBtn, url });
          applyBtn(modalBtn2, libLinks[1] || null);
          applyBtn(modalBtn3, libLinks[2] || null);
        } else if (label === 'Τμήματα') {
          const secSchool = findSchoolSecondLink(url);
          applyBtn(modalBtn, { text: data.primaryBtn, url });
          applyBtn(modalBtn2, secSchool);
          applyBtn(modalBtn3, null);
        } else {
          applyBtn(modalBtn, { text: data.primaryBtn, url });
          applyBtn(modalBtn2, data.secondaryBtn || null);
          applyBtn(modalBtn3, null);

          if (label === 'Μαθητές/τριες') {
            const immediatePosts = getRecentActions();
            if (immediatePosts.length > 0) {
              renderRecentLinksIntoExtra(immediatePosts);
            } else if (window.SharedBlogData?.getFirstPostsPage) {
              SharedBlogData.getFirstPostsPage().then(p1 => {
                if (!modalOverlay.classList.contains('active') || activeModalLabel !== 'Μαθητές/τριες') return;
                const fetched = (p1?.items || [])
                  .filter(it => it[2] && !it[2].includes('/2026/06/12.html'))
                  .slice(0, 2)
                  .map(it => ({ title: it[1], url: it[2] }));
                renderRecentLinksIntoExtra(fetched);
              }).catch(() => {});
            }
          }
        }

        if (document.body.style.overflow !== 'hidden') {
          const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
          if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;
          document.body.style.overflow = 'hidden';
        }

        modalOverlay.style.setProperty('--theme-color', data.themeColor || '#a90e0e');
        modalOverlay.classList.add('active');
        window._modalBackGuard?.open('glass-modal', () => closeModal(true), modalOverlay);

        setTimeout(() => {
          if (modalBtn && modalBtn.style.display !== 'none') modalBtn.focus({ preventScroll: true });
          else if (modalBtn2 && modalBtn2.style.display !== 'none') modalBtn2.focus({ preventScroll: true });
        }, 50);
      };

      const closeModal = (fromPop) => {
        if (!modalOverlay.classList.contains('active')) return;
        activeModalLabel = '';
        if (fromPop !== true) window._modalBackGuard?.close('glass-modal');
        modalOverlay.classList.remove('active');

        if (fromPop === true) {
          unlockBodyScroll();
          return;
        }
        if (lastFocusedElement) lastFocusedElement.focus({ preventScroll: true });
        setTimeout(() => {
          if (!modalOverlay.classList.contains('active')) unlockBodyScroll();
        }, 250);
      };

      window.addEventListener('pageshow', (ev) => {
        if (ev.persisted && !modalOverlay.classList.contains('active')) unlockBodyScroll();
      });

      window.closeGlassModal = closeModal;

      modalOverlay.addEventListener('click', (e) => {
        const blankLink = e.target.closest('a[target="_blank"]');
        if (blankLink && modalOverlay.contains(blankLink)) {
          setTimeout(() => closeModal(), 60);
        }
      });

      let isPointerDownOnOverlay = false;
      modalOverlay.addEventListener('pointerdown', (e) => {
        isPointerDownOnOverlay = (e.target === modalOverlay);
      });
      modalOverlay.addEventListener('pointerup', (e) => {
        if (isPointerDownOnOverlay && e.target === modalOverlay) closeModal();
        isPointerDownOnOverlay = false;
      });

      modalOverlay.addEventListener('touchmove', (e) => {
        if (e.target === modalOverlay && e.cancelable) e.preventDefault();
      }, { passive: false });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modalOverlay.classList.contains('active')) closeModal();
      });

      /* --- SWIPE-TO-DISMISS (Καθαρό GPU translate3d χωρίς calc(-15vh)) --- */
      if (modalBox) {
        let touchStartY = 0, currentY = 0, isDragging = false, modalDragRaf = null;

    modalBox.addEventListener('touchstart', (e) => {
          if (e.touches.length > 1) return;
          cancelAnimationFrame(modalDragRaf);
          modalDragRaf = null;
          touchStartY = e.touches[0].clientY;
          currentY = touchStartY;
          isDragging = true;
          modalBox.style.transition = 'none';
        }, { passive: true });

        modalBox.addEventListener('touchmove', (e) => {
          if (!isDragging) return;
          currentY = e.touches[0].clientY;
          if (modalBox.scrollTop > 0) {
            touchStartY = currentY;
            return;
          }
          const diffY = currentY - touchStartY;
          if (diffY > 0 && e.cancelable) e.preventDefault();

          if (!modalDragRaf) {
            modalDragRaf = window.requestAnimationFrame(() => {
              modalDragRaf = null;
              if (!isDragging) return;
              const dy = Math.max(0, currentY - touchStartY);
              modalBox.style.transform = dy > 0 ? `translate3d(0, ${dy}px, 0) scale(1)` : '';
            });
          }
        }, { passive: false });

        const finishSwipe = () => {
          cancelAnimationFrame(modalDragRaf);
          modalDragRaf = null;
          if (!isDragging) return;
          isDragging = false;
          const diffY = currentY - touchStartY;
          modalBox.style.transition = '';
          modalBox.style.transform = '';
          if (diffY > 80) closeModal();
        };

        modalBox.addEventListener('touchend', finishSwipe, { passive: true });
        modalBox.addEventListener('touchcancel', finishSwipe, { passive: true });
      }

   (statsWrapper || document).addEventListener('click', (e) => {
        let card = e.target.closest('.stat-link, .stat-glass-card');
        if (!card) return;

        if (card.classList.contains('stat-glass-card')) {
          const splitLinks = card.querySelectorAll('.stat-link');
          if (splitLinks.length >= 2) {
            const r = card.getBoundingClientRect();
            card = (e.clientX - r.left < r.width / 2) ? splitLinks[0] : splitLinks[1];
          }
        }

        const url = card.getAttribute('href');
        const label = card.querySelector('.stat-label')?.textContent.trim() || '';

        if (modalData[label]) {
          if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return;
          e.preventDefault();
          if (navigator.vibrate) navigator.vibrate(12);
          openModal(label, url, card);
          return;
        }
        if (!url || url === '#') e.preventDefault();
      });
    };

    /* --- 5. DESKTOP 3D TILT & MAGNETIC FX (0 listeners σε κινητά/tablets αφής) --- */
    const initDesktopFX = () => {
      if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

   statsWrapper?.querySelectorAll('.stat-glass-card').forEach(card => {
        let rect = null, absLeft = 0, absTop = 0, rAfId = null, resetTimer = null;

        card.addEventListener('pointerenter', (e) => {
          if (e.pointerType === 'touch') return;
          clearTimeout(resetTimer);
          card.style.transition = 'none';
          rect = card.getBoundingClientRect();
          absLeft = rect.left + window.scrollX;
          absTop = rect.top + window.scrollY;
        }, { passive: true });

        card.addEventListener('pointermove', (e) => {
          if (e.pointerType === 'touch' || !rect) return;
          const x = e.pageX - absLeft;
          const y = e.pageY - absTop;
          const rotateX = ((y - rect.height / 2) / (rect.height / 2)) * -10;
          const rotateY = ((x - rect.width / 2) / (rect.width / 2)) * 10;
          const glareX = (x / rect.width) * 100;
          const glareY = (y / rect.height) * 100;

          if (rAfId) cancelAnimationFrame(rAfId);
          rAfId = requestAnimationFrame(() => {
            card.style.transform = `perspective(1000px) translate3d(0, -6px, 0) rotateX(${rotateX.toFixed(1)}deg) rotateY(${rotateY.toFixed(1)}deg)`;
            card.style.setProperty('--glare-x', `${glareX.toFixed(0)}%`);
            card.style.setProperty('--glare-y', `${glareY.toFixed(0)}%`);
          });
        }, { passive: true });

    card.addEventListener('pointerleave', (e) => {
          if (e.pointerType === 'touch') return;
          if (rAfId) cancelAnimationFrame(rAfId);
          card.style.transition = 'transform 0.45s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
          card.style.transform = '';
          card.style.setProperty('--glare-x', '50%');
          card.style.setProperty('--glare-y', '50%');
          resetTimer = setTimeout(() => { card.style.transition = ''; }, 460);
        }, { passive: true });
      });

      modalOverlay?.querySelectorAll('.glass-modal-btn').forEach(btn => {
        let absCenterX = 0, absCenterY = 0, btnRafId = null, btnTimer = null;

        btn.addEventListener('pointerenter', (e) => {
          if (e.pointerType === 'touch') return;
          clearTimeout(btnTimer);
          if (btnRafId) cancelAnimationFrame(btnRafId);
          btn.style.transition = 'none';
          btn.style.transform = 'none';
          const r = btn.getBoundingClientRect();
          absCenterX = r.left + window.scrollX + r.width / 2;
          absCenterY = r.top + window.scrollY + r.height / 2;
        }, { passive: true });

        btn.addEventListener('pointermove', (e) => {
          if (e.pointerType === 'touch' || !absCenterX) return;
          const pullX = (e.pageX - absCenterX) * 0.18;
          const pullY = (e.pageY - absCenterY) * 0.18;
          if (btnRafId) cancelAnimationFrame(btnRafId);
          btnRafId = requestAnimationFrame(() => {
            btn.style.transition = 'transform 0.1s ease-out';
            btn.style.transform = `translate3d(${pullX.toFixed(1)}px, ${pullY.toFixed(1)}px, 0) scale(1.02)`;
          });
        }, { passive: true });

        btn.addEventListener('pointerleave', (e) => {
          if (e.pointerType === 'touch') return;
          if (btnRafId) cancelAnimationFrame(btnRafId);
          btn.style.transition = 'transform 0.35s cubic-bezier(0.25, 1, 0.5, 1)';
          btn.style.transform = '';
          btnTimer = setTimeout(() => { btn.style.transition = ''; }, 360);
        }, { passive: true });
      });
    };

    enhanceStatCards();
    initDynamicGreeting();
    initCounters();
    initModal();
    initDesktopFX();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initStoixiaModule, { once: true });
  } else {
    initStoixiaModule();
  }
})();



;(() => {
  "use strict";
 // RADIO
    const radioFirebaseConfig = {
    apiKey: "AIzaSyBgMaOIrweK1TEbftuqRxe4MR5vnQ8YSwE",
    authDomain: "radio-a01e3.firebaseapp.com",
    projectId: "radio-a01e3",
    storageBucket: "radio-a01e3.firebasestorage.app",
    messagingSenderId: "60074075391",
    appId: "1:60074075391:web:c3da8f4de9e770022618ca",
    measurementId: "G-SVR0SLHGWJ",
    databaseURL: "https://radio-a01e3-default-rtdb.europe-west1.firebasedatabase.app"
  };


  let radioApp;
  let radioDb;

  // --- CONFIGURATION ---
  const CONFIG = Object.freeze({
    loopModes: ['Κλειστή', 'Όλη η λίστα', 'Ένα τραγούδι'],
    loopClasses: ['loop-btn', 'loop-btn active-loop-all', 'loop-btn active-loop-one'],
    icons: ['🔁', '🔁', '🔂'], // <--- Μπήκε το κόμμα!
    visualizerClass: 'is-playing'
  });

const STATE = {
    loopModeIndex: 1,
    fadeInterval: null,
    targetVolume: 1,
    volumeWritable: true,
    mediaHandlersBound: false,
    isFading: false,
    isPlaying: false,
    isSwitchingTrack: false,
    inView: true,
    activeBtn: null,
    slideTimer: null,
    playToken: 0
  };

  // --- JUKEBOX MANAGER ---
  const JukeboxManager = {
    dom: {},
    validTrackBtns: [],

    toggleLoop: () => {
      if (navigator.vibrate) navigator.vibrate(10);
      STATE.loopModeIndex = (STATE.loopModeIndex + 1) % 3;
      const idx = STATE.loopModeIndex;
      const els = JukeboxManager.dom;

      if (els.loopBtn) {
        els.loopBtn.innerHTML = `${CONFIG.icons[idx]} Επανάληψη: ${CONFIG.loopModes[idx]}`;
        els.loopBtn.className = CONFIG.loopClasses[idx];
      }
      if (els.player) els.player.loop = (idx === 2);
    },

    fadeAudio: (targetVolume, duration) => {
      return new Promise((resolve) => {
        const player = JukeboxManager.dom.player;
        if (!player) return resolve();

        clearInterval(STATE.fadeInterval);

        if (document.hidden || !STATE.volumeWritable || Math.abs(targetVolume - player.volume) < 0.02) {
          STATE.isFading = false;
          try { player.volume = targetVolume; } catch (e) {}
          return resolve();
        }

        STATE.isFading = true;
        const steps = 8;
        const stepTime = Math.max(40, Math.round(duration / steps));
        const volumeStep = (targetVolume - player.volume) / steps;
        let currentStep = 0;

        STATE.fadeInterval = setInterval(() => {
          if (document.hidden) {
            clearInterval(STATE.fadeInterval);
            try { player.volume = targetVolume; } catch (e) {}
            STATE.isFading = false;
            return resolve();
          }

          currentStep++;
          const newVol = Math.max(0, Math.min(1, player.volume + volumeStep));
          try { player.volume = newVol; } catch (e) {
            clearInterval(STATE.fadeInterval);
            STATE.volumeWritable = false;
            STATE.isFading = false;
            return resolve();
          }

          if (currentStep >= steps || (volumeStep > 0 && newVol >= targetVolume) || (volumeStep < 0 && newVol <= targetVolume)) {
            clearInterval(STATE.fadeInterval);
            try { player.volume = targetVolume; } catch (e) {}
            STATE.isFading = false;
            resolve();
          }
        }, stepTime);
      });
    },

  // --- 2. ΟΘΟΝΗ ΚΛΕΙΔΩΜΑΤΟΣ (MEDIA SESSION) ---
    setupMediaSession: (title) => {
      if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
      navigator.mediaSession.metadata = new MediaMetadata({
        title: title || 'Radio Δ.Σ. Περίστασης',
        artist: 'Δ.Σ. Περίστασης',
        album: 'Radio & Podcast',
        artwork: [
          { src: 'https://cdn-icons-png.flaticon.com/512/1256/1256083.png', sizes: '512x512', type: 'image/png' }
        ]
      });
      if (STATE.mediaHandlersBound) return;
      STATE.mediaHandlersBound = true;
      [
        ['play', () => JukeboxManager.dom.player.play().catch(() => {})],
        ['pause', () => JukeboxManager.dom.player.pause()],
        ['nexttrack', () => JukeboxManager.playNextOrPrev(1)],
        ['previoustrack', () => JukeboxManager.playNextOrPrev(-1)]
      ].forEach(([act, fn]) => {
        try { navigator.mediaSession.setActionHandler(act, fn); } catch (e) {}
      });
    },
   // ΜΕΤΑ:
 // --- 3. ΜΑΓΝΗΤΙΚΑ ΚΟΥΜΠΙΑ (Αυστηρά μόνο Desktop ποντίκι με rAF & 0 dataset writes) ---
    setupSensors: () => {
      if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
      const buttons = [...JukeboxManager.validTrackBtns, JukeboxManager.dom.moreBtn].filter(b => b && !b.hidden);

      buttons.forEach(btn => {
        let magnetTimeout = null;
        let rafId = null;
        let centerX = 0, centerY = 0;

        btn.addEventListener('pointerenter', (e) => {
          if (e.pointerType === 'touch') return;
          clearTimeout(magnetTimeout);
          const prev = btn.style.transform;
          btn.style.transform = 'none';
          const rect = btn.getBoundingClientRect();
          centerX = rect.left + window.scrollX + rect.width / 2;
          centerY = rect.top + window.scrollY + rect.height / 2;
          btn.style.transform = prev;
        }, { passive: true });

        btn.addEventListener('pointermove', (e) => {
          if (e.pointerType === 'touch' || !centerX) return;
          const tx = (e.pageX - centerX) * 0.25;
          const ty = (e.pageY - centerY) * 0.25;
          if (rafId) cancelAnimationFrame(rafId);
          rafId = window.requestAnimationFrame(() => {
            rafId = null;
            btn.style.transition = 'transform 0.1s ease-out';
            btn.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
          });
        }, { passive: true });

        btn.addEventListener('pointerleave', (e) => {
          if (e.pointerType === 'touch') return;
          if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
          btn.style.transition = 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
          btn.style.transform = 'translate3d(0, 0, 0)';
          magnetTimeout = setTimeout(() => {
            btn.style.transition = '';
            btn.style.transform = '';
          }, 420);
        }, { passive: true });
      });
    },

    // --- 4. ΕΞΥΠΝΗ ΕΝΔΕΙΞΗ ΑΚΡΟΑΤΩΝ (Με sessionStorage cache 2 λεπτών) ---
    setupPulse: () => {
      const header = JukeboxManager.dom.container?.querySelector('.juke-header');
      if (!header) return;

      const pulseDiv = document.createElement('div');
      pulseDiv.className = 'juke-status-pill';
      header.parentNode.insertBefore(pulseDiv, header.nextSibling);

      const RADIO_CNT_KEY = 'dimper_radio_cnt_v1';
      let lastRenderedCount = -1;

      const renderListenerStatus = (count) => {
        const safeCount = Math.max(0, Number(count) || 0);
        if (safeCount === lastRenderedCount) return;
        lastRenderedCount = safeCount;

        if (safeCount > 0) {
          const word = safeCount === 1 ? 'ακούει τώρα' : 'ακούνε τώρα';
          pulseDiv.classList.add('is-live');
          pulseDiv.innerHTML = `<span class="juke-live-dot" aria-hidden="true"></span><span>ON AIR · ${safeCount} ${word}</span>`;
        } else {
          pulseDiv.classList.remove('is-live');
          pulseDiv.textContent = '📡 Σχολική Συχνότητα · Έτοιμο για ακρόαση';
        }
      };

      renderListenerStatus(0);

      const isBot = navigator.webdriver || /bot|crawler|spider|lighthouse|pagespeed|gtmetrix|ptst|headless|chrome-lighthouse/i.test(navigator.userAgent);
      if (isBot) return;

      const playerEl = JukeboxManager.dom.player;

      const connectFirebase = () => {
        try {
          radioApp = !firebase.apps.find(app => app.name === 'radioApp')
            ? firebase.initializeApp(radioFirebaseConfig, 'radioApp')
            : firebase.app('radioApp');

          radioDb = firebase.database(radioApp);
          const db = radioDb;
          const listenersRef = db.ref('jukebox_active_listeners');
          const connectedRef = db.ref('.info/connected');

          let isConnectedToFb = false;
          let myConnectionRef = null;
          let pauseLeaveTimer = null;

       const forceDisconnect = () => {
            if (myConnectionRef) {
              try { myConnectionRef.remove(); } catch (e) {}
              myConnectionRef = null;
            }
          };
          const onPageHide = (ev) => { if (!ev.persisted) forceDisconnect(); };

          const syncMyPresence = (isPlaying) => {
            clearTimeout(pauseLeaveTimer);
            if (isPlaying && isConnectedToFb) {
              if (!myConnectionRef) {
                myConnectionRef = listenersRef.push();
                myConnectionRef.onDisconnect().remove();
                myConnectionRef.set(true);
              }
            } else if (!isPlaying && myConnectionRef) {
              pauseLeaveTimer = setTimeout(() => {
                if (playerEl && playerEl.paused && !STATE.isSwitchingTrack) forceDisconnect();
              }, 2500);
            }
          };

          connectedRef.on('value', (snap) => {
            isConnectedToFb = (snap.val() === true);
            if (isConnectedToFb) {
              forceDisconnect();
              if (playerEl && !playerEl.paused) syncMyPresence(true);
            window.removeEventListener('beforeunload', forceDisconnect);
              window.addEventListener('beforeunload', forceDisconnect);
              window.removeEventListener('pagehide', onPageHide);
              window.addEventListener('pagehide', onPageHide);
            } else {
              myConnectionRef = null;
            }
          });

          playerEl?.addEventListener('playing', () => syncMyPresence(true));
          playerEl?.addEventListener('pause', () => { if (!STATE.isSwitchingTrack) syncMyPresence(false); });
          playerEl?.addEventListener('ended', () => {
            if (STATE.loopModeIndex === 0) syncMyPresence(false);
          });

          listenersRef.on('value', (snapshot) => {
            const total = snapshot.numChildren() || 0;
            renderListenerStatus(total);
            try { sessionStorage.setItem(RADIO_CNT_KEY, JSON.stringify({ ts: Date.now(), c: total })); } catch (e) {}
          });
        } catch (e) {
          renderListenerStatus(0);
        }
      };

      let attempts = 0;
      let liveConnected = false;
      const checkAndConnect = () => {
        if (typeof firebase !== 'undefined' && typeof firebase.database === 'function') {
          connectFirebase();
        } else if (attempts < 20) {
          attempts++;
          setTimeout(checkAndConnect, 500);
        }
      };

      const startLivePresence = () => {
        if (liveConnected) return;
        liveConnected = true;
        window.ensureFirebaseLoaded().then(checkAndConnect);
      };

      if (playerEl && !playerEl.paused) {
        startLivePresence();
        return;
      }
      playerEl?.addEventListener('play', startLivePresence, { once: true });

      try {
        const cachedRaw = sessionStorage.getItem(RADIO_CNT_KEY);
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw);
          if (parsed && (Date.now() - parsed.ts < 120000)) {
            renderListenerStatus(parsed.c);
            return;
          }
        }
      } catch (e) {}

      const ctrl = new AbortController();
      const restTimer = setTimeout(() => ctrl.abort(), 4000);
      fetch(`${radioFirebaseConfig.databaseURL}/jukebox_active_listeners.json`, { signal: ctrl.signal })
        .then(r => (r.ok ? r.json() : null))
        .then(data => {
          clearTimeout(restTimer);
          if (liveConnected) return;
          const total = (data && typeof data === 'object' && !data.error) ? Object.keys(data).length : 0;
          renderListenerStatus(total);
          try { sessionStorage.setItem(RADIO_CNT_KEY, JSON.stringify({ ts: Date.now(), c: total })); } catch (e) {}
        })
        .catch(() => {
          clearTimeout(restTimer);
        });
    },

    // --- 5. ΑΙΩΡΟΥΜΕΝΟ ΧΑΠΙ ΑΚΡΟΑΣΗΣ (Lazy DOM: 0 KB RAM μέχρι το 1ο Play) ---
    ensureFloatingPill: () => {
      if (JukeboxManager.dom.pill) return JukeboxManager.dom.pill;
      const pill = document.createElement('div');
      pill.id = 'juke-floating-pill';
      pill.setAttribute('role', 'region');
      pill.setAttribute('aria-label', 'Μίνι χειριστήριο ραδιοφώνου');
      pill.innerHTML =
        '<button type="button" class="jfp-jump" title="Μετάβαση στο Ραδιόφωνο">' +
          '<span class="jfp-dot" aria-hidden="true"></span>' +
          '<span class="jfp-title"></span>' +
        '</button>' +
        '<button type="button" class="jfp-btn jfp-pause" aria-label="Παύση" title="Παύση">⏸</button>' +
        '<button type="button" class="jfp-btn jfp-next" aria-label="Επόμενο κομμάτι" title="Επόμενο">⏭</button>';

      const titleEl = pill.querySelector('.jfp-title');
      if (titleEl && JukeboxManager.dom.textTarget) {
        titleEl.textContent = JukeboxManager.dom.textTarget.textContent;
      }

      pill.querySelector('.jfp-jump')?.addEventListener('click', () => {
        if (navigator.vibrate) navigator.vibrate(10);
        JukeboxManager.dom.container?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });

      pill.querySelector('.jfp-pause')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (navigator.vibrate) navigator.vibrate(12);
        STATE.isSwitchingTrack = false;
        clearInterval(STATE.fadeInterval);
        STATE.isFading = false;
        JukeboxManager.dom.player?.pause();
      });

      pill.querySelector('.jfp-next')?.addEventListener('click', (e) => {
        e.stopPropagation();
        JukeboxManager.playNextOrPrev(1);
      });

      document.body.appendChild(pill);
      JukeboxManager.dom.pill = pill;
      JukeboxManager.dom.pillTitle = titleEl;
      return pill;
    },

    syncFloatingPill: () => {
      const shouldShow = STATE.isPlaying && !STATE.inView;
      if (!shouldShow && !JukeboxManager.dom.pill) return;
      const pill = JukeboxManager.ensureFloatingPill();
      pill.classList.toggle('is-visible', shouldShow);
    },

    setupViewportWatcher: () => {
      const container = JukeboxManager.dom.container;
      if (!container || !('IntersectionObserver' in window)) return;
      new IntersectionObserver((entries) => {
        STATE.inView = Boolean(entries[0]?.isIntersecting);
        JukeboxManager.syncFloatingPill();
      }, { threshold: 0.08 }).observe(container);
    },

    // --- 6. ΕΣΩΤΕΡΙΚΗ ΕΝΑΛΛΑΓΗ ΚΟΜΜΑΤΙΟΥ (Μόνο στη λωρίδα τίτλου, 0% card reflow) ---
    animateTrackSlide: (direction) => {
      const disp = JukeboxManager.dom.display;
      if (!disp || document.documentElement.classList.contains('a11y-no-animations')) {
        JukeboxManager.playNextOrPrev(direction);
        return;
      }
      clearTimeout(STATE.slideTimer);
      const outX = direction > 0 ? -34 : 34;
      disp.style.transition = 'transform 0.13s ease-in, opacity 0.13s ease-in';
      disp.style.transform = `translate3d(${outX}px, 0, 0)`;
      disp.style.opacity = '0';

      STATE.slideTimer = setTimeout(() => {
        JukeboxManager.playNextOrPrev(direction);
        disp.style.transition = 'none';
        disp.style.transform = `translate3d(${-outX}px, 0, 0)`;
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            disp.style.transition = 'transform 0.18s cubic-bezier(0.2, 0.9, 0.3, 1), opacity 0.18s ease-out';
            disp.style.transform = 'translate3d(0, 0, 0)';
            disp.style.opacity = '1';
            STATE.slideTimer = setTimeout(() => {
              disp.style.transition = '';
              disp.style.transform = '';
              disp.style.opacity = '';
            }, 200);
          });
        });
      }, 135);
    },

    setupSwipeSupport: () => {
      const container = JukeboxManager.dom.container;
      const disp = JukeboxManager.dom.display;
      if (!container || !disp) return;

      container.style.touchAction = 'pan-y';

      let startX = 0, startY = 0, currentX = 0;
      let isDragging = false, isVerticalScrolling = false, isHorizontalSwiping = false;
      let swipeRaf = null;
      const SWIPE_THRESHOLD = 65;

      const resetPillTransform = () => {
        disp.style.transition = 'transform 0.2s ease-out, opacity 0.2s ease-out';
        disp.style.transform = 'translate3d(0, 0, 0)';
        disp.style.opacity = '1';
        clearTimeout(STATE.slideTimer);
        STATE.slideTimer = setTimeout(() => {
          disp.style.transition = '';
          disp.style.transform = '';
          disp.style.opacity = '';
        }, 210);
      };

    const handleDragStart = (e) => {
        container.dataset.hasMoved = 'false';
        if ((e.touches && e.touches.length > 1) || e.target.closest('.loop-btn, .juke-playlist, #toggle-more-btn, audio, .extra-tracks-wrapper, input')) return;

        clearTimeout(STATE.slideTimer);
        startX = e.touches ? e.touches[0].clientX : e.clientX;
        startY = e.touches ? e.touches[0].clientY : e.clientY;
        currentX = 0;
        isDragging = true;
        isVerticalScrolling = false;
        isHorizontalSwiping = false;
        if (!e.touches) bindMouseDrag(true);
        disp.style.transition = 'none';
      };

      const handleDragMove = (e) => {
        if (!isDragging || isVerticalScrolling) return;

        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        currentX = clientX - startX;
        const currentY = clientY - startY;

        if (Math.abs(currentX) < 10 && Math.abs(currentY) < 10) return;
        container.dataset.hasMoved = 'true';

        if (!isHorizontalSwiping && !isVerticalScrolling) {
          if (Math.abs(currentY) > Math.abs(currentX)) {
            cancelAnimationFrame(swipeRaf);
            swipeRaf = null;
            isVerticalScrolling = true;
            disp.style.transition = '';
            disp.style.transform = '';
            disp.style.opacity = '';
            return;
          }
          isHorizontalSwiping = true;
        }

        if (!swipeRaf) {
          swipeRaf = window.requestAnimationFrame(() => {
            swipeRaf = null;
            if (!isDragging || isVerticalScrolling) return;
            const shift = Math.max(-50, Math.min(50, currentX * 0.38));
            disp.style.transform = `translate3d(${shift.toFixed(1)}px, 0, 0)`;
            disp.style.opacity = (1 - Math.abs(shift) / 115).toFixed(2);
          });
        }
      };

      const handleDragEnd = () => {
        bindMouseDrag(false);
        cancelAnimationFrame(swipeRaf);
        swipeRaf = null;
        if (!isDragging) return;
        isDragging = false;

        if (isVerticalScrolling || !isHorizontalSwiping) {
          currentX = 0;
          return;
        }

        if (currentX < -SWIPE_THRESHOLD) {
          JukeboxManager.animateTrackSlide(1);
        } else if (currentX > SWIPE_THRESHOLD) {
          JukeboxManager.animateTrackSlide(-1);
        } else {
          resetPillTransform();
        }
        currentX = 0;
      };

      container.addEventListener('touchstart', handleDragStart, { passive: true });
      container.addEventListener('touchmove', handleDragMove, { passive: true });
      container.addEventListener('touchend', handleDragEnd, { passive: true });
      container.addEventListener('touchcancel', handleDragEnd, { passive: true });

      let mouseDragBound = false;
      function bindMouseDrag(active) {
        if (active === mouseDragBound) return;
        mouseDragBound = active;
        const fn = active ? 'addEventListener' : 'removeEventListener';
        window[fn]('mousemove', handleDragMove);
        window[fn]('mouseup', handleDragEnd);
        window[fn]('mouseleave', handleDragEnd);
      }

      container.addEventListener('dragstart', (e) => e.preventDefault());
      container.addEventListener('mousedown', handleDragStart);
    },

    // --- 7. O(1) ΕΝΑΛΛΑΓΗ ΚΟΜΜΑΤΙΟΥ ΧΩΡΙΣ DOM QUERIES ---
    playNextOrPrev: (direction) => {
      const list = JukeboxManager.validTrackBtns;
      if (!list.length) return;

      const curIdx = STATE.activeBtn ? list.indexOf(STATE.activeBtn) : (direction === 1 ? -1 : 0);
      const nextIdx = (curIdx + direction + list.length) % list.length;
      const targetBtn = list[nextIdx];
      if (!targetBtn || (targetBtn === STATE.activeBtn && !JukeboxManager.dom.player.ended)) return;

      const targetUrl = targetBtn.dataset.url || '';
      const targetName = targetBtn.dataset.name || targetBtn.textContent.trim() || 'Άγνωστο Κομμάτι';
      JukeboxManager.playTrack(targetBtn, targetUrl, targetName);
    },

    init: () => {
      JukeboxManager.dom = {
        container: document.querySelector('.jukebox-container'),
        playlist: document.querySelector('.juke-playlist'),
        player: document.getElementById('main-juke-player'),
        source: document.getElementById('juke-audio-source'),
        display: document.getElementById('juke-track-display'),
        textTarget: document.getElementById('juke-text-target'),
        visualizer: document.getElementById('juke-visualizer'),
        wrapper: document.getElementById('extra-tracks-wrapper'),
        loopBtn: document.getElementById('loop-btn'),
        moreBtn: document.getElementById('toggle-more-btn'),
        pill: null,
        pillTitle: null
      };

      const els = JukeboxManager.dom;
      if (!els.player) return;

      const isValidTrackUrl = (u) => Boolean(u && u.trim() !== '' && u.trim() !== '#' && !u.includes('LINK_'));
      let validExtraCount = 0;
      JukeboxManager.validTrackBtns = [];

      els.container?.querySelectorAll('.playlist-btn[data-url], .extra-track-btn[data-url]').forEach(btn => {
        if (!isValidTrackUrl(btn.dataset.url)) {
          btn.hidden = true;
          btn.setAttribute('aria-hidden', 'true');
        } else {
          JukeboxManager.validTrackBtns.push(btn);
          if (btn.classList.contains('track-active')) STATE.activeBtn = btn;
          if (btn.classList.contains('extra-track-btn')) validExtraCount++;
        }
      });
      if (els.moreBtn && validExtraCount === 0) {
        els.moreBtn.style.display = 'none';
      }

      if (els.player.volume > 0.05 && els.player.volume <= 1) {
        STATE.targetVolume = els.player.volume;
      } else {
        STATE.targetVolume = 1;
        try { els.player.volume = 1; } catch (e) {}
      }

      els.player.loop = (STATE.loopModeIndex === 2);

      const setOnAirUI = (playing) => {
        STATE.isPlaying = playing;
        els.visualizer?.classList.toggle(CONFIG.visualizerClass, playing);
        els.container?.classList.toggle('is-on-air', playing);
        JukeboxManager.syncFloatingPill();
      };

      els.player.addEventListener('ended', JukeboxManager.handleTrackEnd);

      els.player.addEventListener('error', () => {
        if (els.textTarget) els.textTarget.textContent = "⚠️ Σφάλμα Δικτύου / Αποτυχία";
        STATE.isSwitchingTrack = false;
        setOnAirUI(false);
        STATE.isFading = false;
      });

    els.player.addEventListener('playing', () => {
        STATE.isSwitchingTrack = false;
        const curTitle = els.textTarget?.textContent || '';
        if (els.pillTitle && curTitle) els.pillTitle.textContent = curTitle;
        JukeboxManager.setupMediaSession(curTitle);
        setOnAirUI(true);
      });
      els.player.addEventListener('pause', () => {
        if (!STATE.isSwitchingTrack) {
          clearInterval(STATE.fadeInterval);
          STATE.isFading = false;
          setOnAirUI(false);
        }
      });
      els.player.addEventListener('waiting', () => els.visualizer?.classList.remove(CONFIG.visualizerClass));

      document.addEventListener('pointerdown', (e) => {
        if (els.wrapper?.classList.contains('open') && !els.wrapper.contains(e.target) && (!els.moreBtn || !els.moreBtn.contains(e.target))) {
          els.wrapper.classList.remove('open');
        }
      }, { passive: true });

      if (els.loopBtn) els.loopBtn.addEventListener('click', JukeboxManager.toggleLoop);

      if (els.moreBtn) {
        els.moreBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          els.wrapper.classList.toggle('open');
        });
      }

  (els.container || document).addEventListener('click', JukeboxManager.handleGlobalClick);

      els.player.addEventListener('volumechange', () => {
        if (!STATE.isFading && els.player.volume >= 0 && els.player.volume <= 1) {
          STATE.targetVolume = els.player.volume;
        }
      });

      JukeboxManager.setupSensors();
      JukeboxManager.setupViewportWatcher();
      JukeboxManager.setupSwipeSupport();
      JukeboxManager.setupPulse();
    },

  playTrack: (button, url, name) => {
      if (navigator.vibrate) navigator.vibrate(15);
      const els = JukeboxManager.dom;
      const willPlay = !(button && button === STATE.activeBtn && !els.player.paused);
      if (willPlay) {
        document.querySelectorAll('.yt-lite-box.is-playing iframe, #yt-player, #yt-player-mobile').forEach(pauseYtIframe);
        if ('speechSynthesis' in window && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
          window.speechSynthesis.cancel();
        }
      }

      if (button && button === STATE.activeBtn) {
        if (els.player.error) els.player.load();

        if (els.player.paused) {
          if (els.player.ended) els.player.currentTime = 0;
          clearInterval(STATE.fadeInterval);
          STATE.isFading = true;
          STATE.playToken++;
          const currentToken = STATE.playToken;

          try {
            els.player.volume = 0;
            if (els.player.volume > 0.01) STATE.volumeWritable = false;
          } catch (e) {
            STATE.volumeWritable = false;
          }

          els.player.play().then(() => {
            if (currentToken !== STATE.playToken) return;
            JukeboxManager.fadeAudio(STATE.targetVolume, 550);
          }).catch(() => {
            if (currentToken !== STATE.playToken) return;
            STATE.isFading = false;
            try { els.player.volume = STATE.targetVolume; } catch (e) {}
          });
       } else {
          STATE.playToken++;
          STATE.isSwitchingTrack = false;
          clearInterval(STATE.fadeInterval);
          STATE.isFading = false;
          els.player.pause();
        }
        return;
      }

      STATE.isSwitchingTrack = true;
      els.player.pause();
      els.player.src = url;
      els.player.load();

      if (els.textTarget) els.textTarget.textContent = name;
      if (els.pillTitle) els.pillTitle.textContent = name;
      JukeboxManager.setupMediaSession?.(name);

      clearInterval(STATE.fadeInterval);
      STATE.isFading = true;
      STATE.playToken++;
      const currentToken = STATE.playToken;

      try {
        els.player.muted = false;
        if (STATE.volumeWritable) {
          els.player.volume = 0;
          if (els.player.volume > 0.01) STATE.volumeWritable = false;
        }
      } catch (e) {
        STATE.volumeWritable = false;
      }

      els.player.play().then(() => {
        if (currentToken !== STATE.playToken) return;
        STATE.isSwitchingTrack = false;
        JukeboxManager.fadeAudio(STATE.targetVolume, 550);
      }).catch(err => {
        if (currentToken !== STATE.playToken) return;
        STATE.isSwitchingTrack = false;

      if (err.name === 'AbortError') {
          try { els.player.volume = STATE.targetVolume; } catch (e) {}
          STATE.isFading = false;
          if (els.player.paused) {
            STATE.isPlaying = false;
            els.visualizer?.classList.remove(CONFIG.visualizerClass);
            els.container?.classList.remove('is-on-air');
            JukeboxManager.syncFloatingPill();
          }
          return;
        }

        STATE.isPlaying = false;
        els.visualizer?.classList.remove(CONFIG.visualizerClass);
        els.container?.classList.remove('is-on-air');
        JukeboxManager.syncFloatingPill();
        try { els.player.volume = STATE.targetVolume; } catch (e) {}
        STATE.isFading = false;
      });

      if (STATE.activeBtn && STATE.activeBtn !== button) {
        STATE.activeBtn.classList.remove('track-active');
      }
      STATE.activeBtn = button || null;
      if (button) {
        button.classList.add('track-active');
        const isExtra = button.classList.contains('extra-track-btn');
        els.moreBtn?.classList.toggle('has-active-extra', isExtra);
        const pillToCenter = isExtra ? els.moreBtn : button;
      if (STATE.inView && pillToCenter && els.playlist) {
          window.requestAnimationFrame(() => {
            if (els.playlist.scrollWidth > els.playlist.clientWidth + 4) {
              const targetLeft = pillToCenter.offsetLeft - (els.playlist.clientWidth / 2) + (pillToCenter.offsetWidth / 2);
              els.playlist.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
            }
          });
        }
      }
    },

    handleTrackEnd: () => {
      const els = JukeboxManager.dom;

      if (STATE.loopModeIndex === 1) {
        JukeboxManager.playNextOrPrev(1);
      } else if (STATE.loopModeIndex === 0) {
        STATE.isSwitchingTrack = false;
        STATE.isPlaying = false;
        els.visualizer?.classList.remove(CONFIG.visualizerClass);
        els.container?.classList.remove('is-on-air');
        JukeboxManager.syncFloatingPill();
      }
    },

handleGlobalClick: (e) => {
      const els = JukeboxManager.dom;
      const container = els.container;
      if (container && container.dataset.hasMoved === 'true') {
          container.dataset.hasMoved = 'false';
          if (container.contains(e.target)) {
              e.preventDefault();
          }
          return;
      }

      const trackBtn = e.target.closest('.playlist-btn[data-url], .extra-track-btn[data-url]');
      if (trackBtn) {
        const url = trackBtn.dataset.url;
        const name = trackBtn.dataset.name || trackBtn.textContent.trim() || "Άγνωστο Κομμάτι";
        if (url && url.trim() !== "" && !url.includes('LINK_')) {
             JukeboxManager.playTrack(trackBtn, url, name);
        }
        if (els.wrapper && els.wrapper.classList.contains('open')) {
            els.wrapper.classList.remove('open');
        }
        return; 
      }

      if (els.wrapper && els.wrapper.classList.contains('open')) {
         if (!els.wrapper.contains(e.target) && (!els.moreBtn || !els.moreBtn.contains(e.target))) {
           els.wrapper.classList.remove('open');
         }
      }
    }
  };

  // Bulletproof Φόρτωση
const bootJukebox = () => {
    const jukeBox = document.querySelector('.jukebox-container');
    if (!jukeBox) return;
    observeNearStable(jukeBox, JukeboxManager.init, "400px");
  };

scheduleBelowFold(bootJukebox);

})();

;(() => {
  "use strict";

  // LIVE
  const CONFIG = {
    schedule: [
      { start: "08:15", end: "09:00", name: "1η Διδακτική", type: "class", nextIsBreak: false },
      { start: "09:00", end: "09:40", name: "2η Διδακτική", type: "class", nextIsBreak: true },
      { start: "09:40", end: "10:00", name: "1ο Διάλειμμα", type: "break" },
      { start: "10:00", end: "10:45", name: "3η Διδακτική", type: "class", nextIsBreak: false },
      { start: "10:45", end: "11:30", name: "4η Διδακτική", type: "class", nextIsBreak: true },
      { start: "11:30", end: "11:45", name: "2ο Διάλειμμα", type: "break" },
      { start: "11:45", end: "12:25", name: "5η Διδακτική", type: "class", nextIsBreak: true },
      { start: "12:25", end: "12:35", name: "3ο Διάλειμμα", type: "break" },
      { start: "12:35", end: "13:15", name: "6η Διδακτική", type: "class", nextIsBreak: false }
    ],
    schoolStartSecs: 0,
    schoolEndSecs: 0,
    schoolEndMins: 0,
    timeThresholds: {
      afternoon: 13 * 60 + 15,
      evening: 17 * 60,
      nightStart: 21,
      nightEnd: 8
    },
    radarMessages: {}
  };

  const STATE = {
    isShowingRadar: false,
    isScanning: false,
    radarTimeout: null,
    radarScanTimeout: null,
    usedMessages: {},
    lastMessageIndex: {},
    isHovering: false,
    touchTimeout: null,
    typewriterInterval: null,
    gyroEnabled: false,
    gyroListening: false,
    gyroTicking: false,
    inView: true,
    progVisible: false,
    minimapVisible: false,
    skyPhase: "sky-morning",
    lastMainColor: "",
    lastSubRender: "",
    lastScale: "",
    inspectedIndex: -1,
    isTouchInspect: false,
    inspectTimeout: null
  };

  const DOM = {
    mainEl: null, subEl: null, progBg: null, progFill: null,
    liveDot: null, trackerTitle: null, trackerBox: null, minimap: null
  };

  let _holidayCacheKey = -1;
  let _holidayCacheVal = null;
  let _elSegmenter = null;

  const Utils = {
    timeToMins: (timeStr) => {
      const [hours, minutes] = timeStr.split(/[:.]/);
      return parseInt(hours, 10) * 60 + parseInt(minutes, 10);
    },

    // Απομνημόνευση ανά ημερομηνία: τρέχει 1 φορά την ημέρα αντί για 120 φορές/λεπτό
    getHolidayStatus: (now) => {
      const year = now.getFullYear(), month = now.getMonth(), date = now.getDate();
      const dayKey = year * 10000 + month * 100 + date;
      if (_holidayCacheKey === dayKey) return _holidayCacheVal;

      let res = null;
      if (month === 9 && date === 28) res = { main: "28η Οκτωβρίου 🇬🇷", sub: "Ζήτω η 28η Οκτωβρίου! Το σχολείο είναι κλειστό." };
      else if (month === 10 && date === 17) res = { main: "17η Νοεμβρίου 🎗️", sub: "Επέτειος Πολυτεχνείου. Ημέρα μνήμης." };
      else if (month === 2 && date === 25) res = { main: "25η Μαρτίου 🇬🇷", sub: "Ζήτω η 25η Μαρτίου! Χρόνια Πολλά!" };
      else if (month === 4 && date === 1) res = { main: "Πρωτομαγιά 🌺", sub: "Καλό μήνα! Το σχολείο είναι κλειστό σήμερα." };
      else if ((month === 11 && date >= 24) || (month === 0 && date <= 7)) res = { main: "Καλά Χριστούγεννα! 🎄✨", sub: "Καλές γιορτές και ευτυχισμένο το νέο έτος!" };
      else if ((month === 5 && date >= 16) || month === 6 || month === 7 || (month === 8 && date <= 10)) res = { main: "Καλό Καλοκαίρι! ☀️⛱️", sub: "Ραντεβού τον Σεπτέμβριο! Καλές βουτιές!" };
      else {
        const a = year % 19, b = year % 4, c = year % 7;
        const d = (19 * a + 15) % 30, e = (2 * b + 4 * c + 6 * d + 6) % 7;
        let pDay = 22 + d + e + 13, pMonth = 3;
        if (pDay > 31) { pDay -= 31; pMonth = 4; if (pDay > 30) { pDay -= 30; pMonth = 5; } }

        const easterStart = new Date(year, pMonth - 1, pDay - 6);
        const easterEnd = new Date(year, pMonth - 1, pDay + 7, 23, 59, 59);

        if (now >= easterStart && now <= easterEnd) {
          res = { main: "Καλό Πάσχα! 🐣🌷", sub: "Το σχολείο είναι κλειστό για τις διακοπές του Πάσχα." };
        } else {
          const cleanMonday = new Date(year, pMonth - 1, pDay - 48);
          if (date === cleanMonday.getDate() && month === cleanMonday.getMonth()) {
            res = { main: "Καθαρά Δευτέρα 🪁", sub: "Καλά Κούλουμα! Το σχολείο είναι κλειστό." };
          } else {
            const holySpirit = new Date(year, pMonth - 1, pDay + 50);
            if (date === holySpirit.getDate() && month === holySpirit.getMonth()) {
              res = { main: "Αγίου Πνεύματος 🙏", sub: "Τριήμερο Αγίου Πνεύματος. Το σχολείο είναι κλειστό." };
            }
          }
        }
      }

      _holidayCacheKey = dayKey;
      _holidayCacheVal = res;
      return res;
    }
  };

  let _radarLoadPromise = null;
  const ensureRadarMessages = () => {
    if (Object.keys(CONFIG.radarMessages).length > 0) return Promise.resolve();
    if (_radarLoadPromise) return _radarLoadPromise;

    const RADAR_CACHE_KEY = "dimper_live_radar_v1";
    try {
      const raw = sessionStorage.getItem(RADAR_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (Date.now() - parsed.ts < 1800000) && parsed.msgs) {
          CONFIG.radarMessages = parsed.msgs;
          return Promise.resolve();
        }
      }
    } catch (e) {}

    _radarLoadPromise = fetch("https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/live.json")
      .then(r => r.json())
      .then(data => {
        if (data?.radarMessages) {
          CONFIG.radarMessages = data.radarMessages;
          try { sessionStorage.setItem(RADAR_CACHE_KEY, JSON.stringify({ ts: Date.now(), msgs: data.radarMessages })); } catch (e) {}
        }
      })
      .catch(() => {})
      .finally(() => { _radarLoadPromise = null; });

    return _radarLoadPromise;
  };

  const AppManager = {
    init: () => {
      DOM.mainEl = document.getElementById("bell-main");
      if (!DOM.mainEl) return;

      CONFIG.schedule.forEach(slot => {
        slot.startMins = Utils.timeToMins(slot.start);
        slot.endMins = Utils.timeToMins(slot.end);
        slot.durationMins = slot.endMins - slot.startMins;
        slot.startSecs = slot.startMins * 60;
        slot.endSecs = slot.endMins * 60;
      });
      CONFIG.schoolStartSecs = CONFIG.schedule[0].startSecs;
      CONFIG.schoolEndSecs = CONFIG.schedule[CONFIG.schedule.length - 1].endSecs;
      CONFIG.schoolEndMins = CONFIG.schedule[CONFIG.schedule.length - 1].endMins;

      DOM.subEl = document.getElementById("bell-sub");
      DOM.progBg = document.getElementById("bell-progress-bg");
      DOM.progFill = document.getElementById("bell-progress-fill");
      DOM.liveDot = document.getElementById("liveDot");
      DOM.trackerTitle = document.getElementById("trackerTitle");
      DOM.trackerBox = document.getElementById("bellTracker");
      DOM.minimap = document.getElementById("dayMinimap");

      if (DOM.minimap) {
        AppManager.buildMiniMap();
        // Event Delegation: 1 ακροατής για όλο τον χρονοχάρακα, απομονωμένος από το Ραντάρ
        DOM.minimap.addEventListener("pointerover", (e) => {
          if (e.pointerType !== "mouse") return;
          const seg = e.target.closest(".minimap-segment");
          if (seg) AppManager.inspectSlot(Number(seg.dataset.idx), false);
        });
        DOM.minimap.addEventListener("pointerleave", (e) => {
          if (e.pointerType !== "mouse") return;
          AppManager.clearInspection(false);
        });
     DOM.minimap.addEventListener("click", (e) => {
          const seg = e.target.closest(".minimap-segment");
          if (!seg) return;
          const idx = Number(seg.dataset.idx);
          if (STATE.inspectedIndex === idx && STATE.isTouchInspect) {
            AppManager.clearInspection(false);
          } else {
            AppManager.inspectSlot(idx, true);
          }
        });
      }

      AppManager.startClockSync();

      if (DOM.trackerBox) {
        DOM.trackerBox.addEventListener("click", AppManager.handleRadarTrigger);

        DOM.trackerBox.addEventListener("mouseenter", () => {
          STATE.isHovering = true;
          ensureRadarMessages();
        });
        DOM.trackerBox.addEventListener("mouseleave", () => { STATE.isHovering = false; });
        DOM.trackerBox.addEventListener("touchstart", () => {
          if (STATE.touchTimeout) clearTimeout(STATE.touchTimeout);
          STATE.isHovering = true;
          ensureRadarMessages();
        }, { passive: true });
        const releaseTouchHover = () => {
          if (STATE.touchTimeout) clearTimeout(STATE.touchTimeout);
          STATE.touchTimeout = setTimeout(() => { STATE.isHovering = false; }, 1800);
        };
        DOM.trackerBox.addEventListener("touchend", releaseTouchHover, { passive: true });
        DOM.trackerBox.addEventListener("touchcancel", () => {
          if (STATE.touchTimeout) clearTimeout(STATE.touchTimeout);
          STATE.isHovering = false;
        }, { passive: true });
      }

      document.addEventListener("click", AppManager.handleGlobalClick);
    },

    setSkyPhase: (nextPhase) => {
      if (!DOM.trackerBox || STATE.skyPhase === nextPhase) return;
      if (STATE.skyPhase) DOM.trackerBox.classList.remove(STATE.skyPhase);
      DOM.trackerBox.classList.add(nextPhase);
      STATE.skyPhase = nextPhase;
    },

    setSubContent: (content, isHtml) => {
      const key = (isHtml ? "H:" : "T:") + content;
      if (STATE.lastSubRender === key) return;
      STATE.lastSubRender = key;
      if (isHtml) DOM.subEl.innerHTML = content;
      else DOM.subEl.textContent = content;
    },

    formatSlotPreview: (idx, now) => {
      const slot = CONFIG.schedule[idx];
      if (!slot) return "";
      const icon = slot.type === "break" ? "🧃" : "📘";
      const base = `${icon} ${slot.name}: ${slot.start}–${slot.end} (${slot.durationMins}')`;
      const day = now.getDay();
      if (day === 0 || day === 6 || Utils.getHolidayStatus(now)) return base;

      const totalSecs = (now.getHours() * 60 + now.getMinutes()) * 60 + now.getSeconds();
      if (totalSecs >= slot.endSecs) return `${base} · ολοκληρώθηκε`;
      if (totalSecs >= slot.startSecs) {
        return `${base} · τώρα (${Math.ceil((slot.endSecs - totalSecs) / 60)}' ακόμη)`;
      }
      const minsUntil = Math.ceil((slot.startSecs - totalSecs) / 60);
      if (minsUntil >= 60) {
        const h = Math.floor(minsUntil / 60);
        const m = minsUntil % 60;
        return `${base} · σε ${h}ώ${m > 0 ? " " + m + "λ" : ""}`;
      }
      return `${base} · σε ${minsUntil} λεπτά`;
    },

    inspectSlot: (idx, autoHide) => {
      if (!DOM.minimap || idx < 0 || idx >= CONFIG.schedule.length) return;
      if (STATE.isShowingRadar) AppManager.cancelRadar(true);

      clearTimeout(STATE.inspectTimeout);
      if (STATE.inspectedIndex !== -1 && DOM.minimap.children[STATE.inspectedIndex]) {
        DOM.minimap.children[STATE.inspectedIndex].classList.remove("is-inspected");
      }

      STATE.inspectedIndex = idx;
      STATE.isTouchInspect = Boolean(autoHide);
      const seg = DOM.minimap.children[idx];
      if (seg) seg.classList.add("is-inspected");

      DOM.subEl.style.color = "";
      DOM.subEl.classList.add("is-slot-preview");
      AppManager.setSubContent(AppManager.formatSlotPreview(idx, new Date()), false);

      if (autoHide) {
        STATE.inspectTimeout = setTimeout(() => AppManager.clearInspection(false), 3800);
      }
    },

    clearInspection: (silent) => {
      clearTimeout(STATE.inspectTimeout);
      if (STATE.inspectedIndex !== -1 && DOM.minimap && DOM.minimap.children[STATE.inspectedIndex]) {
        DOM.minimap.children[STATE.inspectedIndex].classList.remove("is-inspected");
      }
      const wasActive = STATE.inspectedIndex !== -1;
      STATE.inspectedIndex = -1;
      STATE.isTouchInspect = false;
      if (DOM.subEl) DOM.subEl.classList.remove("is-slot-preview");
      if (wasActive && !silent && !STATE.isShowingRadar) {
        STATE.lastSubRender = "";
        AppManager.updateTracker();
      }
    },

    syncGyroListener: () => {
      const shouldListen = STATE.gyroEnabled && STATE.inView && !document.hidden && STATE.progVisible;
      if (shouldListen && !STATE.gyroListening) {
        window.addEventListener("deviceorientation", AppManager.handleGyro, { passive: true });
        STATE.gyroListening = true;
      } else if (!shouldListen && STATE.gyroListening) {
        window.removeEventListener("deviceorientation", AppManager.handleGyro);
        STATE.gyroListening = false;
      }
    },

    startClockSync: () => {
      let clockTimer = null;

      const getNextTickDelay = () => {
        const now = new Date();
        const day = now.getDay();
        if (day === 0 || day === 6 || Utils.getHolidayStatus(now)) {
          return (60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 50;
        }
        const totalSecs = (now.getHours() * 60 + now.getMinutes()) * 60 + now.getSeconds();

        if (totalSecs >= CONFIG.schoolEndSecs || totalSecs < CONFIG.schoolStartSecs - 90) {
          return (60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 50;
        }

        let secsToNext = CONFIG.schoolStartSecs - totalSecs;
        if (totalSecs >= CONFIG.schoolStartSecs) {
          secsToNext = 999;
          for (let i = 0; i < CONFIG.schedule.length; i++) {
            const slot = CONFIG.schedule[i];
            if (totalSecs >= slot.startSecs && totalSecs < slot.endSecs) {
              secsToNext = slot.endSecs - totalSecs;
              break;
            }
          }
        }

        if (secsToNext <= 65) {
          return 1000 - now.getMilliseconds() + 15;
        }
        return Math.min(10000, (secsToNext - 60) * 1000);
      };

      const runTick = () => {
        clearTimeout(clockTimer);
        if (document.hidden || !STATE.inView) return;
        AppManager.updateTracker();
        clockTimer = setTimeout(runTick, Math.max(200, getNextTickDelay()));
      };

      document.addEventListener("visibilitychange", () => {
        AppManager.syncGyroListener();
        if (document.hidden) clearTimeout(clockTimer);
        else if (STATE.inView) runTick();
      });

  const targetEl = DOM.trackerBox || DOM.mainEl;
      if ("IntersectionObserver" in window && targetEl) {
        STATE.inView = false;
        let lastSyncPaintTs = 0;
        if (targetEl.offsetParent !== null) {
          AppManager.updateTracker();
          lastSyncPaintTs = Date.now();
        }
        new IntersectionObserver((entries) => {
          const vis = Boolean(entries[0]?.isIntersecting);
          if (vis === STATE.inView) return;
          STATE.inView = vis;
          AppManager.syncGyroListener();
          if (!vis) {
            clearTimeout(clockTimer);
          } else if (Date.now() - lastSyncPaintTs < 1000) {
            lastSyncPaintTs = 0;
            clockTimer = setTimeout(runTick, Math.max(200, getNextTickDelay()));
          } else {
            runTick();
          }
        }, { rootMargin: "150px 0px" }).observe(targetEl);
      } else {
        runTick();
      }
    },

    setMainColor: (color) => {
      if (STATE.lastMainColor === color) return;
      STATE.lastMainColor = color;
      DOM.mainEl.style.color = color;
    },

    setProgVisible: (show) => {
      if (STATE.progVisible === show) return;
      STATE.progVisible = show;
      DOM.progBg.style.display = show ? "block" : "none";
      AppManager.syncGyroListener();
    },

    updateTracker: () => {
      if (STATE.isShowingRadar) return;

      const now = new Date();
      const hour = now.getHours();
      const totalCurrentSecs = (hour * 60 + now.getMinutes()) * 60 + now.getSeconds();
      const day = now.getDay();
      const holiday = Utils.getHolidayStatus(now);
      const isNight = (hour >= CONFIG.timeThresholds.nightStart || hour < 7);

      let activeSlot = null;
      let activeIdx = -1;
      if (!holiday && day !== 0 && day !== 6 && totalCurrentSecs >= CONFIG.schoolStartSecs && totalCurrentSecs < CONFIG.schoolEndSecs) {
        for (let i = 0; i < CONFIG.schedule.length; i++) {
          if (totalCurrentSecs >= CONFIG.schedule[i].startSecs && totalCurrentSecs < CONFIG.schedule[i].endSecs) {
            activeSlot = CONFIG.schedule[i];
            activeIdx = i;
            break;
          }
        }
      }

      let nextPhase = "sky-morning";
      if (isNight) nextPhase = "sky-night";
      else if (holiday || day === 0 || day === 6) nextPhase = "sky-holiday";
      else if (totalCurrentSecs >= CONFIG.schoolEndSecs) nextPhase = "sky-golden";
      else if (activeSlot && activeSlot.type === "break") nextPhase = "sky-break";
      else if (totalCurrentSecs >= 10 * 3600) nextPhase = "sky-midday";
      AppManager.setSkyPhase(nextPhase);

      if (DOM.subEl.style.color !== "") DOM.subEl.style.color = "";
      if (DOM.minimap && !STATE.minimapVisible) {
        DOM.minimap.style.display = "flex";
        STATE.minimapVisible = true;
      }

      if (holiday) {
        AppManager.updateMiniMap(totalCurrentSecs, true);
        if (DOM.trackerTitle.textContent !== "Σχολική Αργία") DOM.trackerTitle.textContent = "Σχολική Αργία";
        if (DOM.mainEl.textContent !== holiday.main) DOM.mainEl.textContent = holiday.main;
        AppManager.setMainColor("#a90e0e");
        if (STATE.inspectedIndex === -1) AppManager.setSubContent(holiday.sub, false);
        else AppManager.setSubContent(AppManager.formatSlotPreview(STATE.inspectedIndex, now), false);
        if (!DOM.liveDot.classList.contains("paused")) DOM.liveDot.classList.add("paused");
        AppManager.setProgVisible(false);
        return;
      }

      if (DOM.trackerTitle.textContent !== "Live Ωράριο") DOM.trackerTitle.textContent = "Live Ωράριο";

      if (day === 0 || day === 6) {
        AppManager.updateMiniMap(totalCurrentSecs, true);
        if (DOM.mainEl.textContent !== "Καλό Σαββατοκύριακο!") DOM.mainEl.textContent = "Καλό Σαββατοκύριακο!";
        AppManager.setMainColor("#a90e0e");
        if (STATE.inspectedIndex === -1) {
          AppManager.setSubContent("Το σχολείο είναι κλειστό · Πατήστε τη μπάρα για το ωράριο.", false);
        } else {
          AppManager.setSubContent(AppManager.formatSlotPreview(STATE.inspectedIndex, now), false);
        }
        if (!DOM.liveDot.classList.contains("paused")) DOM.liveDot.classList.add("paused");
        AppManager.setProgVisible(false);
        return;
      }

      AppManager.updateMiniMap(totalCurrentSecs, false);

      if (totalCurrentSecs < CONFIG.schoolStartSecs) {
        if (DOM.mainEl.textContent !== "Καλημέρα!") DOM.mainEl.textContent = "Καλημέρα!";
        AppManager.setMainColor("#1e293b");
        if (DOM.liveDot.classList.contains("paused")) DOM.liveDot.classList.remove("paused");
        AppManager.setProgVisible(false);

        if (STATE.inspectedIndex !== -1) {
          AppManager.setSubContent(AppManager.formatSlotPreview(STATE.inspectedIndex, now), false);
        } else {
          const diffSecs = CONFIG.schoolStartSecs - totalCurrentSecs;
          if (diffSecs <= 60) {
            const secWord = diffSecs === 1 ? "δευτερόλεπτο" : "δευτερόλεπτα";
            AppManager.setSubContent(`Το κουδούνι χτυπάει σε <span class="bell-urgent-secs">${diffSecs} ${secWord}!</span>`, true);
          } else {
            AppManager.setSubContent(`Το κουδούνι χτυπάει σε ${Math.ceil(diffSecs / 60)} λεπτά.`, false);
          }
        }
        return;
      }

      if (totalCurrentSecs >= CONFIG.schoolEndSecs || !activeSlot) {
        if (DOM.mainEl.textContent !== "Σχόλασμα!") DOM.mainEl.textContent = "Σχόλασμα!";
        AppManager.setMainColor("#1e293b");
        if (!DOM.liveDot.classList.contains("paused")) DOM.liveDot.classList.add("paused");
        AppManager.setProgVisible(false);

        if (STATE.inspectedIndex !== -1) {
          AppManager.setSubContent(AppManager.formatSlotPreview(STATE.inspectedIndex, now), false);
        } else {
          AppManager.setSubContent("Τα μαθήματα ολοκληρώθηκαν για σήμερα.", false);
        }
        return;
      }

      if (DOM.liveDot.classList.contains("paused")) DOM.liveDot.classList.remove("paused");
      const nextMain = `Τρέχουσα: ${activeSlot.name}`;
      if (DOM.mainEl.textContent !== nextMain) DOM.mainEl.textContent = nextMain;
      AppManager.setMainColor("#1e293b");

      const secsLeft = activeSlot.endSecs - totalCurrentSecs;
      const minsLeft = Math.ceil(secsLeft / 60);

      if (STATE.inspectedIndex !== -1) {
        AppManager.setSubContent(AppManager.formatSlotPreview(STATE.inspectedIndex, now), false);
      } else {
        const isUrgent = secsLeft <= 60;
        const secWord = secsLeft === 1 ? "δευτερόλεπτο" : "δευτερόλεπτα";
        const timeMsg = isUrgent
          ? `σε <span class="bell-urgent-secs">${secsLeft} ${secWord}!</span>`
          : `σε ${minsLeft} λεπτά`;

        let prefix = "Μπαίνουμε στις τάξεις ";
        if (activeSlot.type === "class") {
          if (activeIdx === CONFIG.schedule.length - 1) prefix = "Σχόλασμα ";
          else if (activeSlot.nextIsBreak) prefix = "Το διάλειμμα ξεκινά ";
          else prefix = "Η επόμενη ώρα ξεκινά ";
        }
        AppManager.setSubContent(prefix + timeMsg, isUrgent);
      }

      const ratio = (totalCurrentSecs - activeSlot.startSecs) / (activeSlot.endSecs - activeSlot.startSecs);
      AppManager.setProgVisible(true);

      const toneCls = secsLeft <= 300 ? "danger" : (ratio >= 0.5 ? "warning" : "safe");
      const nextFillClass = `bell-progress-fill ${toneCls}`;
      if (DOM.progFill.className !== nextFillClass) DOM.progFill.className = nextFillClass;

      const scaleStr = ratio.toFixed(3);
      if (STATE.lastScale !== scaleStr) {
        STATE.lastScale = scaleStr;
        DOM.progFill.style.setProperty("--prog-scale", scaleStr);
      }
    },

    buildMiniMap: () => {
      if (!DOM.minimap) return;
      const frag = document.createDocumentFragment();
      CONFIG.schedule.forEach((slot, index) => {
        const seg = document.createElement("div");
        seg.className = `minimap-segment ${slot.type === "break" ? "break " : ""}future`;
        seg.dataset.idx = String(index);
        seg.style.flexGrow = String(slot.durationMins);
        frag.appendChild(seg);
      });
      DOM.minimap.textContent = "";
      DOM.minimap.appendChild(frag);
    },

    updateMiniMap: (totalCurrentSecs, isOffDay) => {
      if (!DOM.minimap || DOM.minimap.children.length === 0) return;

      for (let index = 0; index < DOM.minimap.children.length; index++) {
        const seg = DOM.minimap.children[index];
        const slot = CONFIG.schedule[index];
        const stateCls = isOffDay
          ? "future"
          : (totalCurrentSecs >= slot.endSecs ? "past" : (totalCurrentSecs >= slot.startSecs ? "current" : "future"));
        const inspectCls = STATE.inspectedIndex === index ? " is-inspected" : "";
        const nextClass = `minimap-segment ${slot.type === "break" ? "break " : ""}${stateCls}${inspectCls}`;
        if (seg.className !== nextClass) seg.className = nextClass;
      }
    },

    initGyro: async () => {
      if (STATE.gyroEnabled || !window.DeviceOrientationEvent) return;

      const enable = () => {
        STATE.gyroEnabled = true;
        AppManager.syncGyroListener();
      };

      if (typeof window.DeviceOrientationEvent !== "undefined" && typeof window.DeviceOrientationEvent.requestPermission === "function") {
        try {
          const permission = await DeviceOrientationEvent.requestPermission();
          if (permission === "granted") enable();
        } catch (e) {}
      } else {
        enable();
      }
    },

  handleGyro: (event) => {
      if (!DOM.progFill || !STATE.progVisible || !STATE.inView || document.hidden) return;
      let gamma = event.gamma;
      if (gamma === null) return;

      gamma = Math.max(-30, Math.min(30, gamma));
      const tiltNum = Math.round(gamma * -6) / 10;
      if (STATE.lastTilt !== undefined && Math.abs(tiltNum - STATE.lastTilt) < 0.8) return;
      STATE.lastTilt = tiltNum;

      if (!STATE.gyroTicking) {
        STATE.gyroTicking = true;
        window.requestAnimationFrame(() => {
          DOM.progFill.style.setProperty("--gyro-tilt", `${STATE.lastTilt.toFixed(1)}deg`);
          STATE.gyroTicking = false;
        });
      }
    },

   cancelRadar: (silent) => {
      clearTimeout(STATE.radarTimeout);
      clearTimeout(STATE.radarScanTimeout);
      clearInterval(STATE.typewriterInterval);
      const sweep = DOM.trackerBox ? DOM.trackerBox.querySelector(".radar-sweep-line") : null;
      if (sweep) sweep.remove();
      STATE.isScanning = false;
      STATE.isShowingRadar = false;
      STATE.gyroEnabled = false;
      STATE.lastTilt = undefined;
      AppManager.syncGyroListener();
      DOM.progFill?.style.setProperty("--gyro-tilt", "0deg");
      STATE.lastSubRender = "";
      STATE.lastMainColor = "";
      if (!silent) AppManager.updateTracker();
    },

   handleRadarTrigger: (e) => {
      if (e.target.closest("#dayMinimap") || STATE.isScanning) return;
      STATE.isScanning = true;

      AppManager.clearInspection(true);
      clearTimeout(STATE.radarTimeout);
      clearTimeout(STATE.radarScanTimeout);
      clearInterval(STATE.typewriterInterval);

      if (navigator.vibrate) navigator.vibrate(15);
      AppManager.initGyro();
      const radarReady = ensureRadarMessages();

      STATE.isShowingRadar = true;
      STATE.lastSubRender = "";
      STATE.lastMainColor = "";

      const sweepLine = document.createElement("div");
      sweepLine.className = "radar-sweep-line";
      if (DOM.trackerBox) DOM.trackerBox.appendChild(sweepLine);

      DOM.mainEl.textContent = "📡 Ανίχνευση...";
      DOM.mainEl.style.color = "#047857";
      DOM.subEl.textContent = "Συντονισμός...";
      DOM.subEl.style.color = "#334155";

      STATE.radarScanTimeout = setTimeout(async () => {
        await radarReady;
        if (sweepLine.parentNode) sweepLine.remove();
        STATE.isScanning = false;
        if (!STATE.isShowingRadar) return;

        const now = new Date();
        const currentMins = now.getHours() * 60 + now.getMinutes();
        const hour = now.getHours();
        const day = now.getDay();

        let catName = "class";
        if (Utils.getHolidayStatus(now)) catName = "holiday";
        else if (day === 0 || day === 6) catName = "weekend";
        else if (hour >= CONFIG.timeThresholds.nightStart || hour < CONFIG.timeThresholds.nightEnd) catName = "night";
        else if (currentMins >= CONFIG.timeThresholds.evening) catName = "evening";
        else if (currentMins >= Math.max(CONFIG.timeThresholds.afternoon, CONFIG.schoolEndMins)) catName = "afternoon";
        else {
          let currentType = "break";
          for (let i = 0; i < CONFIG.schedule.length; i++) {
            if (currentMins >= CONFIG.schedule[i].startMins && currentMins < CONFIG.schedule[i].endMins) {
              currentType = CONFIG.schedule[i].type;
              break;
            }
          }
          catName = (currentType === "break") ? "break" : "class";
        }

        const activeArray = CONFIG.radarMessages[catName] || ["Σσσς! Το ραντάρ ξεκουράζεται."];
        if (activeArray.length === 0) activeArray.push("Σσσς! Το ραντάρ ξεκουράζεται.");

        if (!STATE.usedMessages[catName]) STATE.usedMessages[catName] = [];
        if (STATE.usedMessages[catName].length >= activeArray.length) {
          STATE.usedMessages[catName] = (activeArray.length > 1 && STATE.lastMessageIndex[catName] !== undefined)
            ? [STATE.lastMessageIndex[catName]]
            : [];
        }

        const availableIndexes = activeArray.map((_, i) => i).filter(i => !STATE.usedMessages[catName].includes(i));
        const randomIndex = availableIndexes.length > 0 ? availableIndexes[Math.floor(Math.random() * availableIndexes.length)] : 0;

        STATE.usedMessages[catName].push(randomIndex);
        STATE.lastMessageIndex[catName] = randomIndex;
        const targetMessage = activeArray[randomIndex];

        DOM.mainEl.textContent = "🎯 Στόχος εντοπίστηκε!";
        DOM.mainEl.style.color = "#a90e0e";
        DOM.subEl.style.color = "#1e6cff";

        DOM.subEl.textContent = "";
        const txtNode = document.createTextNode("");
        const cursorEl = document.createElement("span");
        cursorEl.className = "typewriter-cursor";
        DOM.subEl.append(txtNode, cursorEl);

        let msgChars;
        if (window.Intl && typeof Intl.Segmenter === "function") {
          if (!_elSegmenter) _elSegmenter = new Intl.Segmenter("el", { granularity: "grapheme" });
          msgChars = Array.from(_elSegmenter.segment(targetMessage), s => s.segment);
        } else {
          msgChars = Array.from(targetMessage);
        }

        let charIndex = 0;
        STATE.typewriterInterval = setInterval(() => {
          if (charIndex < msgChars.length) {
            txtNode.nodeValue += msgChars[charIndex++];
          } else {
            clearInterval(STATE.typewriterInterval);
            cursorEl.remove();

          const checkHoverAndClose = () => {
              if (STATE.isHovering) {
                STATE.radarTimeout = setTimeout(checkHoverAndClose, 1000);
              } else {
                STATE.isShowingRadar = false;
                STATE.gyroEnabled = false;
                STATE.lastTilt = undefined;
                AppManager.syncGyroListener();
                DOM.progFill?.style.setProperty("--gyro-tilt", "0deg");
                STATE.lastSubRender = "";
                STATE.lastMainColor = "";
                AppManager.updateTracker();
              }
            };

            STATE.radarTimeout = setTimeout(checkHoverAndClose, 7000);
          }
        }, 35);
      }, 1150);
    },

    handleGlobalClick: (e) => {
      if (!DOM.trackerBox || !DOM.trackerBox.contains(e.target)) {
        if (STATE.inspectedIndex !== -1) AppManager.clearInspection(false);
        if (STATE.isShowingRadar) AppManager.cancelRadar(false);
      }
    }
  };

  scheduleBelowFold(() => {
    const bellEl = document.getElementById("bellTracker") || document.getElementById("bell-main");
    if (bellEl) observeNearStable(bellEl, AppManager.init, "300px");
  });
})();

;(() => {
    "use strict";
 // eortologio
  const CONFIG = Object.freeze({
        weather: {
            lat: 40.2711,
            lon: 22.5044,
            url: "https://api.open-meteo.com/v1/forecast?latitude=40.2711&longitude=22.5044&current=temperature_2m&hourly=temperature_2m,apparent_temperature,weather_code&daily=sunrise,sunset&timezone=auto&forecast_days=3"
        },
        jsonUrl: 'https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/eortvasi5.json'
    });
const DataEngine = {
        dictionaries: { fixedNames: {}, fixedHolidays: {}, worldDays: {} },
        fetchData: async () => {
            const EORT_CACHE_KEY = 'dimper_eort_dict_v1';
            try {
                const raw = sessionStorage.getItem(EORT_CACHE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && (Date.now() - parsed.ts < 3600000) && parsed.dict) {
                        DataEngine.dictionaries = parsed.dict;
                        return;
                    }
                }
            } catch (e) {}

          try {
                const cacheBuster = Math.floor(Date.now() / 86400000);
                const response = await fetch(CONFIG.jsonUrl + "?v=" + cacheBuster);
                if (!response.ok) throw new Error("Σφάλμα HTTP");
                const data = await response.json();
                DataEngine.dictionaries = {
                    fixedNames: data.fixedNames || {},
                    fixedHolidays: data.fixedHolidays || {},
                    worldDays: data.worldDays || {}
                };
                try { sessionStorage.setItem(EORT_CACHE_KEY, JSON.stringify({ ts: Date.now(), dict: DataEngine.dictionaries })); } catch (e) {}
            } catch (e) {
                console.warn("Το JSON με το Εορτολόγιο δεν φόρτωσε σωστά:", e);
            }
        }
    };
    const Utils = {
        getNthDayOfMonth: (year, month, dayOfWeek, n) => {
            const firstDay = new Date(year, month - 1, 1).getDay();
            const offset = (dayOfWeek - firstDay + 7) % 7;
            return 1 + offset + (n - 1) * 7;
        },
        getLastDayOfMonth: (year, month, dayOfWeek) => {
            const d = new Date(year, month, 0); 
            const offset = (d.getDay() - dayOfWeek + 7) % 7;
            return d.getDate() - offset;
        },
        getOrthodoxEaster: (year) => {
            const a = year % 19, b = year % 4, c = year % 7;
            const d = (19 * a + 15) % 30;
            const e = (2 * b + 4 * c + 6 * d + 6) % 7;
            const easterDate = new Date(year, 2, 22);
            easterDate.setDate(easterDate.getDate() + (d + e + 13));
            return easterDate;
        },
        getDaysDiff: (date1, date2) => {
            const utc1 = Date.UTC(date1.getFullYear(), date1.getMonth(), date1.getDate());
            const utc2 = Date.UTC(date2.getFullYear(), date2.getMonth(), date2.getDate());
            return Math.round((utc1 - utc2) / (1000 * 60 * 60 * 24));
        }
    };

  const MobileDateEngine = {
        today: new Date(),
        viewDate: new Date(),
        _yearCache: {},

        getYearMeta: function(y) {
            if (this._yearCache[y]) return this._yearCache[y];
            const easter = Utils.getOrthodoxEaster(y);
            const isLeapYear = (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
            const isGeorgeMoved = (easter >= new Date(y, 3, 23));
            const isMarkMoved = (easter >= new Date(y, 3, 24));

            const eq = new Date(y, 2, 20);
            const sleepDate = new Date(y, 2, 20 - (((eq.getDay() + 1) % 7) + 1));
            const firstSunOct = Utils.getNthDayOfMonth(y, 10, 0, 1);
            const birdSun = new Date(y, 9, firstSunOct);
            const birdSat = new Date(y, 9, firstSunOct - 1);

            let macKey = "";
            for (let dd = 13; dd <= 19; dd++) {
                if (new Date(y, 9, dd).getDay() === 0) { macKey = `10-${dd}`; break; }
            }

            const meta = {
                easter,
                isLeapYear,
                isGeorgeMoved,
                isMarkMoved,
                sleepKey: `${sleepDate.getMonth() + 1}-${sleepDate.getDate()}`,
                storyKey: `3-${Math.floor(20.25 - (y - 2000) * 0.0025)}`,
                motherKey: `5-${Utils.getNthDayOfMonth(y, 5, 0, 2)}`,
                fatherKey: `6-${Utils.getNthDayOfMonth(y, 6, 0, 3)}`,
                saferNetKey: `2-${Utils.getNthDayOfMonth(y, 2, 2, 2)}`,
                smileKey: `10-${Utils.getNthDayOfMonth(y, 10, 5, 1)}`,
                trafficKey: `11-${Utils.getNthDayOfMonth(y, 11, 0, 3)}`,
                vetKey: `4-${Utils.getLastDayOfMonth(y, 4, 6)}`,
                progKey: `9-${isLeapYear ? 12 : 13}`,
                coastKey: `9-${Utils.getNthDayOfMonth(y, 9, 6, 3)}`,
                resNightKey: `9-${Utils.getLastDayOfMonth(y, 9, 5)}`,
                birdKey1: `${birdSun.getMonth() + 1}-${birdSun.getDate()}`,
                birdKey2: `${birdSat.getMonth() + 1}-${birdSat.getDate()}`,
                habKey: `10-${Utils.getNthDayOfMonth(y, 10, 1, 1)}`,
                sightKey: `10-${Utils.getNthDayOfMonth(y, 10, 4, 2)}`,
                philKey: `11-${Utils.getNthDayOfMonth(y, 11, 4, 3)}`,
                buyNoKey: `11-${Utils.getNthDayOfMonth(y, 11, 4, 4) + 1}`,
                maritimeKey: `9-${Utils.getLastDayOfMonth(y, 9, 4)}`,
                lightKey: `8-${Utils.getNthDayOfMonth(y, 8, 0, 3)}`,
                hospiceKey: `10-${Utils.getNthDayOfMonth(y, 10, 6, 2)}`,
                noiseKey: `4-${Utils.getLastDayOfMonth(y, 4, 3)}`,
                marriageKey: `2-${Utils.getNthDayOfMonth(y, 2, 0, 2)}`,
                migKey1: `5-${Utils.getNthDayOfMonth(y, 5, 6, 2)}`,
                migKey2: `10-${Utils.getNthDayOfMonth(y, 10, 6, 2)}`,
                macKey,
                sumTimeKey: `3-${Utils.getLastDayOfMonth(y, 3, 0)}`,
                winTimeKey: `10-${Utils.getLastDayOfMonth(y, 10, 0)}`
            };
            this._yearCache[y] = meta;
            return meta;
        },

        init: function(skipTodayRefresh = false) {
            if (!skipTodayRefresh) this.today = new Date();
            this.y = this.viewDate.getFullYear();
            this.m = this.viewDate.getMonth() + 1;
            this.d = this.viewDate.getDate();
            this.dateKey = `${this.m}-${this.d}`;

            const ym = this.getYearMeta(this.y);
            this.easter = ym.easter;
            this.diffFromEaster = Utils.getDaysDiff(this.viewDate, ym.easter);
            this.isLeapYear = ym.isLeapYear;
            this.isGeorgeMoved = ym.isGeorgeMoved;
            this.isMarkMoved = ym.isMarkMoved;

            const k = this.dateKey;
            this.movableDays = {
                isSleepDay: k === ym.sleepKey,
                isStorytellingDay: k === ym.storyKey,
                isMotherDay: k === ym.motherKey,
                isFatherDay: k === ym.fatherKey,
                isSaferInternetDay: k === ym.saferNetKey,
                isSmileDay: k === ym.smileKey,
                isTrafficVictimsDay: k === ym.trafficKey,
                isVetDay: k === ym.vetKey,
                isProgrammerDay: k === ym.progKey,
                isCoastalCleanup: k === ym.coastKey,
                isResearchersNight: k === ym.resNightKey,
                isBirdwatch: k === ym.birdKey1 || k === ym.birdKey2,
                isHabitatArchDay: k === ym.habKey,
                isSightDay: k === ym.sightKey,
                isPhilosophyDay: k === ym.philKey,
                isBuyNothingDay: k === ym.buyNoKey,
                isMaritimeDay: k === ym.maritimeKey,
                isLighthouseDay: k === ym.lightKey,
                isHospiceDay: k === ym.hospiceKey,
                isNoiseDay: k === ym.noiseKey,
                isMarriageDay: k === ym.marriageKey,
                isMigratoryBirdDay: k === ym.migKey1 || k === ym.migKey2,
                isMacedonianStruggle: k === ym.macKey,
                isSummerTime: k === ym.sumTimeKey,
                isWinterTime: k === ym.winTimeKey
            };
        },

        changeDay: function(offset) {
            this.viewDate.setDate(this.viewDate.getDate() + offset);
            this.init(); 
        }
    };

    const MobileHolidayEngine = {
        getWorldDays: () => {
            let days = [];
            if (DataEngine.dictionaries.worldDays[MobileDateEngine.dateKey]) {
                days.push(DataEngine.dictionaries.worldDays[MobileDateEngine.dateKey]);
            }
            const mov = MobileDateEngine.movableDays;
            
            if (mov.isSleepDay) days.push("💤 Παγκόσμια Ημέρα Ύπνου");
            if (mov.isStorytellingDay) days.push("📖 Παγκόσμια Ημέρα Αφήγησης");
            if (mov.isMotherDay) days.push("🌸 Γιορτή της Μητέρας");
            if (mov.isFatherDay) days.push("👔 Γιορτή του Πατέρα");
            if (mov.isSaferInternetDay) days.push("🔒 Ημέρα Ασφαλούς Διαδικτύου");
            if (mov.isSmileDay) days.push("😁 Παγκόσμια Ημέρα Χαμόγελου");
            if (mov.isTrafficVictimsDay) days.push("🚗 Παγκόσμια Ημέρα Μνήμης Θυμάτων Τροχαίων Ατυχημάτων");
            if (mov.isVetDay) days.push("⚕️ Παγκόσμια Ημέρα Κτηνιατρικής");
            if (mov.isProgrammerDay) days.push("💻 Παγκόσμια Ημέρα Προγραμματιστή");
            if (mov.isCoastalCleanup) days.push("🏖️ Παγκόσμια Ημέρα Εθελοντικού Καθαρισμού των Ακτών / 🐧 Παγκόσμια Ημέρα Ελεύθερου Λογισμικού");
            if (mov.isResearchersNight) days.push("🔬 Βραδιά του Ερευνητή");
            if (mov.isBirdwatch) days.push("🐦 Πανευρωπαϊκή Γιορτή των Πουλιών");
            if (mov.isHabitatArchDay) days.push("🏘️ Παγκόσμια Ημέρα Κατοικίας / 🏛️ Παγκόσμια Ημέρα Αρχιτεκτονικής");
            if (mov.isSightDay) days.push("👁️ Παγκόσμια Ημέρα Όρασης - Κατά της Τύφλωσης");
            if (mov.isPhilosophyDay) days.push("🤔 Παγκόσμια Ημέρα Φιλοσοφίας");
          if (mov.isBuyNothingDay) days.push("🛍️ Παγκόσμια Ημέρα Αγοραστικής Αποχής"); // Διαχωρισμός
            if (mov.isMaritimeDay) days.push("⚓ Παγκόσμια Ναυτική Ημέρα");
            if (mov.isLighthouseDay) days.push("🗼 Παγκόσμια Ημέρα Φάρων");
            if (mov.isHospiceDay) days.push("🏥 Παγκόσμια Ημέρα Ξενώνων και Παρηγορητικής Φροντίδας");
            if (mov.isNoiseDay) days.push("🤫 Διεθνής Ημέρα κατά του Θορύβου");
            if (mov.isMarriageDay) days.push("💍 Παγκόσμια Ημέρα του Γάμου");
            if (mov.isMigratoryBirdDay) days.push("🦅 Παγκόσμια Ημέρα Αποδημητικών Πτηνών");
            if (mov.isSummerTime) days.push("⏰ Έναρξη Θερινής Ώρας (+1 ώρα)");
            if (mov.isWinterTime) days.push("⏰ Έναρξη Χειμερινής Ώρας (-1 ώρα)");
    if (mov.isBuyNothingDay) days.push("🛒 Black Friday"); 
            return days;
        },

        getHolidays: () => {
            let holidays = [];
            const diff = MobileDateEngine.diffFromEaster;
            
            if (diff === -70) holidays.push("📖 Κυριακή Τελώνου και Φαρισαίου (Αρχή Τριωδίου)");
            else if (diff === -59) holidays.push("🍖 Τσικνοπέμπτη!");
            else if (diff === -57) holidays.push("🕯️ Α' Ψυχοσάββατο");
            else if (diff === -49) holidays.push("🎭 Κυριακή της Αποκριάς (Τυρινής)");
            else if (diff === -48) holidays.push("🪁 Καθαρά Δευτέρα (Αργία)");
            else if (diff === -42) holidays.push("⛪ Κυριακή της Ορθοδοξίας");
            else if (diff === -28) holidays.push("✝️ Κυριακή της Σταυροπροσκυνήσεως");
            else if (diff === -16) holidays.push("⛪ Παρασκευή του Ακαθίστου Ύμνου");
            else if (diff === -8) holidays.push("🌿 Σάββατο του Λαζάρου");
            else if (diff === -7) holidays.push("🌿 Κυριακή των Βαΐων");
            else if (diff === -2) holidays.push("⛪ Μεγάλη Παρασκευή (Ημιαργία)");
            else if (diff === 0) holidays.push("🕯️ Κυριακή του Πάσχα");
            else if (diff === 1) holidays.push("🥚 Δευτέρα του Πάσχα (Αργία)");
            else if (diff === 5) holidays.push("💧 Ζωοδόχου Πηγής");
            else if (diff === 39) holidays.push("⛪ Ανάληψη του Κυρίου");
            else if (diff === 48) holidays.push("🕯️ Β' Ψυχοσάββατο (προ Πεντηκοστής)");
            else if (diff === 49) holidays.push("🔥 Πεντηκοστή");
            else if (diff === 50) holidays.push("🕊️ Αγίου Πνεύματος (Αργία)");
            else if (diff === 56) holidays.push("⛪ Κυριακή των Αγίων Πάντων");

            if (MobileDateEngine.movableDays.isMacedonianStruggle) {
                holidays.push("🇬🇷 Ημέρα Μακεδονικού Αγώνα");
            }

            if (DataEngine.dictionaries.fixedHolidays[MobileDateEngine.dateKey]) {
                holidays.push(DataEngine.dictionaries.fixedHolidays[MobileDateEngine.dateKey]);
            }
            return holidays;
        },

     getNames: () => {
            let namesArr = []; 

            const diff = MobileDateEngine.diffFromEaster;
            const isGeorgeMoved = MobileDateEngine.isGeorgeMoved; 
            const isMarkMoved = MobileDateEngine.isMarkMoved;

            if (diff === -43) namesArr.push("Θεόδωρος, Θεοδώρα (Αγ. Θεοδώρων)");
            if (diff === -8) namesArr.push("Λάζαρος, Λάζος (Του Λαζάρου)");
            if (diff === -7) namesArr.push("Βάιος, Βαΐα, Δάφνη (Των Βαΐων)");
            if (diff === 0) namesArr.push("Αναστάσιος, Αναστασία, Λάμπρος, Πασχάλης");
            
            if (diff === 1 && isGeorgeMoved) namesArr.push("Γιώργος, Γεωργία, Ελισάβετ");
            if (diff === 2) {
                let tuesdayNames = "Ραφαήλ, Νικόλαος, Ειρήνη (Λέσβου)";
                if (isMarkMoved) tuesdayNames += ", Μάρκος"; 
                namesArr.push(tuesdayNames);
            }
            if (diff === 5) namesArr.push("Ζωή, Πηγή, Ζωοδόχος (Ζωοδόχου Πηγής)");
            if (diff === 7) namesArr.push("Θωμάς (Του Θωμά)");
            if (diff === 50) namesArr.push("Τριάδα, Τριαντάφυλλος, Τριανταφυλλιά");
            if (diff === 56) namesArr.push("Πανταζής, Πάντος (Αγίων Πάντων)");

            if (MobileDateEngine.dateKey === "4-23" && !isGeorgeMoved) namesArr.push("Γιώργος, Γεωργία");
            if (MobileDateEngine.dateKey === "4-24" && !isGeorgeMoved) namesArr.push("Ελισάβετ");
            if (MobileDateEngine.dateKey === "4-25") namesArr.push(isMarkMoved ? "Νίκη" : "Μάρκος, Νίκη"); 

            const fixedNames = DataEngine.dictionaries.fixedNames[MobileDateEngine.dateKey];
            if (fixedNames) namesArr.push(fixedNames);

            return namesArr.filter(Boolean).join(", ");
        },
      
      getSchoolHolidays: () => {
            const m = MobileDateEngine.m;
            const d = MobileDateEngine.d;
            const diff = MobileDateEngine.diffFromEaster;
            if ((m === 12 && d >= 24) || (m === 1 && d <= 7)) return " \u26C4\uFE0F Σχολικές Διακοπές Χριστουγέννων";
            if (diff >= -8 && diff <= 7) return " \uD83D\uDC30\uFE0F Σχολικές Διακοπές Πάσχα";
            if ((m === 6 && d >= 16) || m === 7 || m === 8 || (m === 9 && d <= 10)) return " \u2600\uFE0F Θερινές Σχολικές Διακοπές";
            return "";
        },
};
const MobileWeatherEngine = {
        cachedData: null,
        lastFetch: 0,
        inflight: null,
        fetchWithRetry: (window._ensurePeristasiWeather = (retries = 3) => {
            if (MobileWeatherEngine.cachedData && (Date.now() - MobileWeatherEngine.lastFetch < 1800000)) {
                return Promise.resolve(MobileWeatherEngine.cachedData);
            }
            const WEATHER_CACHE_KEY = 'dimper_weather_v3';
            try {
                const rawW = sessionStorage.getItem(WEATHER_CACHE_KEY);
                if (rawW) {
                    const parsedW = JSON.parse(rawW);
                    if (parsedW && (Date.now() - parsedW.ts < 1800000) && parsedW.data) {
                        MobileWeatherEngine.cachedData = parsedW.data;
                        MobileWeatherEngine.lastFetch = parsedW.ts;
                        return Promise.resolve(parsedW.data);
                    }
                }
            } catch (e) {}
            if (MobileWeatherEngine.inflight) return MobileWeatherEngine.inflight;

            const attempt = async (left) => {
                try {
                    const response = await window._bgFetch(CONFIG.weather.url, {}, 7000);
                    if (!response.ok) throw new Error("HTTP error");
                    MobileWeatherEngine.cachedData = await response.json();
                    MobileWeatherEngine.lastFetch = Date.now();
                    try { sessionStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({ ts: MobileWeatherEngine.lastFetch, data: MobileWeatherEngine.cachedData })); } catch (e) {}
                    return MobileWeatherEngine.cachedData;
                } catch (error) {
                    if (error?.name === "AbortError" || window._isNavLeaving?.()) throw error;
                    if (left > 0) {
                        await new Promise(resolve => setTimeout(resolve, 2000));
                        return attempt(left - 1);
                    }
                    throw error;
                }
            };

            MobileWeatherEngine.inflight = attempt(retries).finally(() => {
                MobileWeatherEngine.inflight = null;
            });
            return MobileWeatherEngine.inflight;
        }),
      hourlyBars: ['', '', ''],
        weatherCodes: {
            0:"☀️", 1:"🌤️", 2:"⛅", 3:"☁️", 45:"🌫️", 48:"🌫️", 51:"🌦️", 53:"🌦️", 55:"🌧️",
            56:"🌧️", 57:"🌧️", 61:"🌧️", 63:"🌧️", 65:"🌧️", 66:"🌧️", 67:"🌧️", 71:"❄️",
            73:"❄️", 75:"❄️", 77:"❄️", 80:"🌦️", 81:"🌧️", 82:"🌧️", 85:"❄️", 86:"❄️",
            95:"⛈️", 96:"⛈️", 99:"⛈️"
        },
        isNonSchoolDay: (dDate) => {
            const dow = dDate.getDay();
            if (dow === 0 || dow === 6) return true;
            const m = dDate.getMonth() + 1, d = dDate.getDate();
            if ((m === 12 && d >= 24) || (m === 1 && d <= 7)) return true;
            if ((m === 6 && d >= 16) || m === 7 || m === 8 || (m === 9 && d <= 10)) return true;
            if (["1-30", "3-25", "5-1", "10-28", "11-17", "11-25"].includes(`${m}-${d}`)) return true;
            const easter = MobileDateEngine.getYearMeta(dDate.getFullYear()).easter;
            const diff = Utils.getDaysDiff(dDate, easter);
            return (diff >= -8 && diff <= 7) || diff === -48 || diff === 50;
        },
        getSmartDayIcon: (data, dayOffset, isOffDay) => {
            const codes = MobileWeatherEngine.weatherCodes;
            const baseIndex = dayOffset * 24;
            const nowHour = new Date().getHours();

            let startH = isOffDay ? 9 : 8;
            let endH = isOffDay ? 20 : 15;

            if (dayOffset === 0) {
                if (nowHour >= 15) {
                    startH = nowHour;
                    endH = Math.max(nowHour, 22);
                } else if (nowHour > startH) {
                    startH = nowHour;
                }
            }

            const snowSet = [71, 73, 75, 77, 85, 86];
            const stormSet = [95, 96, 99];
            const rainSet = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82];

            let hasSnow = false, hasStorm = false, heavyRain = 0, lightRain = 0;
            const dryCounts = {};

            for (let h = startH; h <= endH; h++) {
                const c = data.hourly.weather_code[baseIndex + h];
                if (c === undefined) continue;
                if (snowSet.includes(c)) hasSnow = true;
                else if (stormSet.includes(c)) hasStorm = true;
                else if (rainSet.includes(c)) {
                    if (codes[c] === "🌧️") heavyRain++; else lightRain++;
                } else {
                    const ic = codes[c] || "🌤️";
                    dryCounts[ic] = (dryCounts[ic] || 0) + 1;
                }
            }

            if (hasSnow) return "❄️";
            if (hasStorm) return "⛈️";
            if (heavyRain > 0 || lightRain > 0) return heavyRain >= lightRain ? "🌧️" : "🌦️";

            let bestIcon = "", bestCount = -1;
            for (const ic in dryCounts) {
                if (dryCounts[ic] >= bestCount) { bestCount = dryCounts[ic]; bestIcon = ic; }
            }
            return bestIcon || codes[data.hourly.weather_code[baseIndex + 12]] || "🌤️";
        },
      getHourlyBarHtml: (data, dayOffset, isOffDay) => {
            const codes = MobileWeatherEngine.weatherCodes;
            const baseIndex = dayOffset * 24;
            const now = new Date();
            const nowHour = now.getHours();
            const nowTotalMin = nowHour * 60 + now.getMinutes();
            const rainSet = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99];
            const snowSet = [71, 73, 75, 77, 85, 86];

            let slots;
            if (dayOffset === 0 && ((!isOffDay && nowTotalMin >= 795) || (isOffDay && nowHour >= 15))) {
                slots = nowHour < 15
                    ? [[14, "14:00"], [16, "16:00"], [18, "18:00"], [20, "20:00"]]
                    : (nowHour < 17
                        ? [[15, "15:00"], [17, "17:00"], [19, "19:00"], [21, "21:00"]]
                        : [[17, "17:00"], [19, "19:00"], [21, "21:00"], [23, "23:00"]]);
          } else if (isOffDay) {
                slots = [[9, "09:00"], [13, "13:00"], [17, "17:00"], [21, "21:00"]];
            } else {
                slots = [[8, "08:00"], [10, "09:40"], [11, "11:30"], [13, "13:15", true]];
            }

            const sun = MobileWeatherEngine.getSunMinutes(data, dayOffset);

            return slots.map(([h, label, isEnd]) => {
                const code = data.hourly.weather_code[baseIndex + h];
                const temp = Math.round(data.hourly.temperature_2m[baseIndex + h]);
                const slotMin = h * 60;
                const isNightSlot = (slotMin + 15 >= sun.set || slotMin < sun.rise);
                let icon = codes[code] || "🌤️";
                if (isNightSlot) {
                    if (code === 0 || code === 1) icon = "🌙";
                    else if (code === 2) icon = "☁️";
                }
                let stateCls = "";
                if (snowSet.includes(code)) stateCls = " is-snow";
                else if (rainSet.includes(code)) stateCls = " is-rain";

                const timeHtml = isEnd ? `${label}<span class="eh-bag" aria-hidden="true">🎒</span>` : label;

                return `<div class="eort-hour-col${stateCls}">` +
                       `<span class="eh-time">${timeHtml}</span>` +
                       `<span class="eh-val"><span>${icon}</span><span>${temp}°</span></span>` +
                       `</div>`;
            }).join("");
        },
        getSunMinutes: (data, dayOffset) => {
            const sr = data.daily && data.daily.sunrise && data.daily.sunrise[dayOffset];
            const ss = data.daily && data.daily.sunset && data.daily.sunset[dayOffset];
            if (sr && ss && sr.includes('T') && ss.includes('T')) {
                const srP = sr.split('T')[1].split(':');
                const ssP = ss.split('T')[1].split(':');
                return { rise: (+srP[0]) * 60 + (+srP[1]), set: (+ssP[0]) * 60 + (+ssP[1]) };
            }
            const m = new Date().getMonth();
            const fbSet = [10, 11, 0, 1].includes(m) ? 18 : ([2, 9].includes(m) ? 19 : ([3, 8].includes(m) ? 20 : 21));
            return { rise: 360, set: fbSet * 60 };
        }
    };

const MobileUIEngine = {
        renderHeader: (suffix) => {
            const monthsShort = ['ΙΑΝ','ΦΕΒ','ΜΑΡ','ΑΠΡ','ΜΑΪ','ΙΟΥΝ','ΙΟΥΛ','ΑΥΓ','ΣΕΠ','ΟΚΤ','ΝΟΕ','ΔΕΚ'];
            const mainIcon = document.getElementById(`main-icon${suffix}`);
            const hMonth = mainIcon ? mainIcon.querySelector('.eort-icon-header') : null;
            const hIcon = document.getElementById(`dynamic-day-icon${suffix}`);
            const hDate = document.getElementById(`eort-date${suffix}`);
            const diffDays = Utils.getDaysDiff(MobileDateEngine.viewDate, MobileDateEngine.today);

            if(hMonth) hMonth.innerText = monthsShort[MobileDateEngine.m - 1];
            if(hIcon) hIcon.innerText = MobileDateEngine.d;
            if(mainIcon) {
                mainIcon.classList.toggle('is-returnable', diffDays !== 0);
                mainIcon.title = diffDays !== 0 ? "Επιστροφή στο Σήμερα" : "";
            }
            if(hDate) {
                let prefix = "";
                
                if (diffDays === 0) prefix = "Σήμερα, ";
                else if (diffDays === 1) prefix = "Αύριο, ";
                else if (diffDays === -1) prefix = "Χθες, ";
                else if (diffDays > 1) prefix = `Σε ${diffDays} μέρες, `;
                else if (diffDays < -1) prefix = `Πριν ${Math.abs(diffDays)} μέρες, `;
                
                const baseDateStr = MobileDateEngine.viewDate.toLocaleDateString('el-GR', { weekday: 'long', day: 'numeric', month: 'long' });
                
                if (Math.abs(diffDays) >= 5) {
                    hDate.innerHTML = `${prefix}${baseDateStr} <span class="return-to-today-badge">(↺)</span>`;
                    hDate.classList.add('is-returnable');
                    hDate.title = "Επιστροφή στο Σήμερα";
                } else {
                    hDate.innerHTML = prefix + baseDateStr; 
                    hDate.classList.remove('is-returnable');
                    hDate.title = "";
                }
            }
        },
        renderHolidays: (suffix) => {
            const worldDays = MobileHolidayEngine.getWorldDays();
            const wdDiv = document.getElementById(`eort-world-day${suffix}`);
            if(wdDiv) { wdDiv.innerHTML = worldDays.join(" / "); wdDiv.style.display = worldDays.length ? "block" : "none"; }

            const holidays = MobileHolidayEngine.getHolidays();
            const hDiv = document.getElementById(`eort-holiday${suffix}`);
            if(hDiv) { hDiv.innerHTML = holidays.join("<br>"); hDiv.style.display = holidays.length ? "block" : "none"; }

            const names = MobileHolidayEngine.getNames();
            const nDiv = document.getElementById(`eort-names${suffix}`);
            if(nDiv) {
                if (names) { nDiv.innerHTML = "<b>Γιορτάζουν:</b><br>" + names; nDiv.style.display = "block"; } 
                else { nDiv.style.display = "none"; }
            }

            const schoolStr = MobileHolidayEngine.getSchoolHolidays();
            const sDiv = document.getElementById(`eort-school${suffix}`);
            if(sDiv) { sDiv.innerText = schoolStr; sDiv.style.display = schoolStr ? "block" : "none"; }
        },
      renderWeather: async () => {
            try {
                const data = await MobileWeatherEngine.fetchWithRetry();
                const daysArr = ['Κυρ','Δευ','Τρι','Τετ','Πεμ','Παρ','Σαβ'];
                let wHtml = '';
                
                let bgClass = '', advisorHtml = '', advBorder = '', advBg = '', advDisplay = 'none';

                for(let i=0; i<3; i++) {
                    const dDate = new Date(MobileDateEngine.today);
                    dDate.setDate(dDate.getDate() + i);
                    const dName = (i===0) ? "Σήμερα" : (i===1 ? "Αύριο" : daysArr[dDate.getDay()]);
                    const baseIndex = i * 24;
                    const dayTemps = data.hourly.temperature_2m.slice(baseIndex, baseIndex + 24);
                    const maxTemp = Math.round(Math.max(...dayTemps));
                    const minTemp = Math.round(Math.min(...dayTemps));
                    
                  const isOffDay = MobileWeatherEngine.isNonSchoolDay(dDate);
                    let feelsLikeHour = isOffDay ? 13 : 8;
                    let feelsLikeText = isOffDay ? "Αίσθηση 1μμ" : "Αίσθηση 8πμ";

                    if (i === 0) {
                        feelsLikeHour = new Date().getHours();
                        feelsLikeText = "Αίσθηση";
                    }
                    const currentFeelsLike = Math.round(data.hourly.apparent_temperature[baseIndex + feelsLikeHour]); 
                    
                    const mainCode = MobileWeatherEngine.getSmartDayIcon(data, i, isOffDay);
                    MobileWeatherEngine.hourlyBars[i] = MobileWeatherEngine.getHourlyBarHtml(data, i, isOffDay);

                    if (i === 0) {
                        const now = new Date();
                        const currentHour = now.getHours();
                        const nowMin = currentHour * 60 + now.getMinutes();
                        const sunToday = MobileWeatherEngine.getSunMinutes(data, 0);
                        const isNight = (nowMin >= sunToday.set || nowMin < sunToday.rise);
                        const isGolden = Math.abs(nowMin - sunToday.rise) <= 30 || Math.abs(nowMin - sunToday.set) <= 30;
                        const currentCode = data.hourly.weather_code[currentHour];
                        const isSnowNow = [71,73,75,77,85,86].includes(currentCode);
                        const isRainNow = [51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(currentCode);
                        const isCloudNow = [3, 45, 48].includes(currentCode);

                        if (isSnowNow) bgClass = isNight ? 'bg-weather-night-snow' : 'bg-weather-snow';
                        else if (isRainNow) bgClass = isNight ? 'bg-weather-night-rain' : 'bg-weather-rain';
                        else if (isGolden && !isCloudNow) bgClass = 'bg-weather-dusk';
                        else if (isNight) bgClass = (isCloudNow || currentCode === 2) ? 'bg-weather-night-cloud' : 'bg-weather-night';
                        else if (isCloudNow) bgClass = 'bg-weather-cloud';
                        else bgClass = 'bg-weather-sun';

                        if (currentHour >= 2 && currentHour < 6) {
                            advDisplay = 'none';
                        } else {
                            let hasRain = false, hasSnow = false, checkTemp = 0;
                            let msg = "", icon = "";
                            
                            if (currentHour >= 6 && currentHour < 16) {
                                for (let h = 6; h <= 14; h++) {
                                    const code = data.hourly.weather_code[baseIndex + h];
                                    if ([51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(code)) hasRain = true;
                                    if ([71,73,75,77,85,86].includes(code)) hasSnow = true;
                                }
                                checkTemp = data.hourly.apparent_temperature[baseIndex + currentHour];

                                if (hasSnow) { icon = "⛄"; msg = "Προσοχή για χιόνι! Ντύσου σαν κρεμμύδι 🧅!"; advBorder = "#1e6cff"; advBg = "rgba(30, 108, 255, 0.1)"; } 
                                else if (hasRain) { icon = "☔"; msg = "Προσοχή για βροχή! Μην ξεχάσεις την ομπρέλα σου!"; advBorder = "#3b82f6"; advBg = "rgba(59, 130, 246, 0.1)"; } 
                                else if (checkTemp < 1) { icon = "🧣"; msg = "Έχει παγωνιά έξω! Σκούφος και γάντια απαραίτητα!"; advBorder = "#0ea5e9"; advBg = "rgba(14, 165, 233, 0.1)"; } 
                                else if (checkTemp > 26) { icon = "☀️"; msg = "Ζεστούλα έξω! Μην ξεχάσεις το παγούρι με το νερό σου!"; advBorder = "#f59e0b"; advBg = "rgba(245, 158, 11, 0.1)"; } 
                                else { icon = "🌤️"; msg = "Ιδανικός καιρός αυτή τη στιγμή για παιχνίδι!"; advBorder = "#10b981"; advBg = "rgba(16, 185, 129, 0.1)"; }
                           } else {
                                const tomorrowIndex = (currentHour >= 16) ? baseIndex + 24 : baseIndex;
                                const textDay = (currentHour < 6) ? "Το πρωί" : "Αύριο";

                                for (let h = 6; h <= 14; h++) {
                                    const code = data.hourly.weather_code[tomorrowIndex + h];
                                    if ([51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(code)) hasRain = true;
                                    if ([71,73,75,77,85,86].includes(code)) hasSnow = true;
                                }

                                // ΝΕΟ: Έλεγχος αν από τις 8:00 μέχρι τις 15:00 η θερμοκρασία ξεπεράσει τους 25
                                let willBeHot = false;
                                for (let h = 8; h <= 15; h++) {
                                    if (data.hourly.apparent_temperature[tomorrowIndex + h] > 26) {
                                        willBeHot = true;
                                        break; // Μόλις βρει ότι περνάει τους 25, σταματάει το ψάξιμο
                                    }
                                }

                                checkTemp = data.hourly.apparent_temperature[tomorrowIndex + 8]; // Το κρατάμε για τον έλεγχο του κρύου στις 08:00

                                if (hasSnow) { icon = "⛄"; msg = `${textDay} περιμένουμε χιόνι! Ετοίμασε ζεστά ρούχα 🧅!`; advBorder = "#1e6cff"; advBg = "rgba(30, 108, 255, 0.1)"; } 
                                else if (hasRain) { icon = "☔"; msg = `${textDay} δίνει βροχή! Μην ξεχάσεις την ομπρέλα σου!`; advBorder = "#3b82f6"; advBg = "rgba(59, 130, 246, 0.1)"; } 
                                else if (checkTemp < 1) { icon = "🧣"; msg = `${textDay === "Το πρωί" ? "Σήμερα" : "Αύριο"} το πρωί θα έχει παγωνιά! Ετοίμασε σκούφο/γάντια!`; advBorder = "#0ea5e9"; advBg = "rgba(14, 165, 233, 0.1)"; } 
                                else if (willBeHot) { icon = "☀️"; msg = `${textDay} θα κάνει ζέστη! Μην ξεχάσεις το παγούρι σου!`; advBorder = "#f59e0b"; advBg = "rgba(245, 158, 11, 0.1)"; } 
                                else { icon = "🌤️"; msg = `${textDay} φαίνεται ιδανικός καιρός για παιχνίδι!`; advBorder = "#10b981"; advBg = "rgba(16, 185, 129, 0.1)"; }
                            }
                            
                            advisorHtml = `<span class="smart-advisor-icon">${icon}</span> <div class="smart-advisor-text">${msg}</div>`;
                            advDisplay = 'flex';
                        }
                    }

                  wHtml += `
                        <div class="c-day-card ${i===0 ? 'is-selected' : ''}" data-day-idx="${i}">
                            <span class="c-day-name">${dName}</span>
                            <span class="c-day-icon">${mainCode}</span>
                            <div class="c-day-temps"><span class="c-max">${maxTemp}°</span> <span>${minTemp}°</span></div>
                            <div class="c-day-feels">${feelsLikeText}: <span>${currentFeelsLike}°</span></div>
                        </div>`;
                }

               const liveTempRaw = (data.current && typeof data.current.temperature_2m === 'number')
                    ? data.current.temperature_2m
                    : data.hourly.temperature_2m[new Date().getHours()];
                const liveTemp = Math.round(liveTempRaw);

                ['', '-mobile'].forEach(suffix => {
                    const tagEl = document.getElementById(`hub-weather-tag${suffix}`);
                    if (tagEl && !isNaN(liveTemp)) {
                        tagEl.innerHTML = `<span>📍</span><span>Περίσταση</span><span class="hub-live-dot" aria-hidden="true"></span><span class="hub-live-temp">${liveTemp}°</span>`;
                    }

                    const container = document.getElementById(`hub-weather-container${suffix}`);
                    if(container) container.innerHTML = wHtml;

                  const hourlyBar = document.getElementById(`hub-hourly-bar${suffix}`);
                    if (hourlyBar) {
                        hourlyBar.innerHTML = MobileWeatherEngine.hourlyBars[0] || '';
                        hourlyBar.setAttribute('data-day', '0');
                        hourlyBar.style.display = 'grid';
                    }

                    const widgetBox = document.getElementById(`eortologio-widget-box${suffix}`);
                    if (widgetBox && bgClass) {
                        widgetBox.classList.remove(
                            'bg-weather-sun', 'bg-weather-dusk', 'bg-weather-cloud',
                            'bg-weather-rain', 'bg-weather-snow', 'bg-weather-night',
                            'bg-weather-night-cloud', 'bg-weather-night-rain', 'bg-weather-night-snow'
                        );
                        widgetBox.classList.add(bgClass);
                    }

                    const advisorBox = document.getElementById(suffix === '-mobile' ? 'smart-weather-advisor-mobile' : 'smart-weather-advisor');
                    if (advisorBox) {
                        advisorBox.innerHTML = advisorHtml;
                        advisorBox.style.borderLeftColor = advBorder;
                        advisorBox.style.background = advBg;
                        advisorBox.style.display = advDisplay;
                    }
                });

         } catch (error) {
                if (error?.name === "AbortError" || window._isNavLeaving?.()) return;
                ['', '-mobile'].forEach(suffix => {
                    const container = document.getElementById(`hub-weather-container${suffix}`);
                    if (container) container.innerHTML = "<div style='font-size:10px;color:#888;width:100%;text-align:center;'>Η υπηρεσία καιρού είναι προσωρινά μη διαθέσιμη.</div>";
                    const hourlyBar = document.getElementById(`hub-hourly-bar${suffix}`);
                    if (hourlyBar) hourlyBar.style.display = 'none';
                });
            }
        },
        renderAll: () => {
            ['', '-mobile'].forEach(suffix => {
                if (document.getElementById(`eortologio-widget-box${suffix}`)) {
                    MobileUIEngine.renderHeader(suffix);
                    MobileUIEngine.renderHolidays(suffix);
                }
            });
          
        }
    };
// --- ΝΕΟ: ΜΗΧΑΝΗ ΑΝΑΖΗΤΗΣΗΣ (MOBILE) ---
    const MobileSearchEngine = {
       index: [],
        isBuiltForYear: null,
        // ΠΡΟΣΘΗΚΗ: Μετατροπή και του ς σε σ για να "πιάνει" τις βιαστικές πληκτρολογήσεις
        normalize: (str) => str ? str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ς/g, "σ") : "",
     buildIndex: () => {
            const today = MobileDateEngine.today;
            const startY = today.getFullYear(), startM = today.getMonth(), startD = today.getDate();
            const todayKey = `${startY}-${startM + 1}-${startD}`;
            if (MobileSearchEngine.isBuiltForYear === todayKey) return; 
            
            MobileSearchEngine.index = [];
            const originalDate = new Date(MobileDateEngine.viewDate); 
            const dateFmt = new Intl.DateTimeFormat('el-GR', { day: 'numeric', month: 'long' });
            
            const startDate = new Date(startY, startM, startD);
            const endDate = new Date(startY + 1, startM, startD);
            const totalDays = Utils.getDaysDiff(endDate, startDate);

            for (let i = 0; i < totalDays; i++) {
                const testDate = new Date(startY, startM, startD + i);
                MobileDateEngine.viewDate = testDate;
                MobileDateEngine.init(true);
                
                const terms = [];
                const names = MobileHolidayEngine.getNames(); if (names) terms.push(names);
                const hols = MobileHolidayEngine.getHolidays(); if (hols.length) terms.push(...hols);
                const wds = MobileHolidayEngine.getWorldDays(); if (wds.length) terms.push(...wds);
                
                const rawText = terms.join(" | ").replace(/<\/?[^>]+(>|$)/g, ""); 
                const yearSuffix = testDate.getFullYear() !== startY ? ` ${testDate.getFullYear()}` : "";
                const displayDateStr = dateFmt.format(testDate) + yearSuffix;
                
                MobileSearchEngine.index.push({
                    targetDate: new Date(testDate),
                    displayDate: displayDateStr,
                    rawText: rawText.trim() ? rawText : "Χωρίς ιδιαίτερες εορτές",
                    searchKey: MobileSearchEngine.normalize(displayDateStr + " " + rawText)
                });
            }
            MobileDateEngine.viewDate = originalDate;
            MobileDateEngine.init(true);
            MobileSearchEngine.isBuiltForYear = todayKey;
        },
      search: (query) => {
            const q = MobileSearchEngine.normalize(query);
            if (!q || q.length < 2) return [];
            
            const words = q.split(/\s+/).filter(word => word.length > 0);
            if (words.length === 0) return [];
            
            MobileSearchEngine.buildIndex();
            return MobileSearchEngine.index.filter(item => 
                words.every(w => item.searchKey.includes(w))
            ).slice(0, 8);
        }
    };
   const MobileAppController = {
        init: async () => {
            const hasMobile = document.getElementById("eortologio-widget-box-mobile");
            const hasPC = document.getElementById("eortologio-widget-box");
            if (!hasMobile && !hasPC) return;

            MobileDateEngine.init();
            ['', '-mobile'].forEach(suffix => {
                if (document.getElementById(`eortologio-widget-box${suffix}`)) {
                    MobileUIEngine.renderHeader(suffix);
                }
            });
            MobileUIEngine.renderWeather();

          await DataEngine.fetchData();
            ['', '-mobile'].forEach(suffix => {
                if (document.getElementById(`eortologio-widget-box${suffix}`)) {
                    MobileUIEngine.renderHolidays(suffix);
                }
            });
            let isAnimating = false;
            const animateToDate = (targetDate) => {
                if (isAnimating) return;
                const diff = Utils.getDaysDiff(targetDate, MobileDateEngine.viewDate);
                if (diff === 0) return;
                isAnimating = true;

                const outClass = diff > 0 ? 'anim-slide-out-left' : 'anim-slide-out-right';
                const inClass = diff > 0 ? 'anim-slide-in-right' : 'anim-slide-in-left';

                ['', '-mobile'].forEach(suffix => {
                    const eortBox = document.getElementById(`eortologio-widget-box${suffix}`);
                    if (!eortBox) return;
                    const elements = eortBox.querySelectorAll(`#eort-date${suffix}, .info-box`);
                    elements.forEach(el => {
                        el.classList.remove('anim-slide-in-right', 'anim-slide-in-left', 'anim-slide-out-left', 'anim-slide-out-right');
                        if (el.style.display !== 'none' || el.id === `eort-date${suffix}`) el.classList.add(outClass);
                    });
                });

              setTimeout(() => {
                    const prevRealDay = MobileDateEngine.today.getDate();
                    MobileDateEngine.viewDate = new Date(targetDate);
                    MobileDateEngine.init();
                    if (MobileSearchEngine.isBuiltForYear !== null) MobileSearchEngine.buildIndex();
                    MobileUIEngine.renderAll();
                    if (MobileDateEngine.today.getDate() !== prevRealDay) MobileUIEngine.renderWeather();

                    ['', '-mobile'].forEach(suffix => {
                        const eortBox = document.getElementById(`eortologio-widget-box${suffix}`);
                        if (!eortBox) return;
                        const elements = eortBox.querySelectorAll(`#eort-date${suffix}, .info-box`);
                        elements.forEach(el => {
                            el.classList.remove(outClass);
                            if (el.style.display !== 'none' || el.id === `eort-date${suffix}`) el.classList.add(inClass);
                        });
                    });
                    isAnimating = false;
                }, 250); 
            };

            const animateAndChangeDay = (offset) => {
                const target = new Date(MobileDateEngine.viewDate);
                target.setDate(target.getDate() + offset);
                animateToDate(target);
            };

            ['', '-mobile'].forEach(suffix => {
                const eortBox = document.getElementById(`eortologio-widget-box${suffix}`);
                if (!eortBox) return;
                
                const searchPrefix = suffix === '-mobile' ? 'mob' : 'pc';
                const searchBox = document.getElementById(`${searchPrefix}-eort-search-box`);
                const searchIcon = document.getElementById(`${searchPrefix}-eort-search-icon`);
                const searchInput = document.getElementById(`${searchPrefix}-eort-search-input`);
                const searchResults = document.getElementById(`${searchPrefix}-eort-search-results`);
                const groupWrap = eortBox.querySelector('.eort-date-search-group');

                const revealSearch = () => {
                    if (searchBox && searchBox.style.display !== 'flex') {
                        searchBox.style.display = 'flex';
                    }
                };

                const prevBtn = document.getElementById(`eort-prev-day${suffix}`);
                const nextBtn = document.getElementById(`eort-next-day${suffix}`);
                if (prevBtn) prevBtn.addEventListener('click', () => { revealSearch(); animateAndChangeDay(-1); });
                if (nextBtn) nextBtn.addEventListener('click', () => { revealSearch(); animateAndChangeDay(1); });

              const mainIconEl = document.getElementById(`main-icon${suffix}`);
                if (mainIconEl) {
                    mainIconEl.addEventListener('click', () => {
                        if (mainIconEl.classList.contains('is-returnable')) animateToDate(MobileDateEngine.today);
                    });
                }

                const dateEl = document.getElementById(`eort-date${suffix}`);
                if (dateEl) {
                    dateEl.addEventListener('click', () => {
                        if (dateEl.classList.contains('is-returnable')) animateToDate(MobileDateEngine.today);
                    });
                }

             // Swipes (Με προστασία pinch-zoom & πεδίου αναζήτησης)
                let touchStartX = null, touchStartY = 0;
                eortBox.addEventListener('touchstart', (e) => {
                    if ((e.touches && e.touches.length > 1) || e.target.closest('.eort-search-box')) {
                        touchStartX = null;
                        return;
                    }
                    touchStartX = e.changedTouches[0].screenX;
                    touchStartY = e.changedTouches[0].screenY;
                }, { passive: true });
                
               eortBox.addEventListener('touchend', (e) => {
                    if (touchStartX === null || (e.touches && e.touches.length > 0) || e.target.closest('.eort-search-box')) return;
                    const diffX = touchStartX - e.changedTouches[0].screenX;
                    const diffY = touchStartY - e.changedTouches[0].screenY;
                    touchStartX = null;
                    if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY) * 1.5) {
                        revealSearch();
                        if (diffX > 0) animateAndChangeDay(1); else animateAndChangeDay(-1); 
                    }
                }, { passive: true });

                // Search
            // Search
                if (searchIcon && searchInput && searchResults) {
                  searchIcon.addEventListener('click', (e) => {
                        e.stopPropagation();
                        searchBox.classList.toggle('active');
                        if (searchBox.classList.contains('active')) {
                            if (groupWrap) groupWrap.classList.add('searching');
                            searchInput.focus();
                            setTimeout(() => {
                                if (!searchBox.classList.contains('active')) return;
                                const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 50));
                                idle(() => MobileSearchEngine.buildIndex());
                            }, 320);
                        } else {
                            searchInput.value = ''; searchInput.blur();
                            searchResults.classList.remove('show');
                            if (groupWrap) groupWrap.classList.remove('searching');
                        }
                    });

                    searchInput.addEventListener('input', (e) => {
                        const res = MobileSearchEngine.search(e.target.value);
                        if (e.target.value.length >= 2) {
                            if (res.length > 0) {
                                searchResults.innerHTML = res.map(r => 
                                    `<div class="search-res-item" data-time="${r.targetDate.getTime()}">
                                        <span class="search-res-date">${r.displayDate}</span>
                                        ${r.rawText.substring(0, 48)}${r.rawText.length > 48 ? '...' : ''}
                                    </div>`
                                ).join('');
                            } else {
                                searchResults.innerHTML = '<div class="search-res-item" style="color:#888; pointer-events:none;">Δεν βρέθηκε κάτι...</div>';
                            }
                            searchResults.classList.add('show');
                        } else {
                            searchResults.classList.remove('show');
                        }
                    });

                    searchResults.addEventListener('click', (e) => {
                        const item = e.target.closest('.search-res-item');
                        if (item && item.getAttribute('data-time')) {
                            const targetDate = new Date(parseInt(item.getAttribute('data-time')));
                            searchBox.classList.remove('active');
                            searchInput.value = ''; searchInput.blur();
                            searchResults.classList.remove('show');
                            if (groupWrap) groupWrap.classList.remove('searching');
                            animateToDate(targetDate); 
                        }
                    });

                 } // Κλείσιμο if (searchIcon && searchInput && searchResults)

              const wContainer = document.getElementById(`hub-weather-container${suffix}`);
                const wHourlyBar = document.getElementById(`hub-hourly-bar${suffix}`);
                if (wContainer && wHourlyBar) {
                    wContainer.addEventListener('click', (e) => {
                        const card = e.target.closest('.c-day-card');
                        if (!card) return;
                        const idx = parseInt(card.getAttribute('data-day-idx'), 10);
                        if (isNaN(idx) || !MobileWeatherEngine.hourlyBars[idx]) return;
                        wContainer.querySelectorAll('.c-day-card').forEach(c => c.classList.remove('is-selected'));
                        card.classList.add('is-selected');
                        wHourlyBar.setAttribute('data-day', String(idx));
                        wHourlyBar.innerHTML = MobileWeatherEngine.hourlyBars[idx];
                    });
                }
            }); // <-- Εδώ κλείνει οριστικά η λούπα forEach!

            // --- ΚΑΘΟΛΙΚΟ ΚΛΕΙΣΙΜΟ ΑΝΑΖΗΤΗΣΗΣ (Τρέχει μόνο 1 Φορά για όλα) ---
            const closeAllSearches = () => {
                ['mob', 'pc'].forEach(pref => {
                    const sBox = document.getElementById(`${pref}-eort-search-box`);
                    const sInput = document.getElementById(`${pref}-eort-search-input`);
                    const sResults = document.getElementById(`${pref}-eort-search-results`);
                    if (sBox && sBox.classList.contains('active')) {
                        sBox.classList.remove('active');
                        if (sInput) { sInput.value = ''; sInput.blur(); }
                        if (sResults) sResults.classList.remove('show');
                    }
                });
                document.querySelectorAll('.eort-date-search-group').forEach(g => g.classList.remove('searching'));
            };

           const mobSearchBoxRef = document.getElementById('mob-eort-search-box');
            const pcSearchBoxRef = document.getElementById('pc-eort-search-box');
            const hasOpenEortSearch = () => Boolean(
                mobSearchBoxRef?.classList.contains('active') || pcSearchBoxRef?.classList.contains('active')
            );

            // Κλείνει την αναζήτηση όταν πατήσεις εκτός (0 κόστος όταν είναι κλειστή)
            document.addEventListener('click', (e) => {
                if (!hasOpenEortSearch()) return;
                const isInside = e.target.closest('#mob-eort-search-box') || e.target.closest('#pc-eort-search-box');
                const isIcon = e.target.closest('#mob-eort-search-icon') || e.target.closest('#pc-eort-search-icon');
                if (!isInside && !isIcon) closeAllSearches();
            }, { passive: true });

            // Κλείνει την αναζήτηση αν πατήσεις ESC (Προσθήκη για το PC)
            document.addEventListener('keydown', (e) => {
                if (e.key === "Escape" && hasOpenEortSearch()) closeAllSearches();
            });
        }
    };

const bootEortologio = () => runAfterLibCss(() => {
        const mobBox = document.getElementById("eortologio-widget-box-mobile");
        const pcBox = document.getElementById("eortologio-widget-box");
        if (!mobBox && !pcBox) return;
        if (document.getElementById("premium-lib-container")) {
            const target = pcBox || mobBox;
            if (target && target.offsetParent === null) {
                if ("ResizeObserver" in window) {
                    const ro = new ResizeObserver(() => {
                        if (target.offsetParent !== null) {
                            ro.disconnect();
                            MobileAppController.init();
                        }
                    });
                    ro.observe(target);
                }
                return;
            }
        }
        if (pcBox && window.innerWidth > 768) {
            MobileAppController.init();
        } else {
            observeNearStable([mobBox, pcBox].filter(Boolean), MobileAppController.init, "300px");
        }
    });

   if (window.innerWidth <= 768) {
        scheduleBelowFold(bootEortologio);
    } else if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bootEortologio, { once: true });
    } else {
        bootEortologio();
    }
})();


;(() => {
    "use strict";
// HMEROLO
   const CONFIG = Object.freeze({
       feedUrl: 'https://dimperist.blogspot.com/feeds/posts/summary?alt=json&max-results=500',
       quotesJsonUrl: 'https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/hmeroquotes1.json',
       tooltipDelay: 200 
    });

  const Utils = {
        cleanTitle: (rawStr) => {
            if (!rawStr) return 'Χωρίς τίτλο';
            return rawStr.replace(/&laquo;|&#171;|\u00C2\u00AB|\u00A4\u00C3/g, '«').replace(/&raquo;|&#187;|\u00C2\u00BB|\u00A5\u00C3/g, '»').replace(/&ldquo;|&rdquo;|&#8220;|&#8221;|&quot;/g, '"').replace(/&lsquo;|&rsquo;|&#8216;|&#8217;|&#39;/g, "'").replace(/&#183;|&middot;/g, '·').replace(/&ndash;|&#8211;/g, '-').replace(/&mdash;|&#8212;/g, '—').replace(/&amp;/g, '&').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/&nbsp;/g, ' ').trim();
        },
        getQuote: () => {
            if (!DataEngine.quotesArray || DataEngine.quotesArray.length === 0) return "Μια υπέροχη μέρα σε περιμένει!";
            let used = [];
            try { used = JSON.parse(localStorage.getItem('usedQuotes')) || []; } catch(e) {}
            if (!Array.isArray(used)) used = [];
            if (used.length >= DataEngine.quotesArray.length) used = [];
            const usedSet = new Set(used);
            const available = [];
            for (let i = 0; i < DataEngine.quotesArray.length; i++) {
                if (!usedSet.has(i)) available.push(i);
            }
            if (available.length === 0) {
                used = [];
                for (let i = 0; i < DataEngine.quotesArray.length; i++) available.push(i);
            }
            const randomIndex = available[Math.floor(Math.random() * available.length)];
            used.push(randomIndex);
            try { localStorage.setItem('usedQuotes', JSON.stringify(used)); } catch(e) {}
            return DataEngine.quotesArray[randomIndex];
        },
      _todayVal: '',
        _todayTs: 0,
        getTodayStr: () => {
            const now = Date.now();
            if (now - Utils._todayTs < 10000 && Utils._todayVal) return Utils._todayVal;
            Utils._todayTs = now;
            const d = new Date(now);
            Utils._todayVal = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            return Utils._todayVal;
        },

     _easterCache: {},
        getOrthodoxEaster: (year) => {
            if (Utils._easterCache[year]) return Utils._easterCache[year];
            const a = year % 4;
            const b = year % 7;
            const c = year % 19;
            const d = (19 * c + 15) % 30;
            const e = (2 * a + 4 * b - d + 34) % 7;
            const month = Math.floor((d + e + 114) / 31);
            const day = ((d + e + 114) % 31) + 1;
            const easter = new Date(year, month - 1, day);
            easter.setDate(easter.getDate() + 13);
            Utils._easterCache[year] = easter;
            return easter;
        },

_landmarkCache: {},
        getLandmarkIcon: (date) => {
            const y = date.getFullYear();
            const m = date.getMonth() + 1;
            const d = date.getDate();
            const ck = `${y}-${m}-${d}`;
            if (ck in Utils._landmarkCache) return Utils._landmarkCache[ck];
            
            let events = []; 

           // Σταθερές Εορτές 
           if (m === 1 && d === 1) events.push({ icon: '🎆', name: 'Πρωτοχρονιά' });
            if (m === 1 && d === 6) events.push({ icon: '💧', name: 'Άγια Θεοφάνια' });
            if (m === 1 && d === 7) events.push({ icon: '🪔', name: 'Αγίου Ιωάννου Προδρόμου' });
            if (m === 1 && d === 30) events.push({ icon: '📖', name: 'Τριών Ιεραρχών' });
            if (m === 3 && d === 25) events.push({ icon: '🇬🇷', name: '25η Μαρτίου' });
            if (m === 5 && d === 1) events.push({ icon: '🌸', name: 'Εργατική Πρωτομαγιά' });
            if (m === 6 && d === 29) events.push({ icon: '🔑', name: 'Αποστόλων Πέτρου και Παύλου' });
          if (m === 6 && d === 30) events.push({ icon: '📜', name: 'Σύναξις Αγίων 12 Αποστόλων' });
            if (m === 7 && d === 1) events.push({ icon: '⚕️', name: 'Αγίων Αναργύρων (Κοσμά & Δαμιανού)' });
            if (m === 7 && d === 20) events.push({ icon: '⚡', name: 'Προφήτου Ηλιού' });
           if (m === 7 && d === 26) events.push({ icon: '👁️', name: 'Αγίας Παρασκευής' });
           if (m === 7 && d === 28) events.push({ icon: '🍎', name: 'Αγίας Ειρήνης Χρυσοβαλάντου' });
            if (m === 8 && d === 6) events.push({ icon: '☀️', name: 'Μεταμόρφωση του Σωτήρος' });
            if (m === 8 && d === 15) events.push({ icon: '⛪', name: 'Δεκαπενταύγουστος' });
            if (m === 9 && d === 8) events.push({ icon: '🌸', name: 'Γενέθλιον της Θεοτόκου' });
            if (m === 10 && d === 28) events.push({ icon: '🇬🇷', name: '28η Οκτωβρίου' });
            if (m === 11 && d === 17) events.push({ icon: '🕊️', name: '17η Νοεμβρίου' });
            if (m === 12 && d === 18) events.push({ icon: '🐾', name: 'Άγιος Μόδεστος' });
            if (m === 12 && d === 25) events.push({ icon: '🎄', name: 'Χριστούγεννα' });

            // Κινητές Εορτές
           const easter = Utils.getOrthodoxEaster(y);
const utcDate = Date.UTC(y, m - 1, d);
const utcEaster = Date.UTC(easter.getFullYear(), easter.getMonth(), easter.getDate());
const daysDiff = Math.round((utcDate - utcEaster) / (1000 * 60 * 60 * 24));

if (daysDiff === -59) events.push({ icon: '🥩', name: 'Τσικνοπέμπτη' });
if (daysDiff === -48) events.push({ icon: '🪁', name: 'Καθαρά Δευτέρα' });
if (daysDiff === -8)  events.push({ icon: '🌱', name: 'Σάββατο του Λαζάρου' });
 if (daysDiff === -7) events.push({ icon: '🌿', name: 'Κυριακή των Βαΐων' });
if (daysDiff === 0)   events.push({ icon: '🕯️', name: 'Κυριακή του Πάσχα' });
if (daysDiff === 5)   events.push({ icon: '⛪', name: 'Ζωοδόχου Πηγής' });
if (daysDiff === 7)   events.push({ icon: '☝️', name: 'Κυριακή του Θωμά' });
if (daysDiff === 50)  events.push({ icon: '🌿', name: 'Αγίου Πνεύματος' });

          
       const res = events.length > 0
                ? { icon: events.map(e => e.icon).join(''), name: events.map(e => e.name).join(' & ') }
                : null;
            Utils._landmarkCache[ck] = res;
            return res;
        },

        _holidayCache: {},
        getHolidayInfo: (date) => {
            const y = date.getFullYear();
            const m = date.getMonth() + 1;
            const d = date.getDate();
            const ck = `${y}-${m}-${d}`;
            if (ck in Utils._holidayCache) return Utils._holidayCache[ck];
            const dayOfWeek = date.getDay();

          // --- Βοηθητική συνάρτηση: Υπολογίζει αν πέφτει Σ/Κ και επιστρέφει την Παρασκευή ---
            const getCelebDay = (month, targetDay) => {
                const wd = new Date(y, month - 1, targetDay).getDay();
                if (wd === 6) return targetDay - 1; // Αν Σάββατο, πάει Παρασκευή (-1 μέρα)
                if (wd === 0) return targetDay - 2; // Αν Κυριακή, πάει Παρασκευή (-2 μέρες)
                return targetDay; // Αλλιώς (Καθημερινή) μένει στην κανονική της μέρα!
            };

          const computeHol = () => {
                if (m === 10 && d === 28) return '28η Οκτωβρίου (Εθνική Εορτή)';
                if (m === 12 && d === 18) return 'Εορτασμός Αγίου Μοδέστου';
                if (m === 3 && d === 25) return '25η Μαρτίου (Εθνική Εορτή)';
                if (m === 5 && d === 1)  return 'Εργατική Πρωτομαγιά';

                if (m === 3 && d === getCelebDay(3, 24)) return 'Σχολική Γιορτή 25ης Μαρτίου';
                if (m === 10 && d === getCelebDay(10, 27)) return 'Σχολική Γιορτή 28ης Οκτωβρίου';
                if (m === 11 && d === getCelebDay(11, 17)) return '17η Νοεμβρίου (Σχολική Γιορτή)';

                if ((m === 12 && d >= 24) || (m === 1 && d <= 7)) return 'Διακοπές Χριστουγέννων';

                const easter = Utils.getOrthodoxEaster(y);
                const utcDate = Date.UTC(y, m - 1, d);
                const utcEaster = Date.UTC(easter.getFullYear(), easter.getMonth(), easter.getDate());
                const daysDiff = Math.round((utcDate - utcEaster) / (1000 * 60 * 60 * 24));

                if (daysDiff === -48) return 'Καθαρά Δευτέρα';
                if (daysDiff === 50) return 'Αγίου Πνεύματος';
                if (daysDiff >= -8 && daysDiff <= 7) return 'Διακοπές Πάσχα';
                if ((m === 6 && d >= 16) || m === 7 || m === 8 || (m === 9 && d <= 10)) return 'Καλοκαιρινές Διακοπές';
                if (dayOfWeek === 0 || dayOfWeek === 6) return 'Σαββατοκύριακο';
                return null;
            };
            return (Utils._holidayCache[ck] = computeHol());
        }
    };

const DataEngine = {
        postsByDate: {},
        bloggerItems: [],
        parentItems: [],
        parentsSynced: false,
        parentsPromise: null,
        quotesArray: [],
        initialLoaded: false,
        initialPromise: null,
        oldestLoadedDate: '',
        allLoaded: false,
        fullLoadFailed: false,
        fullLoadPromise: null,
        onFullLoadCbs: [],
        _rebuildMap: () => {
            const nextMap = {};
            let minDate = '';
            const pushTuple = ([dateStr, rawTitle, url, thumb], trackMin) => {
                if (!dateStr) return;
                if (trackMin && (!minDate || dateStr < minDate)) minDate = dateStr;
                if (!nextMap[dateStr]) nextMap[dateStr] = [];
                nextMap[dateStr].push({
                    title: Utils.cleanTitle(rawTitle),
                    url,
                    thumbnail: thumb || null
                });
            };
            DataEngine.parentItems.forEach(t => pushTuple(t, false));
            DataEngine.bloggerItems.forEach(t => pushTuple(t, true));
            DataEngine.postsByDate = nextMap;
            DataEngine.oldestLoadedDate = minDate;
            DataEngine.fullLoadFailed = false;
        },
        _mergeParentsIncremental: (pTuples) => {
            let changed = false;
            for (let i = 0; i < pTuples.length; i++) {
                const [dateStr, rawTitle, url, thumb] = pTuples[i];
                if (!dateStr) continue;
                const bucket = DataEngine.postsByDate[dateStr] || (DataEngine.postsByDate[dateStr] = []);
                if (bucket.some(it => it.url === url)) continue;
                bucket.unshift({ title: Utils.cleanTitle(rawTitle), url, thumbnail: thumb || null });
                changed = true;
            }
            return changed;
        },
        syncParentPosts: () => {
            if (DataEngine.parentsSynced) return Promise.resolve();
            const cachedP = SharedBlogData.peekCachedParentTuples?.();
            if (Array.isArray(cachedP)) {
                DataEngine.parentsSynced = true;
                DataEngine.parentItems = cachedP;
                if (DataEngine.initialLoaded && cachedP.length && DataEngine._mergeParentsIncremental(cachedP)) {
                    DataEngine.onFullLoadCbs.forEach(fn => fn());
                }
                return Promise.resolve();
            }
            if (DataEngine.parentsPromise) return DataEngine.parentsPromise;
            DataEngine.parentsPromise = SharedBlogData.getApprovedParentTuples()
                .then(pTuples => {
                    DataEngine.parentsSynced = true;
                    if (Array.isArray(pTuples) && pTuples.length) {
                        DataEngine.parentItems = pTuples;
                        if (DataEngine.initialLoaded && DataEngine._mergeParentsIncremental(pTuples)) {
                            DataEngine.onFullLoadCbs.forEach(fn => fn());
                        }
                    }
                })
                .catch(() => {})
                .finally(() => { DataEngine.parentsPromise = null; });
            return DataEngine.parentsPromise;
        },
        fetchData: () => {
            DataEngine.syncParentPosts();
            if (DataEngine.initialLoaded) return Promise.resolve();
            if (DataEngine.initialPromise) return DataEngine.initialPromise;
            DataEngine.initialPromise = SharedBlogData.getFirstPostsPage()
                .then(p1 => {
                    if (p1 && p1.items.length) {
                        DataEngine.bloggerItems = p1.items;
                        DataEngine._rebuildMap();
                        if (p1.complete) DataEngine.allLoaded = true;
                    } else if (p1?.complete) {
                        DataEngine.allLoaded = true;
                    }
                })
                .catch(e => { console.warn("Σφάλμα φόρτωσης:", e); })
                .finally(() => {
                    DataEngine.initialLoaded = true;
                    DataEngine.initialPromise = null;
                });
            return DataEngine.initialPromise;
        },
        ensureAllLoaded: (forceRetry = false) => {
            if (DataEngine.allLoaded && DataEngine.parentsSynced) return Promise.resolve();
            if (forceRetry) DataEngine.fullLoadFailed = false;
            if (DataEngine.fullLoadFailed && DataEngine.parentsSynced) return Promise.resolve();
            if (DataEngine.fullLoadPromise) return DataEngine.fullLoadPromise;
            DataEngine.fullLoadPromise = Promise.all([
                DataEngine.allLoaded ? Promise.resolve(DataEngine.bloggerItems) : SharedBlogData.getAllPostsSummary(),
                DataEngine.syncParentPosts()
            ])
                .then(([items]) => {
                    if (items && items.length) DataEngine.bloggerItems = items;
                    DataEngine._rebuildMap();
                    DataEngine.allLoaded = true;
                    DataEngine.onFullLoadCbs.forEach(fn => fn());
                })
                .catch(() => {
                    DataEngine.fullLoadFailed = true;
                    DataEngine.onFullLoadCbs.forEach(fn => fn());
                })
                .finally(() => { DataEngine.fullLoadPromise = null; });
            return DataEngine.fullLoadPromise;
        },
    quotesPromise: null,
      fetchQuotes: () => {
            if (DataEngine.quotesArray.length > 0) return Promise.resolve();
            if (DataEngine.quotesPromise) return DataEngine.quotesPromise;
            try {
                const rawQ = sessionStorage.getItem('dimper_hmero_quotes_v1');
                if (rawQ) {
                    const parsedQ = JSON.parse(rawQ);
                    if (parsedQ && (Date.now() - parsedQ.ts < 1800000) && Array.isArray(parsedQ.q) && parsedQ.q.length) {
                        DataEngine.quotesArray = parsedQ.q;
                        return Promise.resolve();
                    }
                }
            } catch (e) {}

            DataEngine.quotesPromise = fetch(CONFIG.quotesJsonUrl)
                .then(r => r.json())
                .then(data => {
                    DataEngine.quotesArray = data.quotes || [];
                    if (DataEngine.quotesArray.length) {
                        try { sessionStorage.setItem('dimper_hmero_quotes_v1', JSON.stringify({ ts: Date.now(), q: DataEngine.quotesArray })); } catch (e) {}
                    }
                })
                .catch(() => { DataEngine.quotesArray = []; })
                .finally(() => { DataEngine.quotesPromise = null; });
            return DataEngine.quotesPromise;
        }
    };

  window.addEventListener('sharedPostsUpdated', (e) => {
        if (Array.isArray(e.detail) && e.detail.length) {
            DataEngine.bloggerItems = e.detail;
            DataEngine._rebuildMap();
            DataEngine.initialLoaded = true;
            DataEngine.allLoaded = true;
            DataEngine.onFullLoadCbs.forEach(fn => fn());
        }
    });

    // =========================================================
    // Έξυπνη Μηχανή (Κοινό Tooltip UI)
    // =========================================================
    const UIEngine = {
        overlay: null,
        tooltip: null,
        hideTimeout: null,
        fadeTimeout: null,
        isModalActive: false,
        currentHoveredFrame: null,

      init: () => {
   
            const oldOverlay = document.getElementById('calendar-overlay');
            const oldTooltip = document.getElementById('calendar-tooltip');
            if (oldOverlay) oldOverlay.remove();
            if (oldTooltip) oldTooltip.remove();
            
            UIEngine.overlay = document.createElement('div');
            UIEngine.overlay.id = 'calendar-overlay';
            UIEngine.overlay.className = 'calendar-overlay-class';
            
          UIEngine.overlay.addEventListener('touchmove', (e) => {
            
                if (UIEngine.isModalActive) {
                    e.preventDefault();
                }
            }, { passive: false });
            document.body.appendChild(UIEngine.overlay);

          UIEngine.tooltip = document.createElement('div');
            UIEngine.tooltip.id = 'calendar-tooltip';
            UIEngine.tooltip.className = 'calendar-tooltip-class';
            document.body.appendChild(UIEngine.tooltip);

            let tipTouchY = 0;
            UIEngine.tooltip.addEventListener('touchstart', (e) => {
                if (e.touches.length === 1) tipTouchY = e.touches[0].clientY;
            }, { passive: true });
            UIEngine.tooltip.addEventListener('touchmove', (e) => {
                if (!UIEngine.isModalActive) return;
                const scroller = e.target.closest('.cal-tooltip-list');
                if (!scroller || scroller.scrollHeight <= scroller.clientHeight) {
                    if (e.cancelable) e.preventDefault();
                    return;
                }
                const curY = e.touches[0].clientY;
                const dy = curY - tipTouchY;
                tipTouchY = curY;
                if ((dy > 0 && scroller.scrollTop <= 0) || (dy < 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1)) {
                    if (e.cancelable) e.preventDefault();
                }
            }, { passive: false });

            UIEngine.overlay.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                UIEngine.closeTooltip();
            });
            
            UIEngine.tooltip.addEventListener('mouseenter', () => clearTimeout(UIEngine.hideTimeout));
            UIEngine.tooltip.addEventListener('mouseleave', () => { 
                if (UIEngine.isModalActive) return;
                UIEngine.hideTimeout = setTimeout(UIEngine.closeTooltip, CONFIG.tooltipDelay);
            });

            if (window.calKeydownFn) document.removeEventListener('keydown', window.calKeydownFn);
            if (window.calResizeFn) window.removeEventListener('resize', window.calResizeFn);
            if (window.calPageshowFn) window.removeEventListener('pageshow', window.calPageshowFn);

            window.calKeydownFn = (e) => {
                if (e.key === 'Escape' && UIEngine.isModalActive) UIEngine.closeTooltip();
            };
            document.addEventListener('keydown', window.calKeydownFn);

          window.calResizeFn = () => {
          
                if (UIEngine.tooltip && UIEngine.tooltip.style.opacity === '1' && !UIEngine.isModalActive) {
                    UIEngine.closeTooltip();
                }
            };
            window.addEventListener('resize', window.calResizeFn, { passive: true });

            window.calPageshowFn = (e) => {
                if (e.persisted && UIEngine.isModalActive) UIEngine.closeTooltip();
            };
            window.addEventListener('pageshow', window.calPageshowFn);
        },

    showTooltip: (cellFrame, posts, isModal, isPC) => {
            UIEngine.isModalActive = Boolean(isModal || !isPC);
            clearTimeout(UIEngine.hideTimeout);
            clearTimeout(UIEngine.fadeTimeout);
            UIEngine.tooltip.innerHTML = '';

            const dateStr = cellFrame && cellFrame.closest ? cellFrame.closest('.fc-daygrid-day')?.dataset?.date : '';
            if (dateStr) {
                const [dy, dm, dd] = dateStr.split('-').map(Number);
                const dObj = new Date(dy, dm - 1, dd);
                const daysFullGR = ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'];
                const monthsGenGR = ['Ιανουαρίου', 'Φεβρουαρίου', 'Μαρτίου', 'Απριλίου', 'Μαΐου', 'Ιουνίου', 'Ιουλίου', 'Αυγούστου', 'Σεπτεμβρίου', 'Οκτωβρίου', 'Νοεμβρίου', 'Δεκεμβρίου'];
                const landmarkInfo = Utils.getLandmarkIcon(dObj);
                const holidayInfo = Utils.getHolidayInfo(dObj);
                const badgeText = landmarkInfo
                    ? `${landmarkInfo.icon} ${landmarkInfo.name}`
                    : ((holidayInfo && holidayInfo !== 'Σαββατοκύριακο' && holidayInfo !== 'Καλοκαιρινές Διακοπές') ? `📌 ${holidayInfo}` : '');
                const isTabP = window.matchMedia('(min-width: 900px) and (max-width: 1500px) and (pointer: coarse) and (orientation: portrait)').matches;

                const headerWrap = document.createElement('div');
                headerWrap.className = 'cal-tooltip-header';
                headerWrap.style.cssText = 'display: flex; flex-direction: column; gap: 6px; padding: 4px 6px 8px; margin-bottom: 4px; border-bottom: 1px solid rgba(0,0,0,0.08);';

                const topRow = document.createElement('div');
                topRow.style.cssText = 'display: flex; align-items: center; justify-content: space-between; gap: 8px;';

                const dateTitle = document.createElement('span');
                dateTitle.style.cssText = `font-size: ${isTabP ? '18px' : '13px'}; font-weight: 800; color: #1e293b; line-height: 1.25;`;
                dateTitle.textContent = `${daysFullGR[dObj.getDay()]}, ${dd} ${monthsGenGR[dm - 1]} ${dy}`;
                topRow.appendChild(dateTitle);

                if (UIEngine.isModalActive) {
                    const closeBtn = document.createElement('button');
                    closeBtn.type = 'button';
                    closeBtn.setAttribute('aria-label', 'Κλείσιμο');
                    closeBtn.style.cssText = `border: none; background: rgba(0,0,0,0.06); color: #475569; width: ${isTabP ? '32px' : '24px'}; height: ${isTabP ? '32px' : '24px'}; border-radius: 50%; font-size: ${isTabP ? '20px' : '16px'}; font-weight: 700; line-height: 1; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; padding: 0;`;
                    closeBtn.textContent = '×';
                    closeBtn.addEventListener('click', (ev) => {
                        ev.preventDefault();
                        ev.stopPropagation();
                        UIEngine.closeTooltip();
                    });
                    topRow.appendChild(closeBtn);
                }

                headerWrap.appendChild(topRow);

                if (badgeText) {
                    const badgeEl = document.createElement('div');
                    badgeEl.style.cssText = `display: inline-flex; align-items: center; align-self: flex-start; background: rgba(74, 144, 226, 0.12); color: #1d6fa5; font-size: ${isTabP ? '15px' : '12px'}; font-weight: 700; line-height: 1.3; padding: 4px 10px; border-radius: 999px;`;
                    badgeEl.textContent = badgeText;
                    headerWrap.appendChild(badgeEl);
                }

                UIEngine.tooltip.appendChild(headerWrap);
            }

            const listContainer = document.createElement('div');
            listContainer.className = 'cal-tooltip-list';
            listContainer.style.cssText = 'display: flex; flex-direction: column; gap: 10px; max-height: 55vh; overflow-y: auto; padding: 5px; overscroll-behavior: contain;';

            posts.forEach(p => {
                let a = document.createElement('a');
                a.href = p.url;
                a.className = 'tooltip-title-link';

                const isQuote = (p.url === 'javascript:void(0);');
                const pointerCSS = isQuote ? 'pointer-events: none;' : '';

                a.style.cssText = `display: flex; align-items: center; gap: 12px; text-decoration: none; padding: 8px; border-radius: 8px; background: rgba(0,0,0,0.02); color: #333; transition: background 0.2s, transform 0.2s; ${pointerCSS}`;

                if (isPC && !isQuote) {
                    a.onmouseover = function() {
                        this.style.background = 'rgba(0,0,0,0.06)';
                        this.style.transform = 'translateY(-2px)';
                    };
                    a.onmouseout = function() {
                        this.style.background = 'rgba(0,0,0,0.02)';
                        this.style.transform = 'translateY(0)';
                    };
                }

                let iconHtml = '';
                if (p.thumbnail) {
                    const safeThumb = p.thumbnail.replace(/"/g, '&quot;');
                    iconHtml = `<img src="${safeThumb}" loading="lazy" decoding="async" alt="" style="width: 50px; height: 50px; object-fit: cover; border-radius: 8px; flex-shrink: 0; box-shadow: 0 2px 5px rgba(0,0,0,0.1);">`;
                } else if (isQuote) {
                    iconHtml = `<div style="width: 50px; height: 50px; display: flex; align-items: center; justify-content: center; background: #fff3cd; border-radius: 8px; font-size: 24px; flex-shrink: 0;">✨</div>`;
                } else {
                    iconHtml = `<div style="width: 50px; height: 50px; display: flex; align-items: center; justify-content: center; background: #e9ecef; border-radius: 8px; font-size: 20px; flex-shrink: 0;">📝</div>`;
                }

              a.innerHTML = `${iconHtml}<span style="font-size: 14px; font-weight: 600; line-height: 1.3;">${p.title}</span>`;
                if (p.url && p.url.includes('#fb-post-')) {
                    a.addEventListener('click', (ev) => {
                        if (ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
                        if (window._navigateToParentHash?.(p.url)) {
                            ev.preventDefault();
                            UIEngine.closeTooltip();
                        }
                    });
                }
                const thumbImg = a.querySelector('img');
                if (thumbImg) {
                    thumbImg.addEventListener('error', function onThumbErr() {
                        if (this.src.includes('-rw')) {
                            this.src = this.src.replace(/-rw(\/|$)/, '$1');
                            return;
                        }
                        this.removeEventListener('error', onThumbErr);
                        const fb = document.createElement('div');
                        fb.style.cssText = 'width: 50px; height: 50px; display: flex; align-items: center; justify-content: center; background: #e9ecef; border-radius: 8px; font-size: 20px; flex-shrink: 0;';
                        fb.textContent = '📝';
                        this.replaceWith(fb);
                    });
                }
                listContainer.appendChild(a);
            });

            UIEngine.tooltip.appendChild(listContainer);
            UIEngine.tooltip.style.display = 'block';
            UIEngine.tooltip.style.visibility = 'hidden';

            const isTabletPortrait = window.matchMedia('(min-width: 900px) and (max-width: 1500px) and (pointer: coarse) and (orientation: portrait)').matches;
            const tooltipStyle = isTabletPortrait
                ? `width: min(90vw, 460px); max-width: 500px; background: #fff; border-radius: 12px; padding: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.2);`
                : (isPC
                    ? `width: 320px; background: #fff; border-radius: 12px; padding: 10px; box-shadow: 0 10px 30px rgba(0,0,0,0.15);`
                    : `width: 90vw; max-width: 320px; background: #fff; border-radius: 12px; padding: 10px; box-shadow: 0 10px 30px rgba(0,0,0,0.2);`);

          if (isModal || !isPC) {
                UIEngine.overlay.style.display = 'block';
                UIEngine.tooltip.style.cssText = `display: block; visibility: visible; position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%) scale(0.9); opacity: 0; z-index: 10000; ${tooltipStyle}`;
                window._modalBackGuard?.open('cal-tip', () => UIEngine.closeTooltip(true), UIEngine.tooltip);
                requestAnimationFrame(() => requestAnimationFrame(() => {
                    UIEngine.overlay.style.opacity = '1';
                    UIEngine.tooltip.style.opacity = '1';
                    UIEngine.tooltip.style.transform = 'translate(-50%, -50%) scale(1)';
                }));
           } else {
               UIEngine.overlay.style.display = 'none'; 
                UIEngine.tooltip.style.cssText = `display: block; visibility: hidden; position: absolute; z-index: 9999; ${tooltipStyle}`;
                const rect = cellFrame.getBoundingClientRect();
                
                let topPos = rect.top + window.scrollY - UIEngine.tooltip.offsetHeight + 10;
                let leftPos = rect.left + window.scrollX + (rect.width / 2) - (UIEngine.tooltip.offsetWidth / 2);
       
                const maxLeft = document.body.clientWidth - UIEngine.tooltip.offsetWidth - 10;
                if (leftPos > maxLeft) leftPos = maxLeft;
                if (leftPos < 10) leftPos = 10; 
                
                if (topPos < window.scrollY + 10) topPos = rect.bottom + window.scrollY + 10; // Αν κόβεται πάνω
       
                const maxTop = window.scrollY + window.innerHeight - UIEngine.tooltip.offsetHeight - 10;
                if (topPos > maxTop) topPos = maxTop;
                
                UIEngine.tooltip.style.cssText = `display: block; visibility: visible; position: absolute; transform: none; opacity: 0; z-index: 9999; top: ${topPos}px; left: ${leftPos}px; ${tooltipStyle}`;
       
                requestAnimationFrame(() => requestAnimationFrame(() => {
                    UIEngine.tooltip.style.opacity = '1';
                }));
            }
        },

      closeTooltip: (fromPop) => {
            const wasModal = UIEngine.isModalActive;
            UIEngine.isModalActive = false;
            UIEngine.currentHoveredFrame = null;
            if (wasModal && fromPop !== true) window._modalBackGuard?.close('cal-tip');
            if(!UIEngine.overlay || !UIEngine.tooltip) return;
            
           UIEngine.overlay.style.opacity = '0';
            UIEngine.tooltip.style.opacity = '0';
            
            clearTimeout(UIEngine.fadeTimeout); 
            UIEngine.fadeTimeout = setTimeout(() => {
                UIEngine.overlay.style.display = 'none';
                UIEngine.tooltip.style.display = 'none';
            }, 300);
        }
    };

    // ==========================================
    // 4. ΕΡΓΟΣΤΑΣΙΟ ΗΜΕΡΟΛΟΓΙΩΝ (Factory Pattern)
    // ==========================================

    const CalendarWidget = (suffix) => {
        const isPC = suffix === '';
        
    const self = {
            isTouchMode: !window.matchMedia('(hover: hover) and (pointer: fine)').matches,
            calendar: null,
            renderedTodayStr: '',
            isYearView: false,
            isYearLoading: false,
            yearLoadSeq: 0,
            currentYearView: new Date().getFullYear(),
            isSpinning: false,
            isAnimating: false,
            els: {
                calendarEl: document.getElementById(`calendar${suffix}`),
                container: document.getElementById(`calendar-container${suffix}`),
                monthLabel: document.getElementById(`monthLabel${suffix}`),
                prevBtn: document.getElementById(`prevBtn${suffix}`),
                nextBtn: document.getElementById(`nextBtn${suffix}`),
                yearOverlay: null,
                diceBtn: null,
                todayBtn: null
            },

            setSeasonByMonth: (mo) => {
                if (!self.els.skyHeader) return;
                const s = mo === 11 ? 'dec' : (mo <= 1 ? 'winter' : (mo <= 4 ? 'spring' : (mo <= 7 ? 'summer' : 'autumn')));
                if (self.els.skyHeader.dataset.season !== s) self.els.skyHeader.dataset.season = s;
            },

            init: () => {
                if (!self.els.calendarEl) return false;

                self.els.diceBtn = document.createElement('button');
                self.els.diceBtn.type = 'button';
                self.els.diceBtn.innerHTML = '🎲';
                self.els.diceBtn.className = 'advanced-btn dice-btn';
                self.els.diceBtn.title = 'Τυχαίο Άρθρο (Ρουλέτα)';

                self.els.todayBtn = document.createElement('button');
                self.els.todayBtn.type = 'button';
                self.els.todayBtn.innerHTML = isPC ? '↺ Σήμερα' : '↺';
                self.els.todayBtn.setAttribute('aria-label', 'Επιστροφή στον τρέχοντα μήνα');
                self.els.todayBtn.className = 'advanced-btn today-anchor-btn';
                self.els.todayBtn.title = 'Επιστροφή στον τρέχοντα μήνα';

                self.els.monthLabel.classList.add('month-zoom-label');
                if (isPC) self.els.monthLabel.title = 'Προβολή Έτους';

                const titleWrapper = document.createElement('div');
                titleWrapper.className = 'cal-title-wrap';
                self.els.monthLabel.parentNode.insertBefore(titleWrapper, self.els.monthLabel);
                titleWrapper.appendChild(self.els.monthLabel);
                titleWrapper.appendChild(self.els.diceBtn);
                titleWrapper.appendChild(self.els.todayBtn);

                const wrapperEl = document.getElementById(`calendar-widget-wrapper${suffix}`);
                const headerFlex = self.els.container.querySelector('.calendar-header-flex');
                if (wrapperEl && headerFlex && !self.els.skyHeader) {
                    wrapperEl.querySelector('.mobile-only-title')?.remove();
                    const skyHeader = document.createElement('div');
                    skyHeader.className = 'cal-sky-header';
                    skyHeader.innerHTML = `<svg class="cal-sky-svg" viewBox="0 0 400 115" preserveAspectRatio="xMidYMin slice" aria-hidden="true">` +
                        `<g class="cal-s-clouds"><path d="M16 38a9 9 0 0 1 0-18 15 15 0 0 1 28-8 11 11 0 0 1 20 6 9.5 9.5 0 0 1 0 20Z" fill="#fff" fill-opacity=".78"/><path d="M16 38a9 9 0 0 1 0-18 15 15 0 0 1 28-8 11 11 0 0 1 20 6 9.5 9.5 0 0 1 0 20Z" transform="translate(278,6) scale(.72)" fill="#fff" fill-opacity=".52"/></g>` +
                        `<g class="cal-s-snow" fill="#fff" fill-opacity=".88"><circle cx="26" cy="50" r="2.2"/><circle cx="62" cy="44" r="1.8"/><circle cx="96" cy="12" r="2"/><circle cx="308" cy="14" r="2.1"/><circle cx="336" cy="46" r="1.9"/><path d="M76 14v8M72 18h8M322 24v8M318 28h8" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-opacity=".75"/></g>` +
                        `<g class="cal-s-holly"><path d="M372 18c-10-8-24-6-31 3 9 2 15 7 18 15 5-5 10-11 13-18Z" fill="#15803d"/><path d="M378 20c4 11 0 23-10 30-2-9-6-15-14-19 7-4 14-8 24-11Z" fill="#16a34a"/><circle cx="371" cy="18" r="4.6" fill="#dc2626"/><circle cx="379" cy="22" r="4.2" fill="#b91c1c"/><circle cx="374" cy="27" r="4" fill="#ef4444"/></g>` +
                        `<g class="cal-s-spring"><path d="M402 8Q368 16 342 36" fill="none" stroke="#78350f" stroke-width="2.2" stroke-linecap="round"/><g transform="translate(376,18)"><circle cx="0" cy="-5.5" r="4.5" fill="#fbcfe8"/><circle cx="5.2" cy="-1.7" r="4.5" fill="#f9a8d4"/><circle cx="3.2" cy="4.4" r="4.5" fill="#fbcfe8"/><circle cx="-3.2" cy="4.4" r="4.5" fill="#f9a8d4"/><circle cx="-5.2" cy="-1.7" r="4.5" fill="#fbcfe8"/><circle cx="0" cy="0" r="2.5" fill="#fde047"/></g><g transform="translate(350,30) scale(.8)"><circle cx="0" cy="-5.5" r="4.5" fill="#fbcfe8"/><circle cx="5.2" cy="-1.7" r="4.5" fill="#f9a8d4"/><circle cx="3.2" cy="4.4" r="4.5" fill="#fbcfe8"/><circle cx="-3.2" cy="4.4" r="4.5" fill="#f9a8d4"/><circle cx="-5.2" cy="-1.7" r="4.5" fill="#fbcfe8"/><circle cx="0" cy="0" r="2.5" fill="#fde047"/></g><circle cx="328" cy="20" r="2.5" fill="#f9a8d4" fill-opacity=".85"/></g>` +
                        `<g class="cal-s-summer"><circle cx="368" cy="24" r="36" fill="#fde047" fill-opacity=".24"/><circle cx="368" cy="24" r="25" fill="#fde047" fill-opacity=".45"/><circle cx="368" cy="24" r="16" fill="#facc15"/><path d="M0 96Q50 87 100 96T200 96T300 96T400 96L400 115L0 115Z" fill="#38bdf8" fill-opacity=".15"/><path d="M0 103Q50 95 100 103T200 103T300 103T400 103L400 115L0 115Z" fill="#fff" fill-opacity=".7"/></g>` +
                        `<g class="cal-s-autumn"><path d="M370 12c9 0 16 7 14 16-8 2-16-3-14-16Z" fill="#ea580c" fill-opacity=".86"/><path d="M348 24c8-3 16 2 17 11-7 4-15 1-17-11Z" fill="#d97706" fill-opacity=".85"/><path d="M382 32c7-2 13 2 14 8-5 4-12 1-14-8Z" fill="#f59e0b" fill-opacity=".85"/><path d="M26 42c6-2 11 1 12 7-5 3-10 1-12-7Z" fill="#d97706" fill-opacity=".65"/></g>` +
                        `</svg><h3 class="cal-sky-title">🗓️ Ημερολόγιο Αναρτήσεων</h3>`;
                    skyHeader.appendChild(headerFlex);
                    wrapperEl.insertBefore(skyHeader, wrapperEl.firstChild);
                    self.els.skyHeader = skyHeader;
                }

                self.els.container.style.position = 'relative';

                self.els.yearOverlay = document.createElement('div');
                self.els.yearOverlay.id = `year-view-overlay${suffix}`;
                self.els.container.appendChild(self.els.yearOverlay);

                let viewDate = new Date();
                viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
                const monthsGR = ["Ιανουάριος", "Φεβρουάριος", "Μάρτιος", "Απρίλιος", "Μάιος", "Ιούνιος", "Ιούλιος", "Αύγουστος", "Σεπτέμβριος", "Οκτώβριος", "Νοέμβριος", "Δεκέμβριος"];
                const daysShortGR = ["Δευ", "Τρι", "Τετ", "Πεμ", "Παρ", "Σαβ", "Κυρ"];
                const dowClasses = ["fc-day-mon", "fc-day-tue", "fc-day-wed", "fc-day-thu", "fc-day-fri", "fc-day-sat", "fc-day-sun"];
                const theadHtml = daysShortGR.map((d, idx) =>
                    `<th role="columnheader" class="fc-col-header-cell fc-day ${dowClasses[idx]}"><div class="fc-scrollgrid-sync-inner"><span class="fc-col-header-cell-cushion">${d}</span></div></th>`
                ).join('');

                const renderMonthGrid = () => {
                    const yr = viewDate.getFullYear();
                    const mo = viewDate.getMonth();
                    self.setSeasonByMonth(mo);
                    if (self.els.monthLabel && !self.isYearView) {
                        self.els.monthLabel.textContent = monthsGR[mo] + ' ' + yr;
                    }
                    self.updateTimeAnchor(viewDate);

                   const todayStr = Utils.getTodayStr();
                    const firstDow = (new Date(yr, mo, 1).getDay() + 6) % 7;
                    const daysInMonth = new Date(yr, mo + 1, 0).getDate();
                    const totalRows = Math.ceil((firstDow + daysInMonth) / 7);
                    let rowsHtml = '';

                    for (let r = 0; r < totalRows; r++) {
                        let cellsHtml = '';
                        for (let c = 0; c < 7; c++) {
                            const cellDate = new Date(yr, mo, 1 - firstDow + (r * 7 + c));
                            const cy = cellDate.getFullYear();
                            const cm = cellDate.getMonth();
                            const cd = cellDate.getDate();
                            const dateStr = `${cy}-${String(cm + 1).padStart(2, '0')}-${String(cd).padStart(2, '0')}`;
                            const holidayName = Utils.getHolidayInfo(cellDate);
                            const landmarkData = Utils.getLandmarkIcon(cellDate);

                           let cls = `fc-daygrid-day fc-day ${dowClasses[c]}`;
                            if (cm !== mo) cls += ' fc-day-other';
                            if (dateStr === todayStr) cls += ' fc-day-today';
                            else cls += (dateStr < todayStr ? ' fc-day-past' : ' fc-day-future');
                            if (holidayName) cls += ' school-holiday-cell';

                            const safeHol = holidayName ? ` title="${holidayName.replace(/"/g, '&quot;')}"` : '';
                            const lmHtml = landmarkData
                                ? `<div class="landmark-icon" title="${landmarkData.name.replace(/"/g, '&quot;')}" style="position:absolute;top:2px;left:4px;font-size:15px;z-index:5;pointer-events:auto;cursor:help;">${landmarkData.icon}</div>`
                                : '';

                            cellsHtml += `<td class="${cls}" data-date="${dateStr}"><div class="fc-daygrid-day-frame fc-scrollgrid-sync-inner"${safeHol}><div class="fc-daygrid-day-top"><span class="fc-daygrid-day-number">${cd}</span></div>${lmHtml}</div></td>`;
                        }
                        rowsHtml += `<tr role="row">${cellsHtml}</tr>`;
                    }

                    self.els.calendarEl.innerHTML = `<div class="fc-view-harness fc-view-harness-active"><div class="fc-dayGridMonth-view fc-view fc-daygrid fc-daygrid-body"><div class="fc-scrollgrid fc-theme-standard"><table role="grid" class="fc-scrollgrid-sync-table fc-col-header"><thead><tr role="row">${theadHtml}</tr></thead><tbody>${rowsHtml}</tbody></table></div></div></div>`;
                  self.syncMountedCells();
                };

                self.calendar = {
                    render: () => {
                        self.els.calendarEl.classList.add('fc', 'fc-media-screen', 'fc-direction-ltr', 'fc-theme-standard');
                        renderMonthGrid();
                    },
                    getDate: () => new Date(viewDate.getFullYear(), viewDate.getMonth(), 1),
                    gotoDate: (d) => { viewDate = new Date(d.getFullYear(), d.getMonth(), 1); renderMonthGrid(); },
                    today: () => { const n = new Date(); viewDate = new Date(n.getFullYear(), n.getMonth(), 1); renderMonthGrid(); },
                    next: () => { viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1); renderMonthGrid(); },
                    prev: () => { viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1); renderMonthGrid(); }
                };

              DataEngine.onFullLoadCbs.push(() => {
                    self.syncMountedCells();
                    if (self.isYearView && !self.isYearLoading) self.renderYearView(self.currentYearView);
                });
                self.calendar.render();
                self.setupEvents();
                return true;
            },

         paintCellPosts: (cellEl) => {
                const cellDateStr = cellEl?.dataset?.date;
                const frame = cellEl?.querySelector('.fc-daygrid-day-frame');
                if (!frame || !cellDateStr) return;
                const isOtherMonth = cellEl.classList.contains('fc-day-other');

                let nextState = 'n';
                if (DataEngine.postsByDate[cellDateStr]) {
                    nextState = 'p';
                } else if (DataEngine.initialLoaded) {
                    if (!DataEngine.allLoaded && !DataEngine.fullLoadFailed && DataEngine.oldestLoadedDate && cellDateStr < DataEngine.oldestLoadedDate) {
                        DataEngine.ensureAllLoaded();
                        return;
                    }
                    if (!isOtherMonth) {
                        const realToday = Utils.getTodayStr();
                        if (cellDateStr < realToday) nextState = 'z';
                        else if (cellDateStr === realToday) nextState = 's';
                    }
                }

                if (frame.dataset.calState === nextState) return;
                frame.dataset.calState = nextState;

                frame.classList.toggle('has-posts', nextState === 'p');
                frame.querySelector('.post-dot')?.remove();
                frame.querySelector('.day-indicator-emoji')?.remove();

                if (nextState === 'p') {
                    const dot = document.createElement('div');
                    dot.className = 'post-dot';
                    dot.style.pointerEvents = 'none';
                    frame.appendChild(dot);
                } else if (nextState === 'z' || nextState === 's') {
                    const indicator = document.createElement('div');
                    indicator.className = 'day-indicator-emoji';
                    indicator.textContent = nextState === 'z' ? '💤' : '✨';
                    indicator.style.cssText = 'position: absolute; bottom: 8px; left: 50%; transform: translateX(-50%); opacity: 0.25; font-size: 20px; pointer-events: none;';
                    frame.appendChild(indicator);
                }
            },

            syncMountedCells: () => {
                self.renderedTodayStr = Utils.getTodayStr();
                self.els.calendarEl?.querySelectorAll('.fc-day[data-date]').forEach(self.paintCellPosts);
            },

            refreshTodayIfChanged: () => {
                Utils._todayTs = 0;
                const nowToday = Utils.getTodayStr();
                if (!self.renderedTodayStr || nowToday === self.renderedTodayStr || !self.calendar) return;
                const prevYm = self.renderedTodayStr.slice(0, 7);
                const vd = self.calendar.getDate();
                const curViewYm = `${vd.getFullYear()}-${String(vd.getMonth() + 1).padStart(2, '0')}`;
                if (curViewYm === prevYm) {
                    self.calendar.today();
                } else {
                    self.calendar.gotoDate(vd);
                }
                if (self.isYearView && !self.isYearLoading) {
                    self.renderYearView(self.calendar.getDate().getFullYear());
                }
            },

            updateTimeAnchor: (date) => {
                const now = new Date();
                const isCurrentMonth = (date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear());
                if (!isCurrentMonth && !self.isYearView) self.els.todayBtn.classList.add('visible');
                else self.els.todayBtn.classList.remove('visible');
            },

          toggleYearView: async () => {
                if (self.isSpinning) return;
                self.isYearView = !self.isYearView;
                const seq = ++self.yearLoadSeq;

                if (self.isYearView) {
                    UIEngine.closeTooltip();
                    self.currentYearView = self.calendar.getDate().getFullYear();
                    self.els.monthLabel.textContent = `Έτος ${self.currentYearView}`;
                    self.els.yearOverlay.classList.add('active');
                    self.els.todayBtn.classList.remove('visible');
                    if (!DataEngine.allLoaded) {
                        self.isYearLoading = true;
                        self.els.yearOverlay.innerHTML = '<div style="margin:auto;font-weight:bold;color:#555;">⏳ Φόρτωση έτους...</div>';
                        await DataEngine.ensureAllLoaded(true);
                        if (seq !== self.yearLoadSeq || !self.isYearView) return;
                        self.isYearLoading = false;
                    }
                    self.renderYearView(self.currentYearView);
                } else {
                    self.isYearLoading = false;
                    self.els.yearOverlay.classList.remove('active');
                    const d = self.calendar.getDate();
                    const monthsGR = ["Ιανουάριος", "Φεβρουάριος", "Μάρτιος", "Απρίλιος", "Μάιος", "Ιούνιος", "Ιούλιος", "Αύγουστος", "Σεπτέμβριος", "Οκτώβριος", "Νοέμβριος", "Δεκέμβριος"];
                    self.els.monthLabel.textContent = monthsGR[d.getMonth()] + ' ' + d.getFullYear();
                    self.updateTimeAnchor(d);
                }
            },

            renderYearView: (year) => {
                self.currentYearView = year;
                self.els.monthLabel.textContent = `Έτος ${year}`;
                
                let html = `
                    <div class="year-header">
                        <button id="prevYearBtn${suffix}" class="year-nav-btn">&#10094;</button>
                        <span>${year}</span>
                        <button id="nextYearBtn${suffix}" class="year-nav-btn">&#10095;</button>
                    </div>
                    <div class="year-grid">
                `;
                const months = ["Ιαν", "Φεβ", "Μαρ", "Απρ", "Μαι", "Ιουν", "Ιουλ", "Αυγ", "Σεπ", "Οκτ", "Νοε", "Δεκ"];
                let maxPosts = 1;
                const postCounts = new Array(12).fill(0);
                
                Object.keys(DataEngine.postsByDate).forEach(d => {
                    if (d.startsWith(year.toString())) {
                        const m = parseInt(d.split('-')[1]) - 1;
                        postCounts[m] += DataEngine.postsByDate[d].length;
                        if (postCounts[m] > maxPosts) maxPosts = postCounts[m];
                    }
                });

                months.forEach((name, index) => {
                    const count = postCounts[index];
                    let intensityClass = '';
                    if (count > 0) {
                        const ratio = count / maxPosts;
                        if (ratio > 0.6) intensityClass = 'high';
                        else if (ratio > 0.2) intensityClass = 'med';
                    }
                    html += `<div class="year-month-box ${count > 0 ? 'has-data ' + intensityClass : ''}" data-month="${index}">
                                <span class="ym-name">${name}</span>
                                ${count > 0 ? `<span class="ym-count">${count} άρθρ.</span>` : ''}
                             </div>`;
                });
                html += `</div>`;
                self.els.yearOverlay.innerHTML = html;

                document.getElementById(`prevYearBtn${suffix}`).addEventListener('click', (e) => {
                    e.stopPropagation(); 
                    if (!isPC && navigator.vibrate) navigator.vibrate(10);
                    self.renderYearView(year - 1);
                });
                document.getElementById(`nextYearBtn${suffix}`).addEventListener('click', (e) => {
                    e.stopPropagation(); 
                    if (!isPC && navigator.vibrate) navigator.vibrate(10);
                    self.renderYearView(year + 1);
                });

                self.els.yearOverlay.querySelectorAll('.year-month-box').forEach(box => {
                    box.addEventListener('click', () => {
                        if (!isPC && navigator.vibrate) navigator.vibrate(15);
                        const m = box.dataset.month;
                        self.calendar.gotoDate(new Date(year, m, 1));
                        self.toggleYearView();
                    });
                });
            },

    playRoulette: async () => {
                if (self.isSpinning || self.isAnimating) return;
                UIEngine.closeTooltip();
                if (!DataEngine.allLoaded) {
                    self.isSpinning = true;
                    self.els.diceBtn.classList.add('spinning');
                    await DataEngine.ensureAllLoaded(true);
                    self.els.diceBtn.classList.remove('spinning');
                    self.isSpinning = false;
                }
                const dates = Object.keys(DataEngine.postsByDate);
                if (dates.length === 0) return;
                
                if (self.isYearView) self.toggleYearView();

                self.isSpinning = true;
                self.els.diceBtn.classList.add('spinning');
                self.els.calendarEl.classList.add('roulette-blur');

              const targetDateStr = dates[Math.floor(Math.random() * dates.length)];
       
                const [ty, tm, td] = targetDateStr.split('-');
                const targetDate = new Date(ty, tm - 1, td);

               let spins = 0;
                const maxSpins = 10;
                const monthNames = ["Ιανουάριος", "Φεβρουάριος", "Μάρτιος", "Απρίλιος", "Μάιος", "Ιούνιος", "Ιούλιος", "Αύγουστος", "Σεπτέμβριος", "Οκτώβριος", "Νοέμβριος", "Δεκέμβριος"];
                
                const spinInterval = setInterval(() => {
                    spins++;
                    const randomYear = targetDate.getFullYear() - Math.floor(Math.random() * 3);
                    const randomMonth = Math.floor(Math.random() * 12);
        
                    if (self.els.monthLabel) self.els.monthLabel.textContent = `${monthNames[randomMonth]} ${randomYear}`;
                    
                    if (!isPC && navigator.vibrate) navigator.vibrate(5); 

                    if (spins >= maxSpins) {
                        clearInterval(spinInterval);
                        self.calendar.gotoDate(targetDate); 
                       self.els.calendarEl.classList.remove('roulette-blur');
                        self.els.diceBtn.classList.remove('spinning');
              
                        if (self.els.monthLabel) {
                            const finalDate = self.calendar.getDate();
                            self.els.monthLabel.textContent = `${monthNames[finalDate.getMonth()]} ${finalDate.getFullYear()}`;
                        }
                        
                        if (!isPC && navigator.vibrate) navigator.vibrate([20, 40, 20]);
                        
                      setTimeout(() => {
                            self.isSpinning = false;
                            const cell = self.els.calendarEl.querySelector(`.fc-day[data-date="${targetDateStr}"] .fc-daygrid-day-frame`);
                 
                            UIEngine.showTooltip(cell || document.body, DataEngine.postsByDate[targetDateStr], true, isPC);
                        }, 400);
                    }
                }, 120);
            },

        changeMonthAnimated: (direction) => {
                if (self.isAnimating || !self.els.calendarEl || self.isSpinning || self.isYearLoading) return;
                UIEngine.closeTooltip();

                if (!isPC && navigator.vibrate) navigator.vibrate(10);

                if (self.isYearView) {
                    const newYear = self.currentYearView + (direction === 'next' ? 1 : -1);
                    self.renderYearView(newYear);
                    return;
                }

                if (!DataEngine.allLoaded) DataEngine.ensureAllLoaded(true);
                self.isAnimating = true;
                const outClass = direction === 'next' ? 'cal-out-left' : 'cal-out-right';
                const inClass = direction === 'next' ? 'cal-in-right' : 'cal-in-left';

                self.els.calendarEl.classList.add(outClass);

                setTimeout(() => {
                    if (direction === 'next') self.calendar.next();
                    else self.calendar.prev();
                    
                    self.els.calendarEl.classList.remove(outClass);
                    self.els.calendarEl.classList.add(inClass);

                    setTimeout(() => {
                        self.els.calendarEl.classList.remove(inClass);
                        self.isAnimating = false;
                    }, 200);
                }, 150); 
            },

            setupEvents: () => {
            
                self.els.diceBtn.addEventListener('click', () => {
                    if (!isPC && navigator.vibrate) navigator.vibrate(15);
                    self.playRoulette();
                });
              self.els.monthLabel.addEventListener('click', () => {
                 
                    if (!self.isSpinning && !self.isAnimating) {
                        if (!isPC && navigator.vibrate) navigator.vibrate(10);
                        self.toggleYearView();
                    }
                });
               self.els.todayBtn.addEventListener('click', () => {
                    if (self.isSpinning || self.isAnimating) return;
                    UIEngine.closeTooltip();
                    if (!isPC && navigator.vibrate) navigator.vibrate(15);
                    self.calendar.today();
                    if (self.isYearView) self.toggleYearView();
                });
                if (self.els.prevBtn) self.els.prevBtn.addEventListener('click', () => self.changeMonthAnimated('prev'));
                if (self.els.nextBtn) self.els.nextBtn.addEventListener('click', () => self.changeMonthAnimated('next'));

                let touchstartX = 0, startY = 0, isSwiping = false, swipeTimeout = null, lastTouchTs = 0;
                let activeMagnetDot = null;
                const clearMagnetDot = () => {
                    if (activeMagnetDot) {
                        activeMagnetDot.style.transform = '';
                        activeMagnetDot.style.background = '';
                        activeMagnetDot.style.boxShadow = '';
                        activeMagnetDot = null;
                    }
                };

                self.els.container.addEventListener('pointerdown', (e) => {
                    if (e.pointerType && e.pointerType !== 'mouse') {
                        self.isTouchMode = true;
                        lastTouchTs = Date.now();
                    }
                }, { passive: true });

                self.els.container.addEventListener('pointermove', (e) => {
                    if (e.pointerType === 'mouse' && Date.now() - lastTouchTs > 1000) {
                        self.isTouchMode = false;
                    }
                }, { passive: true });

              self.els.container.addEventListener('touchstart', (e) => {
                    self.isTouchMode = true;
                    lastTouchTs = Date.now();
                    isSwiping = false;
                    touchstartX = e.changedTouches[0].clientX;
                    startY = e.changedTouches[0].clientY;
                }, { passive: true });

                self.els.container.addEventListener('touchend', (e) => {
                    const diffX = e.changedTouches[0].clientX - touchstartX;
                    const diffY = e.changedTouches[0].clientY - startY;
                    if (Math.abs(diffX) > 30 || Math.abs(diffY) > 30) {
                        isSwiping = true;
                        clearTimeout(swipeTimeout);
                        swipeTimeout = setTimeout(() => isSwiping = false, 350);
                    }

                    if (self.isSpinning || self.isAnimating || UIEngine.isModalActive) return;

                    if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY)) {
                        if (diffX < -40) self.changeMonthAnimated('next');
                        else if (diffX > 40) self.changeMonthAnimated('prev');
                    }
                }, { passive: true });

                self.els.container.addEventListener('click', (e) => {
                    if (isSwiping) {
                        e.preventDefault();
                        e.stopPropagation();
                    }
                }, true);

                self.els.container.addEventListener('pointerenter', () => DataEngine.fetchQuotes(), { once: true, passive: true });
                self.els.container.addEventListener('touchstart', () => DataEngine.fetchQuotes(), { once: true, passive: true });

              const handleCellInteraction = async (frame, type, e = null) => {
                    if (self.isSpinning || self.isYearView) return;
                    const cell = frame.closest('.fc-daygrid-day');
                    if (!cell) return;
                    const dateStr = cell.dataset.date;
                    const hoverAborted = () => type === 'hover' && (!frame.isConnected || UIEngine.isModalActive || UIEngine.currentHoveredFrame !== frame);

                    if (!DataEngine.initialLoaded) {
                        await DataEngine.fetchData();
                        if (self.isSpinning || self.isYearView || hoverAborted()) return;
                    }
                    if (!DataEngine.allLoaded && DataEngine.oldestLoadedDate && dateStr < DataEngine.oldestLoadedDate) {
                        await DataEngine.ensureAllLoaded(type === 'click');
                        if (self.isSpinning || self.isYearView || hoverAborted()) return;
                    }

                    const todayStr = Utils.getTodayStr();
                    const posts = DataEngine.postsByDate[dateStr];

                    const cellDateParts = dateStr.split('-');
                    const cellDateObj = new Date(cellDateParts[0], cellDateParts[1] - 1, cellDateParts[2]);
                    const landmarkInfo = Utils.getLandmarkIcon(cellDateObj);
                    const holidayInfo = Utils.getHolidayInfo(cellDateObj);
                    const isImportant = landmarkInfo || (holidayInfo && holidayInfo !== 'Σαββατοκύριακο' && holidayInfo !== 'Καλοκαιρινές Διακοπές');

                    if (!posts && dateStr > todayStr && !isImportant) {
                        if (type === 'hover' && !UIEngine.isModalActive) UIEngine.closeTooltip();
                        return;
                    }

                    let content = posts;
                    if (!posts) {
                        if (DataEngine.quotesArray.length === 0) {
                            await DataEngine.fetchQuotes();
                            if (self.isSpinning || self.isYearView || hoverAborted()) return;
                        }
                      if (!DataEngine.quotesByDate) DataEngine.quotesByDate = {};
                        if (!DataEngine.quotesByDate[dateStr]) {
                            const fullQuote = Utils.getQuote();
                            if (DataEngine.quotesArray.length > 0) DataEngine.quotesByDate[dateStr] = fullQuote;
                            content = [{ title: fullQuote, url: 'javascript:void(0);' }];
                        } else {
                            content = [{ title: DataEngine.quotesByDate[dateStr], url: 'javascript:void(0);' }];
                        }
                    }

                    if (type === 'click') {
                        clearMagnetDot();
                        if (!isPC && navigator.vibrate) navigator.vibrate(10);

                      if (posts && posts.length === 1 && !self.isTouchMode && isPC && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
                            if (e && (e.ctrlKey || e.metaKey)) {
                                window.open(posts[0].url, '_blank');
                            } else if (window._navigateToParentHash?.(posts[0].url)) {
                                UIEngine.closeTooltip();
                            } else {
                                window.open(posts[0].url, '_self');
                            }
                        } else {
                            UIEngine.showTooltip(frame, content, true, isPC);
                        }
                    } else if (type === 'hover' && isPC && !hoverAborted()) {
                        UIEngine.showTooltip(frame, content, false, isPC);
                    }
                };

                self.els.container.addEventListener('click', (e) => {
                    if (isSwiping) { e.preventDefault(); return; }
                    const frame = e.target.closest('.fc-daygrid-day-frame');
                    if (frame) { e.preventDefault(); handleCellInteraction(frame, 'click', e); }
                });

                if (isPC) {
                    self.els.container.addEventListener('mouseover', (e) => {
                        if (self.isTouchMode || UIEngine.isModalActive) return;
                        const frame = e.target.closest('.fc-daygrid-day-frame');
                        if (frame) {
                            clearTimeout(UIEngine.hideTimeout);
                            if (frame !== UIEngine.currentHoveredFrame) {
                                UIEngine.currentHoveredFrame = frame;
                                handleCellInteraction(frame, 'hover');
                            }
                        }
                    });

                   self.els.container.addEventListener('mouseout', (e) => {
                        if (self.isTouchMode || UIEngine.isModalActive) return;
                        const frame = e.target.closest('.fc-daygrid-day-frame');
                        const toTooltip = UIEngine.tooltip && UIEngine.tooltip.contains(e.relatedTarget);
                        if (frame && !frame.contains(e.relatedTarget) && !toTooltip) {
                            if (UIEngine.currentHoveredFrame === frame) UIEngine.currentHoveredFrame = null;
                            UIEngine.hideTimeout = setTimeout(UIEngine.closeTooltip, CONFIG.tooltipDelay);
                        }
                    });
                    self.els.container.addEventListener('mousemove', (e) => {
                        if (UIEngine.isModalActive || self.isSpinning || self.isYearView || self.isTouchMode) return;
                        const frame = e.target.closest('.fc-daygrid-day-frame.has-posts');
                        const dot = frame ? frame.querySelector('.post-dot') : null;

                        if (activeMagnetDot && activeMagnetDot !== dot) clearMagnetDot();
                        activeMagnetDot = dot;

                        if (dot && frame) {
                            const rect = frame.getBoundingClientRect();
                            const dx = e.clientX - (rect.left + rect.width / 2);
                            const dy = e.clientY - (rect.top + rect.height / 2);
                            dot.style.transform = `translate(${dx * 0.3}px, ${dy * 0.3}px) scale(1.4)`;
                            dot.style.background = '#4A90E2';
                            dot.style.boxShadow = '0 0 10px 3px rgba(74, 144, 226, 0.6)';
                        }
                    });

                  self.els.container.addEventListener('mouseleave', (e) => {
                        clearMagnetDot();
                        const toTooltip = UIEngine.tooltip && UIEngine.tooltip.contains(e.relatedTarget);
                        if (!UIEngine.isModalActive && !toTooltip) {
                            UIEngine.currentHoveredFrame = null;
                            UIEngine.hideTimeout = setTimeout(UIEngine.closeTooltip, CONFIG.tooltipDelay);
                        }
                    });
                }
            }
        };

        return self;
    };

    // ==========================================
    // 5. ΕΚΚΙΝΗΣΗ (MAIN CONTROLLER)
    // ==========================================
 const AppController = {
       init: () => {
            const suffixes = ['-mobile', ''];
            const activeWidgets = [];
          suffixes.forEach(suffix => {
                const container = document.getElementById(`calendar-container${suffix}`);
                const calEl = document.getElementById(`calendar${suffix}`);
             
                if (container && calEl && !calEl.classList.contains('fc')) {
                    activeWidgets.push(CalendarWidget(suffix));
                }
            });

         if (activeWidgets.length === 0) return;

    let bootStarted = false;
           const bootCalendars = async () => {
               if (bootStarted) return;
               bootStarted = true;
               try {
                   try {
                       const rawQ = sessionStorage.getItem('dimper_hmero_quotes_v1');
                       if (rawQ) {
                           const parsedQ = JSON.parse(rawQ);
                           if (parsedQ && (Date.now() - parsedQ.ts < 1800000) && Array.isArray(parsedQ.q)) {
                               DataEngine.quotesArray = parsedQ.q;
                           }
                       }
                   } catch (e) {}

                 UIEngine.init();
                   activeWidgets.forEach(widget => widget.init());

                   const syncDayRollover = () => {
                       if (!document.hidden) activeWidgets.forEach(w => w.refreshTodayIfChanged?.());
                   };
                   document.addEventListener('visibilitychange', syncDayRollover);
                   window.addEventListener('pageshow', syncDayRollover);
                   setInterval(syncDayRollover, 60000);

                   if (!DataEngine.initialLoaded) {
                       await DataEngine.fetchData();
                       activeWidgets.forEach(w => w.syncMountedCells());
                   }
               } catch (e) {
                   console.warn("Σφάλμα εκκίνησης Ημερολογίου:", e);
               }
           };

         observeNearStable(activeWidgets.map(w => w.els.container), bootCalendars, "250px");
        }
    };

 scheduleBelowFold(AppController.init);
})();

;(() => {
  "use strict";
     // DIMOFI
const CONFIG = Object.freeze({
    maxBasePosts: 15,
    targetDate: new Date("2021-09-11T00:00:00Z"),
    autoSlideIntervalMs: 3000, 
    animLockMs: 500,
    
   feedPopularUrl: "/feeds/posts/summary/-/" + encodeURIComponent("δημοφιλή") + "?alt=json&max-results=15",
    feedLabelsUrl: "/feeds/posts/summary/-/" + "Διαπαιδαγώγηση|Ψυχολογία|Σχολείο|Υγεία|Παιχνίδι|Γενικά".split('|').map(encodeURIComponent).join('|') + "?alt=json&max-results=50",
    
 safeImage: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgdYTGP-KF_2ZHc7ykgjO533JVSDXYPsg36Oi3XC0Z6UN-yEKAhpbsK5PME3r9Q_WeAXn-c20sWAmLR65slEVQSaYaDVKLuYQtaqbjuGyH71VxJxgZqWx5vG1JSCOFlqWswSphTn6Zup1d8Uz9Ie2Tq9CQeHmWBPusLJ7rc_bPJkiau4W47iSy6cSp60N4/s420-rw/Gemini_Generated_Image_1itzx51itzx51itz.png"
  
  });

  const DATA = Object.freeze({
    candidatePostsFor16: [
      { title: "Τα όρια δεν είναι φράχτες", link: "https://dimperist.blogspot.com/p/blog-page_8.html", image: "" },
    { title: "Αόρατος γονιός", link: "https://dimperist.blogspot.com/p/blog-page_1.html", image: "" },
    { title: "Πώς θα μεγαλώσουμε αυτόνομα και ανεξάρτητα παιδιά", link: "https://dimperist.blogspot.com/p/blog-page_13.html", image: "" },
    { title: "Τρόποι μείωσης της χρήσης οθονών από τα παιδιά", link: "https://dimperist.blogspot.com/p/blog-page.html", image: "" },
    { title: "10 τρόποι για να εκτιμά το παιδί τον εαυτό του", link: "https://dimperist.blogspot.com/p/10.html", image: "" },
    { title: "Τι κάνω όταν το παιδί μου θυμώνει;", link: "https://dimperist.blogspot.com/p/blog-page_86.html", image: "" },
    { title: "Παιδικές φοβίες: Αιτίες και Τρόποι Αντιμετώπισης", link: "https://dimperist.blogspot.com/p/blog-page_32.html", image: "" },
    { title: "Συναισθηματική ανάπτυξη & \"αρνητικά\" συναισθήματα", link: "https://dimperist.blogspot.com/p/blog-page_43.html", image: "" },
    { title: "Γράμμα παιδιού", link: "https://dimperist.blogspot.com/p/blog-page_71.html", image: "" },
    { title: "Το παιδί μου αντιμιλά, τι να κάνω;", link: "https://dimperist.blogspot.com/p/blog-page_98.html", image: "" },
    { title: "10 Συμβουλές για να αγαπήσουν τα «πρωτάκια» το σχολείο", link: "https://dimperist.blogspot.com/p/10_19.html", image: "" },
    { title: "Συμβουλές για καλύτερη επιστροφή στο σχολείο", link: "https://dimperist.blogspot.com/p/blog-page_19.html", image: "" },
    { title: "Οργάνωση μελέτης του παιδιού", link: "https://dimperist.blogspot.com/p/blog-page_20.html", image: "" },
    { title: "Πώς να κάνουν τα παιδιά να αγαπήσουν τα βιβλία", link: "https://dimperist.blogspot.com/p/blog-page_29.html", image: "" },
    { title: "Τι ΝΑ κάνετε και τι να ΜΗΝ κάνετε με το διάβασμα", link: "https://dimperist.blogspot.com/p/blog-page_64.html", image: "" },
    { title: "Bullying - Σχολικός Εκφοβισμός", link: "https://dimperist.blogspot.com/p/bullying.html", image: "" },
    { title: "Παιδική παχυσαρκία: Πρόληψη και σωστές διατροφικές συνήθειες", link: "https://dimperist.blogspot.com/p/blog-page_85.html", image: "" },
{ title: "Η άσκηση ως τρόπος ζωής", link: "https://dimperist.blogspot.com/2026/01/blog-post_14.html", image: "" },
{ title: "Ανακαλύψετε το σωστό άθλημα για το παιδί σας", link: "https://dimperist.blogspot.com/2026/02/blog-post_5.html", image: "" },
{ title: "Προστατεύομαι από τους σεισμούς", link: "https://dimperist.blogspot.com/p/blog-page_59.html", image: "" },
    { title: "Ενθαρρύνουμε τη δημιουργικότητα των παιδιών", link: "https://dimperist.blogspot.com/p/blog-page_41.html", image: "" },
    { title: "Η σημασία του παιχνιδιού στην ανάπτυξη", link: "https://dimperist.blogspot.com/p/blog-page_83.html", image: "" },
    { title: "Δραστηριότητες που αναπτύσσουν τις μαθησιακές δεξιότητες", link: "https://dimperist.blogspot.com/p/blog-page_56.html", image: "" }
    ]
  });

 const STATE = {
    sliderPosts: []
  };

  // ==========================================
  // 3. UTILITIES (Εργαλεία)
  // ==========================================
  const Utils = {
    extractMedia: (entry) => {
     let imageUrl = "";
      let isVideo = false;
      // Έλεγχος και στο summary για συμβατότητα με ιστολόγια που χρησιμοποιούν "Σύντομη Ροή"
      const content = (entry.content && entry.content.$t) ? entry.content.$t : (entry.summary && entry.summary.$t ? entry.summary.$t : "");

      try {
  // Προσθήκη υποστήριξης για το youtube-nocookie.com (που χρησιμοποιούν τα σχολεία λόγω GDPR)
       const ytRegex = /(?:https?:)?\/\/(?:www\.)?(?:youtube(?:-nocookie)?\.com\/(?:shorts\/|[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i;
        const ytMatch = content.match(ytRegex);
        if (ytMatch && ytMatch[1]) {
          return { imageUrl: `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`, isVideo: true };
        }

    const imgRegex = /<img[^>]+src=["']([^"']+)["']/i;
        const imgMatch = content.match(imgRegex);
        if (imgMatch && imgMatch[1]) {
          imageUrl = imgMatch[1];
          if (imageUrl.includes("blogger.googleusercontent.com") || imageUrl.includes("bp.blogspot.com")) {
            imageUrl = imageUrl
              .replace(/\/(s\d+|w\d+-h\d+)[^\/]*\//, '/s420-rw/')
              .replace(/=(?:[swh]\d+[^/?#]*|d)$/i, '=s420-rw');
          }
          return { imageUrl, isVideo: false };
        }

        if (entry.media$thumbnail && entry.media$thumbnail.url) {
          const rawThumb = entry.media$thumbnail.url;
          const ytThumbMatch = rawThumb.match(/(?:youtube\.com|ytimg\.com)\/vi(?:_webp)?\/([a-zA-Z0-9_-]{11})/i);
          if (ytThumbMatch && ytThumbMatch[1]) {
            return { imageUrl: `https://img.youtube.com/vi/${ytThumbMatch[1]}/hqdefault.jpg`, isVideo: true };
          }
          imageUrl = rawThumb
            .replace(/\/(s\d+|w\d+-h\d+)[^\/]*\//, '/s420-rw/')
            .replace(/=(?:[swh]\d+[^/?#]*|d)$/i, '=s420-rw');
          return { imageUrl, isVideo: false };
        }
      } catch (err) {}

      return { imageUrl: CONFIG.safeImage, isVideo: false };
    },

    getLink: (entry) => {
      const linkObj = entry.link.find(l => l.rel === "alternate");
      return linkObj ? linkObj.href : "javascript:void(0)";
    }
  };

const ApiManager = {
    fetchData: async () => {
      if (!document.getElementById('slider-content-desktop') && !document.getElementById('slider-content-mobile')) return;

      try {
        const DIMOFI_CACHE_KEY = 'dimper_dimofi_v3';
        let loadedFromCache = false;
        try {
          sessionStorage.removeItem('dimper_dimofi_v2');
          const cachedRaw = sessionStorage.getItem(DIMOFI_CACHE_KEY);
          if (cachedRaw) {
            const parsed = JSON.parse(cachedRaw);
            if (parsed && (Date.now() - parsed.ts < 900000) && Array.isArray(parsed.posts) && parsed.posts.length) {
              STATE.sliderPosts = parsed.posts;
              loadedFromCache = true;
            }
          }
        } catch (e) {}

        if (!loadedFromCache) {
          const shared = SharedBlogData.peekCachedPostsSummary();
          if (shared && shared.length) {
            const pickSet = new Set(["Διαπαιδαγώγηση", "Ψυχολογία", "Σχολείο", "Υγεία", "Παιχνίδι", "Γενικά"]);
            for (let i = 0; i < shared.length && STATE.sliderPosts.length < CONFIG.maxBasePosts; i++) {
              const tup = shared[i];
              const cats = tup[4] ? tup[4].split("|") : [];
              if (!cats.includes("δημοφιλή")) continue;
              const pubDate = new Date(tup[0]);
              if (pubDate < CONFIG.targetDate) continue;
              const rawTh = tup[3] || "";
              const isVid = /(?:youtube\.com|ytimg\.com)\/vi/i.test(rawTh);
              const imgUrl = rawTh
                ? (isVid
                    ? rawTh.replace(/\/default\.jpg$/i, "/hqdefault.jpg")
                    : rawTh.replace(/\/(s\d+|w\d+-h\d+)[^\/]*\//, "/s420-rw/").replace(/=(?:[swh]\d+[^/?#]*|d)$/i, "=s420-rw"))
                : CONFIG.safeImage;
              STATE.sliderPosts.push({
                title: tup[1],
                link: tup[2] || "javascript:void(0)",
                image: imgUrl,
                isVideo: isVid,
                date: pubDate.toLocaleDateString("el-GR", { day: "2-digit", month: "2-digit", year: "numeric" })
              });
            }
            const candidates = [...DATA.candidatePostsFor16];
            let lblCnt = 0;
            for (let i = 0; i < shared.length && lblCnt < 50; i++) {
              const tup = shared[i];
              const cats = tup[4] ? tup[4].split("|") : [];
              if (!cats.some(c => pickSet.has(c))) continue;
              lblCnt++;
              const rawTh = tup[3] || "";
              const isVid = /(?:youtube\.com|ytimg\.com)\/vi/i.test(rawTh);
              const imgUrl = rawTh
                ? (isVid
                    ? rawTh.replace(/\/default\.jpg$/i, "/hqdefault.jpg")
                    : rawTh.replace(/\/(s\d+|w\d+-h\d+)[^\/]*\//, "/s420-rw/").replace(/=(?:[swh]\d+[^/?#]*|d)$/i, "=s420-rw"))
                : CONFIG.safeImage;
              candidates.push({
                title: tup[1],
                link: tup[2] || "javascript:void(0)",
                image: imgUrl,
                isVideo: isVid,
                date: tup[0] ? new Date(tup[0]).toLocaleDateString("el-GR", { day: "2-digit", month: "2-digit", year: "numeric" }) : ""
              });
            }
            const weekNum = Math.floor(Date.now() / (1000 * 60 * 60 * 24 * 7));
            const weeklyPick = candidates[weekNum % candidates.length];
            const targetIndex = Math.min(1, STATE.sliderPosts.length);
            STATE.sliderPosts.splice(targetIndex, 0, {
              title: weeklyPick.title,
              link: weeklyPick.link,
              image: weeklyPick.image || CONFIG.safeImage,
              isVideo: weeklyPick.isVideo || false,
              isWeekly: true,
              date: weeklyPick.date || ""
            });
            if (STATE.sliderPosts.length > CONFIG.maxBasePosts + 1) {
              STATE.sliderPosts = STATE.sliderPosts.slice(0, CONFIG.maxBasePosts + 1);
            }
            if (STATE.sliderPosts.length > 1) {
              loadedFromCache = true;
              try { sessionStorage.setItem(DIMOFI_CACHE_KEY, JSON.stringify({ ts: Date.now(), posts: STATE.sliderPosts })); } catch (e) {}
            } else {
              STATE.sliderPosts = [];
            }
          }
        }

        if (!loadedFromCache) {
          const [popularRes, labelsRes] = await Promise.all([
            fetch(CONFIG.feedPopularUrl).then(r => r.ok ? r.json() : null).catch(() => null),
            fetch(CONFIG.feedLabelsUrl).then(r => r.ok ? r.json() : null).catch(() => null)
          ]);

          if (popularRes?.feed?.entry) {
            await Promise.all(popularRes.feed.entry.map(async (ent) => {
              if (ent.media$thumbnail?.url || new Date(ent.published?.$t || 0) < CONFIG.targetDate) return;
              const alt = ent.link?.find(l => l.rel === "alternate")?.href;
              if (!alt) return;
              try {
                const p = new URL(alt, window.location.origin).pathname;
                const r = await fetch(`/feeds/posts/default?alt=json&path=${encodeURIComponent(p)}`);
                if (r.ok) {
                  const d = await r.json();
                  if (d?.feed?.entry?.[0]?.content) ent.content = d.feed.entry[0].content;
                }
              } catch (e) {}
            }));
            ApiManager.processPopularPosts(popularRes);
          }
          ApiManager.processWeeklyPick(labelsRes);

          if (STATE.sliderPosts.length) {
            try {
              sessionStorage.setItem(DIMOFI_CACHE_KEY, JSON.stringify({ ts: Date.now(), posts: STATE.sliderPosts }));
            } catch (e) {}
          }
        }

        // Η Έξυπνη Λούπα: Βρίσκει ταυτόχρονα το Desktop και το Mobile HTML!
        ["-desktop", "-mobile"].forEach(suffix => SliderManager.buildWidget(suffix));
        
      } catch (error) {
        ["-desktop", "-mobile"].forEach(suffix => {
          const container = document.getElementById(`slider-content${suffix}`);
          if (container) container.innerHTML = "<p style='text-align:center; padding:20px; color:#a90e0e;'>Σφάλμα φόρτωσης αναρτήσεων.</p>";
        });
      }
    },

   processPopularPosts: (json) => {
      // Ασφαλής ανάγνωση για να μην κρασάρει αν το json ή το feed λείπουν
      const entries = (json && json.feed && json.feed.entry) ? json.feed.entry : [];
      for (const entry of entries) {
        if (STATE.sliderPosts.length >= CONFIG.maxBasePosts) break;
        
        const publishedDate = new Date(entry.published.$t);
       if (publishedDate >= CONFIG.targetDate) {
          const media = Utils.extractMedia(entry);
          
          // ΝΕΟ: Μορφοποίηση ημερομηνίας (Ημέρα/Μήνας/Έτος)
          const formattedDate = publishedDate.toLocaleDateString('el-GR', { day: '2-digit', month: '2-digit', year: 'numeric' });

          STATE.sliderPosts.push({
            title: entry.title.$t,
            link: Utils.getLink(entry),
            image: media.imageUrl,
            isVideo: media.isVideo,
            date: formattedDate // <-- ΝΕΟ: Αποθηκεύουμε την ημερομηνία
          });
        }
      }
    },

processWeeklyPick: (json) => {
      let candidates = [...DATA.candidatePostsFor16];
      // Ασφαλής ανάγνωση αν το API αποτύχει
      const entries = (json && json.feed && json.feed.entry) ? json.feed.entry : [];
     entries.forEach(entry => {
        const media = Utils.extractMedia(entry);
        
        // ΝΕΟ: Ελέγχει αν υπάρχει ημερομηνία (για να μην βγάλει σφάλμα στις χειροκίνητες αναρτήσεις)
        const formattedDate = entry.published ? new Date(entry.published.$t).toLocaleDateString('el-GR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : "";

        candidates.push({
          title: entry.title.$t,
          link: Utils.getLink(entry),
          image: media.imageUrl,
          isVideo: media.isVideo,
          date: formattedDate // <-- ΝΕΟ
        });
      });

   const weekNum = Math.floor(Date.now() / (1000 * 60 * 60 * 24 * 7));
      const weeklyPick = candidates[weekNum % candidates.length];

    const weeklyPostObj = {
        title: weeklyPick.title,
        link: weeklyPick.link,
        image: weeklyPick.image || CONFIG.safeImage,
        isVideo: weeklyPick.isVideo || false,
        isWeekly: true,
        date: weeklyPick.date || ""
      };

      const targetIndex = Math.min(1, STATE.sliderPosts.length);
      STATE.sliderPosts.splice(targetIndex, 0, weeklyPostObj);

      if (STATE.sliderPosts.length > CONFIG.maxBasePosts + 1) {
        STATE.sliderPosts = STATE.sliderPosts.slice(0, CONFIG.maxBasePosts + 1);
      }
    }
  };

 // ==========================================
  // 5. SLIDER MANAGER (UI & DOM - Universal)
  // ==========================================
  const SliderManager = {
    buildWidget: (suffix) => {
      // Στοχεύει δυναμικά το -desktop ή το -mobile
      const container = document.getElementById(`slider-content${suffix}`);
      const wrapper = document.getElementById(`custom-post-slider${suffix}`);
      if (!container || !wrapper) return; // Αν δεν το βρει, πάει στο επόμενο!

      const arrowPrev = wrapper.querySelector('.arrow-prev');
      const arrowNext = wrapper.querySelector('.arrow-next');

      if (STATE.sliderPosts.length === 0) {
        container.innerHTML = "<p style='text-align:center; padding:20px; color:#a90e0e;'>Δεν βρέθηκαν δημοφιλείς αναρτήσεις.</p>";
        if (arrowPrev) arrowPrev.classList.add('hidden-arrow');
        if (arrowNext) arrowNext.classList.add('hidden-arrow');
        return;
      }

    const fragment = document.createDocumentFragment();
      const slideEls = [];

    STATE.sliderPosts.forEach((post, index) => {
        const slide = document.createElement('div');
        slide.className = `slide-item${index === 0 ? " active" : ""}${post.isWeekly ? " is-weekly-pick" : ""}`;

        const weeklyBadge = post.isWeekly ? `<div class="weekly-pick-badge">⭐ Πρόταση Εβδομάδας</div>` : "";
        const videoBadge = post.isVideo ? `<div class="video-badge">&#9654;</div>` : "";

        const safeTitle = String(post.title || "")
          .replace(/^⭐\s*/, '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');

        const counterDate = post.date ? `${index + 1} / ${STATE.sliderPosts.length} <span style="opacity: 0.65; margin-left: 5px; padding-left: 5px; border-left: 1px solid rgba(255,255,255,0.3); font-weight: normal;">${post.date}</span>` : `${index + 1} / ${STATE.sliderPosts.length}`;
        const imgAttrs = index === 0
          ? `src="${post.image}" loading="lazy" decoding="async"`
          : `data-src="${post.image}" decoding="async"`;

        slide.innerHTML = `
          <a href="${post.link}" class="slide-link">
            ${weeklyBadge}
            ${videoBadge}
            <div class="slide-counter">${counterDate}</div>
            <img ${imgAttrs} alt="${safeTitle}" onerror="this.onerror=null; this.src='${CONFIG.safeImage}';">
            <div class="slide-title-wrapper">
              <div class="slide-title">${safeTitle}</div>
            </div>
          </a>
        `;
        slideEls.push(slide);
        fragment.appendChild(slide);
      });

      container.innerHTML = "";
      container.appendChild(fragment);

      const hydrateSlideImg = (idx) => {
        const img = slideEls[idx]?.querySelector('img[data-src]');
        if (img) {
          img.src = img.dataset.src;
          img.removeAttribute('data-src');
        }
      };

      if (slideEls.length > 1) {
        setTimeout(() => {
          hydrateSlideImg(1);
          if (slideEls.length > 2) hydrateSlideImg(slideEls.length - 1);
        }, 600);
      }

      const localState = {
        currentIndex: 0,
        autoSlideTimer: null,
        isAnimating: false,
        touchStartX: 0,
        touchStartY: 0,
        isSwiping: false,
        isHovered: false
      };

      const showSlide = (index) => {
        if (slideEls.length === 0) return;

        slideEls[localState.currentIndex]?.classList.remove("active");

        if (index >= STATE.sliderPosts.length) localState.currentIndex = 0;
        else if (index < 0) localState.currentIndex = STATE.sliderPosts.length - 1;
        else localState.currentIndex = index;

        const cur = localState.currentIndex;
        hydrateSlideImg(cur);
        hydrateSlideImg((cur + 1) % slideEls.length);
        hydrateSlideImg((cur - 1 + slideEls.length) % slideEls.length);

        slideEls[cur].classList.add("active");
      };

      const moveSlide = (step) => {
        if (localState.isAnimating) return;
        localState.isAnimating = true;

        showSlide(localState.currentIndex + step);
        resetAutoSlide();

        setTimeout(() => { localState.isAnimating = false; }, CONFIG.animLockMs);
      };

  localState.isVisible = true;

 const startAutoSlide = () => {
        clearInterval(localState.autoSlideTimer);
        if (document.documentElement.classList.contains('a11y-no-animations') || !localState.isVisible || document.hidden) return;
        localState.autoSlideTimer = setInterval(() => {
          if (_isPageScrollingNow || performance.now() < _fastScrollingUntil) return;
          moveSlide(1);
        }, CONFIG.autoSlideIntervalMs);
      };
      wrapper.addEventListener('a11y-anim-sync', () => {
        if (document.documentElement.classList.contains('a11y-no-animations')) {
          clearInterval(localState.autoSlideTimer);
        } else {
          resetAutoSlide();
        }
      });

      if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
          localState.isVisible = Boolean(entries[0]?.isIntersecting);
          if (!localState.isVisible) clearInterval(localState.autoSlideTimer);
          else resetAutoSlide();
        }, { threshold: 0.05 }).observe(wrapper);
      }

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) clearInterval(localState.autoSlideTimer);
        else resetAutoSlide();
      });

    const resetAutoSlide = () => {
        clearInterval(localState.autoSlideTimer);
        // Ξεκινάει ΞΑΝΑ το auto-slide ΜΟΝΟ αν το ποντίκι ΔΕΝ είναι πάνω στο slider
        if (STATE.sliderPosts.length > 1 && !localState.isHovered) startAutoSlide();
      };

    if (STATE.sliderPosts.length > 1) {
        // Κλειδώνει την περιοχή για να αποτρέψει το "Go Back" gesture των κινητών κατά το swipe του slider
        wrapper.style.touchAction = "pan-y";
        
        if (arrowPrev) {
          arrowPrev.classList.remove('hidden-arrow');
          arrowPrev.onclick = (e) => { e.preventDefault(); moveSlide(-1); }; // Αντικατάσταση event listener με onclick
        }
        if (arrowNext) {
          arrowNext.classList.remove('hidden-arrow');
          arrowNext.onclick = (e) => { e.preventDefault(); moveSlide(1); };  // Αντικατάσταση event listener με onclick
        }
        
        startAutoSlide();

      // Εκτέλεση των συμβάντων hover ΜΟΝΟ σε συσκευές με ποντίκι, αποτρέποντας το πάγωμα σε οθόνες αφής
        if (window.matchMedia("(hover: hover)").matches) {
          wrapper.addEventListener("mouseenter", () => {
            localState.isHovered = true;
            clearInterval(localState.autoSlideTimer);
          }, { passive: true });
          
          wrapper.addEventListener("mouseleave", () => {
            localState.isHovered = false;
            resetAutoSlide();
          }, { passive: true });
        }
        
       wrapper.addEventListener("touchstart", (e) => {
          clearInterval(localState.autoSlideTimer);
          localState.touchStartX = e.changedTouches[0].screenX;
          localState.touchStartY = e.changedTouches[0].screenY;
          localState.isSwiping = false; // Μηδενισμός σε κάθε άγγιγμα
        }, { passive: true });

       wrapper.addEventListener("touchend", (e) => {
          const diffX = localState.touchStartX - e.changedTouches[0].screenX;
          const diffY = localState.touchStartY - e.changedTouches[0].screenY;
          
        // Αποτροπή ακούσιας αλλαγής διαφάνειας κατά το λοξό/πλάγιο κάθετο σκρολάρισμα της σελίδας
          if (Math.abs(diffX) > Math.abs(diffY) * 2 && Math.abs(diffX) > 40) {
            localState.isSwiping = true;
            
        // ΝΕΟ: Αυξημένος χρόνος (400ms) για να καλύψει σίγουρα την καθυστέρηση εικονικού κλικ (ghost click) των κινητών
            setTimeout(() => { localState.isSwiping = false; }, 400);
            if (diffX > 0) moveSlide(1);    
            else moveSlide(-1); 
          }
      resetAutoSlide();
        }, { passive: true });

        // ΝΕΟ FIX: Ξεπαγώνει την αυτόματη εναλλαγή όταν ο browser ακυρώνει την αφή (π.χ. κάθετο σκρολάρισμα)
        wrapper.addEventListener("touchcancel", () => {
          localState.isSwiping = false;
          resetAutoSlide();
        }, { passive: true });

        // FIX Bug 2: Ακύρωση του link (κλικ) αν ο χρήστης μόλις έκανε swipe
        wrapper.addEventListener("click", (e) => {
          if (localState.isSwiping) {
            e.preventDefault();
            localState.isSwiping = false;
          }
        });
      } else {
        if (arrowPrev) arrowPrev.classList.add('hidden-arrow');
        if (arrowNext) arrowNext.classList.add('hidden-arrow');
      }
    }
  };

 // ==========================================
  // 6. ΕΚΚΙΝΗΣΗ (Μόνο όταν πλησιάσει στην οθόνη)
  // ==========================================
const bootDimofi = () => {
    const targets = ['custom-post-slider-desktop', 'custom-post-slider-mobile']
      .map(id => document.getElementById(id))
      .filter(Boolean);
    if (!targets.length) return;
    observeNearStable(targets, ApiManager.fetchData, "350px");
  };

 scheduleBelowFold(bootDimofi);

})();


;(() => {
    "use strict";
 //DIAKOPEK
   const CONFIG = Object.freeze({
        messageDelay: 7000,
        storageKey: "holidayShownMsgs", // Κοινό κλειδί αποθήκευσης και για τα 2!
        jsonUrl: 'https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/diakopeka.json'
    });

    // Το DOM πλέον έχει δύο θήκες για να βρει και το κινητό και το PC
    const DOM = { mobile: null, pc: null };
const DataEngine = {
        hasFetched: false,
        fetchPromise: null,
        messagesArray: ["Μείνε προσηλωμένος στον στόχο σου. Οι διακοπές είναι η ανταμοιβή σου! 🏖️"],
        fetchMessages: () => {
          if (DataEngine.hasFetched) return Promise.resolve();
          if (DataEngine.fetchPromise) return DataEngine.fetchPromise;
          DataEngine.fetchPromise = (async () => {
          const DIAK_CACHE_KEY = "dimper_diakopek_v1";
          try {
                const raw = sessionStorage.getItem(DIAK_CACHE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && (Date.now() - parsed.ts < 1800000) && Array.isArray(parsed.msgs) && parsed.msgs.length) {
                        DataEngine.messagesArray = parsed.msgs;
                        return;
                    }
                }
          } catch (e) {}

          try {
                const response = await fetch(CONFIG.jsonUrl);
                if (!response.ok) throw new Error("Bad response");
                const data = await response.json();
                
                if (data && data.messages && data.messages.length > 0) {
                    DataEngine.messagesArray = data.messages;
                    try { sessionStorage.setItem(DIAK_CACHE_KEY, JSON.stringify({ ts: Date.now(), msgs: data.messages })); } catch (e) {}
                }
            } catch (e) {
                console.warn("Το JSON με τα μηνύματα δεν φόρτωσε.");
                // Αν πέσει το ίντερνετ, ας δείχνει έστω ένα προεπιλεγμένο μήνυμα:
               DataEngine.messagesArray = ["Μείνε προσηλωμένος στον στόχο σου. Οι διακοπές είναι η ανταμοιβή σου! 🏖️"]; 
            } finally {
                DataEngine.hasFetched = true;
                DataEngine.fetchPromise = null;
            }
          })();
          return DataEngine.fetchPromise;
        }
    };
    const Utils = {
        getOrthodoxEaster: (year) => {
            const a = year % 19, b = year % 4, c = year % 7;
            const d = (19 * a + 15) % 30;
            const e = (2 * b + 4 * c + 6 * d + 6) % 7;
            const date = new Date(year, 2, 22);
            date.setDate(date.getDate() + (d + e + 13));
            return date;
        },
        getDayOfYear: (dateObj) => {
            const start = new Date(dateObj.getFullYear(), 0, 0);
            const diff = dateObj - start + (start.getTimezoneOffset() - dateObj.getTimezoneOffset()) * 60000;
            return Math.floor(diff / (1000 * 60 * 60 * 24));
        },
        safeStorageGet: (key) => {
            try { return JSON.parse(sessionStorage.getItem(key)) || []; } 
            catch (e) { return []; }
        },
        safeStorageSet: (key, val) => {
            try { sessionStorage.setItem(key, JSON.stringify(val)); } 
            catch (e) {}
        },
      // --- ΝΕΟ 1: Εκθετική Καμπύλη Κούρασης (Bezier) ---
        getBurnoutCurve: (currentDay, startDay, totalDays, startLevel, endLevel) => {
            // Υπολογίζουμε πόσο % της σχολικής περιόδου έχει περάσει (από 0.0 έως 1.0)
            let progress = Math.max(0, Math.min(1, (currentDay - startDay) / totalDays));
            
            // Εδώ γίνεται η μαγεία: Υψώνουμε την πρόοδο στη δύναμη του 2.5
            // Έτσι, στην αρχή της περιόδου δεν καταλαβαίνουν τίποτα, και στο τέλος... καταρρέουν!
            let curve = Math.pow(progress, 2.5);
            
            return startLevel - ((startLevel - endLevel) * curve);
        }
    };

  const CoreEngine = {
        lastSig: "",
        update: () => {
            const now = new Date();
            const year = now.getFullYear();

            // Υπολογισμοί Ημερομηνιών (ΜΟΝΟ ΜΙΑ ΦΟΡΑ)
            const easterDate = Utils.getOrthodoxEaster(year);
            const easterStart = new Date(easterDate.getTime());
            easterStart.setDate(easterStart.getDate() - 8);
            easterStart.setHours(0, 0, 0, 0);
            
            const easterEnd = new Date(easterStart.getTime());
            easterEnd.setDate(easterStart.getDate() + 15);
            easterEnd.setHours(23, 59, 59, 999);

            const summerStart = new Date(year, 5, 16, 0, 0, 0);
            const summerEnd = new Date(year, 8, 10, 23, 59, 59);

            let xmasStart = new Date(year, 11, 24, 0, 0, 0);
            const xmasEnd = new Date(year + (now.getMonth() === 0 ? 0 : 1), 0, 7, 23, 59, 59);
            if (now.getMonth() === 0 && now.getDate() <= 7) {
                xmasStart = new Date(year - 1, 11, 24, 0, 0, 0);
            }

        const isHoliday = ((now >= summerStart && now <= summerEnd) ||
                               (now >= xmasStart && now <= xmasEnd) ||
                               (now >= easterStart && now <= easterEnd));

            let nextIcon = "&#10024;";
            let nextText = '<span class="holiday-days">Καλές διακοπές!</span>';
            let holidaySeason = (now >= summerStart && now <= summerEnd)
                ? "summer"
                : ((now >= easterStart && now <= easterEnd) ? "spring" : "festive");

            if (!isHoliday) {
                const targets = [
                    { name: "για τις διακοπές του Πάσχα", date: easterStart, icon: "🐣", season: "spring" },
                    { name: "για το Καλοκαίρι", date: summerStart, icon: "🏝️", season: "summer" },
                    { name: "για τα Χριστούγεννα", date: xmasStart, icon: "🎄", season: "festive" }
                ].sort((a, b) => a.date - b.date);

                let next = targets.find(t => t.date > now);
                if (!next) {
                    const nextEaster = Utils.getOrthodoxEaster(year + 1);
                    nextEaster.setDate(nextEaster.getDate() - 8);
                    next = { name: "για το Πάσχα", date: nextEaster, icon: "🐣", season: "spring" };
                }

                const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                const targetDate = new Date(next.date.getFullYear(), next.date.getMonth(), next.date.getDate());
                const diffDays = Math.round((targetDate - today) / (1000 * 60 * 60 * 24));

                nextIcon = next.icon;
                holidaySeason = next.season;
                const daysText = diffDays === 1 ? "Μένει 1 ημέρα" : `Μένουν ${diffDays} ημέρες`;
                nextText = `<span class="holiday-days">${daysText}</span> ${next.name}`;
            }

            // Υπολογισμοί Μπαταρίας (ΜΟΝΟ ΜΙΑ ΦΟΡΑ)
            const dayOfYear = Utils.getDayOfYear(now);
            const easterStartDay = Utils.getDayOfYear(easterStart);
            let batLevel = 50;
            const m = now.getMonth() + 1, d = now.getDate();
            const isEaster = (now >= easterStart && now <= easterEnd);
            const isSummer = (m === 6 && d >= 16) || (m === 7) || (m === 8) || (m === 9 && d <= 10);
            const isXmas = (m === 12 && d >= 24) || (m === 1 && d <= 7);

            if (isSummer) {
                const summerStartDay = Utils.getDayOfYear(new Date(now.getFullYear(), 5, 16));
                batLevel = 5 + ((dayOfYear - summerStartDay) * 1.31); 
            } else if (isXmas) {
                const xmasStartCalc = new Date(now.getFullYear() - (m === 1 ? 1 : 0), 11, 22);
                const xmasDay = Math.floor((now - xmasStartCalc) / 86400000);
                batLevel = 50 + (xmasDay * 1.87); 
            } else if (isEaster) {
                batLevel = 40 + ((dayOfYear - easterStartDay + 1) * 1.87);
            } else {
    const schoolStartDay = Utils.getDayOfYear(new Date(year, 8, 11));
    const xmasStartDay = Utils.getDayOfYear(xmasStart);
    const autumnDays = xmasStartDay - schoolStartDay;

    if (dayOfYear >= schoolStartDay) {
        batLevel = Utils.getBurnoutCurve(dayOfYear, schoolStartDay, autumnDays, 100, 47); 
    } else if (dayOfYear >= 8 && dayOfYear < easterStartDay) {
                    const daysToEaster = easterStartDay - 8;
                    batLevel = Utils.getBurnoutCurve(dayOfYear, 8, daysToEaster, 80, 40); 
                } else {
                    const summerStartDay = Utils.getDayOfYear(new Date(now.getFullYear(), 5, 16));
                    const daysToSummer = Math.max(1, summerStartDay - (easterStartDay + 15));
                    batLevel = Utils.getBurnoutCurve(dayOfYear, easterStartDay + 15, daysToSummer, 70, 5); 
                }
            }

        batLevel = Math.max(5, Math.min(100, Math.round(batLevel)));
            const batTextHTML = `Μπαταρία Δασκάλων: ${batLevel}% ${isHoliday ? '<span class="charging-icon">⚡</span>' : ''}`;
            const batStateCls = isHoliday ? "bat-charging" : (batLevel <= 20 ? "bat-low" : (batLevel <= 50 ? "bat-mid" : "bat-high"));

            const stateSig = `${nextIcon}|${nextText}|${batLevel}|${holidaySeason}|${batStateCls}`;
            if (CoreEngine.lastSig === stateSig) return;
            CoreEngine.lastSig = stateSig;

            Object.values(DOM).forEach(widget => {
                if (!widget) return;
                if (widget.widgetBox.dataset.holidaySeason !== holidaySeason) {
                    widget.widgetBox.dataset.holidaySeason = holidaySeason;
                }
                widget.icon.innerHTML = nextIcon;
                widget.display.innerHTML = nextText;
                widget.batFill.style.width = batLevel + '%';
                widget.batFill.className = `battery-fill ${batStateCls}`;
                widget.batText.innerHTML = batTextHTML;
            });
        }
    };

const MessageManager = {
        isShowing: { mobile: false, pc: false },
        isLoading: { mobile: false, pc: false },
        timeout: { mobile: null, pc: null },

        show: async (e, platform) => {
            e.stopPropagation();

            const widget = DOM[platform];
            if (!widget) return;

            if (e.target && e.target.closest && (e.target.closest('#holiday-secret-message-mobile') || e.target.closest('#holiday-secret-message'))) return;

            const isTouch = window.matchMedia("(pointer: coarse)").matches || window.innerWidth <= 768;
            if (isTouch && platform === 'mobile' && navigator.vibrate) {
                navigator.vibrate(50);
            }

            if (MessageManager.isShowing[platform]) {
                MessageManager.hide(null, platform);
                return;
            }
            if (MessageManager.isLoading[platform]) return;

            if (!DataEngine.hasFetched) {
                MessageManager.isLoading[platform] = true;
                await DataEngine.fetchMessages();
                MessageManager.isLoading[platform] = false;
            }
            if (DataEngine.messagesArray.length === 0) return;
            
            MessageManager.isShowing[platform] = true;
            widget.mainContent.style.display = 'none';
            widget.secretBox.style.display = 'block';
            
            let shown = Utils.safeStorageGet(CONFIG.storageKey);
            if (shown.length >= DataEngine.messagesArray.length) shown = []; 
            
            const available = DataEngine.messagesArray.map((_, i) => i).filter(i => !shown.includes(i));
            const randomIdx = available[Math.floor(Math.random() * available.length)];
            
            shown.push(randomIdx);
            Utils.safeStorageSet(CONFIG.storageKey, shown);
            
            widget.secretBox.innerHTML = DataEngine.messagesArray[randomIdx];

            clearTimeout(MessageManager.timeout[platform]);
            MessageManager.timeout[platform] = setTimeout(() => MessageManager.hide(null, platform), CONFIG.messageDelay);
        },
        
       hide: (e, specificPlatform) => {
            if (e && e.target && e.target.closest && (e.target.closest('#holiday-secret-message-mobile') || e.target.closest('#holiday-secret-message'))) return;
            
            const platforms = specificPlatform ? [specificPlatform] : ['mobile', 'pc'];

            platforms.forEach(platform => {
                if (!MessageManager.isShowing[platform]) return;
                const widget = DOM[platform];
                if (widget) {
                    clearTimeout(MessageManager.timeout[platform]);
                    widget.secretBox.style.display = 'none';
                    widget.mainContent.style.display = ''; // Αφαίρεση του inline style ώστε να ανακτήσει τον έλεγχο το flex/grid του CSS
                    MessageManager.isShowing[platform] = false;
                }
            });
        }
    };

    const App = {
        init: () => {
            const setups = [
                { platform: 'mobile', suffix: '-mobile' },
                { platform: 'pc', suffix: '' }
            ];

            setups.forEach(({ platform, suffix }) => {
                const widgetBox = document.getElementById(`holiday-widget-box${suffix}`);
                if (widgetBox) {
                    DOM[platform] = {
                        widgetBox: widgetBox,
                        mainContent: document.getElementById(`holiday-main-content${suffix}`),
                        secretBox: document.getElementById(`holiday-secret-message${suffix}`),
                        display: document.getElementById(`h-countdown${suffix}`),
                        icon: document.getElementById(`h-icon${suffix}`),
                        batFill: document.getElementById(`bat-fill${suffix}`),
                        batText: document.getElementById(`bat-text${suffix}`)
                    };
                    
                  widgetBox.addEventListener('mouseenter', DataEngine.fetchMessages, { once: true, passive: true });
                    widgetBox.addEventListener('click', (e) => { DataEngine.fetchMessages(); MessageManager.show(e, platform); });
                    widgetBox.addEventListener('touchstart', (e) => { e.stopPropagation(); DataEngine.fetchMessages(); }, { passive: true });
                }
            });

            if (!DOM.mobile && !DOM.pc) return;

        CoreEngine.update();
            setInterval(() => { if (!document.hidden) CoreEngine.update(); }, 300000);
            document.addEventListener('visibilitychange', () => { if (!document.hidden) CoreEngine.update(); });
            document.addEventListener('click', MessageManager.hide, { passive: true });
        }
    };

  const bootDiakopek = () => {
        const boxes = [document.getElementById("holiday-widget-box-mobile"), document.getElementById("holiday-widget-box")].filter(Boolean);
        if (!boxes.length) return;
        observeNearStable(boxes, App.init, "300px");
    };

  scheduleBelowFold(bootDiakopek);
})();

;(() => {
  "use strict";


  // GRIF

  const CONFIG = Object.freeze({
    // ΕΔΩ ΒΑΖΕΙΣ ΤΟ LINK ΤΟΥ JSON ΑΡΧΕΙΟΥ ΣΟΥ
    jsonUrl: 'https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/grifakivasi.json' 
  });

  // Λίστα με τα πιθανά IDs (και για Mobile και για PC)
  const WIDGETS_CONFIG = [
    { boxId: "daily-riddle-box-mobile", qId: "daily-riddle-question-mobile", aId: "daily-riddle-answer-mobile" },
    { boxId: "daily-riddle-box", qId: "daily-riddle-question", aId: "daily-riddle-answer" }
  ];

  // ==========================================
  // 2. DATA ENGINE (Λήψη JSON)
  // ==========================================
  const DataEngine = {
    riddlesArray: [],
  fetchRiddles: async () => {
      const GRIF_CACHE_KEY = 'dimper_grif_v1';
      try {
        const raw = sessionStorage.getItem(GRIF_CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && (Date.now() - parsed.ts < 1800000) && Array.isArray(parsed.db) && parsed.db.length) {
            DataEngine.riddlesArray = parsed.db;
            return;
          }
        }
      } catch (e) {}

      try {
        const response = await fetch(CONFIG.jsonUrl);
        if (!response.ok) throw new Error("HTTP Error"); 
        
        const data = await response.json();
        DataEngine.riddlesArray = data.riddlesDb || [];
        if (DataEngine.riddlesArray.length > 0) {
          try { sessionStorage.setItem(GRIF_CACHE_KEY, JSON.stringify({ ts: Date.now(), db: DataEngine.riddlesArray })); } catch (e) {}
        }
        
        // FIX: Αν το JSON κατέβει αλλά είναι άδειο, πετάει Error για να δείξει τη "Χτένα"
        if (DataEngine.riddlesArray.length === 0) throw new Error("Empty Array");
      } catch (e) {
        console.warn("Το JSON με τους γρίφους δεν φόρτωσε.");
        // Σε περίπτωση που κοπεί το ίντερνετ, ας δείχνει έστω έναν γρίφο!
        DataEngine.riddlesArray = [
          { q: "Έχει δόντια, αλλά δε δαγκώνει. Τι είναι;", a: "Η χτένα!" }
        ];
      }
    }
  };

  // ==========================================
  // 3. WIDGET MANAGER
  // ==========================================
  const RiddleManager = {
    init: async () => { 
      // Ελέγχει ποια widgets υπάρχουν ενεργά στο HTML (PC, Mobile ή και τα δύο)
      const activeWidgets = WIDGETS_CONFIG.map(conf => ({
        box: document.getElementById(conf.boxId),
        question: document.getElementById(conf.qId),
        answer: document.getElementById(conf.aId)
      })).filter(w => w.box && w.question && w.answer);

      // Αν δεν βρει κανένα από τα δύο, σταματάει
      if (activeWidgets.length === 0) return;

      // --- ΚΑΤΕΒΑΖΕΙ ΤΟΥΣ ΓΡΙΦΟΥΣ ΜΙΑ ΦΟΡΑ ---
      await DataEngine.fetchRiddles();
      if (DataEngine.riddlesArray.length === 0) return;

   const isCoarse = window.matchMedia?.("(pointer: coarse), (hover: none)").matches;

      activeWidgets.forEach(widget => {
        if (!widget.answer.parentElement?.classList.contains("riddle-stage")) {
          const stage = document.createElement("div");
          stage.className = "riddle-stage";
          const cloud = document.createElement("div");
          cloud.className = "riddle-cloud-cover";
          cloud.setAttribute("aria-hidden", "true");
          cloud.innerHTML = `<span class="rc-icon">☁️</span><span>${isCoarse ? "Άγγιξε για να διαλυθεί η ομίχλη" : "Πέρασε το ποντίκι ή πάτα για τη λύση"}</span>`;
          widget.answer.parentNode.insertBefore(stage, widget.answer);
          stage.append(widget.answer, cloud);
        }
        RiddleManager.loadDaily(widget.question, widget.answer);
        RiddleManager.setupEvents(widget.box);
      });
    },

    loadDaily: (questionElement, answerElement) => {
      const today = new Date();
      const localMs = today.getTime() - (today.getTimezoneOffset() * 60000);
      const daysPassed = Math.floor(localMs / 86400000);
      const todaysRiddle = DataEngine.riddlesArray[daysPassed % DataEngine.riddlesArray.length];

      questionElement.textContent = todaysRiddle.q;
      answerElement.textContent = todaysRiddle.a;
    },

    toggleBlur: (boxElement) => {
      if (navigator.vibrate && window.matchMedia?.("(pointer: coarse)").matches) navigator.vibrate(12);
      const isClear = boxElement.classList.toggle("is-clear");
      boxElement.setAttribute("aria-expanded", String(isClear));
    },

    setupEvents: (boxElement) => {
      // FIX: Κάνει το στοιχείο ικανό να πατηθεί με το πληκτρολόγιο (tabindex) και διορθώνει τα κλικ στα iPhone (role)
      boxElement.setAttribute("tabindex", "0");
      boxElement.setAttribute("role", "button");


      boxElement.addEventListener("click", () => {
        // Αν ο χρήστης έχει επιλέξει (μαρκάρει) κείμενο, αγνοούμε το κλικ για να μην κλείσει ο γρίφος
        if (window.getSelection().toString().trim().length > 0) return;
        
        RiddleManager.toggleBlur(boxElement);
      });
      
      boxElement.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          RiddleManager.toggleBlur(boxElement);
        } else if (e.key === "Escape") {
          boxElement.classList.remove("is-clear");
          boxElement.setAttribute("aria-expanded", "false");
        }
      });
    }
  };

const bootRiddle = () => {
    const boxes = WIDGETS_CONFIG.map(c => document.getElementById(c.boxId)).filter(Boolean);
    if (!boxes.length) return;
    observeNearStable(boxes, RiddleManager.init, "350px");
  };
 scheduleBelowFold(bootRiddle);

})();

;(() => {
  "use strict";

  // hkserES
  const JSON_URL = "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/kidsFactsMob.json";
  let globalFacts = [];

  // Εργαλείο: Ανακάτεμα του πίνακα
  const shuffleArray = (array) => {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  // Ενεργοποιεί κάθε κάρτα αυτόνομα
  const setupWidget = (suffix) => {
    const inner = document.getElementById(`kf-inner-${suffix}`);
    const textEl = document.getElementById(`kf-fact-${suffix}`);
    const wrapper = document.getElementById(`kf-wrapper-${suffix}`);

  if (!inner || !textEl || !wrapper) return;

    const instrEl = wrapper.querySelector(".kf-instruction");
    if (instrEl) instrEl.textContent = "✨ Άγγιξε για αποκάλυψη";

    inner.setAttribute("tabindex", "0");
    inner.setAttribute("role", "button");

 // Τοπική μνήμη για την κάθε κάρτα
    let shuffled = shuffleArray(globalFacts);
    let index = 0;
    let updateTimer = null;
    let flipCleanTimer = null;

    const updateText = () => {
      if (index >= shuffled.length) {
        shuffled = shuffleArray(globalFacts);
        index = 0;
      }
      textEl.innerHTML = shuffled[index];
      if (textEl.parentElement) textEl.parentElement.scrollTop = 0;
      index++;
    };

    updateText();

    const toggleFlip = () => {
      const isFlipped = inner.classList.contains("kf-is-flipped");
      const willBeFlipped = !isFlipped;

      if (navigator.vibrate && window.matchMedia?.("(pointer: coarse)").matches) navigator.vibrate(10);

      if (!wrapper.classList.contains("kf-3d-anim")) {
        inner.style.transition = "none";
        wrapper.classList.add("kf-3d-anim");
        void inner.offsetWidth;
        inner.style.transition = "";
      }

      inner.classList.toggle("kf-is-flipped", willBeFlipped);
      inner.setAttribute("aria-pressed", String(willBeFlipped));

      if (updateTimer) clearTimeout(updateTimer);
      if (flipCleanTimer) clearTimeout(flipCleanTimer);

      if (!willBeFlipped) {
        updateTimer = setTimeout(updateText, 350);
      }
      flipCleanTimer = setTimeout(() => {
        wrapper.classList.remove("kf-3d-anim");
      }, 680);
    };

  // Κλικ με το ποντίκι / δάχτυλο
    inner.addEventListener("click", () => {
      // Αν ο χρήστης έχει επιλέξει (μαρκάρει) κείμενο, αγνοούμε το κλικ για να μη γυρίσει η κάρτα απότομα
      if (window.getSelection().toString().trim().length > 0) return;
      
      toggleFlip();
    });

   // Κλικ με το πληκτρολόγιο (Προσβασιμότητα)
    inner.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleFlip();
      } else if (e.key === "Escape") {
        if (inner.classList.contains("kf-is-flipped")) {
          toggleFlip(); // Χρησιμοποιούμε τη σωστή συνάρτηση για να κλείσει και να ανανεωθεί σωστά
        }
      }
    });

 
  };

const init = async () => {
    const KF_CACHE_KEY = "dimper_kf_v1";
    try {
      const raw = sessionStorage.getItem(KF_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (Date.now() - parsed.ts < 1800000) && Array.isArray(parsed.db) && parsed.db.length) {
          globalFacts = parsed.db;
        }
      }
    } catch (e) {}

    if (!globalFacts.length) {
      try {
        const response = await fetch(JSON_URL);
        if (response.ok) {
          const data = await response.json();
          globalFacts = data.kidsFactsMob || [];
          if (globalFacts.length) {
            try { sessionStorage.setItem(KF_CACHE_KEY, JSON.stringify({ ts: Date.now(), db: globalFacts })); } catch (e) {}
          }
        }
      } catch (e) {
        console.error("Σφάλμα φόρτωσης δεδομένων:", e);
      }
    }

    if (globalFacts.length === 0) {
      globalFacts = ["Δε βρέθηκαν πληροφορίες αυτή τη στιγμή. Δοκιμάστε ξανά αργότερα!"];
    }

    setupWidget("mob");
    setupWidget("desk");
  };

 const bootKf = () => {
    const boxes = [document.getElementById("kf-wrapper-mob"), document.getElementById("kf-wrapper-desk")].filter(Boolean);
    if (!boxes.length) return;
    observeNearStable(boxes, init, "350px");
  };

 scheduleBelowFold(bootKf);
})();

;(() => {
  // mythakikinola3
    "use strict";
const CONFIG = Object.freeze({
        jsonUrl: 'https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/questionsDbpc2.json' // <-- Πρόσθεσε εδώ το link σου!
    });

   
const DataEngine = {
        questionsArray: [],
       fetchQuestions: async () => {
              const MYTH_CACHE_KEY = 'dimper_myth_v1';
              try {
                const raw = sessionStorage.getItem(MYTH_CACHE_KEY);
                if (raw) {
                  const parsed = JSON.parse(raw);
                  if (parsed && (Date.now() - parsed.ts < 1800000) && Array.isArray(parsed.db) && parsed.db.length) {
                    DataEngine.questionsArray = parsed.db;
                    return;
                  }
                }
              } catch (e) {}

              try {
                const response = await fetch(CONFIG.jsonUrl);
                if (!response.ok) throw new Error("Αποτυχία λήψης δεδομένων.");
                const data = await response.json();
                
                DataEngine.questionsArray = data.questionsDb || [];
                
                if (DataEngine.questionsArray.length === 0) {
                    throw new Error("Το JSON είναι άδειο ή δομικά μη έγκυρο.");
                }
                try { sessionStorage.setItem(MYTH_CACHE_KEY, JSON.stringify({ ts: Date.now(), db: DataEngine.questionsArray })); } catch (e) {}
            } catch (error) {
                console.error("Το API (Quiz) απέτυχε. Φόρτωση Fallback:", error);
               DataEngine.questionsArray = [
                    { 
                        text: "Αδυναμία φόρτωσης ερωτήσεων. Παρακαλώ ελέγξτε τη σύνδεσή σας στο διαδίκτυο.", 
                        type: "error", // Αλλάζουμε τον τύπο 
                        icon: "⚠️", 
                        exp: "Δοκιμάστε να ανανεώσετε τη σελίδα (F5).",
                        isError: true // ΔΙΟΡΘΩΣΗ: Προσθήκη flag για να το αναγνωρίζει το UI ως σφάλμα
                    }
                ];
            }
        }
    };
    const Utils = {
        shuffleArray: (array) => {
            const newArr = [...array];
            for (let i = newArr.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
            }
            return newArr;
        }
    };

   // 2. Η Έξυπνη Μηχανή (Δημιουργεί ανεξάρτητο Quiz για PC και Κινητό)
   const getMythRank = (score) => {
        if (score >= 10) return "🏆 Κυνηγός Μύθων";
        if (score >= 6) return "🦉 Σοφός Ντετέκτιβ";
        if (score >= 3) return "🧭 Έξυπνος Ανιχνευτής";
        return "🔍 Μικρός Ερευνητής";
    };

    // 2. Η Έξυπνη Μηχανή (Κάρτα Τηλεπαιχνιδιού χωρίς Forced Reflow ή Κλώτσημα Σελίδας)
    const initQuizWidget = (suffix) => {
        const localDOM = {
            display: document.getElementById(`question-display${suffix}`),
            feedback: document.getElementById(`quiz-feedback${suffix}`),
            iconSpan: document.getElementById(`q-icon${suffix}`),
            expBox: document.getElementById(`explanation-box${suffix}`),
            expText: document.getElementById(`explanation-text${suffix}`),
            btnRow: document.getElementById(`action-buttons${suffix}`),
            stats: document.getElementById(`quiz-stats${suffix}`),
            qContainer: document.getElementById(`question-container${suffix}`)
        };

        if (Object.values(localDOM).some(el => el === null)) return;

        const cardEl = localDOM.qContainer.closest(".quiz-card");
      let rankEl = null, scoreEl = null, streakEl = null, frontPaneEl = null;

        if (cardEl && !cardEl.querySelector(".myth-hud-bar")) {
            const hud = document.createElement("div");
            hud.className = "myth-hud-bar";
            hud.innerHTML =
                '<span class="myth-rank-pill">🔍 Μικρός Ερευνητής</span>' +
                '<div class="myth-hud-metrics">' +
                    '<span class="myth-score-pill" title="Σωστές απαντήσεις">⭐ 0</span>' +
                    '<span class="myth-streak-pill" title="Σερί σωστών απαντήσεων">🔥 x0</span>' +
                '</div>';
            cardEl.insertBefore(hud, cardEl.firstChild);
            rankEl = hud.querySelector(".myth-rank-pill");
            scoreEl = hud.querySelector(".myth-score-pill");
            streakEl = hud.querySelector(".myth-streak-pill");
        }

        if (!localDOM.btnRow.closest(".myth-stage")) {
            const stage = document.createElement("div");
            stage.className = "myth-stage";
            frontPaneEl = document.createElement("div");
            frontPaneEl.className = "myth-front-pane";
            const promptHintEl = document.createElement("div");
            promptHintEl.className = "myth-prompt-hint";
            promptHintEl.textContent = "✨ Διάλεξε Αλήθεια ή Μύθος & χτίσε σερί!";
            localDOM.btnRow.parentNode.insertBefore(stage, localDOM.btnRow);
            frontPaneEl.append(localDOM.btnRow, promptHintEl);
            localDOM.expBox.insertBefore(localDOM.feedback, localDOM.expBox.firstChild);
            localDOM.expBox.style.display = "flex";
            stage.append(frontPaneEl, localDOM.expBox);
        } else {
            frontPaneEl = localDOM.btnRow.closest(".myth-front-pane");
        }

        const trueBtn = localDOM.btnRow.querySelector(".btn-true");
        const falseBtn = localDOM.btnRow.querySelector(".btn-false");
        if (trueBtn) trueBtn.innerHTML = "<span>✅</span><span>Αλήθεια</span>";
        if (falseBtn) falseBtn.innerHTML = "<span>❌</span><span>Μύθος</span>";

        const state = { questions: [], index: 0, score: 0, streak: 0, animToggle: false, current: null };

        const syncHud = () => {
            if (rankEl) rankEl.textContent = getMythRank(state.score);
            if (scoreEl) scoreEl.textContent = `⭐ ${state.score}`;
            if (streakEl) {
                streakEl.textContent = `🔥 x${state.streak}`;
                streakEl.classList.toggle("is-hot", state.streak >= 2);
            }
            localDOM.stats.innerHTML = `Σκορ: <strong>${state.score}</strong>`;
        };

        const loadNext = () => {
            if (state.index >= state.questions.length) {
                state.questions = Utils.shuffleArray(DataEngine.questionsArray);
                state.index = 0;
            }

            state.current = state.questions[state.index++];
            localDOM.display.innerHTML = state.current.text;
            localDOM.iconSpan.innerHTML = state.current.icon || "💡";
            localDOM.expText.innerHTML = state.current.exp || "Δεν υπάρχει επιπλέον εξήγηση.";
            syncHud();

            if (state.current.isError) {
                localDOM.feedback.textContent = "⚠️ Προσοχή";
                frontPaneEl?.classList.add("is-hidden");
                localDOM.expBox.classList.add("is-shown");
            } else {
                localDOM.feedback.textContent = "Σωστά! ✅";
                localDOM.expBox.classList.remove("is-shown");
                frontPaneEl?.classList.remove("is-hidden");
            }

            state.animToggle = !state.animToggle;
            const nextAnim = state.animToggle ? "question-anim-a" : "question-anim-b";
            const prevAnim = state.animToggle ? "question-anim-b" : "question-anim-a";
            localDOM.qContainer.classList.remove(prevAnim);
            localDOM.iconSpan.classList.remove(prevAnim);
            localDOM.qContainer.classList.add(nextAnim);
            localDOM.iconSpan.classList.add(nextAnim);
        };

        const processChoice = (userChoice) => {
            const safeUserChoice = String(userChoice).trim().toLowerCase();
            const safeCorrectChoice = String(state.current.type).trim().toLowerCase();

            if (safeUserChoice === safeCorrectChoice) {
                state.score++;
                state.streak++;
                if (navigator.vibrate && window.matchMedia?.("(pointer: coarse)").matches) navigator.vibrate(12);
                localDOM.feedback.innerHTML = state.streak >= 2 ? `Σωστά! ✅ (Σερί 🔥 x${state.streak})` : "Σωστά! ✅";
                localDOM.feedback.style.color = "#059669";
            } else {
                state.streak = 0;
                localDOM.feedback.innerHTML = "Λάθος! ❌";
                localDOM.feedback.style.color = "#dc2626";
            }

            frontPaneEl?.classList.add("is-hidden");
            localDOM.expBox.classList.add("is-shown");
            syncHud();
        };

        state.questions = Utils.shuffleArray(DataEngine.questionsArray);
        if (state.questions.length > 0) {
            loadNext();
        }

        // Event Listeners ΜΟΝΟ για το συγκεκριμένο widget
        localDOM.btnRow.addEventListener("click", (e) => {
            const btn = e.target.closest("button");
            if (!btn || !btn.dataset.choice) return;
            processChoice(btn.dataset.choice);
        });

        localDOM.expBox.addEventListener("click", (e) => {
            const nextBtn = e.target.closest("button");
            if (nextBtn && nextBtn.dataset.action === "next") {
                loadNext();
            }
        });
    };

 // 3. ΕΚΚΙΝΗΣΗ (Universal App)
    const UniversalApp = {
        init: async () => {
            if (!document.getElementById("question-display") && !document.getElementById("question-display-mobile")) return;
            // Κατεβάζουμε το JSON ΜΟΝΟ ΜΙΑ ΦΟΡΑ από το internet
            await DataEngine.fetchQuestions();

            // Η Έξυπνη Λούπα: Το κενό "" είναι για το PC, το "-mobile" για το κινητό!
            const platforms = ["", "-mobile"];
            platforms.forEach(suffix => initQuizWidget(suffix));
        }
    };

 const bootMythQuiz = () => {
        const boxes = [document.getElementById("glass-quiz-wrapper"), document.getElementById("glass-quiz-wrapper-mobile")].filter(Boolean);
        if (!boxes.length) return;
        observeNearStable(boxes, UniversalApp.init, "350px");
    };

 scheduleBelowFold(bootMythQuiz);

})();

;(() => {
    "use strict";
    // eksipnes (Κρυστάλλινη Κεφαλίδα, 4 Θεματικά Χάπια, Αναζήτηση & Ελεγχόμενο Scroll)
    const CONFIG = Object.freeze({
        labels: ["Διαπαιδαγώγηση", "Ψυχολογία", "Σχολείο", "Υγεία", "Παιχνίδι", "Σελίδες", "Γενικά"],
        maxResults: 3,
        defaultEmoji: "📌"
    });

    const normStem = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ς/g, "σ");

 const txtDec = document.createElement("textarea");
    const decodeEnt = (s) => {
        if (!s || !s.includes("&")) return s || "";
        txtDec.innerHTML = s;
        return txtDec.value;
    };
    const normUrlKey = (rawHref) => {
        try {
            const u = new URL(rawHref, window.location.origin);
            return u.hostname.replace(/^www\./i, "").toLowerCase() + u.pathname.replace(/\/$/, "");
        } catch (e) {
            return String(rawHref || "").split("?")[0].split("#")[0];
        }
    };
    const mapLabelToCat = (lbl) => {
        if (lbl === "Ψυχολογία" || lbl === "Διαπαιδαγώγηση") return "psych";
        if (lbl === "Υγεία" || lbl === "Παιχνίδι") return "health";
        return "school";
    };

    const CAT_STEMS = {
        psych: ["φρακτ", "αντιμιλ", "θυμω", "θυμο", "φοβι", "φοβο", "αυτοεκτιμησ", "συναισθημ", "εκφοβισμ", "bullying", "αορατοσ", "γραμμα παιδι", "αυτονομ", "ανεξαρτητ", "αγαπη για το σχολει", "εδυ", "ψυχολογ", "διαπαιδαγωγ"],
        health: ["οθον", "ταμπλετ", "ασκησ", "αθλημ", "διατροφ", "παχυσαρκ", "σεισμ", "προστασι", "παιχνιδ", "δημιουργικοτ", "δεξιοτητ", "γυμναστ", "κολυμβησ", "διαλειμμ", "υγει"],
        school: ["πρωτακι","τοπο", "μελετ", "μαθησι", "διαβασμ", "βιβλι", "ταμπλετ", "εγγραφ", "δικαιολογητ", "εντυπ", "πσδ", "λογαριασμ", "εδυ", "ρομποτικ", "ιστορι", "λεσχ", "επικοινωνι", "συνδεσμ", "περιηγησ", "σχολει"]
    };

    const Utils = {
        parseTitle: (rawTitle) => {
            let emoji = CONFIG.defaultEmoji;
            let text = decodeEnt(rawTitle).trim();
            const emojiMatch = text.match(/^([\p{Extended_Pictographic}\p{Emoji_Presentation}\u200D\uFE0F\p{Emoji_Modifier}]+)\s*(.*)/u);
            if (emojiMatch) {
                emoji = emojiMatch[1];
                text = emojiMatch[2];
            }
            return { emoji, text };
        },
        indexListItem: (li) => {
            if (li._hubIndexed) return;
            li._hubIndexed = true;
            const norm = normStem(li.textContent);
            li._hubNorm = norm;
            const matched = new Set();
            if (li.dataset.hcat) matched.add(li.dataset.hcat);
            if (CAT_STEMS.psych.some(k => norm.includes(k))) matched.add("psych");
            if (CAT_STEMS.health.some(k => norm.includes(k))) matched.add("health");
            if (CAT_STEMS.school.some(k => norm.includes(k)) || matched.size === 0) matched.add("school");
            li._hubCats = Array.from(matched);
        }
    };

    const App = {
        widgets: [],
        seenUrls: new Set(),

        countVisiblePlatformItems: (w) => {
            if (!w.dynamicContainer) return 0;
            const isPcHub = w.hub.id === "smart-hub";
            let cnt = 0;
            Array.from(w.dynamicContainer.children).forEach(li => {
                if (isPcHub && li.classList.contains("mobile-only")) return;
                cnt++;
            });
            return cnt;
        },

        updateHeaderCounts: () => {
            App.widgets.forEach(w => {
                if (w.cntEl) w.cntEl.textContent = String(App.countVisiblePlatformItems(w));
            });
        },

        ensureToolbar: (w) => {
            if (w.toolbarReady || !w.content || !w.dynamicContainer) return;
            w.toolbarReady = true;
            w.activeCat = "all";

            const toolbar = document.createElement("div");
            toolbar.className = "hub-toolbar";
            toolbar.innerHTML =
                '<div class="hub-search-wrap">' +
                    '<input type="text" class="hub-search-input" placeholder="🔍 Αναζήτηση θέματος (π.χ. όρια, οθόνες)..." autocomplete="off" spellcheck="false" />' +
                    '<button type="button" class="hub-search-clear" hidden aria-label="Καθαρισμός">✕</button>' +
                '</div>' +
                '<div class="hub-cats-bar">' +
                    '<button type="button" class="hub-cat-pill is-active" data-hcat="all">✨ Όλα</button>' +
                    '<button type="button" class="hub-cat-pill" data-hcat="school">🎒 Σχολείο &amp; Μελέτη</button>' +
                    '<button type="button" class="hub-cat-pill" data-hcat="psych">💛 Ψυχολογία &amp; Όρια</button>' +
                    '<button type="button" class="hub-cat-pill" data-hcat="health">🌱 Υγεία &amp; Παιχνίδι</button>' +
                '</div>';

            const emptyEl = document.createElement("div");
            emptyEl.className = "hub-empty-msg";
            emptyEl.hidden = true;
            emptyEl.textContent = "😕 Δεν βρέθηκε σχετικός οδηγός.";

            w.content.insertBefore(toolbar, w.dynamicContainer);
            w.content.appendChild(emptyEl);

            const inp = toolbar.querySelector(".hub-search-input");
            const clr = toolbar.querySelector(".hub-search-clear");
            const catBar = toolbar.querySelector(".hub-cats-bar");

         w.applyFilter = () => {
                const q = normStem(inp.value.trim());
                const qWords = q ? q.split(/\s+/).filter(Boolean) : [];
                clr.hidden = inp.value.length === 0;
                const isPcHub = w.hub.id === "smart-hub";
                let shown = 0;

                Array.from(w.dynamicContainer.children).forEach(li => {
                    if (isPcHub && li.classList.contains("mobile-only")) return;
                    Utils.indexListItem(li);
                    const matchCat = w.activeCat === "all" || li._hubCats.includes(w.activeCat);
                    const matchQ = qWords.length === 0 || qWords.every(wd => li._hubNorm.includes(wd));
                    const ok = matchCat && matchQ;
                    li.hidden = !ok;
                    if (ok) shown++;
                });

                emptyEl.hidden = shown > 0;
            };

            inp.addEventListener("input", w.applyFilter, { passive: true });
            inp.addEventListener("keydown", (e) => {
                if (e.key === "Enter") {
                    e.preventDefault();
                    if (window.matchMedia?.("(pointer: coarse)").matches) inp.blur();
                } else if (e.key === "Escape") {
                    inp.value = "";
                    w.applyFilter();
                    inp.blur();
                }
            });
            clr.addEventListener("mousedown", (e) => e.preventDefault());
            clr.addEventListener("click", () => {
                inp.value = "";
                w.applyFilter();
                if (!window.matchMedia?.("(pointer: coarse)").matches) inp.focus({ preventScroll: true });
            });

            catBar.addEventListener("click", (e) => {
                const btn = e.target.closest(".hub-cat-pill");
                if (!btn) return;
                const nextCat = btn.dataset.hcat || "all";
                w.activeCat = (w.activeCat === nextCat && nextCat !== "all") ? "all" : nextCat;
                catBar.querySelectorAll(".hub-cat-pill").forEach(b => {
                    b.classList.toggle("is-active", b.dataset.hcat === w.activeCat);
                });
                const activeBtn = catBar.querySelector(".hub-cat-pill.is-active");
                if (activeBtn && catBar.scrollWidth > catBar.clientWidth + 4) {
                    const left = activeBtn.offsetLeft - (catBar.clientWidth / 2) + (activeBtn.offsetWidth / 2);
                    catBar.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
                }
                w.dynamicContainer.scrollTop = 0;
                w.applyFilter();
            });
        },

        init: () => {
            const widgetConfigs = [
                { hub: "smart-hub", toggle: "hub-toggle", content: "hub-content", dynamic: "dynamic-posts-container" },
                { hub: "smart-hub-mobile", toggle: "hub-toggle-mobile", content: "hub-content-mobile", dynamic: "dynamic-posts-container-mobile" }
            ];

            widgetConfigs.forEach(conf => {
                const hubEl = document.getElementById(conf.hub);
                if (hubEl) {
                    App.widgets.push({
                        hub: hubEl,
                        toggle: document.getElementById(conf.toggle),
                        content: document.getElementById(conf.content),
                        dynamicContainer: document.getElementById(conf.dynamic),
                        cntEl: null,
                        toolbarReady: false,
                        applyFilter: null
                    });
                }
            });

         if (App.widgets.length === 0) return;

            App.recordExistingLinks();
            App.setupUI();

            let fetched = false;
            const triggerFetchOnce = () => {
                if (fetched) return;
                fetched = true;
                App.fetchPosts();
            };
            App.widgets.forEach(w => {
                if (w.content?.classList.contains("open")) {
                    App.ensureToolbar(w);
                    triggerFetchOnce();
                } else {
                    ["pointerenter", "touchstart", "focusin", "click"].forEach(evt => {
                        w.hub.addEventListener(evt, triggerFetchOnce, { once: true, passive: true });
                    });
                }
            });
        },

        setupUI: () => {
            App.widgets.forEach(w => {
                if (!w.toggle || !w.content) return;
                const count = App.countVisiblePlatformItems(w);
                w.toggle.innerHTML =
                    '<div class="hub-head-left">' +
                        '<span class="hub-head-orb" aria-hidden="true">💡</span>' +
                        '<div class="hub-head-txt">' +
                            '<span class="hub-head-title">Έξυπνες Σελίδες</span>' +
                            `<span class="hub-head-sub">Γονείς &amp; Παιδιά · <b class="hub-cnt-num">${count}</b> οδηγοί</span>` +
                        '</div>' +
                    '</div>' +
                    '<span class="hub-toggle-icon" aria-hidden="true">▼</span>';
                w.cntEl = w.toggle.querySelector(".hub-cnt-num");
                w.toggle.setAttribute("role", "button");
                w.toggle.setAttribute("tabindex", "0");
                w.toggle.setAttribute("aria-expanded", "false");

               if (w.hub.id === "smart-hub") {
                    w.hub.querySelectorAll("li.mobile-only").forEach(el => el.remove());
                }
                const toggleOpen = () => {
                    const willOpen = !w.content.classList.contains("open");
                    if (willOpen) App.ensureToolbar(w);
                    else if (w.content.contains(document.activeElement)) document.activeElement.blur();
                    w.content.classList.toggle("open", willOpen);
                    w.toggle.classList.toggle("active", willOpen);
                    w.toggle.setAttribute("aria-expanded", String(willOpen));
                };

                w.toggle.addEventListener("click", toggleOpen);
                w.toggle.addEventListener("keydown", (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleOpen();
                    }
                });
            });

            document.addEventListener("click", (e) => {
                if (e.target.closest?.("#mobile-speed-dial, #fab-overlay, #a11y-menu, #search-pop, #contact-options, #lib-options, #share-options")) return;
                App.widgets.forEach(w => {
                    if (!w.content?.classList.contains("open") || !w.hub || w.hub.contains(e.target)) return;
                    const hubRect = w.hub.getBoundingClientRect();
                    const needsScrollAnchor = hubRect.top < 0 && (hubRect.bottom <= 0 || e.clientY > hubRect.bottom);
                    if (needsScrollAnchor) {
                        const anchor = w.hub.closest(".widget")?.nextElementSibling || document.getElementById("Blog1");
                        const prevTop = anchor ? anchor.getBoundingClientRect().top : null;
                        w.content.style.transition = "none";
                        w.content.classList.remove("open");
                        w.toggle?.classList.remove("active");
                        w.toggle?.setAttribute("aria-expanded", "false");
                        if (anchor && prevTop !== null) {
                            const deltaY = anchor.getBoundingClientRect().top - prevTop;
                            if (Math.abs(deltaY) > 1) {
                                const htmlEl = document.documentElement;
                                const prevBeh = htmlEl.style.scrollBehavior;
                                htmlEl.style.scrollBehavior = "auto";
                                window.scrollBy(0, deltaY);
                                htmlEl.style.scrollBehavior = prevBeh;
                            }
                        }
                        requestAnimationFrame(() => { w.content.style.transition = ""; });
                    } else {
                        w.content.classList.remove("open");
                        w.toggle?.classList.remove("active");
                        w.toggle?.setAttribute("aria-expanded", "false");
                    }
                });
            }, { passive: true });
        },

     recordExistingLinks: () => {
            App.widgets.forEach(w => {
                w.hub.querySelectorAll(".hub-links a").forEach(a => App.seenUrls.add(normUrlKey(a.href)));
            });
        },

        fetchPosts: async () => {
            try {
                const HUB1_CACHE_KEY = "dimper_eksipnes_v2";
                let itemsData = null;

                try {
                    sessionStorage.removeItem("dimper_eksipnes_v1");
                    const raw = sessionStorage.getItem(HUB1_CACHE_KEY);
                    if (raw) {
                        const parsed = JSON.parse(raw);
                        if (parsed && (Date.now() - parsed.ts < 600000) && Array.isArray(parsed.items)) {
                            itemsData = parsed.items;
                        }
                    }
                } catch (e) {}

                if (!itemsData) {
                    const shared = SharedBlogData.peekCachedPostsSummary();
                    if (shared) {
                        itemsData = [];
                        const fetchedSet = new Set();
                        CONFIG.labels.forEach(lbl => {
                            let cnt = 0;
                            for (let i = 0; i < shared.length && cnt < CONFIG.maxResults; i++) {
                                const tup = shared[i];
                                const cats = tup[4] ? tup[4].split("|") : [];
                                if (!cats.includes(lbl)) continue;
                                cnt++;
                                const cleanLink = normUrlKey(tup[2] || "");
                                if (!cleanLink || fetchedSet.has(cleanLink)) continue;
                                fetchedSet.add(cleanLink);
                                const { emoji, text } = Utils.parseTitle(tup[1] || "");
                                itemsData.push({ href: tup[2], cleanLink, emoji, text, hcat: mapLabelToCat(lbl) });
                            }
                        });
                    } else {
                        const combinedQuery = CONFIG.labels.map(encodeURIComponent).join("|");
                        const res = await fetch(`/feeds/posts/summary/-/${combinedQuery}?alt=json&max-results=40`).catch(() => null);
                        const data = res && res.ok ? await res.json() : null;
                        itemsData = [];
                        const fetchedSet = new Set();
                        const perLabelCount = {};
                        (data?.feed?.entry || []).forEach(entry => {
                            const entryCats = (entry.category || []).map(c => c.term);
                            const matchedLabels = CONFIG.labels.filter(l => entryCats.includes(l) && (perLabelCount[l] || 0) < CONFIG.maxResults);
                            if (!matchedLabels.length) return;
                            matchedLabels.forEach(l => { perLabelCount[l] = (perLabelCount[l] || 0) + 1; });
                            const linkObj = entry.link?.find(l => l.rel === "alternate");
                            if (!linkObj) return;
                            const cleanLink = normUrlKey(linkObj.href);
                            if (fetchedSet.has(cleanLink)) return;
                            fetchedSet.add(cleanLink);
                            const { emoji, text } = Utils.parseTitle(entry.title?.$t || "");
                            itemsData.push({ href: linkObj.href, cleanLink, emoji, text, hcat: mapLabelToCat(matchedLabels[0]) });
                        });
                    }

                    try {
                        sessionStorage.setItem(HUB1_CACHE_KEY, JSON.stringify({ ts: Date.now(), items: itemsData }));
                    } catch (e) {}
                }

                const listItems = [];
                itemsData.forEach(({ href, cleanLink, emoji, text, hcat }) => {
                    if (App.seenUrls.has(cleanLink)) return;
                    App.seenUrls.add(cleanLink);
                    const li = document.createElement("li");
                    if (hcat) li.dataset.hcat = hcat;
                    li.innerHTML = `<a href="${href}"><span class="hub-ic">${emoji}</span><span class="hub-tx"></span></a>`;
                    li.querySelector(".hub-tx").textContent = text;
                    listItems.push(li);
                });

              if (listItems.length > 0) {
                    App.widgets.forEach(w => {
                        if (w.dynamicContainer) {
                            const fragment = document.createDocumentFragment();
                            listItems.forEach(li => fragment.appendChild(li.cloneNode(true)));
                            w.dynamicContainer.appendChild(fragment);
                            w.applyFilter?.();
                        }
                    });
                    App.updateHeaderCounts();
                }
            } catch (err) {}
        }
    };

    scheduleBelowFold(() => {
        const hubs = [document.getElementById("smart-hub"), document.getElementById("smart-hub-mobile")].filter(Boolean);
        if (hubs.length) observeNearStable(hubs, App.init, "350px");
    });
})();


;(() => {
    "use strict";

    // ALERT (Χειροκίνητο ή 100% Αυτόματο με ετικέτα «Επείγον» / «Έκτακτο» για 48 ώρες)
    const CONFIG = Object.freeze({
        SELECTORS: {
            BAR: "#school-alert-bar",
            TEXT: "#alert-text-message",
            CLOSE_BTN: ".alert-close-btn"
        },
        STORAGE_KEY: "school_alert_dismissed",
        AUTO_CACHE_KEY: "dimper_auto_alert_v1",
        STORAGE_HOURS: 24,
        AUTO_ACTIVE_HOURS: 48,
        URGENT_STEMS: ["επειγον", "εκτακτο", "εκτακτη ανακοινωση", "ανακοινωση εκτακτη"],
        IGNORE_WORDS: ["ΕΔΩ ΓΡΑΦΕΙΣ"]
    });

    const normLabel = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ς/g, "σ").trim();

    class AlertEngine {
        constructor() {
            this.hasInitialized = false;
            this.currentSig = "";
        }

        hashText(str) {
            let h = 2166136261;
            for (let i = 0; i < str.length; i++) {
                h ^= str.charCodeAt(i);
                h = Math.imul(h, 16777619);
            }
            return (h >>> 0).toString(36);
        }

      ensureNodes(alertBar, alertTextElem) {
            if (alertBar && alertTextElem) return { alertBar, alertTextElem };
            const bar = document.createElement("div");
            bar.id = "school-alert-bar";
            bar.style.display = "none";
            bar.innerHTML = '<div class="alert-bar-content"><span class="alert-icon">🔔</span><span id="alert-text-message"></span></div><button type="button" class="alert-close-btn" aria-label="Κλείσιμο">&times;</button>';
            return { alertBar: bar, alertTextElem: bar.querySelector("#alert-text-message") };
        }

        mountBar(alertBar) {
            document.body.insertBefore(alertBar, document.body.firstChild);
            alertBar.style.display = "flex";
            if (!alertBar.dataset.boundClose) {
                alertBar.dataset.boundClose = "1";
                alertBar.addEventListener("click", (e) => {
                    if (e.target.closest(CONFIG.SELECTORS.CLOSE_BTN)) {
                        this.dismiss(alertBar);
                        return;
                    }
                    const link = e.target.closest("a.alert-post-link");
                    if (link) {
                        try {
                            const u = new URL(link.href, window.location.origin);
                            if (u.pathname === window.location.pathname) {
                                e.preventDefault();
                                document.querySelector(".post-title, .entry-title")?.scrollIntoView({ behavior: "smooth", block: "start" });
                            }
                        } catch (err) {}
                    }
                });
            }
        }

        renderAutoUrgent(alertBar, alertTextElem, item) {
            const maxAgeMs = CONFIG.AUTO_ACTIVE_HOURS * 3600000;
            if (!item?.url || !item?.title || (Date.now() - (item.pubMs || 0) > maxAgeMs)) return;

            this.currentSig = this.hashText(`AUTO|${item.url}|${item.title}`);
            if (this.checkMemory(this.currentSig)) {
                if (alertBar) alertBar.style.display = "none";
                return;
            }

            const nodes = this.ensureNodes(alertBar, alertTextElem);
            const pill = document.createElement("span");
            pill.className = "alert-urgent-pill";
            pill.textContent = "ΕΚΤΑΚΤΟ";

            const a = document.createElement("a");
            a.className = "alert-post-link";
            a.href = item.url;
            a.textContent = `${item.title} ➔`;

            nodes.alertTextElem.replaceChildren(pill, a);
            this.mountBar(nodes.alertBar);
        }

        checkAutoUrgentPost(alertBar, alertTextElem) {
            const isReload = performance.getEntriesByType?.("navigation")?.[0]?.type === "reload";
            if (isReload) {
                try { sessionStorage.removeItem(CONFIG.AUTO_CACHE_KEY); } catch (e) {}
            } else {
                try {
                    const raw = sessionStorage.getItem(CONFIG.AUTO_CACHE_KEY);
                    if (raw) {
                        const parsed = JSON.parse(raw);
                        if (parsed && (Date.now() - parsed.ts < 180000)) {
                            if (parsed.item) this.renderAutoUrgent(alertBar, alertTextElem, parsed.item);
                            return;
                        }
                    }
                } catch (e) {}
            }

            const runFetch = async () => {
                if (window._isNavLeaving?.()) return;
                try {
                    let feedJson = null;
                    if (window._dimperFastFeedPromise) {
                        feedJson = await window._dimperFastFeedPromise.catch(() => null);
                    }
                    if (!feedJson) {
                        const base = window.location.hostname.includes("blogspot.") ? "" : "https://dimperist.blogspot.com";
                        const r = await window._bgFetch(`${base}/feeds/posts/summary?alt=json&max-results=6`, {}, 4000);
                        if (r.ok) feedJson = await r.json();
                    }

                    const entries = feedJson?.feed?.entry || [];
                    const now = Date.now();
                    const maxAgeMs = CONFIG.AUTO_ACTIVE_HOURS * 3600000;
                    let found = null;

                    for (let i = 0; i < entries.length; i++) {
                        const ent = entries[i];
                        const pubMs = Date.parse(ent.published?.$t || "");
                        if (!pubMs || (now - pubMs > maxAgeMs) || (now - pubMs < -300000)) continue;
                        const cats = Array.isArray(ent.category) ? ent.category : [];
                        if (!cats.some(c => CONFIG.URGENT_STEMS.includes(normLabel(c.term)))) continue;

                        const rawTitle = (ent.title?.$t || "").trim();
                        const href = ent.link?.find(l => l.rel === "alternate")?.href || "";
                        if (!rawTitle || !href) continue;

                        let cleanTitle = rawTitle;
                        if (rawTitle.includes("&")) {
                            const dec = document.createElement("textarea");
                            dec.innerHTML = rawTitle;
                            cleanTitle = dec.value.trim();
                        }
                        found = { title: cleanTitle, url: href, pubMs };
                        break;
                    }

                    try {
                        sessionStorage.setItem(CONFIG.AUTO_CACHE_KEY, JSON.stringify({ ts: Date.now(), item: found }));
                    } catch (e) {}

                    if (found) this.renderAutoUrgent(alertBar, alertTextElem, found);
                } catch (e) {}
            };

            if (window._dimperFastFeedPromise) runFetch();
            else if (window.requestIdleCallback) window.requestIdleCallback(runFetch, { timeout: 1500 });
            else setTimeout(runFetch, 350);
        }

        init() {
            if (this.hasInitialized) return;
            this.hasInitialized = true;

            const alertBar = document.querySelector(CONFIG.SELECTORS.BAR);
            const alertTextElem = document.querySelector(CONFIG.SELECTORS.TEXT);
            const text = (alertTextElem?.textContent || "").replace(/\s+/g, " ").trim();

            if (!alertBar || !text || text.startsWith("#") || CONFIG.IGNORE_WORDS.some(word => text.includes(word))) {
                if (alertBar) alertBar.style.display = "none";
                this.checkAutoUrgentPost(alertBar, alertTextElem);
                return;
            }

            this.currentSig = this.hashText(text);
            if (this.checkMemory(this.currentSig)) {
                alertBar.style.display = "none";
                return;
            }

            this.mountBar(alertBar);
        }
        dismiss(alertBar) {
            alertBar.style.display = "none";
            const expiry = Date.now() + (CONFIG.STORAGE_HOURS * 60 * 60 * 1000);
            try {
                localStorage.setItem(CONFIG.STORAGE_KEY, `${this.currentSig}|${expiry}`);
            } catch (e) {}
        }

        checkMemory(sig) {
            try {
                const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
                if (!raw) return false;
                const sep = raw.indexOf("|");
                if (sep === -1) {
                    localStorage.removeItem(CONFIG.STORAGE_KEY);
                    return false;
                }
                const savedSig = raw.slice(0, sep);
                const exp = parseInt(raw.slice(sep + 1), 10);
                if (!exp || Date.now() > exp) {
                    localStorage.removeItem(CONFIG.STORAGE_KEY);
                    return false;
                }
                return savedSig === sig;
            } catch (e) {
                return false;
            }
        }
    }

    const app = new AlertEngine();

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => app.init(), { once: true });
    } else {
        app.init();
    }

})();

;(() => {
  "use strict";

  // floatvelosw

  const CONFIG = Object.freeze({
    showThreshold: 1400, // Στα πόσα pixels scroll να εμφανιστεί (από 400 το πήγες 1400)
    debounceDelay: 150
  });

  // ==========================================
  // 2. DOM CACHE
  // ==========================================
  const DOM = {
    btn: null,
    progressCircle: null
  };

  // ==========================================
  // 3. UTILITIES
  // ==========================================
  const Utils = {
    debounce: (func, delay) => {
      let timeout;
      return (...args) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), delay);
      };
    }
  };

  // ==========================================
  // 4. BACK TO TOP MANAGER
  // ==========================================
const ScrollManager = {
    ticking: false,
    cachedDocHeight: 1,
    isDesktop: window.innerWidth > 768,
    runtimeBound: false,

    refreshHeight: () => {
      ScrollManager.isDesktop = window.innerWidth > 768;
      if (ScrollManager.isDesktop) {
        ScrollManager.cachedDocHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      }
    },
    ensureDesktopReady: () => {
      if (!ScrollManager.isDesktop || ScrollManager.runtimeBound) return;
      ScrollManager.runtimeBound = true;
      ScrollManager.buildDOM();
      window.addEventListener('scroll', ScrollManager.onScroll, { passive: true });
      observeBodyResize(Utils.debounce(() => {
        ScrollManager.refreshHeight();
        ScrollManager.updateUI();
      }, CONFIG.debounceDelay));
      DOM.btn.addEventListener('click', ScrollManager.scrollToTop);
    },
    init: () => {
      ScrollManager.setupEvents();
      if (ScrollManager.isDesktop) {
        ScrollManager.ensureDesktopReady();
        window.requestAnimationFrame(() => {
          ScrollManager.refreshHeight();
          ScrollManager.updateUI();
        });
      }
    },

    buildDOM: () => {
      let btn = document.querySelector('.toTopBtn');
      if (!btn) {
        btn = document.createElement('button');
        btn.className = 'toTopBtn';
        btn.type = 'button';
        btn.setAttribute('aria-label', 'Επιστροφή στην κορυφή');
        
        btn.innerHTML = `
          <svg viewBox="0 0 100 100">
            <circle class="bg-circle" cx="50" cy="50" r="45" />
            <circle class="progress-circle" cx="50" cy="50" r="45" 
                    pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" />
          </svg>
          <svg class="arrow-icon" viewBox="0 0 24 24">
            <path d="m16 12-4-4-4 4M12 16V8"/>
          </svg>`;
        
        document.body.appendChild(btn);
      }

      DOM.btn = btn;
      DOM.progressCircle = btn.querySelector('.progress-circle');
    },

isShown: false,
  lastOffset: -1,

updateUI: () => {
      if (!ScrollManager.isDesktop) {
        ScrollManager.ticking = false;
        return;
      }
      const scrollY = window.scrollY;
      if (scrollY > CONFIG.showThreshold) {
        if (!ScrollManager.isShown) {
          ScrollManager.isShown = true;
          DOM.btn.classList.add('show');
        }
        if (DOM.progressCircle) {
          const progress = Math.max(0, Math.min(100, (scrollY / ScrollManager.cachedDocHeight) * 100));
          const offset = Math.round((100 - progress) * 2) / 2;
          if (offset !== ScrollManager.lastOffset) {
            ScrollManager.lastOffset = offset;
            DOM.progressCircle.style.strokeDashoffset = offset;
          }
        }
      } else if (ScrollManager.isShown) {
        ScrollManager.isShown = false;
        DOM.btn.classList.remove('show');
      }

      ScrollManager.ticking = false;
    },

   onScroll: () => {
      if (!ScrollManager.isDesktop || ScrollManager.ticking) return;
      window.requestAnimationFrame(ScrollManager.updateUI);
      ScrollManager.ticking = true;
    },
    scrollToTop: () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

 setupEvents: () => {
      const onResize = Utils.debounce(() => {
        ScrollManager.refreshHeight();
        if (ScrollManager.isDesktop) {
          ScrollManager.ensureDesktopReady();
          ScrollManager.updateUI();
        }
      }, CONFIG.debounceDelay);
      window.addEventListener('resize', onResize, { passive: true });
    }
  };

  // ==========================================
  // 5. BOOTSTRAP
  // ==========================================
  scheduleBelowFold(ScrollManager.init);

})();


;(() => {
    "use strict";

    const CONFIG = {
        pushWorkerUrl: "https://school-push.valantish.workers.dev",
        storageKey: "dimper_push_sub_v1",
        pendingSidKey: "dimper_push_sid_v1",
        hideDays: 365
    };
    try { localStorage.removeItem("mobi_glass_subscribed_v3"); } catch (e) {}

    let _returnedFromPush = false;
    let _deferredFlipState = null;

    const applyPushSubscriptionState = (isSubscribed) => {
        try {
            sessionStorage.removeItem(CONFIG.pendingSidKey);
            if (isSubscribed) {
                localStorage.setItem(CONFIG.storageKey, String(Date.now() + CONFIG.hideDays * 86400000));
            } else {
                localStorage.removeItem(CONFIG.storageKey);
            }
        } catch (e) {}

        if (document.hidden) {
            _deferredFlipState = isSubscribed;
            return;
        }
        _deferredFlipState = null;
        window.dispatchEvent(new CustomEvent("dimperPushSync", { detail: { active: isSubscribed } }));
    };

    try {
        const curUrl = new URL(window.location.href);
        const qPush = curUrl.searchParams.get("push");
        const hPush = curUrl.hash === "#push-on" ? "on" : (curUrl.hash === "#push-off" ? "off" : "");
        const pushAction = qPush || hPush;
        if (pushAction === "on" || pushAction === "off") {
            _returnedFromPush = true;
            sessionStorage.removeItem(CONFIG.pendingSidKey);
            if (pushAction === "on") {
                localStorage.setItem(CONFIG.storageKey, String(Date.now() + CONFIG.hideDays * 86400000));
            } else {
                localStorage.removeItem(CONFIG.storageKey);
            }
            curUrl.searchParams.delete("push");
            if (hPush) curUrl.hash = "";
            history.replaceState(null, "", curUrl.pathname + curUrl.search + curUrl.hash);
        }
    } catch (e) {}

    window.addEventListener("message", (ev) => {
        if (ev.origin !== CONFIG.pushWorkerUrl || !ev.data || ev.data.type !== "dimper_push") return;
        if (ev.data.state === "subscribed") applyPushSubscriptionState(true);
        else if (ev.data.state === "unsubscribed") applyPushSubscriptionState(false);
    });

    let _checkingSid = false;
    const verifyPendingSidOnReturn = async () => {
        if (document.hidden) return;
        if (_deferredFlipState !== null) {
            const st = _deferredFlipState;
            _deferredFlipState = null;
            window.dispatchEvent(new CustomEvent("dimperPushSync", { detail: { active: st } }));
            return;
        }
        if (_checkingSid) return;
        let parsed = null;
        try {
            const raw = sessionStorage.getItem(CONFIG.pendingSidKey);
            if (raw) parsed = JSON.parse(raw);
        } catch (e) {}
        if (!parsed || !parsed.sid) return;
        if (Date.now() - (parsed.ts || 0) > 600000) {
            try { sessionStorage.removeItem(CONFIG.pendingSidKey); } catch (e) {}
            window.dispatchEvent(new CustomEvent("dimperPushResetBtn"));
            return;
        }

        _checkingSid = true;
        try {
            const r = await fetch(`${CONFIG.pushWorkerUrl}/api/status?sid=${encodeURIComponent(parsed.sid)}&_cb=${Date.now()}`, {
                cache: "no-store",
                mode: "cors"
            });
            if (r.ok) {
                const d = await r.json();
                if (d?.state === "subscribed") {
                    applyPushSubscriptionState(true);
                    return;
                }
                if (d?.state === "unsubscribed") {
                    applyPushSubscriptionState(false);
                    return;
                }
            }
            window.dispatchEvent(new CustomEvent("dimperPushResetBtn"));
        } catch (e) {
            window.dispatchEvent(new CustomEvent("dimperPushResetBtn"));
        } finally {
            _checkingSid = false;
        }
    };

    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) verifyPendingSidOnReturn();
    });
    window.addEventListener("focus", verifyPendingSidOnReturn);
    window.addEventListener("pageshow", () => {
        if (!document.hidden) verifyPendingSidOnReturn();
    });

    let _noiseTile = null;
    let _probeCanvas = null;
    let _probeCtx = null;

    const getNoiseTile = () => {
        if (_noiseTile) return _noiseTile;
        _noiseTile = document.createElement('canvas');
        _noiseTile.width = 64;
        _noiseTile.height = 64;
        const nCtx = _noiseTile.getContext('2d');
        for (let i = 0; i < 110; i++) {
            nCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.1)';
            nCtx.fillRect(Math.random() * 64, Math.random() * 64, 2, 2);
        }
        return _noiseTile;
    };

    window._paintScratchFoil = (canvasEl, brushWidth) => {
        const ctx = canvasEl.getContext('2d');
        if (!ctx) return null;
        const w = canvasEl.width;
        const h = canvasEl.height;
        ctx.globalCompositeOperation = 'source-over';
        const gradient = ctx.createLinearGradient(0, 0, w, h);
        gradient.addColorStop(0, '#bdc3c7');
        gradient.addColorStop(0.5, '#e0e0e0');
        gradient.addColorStop(1, '#95a5a6');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, w, h);

        const pat = ctx.createPattern(getNoiseTile(), 'repeat');
        if (pat) {
            ctx.fillStyle = pat;
            ctx.fillRect(0, 0, w, h);
        }

        ctx.fillStyle = '#444';
        ctx.font = 'bold 28px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('\u2728 ΞΥΣΕ ΕΔΩ \u2728', w / 2, h / 2);

        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.lineWidth = brushWidth;
        return ctx;
    };

    const checkCanvasClearedFast = (sourceCanvas) => {
        if (!_probeCanvas) {
            _probeCanvas = document.createElement('canvas');
            _probeCanvas.width = 32;
            _probeCanvas.height = 32;
            _probeCtx = _probeCanvas.getContext('2d', { willReadFrequently: true });
        }
        _probeCtx.clearRect(0, 0, 32, 32);
        _probeCtx.drawImage(sourceCanvas, 0, 0, 32, 32);
        const pixels = _probeCtx.getImageData(0, 0, 32, 32).data;
        let clearPixels = 0;
        for (let i = 3; i < pixels.length; i += 4) {
            if (pixels[i] < 64) clearPixels++;
        }
        return (clearPixels / 1024) * 100;
    };

    //newletter
    function initWidget(prefix) {
        const wrapperEl = document.getElementById(`${prefix}-glass-wrapper`);
        if (!wrapperEl) return;

        const DOM = {
            wrapper: wrapperEl,
            toggleBtn: document.getElementById(`${prefix}-toggle-btn`),
            formView: document.getElementById(`${prefix}-form-view`),
            scratchView: document.getElementById(`${prefix}-scratch-view`),

            titleEl: document.getElementById(`${prefix}-glass-title`) || wrapperEl.querySelector(`#${prefix}-form-view .${prefix}-glass-title`),
            subEl: document.getElementById(`${prefix}-glass-subtitle`) || wrapperEl.querySelector(`#${prefix}-form-view .${prefix}-glass-subtitle`),
            noticeWrap: document.getElementById(`${prefix}-glass-notice-wrap`),
            noticeBox: document.getElementById(`${prefix}-glass-notice-box`) || wrapperEl.querySelector(`.${prefix}-glass-notice-box`),
            submitBtn: document.getElementById(`${prefix}-glass-submit-btn`),
            icon: document.getElementById(`${prefix}-glass-icon`),

            canvas: document.getElementById(`${prefix}-scratch-canvas`),
            bgImage: document.getElementById(`${prefix}-scratch-bg`),
            postTitle: document.getElementById(`${prefix}-scratch-title-overlay`),
            postLink: document.getElementById(`${prefix}-scratch-link`),
            area: document.getElementById(`${prefix}-scratch-area`)
        };

        let scratchCtx = null;
        let isDrawing = false;
        let isRevealed = false;
        let currentView = 'form';
        let listenersAdded = false;
        let hasBootedScratch = false;
        let waitAreaRo = null;
        let revealTimeout = null;
        let cachedEntries = null;
        let rectLeft = 0, rectTop = 0, scaleX = 1, scaleY = 1;

        const isLocallySubscribed = () => {
            try {
                return parseInt(localStorage.getItem(CONFIG.storageKey) || "0", 10) > Date.now();
            } catch (e) { return false; }
        };

        const showNotice = (html) => {
            if (!DOM.noticeWrap || !DOM.noticeBox) return;
            if (html) {
                DOM.noticeBox.innerHTML = html;
                DOM.noticeWrap.classList.add(`${prefix}-open`);
            } else {
                DOM.noticeWrap.classList.remove(`${prefix}-open`);
                DOM.noticeBox.textContent = "";
            }
        };

        const syncPushCardUI = () => {
            if (!DOM.submitBtn) return;
            DOM.submitBtn.removeAttribute("disabled");
            if (isLocallySubscribed()) {
                if (DOM.icon) DOM.icon.textContent = "✅";
                if (DOM.titleEl) DOM.titleEl.textContent = "Ειδοποιήσεις Ενεργές!";
                if (DOM.subEl) DOM.subEl.textContent = "Θα ενημερώνεστε αυτόματα σε κάθε νέα ανακοίνωση του σχολείου.";
                DOM.submitBtn.classList.add("is-unsubscribe");
                DOM.submitBtn.textContent = "🔕 Διακοπή Ειδοποιήσεων";
                showNotice("");
            } else {
                if (DOM.icon) DOM.icon.textContent = "🔔";
                if (DOM.titleEl) DOM.titleEl.textContent = "Άμεση Ενημέρωση Γονέων";
                if (DOM.subEl) DOM.subEl.textContent = prefix === "mobi"
                    ? "Λάβετε ειδοποίηση στο κινητό σας μόλις ανεβαίνει νέα ανακοίνωση!"
                    : "Λάβετε ειδοποίηση στην οθόνη σας μόλις ανεβαίνει νέα ανακοίνωση!";
                DOM.submitBtn.classList.remove("is-unsubscribe");
                DOM.submitBtn.textContent = "🔔 Ενεργοποίηση με 1 κλικ";
            }
        };

        const makeSid = () => {
            if (window.crypto && typeof crypto.randomUUID === "function") {
                return crypto.randomUUID().replace(/-/g, "");
            }
            return "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
        };

        const WidgetManager = {
            init: () => {
                DOM.wrapper.style.display = '';
                syncPushCardUI();
                WidgetManager.setView(isLocallySubscribed() ? 'scratch' : 'form');

                if (_returnedFromPush && ((prefix === "mobi" && window.innerWidth <= 768) || (prefix === "desk" && window.innerWidth > 768))) {
                    setTimeout(() => {
                        DOM.wrapper.scrollIntoView({ block: "center", behavior: "smooth" });
                    }, 180);
                }

                DOM.toggleBtn?.addEventListener('click', () => {
                    if (currentView === 'scratch') syncPushCardUI();
                    WidgetManager.setView(currentView === 'form' ? 'scratch' : 'form');
                });

                window.addEventListener("dimperPushSync", (ev) => {
                    syncPushCardUI();
                    if (ev?.detail?.active) {
                        if (prefix === "mobi" && navigator.vibrate) navigator.vibrate([35, 40, 55]);
                        WidgetManager.setView('scratch');
                    }
                });

                window.addEventListener("dimperPushResetBtn", () => {
                    if (currentView === 'form') syncPushCardUI();
                });

                WidgetManager.setupPush();
                verifyPendingSidOnReturn();
            },

            setView: (view) => {
                currentView = view;
                if (view === 'scratch') {
                    DOM.formView.style.display = 'none';
                    DOM.scratchView.style.display = 'block';
                    DOM.toggleBtn.innerHTML = '🔔';
                    DOM.toggleBtn.title = 'Ρυθμίσεις Ειδοποιήσεων';

                    if (isRevealed || !scratchCtx) {
                        const bootScratch = () => {
                            hasBootedScratch = true;
                            ScratchManager.initCanvas();
                            ScratchManager.fetchPost();
                        };
                        if (!hasBootedScratch) observeNearStable(DOM.wrapper, bootScratch, "250px");
                        else bootScratch();
                    }
                } else {
                    DOM.scratchView.style.display = 'none';
                    DOM.formView.style.display = 'block';
                    DOM.toggleBtn.innerHTML = '🎁';
                    DOM.toggleBtn.title = 'Παίξε το Ξυστό!';
                }
            },

            setupPush: () => {
                if (!DOM.submitBtn) return;
                const ua = navigator.userAgent || "";
                const isInApp = /FBAN|FBAV|Instagram|Viber/i.test(ua);

                DOM.submitBtn.addEventListener("click", async (e) => {
                    e.preventDefault();
                    if (prefix === "mobi" && navigator.vibrate) navigator.vibrate(15);

                    if (isInApp) {
                        showNotice("📱 Ανοίξατε τη σελίδα μέσα από το <strong>Viber / Facebook</strong>. Πατήστε τις <strong>3 τελείες (⋮)</strong> πάνω δεξιά ➔ <strong>«Άνοιγμα στον Chrome»</strong> για να ενεργοποιήσετε τις ειδοποιήσεις!");
                        try {
                            await navigator.clipboard.writeText("https://dimperist.blogspot.com/");
                            DOM.submitBtn.textContent = "✅ Ο σύνδεσμος αντιγράφηκε!";
                        } catch (err) {}
                        return;
                    }

                    const mode = isLocallySubscribed() ? "unsub" : "sub";
                    const sid = makeSid();
                    try {
                        sessionStorage.setItem(CONFIG.pendingSidKey, JSON.stringify({ sid, mode, ts: Date.now() }));
                    } catch (err) {}

                    DOM.submitBtn.textContent = "⏳ Αναμονή επιβεβαίωσης...";
                    const targetUrl = `${CONFIG.pushWorkerUrl}/?mode=${mode}&sid=${sid}&ret=${encodeURIComponent(window.location.href)}`;

                    const w = 420, h = 540;
                    const left = Math.max(0, Math.round((window.screen.width - w) / 2));
                    const top = Math.max(0, Math.round((window.screen.height - h) / 2));
                    const pop = window.open(targetUrl, "dimper_push_win", `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`);
                    if (!pop) window.location.href = targetUrl;
                });
            }
        };

        let strokeGlobalsBound = false;
        const bindStrokeGlobals = (bind) => {
            if (bind === strokeGlobalsBound) return;
            strokeGlobalsBound = bind;
            if (bind) {
                window.addEventListener('mouseup', ScratchManager.stopDraw, { passive: true });
                window.addEventListener('touchend', ScratchManager.stopDraw, { passive: true });
                window.addEventListener('touchcancel', ScratchManager.stopDraw, { passive: true });
            } else {
                window.removeEventListener('mouseup', ScratchManager.stopDraw);
                window.removeEventListener('touchend', ScratchManager.stopDraw);
                window.removeEventListener('touchcancel', ScratchManager.stopDraw);
            }
        };

        const ScratchManager = {
            initCanvas: () => {
                setTimeout(() => {
                    if (!DOM.canvas || !DOM.area || currentView !== 'scratch') return;
                    if (revealTimeout) { clearTimeout(revealTimeout); revealTimeout = null; }

                    const mountFoil = () => {
                        if (!DOM.canvas || !DOM.area || currentView !== 'scratch') return false;
                        const rect = DOM.area.getBoundingClientRect();
                        if (rect.width <= 0 || rect.height <= 0) return false;

                        DOM.canvas.style.transition = 'none';
                        DOM.canvas.style.display = 'block';
                        DOM.canvas.style.opacity = '1';
                        DOM.canvas.style.pointerEvents = 'auto';
                        DOM.postTitle.style.opacity = '0';
                        isRevealed = false;

                        DOM.canvas.width = Math.round(rect.width);
                        DOM.canvas.height = Math.round(rect.height);
                        scratchCtx = window._paintScratchFoil(DOM.canvas, prefix === 'desk' ? 50 : 40);
                        if (!scratchCtx) return false;

                        if (!listenersAdded) {
                            DOM.canvas.addEventListener('mousedown', ScratchManager.startDraw);
                            DOM.canvas.addEventListener('touchstart', ScratchManager.startDraw, { passive: false });
                            DOM.canvas.addEventListener('mousemove', ScratchManager.draw);
                            DOM.canvas.addEventListener('touchmove', ScratchManager.draw, { passive: false });
                            DOM.postLink?.addEventListener('click', (e) => {
                                if (!isRevealed) e.preventDefault();
                            });
                            listenersAdded = true;
                        }
                        return true;
                    };

                    if (!mountFoil() && 'ResizeObserver' in window && !waitAreaRo) {
                        waitAreaRo = new ResizeObserver(() => {
                            if (mountFoil() && waitAreaRo) {
                                waitAreaRo.disconnect();
                                waitAreaRo = null;
                            }
                        });
                        waitAreaRo.observe(DOM.area);
                    }
                }, 50);
            },

            cacheRect: () => {
                const rect = DOM.canvas.getBoundingClientRect();
                rectLeft = rect.left;
                rectTop = rect.top;
                scaleX = rect.width > 0 ? (DOM.canvas.width / rect.width) : 1;
                scaleY = rect.height > 0 ? (DOM.canvas.height / rect.height) : 1;
            },

            getMousePos: (evt) => {
                const pt = evt.touches ? evt.touches[0] : evt;
                return {
                    x: (pt.clientX - rectLeft) * scaleX,
                    y: (pt.clientY - rectTop) * scaleY
                };
            },

            startDraw: (e) => {
                if (isRevealed || !scratchCtx || (e.touches && e.touches.length > 1)) return;
                if (e.cancelable) e.preventDefault();
                ScratchManager.cacheRect();
                isDrawing = true;
                bindStrokeGlobals(true);
                const pos = ScratchManager.getMousePos(e);
                scratchCtx.beginPath();
                scratchCtx.moveTo(pos.x, pos.y);
                scratchCtx.lineTo(pos.x + 1, pos.y + 1);
                scratchCtx.stroke();
            },

            stopDraw: () => {
                if (!isDrawing) return;
                isDrawing = false;
                bindStrokeGlobals(false);
                ScratchManager.checkReveal();
            },

            lastCheckTs: 0,

            draw: (e) => {
                if (!isDrawing || isRevealed || !scratchCtx) return;
                if (e.cancelable) e.preventDefault();
                const pos = ScratchManager.getMousePos(e);
                scratchCtx.lineTo(pos.x, pos.y);
                scratchCtx.stroke();
                scratchCtx.beginPath();
                scratchCtx.moveTo(pos.x, pos.y);

                const nowTs = performance.now();
                if (nowTs - ScratchManager.lastCheckTs > 220) {
                    ScratchManager.lastCheckTs = nowTs;
                    ScratchManager.checkReveal();
                }
            },

            checkReveal: () => {
                if (isRevealed || !scratchCtx || DOM.canvas.width === 0 || DOM.canvas.height === 0) return;
                if (checkCanvasClearedFast(DOM.canvas) > 80) {
                    isRevealed = true;
                    isDrawing = false;
                    bindStrokeGlobals(false);
                    DOM.canvas.style.pointerEvents = 'none';
                    DOM.canvas.style.transition = 'opacity 0.55s ease';
                    DOM.canvas.style.opacity = '0';
                    DOM.postTitle.style.opacity = '1';
                    revealTimeout = setTimeout(() => {
                        DOM.canvas.style.display = 'none';
                        DOM.canvas.width = 0;
                        DOM.canvas.height = 0;
                        scratchCtx = null;
                    }, 560);
                }
            },

            fetchPost: () => {
                DOM.postTitle.innerHTML = "Φόρτωση δράσης... 🔍";
                DOM.bgImage.style.backgroundImage = "none";
                DOM.postLink.href = "#";

                const renderRandomAction = (actionList) => {
                    cachedEntries = actionList;
                    if (actionList && actionList.length > 0) {
                        const withImg = actionList.filter(x => x && x.i);
                        const pool = withImg.length > 0 ? withImg : actionList;
                        const pick = pool[Math.floor(Math.random() * pool.length)];
                        DOM.postTitle.innerHTML = pick.t || "Σχολική Δράση";
                        if (pick.u) DOM.postLink.href = pick.u;
                        if (pick.i) {
                            const optImg = pick.i
                                .replace(/\/(s\d+|w\d+-h\d+)[^\/]*\//, "/s400-rw/")
                                .replace(/=(?:[swh]\d+[^/?#]*|d)$/i, "=s400-rw")
                                .replace("/default.jpg", "/hqdefault.jpg");
                            DOM.bgImage.style.backgroundImage = `url('${optImg}')`;
                        } else {
                            DOM.bgImage.style.backgroundColor = '#34495e';
                        }
                    } else {
                        DOM.postTitle.innerHTML = "Δεν βρέθηκαν δράσεις!";
                        DOM.bgImage.style.backgroundColor = '#27ae60';
                    }
                };

                if (cachedEntries) {
                    setTimeout(() => renderRandomAction(cachedEntries), 60);
                    return;
                }

                SharedBlogData.getActionsPool()
                    .then(renderRandomAction)
                    .catch(() => { DOM.postTitle.innerHTML = "Σφάλμα φόρτωσης."; });
            }
        };

        WidgetManager.init();
    }

    function startWidgets() {
        runAfterLibCss(() => {
            initWidget('mobi');
            initWidget('desk');
        });
    }
    scheduleBelowFold(startWidgets);
})();

;(() => {
  'use strict';
  const initInfiniteScroll = () => {

    // infinite
  
    if (document.getElementById('infinite-scroll-sentinel')) return;

    const path = window.location.pathname;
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
  // 5. Βελτιστοποιημένη Φόρτωση με Async/Await
    const loadNextPage = async () => {
      
        const currentHref = loadMoreBtn.getAttribute('data-safe-url') || loadMoreBtn.href || (loadMoreBtn.querySelector('a') ? loadMoreBtn.querySelector('a').href : null);
        if (isFetching || !currentHref) return;
        
    loadMoreBtn.setAttribute('data-safe-url', currentHref);
        isFetching = true;
        let hasError = false; 
        observer.unobserve(sentinel);
        
        // ΝΕΑ ΔΙΟΡΘΩΣΗ: Αποτροπή μπλοκαρίσματος "Mixed Content" από τον browser. 
        // Αναγκάζει τους παλιούς HTTP συνδέσμους να γίνουν HTTPS.
        let nextUrl = currentHref;
        if (window.location.protocol === 'https:' && nextUrl.startsWith('http://')) {
            nextUrl = nextUrl.replace('http://', 'https://');
        }
    
    loadMoreBtn.classList.add('infinite-btn-loading');
        loadMoreBtn.innerHTML = '<span aria-live="polite" style="font-size:14px;line-height:1.4;display:inline-block;vertical-align:middle;">⏳ Φόρτωση επόμενων...</span>';

        try {
            const response = await fetch(nextUrl);
            if (!response.ok) throw new Error(`Network response error: ${response.status}`);
            
            const html = await response.text();
    
            const doc = new DOMParser().parseFromString(html, "text/html");
            
        const newDocContainer = doc.querySelector('.widget.Blog') || doc.querySelector('.blog-posts') || doc.querySelector('#main') || doc.querySelector('.main-inner');
            // Προσθήκη επιλογέων για το Blogger Mobile Theme και απλά custom themes
            const rawNewPosts = newDocContainer ? newDocContainer.querySelectorAll('.date-outer, .post-outer, article.post, .post, .mobile-date-outer, .mobile-post-outer') : [];
         
            const postsArray = Array.from(rawNewPosts).filter(post => !post.parentElement.closest('.date-outer, .post-outer, article.post, .post, .mobile-date-outer, .mobile-post-outer'));
            
            if (postsArray.length > 0) {
                // ΒΕΛΤΙΣΤΟΠΟΙΗΣΗ 1: Χρήση DocumentFragment (Μηδενικό reflow - άριστο Performance)
                const fragment = document.createDocumentFragment();

                postsArray.forEach(post => {
                    post.classList.add('infinite-post-hidden');
            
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

       const rawCurrentPosts = postsContainer.querySelectorAll('.date-outer:not(.fb-injected), .post-outer:not(.fb-injected), article.post:not(.fb-injected), .post:not(.fb-injected), .mobile-date-outer:not(.fb-injected), .mobile-post-outer:not(.fb-injected)');
                const currentPostsArray = Array.from(rawCurrentPosts).filter(post => !post.parentElement.closest('.date-outer, .post-outer, article.post, .post, .mobile-date-outer, .mobile-post-outer'));
                const lastPost = currentPostsArray[currentPostsArray.length - 1];

                // Αφαίρεση διπλής ετικέτας ίδιας ημερομηνίας ΠΡΙΝ καν μπει το νέο πακέτο στο DOM (0 CLS)
                const normHdr = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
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

                if (typeof document.write === 'function' && !window.isDocWriteSafeguarded) {
                    document.write = function() { console.warn('Αποτράπηκε page wipe από καθυστερημένο document.write'); };
                    document.writeln = function() {};
                    window.isDocWriteSafeguarded = true;
                }

                const pinnedFb = postsContainer.querySelector('.fb-injected[data-fb-outoforder="1"]');
                const pinRect = pinnedFb ? pinnedFb.getBoundingClientRect() : null;
                const pinPrevTop = (pinRect && pinRect.bottom > 0 && pinRect.top < window.innerHeight) ? pinRect.top : null;

                if (lastPost) {
                    lastPost.after(fragment);
                } else {
                    postsContainer.insertBefore(fragment, sentinel);
                }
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

                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                       postsArray.forEach((post, index) => {
                            // Εμφάνιση του καθενός άρθρου με διαφορά 100ms (premium αίσθηση)
                            setTimeout(() => {
                                post.classList.remove('infinite-post-hidden');
                                post.classList.add('infinite-post-visible');
                                
                                // Αφαίρεση της κλάσης μόλις ολοκληρωθεί το animation (1 δευτερόλεπτο).
                                // Αυτό απελευθερώνει την ανάρτηση ώστε να λειτουργούν άψογα τα native hover εφέ του θέματος.
                                setTimeout(() => {
                                    post.classList.remove('infinite-post-visible');
                                }, 1000);
                            }, index * 100); 
                        });
                    });
                });

           
    document.dispatchEvent(new CustomEvent('newPostsLoaded', { detail: { posts: postsArray } }));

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

scheduleBelowFold(initInfiniteScroll);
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
            POST_BODY: '.post-body, .entry-content, .post-footer',
            READ_MORE_TRIGGER: '.jump-link, .mobile-index-arrow'
        },
        LABELS: {
            READ_MORE: '<span class="icon">🔍</span> ΔΙΑΒΑΣΤΕ ΠΕΡΙΣΣΟΤΕΡΑ',
            LOADING: '<span class="icon">⏳</span> ΦΟΡΤΩΣΗ...',
            CLOSE: '<span class="icon">✖</span> ΚΛΕΙΣΙΜΟ'
        },
     DEBOUNCE_MS: 250,
        // Αποθηκεύει το πραγματικό αρχικό URL (π.χ. σελίδα 2 ή ετικέτα) για να το επαναφέρει σωστά στο κλείσιμο!
        BASE_URL: window.location.pathname + window.location.search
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

                // 1. Δοκιμάζουμε ΠΡΩΤΑ να πάρουμε το ID από τον τίτλο (h3 a, .post-title a)
                // Αυτό λειτουργεί τέλεια στην Αρχική σελίδα, αλλά ΚΑΙ στα Σχετικά Άρθρα (Sidebar)
                const titleLink = container.querySelector('h3 a, .post-title a, .entry-title a');
                if (titleLink && titleLink.href) {
                    const url = new URL(titleLink.href);
                    url.hash = ''; 
                    return url.pathname;
                }

            // Τότε δίνουμε το URL του browser, ΜΟΝΟ εφόσον αυτό το container είναι το ΚΕΝΤΡΙΚΟ
                if (window.location.pathname.includes('.html') && container.querySelector(CONFIG.SELECTORS.POST_BODY)) {
                    return window.location.pathname;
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
                   const liveSrc = node.dataset.parkedSrc || node.src;
                    const realSrc = node.dataset.origSrc || node.dataset.parkedSrc || node.getAttribute('data-src') || node.getAttribute('data-original-src') || node.src;
                    if (realSrc.includes('tracker') || realSrc.includes('blank.gif')) return;
                    if (!node.dataset.parkedSrc && !node.hasAttribute('data-src') && !node.hasAttribute('data-original-src') && node.naturalWidth > 0 && node.naturalWidth < 40) return;

                    let src = realSrc;
                    const pLink = node.closest('a');
                    if (pLink && pLink.href && (pLink.href.match(/\.(jpe?g|png|gif|webp)(\?.*)?$/i) || pLink.href.includes('googleusercontent.com/img/') || pLink.href.includes('bp.blogspot.com/'))) src = pLink.href;

                    const capWrap = node.closest('.tr-caption-container, figure');
                    const capNode = capWrap ? capWrap.querySelector('.tr-caption, figcaption') : null;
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
                        
                        let extraParams = "?autoplay=1"; // Άμεση αναπαραγωγή για αποφυγή διπλού κλικ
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
            requestAnimationFrame(() => this.overlay?.classList.add('show'));
        }

        updateMedia(isInitial = false) {
            if (!this.overlay || !this.containerDiv) return;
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
                if ((e.touches && e.touches.length > 1) || (window.visualViewport && window.visualViewport.scale > 1.01)) {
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
            this.currentIndex += direction;
            if (this.currentIndex < 0) this.currentIndex = this.galleryData.length - 1;
            if (this.currentIndex >= this.galleryData.length) this.currentIndex = 0;
            this.updateMedia();
        }

close(isPopState = false) {
            if (!this.overlay) return;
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


class ArticleEngine {
        static scan(roots = null) {
            const isIncremental = Boolean(Array.isArray(roots) && roots.length);
            const isHome = window.location.pathname === '/' || window.location.pathname === '';
            const blogNearTop = !isHome || document.body.classList.contains('mob-gadgets-hidden');
            Utils.getTopArticles(roots).forEach((post, postIdx) => {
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
                    const isTruncated = snipTxt.length >= 115 || (snipTxt.length >= 85 && /(?:…|\.{3})\s*$/.test(snipTxt));

                    if (!isTruncated) {
                        if (hasThumb || snipTxt.length === 0) {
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
        static async hydrateShortMobileCard(post, postBody, snipBox, rawUrl, hasThumb, snipTxt) {
            let postPath = '';
            try { postPath = new URL(rawUrl, window.location.origin).pathname; } catch (e) { return; }
            if (!postPath) return;

            const applyMeta = (meta) => {
                if (!meta || !post.isConnected) return;
                if (meta.h && snipBox && !post.classList.contains('is-expanded')) {
                    snipBox.innerHTML = meta.h;
                    if (typeof tagEmojiListItems === 'function') tagEmojiListItems(snipBox);
                }
                const existingBtn = postBody.querySelector('.custom-read-more');
                if (meta.b && !existingBtn) {
                    const btn = document.createElement('div');
                    btn.className = 'custom-read-more';
                    btn.dataset.url = rawUrl;
                    btn.innerHTML = CONFIG.LABELS.READ_MORE;
                    postBody.appendChild(btn);
                } else if (!meta.b && existingBtn && !post.classList.contains('is-expanded')) {
                    existingBtn.remove();
                }
            };

            const cached = this._readShortMetaCache()[postPath];
            if (cached) { applyMeta(cached); return; }

            try {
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

                const rawHtml = entry.content?.$t || entry.summary?.$t || '';
                const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
                doc.querySelectorAll('script, style, noscript, a[name="more"], [id^="more-"], .jump-link').forEach(n => n.remove());

                const hasRichMedia = Boolean(doc.querySelector('img, iframe, video, audio, table, embed, object, svg, canvas, form, .smart-widget'));
                const previewClone = doc.body.cloneNode(true);
                previewClone.querySelectorAll('img, iframe, video, audio, table, embed, object, svg, canvas, form, .tr-caption, figcaption, .smart-widget').forEach(n => n.remove());
                previewClone.querySelectorAll('a').forEach(a => {
                    if (a.hasAttribute('imageanchor') || !a.textContent.trim()) a.remove();
                });
                previewClone.querySelectorAll('div, p, span').forEach(el => {
                    if (!el.textContent.trim()) el.remove();
                });

                const hasRichInline = Boolean(previewClone.querySelector('a[href], ul, ol, blockquote, strong, b'));
                const fullClean = Utils.cleanString(previewClone.textContent || '');
                const snipClean = Utils.cleanString(snipTxt.replace(/(?:…|\.{3})\s*$/, ''));
                const hasMoreText = fullClean.length > snipClean.length + 8;

                const meta = {
                    b: Boolean(hasThumb || hasRichMedia || hasMoreText),
                    h: (!hasMoreText && hasRichInline && fullClean.length <= 260) ? previewClone.innerHTML.trim() : ''
                };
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
            if (btn.dataset.loaded === "true" && wrapper) {
                if (wrapper.classList.contains('is-open')) {
                    ArticleEngine.close(post, btn);
                } else {
                    ArticleEngine.open(post, btn, wrapper, url);
                }
                return;
            }

            // FETCH: Αν δεν έχει φορτωθεί, φέρτο
            btn.classList.add('is-loading');
            btn.innerHTML = CONFIG.LABELS.LOADING;

         try {
                const resp = await fetch(url);
                // Αν η σελίδα έχει διαγραφεί ή σφάλμα, πετάμε Error για να πάει ο χρήστης στο fallback
                if (!resp.ok) throw new Error("HTTP Status: " + resp.status);
                const html = await resp.text();
               const doc = new DOMParser().parseFromString(html, 'text/html');
                // Πρέπει να χρησιμοποιείται ο δυναμικός επιλογέας από τα Settings
             // Πρέπει να χρησιμοποιείται ο δυναμικός επιλογέας από τα Settings
                const fetchedBody = doc.querySelector(CONFIG.SELECTORS.POST_BODY);
                
                // Προστασία: Αν δεν εντοπιστεί περιεχόμενο, πετάμε σφάλμα για να γίνει Fallback redirect 
                if (!fetchedBody) throw new Error("Δεν εντοπίστηκε περιεχόμενο.");

                if (post.classList.contains('mobile-post-outer')) {
                    fetchedBody.querySelectorAll('a[name="more"], [id^="more-"], .jump-link').forEach(n => n.remove());
                    upgradeYoutubeIframes(fetchedBody);
                    if (typeof tagEmojiListItems === 'function') tagEmojiListItems(fetchedBody);
                    const hasMedia = Boolean(fetchedBody.querySelector('img, iframe, video, audio, .yt-lite-box'));
                    post.classList.toggle('has-fetched-media', hasMedia);
                    if (!hasMedia && !fetchedBody.querySelector('a[href], table, ul, ol, blockquote, form, button')) {
                        const fClean = Utils.cleanString(fetchedBody.textContent || '');
                        const sClean = Utils.cleanString(post.querySelector('.mobile-snippet-text')?.textContent || '');
                        if (fClean.length <= sClean.length + 8) {
                            btn.remove();
                            return;
                        }
                    }
                } else {
                    ArticleEngine.processFetchedContent(fetchedBody, post.querySelector('.summary-wrapper'));
                    if (!fetchedBody.textContent.trim() && !fetchedBody.querySelector('img, iframe, video, audio, table, .yt-lite-box')) {
                        btn.remove();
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
                div.querySelectorAll('.scrollable-article-area img').forEach(img => {
                    img.style.cursor = 'zoom-in';
                    optimizePostImg(img);
                });

                // Προστασία διάταξης: Εισάγουμε το νέο κείμενο ΠΑΝΩ από το widget ψηφοφορίας, ώστε το widget να καταλήγει πάντα στον πάτο!
                const fbWidget = btn.parentNode.querySelector('.smart-feedback-container');
                if (fbWidget) {
                    btn.parentNode.insertBefore(div, fbWidget);
                } else {
                    btn.parentNode.insertBefore(div, btn);
                }
                btn.dataset.loaded = "true";

                const originalWrite = document.write;
                document.write = function() { console.warn('Αποτράπηκε document.write από widget'); };

            const executeScriptsSequentially = async () => {
                    const scripts = Array.from(div.querySelectorAll('script'));
                    for (const oldScript of scripts) {
                        // ΔΙΟΡΘΩΣΗ: Αφαίρεση του ελέγχου `includes('document.write')`. 
                        // Το document.write έχει ΗΔΗ εξουδετερωθεί με ασφάλεια. Διαγράφοντας ολόκληρο 
                        // το script καταστρέφονται εκπαιδευτικά widgets που το περιέχουν έστω και σε σχόλια!
                        
                        await new Promise(resolve => {
                            const newScript = document.createElement('script');
                            Array.from(oldScript.attributes).forEach(attr => newScript.setAttribute(attr.name, attr.value));
                            newScript.innerHTML = oldScript.innerHTML;
                            
                           let resolved = false;
                            const safeResolve = () => { if (!resolved) { resolved = true; resolve(); } };
                            
                            // Timeout ασφαλείας 4 δευτερολέπτων για να μην κολλήσει το άρθρο αιωνίως λόγω πεσμένων servers!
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
            await executeScriptsSequentially();
                
                // ΕΠΑΝΑΦΟΡΑ του document.write για να μην καταρρεύσουν τα widgets της πλαϊνής στήλης του blog!
                document.write = originalWrite;
                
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
                window.location.href = url;
                
                // Επαναφορά του αρχικού κειμένου λίγο μετά, ώστε αν ο χρήστης επιστρέψει 
                // με το πλήκτρο "Πίσω" (BFCache), το κουμπί να δείχνει ξανά σωστά!
                setTimeout(() => { btn.innerHTML = CONFIG.LABELS.READ_MORE; }, 1000);
            }
        }
static processFetchedContent(fetchedBody, summaryWrap) {
            // Το 'script' αφαιρέθηκε από τη διαγραφή ώστε να επιβιώσουν και να εκτελεστούν τα social media embeds
          fetchedBody.querySelectorAll('a[name="more"], [id^="more-"], .jump-link').forEach(n => n.remove());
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

   static open(post, btn, wrapper, url) {
            const mobSnip = post.querySelector('.mobile-snippet-text');
            if (mobSnip) mobSnip.hidden = true;
            wrapper.classList.add('is-open');
            wrapper.querySelectorAll('iframe').forEach(ifr => {
                if (ifr.dataset.tempSrc && !ifr.hasAttribute('src')) ifr.setAttribute('src', ifr.dataset.tempSrc);
            });
            btn.classList.remove('is-loading');
            btn.innerHTML = CONFIG.LABELS.CLOSE;
            post.classList.add('is-expanded');
            try {
                const safeUrl = new URL(url, window.location.origin);
                const nextPath = safeUrl.pathname + safeUrl.search;
                if (window.location.pathname + window.location.search !== nextPath) {
                    if (ArticleEngine._pushedArtHistory && window.history.state && window.history.state.art) {
                        window.history.replaceState({ art: url }, '', nextPath);
                    } else {
                        window.history.pushState({ art: url }, '', nextPath);
                        ArticleEngine._pushedArtHistory = true;
                    }
                }
            } catch(e) {}
            wrapper.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }

   static close(post, btn, isPopState = false) {
            const mobSnip = post?.querySelector('.mobile-snippet-text');
            if (mobSnip) mobSnip.hidden = false;
            const wrapper = post.querySelector('.fetched-content-wrapper');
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
            }
            if (btn) btn.innerHTML = CONFIG.LABELS.READ_MORE;
            if (post) post.classList.remove('is-expanded');

            if (!isPopState && window.location.pathname + window.location.search !== CONFIG.BASE_URL) {
                if (ArticleEngine._pushedArtHistory && window.history.state && window.history.state.art) {
                    ArticleEngine._pushedArtHistory = false;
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
        }

    static closeAllOpened(e) {
            const isPopState = e && e.type === 'popstate';
            document.querySelectorAll('.fetched-content-wrapper.is-open').forEach(wrapper => {
                const post = wrapper.closest(CONFIG.SELECTORS.ARTICLE_CONTAINER);
                const btn = post.querySelector('.custom-read-more');
                
                // Προστασία: Αν πατήθηκε το "Πίσω" και το άρθρο ταυτίζεται με το τρέχον ενεργό URL, ΜΗΝ το κλείσεις!
                if (isPopState && btn && btn.dataset.url && btn.dataset.url.split('#')[0] === window.location.href.split('#')[0]) return;
                
              // [ΝΕΟ] Αν είναι τοπικό άρθρο Firebase, έκλεισέ το αθόρυβα
                if (wrapper.classList.contains('local-content-wrapper')) {
                    unmountYoutubeBoxes(wrapper);
                    wrapper.style.display = 'none';
                    wrapper.classList.remove('is-open');
                    if (btn) btn.innerHTML = CONFIG.LABELS.READ_MORE;
                    if (post) post.classList.remove('is-expanded');
                } else {
                    ArticleEngine.close(post, btn, isPopState);
                }
            });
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
                        if (div.dataset.justVoted) return;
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
                
              const readMoreBtn = target.querySelector('.custom-read-more');
                if (readMoreBtn) {
                    target.insertBefore(div, readMoreBtn);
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

      static scrollToHashPost() {
            if (!window.location.hash.startsWith('#fb-post-')) return false;
            const targetEl = document.getElementById(window.location.hash.slice(1));
            if (!targetEl) return false;
            this._hashScrolled = true;
            setTimeout(() => {
                targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                setTimeout(() => {
                    const r = targetEl.getBoundingClientRect();
                    if (Math.abs(r.top) > 120) targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 450);
            }, 80);
            return true;
        }

       static init() {
            if (window.location.pathname.match(/\/\d{4}\/\d{2}\/.*\.html/) || window.location.pathname.match(/\/p\/.*\.html/)) return;
            this.fetchAndInject();
            window.addEventListener('hashchange', () => {
                if (!window.location.hash.startsWith('#fb-post-')) return;
                this._hashScrolled = false;
                if (this.cachedPosts.length > 0) this.placePostsChronologically();
                this.scrollToHashPost();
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
            const isHomePage = window.location.pathname === '/' || window.location.pathname === '';
            const wantedHashId = window.location.hash.startsWith('#fb-post-') ? window.location.hash.slice(1) : '';
            let hasNewInsertions = false;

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

              const inlineImgUrl = (fbPost.imageUrl && fbPost.imageUrl.includes('/upload/'))
                    ? fbPost.imageUrl.replace(/\/upload\/(?:c_limit,w_\d+,f_auto,q_auto\/)?/, `/upload/c_limit,${window.innerWidth <= 768 ? (_isLowMemMedia ? 'w_800' : 'w_960') : 'w_1080'},f_auto,q_auto/`)
                    : fbPost.imageUrl;
                const imgHtml = fbPost.imageUrl ? `<a href="${fbPost.imageUrl}" class="parent-post-img"><img src="${inlineImgUrl}" data-src="${inlineImgUrl}" loading="lazy" decoding="async" style="max-width: 100%; border-radius: 8px; margin: 15px auto; display: block; box-shadow: 0 4px 10px rgba(0,0,0,0.1); cursor: zoom-in;"></a>` : '';

            const ytInfo = fbPost.youtubeUrl ? parseYtEmbedUrl(fbPost.youtubeUrl) : null;
                const ytHtml = ytInfo ? buildLiteYtBoxHtml(ytInfo, fbPost.title) : '';

                let safeContent = fbPost.content ? String(fbPost.content).replace(/<o:p>.*?<\/o:p>/g, '') : "";
                if (!/<[a-z][\s\S]*>/i.test(safeContent)) {
                    safeContent = safeContent.replace(/\n/g, '<br>');
                }

                if (safeContent.includes('<li>')) {
                    safeContent = safeContent
                        .replace(/(<li>[\s\S]*?<\/li>)/gi, '<ul class="parent-post-list">$1</ul>')
                        .replace(/<\/ul>\s*(?:<br\s*\/?>\s*)*<ul[^>]*>/gi, '')
                        .replace(/(?:<br\s*\/?>\s*)+(<ul\b)/gi, '$1')
                        .replace(/(<\/ul>)(?:\s*<br\s*\/?>)+/gi, '$1');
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
                        return `<a href="${fullHref}" target="_blank" rel="noopener noreferrer" style="color: #1e6cff; text-decoration: underline;">${cleanUrl}</a>${trail}`;
                    }
                );

                let firstPart = safeContent, secondPart = "", hasMore = false;
                if (safeContent.includes('[READ_MORE]')) {
                    hasMore = true;
                    const parts = safeContent.split('[READ_MORE]');
                    firstPart = parts[0].trim();
                    secondPart = parts.slice(1).join('').trim();
                }

                const fbEl = document.createElement('div');
                fbEl.className = 'date-outer fb-injected';
                fbEl.id = domId;

                fbEl.innerHTML = `
                  <h2 class="date-header"><span>${dateStr}</span></h2>
                  <div class="date-posts">
                    <div class="post-outer parent-post article-processed" data-firebase-id="${fbPost.id}">
                      <div class="post hentry uncustomized-post-template" style="border-left: 5px solid #1e6cff !important; padding: 20px; background: rgba(30,108,255,0.02); border-radius: 12px; box-shadow: 0 5px 15px rgba(0,0,0,0.05); margin-bottom: 25px; animation: fadeUpModern 0.6s ease forwards;">
                        <h3 class="post-title entry-title" style="margin-bottom: 10px;">
                          <span style="color: #1e6cff !important; font-weight:bold;">👨‍👩‍👧‍👦 ${this.escapeHTML(fbPost.title)}</span>
                        </h3>
                        <div class="post-header" style="margin-bottom: 10px;">
                          <div class="post-header-line-1" style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px;">
                              <span class="post-author" style="color: #555; font-weight: bold; font-size: 13px;">Από: ${this.escapeHTML(fbPost.author)}</span>
                              <span class="post-labels">
                                <span style="background: rgba(30,108,255,0.1); color: #1e6cff; padding: 4px 10px; border-radius: 12px; font-size: 12px; font-weight: bold; display: inline-block;">Η Φωνή σου!</span>
                              </span>
                          </div>
                        </div>
                     <div class="post-body entry-content summary-wrapper" style="margin-top: 15px; font-size: 110%; line-height: 1.5;">
                            ${imgHtml}
                            ${ytHtml}
                            <!-- ΔΙΟΡΘΩΣΗ 2: Αλλαγή από <p> σε <div> και αφαίρεση του white-space: pre-wrap -->
                            <!-- [ΝΕΟ 3] Προστέθηκε word-break για να μη "σπάνε" την οθόνη του κινητού τα μεγάλα links! -->
                            <div style="margin:0; word-break: break-word; overflow-wrap: anywhere;">${firstPart}</div>
                            ${hasMore ? `
                            <div class="fetched-content-wrapper local-content-wrapper" style="display:none;">
                                <div class="fetched-content-inner">
                                    <div class="scrollable-article-area">
                                        <!-- ΔΙΟΡΘΩΣΗ 3: Αφαίρεση του pre-wrap και από το δεύτερο μέρος -->
                                        <div style="margin-top: 15px; padding-top: 15px; border-top: 1px dashed #ddd; word-break: break-word; overflow-wrap: anywhere;">${secondPart}</div>
                                    </div>
                                </div>
                            </div>
                       <!-- Το 'local-read-more' ενημερώνει το σύστημα να μην ψάξει για Fetch URL -->
                            <div class="custom-read-more local-read-more">${CONFIG.LABELS.READ_MORE}</div>
                            ` : ''}
                        </div>
                        <div class="parent-post-share" data-fbid="${fbPost.id}" data-fbtitle="${this.escapeHTML(fbPost.title || 'Η Φωνή σου!')}">
                          <button type="button" class="pps-btn pps-viber" data-pshare="viber" title="Αποστολή στο Viber">💜 Viber</button>
                          <button type="button" class="pps-btn pps-share" data-pshare="share" title="Κοινοποίηση συνδέσμου">📤 Κοινοποίηση</button>
                        </div>
                        <div style="clear: both;"></div>
                      </div>
                    </div>
                  </div>
                `;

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
                hasNewInsertions = true;
            });

       // Αν μπήκαν νέα άρθρα Firebase, βάζουμε Emojis & καθαρίζουμε τυχόν διπλές ημερομηνίες!
            if (hasNewInsertions) {
                FeedbackEngine.scan();
                window._dedupeBlogDateHeaders?.(blogContainer);
                if (!this._hashScrolled && window.location.hash.startsWith('#fb-post-')) {
                    const targetEl = document.getElementById(window.location.hash.slice(1));
                    if (targetEl) {
                        this._hashScrolled = true;
                        setTimeout(() => {
                            targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            setTimeout(() => {
                                const r = targetEl.getBoundingClientRect();
                                if (Math.abs(r.top) > 120) targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }, 450);
                        }, 120);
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
                .trim();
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
  const PostRamParker = (() => {
        const PARK_GIF = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
        let obs = null;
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

       const restorePostImages = (root, forceUnlock = false) => {
            if (root._parkTimer) { clearTimeout(root._parkTimer); root._parkTimer = null; }
            root.querySelectorAll?.('img[data-parked-src]').forEach(img => {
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
            });
        };

        const parkPostImages = (post) => {
            post._parkTimer = null;
            if (trackedCount <= 8 || window._isNavLeaving?.()) return;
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

                post.querySelectorAll('.post-body img, .entry-content img, .mobile-index-thumbnail img').forEach(img => {
                    if (img.dataset.parkedSrc || !img.complete || img.naturalWidth < 64) return;
                    if (img.closest('.yt-lite-player, #premium-lib-container, .pieria-mini-lib-widget, #school-album')) return;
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
                });
            });
        };

        const ensureObserver = () => {
            if (obs || !('IntersectionObserver' in window)) return;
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

         window.addEventListener('beforeprint', () => restorePostImages(document, true));
            window.addEventListener('resize', Utils.debounce(() => {
                const nw = window.innerWidth || 0;
                if (Math.abs(nw - lastVw) > 24) {
                    lastVw = nw;
                    restorePostImages(document, true);
                }
            }, 250), { passive: true });
        };

        return {
            scan: (roots = null) => {
                if (window.location.pathname.endsWith('.html')) return;
                ensureObserver();
                if (!obs) return;
                Utils.getTopArticles(roots).forEach(post => {
                    if (post.dataset.ramWatched === '1') return;
                    post.dataset.ramWatched = '1';
                    trackedCount++;
                    obs.observe(post);
                });
            }
        };
  })();

  const AppController = {
        init: () => {
            // Αρχική Σάρωση
            ArticleEngine.scan();  // 1ο: Απομονώνει πρώτα την καθαρή περίληψη
            FeedbackEngine.scan();
            PostRamParker.scan();
            window._dedupeBlogDateHeaders();
            
         // [ΝΕΟ] Εκκίνηση της μηχανής για τα άρθρα γονέων!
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
                ArticleEngine._pushedArtHistory = Boolean(e.state && e.state.art);
                ArticleEngine.closeAllOpened(e);
                
                // ΔΙΟΡΘΩΣΗ: Άνοιγμα ξανά του άρθρου αν ο χρήστης πατήσει το πλήκτρο "Πίσω"
                if (e.state && e.state.art) {
                    const btn = document.querySelector(`.custom-read-more[data-url="${e.state.art}"]`);
                    if (btn) {
                        const wrapper = btn.closest(CONFIG.SELECTORS.ARTICLE_CONTAINER).querySelector('.fetched-content-wrapper');
                        if (!wrapper || !wrapper.classList.contains('is-open')) ArticleEngine.handleInteraction(btn);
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
                    }
                });
            });
            // ------------------------------------------------
        },

       setupGlobalDelegation: () => {
            const liveFetchedWrappers = document.getElementsByClassName('fetched-content-wrapper');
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

          // 1β. Click σε Κοινοποίηση / Viber ανάρτησης «Η Φωνή σου!»
                const pShareBtn = e.target.closest('.pps-btn[data-pshare]');
                if (pShareBtn) {
                    e.preventDefault(); e.stopPropagation();
                    if (navigator.vibrate) navigator.vibrate(10);
                    const wrap = pShareBtn.closest('.parent-post-share');
                    const fbId = wrap?.dataset.fbid || '';
                    const fbTitle = wrap?.dataset.fbtitle || 'Η Φωνή σου!';
                    const shareUrl = `${window.location.origin}/#fb-post-${fbId}`;

                    if (pShareBtn.dataset.pshare === 'viber') {
                        window.location.href = `viber://forward?text=${encodeURIComponent(`👨‍👩‍👧‍👦 ${fbTitle} - ${shareUrl}`)}`;
                        return;
                    }
                    const copyFallback = () => {
                        navigator.clipboard?.writeText(shareUrl).then(() => {
                            const orig = pShareBtn.textContent;
                            pShareBtn.textContent = '✅ Αντιγράφηκε!';
                            setTimeout(() => { pShareBtn.textContent = orig; }, 1600);
                        }).catch(() => {});
                    };
                if (navigator.share && !/FBAN|FBAV|Instagram|Viber/i.test(navigator.userAgent)) {
                        navigator.share({ title: `👨‍👩‍👧‍👦 ${fbTitle}`, url: shareUrl }).catch(err => {
                            if (err?.name !== 'AbortError') copyFallback();
                        });
                    } else {
                        copyFallback();
                    }
                    return;
                }

                // 1γ. Click σε Κοινοποίηση / Viber ανάρτησης Κινητού (#modern-mobile-share)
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

                    if (mode === 'viber') {
                        window.location.href = `viber://forward?text=${encodeURIComponent((postTitle ? postTitle + ' - ' : '') + cleanUrl)}`;
                        return;
                    }

                    const showCopiedState = () => {
                        clearTimeout(mobShareEl._cpTimer);
                        if (!mobShareEl.dataset.origLabel) mobShareEl.dataset.origLabel = mobShareEl.textContent.trim();
                        mobShareEl.textContent = '✅ Αντιγράφηκε!';
                        mobShareEl.classList.add('is-copied');
                        mobShareEl._cpTimer = setTimeout(() => {
                            mobShareEl.textContent = mobShareEl.dataset.origLabel || '📤 Κοινοποίηση';
                            mobShareEl.classList.remove('is-copied');
                        }, 1800);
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

                    const copyUrlSafe = () => {
                        if (copySyncFallback()) {
                            navigator.clipboard?.writeText?.(cleanUrl).catch(() => {});
                            showCopiedState();
                        } else if (navigator.clipboard && window.isSecureContext) {
                            navigator.clipboard.writeText(cleanUrl).then(showCopiedState).catch(() => {
                                window.prompt('Αντιγράψτε τον σύνδεσμο:', cleanUrl);
                            });
                        } else {
                            window.prompt('Αντιγράψτε τον σύνδεσμο:', cleanUrl);
                        }
                    };

                    const isRestrictedWebView = /FBAN|FBAV|Instagram|Viber/i.test(navigator.userAgent);
                    if (navigator.share && !isRestrictedWebView) {
                        navigator.share({ title: postTitle, url: cleanUrl }).catch(err => {
                            if (err?.name !== 'AbortError') copyUrlSafe();
                        });
                    } else {
                        copyUrlSafe();
                    }
                    return;
                }

             // 2. Click σε Read More Button
                const readMoreBtn = e.target.closest('.custom-read-more');
                if (readMoreBtn) {
                    e.preventDefault(); e.stopPropagation();
                    
                   // Κλείσιμο των υπόλοιπων ανοιχτών άρθρων για εξοικονόμηση μνήμης (RAM) στο κινητό!
                    document.querySelectorAll('.fetched-content-wrapper.is-open').forEach(wrapper => {
                        const post = wrapper.closest(CONFIG.SELECTORS.ARTICLE_CONTAINER);
                        if (post && !post.contains(readMoreBtn)) { 
                          if (wrapper.classList.contains('local-content-wrapper')) {
                                unmountYoutubeBoxes(wrapper);
                                wrapper.style.display = 'none';
                                wrapper.classList.remove('is-open');
                                const pb = post.querySelector('.custom-read-more');
                                if (pb) pb.innerHTML = CONFIG.LABELS.READ_MORE;
                                post.classList.remove('is-expanded');
                          } else {
                                ArticleEngine.close(post, post.querySelector('.custom-read-more'), !readMoreBtn.classList.contains('local-read-more'));
                            }
                        }
                    });
                    
                    // [ΝΕΟ] Αν είναι τοπικό άρθρο Firebase (των γονέων), ανοιγοκλείνει ακαριαία χωρίς Fetch!
                    if (readMoreBtn.classList.contains('local-read-more')) {
                        const post = readMoreBtn.closest(CONFIG.SELECTORS.ARTICLE_CONTAINER);
                        const wrapper = post.querySelector('.local-content-wrapper');
                        
                        if (wrapper.classList.contains('is-open')) {
                            unmountYoutubeBoxes(wrapper);
                            wrapper.style.display = 'none';
                            wrapper.classList.remove('is-open');
                            readMoreBtn.innerHTML = CONFIG.LABELS.READ_MORE;
                            post.classList.remove('is-expanded');
                        } else {
                            wrapper.style.display = 'block';
                            wrapper.classList.add('is-open');
                            readMoreBtn.innerHTML = CONFIG.LABELS.CLOSE;
                            post.classList.add('is-expanded');
                            wrapper.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                        }
                        return;
                    }

                    ArticleEngine.handleInteraction(readMoreBtn);
                    return;
                }

            // 3. Click σε εικόνα/βίντεο (Lightbox)
                const lightboxImg = e.target.closest('.fetched-content-wrapper img, .post-body img, .entry-content img');
                if (lightboxImg) {
                    if (lightboxImg.id === 'p-img-preview' || lightboxImg.id === 'modal-img' || lightboxImg.closest('#p-drop-zone, #p-preview-modal, #school-album, #premium-lib-container, .pieria-mini-lib-widget, [data-no-lightbox]')) return;

                    const mobileCardLink = lightboxImg.closest('.mobile-post-outer > a');
                    const rawParentLink = lightboxImg.closest('a');
                    const parentLink = (rawParentLink && rawParentLink !== mobileCardLink) ? rawParentLink : null;

                    // [ΝΕΟ] Επιτρέπουμε στο Lightbox να ανοίγει και τις εικόνες των γονέων (parent-post-img)
                    const isBloggerImage = parentLink && parentLink.href && (parentLink.href.match(/\.(jpe?g|png|gif|webp)(\?.*)?$/i) || parentLink.href.includes('googleusercontent.com/img/') || parentLink.href.includes('bp.blogspot.com/') || parentLink.classList.contains('parent-post-img'));
                    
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
                      const rawH = innerContentLink.getAttribute('href') || '';
                      if (rawH && !rawH.startsWith('#') && !rawH.startsWith('javascript:')) {
                          e.preventDefault();
                          e.stopPropagation();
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

           // 5. Smart Close Άρθρου (Click εκτός ανοιχτού άρθρου — O(1) έξοδος όταν κανένα άρθρο δεν έχει ανοιχτεί)
                if (liveFetchedWrappers.length === 0) return;
                const openWrappers = document.querySelectorAll('.fetched-content-wrapper.is-open');
                if (openWrappers.length > 0) {
                    // Ελέγχουμε αν το κλικ έγινε ΜΕΣΑ σε ΟΠΟΙΟΔΗΠΟΤΕ από τα ανοιχτά άρθρα
                    const clickedInsideAny = Array.from(openWrappers).some(wrapper => {
                        const currentPost = wrapper.closest(CONFIG.SELECTORS.ARTICLE_CONTAINER);
                        return currentPost && currentPost.contains(e.target);
                    });
                // Διατήρηση State: Αποτροπή κλεισίματος αν το κλικ γίνει σε πλαϊνή στήλη, Widget ή Slider!
                    const isOutsideWidget = e.target.closest('aside, .sidebar, .widget, .slider');
                    if (!clickedInsideAny && !isOutsideWidget) {
                        ArticleEngine.closeAllOpened();
                    }
                }
            });
        }
    };

 // Boot App
    const bootArticles = () => {
        const isHome = window.location.pathname === '/' || window.location.pathname === '';
        const blogEl = document.getElementById('Blog1');
        if (isHome && window.innerWidth <= 768 && blogEl && !document.body?.classList.contains('mob-gadgets-hidden') && !window.location.hash.startsWith('#fb-post-')) {
            let booted = false;
            const runOnce = () => {
                if (booted) return;
                booted = true;
                AppController.init();
            };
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
  'use strict';
  //vivliothikikid
const initPieriaWidget = () => {
  const widgets = document.querySelectorAll('.pieria-mini-lib-widget');
  if (!widgets.length || window.pieriaMiniLibLoaded) return;
  window.pieriaMiniLibLoaded = true;

  const MOTHER_PAGE = "https://dimperist.blogspot.com/p/blog-page_22.html";
  const errorImg = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIHZpZXdCb3g9IjAgMCAxMDAgMTAwIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZTJlOGYwIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjEwIiBmaWxsPSIjOTRhM2I4IiBkb21pbmFudC1iYXNlbGluZT0ibWlkZGxlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj7Oks65zrLOu86vzr88L3RleHQ+PC9zdmc+";

  let started = false;
  const bootMiniLib = () => {
    if (started) return;
    started = true;

    SharedBlogData.getBooksJson()
    .then(data => {
      if (!Array.isArray(data)) throw new Error("Τα δεδομένα δεν είναι μορφής Array");

    // 1. Καθαρισμός κενών εγγραφών και γρήγορο ανακάτεμα Fisher-Yates
      const shuffledBooks = data.filter(book => book && book.title && book.book_url);
      for (let i = shuffledBooks.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffledBooks[i], shuffledBooks[j]] = [shuffledBooks[j], shuffledBooks[i]];
      }

    // 2. Εποχιακή Προτεραιότητα & Αυτόματο Εποχιακό Σήμα Εξωφύλλου
      const now = new Date();
      const month = now.getMonth() + 1;
      const day = now.getDate();
      let seasonalKeywords = [];
      let seasonalBadgeLabel = "";

   if ((month === 11 && day >= 18) || month === 12 || (month === 1 && day <= 7)) {
        seasonalBadgeLabel = "🎄 Γιορτινό";
        seasonalKeywords = ['χριστουγενν', 'βασιλη', 'πρωτοχρονι', 'καλαντ', 'φατν', 'βηθλεεμ',
          'τρεισ μαγοι', 'αγγελακ', 'καμπανακ', 'γιορτιν', 'ξωτικ',
          'ταρανδ', 'ρουντολφ', 'καρυοθραυστ', 'καλικαντζαρ', 'σκρουτζ',
          'φρικαντελ', 'χιονανθρωπ', 'στολιδ', 'ελατ', 'μελομακαρον',
          'κουραμπιε', 'βασιλοπιτ', 'χιον', 'χειμων', 'παγωμεν', 'πολικ', 'σπηλια', 'βουνοπλαγια', 'τζακι'];
      } else if ((month === 3 && day >= 26) || month === 4 || (month === 5 && day <= 12)) {
        seasonalBadgeLabel = "🐣 Πασχαλινό";
        seasonalKeywords = ['πασχ', 'αναστασ', 'λαμπαδ', 'λαζαρ', 'μεγαλη εβδομαδ', 'επιταφι',
          'τσουρεκ', 'αυγο', 'αυγα', 'αβγο', 'αβγα', 'βαμμεν', 'κουνελ',
          'λαγοσ', 'λαγουδ', 'κοτοπουλ', 'κοτουλ', 'χελιδον', 'πεταλουδ',
          'μελισσ', 'πασχαλιτσ', 'ανοιξ', 'πρωτομαγι', 'λουλουδ', 'ανθισμ', 'στεφαν'];
      } else if (month >= 6 && month <= 8) {
        seasonalBadgeLabel = "☀️ Καλοκαιρινό";
        seasonalKeywords = ['καλοκαιρ', 'διακοπ', 'κατασκηνωσ', 'παγωτ', 'καρπουζ', 'ηλιοσ',
          'ιουνι', 'ιουλι', 'αυγουστ', 'θαλασσ', 'παραλι', 'κολυμπ',
          'βουτι', 'αμμουδ', 'αμμοσ', 'κοχυλ', 'κυμα', 'βυθ', 'ωκεαν',
          'γοργον', 'πειρατ', 'καραβ', 'πλοι', 'βαρκ', 'ναυτ', 'καπεταν',
          'φαροσ', 'δελφιν', 'φαλαιν', 'καρχαρι', 'χταποδ', 'καβουρ',
          'αστεριασ', 'ιπποκαμπ', 'ψαρι', 'ψαρακ', 'γλαροσ'];
      }

      if (seasonalKeywords.length > 0) {
        const cleanText = str => String(str || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ς/g, "σ");
        const scoreSeasonal = (book) => {
          if (typeof book._seas === "number") return book._seas;
          const normalizedTitle = book._norm || (book._norm = cleanText(book.title));
          const words = book._words || (book._words = normalizedTitle.split(/[^a-zα-ω0-9]+/).filter(Boolean));
          book._seas = seasonalKeywords.some(kw => {
            if (kw.includes(' ')) return normalizedTitle.includes(kw);
            if (kw === 'ελατ') return words.some(w => w.startsWith('ελατο') || w.startsWith('ελατα'));
            if (kw === 'ανοιξ') return words.some(w => w.startsWith('ανοιξη') || w.startsWith('ανοιξιατ'));
            return words.some(w => w.startsWith(kw));
          }) ? 1 : 0;
          return book._seas;
        };
        shuffledBooks.forEach(scoreSeasonal);
        shuffledBooks.sort((a, b) => b._seas - a._seas);
      }

    refreshLibSavedState();
      bindGlobalLibStorageSync();
      const widgets = document.querySelectorAll('.pieria-mini-lib-widget');
      widgets.forEach(widget => initMiniWidget(widget, shuffledBooks, seasonalBadgeLabel));
    })
  .catch(err => {
      console.error("Σφάλμα Mini Widget:", err);
      document.querySelectorAll('.mini-lib-scroll-area').forEach(area => {
        area.innerHTML = '<div class="mini-lib-empty">⚠️ Σφάλμα δικτύου. Ελέγξτε τη σύνδεσή σας.</div>';
      });
    });
  };

observeNearStable(Array.from(widgets), bootMiniLib, "350px");

const createSlug = (text) => String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}0-9]+/gu, '-').replace(/(^-|-$)+/g, '');
const cleanStem = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ς/g, "σ");

const FAV_STORAGE_KEYS = ["lib-favorites", "lib_favorites", "pieria_lib_favs"];
const READ_STORAGE_KEYS = ["lib-read", "lib_read", "pieria_lib_read"];
let _favTokens = new Set();
let _readTokens = new Set();
let _savedStateSig = "";
let _storageSyncBound = false;
const _miniSyncCbs = new Set();

const parseBookTokenSet = (keys) => {
  const out = new Set();
  const addVal = (v) => {
    const s = String(v || "").trim();
    if (!s) return;
    out.add(s);
    const sl = createSlug(s);
    if (sl) out.add(sl);
  };
  for (let k = 0; k < keys.length; k++) {
    try {
      const raw = localStorage.getItem(keys[k]);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (let i = 0; i < parsed.length; i++) {
          const it = parsed[i];
          if (typeof it === "string" || typeof it === "number") addVal(it);
          else if (it && typeof it === "object") {
            if (it.book_url) addVal(it.book_url);
            if (it.url) addVal(it.url);
            if (it.title) addVal(it.title);
            if (it.slug) addVal(it.slug);
            if (it.id) addVal(it.id);
          }
        }
      } else if (parsed && typeof parsed === "object") {
        Object.keys(parsed).forEach(p => { if (parsed[p]) addVal(p); });
      }
    } catch (e) {}
  }
  return out;
};

const refreshLibSavedState = () => {
  _favTokens = parseBookTokenSet(FAV_STORAGE_KEYS);
  _readTokens = parseBookTokenSet(READ_STORAGE_KEYS);
  const nextSig = `${_favTokens.size}|${Array.from(_favTokens).join(",")}|${_readTokens.size}|${Array.from(_readTokens).join(",")}`;
  const changed = nextSig !== _savedStateSig;
  _savedStateSig = nextSig;
  return changed;
};

const isBookMarked = (book, tokenSet) => {
  if (!tokenSet.size || !book) return false;
  const slug = book._slug || (book._slug = createSlug(book.title));
  return Boolean(
    (book.book_url && tokenSet.has(book.book_url)) ||
    (book.title && tokenSet.has(book.title)) ||
    (slug && tokenSet.has(slug))
  );
};

const bindGlobalLibStorageSync = () => {
  if (_storageSyncBound) return;
  _storageSyncBound = true;
  const checkAndNotify = () => {
    if (refreshLibSavedState()) _miniSyncCbs.forEach(fn => fn());
  };
  window.addEventListener("storage", (e) => {
    if (!e.key || FAV_STORAGE_KEYS.includes(e.key) || READ_STORAGE_KEYS.includes(e.key)) checkAndNotify();
  });
  window.addEventListener("pageshow", (e) => { if (e.persisted) checkAndNotify(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) checkAndNotify(); });
};

const RAW_CATEGORIES = {
  animals: [
    'ζωο', 'ζωα', 'ζωακ', 'κατοικιδι', 'φαρμ', 'ζουγκλ', 'σκυλ', 'κουταβ', 'γατ', 'ψιψιν',
    'ποντικ', 'αρουραι', 'χαμστερ', 'κουνελ', 'λαγο', 'λαγου', 'χελων', 'νεροχελων', 'σκαντζοχοιρ',
    'σκιουρ', 'ασβοσ', 'ασβου', 'καστορ', 'νυφιτσ', 'τυφλοποντικ', 'νυχτεριδ', 'αρκουδ', 'λυκο',
    'λυκακ', 'λυκαιν', 'αλεπ', 'ελαφ', 'ζαρκαδ', 'αγριογουρουν', 'αλογ', 'πουλαρ', 'πονυ',
    'γαιδαρ', 'γαιδουρ', 'μουλαρ', 'αγελαδ', 'μοσχαρ', 'ταυρ', 'προβατ', 'αρνι', 'αρνακ',
    'κατσικ', 'εριφ', 'γουρουν', 'χοιρ', 'λιονταρ', 'λεοντ', 'τιγρ', 'πανθηρ', 'τσιταχ',
    'ελεφαντ', 'ελμερ', 'καμηλοπαρδαλ', 'ζεβρ', 'ιπποποταμ', 'ρινοκερ', 'μαιμου', 'πιθηκ',
    'γοριλ', 'χιμπατζ', 'κοαλ', 'καγκουρ', 'βραδυποδ', 'καμηλ', 'φωκι',
    'πιγκουιν', 'ταρανδ', 'δελφιν', 'φαλαιν', 'καρχαρι', 'χταποδ', 'καλαμαρ', 'σουπι', 'καβουρ',
    'αστακ', 'γαριδ', 'αστεριασ', 'αχιν', 'ιπποκαμπ', 'μεδουσ', 'σαλιγκαρ', 'βατραχ', 'γυριν',
    'φιδ', 'σαυρ', 'ιγκουαν', 'χαμαιλεοντ', 'κροκοδειλ', 'δεινοσαυρ', 'πουλι', 'πουλακ', 'πτην',
    'χελιδον', 'αηδον', 'σπουργιτ', 'κουκουβαγι', 'μπουφο', 'πελαργ', 'γλαρ', 'κυκν', 'αλκυον',
    'παπι', 'παπακ', 'χηνα', 'χηνεσ', 'χηνο', 'κοτα', 'κοτεσ', 'κοτο', 'κοτουλ', 'κοκορ', 'πετειν', 'γαλοπουλ',
    'παγων', 'παπαγαλ', 'αετο', 'αετι', 'γερακ', 'περιστερ', 'τρυγον', 'κορακ', 'καρακαξ',
    'φλαμινγκ', 'στρουθοκαμηλ', 'τρυποκαρυδ', 'κοκκινολαιμ', 'καναριν', 'ψαρι', 'ψαρακ', 'ψαρια',
    'χρυσοψαρ', 'τριγωνοψαρ', 'ψαροσουπ', 'εντομ', 'μελισσ', 'σφηκ', 'πεταλουδ', 'καμπι',
    'πασχαλιτσ', 'μυρμηγκ', 'τζιτζικ', 'ακριδ', 'αραχν', 'πυγολαμπιδ', 'λιβελουλ', 'κουνουπ',
    'μυγα', 'μυγεσ', 'μυγου', 'σκαθαρι', 'σκουληκ'
  ],
  fairytales: [
    'παραμυθ', 'μαγεμ', 'μαγικ', 'μαγει', 'μαγοσ', 'μαγου', 'μαγοι', 'μαγισσ', 'φρικαντελ',
    'ξορκ', 'ραβδ', 'βασιλια', 'βασιλο', 'βασιλει', 'βασιλισσ', 'πριγκιπ', 'καστρ', 'παλατ',
    'κορων', 'θρον', 'ιπποτ', 'σπαθ', 'δρακ', 'νεραιδ', 'ξωτικ', 'νανο', 'νανακ', 'γιγαντ',
    'τερασ', 'τερατ', 'τρολ', 'μονοκερ', 'γοργον', 'πειρατ', 'θησαυρ', 'λυχνο', 'τζινι',
    'ιπταμεν', 'καθρεφτ', 'κοκκινοσκουφιτσ', 'σταχτοπουτ', 'χιονατ', 'ραπουνζελ', 'πινοκι',
    'κοντορεβιθουλ', 'κοιμωμεν', 'ασχημοπαπ', 'παπουτσωμεν', 'μολυβενι', 'καρυοθραυστ',
    'χανσελ', 'γκρετελ', 'αλαντιν', 'πιτερ', 'πητερ', 'ντενεκεδουπολ', 'μυθο', 'μυθολογ',
    'αισωπ', 'ηρακλ', 'οδυσσε', 'θησε', 'ικαρ', 'δαιδαλ'
  ],
  emotions: [
    'συναισθημ', 'αισθαν', 'νιωθ', 'ψυχη', 'αγαπ', 'καρδι', 'αγκαλ', 'φιλια', 'φιλοσ', 'φιλη',
    'φιλοι', 'φιλεσ', 'φιλαρακ', 'παρεα', 'μοναξ', 'μονοσ', 'μονη', 'χαρα', 'χαρουμ', 'χαμογελ',
    'γελι', 'γελα', 'ευτυχ', 'αισιοδοξ', 'λυπη', 'λυπημ', 'δακρ', 'κλαι', 'στεναχωρ', 'απωλει',
    'θυμο', 'θυμω', 'οργη', 'νευρ', 'τσακωμ', 'καβγα', 'φοβο', 'φοβα', 'φοβιτσ', 'τρομα',
    'τρομο', 'σκοταδ', 'εφιαλτ', 'αγχο', 'ανησυχ', 'ντροπ', 'ντρεπ', 'ζηλι', 'ζηλευ', 'εγωισμ',
    'πεισμα', 'υπομον', 'επιμον', 'θαρρο', 'γενναι', 'τολμ', 'αυτοπεποιθησ', 'ονειρ', 'ελπιδ',
    'ευχη', 'ευχεσ', 'καλοσυν', 'ευγενει', 'ευγενικ', 'συγγνωμ', 'συγχωρ', 'ευχαριστ', 'μοιραζ',
    'προσφορ', 'γενναιοδωρ', 'βοηθ', 'αλληλεγγυ', 'συνεργασ', 'σεβασμ', 'διαφορετικ', 'μοναδικ',
    'αποδοχ', 'συμπεριληψ', 'αναπηρ', 'ειρην', 'πολεμ', 'αληθει', 'ψεμα', 'ψεμ', 'ειλικριν',
    'εκφοβισμ', 'μπουλινγκ', 'bullying', 'δικαιοσυν', 'ελευθερ', 'ενσυναισθησ', 'ευγνωμοσυν'
  ],
  nature: [
    'φυση', 'φυσε', 'περιβαλλον', 'οικολογ', 'ανακυκλωσ', 'ρυπανσ', 'κλιμα', 'πλανητ', 'υδρογει',
    'δασο', 'δαση', 'δασακ', 'δεντρ', 'πευκ', 'ελατο', 'ελατα', 'βελανιδ', 'ελια', 'ελιεσ', 'αμυγδαλ',
    'μηλι', 'κερασι', 'κερασια', 'φυλλ', 'κλαδ', 'ριζα', 'ριζεσ', 'σπορο', 'σπορακ', 'φυτο', 'φυτα',
    'λουλουδ', 'ανθο', 'ανθη', 'ανθισ', 'τριανταφυλλ', 'μαργαριτ', 'ηλιοτροπ', 'παπαρουν',
    'τουλιπ', 'γιασεμ', 'κηπο', 'λιβαδ', 'αγρο', 'χωραφ', 'βουν', 'κορυφ', 'φαραγγ', 'σπηλι',
    'ποταμ', 'λιμν', 'καταρρακτ', 'πηγη', 'ρυακ', 'πετρα', 'πετρεσ', 'βραχ', 'χωμα', 'θαλασσ', 'ωκεαν',
    'κυμα', 'ακρογιαλ', 'παραλι', 'αμμουδ', 'αμμο', 'νησι', 'νησακ', 'βυθο', 'κοχυλ', 'κοραλλ',
    'φαροσ', 'φαρου', 'ουραν', 'ηλιο', 'ηλιε', 'ηλιαχτ', 'φεγγαρ', 'σελην', 'αστερ', 'αστρο',
    'αστρα', 'αστερισμ', 'διαστημ', 'γαλαξι', 'κομητ', 'αστροναυτ', 'πυραυλ', 'συννεφ', 'βροχ',
    'σταγον', 'νερο', 'νερα', 'νερακ', 'ανεμο', 'αερα', 'αερακ', 'αυρα', 'καταιγιδ', 'αστραπ',
    'κεραυν', 'χιον', 'χιονο', 'παγο', 'παγωμ', 'ομιχλ', 'εποχ', 'ανοιξη', 'ανοιξιατ', 'καλοκαιρ', 'φθινοπωρ', 'χειμων'
  ],
  school: [
    'σχολει', 'σχολικ', 'νηπιαγωγει', 'νηπιαγωγ', 'ταξη', 'ταξε', 'θρανι', 'μαθητ', 'μαθημ',
    'δασκαλ', 'διευθυντ', 'προαυλι', 'διαλειμμ', 'τσαντ', 'κασετιν', 'μολυβ', 'μαρκαδορ',
    'πινελ', 'μπογι', 'τετραδι', 'σβυστρ', 'γομα', 'γομεσ', 'πινακ', 'κιμωλι', 'βιβλι',
    'βιβλιοθηκ', 'αναγνωσ', 'διαβαζ', 'γραμμ', 'αλφαβητ', 'λεξη', 'λεξε', 'λεξουλ', 'αριθμ',
    'μετρα', 'μετρημ', 'μαθηματικ', 'χρωμ', 'σχημ', 'μουσικ', 'τραγουδ', 'ζωγραφ', 'εκδρομ',
    'γυμναστ', 'παιχνιδ', 'μπαλ', 'κουκλ', 'ποδηλατ', 'οικογενει', 'σπιτ', 'σπιτακ', 'μαμα',
    'μητερ', 'μπαμπ', 'πατερ', 'γονει', 'παππου', 'γιαγι', 'αδελφ', 'αδερφ', 'διδυμ', 'ξαδελφ',
    'ξαδερφ', 'θειοσ', 'θεια', 'μωρ', 'παιδ', 'αγορ', 'κοριτσ', 'γενεθλι', 'μεγαλων', 'δοντ',
    'δοντακ', 'υπνο', 'καληνυχτ', 'φαγητ', 'λαχανικ', 'φρουτ'
  ]
};

let _catKeywordsCache = null;
const getCategoryKeywords = () => {
  if (!_catKeywordsCache) {
    _catKeywordsCache = Object.fromEntries(
      Object.entries(RAW_CATEGORIES).map(([k, list]) => [k, list.map(cleanStem)])
    );
  }
  return _catKeywordsCache;
};

function initMiniWidget(widget, allBooks, seasonalBadgeLabel = "") {
    const searchInput = widget.querySelector('.mini-lib-search');
    const catBar = widget.querySelector('.mini-lib-cats');
    const grid = widget.querySelector('.mini-lib-grid');
    const scrollArea = widget.querySelector('.mini-lib-scroll-area');
    const loader = widget.querySelector('.mini-lib-loader');
    if (!grid || !scrollArea || !loader) return;

   let activeCategory = 'all';
    let clearBtn = null;
    let favCatBtn = null;
    let readCatBtn = null;
    let diceBtn = null;
    let dicePickedBook = null;
    let lastDiceBook = null;

    const headerEl = widget.querySelector('.mini-lib-header');
    let headActions = headerEl?.querySelector('.mini-head-actions');
    if (headerEl && !headActions) {
      headActions = document.createElement('div');
      headActions.className = 'mini-head-actions';
      favCatBtn = document.createElement('button');
      favCatBtn.type = 'button';
      favCatBtn.className = 'mini-head-pill is-fav-pill';
      favCatBtn.dataset.cat = 'favs';
      favCatBtn.title = 'Αγαπημένα βιβλία';
      favCatBtn.setAttribute('aria-label', 'Αγαπημένα βιβλία');
      favCatBtn.setAttribute('aria-pressed', 'false');

      readCatBtn = document.createElement('button');
      readCatBtn.type = 'button';
      readCatBtn.className = 'mini-head-pill is-read-pill';
      readCatBtn.dataset.cat = 'read';
      readCatBtn.title = 'Διαβασμένα βιβλία';
      readCatBtn.setAttribute('aria-label', 'Διαβασμένα βιβλία');
      readCatBtn.setAttribute('aria-pressed', 'false');

      headActions.append(favCatBtn, readCatBtn);
      headerEl.appendChild(headActions);
    } else if (headActions) {
      favCatBtn = headActions.querySelector('[data-cat="favs"]');
      readCatBtn = headActions.querySelector('[data-cat="read"]');
    }

    const syncActiveCatUI = () => {
      catBar?.querySelectorAll('.mini-cat-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.cat === activeCategory);
      });
      [favCatBtn, readCatBtn].forEach(b => {
        if (!b) return;
        const on = b.dataset.cat === activeCategory;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    };

    const syncPersonalCatLabels = () => {
      if (!favCatBtn && !readCatBtn) return;
      let favCnt = 0, readCnt = 0;
      if (_favTokens.size || _readTokens.size) {
        for (let i = 0; i < allBooks.length; i++) {
          const b = allBooks[i];
          if (isBookMarked(b, _favTokens)) favCnt++;
          if (isBookMarked(b, _readTokens)) readCnt++;
        }
      }
      if (favCatBtn) favCatBtn.textContent = favCnt > 0 ? `❤️ ${favCnt}` : '❤️';
      if (readCatBtn) readCatBtn.textContent = readCnt > 0 ? `✅ ${readCnt}` : '✅';
    };
    syncPersonalCatLabels();

    if (searchInput) {
      searchInput.value = '';
      searchInput.placeholder = `🔍 Αναζήτηση σε ${allBooks.length} βιβλία...`;
      const searchContainer = widget.querySelector('.search-container') || searchInput.parentElement;
      let fieldWrap = searchInput.parentElement?.classList.contains('mini-search-field') ? searchInput.parentElement : null;
      if (!fieldWrap && searchContainer) {
        fieldWrap = document.createElement('div');
        fieldWrap.className = 'mini-search-field';
        searchContainer.insertBefore(fieldWrap, searchInput);
        fieldWrap.appendChild(searchInput);
      }
      const hostWrap = fieldWrap || searchInput.parentElement;
      clearBtn = hostWrap?.querySelector('.mini-search-clear');
      if (!clearBtn && hostWrap) {
        clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'mini-search-clear';
        clearBtn.setAttribute('aria-label', 'Καθαρισμός αναζήτησης');
        clearBtn.title = 'Καθαρισμός';
        clearBtn.hidden = true;
        clearBtn.textContent = '✕';
        searchInput.after(clearBtn);
      }
      diceBtn = searchContainer?.querySelector('.mini-dice-btn');
      if (!diceBtn && searchContainer) {
        diceBtn = document.createElement('button');
        diceBtn.type = 'button';
        diceBtn.className = 'mini-dice-btn';
        diceBtn.title = 'Τυχαίο Παραμύθι';
        diceBtn.setAttribute('aria-label', 'Τυχαίο Παραμύθι');
        diceBtn.innerHTML = '<span class="md-ic" aria-hidden="true">🎲</span>';
        searchContainer.appendChild(diceBtn);
      }
    }

    let prevArrow = null, nextArrow = null;
    let stageEl = scrollArea.parentElement?.classList.contains('mini-shelf-stage') ? scrollArea.parentElement : null;
    if (!stageEl) {
      stageEl = document.createElement('div');
      stageEl.className = 'mini-shelf-stage';
      prevArrow = document.createElement('button');
      prevArrow.type = 'button';
      prevArrow.className = 'mini-shelf-arrow prev';
      prevArrow.setAttribute('aria-label', 'Προηγούμενα βιβλία');
      prevArrow.innerHTML = '&#10094;';
      prevArrow.disabled = true;

      nextArrow = document.createElement('button');
      nextArrow.type = 'button';
      nextArrow.className = 'mini-shelf-arrow next';
      nextArrow.setAttribute('aria-label', 'Επόμενα βιβλία');
      nextArrow.innerHTML = '&#10095;';

      scrollArea.parentNode.insertBefore(stageEl, scrollArea);
      stageEl.append(prevArrow, scrollArea, nextArrow);
    }

    let filteredBooks = [...allBooks];
    const initialShuffled = [...filteredBooks];
    let currentIndex = 0;
    const BATCH_SIZE = 8;
    let isRendering = false;
    let renderTimeout = null;
    let arrowRaf = null;

    const updateCountBar = () => {
      if (!searchInput || searchInput.value.trim().length > 0) return;
      if (dicePickedBook) {
        searchInput.placeholder = `🎲 Πρόταση · Αναζήτηση (${allBooks.length})...`;
        return;
      }
      const total = filteredBooks.length;
      searchInput.placeholder = activeCategory === 'all'
        ? `🔍 Αναζήτηση σε ${allBooks.length} βιβλία...`
        : `🔍 Αναζήτηση (${total} βιβλία)...`;
    };

    const syncShelfArrows = () => {
      arrowRaf = null;
      if (!prevArrow || !nextArrow) return;
      const sl = scrollArea.scrollLeft;
      const maxSl = Math.max(0, scrollArea.scrollWidth - scrollArea.clientWidth);
      prevArrow.disabled = sl <= 6;
      nextArrow.disabled = (maxSl <= 6 || sl >= maxSl - 6) && currentIndex >= filteredBooks.length;
    };

    const scheduleArrowSync = () => {
      if (!prevArrow || arrowRaf) return;
      arrowRaf = window.requestAnimationFrame(syncShelfArrows);
    };
    scrollArea.addEventListener('scroll', scheduleArrowSync, { passive: true });

    const toMiniCoverUrl = (url) => {
      if (!url || typeof url !== 'string' || url.startsWith('data:')) return errorImg;
      if (!/(?:blogger\.googleusercontent\.com|bp\.blogspot\.com)/i.test(url) || /-rw(?:\/|$|\?)/i.test(url)) return url;
      return url
        .replace(/\/(s\d+|w\d+-h\d+)[^\/]*\//, '/s260-rw/')
        .replace(/=(?:s\d+|w\d+-h\d+|w\d+|h\d+)[^\/]*$/, '=s260-rw')
        .replace(/(\/img\/a\/[A-Za-z0-9_-]+)$/, '$1=s260-rw');
    };

    function createCard(book) {
      const safeBook = book || {};
      const a = document.createElement('a');
      const safeTitle = safeBook.title || "Χωρίς Τίτλο";
      const slug = safeBook._slug || (safeBook._slug = createSlug(safeTitle));
      const rawImg = safeBook.image_url || errorImg;
      const safeImg = rawImg === errorImg ? errorImg : toMiniCoverUrl(rawImg);

      const isFav = isBookMarked(safeBook, _favTokens);
      const isRead = isBookMarked(safeBook, _readTokens);
      const isDice = safeBook === dicePickedBook;

      const leftBadgeHtml = isDice
        ? `<span class="mini-seasonal-badge is-dice-pick">🎲 Πρόταση!</span>`
        : ((safeBook._seas === 1 && seasonalBadgeLabel) ? `<span class="mini-seasonal-badge">${seasonalBadgeLabel}</span>` : '');

      const rightStatusHtml = (isFav || isRead)
        ? `<span class="mini-status-cluster">${isFav ? '<span class="mini-status-pill is-fav" title="Στα Αγαπημένα">❤️</span>' : ''}${isRead ? '<span class="mini-status-pill is-read" title="Διαβάστηκε">✓</span>' : ''}</span>`
        : '';

      const wrapCls = 'mini-cover-wrap' + (isFav && isRead ? ' has-two-status' : ((isFav || isRead) ? ' has-one-status' : ''));

      a.href = `${MOTHER_PAGE}?book=${slug}`;
      a.className = 'mini-book-card' + (isRead ? ' is-read-book' : '') + (isDice ? ' is-dice-highlight' : '');
      a.dataset.slug = slug;
      a.title = safeTitle;

      a.innerHTML = `
        <div class="${wrapCls}">
           ${leftBadgeHtml}
           ${rightStatusHtml}
           <img class="mini-cover" loading="lazy" decoding="async" alt="">
        </div>
        <h4 class="mini-book-title"></h4>
      `;

      const imgEl = a.querySelector('.mini-cover');
      imgEl.onerror = function() {
        if (safeImg !== rawImg && this.src !== rawImg) {
          this.src = rawImg;
          return;
        }
        this.onerror = null;
        this.src = errorImg;
      };
      imgEl.src = safeImg;
      a.querySelector('.mini-book-title').textContent = safeTitle;

      return a;
    }

    function appendBatchNow() {
      const batch = filteredBooks.slice(currentIndex, currentIndex + BATCH_SIZE);
      const frag = document.createDocumentFragment();
      batch.forEach(book => frag.appendChild(createCard(book)));
      grid.appendChild(frag);
      currentIndex += BATCH_SIZE;
      isRendering = false;

      if (currentIndex >= filteredBooks.length) {
        loader.style.display = 'none';
      } else {
        loader.style.display = 'flex';
        observer.unobserve(loader);
        observer.observe(loader);
      }
      scheduleArrowSync();
    }

    function loadBatch(syncNow = false) {
      if (isRendering || currentIndex >= filteredBooks.length) return;
      isRendering = true;
      if (syncNow || currentIndex === 0) {
        appendBatchNow();
      } else {
        loader.style.display = 'flex';
        renderTimeout = setTimeout(appendBatchNow, 25);
      }
    }

    if (prevArrow && nextArrow) {
      prevArrow.addEventListener('click', () => {
        const step = Math.max(160, scrollArea.clientWidth + 12);
        scrollArea.scrollBy({ left: -step, behavior: 'smooth' });
      });
      nextArrow.addEventListener('click', () => {
        const step = Math.max(160, scrollArea.clientWidth + 12);
        if (scrollArea.scrollLeft + scrollArea.clientWidth * 2 >= scrollArea.scrollWidth - 20 && currentIndex < filteredBooks.length) {
          clearTimeout(renderTimeout);
          isRendering = false;
          loadBatch(true);
        }
        scrollArea.scrollBy({ left: step, behavior: 'smooth' });
      });
    }

    let debounceTimer;

    function getEmptyMessage(hasQuery) {
      if (!hasQuery && activeCategory === 'favs') {
        return '❤️ Δεν έχεις αποθηκεύσει αγαπημένα ακόμα! Άνοιξε ένα παραμύθι στη Βιβλιοθήκη και πάτα την καρδούλα.';
      }
      if (!hasQuery && activeCategory === 'read') {
        return '📖 Μόλις διαβάσεις ένα παραμύθι στη Βιβλιοθήκη, πάτα το ✓ για να εμφανίζεται εδώ!';
      }
      return '😕 Δεν βρέθηκε βιβλίο...';
    }

   function applyMiniFilters(keepDicePick = false) {
      clearTimeout(renderTimeout);
      if (!keepDicePick) dicePickedBook = null;
      const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
      if (clearBtn && searchInput) clearBtn.hidden = searchInput.value.length === 0;
      const normalizedQuery = cleanStem(query);
      const isPersonalFav = activeCategory === 'favs';
      const isPersonalRead = activeCategory === 'read';
      const catKeywords = (!isPersonalFav && !isPersonalRead && activeCategory !== 'all')
        ? (getCategoryKeywords()[activeCategory] || [])
        : null;

      if (query === '' && activeCategory === 'all') {
        filteredBooks = [...initialShuffled];
      } else {
        filteredBooks = allBooks.filter(b => {
          if (isPersonalFav && !isBookMarked(b, _favTokens)) return false;
          if (isPersonalRead && !isBookMarked(b, _readTokens)) return false;
          const norm = b._norm || (b._norm = cleanStem(b?.title));
          const matchSearch = normalizedQuery === '' || norm.includes(normalizedQuery);
          if (!matchSearch) return false;
          if (!catKeywords) return true;
          const words = b._words || (b._words = norm.split(/[^a-zα-ω0-9]+/).filter(Boolean));
          return words.some(word => catKeywords.some(kw => word.startsWith(kw)));
        });
      }

      if (dicePickedBook && filteredBooks.length > 0) {
        filteredBooks = [dicePickedBook, ...filteredBooks.filter(b => b !== dicePickedBook)];
      }

    updateCountBar();
      grid.innerHTML = '';
      currentIndex = 0;
      scrollArea.scrollLeft = 0;
      isRendering = false;

      if (filteredBooks.length === 0) {
        const emptyDiv = document.createElement('div');
        emptyDiv.className = 'mini-lib-empty';
        emptyDiv.textContent = getEmptyMessage(query.length > 0);
        grid.appendChild(emptyDiv);
        loader.style.display = 'none';
        scheduleArrowSync();
      } else {
        loadBatch(true);
      }
    }

    if (diceBtn) {
      let rollTimer = null;
      diceBtn.addEventListener('click', () => {
        if (!allBooks.length) return;
        if (navigator.vibrate && window.matchMedia?.('(pointer: coarse)').matches) navigator.vibrate(12);
        diceBtn.classList.add('is-rolling');
        clearTimeout(rollTimer);
        rollTimer = setTimeout(() => diceBtn.classList.remove('is-rolling'), 380);

        clearTimeout(renderTimeout);
        clearTimeout(debounceTimer);

     if (filteredBooks.length < 2 && (activeCategory !== 'all' || (searchInput && searchInput.value.trim()))) {
          activeCategory = 'all';
          if (searchInput) searchInput.value = '';
          if (clearBtn) clearBtn.hidden = true;
          syncActiveCatUI();
          filteredBooks = [...initialShuffled];
        }
        const pool = filteredBooks.length > 0 ? filteredBooks : allBooks;
        const unreadPool = pool.filter(b => !isBookMarked(b, _readTokens));
        let candidates = unreadPool.length > 0 ? unreadPool : pool;
        if (candidates.length > 1 && lastDiceBook) {
          const withoutLast = candidates.filter(b => b !== lastDiceBook);
          if (withoutLast.length > 0) candidates = withoutLast;
        }

        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        if (!pick) return;
        lastDiceBook = pick;
        dicePickedBook = pick;

        filteredBooks = [pick, ...pool.filter(b => b !== pick)];
        updateCountBar();
        grid.innerHTML = '';
        currentIndex = 0;
        isRendering = false;
        loadBatch(true);
        scrollArea.scrollTo({ left: 0, behavior: 'smooth' });
      });
    }

    _miniSyncCbs.add(() => {
      syncPersonalCatLabels();
      applyMiniFilters(Boolean(dicePickedBook));
    });

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        if (clearBtn) clearBtn.hidden = searchInput.value.length === 0;
        clearTimeout(renderTimeout);
        isRendering = true;
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => applyMiniFilters(false), 220);
      });

      clearBtn?.addEventListener('mousedown', (e) => e.preventDefault());
      clearBtn?.addEventListener('click', () => {
        clearTimeout(renderTimeout);
        clearTimeout(debounceTimer);
        searchInput.value = '';
        clearBtn.hidden = true;
        applyMiniFilters(false);
        if (!window.matchMedia('(pointer: coarse)').matches) searchInput.focus({ preventScroll: true });
      });
    }

  if (headActions) {
      headActions.addEventListener('click', (e) => {
        const btn = e.target.closest('.mini-head-pill');
        if (!btn) return;
        if (navigator.vibrate && window.matchMedia?.('(pointer: coarse)').matches) navigator.vibrate(10);
        clearTimeout(renderTimeout);
        clearTimeout(debounceTimer);
        isRendering = true;
        const selectedCat = btn.dataset.cat;
        activeCategory = activeCategory === selectedCat ? 'all' : selectedCat;
        syncActiveCatUI();
        applyMiniFilters(false);
      });
    }

    if (catBar) {
      catBar.addEventListener('click', (e) => {
        const btn = e.target.closest('.mini-cat-btn');
        if (!btn) return;

        clearTimeout(renderTimeout);
        clearTimeout(debounceTimer);
        isRendering = true;

        const selectedCat = btn.dataset.cat || 'all';
        activeCategory = (activeCategory === selectedCat && selectedCat !== 'all') ? 'all' : selectedCat;
        syncActiveCatUI();

        const activeBtn = catBar.querySelector('.mini-cat-btn.active');
        if (activeBtn && catBar.scrollWidth > catBar.clientWidth) {
          const targetScroll = activeBtn.offsetLeft - (catBar.clientWidth / 2) + (activeBtn.offsetWidth / 2);
          catBar.scrollTo({ left: targetScroll, behavior: 'smooth' });
        }

        applyMiniFilters(false);
      });
    }

    const observer = new IntersectionObserver(entries => {
      if (entries[0]?.isIntersecting && !isRendering) loadBatch(false);
    }, {
      root: scrollArea,
      rootMargin: "0px 180px 0px 0px"
    });

    observer.observe(loader);
    updateCountBar();
    loadBatch(true);
 }
};

scheduleBelowFold(initPieriaWidget);
})();


;(() => {
    "use strict";
    // vivliothk (0 KB εξωτερικό API, Κάτω Λωρίδα Καναλιού, Cinema Lightbox & Αυτόματη Παύση)
    const initSchoolVideoWidgets = () => {
        const platforms = [
            { boxId: "video-widget-box", ytId: "yt-player", isDesktop: true },
            { boxId: "video-widget-box-mobile", ytId: "yt-player-mobile", isDesktop: false }
        ];

        platforms.forEach((p) => {
            const box = document.getElementById(p.boxId);
            const ytEl = document.getElementById(p.ytId);
            if (!box || !ytEl || ytEl.dataset.liteBound === "1") return;
            ytEl.dataset.liteBound = "1";

            const vid = ytEl.dataset.ytid || "aiD4_p6UzOo";
            const zoomFix = box.querySelector(".video-zoom-fix");
            const subBtn = box.querySelector(".video-sub-action");
            let activeIframe = null;

            const pauseActiveIframe = () => {
                if (!activeIframe?.contentWindow) return;
                try {
                    activeIframe.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', "*");
                } catch (e) {}
            };

            if (subBtn && !box.querySelector(".video-channel-bar")) {
                const bar = document.createElement("div");
                bar.className = "video-channel-bar";
                const lbl = document.createElement("span");
                lbl.className = "vcb-label";
                lbl.textContent = "📺 YouTube Σχολείου";
                subBtn.textContent = "Εγγραφή 🔔";
                subBtn.rel = "noopener noreferrer";
                subBtn.parentNode.insertBefore(bar, subBtn);
                bar.append(lbl, subBtn);
            }

          let cinBtn = zoomFix ? zoomFix.querySelector(".video-cinema-btn") : null;
            if (p.isDesktop && zoomFix && !cinBtn) {
                cinBtn = document.createElement("button");
                cinBtn.type = "button";
                cinBtn.className = "video-cinema-btn";
                cinBtn.title = "Άνοιγμα σε μεγάλη οθόνη";
                cinBtn.innerHTML = "<span>⛶</span><span>Μεγέθυνση</span>";
                cinBtn.addEventListener("click", (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    pauseActiveIframe();
                    window.LightboxManager?.open([`https://img.youtube.com/vi/${vid}/hqdefault.jpg`], 0);
                });
                zoomFix.appendChild(cinBtn);
            }

            const thumbImg = ytEl.querySelector("img");
            if (thumbImg) {
                const fallbackJpg = `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
                const switchToHq = () => {
                    thumbImg.classList.add("is-hq-fallback");
                    if (thumbImg.src !== fallbackJpg) thumbImg.src = fallbackJpg;
                };
                if (thumbImg.complete && thumbImg.naturalWidth > 0 && thumbImg.naturalWidth <= 120) {
                    switchToHq();
                } else {
                    thumbImg.addEventListener("load", () => {
                        if (thumbImg.naturalWidth > 0 && thumbImg.naturalWidth <= 120) switchToHq();
                    });
                    thumbImg.addEventListener("error", switchToHq, { once: true });
                }
            }

            const activateVideo = () => {
                if (cinBtn) cinBtn.style.display = "none";
                const ifr = document.createElement("iframe");
                ifr.id = p.ytId;
                ifr.src = `https://www.youtube.com/embed/${vid}?autoplay=1&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&enablejsapi=1`;
                ifr.title = ytEl.getAttribute("aria-label") || "Το σχολείο από ψηλά";
                ifr.setAttribute("frameborder", "0");
                ifr.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share");
                ifr.setAttribute("allowfullscreen", "");
                ifr.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0;";
                ytEl.replaceWith(ifr);
                activeIframe = ifr;

                if ("IntersectionObserver" in window) {
                    new IntersectionObserver((entries) => {
                        if (!entries[0]?.isIntersecting) pauseActiveIframe();
                    }, { threshold: 0.15 }).observe(box);
                }
                document.addEventListener("visibilitychange", () => {
                    if (document.hidden) pauseActiveIframe();
                });
            };

            ytEl.addEventListener("click", activateVideo, { once: true });
            ytEl.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    activateVideo();
                }
            });
        });
    };

    scheduleBelowFold(initSchoolVideoWidgets);
})();


;(() => {
    "use strict";
    // xronokapsoyla («Σαν αυτόν τον μήνα παλιά», 0ms Cache Re-Roll & 0% Idle GPU)
    const CONFIG = Object.freeze({
        labels: ["Δράσεις 14-25"],
        fallbackImg: "https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=420&q=78"
    });

    const DOM = {};
    const MONTHS_GR = ["Ιαν", "Φεβ", "Μάρ", "Απρ", "Μάι", "Ιούν", "Ιούλ", "Αύγ", "Σεπ", "Οκτ", "Νοέ", "Δεκ"];
    const STC_CARD_KEY = "dimper_stc_card_v3";
    const STC_POOL_KEY = "dimper_stc_pool_v1";
    try {
        sessionStorage.removeItem("dimper_stc_card_v1");
        sessionStorage.removeItem("dimper_stc_card_v2");
    } catch (e) {}

    const Utils = {
        cleanText: (htmlStr) => {
            if (!htmlStr) return "";
            if (!htmlStr.includes("<") && !htmlStr.includes("&")) return htmlStr.replace(/\s+/g, " ").trim();
            const spacedStr = htmlStr.replace(/<\/?(p|div|br|h[1-6]|li|blockquote|table|tr|th|td|ul|ol)[^>]*>/gi, " ");
            const doc = new DOMParser().parseFromString(spacedStr, "text/html");
            doc.querySelectorAll("script, style").forEach(el => el.remove());
            return (doc.body.textContent || doc.body.innerText || "").replace(/\s+/g, " ").trim();
        },
        toStcImg: (rawUrl) => {
            if (!rawUrl) return CONFIG.fallbackImg;
            let u = String(rawUrl).replace(/^http:\/\//i, "https://");
            if (u.includes("youtube.com") || u.includes("ytimg.com")) {
                return u.replace("/default.jpg", "/hqdefault.jpg");
            }
            if (/(?:blogger\.googleusercontent\.com|bp\.blogspot\.com)/i.test(u)) {
                u = u
                    .replace(/\/(s\d+|w\d+-h\d+)[^\/]*\//, "/s420-rw/")
                    .replace(/=(?:[swh]\d+[^/?#]*|d)$/i, "=s420-rw")
                    .replace(/(\/img\/a\/[A-Za-z0-9_-]+)$/i, "$1=s420-rw");
            }
            return u;
        },
        trimDesc: (raw) => {
            const clean = String(raw || "").trim();
            if (clean.length <= 80) return clean;
            const lastSpace = clean.lastIndexOf(" ", 80);
            return clean.substring(0, lastSpace > 0 ? lastSpace : 80) + "...";
        }
    };

   const parseIsoMeta = (it) => {
        if (typeof it._y === "number") return it;
        const raw = String(it.d || "");
        it._y = parseInt(raw.slice(0, 4), 10) || 2020;
        it._m = Math.max(0, Math.min(11, (parseInt(raw.slice(5, 7), 10) || 1) - 1));
        const day = parseInt(raw.slice(8, 10), 10) || 15;
        it._ts = Date.UTC(it._y, it._m, day, 12, 0, 0);
        return it;
    };

    const MobileDataEngine = {
        isFetching: false,
        validLabels: null,
        memPool: null,
        lastUrl: "",

        presentPoolPick: (pool, preferSameMonth) => {
            pool.forEach(parseIsoMeta);
            const now = new Date();
            const nowMs = now.getTime();
            const curMonth = now.getMonth();
            const older = pool.filter(it => (nowMs - it._ts) / 86400000 > 300);

            let candidates = (older.length > 0 && Math.random() > 0.12) ? older : pool;
            if (preferSameMonth && older.length > 0) {
                const sameMonth = older.filter(it => it._m === curMonth);
                if (sameMonth.length > 0) candidates = sameMonth;
            }

            let pick = candidates[Math.floor(Math.random() * candidates.length)];
            if (candidates.length > 1 && pick.u === MobileDataEngine.lastUrl) {
                pick = candidates[(candidates.indexOf(pick) + 1) % candidates.length];
            }
            MobileDataEngine.lastUrl = pick.u;

            const dateStr = `${MONTHS_GR[pick._m]} ${pick._y}`;
            const diffDays = (nowMs - pick._ts) / 86400000;
            const yearsAgo = diffDays > 300
                ? Math.max(1, Math.round(diffDays / 365.25))
                : Math.max(0, Math.floor(diffDays / 365.25));
            const isSameMonth = (pick._m === curMonth && yearsAgo >= 1);

            const badgeText = isSameMonth
                ? "✨ Σαν αυτόν τον μήνα"
                : (yearsAgo === 0 ? "Πρόσφατο" : (yearsAgo === 1 ? "Πέρυσι" : `${yearsAgo} Χρόνια Πριν`));

            MobileUIEngine.updateCard(
                Utils.toStcImg(pick.i),
                pick.t || "Χωρίς Τίτλο",
                Utils.trimDesc(pick.s),
                badgeText,
                dateStr,
                pick.u || "#",
                false,
                isSameMonth
            );
        },

     fetchPosts: async (forceReRoll = false) => {
            if (MobileDataEngine.isFetching) return;
            MobileDataEngine.isFetching = true;

            try {
                if (!forceReRoll) {
                    try {
                        const rawCard = sessionStorage.getItem(STC_CARD_KEY);
                        if (rawCard) {
                            const c = JSON.parse(rawCard);
                            if (c && (Date.now() - c.ts < 300000) && c.link && c.link !== "#") {
                                MobileDataEngine.lastUrl = c.link;
                                MobileUIEngine.updateCard(c.img, c.title, c.desc, c.badge, c.date, c.link, true, Boolean(c.sameM));
                                return;
                            }
                        }
                    } catch (e) {}
                }

                if (!MobileDataEngine.memPool) {
                    const pool = await SharedBlogData.getActionsPool();
                    if (!pool || !pool.length) throw new Error("Δεν βρέθηκαν αναρτήσεις.");
                    MobileDataEngine.memPool = pool;
                }

                MobileDataEngine.presentPoolPick(MobileDataEngine.memPool, !forceReRoll);
         } catch (err) {
                if (err?.name === "AbortError" || window._isNavLeaving?.()) return;
                console.warn("Χρονοκάψουλα:", err.message);
                MobileUIEngine.updateCard(
                    CONFIG.fallbackImg,
                    "Σφάλμα Φόρτωσης",
                    "Δεν μπορέσαμε να ανακτήσουμε τη μνήμη.",
                    "Σφάλμα",
                    "--",
                    "#"
                );
            } finally {
                MobileDataEngine.isFetching = false;
            }
        }
    };

   const MobileUIEngine = {
        updateCard: (img, title, desc, badge, date, link, skipSave = false, sameM = false) => {
            DOM.imgs.forEach(el => {
                el.decoding = "async";
                if (!el.hasAttribute("loading")) el.setAttribute("loading", "lazy");
                el.onerror = function() {
                    if (/-rw(\/|$|\?)/i.test(this.src)) {
                        this.src = this.src.replace(/-rw(\/|$|\?)/i, "$1");
                        return;
                    }
                    this.onerror = null;
                    this.src = CONFIG.fallbackImg;
                };
                el.src = img;
            });
            DOM.titles.forEach(el => { el.textContent = title; });
            DOM.descs.forEach(el => { el.textContent = desc || "Διαβάστε περισσότερα..."; });
            DOM.badges.forEach(el => {
                el.textContent = badge;
                el.classList.toggle("is-same-month", Boolean(sameM));
            });
            DOM.dates.forEach(el => { el.textContent = date; });
            DOM.btnLinks.forEach(el => { el.href = link; });
            if (!skipSave && link && link !== "#") {
                try {
                    sessionStorage.setItem(STC_CARD_KEY, JSON.stringify({ ts: Date.now(), img, title, desc, badge, date, link, sameM }));
                } catch (e) {}
            }
        },

        decorateFrames: (engineRef) => {
            DOM.widgets.forEach(widget => {
                const photoWrap = widget.querySelector(".stc-photo-wrapper");
                if (!photoWrap || photoWrap.querySelector(".stc-reroll-btn")) return;

                const hint = document.createElement("span");
                hint.className = "stc-touch-hint";
                hint.setAttribute("aria-hidden", "true");
                hint.textContent = "👆 Άγγιξε τη φωτογραφία";

                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "stc-reroll-btn";
                btn.title = "Άλλη ανάμνηση";
                btn.setAttribute("aria-label", "Άλλη ανάμνηση");
                btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"></path><polyline points="21 3 21 9 15 9"></polyline></svg>';

                btn.addEventListener("click", (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (navigator.vibrate && window.matchMedia?.("(pointer: coarse)").matches) navigator.vibrate(12);
                    engineRef.triggerReRoll();
                });

                photoWrap.append(hint, btn);
            });
        }
    };

    const SwipeEngine = {
        startX: 0,
        startY: 0,
        isDragging: false,
        isZooming: false,

        init: () => {
            DOM.widgets.forEach(widget => {
                widget.style.touchAction = "pan-y pinch-zoom";

                widget.addEventListener("touchstart", (e) => {
                    if (e.touches.length > 1) {
                        SwipeEngine.isZooming = true;
                        return;
                    }
                    SwipeEngine.isZooming = false;
                    SwipeEngine.startX = e.changedTouches[0].screenX;
                    SwipeEngine.startY = e.changedTouches[0].screenY;
                }, { passive: true });

                widget.addEventListener("touchend", (e) => {
                    if (e.changedTouches.length > 1 || e.touches.length > 0 || SwipeEngine.isZooming) return;
                    const deltaX = Math.abs(SwipeEngine.startX - e.changedTouches[0].screenX);
                    const deltaY = Math.abs(SwipeEngine.startY - e.changedTouches[0].screenY);
                    if (deltaX > 50 && deltaX > deltaY * 2) SwipeEngine.triggerReRoll();
                }, { passive: true });

              widget.style.userSelect = "none";
                widget.ondragstart = () => false;

                if (window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) {
                    widget.style.cursor = "grab";
                    widget.addEventListener("mousedown", (e) => {
                        if (e.target.closest("a, button") || e.button !== 0) return;
                        SwipeEngine.isDragging = true;
                        SwipeEngine.startX = e.pageX;
                        SwipeEngine.startY = e.pageY;
                        widget.style.cursor = "grabbing";
                    });
                }
            });

            if (window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) {
                window.addEventListener("mouseup", (e) => {
                    if (!SwipeEngine.isDragging) return;
                    SwipeEngine.isDragging = false;
                    DOM.widgets.forEach(w => { w.style.cursor = "grab"; });
                    const deltaX = Math.abs(SwipeEngine.startX - e.pageX);
                    const deltaY = Math.abs(SwipeEngine.startY - e.pageY);
                    const hasSelectedText = window.getSelection?.().toString().trim().length > 0;
                    if (deltaX > 80 && deltaX > deltaY && !hasSelectedText) SwipeEngine.triggerReRoll();
                });
            }
        },

        triggerReRoll: () => {
            if (MobileDataEngine.isFetching) return;
            SwipeEngine.lastSwipeTs = Date.now();
            SwipeEngine.clearRevealed?.();
            document.querySelectorAll(".stc-reroll-btn").forEach(b => b.classList.add("is-spinning"));

            MobileDataEngine.fetchPosts(true).finally(() => {
                setTimeout(() => {
                    document.querySelectorAll(".stc-reroll-btn").forEach(b => b.classList.remove("is-spinning"));
                }, 380);
            });
        }
    };

    const MobileApp = {
        init: () => {
            DOM.widgets = document.querySelectorAll("#stc-widget, #stc-widget-mobile");
            if (DOM.widgets.length === 0) return;

            DOM.imgs = document.querySelectorAll("#stc-image, #stc-image-mobile");
            DOM.titles = document.querySelectorAll("#stc-title, #stc-title-mobile");
            DOM.descs = document.querySelectorAll("#stc-desc, #stc-desc-mobile");
            DOM.badges = document.querySelectorAll("#stc-badge, #stc-badge-mobile");
            DOM.dates = document.querySelectorAll("#stc-date, #stc-date-mobile");
            DOM.btnLinks = document.querySelectorAll("#stc-btn-link, #stc-btn-link-mobile");

            DOM.btnLinks.forEach(a => {
                a.addEventListener("click", (e) => {
                    const h = a.getAttribute("href");
                    if (!h || h === "#") e.preventDefault();
                });
            });

            MobileUIEngine.decorateFrames(SwipeEngine);
            SwipeEngine.init();

            const coarseMq = window.matchMedia?.("(hover: none), (pointer: coarse)");
            let revealedCard = null;
            SwipeEngine.clearRevealed = () => {
                if (revealedCard) {
                    revealedCard.classList.remove("is-revealed");
                    revealedCard = null;
                }
            };

          DOM.widgets.forEach(w => {
                w.addEventListener("click", (e) => {
                    if (!coarseMq?.matches) return;
                    if (e.target.closest(".stc-reroll-btn")) return;
                    if (Date.now() - (SwipeEngine.lastSwipeTs || 0) < 450) return;
                    const card = e.target.closest(".stc-polaroid");
                    if (!card) return;
                  const btnLink = e.target.closest(".stc-btn");
                    if (btnLink) {
                        const h = btnLink.getAttribute("href");
                        if (!h || h === "#") e.preventDefault();
                        return;
                    }
                    e.preventDefault();
                    const nextState = !card.classList.contains("is-revealed");
                    SwipeEngine.clearRevealed();
                    if (nextState) {
                        card.classList.add("is-revealed");
                        revealedCard = card;
                    }
                });
            });

            document.addEventListener("click", (e) => {
                if (revealedCard && !revealedCard.contains(e.target)) {
                    SwipeEngine.clearRevealed();
                }
            }, { passive: true });
            let stcBooted = false;
            const bootStc = () => {
                if (stcBooted) return;
                stcBooted = true;
                MobileDataEngine.fetchPosts(false);
            };

            observeNearStable(Array.from(DOM.widgets), bootStc, "350px");
        }
    };

    scheduleBelowFold(MobileApp.init);
})();

;(() => {
  "use strict";

  //sansimeraol

 const CONFIG = Object.freeze({
    jsonUrl: "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/historyFactsMobile6.json",
    defaultFact: "Κάθε μέρα είναι μια ευκαιρία να μελετήσουμε το παρελθόν και να χτίσουμε ένα καλύτερο μέλλον.",
    storagePrefix: "daily_mission_", // Κοινό πρόθεμα για να μοιράζονται την ίδια αποστολή
    animDelay: 50,
    initDelay: 200
  });

  // Κενή μεταβλητή που θα γεμίσει δυναμικά από το API
  let DATA = null;

  // ==========================================
  // 2. UTILS & HELPERS
  // ==========================================
  const Utils = {
    // Κομψή αναζήτηση της κατάλληλης αποστολής με ασφάλεια (Fail-safe)
    generateMission: (factText) => {
      const text = factText.toLowerCase();
      let category = 'default';

      // Σαρώνει τις κατηγορίες μόνο αν τα δεδομένα έχουν φορτώσει σωστά
    if (DATA && DATA.keywordsMap) {
       for (const [key, keywords] of Object.entries(DATA.keywordsMap)) {
          // ΔΙΟΡΘΩΣΗ: Ασφαλής μετατροπή του kw σε String πριν εφαρμοστεί το toLowerCase(),
          // αποτρέποντας κρασαρίσματα αν το JSON περιέχει αριθμούς/χρονολογίες.
          if (keywords.some(kw => text.includes(String(kw).toLowerCase()))) {
            category = key;
            break;
          }
        }
      }

      const missionsList = (DATA && DATA.missions && DATA.missions[category] && DATA.missions[category].length > 0)
                           ? DATA.missions[category]
                           : (DATA && DATA.missions && DATA.missions['default'] && DATA.missions['default'].length > 0)
                              ? DATA.missions['default']
                              : ["Μοιράσου τη γνώση! Πες το σημερινό ιστορικό γεγονός σε έναν φίλο."]; // Τελικό Fallback

      return missionsList[Math.floor(Math.random() * missionsList.length)];
    },

    getDateKey: () => {
      const today = new Date();
      return `${today.getMonth()}-${today.getDate()}`;
    },

   // Καθαρίζει τον browser του κινητού από παλιές αποστολές για εξοικονόμηση χώρου
    cleanOldStorage: (currentKey) => {
      try { // ΚΡΙΣΙΜΟ: Προστασία από Fatal Error (SecurityError) αν ο χρήστης μπλοκάρει τα cookies/storage
        Object.keys(localStorage).forEach(key => {
          if (key.startsWith(CONFIG.storagePrefix) && key !== currentKey) {
            localStorage.removeItem(key);
          }
        });
      } catch (e) {
        console.warn("Το localStorage δεν είναι προσβάσιμο για εκκαθάριση.");
      }
    }
  };

  // ==========================================
  // 3. WIDGET MANAGER
  // ==========================================
const WidgetManager = {
  init: async () => {
      const dateKey = Utils.getDateKey();
      const storageKey = `${CONFIG.storagePrefix}${dateKey}`;
      const HIST_DAY_KEY = "dimper_sansimera_day_v2";
      Utils.cleanOldStorage(storageKey);

      let currentFact = null;
      let savedMission = null;
      try { savedMission = localStorage.getItem(storageKey); } catch (e) {}

      try {
        const raw = sessionStorage.getItem(HIST_DAY_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.dk === dateKey && parsed.fact) {
            currentFact = parsed.fact;
            if (!savedMission && parsed.mission) savedMission = parsed.mission;
          }
        }
      } catch (e) {}

      if (!currentFact || !savedMission) {
        try {
          const response = await fetch(CONFIG.jsonUrl);
          if (!response.ok) throw new Error("Σφάλμα κατά τη λήψη των δεδομένων.");
          DATA = await response.json();
        } catch (error) {
          console.error("Το API απέτυχε. Φόρτωση Fallback:", error);
          DATA = { historyFactsMobile: {}, missions: {}, keywordsMap: {} };
        }

        currentFact = (DATA && DATA.historyFactsMobile && DATA.historyFactsMobile[dateKey])
          ? DATA.historyFactsMobile[dateKey]
          : CONFIG.defaultFact;

        if (!savedMission) {
          savedMission = Utils.generateMission(currentFact);
          try { localStorage.setItem(storageKey, savedMission); } catch (e) {}
        }

        DATA = null;
        try {
          sessionStorage.removeItem("dimper_sansimera_v1");
          sessionStorage.setItem(HIST_DAY_KEY, JSON.stringify({ dk: dateKey, fact: currentFact, mission: savedMission }));
        } catch (e) {}
      }

    const decEl = document.createElement("textarea");
      const toPlainText = (raw) => {
        const noTags = String(raw || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " ");
        if (!noTags.includes("&")) return noTags.replace(/[ \t]+/g, " ").trim();
        decEl.innerHTML = noTags;
        return decEl.value.replace(/[ \t]+/g, " ").trim();
      };

      let cleanBody = toPlainText(currentFact);
      let dateBadgeTxt = "";
      const dateMatch = cleanBody.match(/^(\d{1,2}(?:η)?\s+[Α-Ωα-ωάέήίόύώϊϋΐΰ]+)\s*[:\-–—]\s*([\s\S]+)$/);
      if (dateMatch) {
        dateBadgeTxt = dateMatch[1].trim();
        cleanBody = dateMatch[2].trim();
      } else {
        dateBadgeTxt = new Date().toLocaleDateString("el-GR", { day: "numeric", month: "long" });
      }

    const rawSegments = cleanBody
        .replace(/([.!;])\s+((?:Επίσης|Ακόμη|Ακόμα|Παράλληλα|Επιπλέον|Την ίδια (?:η)?μέρα)(?=$|[\s,.:;·])|(?:Το|Τον|Στις|Στα)\s+\d{3,4}\b)/gi, "$1\n$2")
        .split(/\n+/);

      const capFirst = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
      const parsedEvents = rawSegments.map((seg) => {
        let txt = seg.replace(/^(?:Επίσης|Ακόμη|Ακόμα|Παράλληλα|Επιπλέον|Την ίδια (?:η)?μέρα)(?=$|[\s,.:;·-])\s*[,:-]?\s*/i, "").trim();
        let yr = "";
        const leadYr = txt.match(/^(?:Σαν σήμερα\s+)?(?:το|τον|στα|στις)?\s*(\d{1,4}(?:\s*π\.Χ\.)?)\s*[,:-]?\s+([\s\S]+)$/i);
        if (leadYr && !/^(?:και|ή|να|που|όπου)(?=$|[\s,.:;·])/i.test(leadYr[2])) {
          yr = leadYr[1].replace(/\s+/g, " ");
          txt = capFirst(leadYr[2].trim());
        } else {
          const anyYr = txt.match(/(?:^|[\s(«"'])(\d{3,4}(?:\s*π\.Χ\.)?)(?=$|[\s,.:;·)»"'])/);
          if (anyYr) yr = anyYr[1].replace(/\s+/g, " ");
        }
        return { yr, txt };
      }).filter(ev => ev.txt);

      const platforms = ['mobile', 'pc'];
      platforms.forEach(platform => {
        const wrapperEl = document.getElementById(`history-wrapper-container-${platform}`);
        const factElement = document.getElementById(`history-fact-${platform}`);
        const missionElement = document.getElementById(`mission-text-${platform}`);
        const missionBox = document.getElementById(`mission-container-${platform}`);

        if (wrapperEl && dateBadgeTxt) {
          const titleGroup = wrapperEl.querySelector(`.history-title-group-${platform}`);
          if (titleGroup && !titleGroup.querySelector('.hist-date-pill')) {
            const pill = document.createElement('span');
            pill.className = 'hist-date-pill';
            pill.textContent = `📅 ${dateBadgeTxt}`;
            titleGroup.appendChild(pill);
          }
        }

        if (factElement) {
          const timeline = document.createElement('div');
          timeline.className = `hist-timeline${parsedEvents.length > 1 ? ' is-multi' : ''}`;
          parsedEvents.forEach(({ yr, txt }) => {
            const row = document.createElement('div');
            row.className = 'hist-event-row';
            const badge = document.createElement('span');
            badge.className = 'hist-year-badge';
            badge.textContent = yr || '📜';
            const textDiv = document.createElement('div');
            textDiv.className = 'hist-event-text';
            textDiv.textContent = txt;
            row.append(badge, textDiv);
            timeline.appendChild(row);
          });
          factElement.replaceChildren(timeline);
        }

     if (missionBox && !document.getElementById(`mission-btn-${platform}`)) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.id = `mission-btn-${platform}`;
          btn.className = 'hist-mission-btn';
          btn.setAttribute('aria-expanded', 'false');
          btn.innerHTML = '<span>🎯</span><span class="hm-txt">Δες τη σημερινή Αποστολή!</span><span class="hm-arr" aria-hidden="true">▾</span>';
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            WidgetManager.toggleContainer(ev, platform);
          });
          missionBox.parentNode.insertBefore(btn, missionBox);
        }
        if (missionElement) {
          missionElement.textContent = toPlainText(savedMission);
        }
      });
    },

    syncMissionState: (platform, isOpen) => {
      const container = document.getElementById(`mission-container-${platform}`);
      const btn = document.getElementById(`mission-btn-${platform}`);
      container?.classList.toggle("open", isOpen);
      if (btn) {
        btn.classList.toggle("is-open", isOpen);
        btn.setAttribute("aria-expanded", String(isOpen));
        const txtSpan = btn.querySelector(".hm-txt");
        if (txtSpan) txtSpan.textContent = isOpen ? "Κρύψε την Αποστολή" : "Δες τη σημερινή Αποστολή!";
      }
    },

    toggleContainer: (event, platform) => {
      if (window.getSelection?.().toString().trim().length > 0) return;
      if (platform === 'mobile' && navigator.vibrate) navigator.vibrate(15);

      const container = document.getElementById(`mission-container-${platform}`);
      if (!container) return;
      WidgetManager.syncMissionState(platform, !container.classList.contains("open"));
    },

    setupOutsideClick: () => {
      const mMob = document.getElementById("mission-container-mobile");
      const mPc = document.getElementById("mission-container-pc");
      const wMob = document.getElementById("history-wrapper-container-mobile");
      const wPc = document.getElementById("history-wrapper-container-pc");

      const closeHandler = (event) => {
        if (!mMob?.classList.contains("open") && !mPc?.classList.contains("open")) return;
        if (event.target.closest?.('[onclick*="toggleMission"]')) return;
        if (mMob?.classList.contains("open") && wMob && !wMob.contains(event.target)) WidgetManager.syncMissionState('mobile', false);
        if (mPc?.classList.contains("open") && wPc && !wPc.contains(event.target)) WidgetManager.syncMissionState('pc', false);
      };

      document.addEventListener("pointerdown", closeHandler, { passive: true });
    }
      };

 // ==========================================
  // 4. ΕΚΚΙΝΗΣΗ ΛΕΙΤΟΥΡΓΙΩΝ
  // ==========================================
  // Εξάγουμε και τα δύο toggle functions παγκοσμίως (window) ώστε να τα βλέπει η HTML του site σου
  window.toggleMissionMobile = (event) => WidgetManager.toggleContainer(event, 'mobile');
  window.toggleMissionPC = (event) => WidgetManager.toggleContainer(event, 'pc');

const startWidget = () => {
    const boxes = [document.getElementById("history-wrapper-container-mobile"), document.getElementById("history-wrapper-container-pc")].filter(Boolean);
    if (!boxes.length) return;

    const run = () => {
      WidgetManager.init();
      WidgetManager.setupOutsideClick();
    };

   observeNearStable(boxes, run, "350px");
  };

 scheduleBelowFold(startWidget);
})();
// διακοπτης
;(function() {
  "use strict";
  if (window.location.pathname !== "/") return;
  var initMobileGadgetsSwitch = function() {
    if (!window.matchMedia("(max-width: 768px)").matches && !document.getElementById("HTML16") && !document.getElementById("eortologio-widget-box-mobile")) return;
   var mainSection = document.getElementById("main");
    var statsWidget = document.getElementById("HTML14");
    var blogWidget = document.getElementById("Blog1");
    var existingWrap = document.getElementById("mob-gadgets-switch-wrap");
    if (!mainSection || !statsWidget || !blogWidget || (existingWrap && existingWrap.dataset.bound === "1")) return;

  // Διπλή ασπίδα: μαρκάρουμε τα 4 μόνιμα gadgets μόνο αν δεν μαρκαρίστηκαν ήδη από το inline script
    if (!mainSection.querySelector(".mgs-keep-visible")) {
      mainSection.querySelectorAll(".school-stats-wrapper, .fb-pro-v1, #school-album, .callout-action").forEach(function(el) {
        var parentWidget = el.closest(".widget");
        if (parentWidget) parentWidget.classList.add("mgs-keep-visible");
      });
    }

    var wrap = existingWrap;
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "mob-gadgets-switch-wrap";
      wrap.innerHTML =
        '<button type="button" id="mob-gadgets-switch-btn" role="switch" aria-checked="true">' +
          '<div class="mgs-left">' +
            '<div class="mgs-icon-box" id="mgs-icon">🧩</div>' +
            '<div class="mgs-text">' +
              '<span class="mgs-title" id="mgs-title">Διαδραστική Γωνιά &amp; Εργαλεία</span>' +
              '<span class="mgs-sub" id="mgs-sub">Πατήστε για απόκρυψη &amp; γρήγορη μετάβαση στα άρθρα 👇</span>' +
            '</div>' +
          '</div>' +
          '<div class="mgs-track" aria-hidden="true">' +
            '<span class="mgs-thumb"></span>' +
          '</div>' +
        '</button>';

      var fbMobileWidget = document.getElementById("HTML16");
      var anchorWidget = (fbMobileWidget && mainSection.contains(fbMobileWidget)) ? fbMobileWidget : statsWidget;
      anchorWidget.insertAdjacentElement("afterend", wrap);
    }
    wrap.dataset.bound = "1";

    var btn = document.getElementById("mob-gadgets-switch-btn");
    var iconEl = document.getElementById("mgs-icon");
    var titleEl = document.getElementById("mgs-title");
    var subEl = document.getElementById("mgs-sub");
   var SESSION_KEY = "mgs_tab_hidden";
    var isHidden = false;
    try {
      isHidden = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch (e) {}
    var resizeTimer = null;

 var getClosedSubtitle = function() {
      var todayCard = document.querySelector('#hub-weather-container-mobile .c-day-card[data-day-idx="0"], #hub-weather-container .c-day-card[data-day-idx="0"]');
      if (todayCard) {
        var wIcon = todayCard.querySelector(".c-day-icon");
        var maxEl = todayCard.querySelector(".c-max");
        var minEl = maxEl ? maxEl.nextElementSibling : null;
        var feelsEl = todayCard.querySelector(".c-day-feels span");

        var iconTxt = wIcon ? wIcon.textContent.trim() : "🌤️";
        var maxTxt = maxEl ? maxEl.textContent.trim() : "";
        var minTxt = minEl ? minEl.textContent.trim() : "";
        var feelsTxt = feelsEl ? feelsEl.textContent.trim() : "";

        if (maxTxt) {
          var tempPart = minTxt ? (maxTxt + " / " + minTxt) : maxTxt;
          var feelsPart = feelsTxt ? (" (Αίσθηση " + feelsTxt + ")") : "";
          return "📍 Περίσταση " + iconTxt + " " + tempPart + feelsPart + " — Πατήστε για εμφάνιση";
        }
      }
      try {
        var rawW = sessionStorage.getItem("dimper_weather_v3");
        if (rawW) {
          var parsedW = JSON.parse(rawW);
          var hr = parsedW && (Date.now() - parsedW.ts < 3600000) && parsedW.data && parsedW.data.hourly;
          if (hr && Array.isArray(hr.temperature_2m) && hr.temperature_2m.length >= 24) {
            var dayTemps = hr.temperature_2m.slice(0, 24);
            var maxT = Math.round(Math.max.apply(null, dayTemps)) + "°";
            var minT = Math.round(Math.min.apply(null, dayTemps)) + "°";
            var curH = new Date().getHours();
            var feelsT = Array.isArray(hr.apparent_temperature) ? (Math.round(hr.apparent_temperature[curH]) + "°") : "";
            var wCodes = {0:"☀️",1:"🌤️",2:"⛅",3:"☁️",45:"🌫️",48:"🌫️",51:"🌦️",53:"🌦️",55:"🌧️",56:"🌧️",57:"🌧️",61:"🌧️",63:"🌧️",65:"🌧️",66:"🌧️",67:"🌧️",71:"❄️",73:"❄️",75:"❄️",77:"❄️",80:"🌦️",81:"🌧️",82:"🌧️",85:"❄️",86:"❄️",95:"⛈️",96:"⛈️",99:"⛈️"};
            var ic = wCodes[hr.weather_code && hr.weather_code[curH]] || "🌤️";
            return "📍 Περίσταση " + ic + " " + maxT + " / " + minT + (feelsT ? " (Αίσθηση " + feelsT + ")" : "") + " — Πατήστε για εμφάνιση";
          }
        }
      } catch (e) {}
      return "🌤️ Καιρός · 📻 Ράδιο · 🗓️ Ημερολόγιο · 🎯 Κουίζ — Πατήστε για εμφάνιση";
    };

    var syncButtonVisuals = function() {
      btn.classList.toggle("is-off", isHidden);
      btn.setAttribute("aria-checked", String(!isHidden));

      if (isHidden) {
        iconEl.textContent = "⚡";
        titleEl.textContent = "Τα έξτρα εργαλεία κρύφτηκαν";
        subEl.textContent = getClosedSubtitle();
      } else {
        iconEl.textContent = "🧩";
        titleEl.textContent = "Διαδραστική Γωνιά & Εργαλεία";
        subEl.textContent = "Πατήστε για απόκρυψη & γρήγορη μετάβαση στα άρθρα 👇";
      }
    };

    var syncSwitchUI = function() {
      document.body.classList.toggle("mob-gadgets-hidden", isHidden);
      syncButtonVisuals();
    };

  var hasFreshSwitchWeather = function() {
      if (document.querySelector('#hub-weather-container-mobile .c-day-card[data-day-idx="0"], #hub-weather-container .c-day-card[data-day-idx="0"]')) return true;
      try {
        var rawW = sessionStorage.getItem("dimper_weather_v3");
        if (rawW) {
          var pW = JSON.parse(rawW);
          return Boolean(pW && (Date.now() - pW.ts < 1800000) && pW.data && pW.data.hourly);
        }
      } catch (e) {}
      return false;
    };

    var ensureSwitchWeather = function(tries) {
      var n = tries || 0;
      if (hasFreshSwitchWeather()) {
        if (isHidden) subEl.textContent = getClosedSubtitle();
        return;
      }
      if (typeof window._ensurePeristasiWeather === "function") {
        window._ensurePeristasiWeather().then(function() {
          if (isHidden) subEl.textContent = getClosedSubtitle();
        }).catch(function() {});
      } else if (n < 6) {
        setTimeout(function() { ensureSwitchWeather(n + 1); }, 250);
      }
    };

    // Αν ήταν κλειστός στην τρέχουσα καρτέλα (π.χ. πάτημα «Πίσω»), εφαρμόζεται αμέσως
    if (isHidden) {
      syncSwitchUI();
      ensureSwitchWeather(0);
      requestAnimationFrame(function() {
        window.dispatchEvent(new Event("scroll"));
      });
    } else if (!(navigator.connection && navigator.connection.saveData)) {
      var idleWarm = window.requestIdleCallback || function(cb) { setTimeout(cb, 1200); };
      idleWarm(function() { ensureSwitchWeather(0); });
    }

    // Μόλις κατέβει ασύγχρονα ο καιρός Κατερίνης, ενημερώνει αυτόματα τον κλειστό διακόπτη
    var weatherBox = document.getElementById("hub-weather-container-mobile") || document.getElementById("hub-weather-container");
    if (weatherBox && window.MutationObserver) {
      var weatherObs = new MutationObserver(function() {
        if (isHidden) subEl.textContent = getClosedSubtitle();
      });
      weatherObs.observe(weatherBox, { childList: true, subtree: true });
    }

    // Συγχρονισμός και σε επαναφορά από BFCache (κουμπί «Πίσω» σε iOS Safari / Chrome)
    window.addEventListener("pageshow", function(e) {
      if (!e.persisted) return;
      try {
        isHidden = sessionStorage.getItem(SESSION_KEY) === "1";
      } catch (err) {}
      syncSwitchUI();
    });

    // Επιδιόρθωση καμβά Ξυστού (#HTML24) αν είχε αρχικοποιηθεί με 0x0 όσο ο διακόπτης ήταν κλειστός
    var repairScratchCanvasIfNeeded = function() {
      var scratchView = document.getElementById("mobi-scratch-view");
      var scratchArea = document.getElementById("mobi-scratch-area");
      var scratchCanvas = document.getElementById("mobi-scratch-canvas");
      if (!scratchView || !scratchArea || !scratchCanvas) return;
      if (scratchView.style.display === "none" || scratchCanvas.style.display === "none") return;
      if (scratchCanvas.width > 0 && scratchCanvas.height > 0) return;

      var rect = scratchArea.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

    scratchCanvas.width = rect.width;
      scratchCanvas.height = rect.height;
      if (typeof window._paintScratchFoil === "function") {
        window._paintScratchFoil(scratchCanvas, 40);
      }
    };

   var layoutStepTimer = null;
    btn.addEventListener("click", function() {
      isHidden = !isHidden;
      if (navigator.vibrate) navigator.vibrate(12);

    // Καρέ 1 (<2ms): Άμεση κίνηση του διακόπτη στα 120fps χωρίς αναμονή reflow
      syncButtonVisuals();
      if (isHidden) ensureSwitchWeather(0);
      try {
        if (isHidden) sessionStorage.setItem(SESSION_KEY, "1");
        else sessionStorage.removeItem(SESSION_KEY);
      } catch (e) {}

      // Καρέ 2: Εφαρμογή απόκρυψης/εμφάνισης των 11 εργαλείων αμέσως μόλις ξεκινήσει η κίνηση
      clearTimeout(layoutStepTimer);
      clearTimeout(resizeTimer);
      requestAnimationFrame(function() {
        layoutStepTimer = setTimeout(function() {
          if (isHidden) {
            var activeEl = document.activeElement;
            if (activeEl && mainSection.contains(activeEl) && !wrap.contains(activeEl) && !blogWidget.contains(activeEl) && !activeEl.closest(".mgs-keep-visible")) {
              try { activeEl.blur(); } catch (e) {}
            }

            var ytMob = document.getElementById("yt-player-mobile");
            if (ytMob && ytMob.contentWindow) {
              try {
                ytMob.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', "*");
              } catch (e) {}
            }

            var jukePlayer = document.getElementById("main-juke-player");
            if (jukePlayer && !jukePlayer.paused && !document.pictureInPictureElement) {
              try { jukePlayer.pause(); } catch (e) {}
            }

            var calOverlay = document.getElementById("calendar-overlay");
            if (calOverlay && calOverlay.style.display === "block") {
              calOverlay.click();
            }
          }

          var prevTop = wrap.getBoundingClientRect().top;
          document.body.classList.toggle("mob-gadgets-hidden", isHidden);
          var deltaY = wrap.getBoundingClientRect().top - prevTop;
          if (Math.abs(deltaY) > 1) {
            var htmlEl = document.documentElement;
            var prevBehavior = htmlEl.style.scrollBehavior;
            htmlEl.style.scrollBehavior = "auto";
            window.scrollBy(0, deltaY);
            htmlEl.style.scrollBehavior = prevBehavior;
          }

       if (!isHidden) repairScratchCanvasIfNeeded();
          window.dispatchEvent(new Event("scroll"));
        }, 0);
      });
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initMobileGadgetsSwitch);
  } else {
    initMobileGadgetsSwitch();
  }
})();
// συδεσμοι
// συδεσμοι (Πλέγμα 2 Στηλών, Μετρητής & Κουμπί «➕ Όλοι οι σύνδεσμοι»)
;(() => {
    "use strict";

    const CONFIG = Object.freeze({
        labels: ["Σύνδεσμοι"],
        maxResults: 53,
        visibleInitial: 8,
        defaultEmoji: "📌"
    });

    const DOM = {};
    const txtDec = document.createElement("textarea");

    const Utils = {
        decodeHTML: (htmlText) => {
            if (!htmlText || !htmlText.includes("&")) return htmlText || "";
            txtDec.innerHTML = htmlText;
            return txtDec.value;
        },
        parseTitle: (rawTitle) => {
            let emoji = CONFIG.defaultEmoji;
            let text = Utils.decodeHTML(rawTitle).trim();
            const emojiMatch = text.match(/^([\p{Extended_Pictographic}\p{Emoji_Presentation}\p{Emoji_Modifier}\u200D\uFE0F\u{E0020}-\u{E007F}]+)\s*(.*)/u);
            if (emojiMatch) {
                emoji = emojiMatch[1];
                text = emojiMatch[2];
            }
            return { emoji, text };
        }
    };

    const UIManager = {
        syncControls: () => {
            if (!DOM.hub || !DOM.dynamicContainer) return;
            const total = DOM.dynamicContainer.children.length;

          if (DOM.toggle && !DOM.countPill) {
                DOM.countPill = DOM.toggle.querySelector(".hub2-count-pill");
                if (!DOM.countPill) {
                    DOM.countPill = document.createElement("span");
                    DOM.countPill.className = "hub2-count-pill";
                    DOM.toggle.appendChild(DOM.countPill);
                }
            }
            if (DOM.countPill) DOM.countPill.textContent = String(total);

            if (total > CONFIG.visibleInitial) {
                if (!DOM.moreBtn && DOM.content) {
                    DOM.moreBtn = DOM.content.querySelector(".hub2-more-btn");
                    if (!DOM.moreBtn) {
                        DOM.moreBtn = document.createElement("button");
                        DOM.moreBtn.type = "button";
                        DOM.moreBtn.className = "hub2-more-btn";
                        DOM.content.appendChild(DOM.moreBtn);
                    }
                    if (!DOM.moreBtn.dataset.bound) {
                        DOM.moreBtn.dataset.bound = "1";
                        DOM.moreBtn.addEventListener("click", () => {
                            const wasExpanded = DOM.hub.classList.contains("is-expanded");
                            DOM.hub.classList.toggle("is-expanded", !wasExpanded);
                            UIManager.syncControls();
                            if (wasExpanded && DOM.hub.getBoundingClientRect().top < 12) {
                                DOM.hub.scrollIntoView({ behavior: "smooth", block: "nearest" });
                            }
                        });
                    }
                }
                if (DOM.moreBtn) {
                    const expanded = DOM.hub.classList.contains("is-expanded");
                    DOM.moreBtn.hidden = false;
                    DOM.moreBtn.textContent = expanded
                        ? "▴ Λιγότεροι σύνδεσμοι"
                        : `➕ Όλοι οι σύνδεσμοι (${total}) ▾`;
                }
            } else if (DOM.moreBtn) {
                DOM.moreBtn.hidden = true;
            }
        }
    };

    const DataEngine = {
        seenUrls: new Set(),
        init: () => {
            if (!DOM.dynamicContainer || !DOM.hub) return;
            DOM.hub.querySelectorAll("li.mobile-only").forEach(el => el.remove());
            DataEngine.recordExistingLinks();
            UIManager.syncControls();

            let started = false;
            const triggerFetchOnce = () => {
                if (started) return;
                started = true;
                DataEngine.fetchPosts();
            };
            ["pointerenter", "touchstart", "focusin", "click"].forEach(evt => {
                DOM.hub.addEventListener(evt, triggerFetchOnce, { once: true, passive: true });
            });
        },
      normKey: (rawHref) => {
            try {
                const u = new URL(rawHref, window.location.origin);
                return u.hostname.replace(/^www\./i, "").toLowerCase() + u.pathname.replace(/\/$/, "");
            } catch (e) {
                return String(rawHref || "").split("?")[0].split("#")[0];
            }
        },
        recordExistingLinks: () => {
            if (!DOM.hub) return;
            DOM.hub.querySelectorAll(".hub-links a").forEach(a => {
                const k = DataEngine.normKey(a.href);
                if (k) DataEngine.seenUrls.add(k);
            });
        },
     fetchPosts: async () => {
            try {
                const HUB2_CACHE_KEY = "dimper_syndesmoi_v2";
                let itemsData = null;

                try {
                    sessionStorage.removeItem("dimper_syndesmoi_v1");
                    const raw = sessionStorage.getItem(HUB2_CACHE_KEY);
                    if (raw) {
                        const parsed = JSON.parse(raw);
                        if (parsed && (Date.now() - parsed.ts < 600000) && Array.isArray(parsed.items)) {
                            itemsData = parsed.items;
                        }
                    }
                } catch (e) {}

                if (!itemsData) {
                    const shared = SharedBlogData.peekCachedPostsSummary();
                    if (shared) {
                        itemsData = [];
                        for (let i = 0; i < shared.length && itemsData.length < CONFIG.maxResults; i++) {
                            const tup = shared[i];
                            const cats = tup[4] ? tup[4].split("|") : [];
                            if (!CONFIG.labels.some(l => cats.includes(l))) continue;
                            const cleanLink = DataEngine.normKey(tup[2] || "");
                            if (!cleanLink) continue;
                            const { emoji, text } = Utils.parseTitle(tup[1] || "");
                            itemsData.push({ href: tup[2], cleanLink, emoji, text });
                        }
                    } else {
                        const promises = CONFIG.labels.map(label => {
                            const url = `/feeds/posts/summary/-/${encodeURIComponent(label)}?alt=json&max-results=${CONFIG.maxResults}`;
                            return fetch(url).then(res => (res.ok ? res.json() : null)).catch(() => null);
                        });
                        const results = await Promise.all(promises);
                        itemsData = [];

                        results.forEach(data => {
                            if (!data?.feed?.entry) return;
                            data.feed.entry.forEach(entry => {
                                const linkObj = entry.link.find(l => l.rel === "alternate");
                                if (!linkObj) return;
                           const cleanLink = DataEngine.normKey(linkObj.href);
                                const { emoji, text } = Utils.parseTitle(entry.title?.$t || "");
                                itemsData.push({ href: linkObj.href, cleanLink, emoji, text });
                            });
                        });
                    }

                    try {
                        sessionStorage.setItem(HUB2_CACHE_KEY, JSON.stringify({ ts: Date.now(), items: itemsData }));
                    } catch (e) {}
                }

                const fragment = document.createDocumentFragment();
                let added = 0;
                itemsData.forEach(({ href, cleanLink, emoji, text }) => {
                    if (DataEngine.seenUrls.has(cleanLink)) return;
                    DataEngine.seenUrls.add(cleanLink);
                    const li = document.createElement("li");
                    li.innerHTML = `<a href="${href}"><span class="hub-ic">${emoji}</span><span class="hub-tx"></span></a>`;
                    li.querySelector(".hub-tx").textContent = text;
                    fragment.appendChild(li);
                    added++;
                });
                if (added > 0) {
                    DOM.dynamicContainer.appendChild(fragment);
                    UIManager.syncControls();
                }
            } catch (err) {}
        }
    };

    const App = {
        init: () => {
            DOM.hub = document.getElementById("smart-hub2");
            DOM.content = document.getElementById("hub-content2");
            DOM.toggle = document.getElementById("hub-toggle2");
            DOM.dynamicContainer = document.getElementById("dynamic-posts-container2");
            if (!DOM.hub) return;
            DataEngine.init();
        }
    };

    scheduleBelowFold(App.init);
})();

// αρχειοθηκη (0 KB διπλού sessionStorage, 12 μόνιμα πλακίδια με Event Delegation & sync με SharedBlogData)
;(function() {
  'use strict';

  function initCalArchiveWidget() {
    var prevBtn      = document.getElementById('cal-prev-year');
    var nextBtn      = document.getElementById('cal-next-year');
    var yearDisplay  = document.getElementById('cal-year-display');
    var yearDropdown = document.getElementById('cal-year-dropdown');
    var monthsGrid   = document.getElementById('cal-months-grid');
    var drawerHeader = document.getElementById('cal-drawer-header');
    var drawerTitle  = document.getElementById('cal-drawer-title');
    var drawerCount  = document.getElementById('cal-drawer-count');
    var postsList    = document.getElementById('cal-posts-list');

    if (!monthsGrid || !prevBtn || !nextBtn || !yearDisplay || !yearDropdown || !drawerHeader || !drawerTitle || !drawerCount || !postsList) return;
    if (monthsGrid.getAttribute('data-cal-init') === '1') return;
    monthsGrid.setAttribute('data-cal-init', '1');

    try { sessionStorage.removeItem('dimper_cal_archive_v2'); } catch (e) {}

    var MONTHS_SHORT = ['Ιαν', 'Φεβ', 'Μαρ', 'Απρ', 'Μαϊ', 'Ιουν', 'Ιουλ', 'Αυγ', 'Σεπ', 'Οκτ', 'Νοε', 'Δεκ'];
    var MONTHS_FULL  = ['Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος'];

    var archiveTree = {};
    var sortedYears = [];
    var activeYear  = null;
    var activeMonth = null;
    var hasMoreArchive = false;
    var fullArchivePromise = null;
    var monthTiles = [];

    // Δημιουργία των 12 κουμπιών μία μοναδική φορά + 1 κοινός ακροατής κλικ
    var gridFrag = document.createDocumentFragment();
    for (var m = 0; m < 12; m++) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cal-month-tile is-empty';
      btn.dataset.m = String(m);
      btn.disabled = true;
      var lbl = document.createElement('span');
      lbl.textContent = MONTHS_SHORT[m];
      var meta = document.createElement('span');
      meta.className = 'cal-month-empty-dash';
      meta.textContent = '-';
      btn.append(lbl, meta);
      monthTiles.push({ btn: btn, meta: meta });
      gridFrag.appendChild(btn);
    }
    monthsGrid.replaceChildren(gridFrag);

   var userPickedSelection = false;
    var bloggerTuplesMem = [];
    var parentTuplesMem = [];
    var bloggerCompleteMem = false;

    monthsGrid.addEventListener('click', function(e) {
      var tile = e.target.closest('.cal-month-tile');
      if (!tile || tile.disabled) return;
      var nextM = parseInt(tile.dataset.m, 10);
      if (isNaN(nextM) || nextM === activeMonth) return;
      userPickedSelection = true;
      if (activeMonth !== null && monthTiles[activeMonth]) {
        monthTiles[activeMonth].btn.classList.remove('is-active');
      }
      activeMonth = nextM;
      tile.classList.add('is-active');
      renderDrawer();
    });

    postsList.addEventListener('click', function(e) {
      var a = e.target.closest('a.cal-post-item[href*="#fb-post-"]');
      if (!a || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (window._navigateToParentHash && window._navigateToParentHash(a.href)) {
        e.preventDefault();
      }
    });

    function buildTreeFromTuples(tuples) {
      var tree = {};
      var seen = new Set();
      for (var i = 0; i < tuples.length; i++) {
        var tup = tuples[i];
        var dStr = tup[0] || '';
        if (dStr.length < 10) continue;
        var u = tup[2] || '#';
        var key = u !== '#' ? u : (dStr + '_' + tup[1]);
        if (seen.has(key)) continue;
        seen.add(key);

        var y = parseInt(dStr.slice(0, 4), 10);
        var mo = parseInt(dStr.slice(5, 7), 10) - 1;
        var day = dStr.slice(8, 10);
        if (!tree[y]) tree[y] = {};
        if (!tree[y][mo]) tree[y][mo] = [];
        tree[y][mo].push({ d: day, t: tup[1] || 'Χωρίς τίτλο', u: u });
      }
      archiveTree = tree;
      sortedYears = Object.keys(tree).map(Number).sort(function(a, b) { return b - a; });
    }

    function getLatestMonthWithPosts(year) {
      var mObj = archiveTree[year] || {};
      for (var mo = 11; mo >= 0; mo--) {
        if (mObj[mo] && mObj[mo].length > 0) return mo;
      }
      return 0;
    }

    function pickDefaultYearMonth() {
      var mUrl = window.location.pathname.match(/^\/(\d{4})\/(\d{2})\//);
      if (mUrl) {
        var uYear = parseInt(mUrl[1], 10);
        var uMonth = parseInt(mUrl[2], 10) - 1;
        if (archiveTree[uYear]) {
          activeYear = uYear;
          activeMonth = (archiveTree[uYear][uMonth] && archiveTree[uYear][uMonth].length)
            ? uMonth
            : getLatestMonthWithPosts(uYear);
          return;
        }
      }
      activeYear = sortedYears[0];
      activeMonth = getLatestMonthWithPosts(activeYear);
    }

    function populateYearDropdown() {
      var frag = document.createDocumentFragment();
      sortedYears.forEach(function(yr) {
        var totalInYear = 0;
        for (var mo = 0; mo < 12; mo++) {
          if (archiveTree[yr][mo]) totalInYear += archiveTree[yr][mo].length;
        }
        var opt = document.createElement('option');
        opt.value = yr;
        opt.textContent = yr + ' (' + totalInYear + ')';
        if (yr === activeYear) opt.selected = true;
        frag.appendChild(opt);
      });
      yearDropdown.replaceChildren(frag);
    }

    function renderGrid() {
      if (!sortedYears.length) {
        postsList.innerHTML = '<div class="cal-status-msg">Δεν βρέθηκαν αναρτήσεις.</div>';
        return;
      }

      var yrIdx = sortedYears.indexOf(activeYear);
      yearDisplay.textContent = activeYear;
      yearDropdown.value = activeYear;
      prevBtn.disabled = (yrIdx >= sortedYears.length - 1) && !hasMoreArchive;
      nextBtn.disabled = (yrIdx <= 0);

      var yearMonths = archiveTree[activeYear] || {};
      for (var mo = 0; mo < 12; mo++) {
        var count = yearMonths[mo] ? yearMonths[mo].length : 0;
        var slot = monthTiles[mo];
        var isAct = (mo === activeMonth && count > 0);

        slot.btn.disabled = (count === 0);
        slot.btn.className = 'cal-month-tile' + (count === 0 ? ' is-empty' : '') + (isAct ? ' is-active' : '');
        slot.meta.className = count > 0 ? 'cal-month-badge' : 'cal-month-empty-dash';
        slot.meta.textContent = count > 0 ? String(count) : '-';
      }
    }

    function renderDrawer() {
      var posts = (archiveTree[activeYear] && archiveTree[activeYear][activeMonth]) || [];
      drawerHeader.style.display = 'flex';
      drawerTitle.textContent = MONTHS_FULL[activeMonth];
      var mm = (activeMonth + 1) < 10 ? '0' + (activeMonth + 1) : '' + (activeMonth + 1);
      drawerTitle.href = '/' + activeYear + '/' + mm + '/';
      drawerCount.textContent = '(' + posts.length + ')';

      var frag = document.createDocumentFragment();
      if (!posts.length) {
        var emptyMsg = document.createElement('div');
        emptyMsg.className = 'cal-status-msg';
        emptyMsg.textContent = 'Δεν υπάρχουν αναρτήσεις αυτόν τον μήνα.';
        frag.appendChild(emptyMsg);
      } else {
        for (var i = 0; i < posts.length; i++) {
          var p = posts[i];
          var a = document.createElement('a');
          a.className = 'cal-post-item';
          a.href = p.u;
          var daySpan = document.createElement('span');
          daySpan.className = 'cal-post-day';
          daySpan.textContent = p.d;
          var txtSpan = document.createElement('span');
          txtSpan.className = 'cal-post-txt';
          txtSpan.textContent = p.t;
          a.append(daySpan, txtSpan);
          frag.appendChild(a);
        }
      }
      postsList.replaceChildren(frag);
      postsList.scrollTop = 0;
    }

  function getOldestBloggerYear() {
      if (!bloggerTuplesMem.length) return 9999;
      var lastDate = bloggerTuplesMem[bloggerTuplesMem.length - 1][0] || '';
      return parseInt(lastDate.slice(0, 4), 10) || 9999;
    }

    function selectYear(newYear) {
      userPickedSelection = true;
      activeYear = newYear;
      activeMonth = getLatestMonthWithPosts(activeYear);
      if (hasMoreArchive && newYear <= getOldestBloggerYear()) ensureFullArchive(false);
      renderGrid();
      renderDrawer();
    }

    function applyTuples(tuples, isComplete, preserveSelection) {
      var prevY = activeYear;
      var prevM = activeMonth;
      hasMoreArchive = !isComplete;
      buildTreeFromTuples(tuples);
      if (!sortedYears.length) return;

      if (preserveSelection && prevY && archiveTree[prevY]) {
        activeYear = prevY;
        activeMonth = (archiveTree[activeYear][prevM] && archiveTree[activeYear][prevM].length)
          ? prevM
          : getLatestMonthWithPosts(activeYear);
      } else {
        pickDefaultYearMonth();
      }
      populateYearDropdown();
      renderGrid();
      renderDrawer();
    }

  function mergeSortedDesc(a, b) {
      if (!a.length) return b;
      if (!b.length) return a;
      var out = new Array(a.length + b.length);
      var i = 0, j = 0, k = 0;
      while (i < a.length && j < b.length) {
        out[k++] = (a[i][0] >= b[j][0]) ? a[i++] : b[j++];
      }
      while (i < a.length) out[k++] = a[i++];
      while (j < b.length) out[k++] = b[j++];
      return out;
    }

    function refreshMergedArchive(preserveSelection) {
      var combined = parentTuplesMem.length
        ? mergeSortedDesc(parentTuplesMem, bloggerTuplesMem)
        : bloggerTuplesMem;
      if (!combined.length) return;
      applyTuples(combined, bloggerCompleteMem, preserveSelection);
    }

    function ensureFullArchive(stepOlderAfter) {
      if (!hasMoreArchive) return Promise.resolve();
      if (!fullArchivePromise) {
        fullArchivePromise = SharedBlogData.getAllPostsSummary().then(function(allTuples) {
          if (allTuples && allTuples.length) {
            bloggerTuplesMem = allTuples;
            bloggerCompleteMem = true;
            refreshMergedArchive(true);
          }
        }).catch(function() {
          hasMoreArchive = false;
          renderGrid();
        }).finally(function() {
          fullArchivePromise = null;
        });
      }
      if (stepOlderAfter) {
        var curY = activeYear;
        fullArchivePromise.then(function() {
          var idx = sortedYears.indexOf(curY);
          if (idx >= 0 && idx < sortedYears.length - 1) selectYear(sortedYears[idx + 1]);
        });
      }
      return fullArchivePromise;
    }

    prevBtn.addEventListener('click', function() {
      var idx = sortedYears.indexOf(activeYear);
      if (idx < sortedYears.length - 1) {
        selectYear(sortedYears[idx + 1]);
      } else if (hasMoreArchive) {
        ensureFullArchive(true);
      }
    });

    nextBtn.addEventListener('click', function() {
      var idx = sortedYears.indexOf(activeYear);
      if (idx > 0) selectYear(sortedYears[idx - 1]);
    });

    yearDropdown.addEventListener('change', function() {
      selectYear(parseInt(this.value, 10));
    });

    window.addEventListener('sharedPostsUpdated', function(ev) {
      if (Array.isArray(ev.detail) && ev.detail.length) {
        bloggerTuplesMem = ev.detail;
        bloggerCompleteMem = true;
        refreshMergedArchive(activeYear !== null);
      }
    });

  var cachedParents = SharedBlogData.peekCachedParentTuples ? SharedBlogData.peekCachedParentTuples() : null;
    if (Array.isArray(cachedParents)) {
      parentTuplesMem = cachedParents;
    } else {
      SharedBlogData.getApprovedParentTuples().then(function(pTuples) {
        if (Array.isArray(pTuples) && pTuples.length) {
          parentTuplesMem = pTuples;
          if (bloggerTuplesMem.length) refreshMergedArchive(userPickedSelection);
        }
      }).catch(function() {});
    }

    var cachedShared = SharedBlogData.peekCachedPostsSummary();
    if (cachedShared && cachedShared.length) {
      bloggerTuplesMem = cachedShared;
      bloggerCompleteMem = true;
      refreshMergedArchive(false);
      SharedBlogData.getAllPostsSummary().catch(function() {});
      return;
    }

    SharedBlogData.getFirstPostsPage()
      .then(function(p1) {
        if (!p1 || !p1.items || !p1.items.length) throw new Error('Empty');
        bloggerTuplesMem = p1.items;
        bloggerCompleteMem = Boolean(p1.complete);
        refreshMergedArchive(userPickedSelection);

        var mUrl = window.location.pathname.match(/^\/(\d{4})\/(\d{2})\//);
        var urlYearMissing = mUrl && !archiveTree[parseInt(mUrl[1], 10)];
        var boundaryYearSelected = hasMoreArchive && activeYear <= getOldestBloggerYear();

        if (hasMoreArchive) {
          if (urlYearMissing || boundaryYearSelected) {
            ensureFullArchive(false);
          } else {
            var archRoot = document.getElementById('cal-archive-widget');
            if (archRoot) {
              var wakeFull = function() { ensureFullArchive(false); };
              ['pointerenter', 'touchstart', 'focusin'].forEach(function(evt) {
                archRoot.addEventListener(evt, wakeFull, { once: true, passive: true });
              });
            }
          }
        }
      })
      .catch(function() {
        if (parentTuplesMem.length && !sortedYears.length) {
          refreshMergedArchive(false);
        } else if (!sortedYears.length) {
          postsList.innerHTML = '<div class="cal-status-msg">Αδυναμία φόρτωσης αρχείου.</div>';
        }
      });
  }

  function safeStartCalArchive() {
    runAfterLibCss(function() {
      var archBox = document.getElementById('cal-archive-widget');
      if (!archBox) return;
      observeNearStable(archBox, function() {
        try { initCalArchiveWidget(); } catch (err) { console.error('CalArchive widget error:', err); }
      }, '400px');
    });
  }

  scheduleBelowFold(safeStartCalArchive);
})();

// QUIZ
// student-quiz (0 KB Firebase μέχρι την αποστολή, REST Μετρητής Συμμετοχών & Κουμπί ✕)
;(() => {
  "use strict";

  const initStudentQuiz = async () => {
    if ((!document.getElementById("mobile-quiz-wrapper") && !document.getElementById("pc-quiz-wrapper")) || window._studentQuizInitialized) return;
    window._studentQuizInitialized = true;

    const firebaseConfig = {
      apiKey: "AIzaSyCZdNDOmQr_IAFMHBP_fWsSUxutJ7uAB4k",
      authDomain: "quiz-12bf7.firebaseapp.com",
      projectId: "quiz-12bf7",
      databaseURL: "https://quiz-12bf7-default-rtdb.europe-west1.firebasedatabase.app",
      storageBucket: "quiz-12bf7.firebasestorage.app",
      messagingSenderId: "508851875370",
      appId: "1:508851875370:web:c00fe0201a00596a595d53"
    };

    const ANSWERS_PAGE_URL = "https://dimperist.blogspot.com/p/blog-page_597.html";
    const JSON_URL = "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/quiz.json";
    const QUIZ_CACHE_KEY = "dimper_stuquiz_v1";
   const DONE_PREFIX = "dimper_sq_done_";
    const MINE_PREFIX = "dimper_sq_mine_";

    let _studentDb = null;
    const getStudentDb = () => {
      if (_studentDb) return _studentDb;
      if (typeof firebase === "undefined" || typeof firebase.database !== "function") return null;
      const app = firebase.apps.find(a => a.name === "StudentApp")
        || firebase.initializeApp(firebaseConfig, "StudentApp");
      _studentDb = firebase.database(app);
      return _studentDb;
    };

    let QUESTIONS_DB = [];
    try {
      let cachedQuiz = null;
      try {
        const rawQ = sessionStorage.getItem(QUIZ_CACHE_KEY);
        if (rawQ) {
          const parsedQ = JSON.parse(rawQ);
          if (parsedQ && (Date.now() - parsedQ.ts < 1800000) && Array.isArray(parsedQ.data) && parsedQ.data.length) {
            cachedQuiz = parsedQ.data;
          }
        }
      } catch (e) {}

      if (cachedQuiz) {
        QUESTIONS_DB = cachedQuiz;
      } else {
        const response = await fetch(JSON_URL + "?v=" + Math.floor(Date.now() / 86400000));
        if (!response.ok) throw new Error("HTTP Error: " + response.status);
        const data = await response.json();
        if (!Array.isArray(data) || data.length === 0) throw new Error("Empty JSON");
        QUESTIONS_DB = data;
        try { sessionStorage.setItem(QUIZ_CACHE_KEY, JSON.stringify({ ts: Date.now(), data })); } catch (e) {}
      }
    } catch (error) {
      console.error("Σφάλμα φόρτωσης ερωτήσεων:", error);
      QUESTIONS_DB = [{ text: "Σφάλμα φόρτωσης ερωτήσεων. Ανανεώστε τη σελίδα.", emoji: "⚠️" }];
    }

    const today = new Date();
    const schoolYear = today.getMonth() >= 8 ? today.getFullYear() : today.getFullYear() - 1;
    const startOfSchoolYear = new Date(schoolYear, 8, 0);
    const dayOfSchoolYear = Math.floor((today - startOfSchoolYear + (startOfSchoolYear.getTimezoneOffset() - today.getTimezoneOffset()) * 60000) / 86400000);
    const safeIndex = QUESTIONS_DB.length > 0 ? (Math.max(0, dayOfSchoolYear - 1) % QUESTIONS_DB.length) : 0;
    const dailyQ = QUESTIONS_DB[safeIndex] || { text: "Αναμονή για νέες ερωτήσεις...", emoji: "⏳" };
    const dayKey = `schoolYear_${schoolYear}_day_${dayOfSchoolYear}`;
   const doneKey = DONE_PREFIX + dayKey;
    const mineKey = MINE_PREFIX + dayKey;
    const subCntKey = `dimper_sq_subcnt_${dayKey}`;
    const countCacheKey = `dimper_sq_cnt3_${dayKey}`;

    const readMyPending = () => {
      try {
        const arr = JSON.parse(localStorage.getItem(mineKey) || "[]");
        return Array.isArray(arr) ? arr.filter(x => x && x.answer) : [];
      } catch (e) { return []; }
    };
    const saveMyPending = (entry) => {
      try {
        const list = readMyPending();
        list.unshift(entry);
        localStorage.setItem(mineKey, JSON.stringify(list.slice(0, 3)));
      } catch (e) {}
    };

    try {
      Object.keys(localStorage).forEach(k => {
        if ((k.startsWith(DONE_PREFIX) && k !== doneKey) ||
            (k.startsWith(MINE_PREFIX) && k !== mineKey) ||
            (k.startsWith("dimper_sq_subcnt_") && k !== subCntKey)) {
          localStorage.removeItem(k);
        }
      });
    } catch (e) {}

   let todayCount = 0;
    let latestPeek = null;
    const paintCountPills = (cnt) => {
      todayCount = Math.max(0, Number(cnt) || 0);
      ["mobile", "pc"].forEach(pl => {
        const pill = document.getElementById(`q-live-pill-${pl}`);
        if (!pill) return;
        if (todayCount > 0) {
          pill.textContent = todayCount === 1 ? "🔥 1 απάντηση σήμερα" : `🔥 ${todayCount} απαντήσεις σήμερα`;
          pill.classList.add("has-count");
        } else {
          pill.textContent = "💬 Ερώτηση Ημέρας";
          pill.classList.remove("has-count");
        }
      });
    };

    const paintSneakPeek = (peek) => {
      if (!peek || !peek.txt) return;
      latestPeek = peek;
      ["mobile", "pc"].forEach(pl => {
        const trig = document.getElementById(`quiz-trigger-${pl}`);
        if (!trig) return;
        let box = document.getElementById(`sq-peek-${pl}`);
        if (!box) {
          box = document.createElement("a");
          box.id = `sq-peek-${pl}`;
          box.className = "sq-sneak-peek";
          box.href = ANSWERS_PAGE_URL;
          box.title = "Διάβασε όλες τις απαντήσεις στον Τοίχο";
          trig.parentNode.insertBefore(box, trig);
        }
        box.textContent = "";
        const tag = document.createElement("span");
        tag.className = "sq-peek-age";
        tag.textContent = peek.badge;
        const quote = document.createElement("span");
        quote.className = "sq-peek-txt";
        quote.textContent = `«${peek.txt}»`;
        box.append(tag, quote);
      });
    };

  // Πανάλαφρος REST έλεγχος συμμετοχών + 1 εγκεκριμένη «Κρυφή Ματιά» (0 έξτρα αιτήματα)
    (async () => {
      const myLocal = readMyPending();
      if (myLocal.length > 0) {
        const mine0 = myLocal[0];
        const cleanMine = String(mine0.answer).replace(/\s+/g, " ").trim();
        paintSneakPeek({
          badge: "⏳ Η δική σου απάντηση (σε έλεγχο):",
          txt: cleanMine.length > 86 ? cleanMine.slice(0, 85) + "…" : cleanMine
        });
      } else {
        try {
          const rawC = sessionStorage.getItem(countCacheKey);
          if (rawC) {
            const pC = JSON.parse(rawC);
            if (pC && (Date.now() - pC.ts < 300000) && typeof pC.c === "number") {
              paintCountPills(pC.c);
              if (pC.peek) paintSneakPeek(pC.peek);
              return;
            }
          }
        } catch (e) {}
      }
      try {
        const cbQuery = myLocal.length > 0 ? `?_cb=${Date.now()}` : "";
        const r = await window._bgFetch(`${firebaseConfig.databaseURL}/public_answers/${encodeURIComponent(dayKey)}.json${cbQuery}`, myLocal.length > 0 ? { cache: "no-store" } : {}, 3400);
        if (r.ok) {
          const obj = await r.json();
          const entries = (obj && typeof obj === "object" && !obj.error) ? Object.entries(obj) : [];
          const approved = entries
            .map(([k, v]) => (v && typeof v === "object" ? { _k: k, ...v } : null))
            .filter(a => a && String(a.answer || "").trim());

          // Αν η απάντηση της συσκευής έχει ήδη εγκριθεί, την καθαρίζουμε από το τοπικό pending!
          if (myLocal.length > 0 && approved.length > 0) {
            const approvedKeys = new Set(approved.map(a => a._k));
            const approvedTxts = new Set(approved.map(a => String(a.answer).trim()));
            const stillPending = myLocal.filter(m => !(m.uid && approvedKeys.has(m.uid)) && !approvedTxts.has(String(m.answer).trim()));
            if (stillPending.length !== myLocal.length) {
              try {
                if (stillPending.length) localStorage.setItem(mineKey, JSON.stringify(stillPending));
                else localStorage.removeItem(mineKey);
              } catch (e) {}
            }
          }

          const c = approved.length;
          paintCountPills(c);

          let peek = null;
          if (approved.length > 0) {
            approved.sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));
            const pick = approved[0];
            const n = parseInt(pick.age, 10);
            const ic = !isNaN(n) ? (n <= 7 ? "🐣" : (n <= 9 ? "🦊" : (n <= 12 ? "🦉" : "👨‍👩‍👧"))) : "💬";
            const lbl = !isNaN(n) ? (n >= 18 ? "Γονέας/Ενήλικας:" : `${n} ετών:`) : "Μαθητής:";
            const cleanT = String(pick.answer).replace(/\s+/g, " ").trim();
            peek = { badge: `${ic} ${lbl}`, txt: cleanT.length > 86 ? cleanT.slice(0, 85) + "…" : cleanT };
            if (!readMyPending().length) paintSneakPeek(peek);
          }
          try { sessionStorage.setItem(countCacheKey, JSON.stringify({ ts: Date.now(), c, peek })); } catch (e) {}
        }
      } catch (e) {}
    })();

   const getSubCount = () => {
      try { return parseInt(localStorage.getItem(subCntKey) || "0", 10) || 0; } catch (e) { return 0; }
    };
    let alreadyAnswered = false;
    try { alreadyAnswered = localStorage.getItem(doneKey) === "1"; } catch (e) {}

    const syncAllVotedStates = (voted) => {
      alreadyAnswered = voted;
      const maxedOut = getSubCount() >= 3;
      ["mobile", "pc"].forEach(pl => {
        const suf = `-${pl}`;
        const triggerWrap = document.getElementById(`quiz-trigger${suf}`);
        const btnOpen = document.getElementById(`open-form-btn${suf}`);
        const btnReopen = document.getElementById(`reopen-form-btn${suf}`);
        const votedBox = document.getElementById(`quiz-voted-box${suf}`);
        const form = document.getElementById(`quiz-form${suf}`);
        if (form) form.hidden = true;
        if (triggerWrap) triggerWrap.hidden = false;
        if (btnReopen) btnReopen.hidden = maxedOut;
        if (votedBox) {
          if (btnOpen) btnOpen.hidden = voted;
          votedBox.hidden = !voted;
        }
      });
    };

    ["mobile", "pc"].forEach(platform => {
      const suffix = `-${platform}`;
      const w = document.getElementById(`${platform}-quiz-wrapper`);
      if (!w) return;

      const textEl = document.getElementById(`q-text${suffix}`);
      const emojiEl = document.getElementById(`q-emoji${suffix}`);
      if (textEl) textEl.textContent = dailyQ.text || "";
      if (emojiEl) emojiEl.textContent = dailyQ.emoji || "❓";

      const triggerWrap = document.getElementById(`quiz-trigger${suffix}`);
      const btnOpen = document.getElementById(`open-form-btn${suffix}`);
      const btnReopen = document.getElementById(`reopen-form-btn${suffix}`);
      const btnClose = document.getElementById(`close-form-btn${suffix}`);
      const votedBox = document.getElementById(`quiz-voted-box${suffix}`);
      const form = document.getElementById(`quiz-form${suffix}`);
      const ageField = document.getElementById(`quiz-age${suffix}`);
      const textField = document.getElementById(`quiz-answer${suffix}`);
      const charEl = document.getElementById(`quiz-char${suffix}`);
      const btnSubmit = document.getElementById(`quiz-submit-btn${suffix}`);
      const successMsg = document.getElementById(`quiz-success-msg${suffix}`);
      const earlyViewBtn = document.getElementById(`early-view-btn${suffix}`);
      const viewBtn = document.getElementById(`view-answers-btn${suffix}`);

      if (earlyViewBtn && earlyViewBtn.tagName === "BUTTON") {
        earlyViewBtn.onclick = () => { window.location.href = ANSWERS_PAGE_URL; };
      }
      if (viewBtn && viewBtn.tagName === "BUTTON") {
        viewBtn.onclick = () => { window.location.href = ANSWERS_PAGE_URL; };
      }

    if (alreadyAnswered && votedBox) {
        if (btnOpen) btnOpen.hidden = true;
        if (btnReopen) btnReopen.hidden = getSubCount() >= 3;
        votedBox.hidden = false;
      }

      const updateCharCount = () => {
        if (charEl && textField) charEl.textContent = `${textField.value.length} / 500`;
      };
      textField?.addEventListener("input", updateCharCount, { passive: true });

      const openDrawer = () => {
        if (getSubCount() >= 3) {
          alert("Έχεις ήδη στείλει 3 απαντήσεις σήμερα! Τα λέμε στην αυριανή ερώτηση! 🌟");
          return;
        }
        if (QUESTIONS_DB.length > 0 && QUESTIONS_DB[0].emoji === "⚠️") {
          alert("Αδυναμία σύνδεσης. Παρακαλώ ελέγξτε το ίντερνετ και ανανεώστε τη σελίδα.");
          return;
        }
        if (navigator.vibrate && window.matchMedia?.("(pointer: coarse)").matches) navigator.vibrate(10);
        window.ensureFirebaseLoaded();
        if (triggerWrap) triggerWrap.hidden = true;
        if (successMsg) successMsg.hidden = true;
        if (form) {
          form.hidden = false;
          form.style.display = "";
        }
        if (ageField && !window.matchMedia?.("(pointer: coarse)").matches) {
          ageField.focus({ preventScroll: true });
        }
      };

      const closeDrawer = () => {
        if (form?.contains(document.activeElement)) document.activeElement.blur();
        if (form) form.hidden = true;
        if (triggerWrap) triggerWrap.hidden = false;
        if (votedBox) {
          if (btnOpen) btnOpen.hidden = alreadyAnswered;
          votedBox.hidden = !alreadyAnswered;
        } else if (btnOpen) {
          btnOpen.hidden = false;
          btnOpen.style.display = "";
        }
      };

      btnOpen?.addEventListener("click", openDrawer);
      btnReopen?.addEventListener("click", openDrawer);
      btnClose?.addEventListener("click", closeDrawer);

      if (btnSubmit) {
        const handleSubmit = async (e) => {
          if (e) e.preventDefault();
          if (btnSubmit.disabled) return;

          const isCoarse = window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth <= 768;
          if (isCoarse && navigator.vibrate) navigator.vibrate(35);

        const rawAge = ageField ? parseInt(ageField.value.trim(), 10) : NaN;
          const text = textField ? textField.value.trim().substring(0, 500) : "";

          if (isNaN(rawAge) || rawAge < 4 || rawAge > 99 || !text) {
            alert("Παρακαλώ συμπληρώστε έγκυρη Ηλικία (4–99) και Απάντηση!");
            return;
          }
          const age = String(rawAge);

          btnSubmit.textContent = "Αποστολή... ⏳";
          btnSubmit.disabled = true;

          try {
            await window.ensureFirebaseLoaded();
            const db = getStudentDb();
            if (!db) throw new Error("Firebase unavailable");

            const newAnswerRef = db.ref(`answers/${dayKey}`).push();
            await newAnswerRef.set({
              age,
              answer: text,
              status: "pending",
              timestamp: firebase.database.ServerValue.TIMESTAMP,
              qIndex: safeIndex
            });

            if (form?.contains(document.activeElement)) document.activeElement.blur();
            if (ageField) ageField.value = "";
            if (textField) textField.value = "";
            updateCharCount();

     saveMyPending({
              uid: newAnswerRef.key || "",
              age,
              answer: text,
              timestamp: Date.now(),
              qIndex: safeIndex
            });
            const cleanMine = text.replace(/\s+/g, " ").trim();
            paintSneakPeek({
              badge: "⏳ Η δική σου απάντηση (σε έλεγχο):",
              txt: cleanMine.length > 86 ? cleanMine.slice(0, 85) + "…" : cleanMine
            });
           try {
              const prevSub = parseInt(localStorage.getItem(subCntKey) || "0", 10) || 0;
              localStorage.setItem(subCntKey, String(prevSub + 1));
              localStorage.setItem(doneKey, "1");
              sessionStorage.removeItem(countCacheKey);
              sessionStorage.removeItem("dimper_wall_ans_v2");
            } catch (err) {}
            const rewardMessages = [
              "Αποστολή Εξετελέσθη! ✔️ Κέρδισες +10 πόντους Φαντασίας!",
              "Ξεκλείδωσες τη σημερινή μνήμη! 🗝️ Μπράβο!",
              "Level Up! 🌟 Η απάντησή σου αποθηκεύτηκε!",
              "Τρομερή ιδέα! 🚀 +20XP Δημιουργικότητας!",
              "Τέλεια! 🎯 Κέρδισες το Χρυσό Αστέρι της ημέρας!"
            ];
            const randomMsg = rewardMessages[Math.floor(Math.random() * rewardMessages.length)];

            if (successMsg) {
              successMsg.textContent = randomMsg;
              successMsg.hidden = false;
              successMsg.style.display = "";
            }

            setTimeout(() => {
              if (successMsg) successMsg.hidden = true;
              btnSubmit.textContent = "🚀 Αποστολή Απάντησης";
              btnSubmit.disabled = false;
              syncAllVotedStates(true);
            }, 2600);
          } catch (err) {
            alert("Σφάλμα κατά την αποστολή. Δοκίμασε ξανά.");
            btnSubmit.textContent = "🚀 Αποστολή Απάντησης";
            btnSubmit.disabled = false;
          }
        };

        btnSubmit.addEventListener("click", handleSubmit);
        ageField?.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            textField?.focus();
          }
        });
      }
    });
  };

  const bootStudentQuiz = () => {
    const boxes = [
      document.getElementById("mobile-quiz-wrapper"),
      document.getElementById("pc-quiz-wrapper")
    ].filter(Boolean);
    if (!boxes.length) return;
    observeNearStable(boxes, initStudentQuiz, "350px");
  };

  scheduleBelowFold(bootStudentQuiz);
})();

;(() => {
  "use strict";
  if (!("IntersectionObserver" in window)) return;
  const initOffscreenAnimSaver = () => {
const targets = document.querySelectorAll(
      ".jukebox-container, .glass-bell-tracker, #school-alert-bar"
    );
    if (!targets.length) return;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        entry.target.classList.toggle("offscreen-paused", !entry.isIntersecting);
      });
    }, { rootMargin: "150px 0px" });
    targets.forEach(el => obs.observe(el));
  };
  scheduleBelowFold(initOffscreenAnimSaver);
})();
