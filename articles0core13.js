// photo
;(() => {
  "use strict";
  window._initDocPath = window.location.pathname;
  window._initDocSearch = window.location.search;
  window._isHomeFeedDoc = (window._initDocPath === "/" || window._initDocPath === "");
let activeId = null;
  let activeClose = null;
  let activeContainer = null;
  let ignoreNextPop = false;
  const modalStack = [];

  const clearActiveModal = () => {
    while (modalStack.length > 0) {
      const st = modalStack.pop();
      try { st.close?.(true); } catch (e) {}
    }
    activeId = null;
    activeClose = null;
    activeContainer = null;
    document.body?.classList.remove("ui-modal-open");
  };

  const popOrClearModal = () => {
    if (modalStack.length > 0) {
      const prev = modalStack.pop();
      activeId = prev.id;
      activeClose = prev.close;
      activeContainer = prev.container;
      document.body?.classList.add("ui-modal-open");
    } else {
      clearActiveModal();
    }
  };

  window.addEventListener("popstate", (e) => {
    if (ignoreNextPop) {
      ignoreNextPop = false;
      e.stopImmediatePropagation();
      return;
    }
    if (activeId) {
      const fn = activeClose;
      popOrClearModal();
      e.stopImmediatePropagation();
      fn?.(true);
    }
  }, true);

  window.addEventListener("pageshow", (e) => {
    if (e.persisted && activeId) {
      const fn = activeClose;
      clearActiveModal();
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
    let dest = link.href;
    if (/(?:^|[?&])m=1(?:&|$)/.test(window._initDocSearch || window.location.search)) {
      try {
        const u = new URL(dest, window.location.origin);
        if (u.hostname === window.location.hostname && !u.searchParams.has("m")) {
          u.searchParams.set("m", "1");
          dest = u.toString();
        }
      } catch (err) {}
    }
    const isSamePageParent = dest.includes("#fb-post-") && Boolean(window._isHomeFeedDoc);
    const fn = activeClose;
    const wasGuarded = Boolean(window.history.state && window.history.state._mbg === activeId);
    clearActiveModal();
    fn?.(true);
  if (window._interceptVtourUrl?.(dest) || window._interceptCampusUrl?.(dest)) {
      e.stopImmediatePropagation();
      return;
    }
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
        document.body?.classList.add("ui-modal-open");
        return;
      }
    const canStack = (id === "vtour" && activeId === "campus");
      const hadOther = Boolean(!canStack && !ignoreNextPop && window.history.state && window.history.state._mbg);
      if (activeId && activeId !== id) {
        if (canStack) modalStack.push({ id: activeId, close: activeClose, container: activeContainer });
        else activeClose?.(true);
      }
      activeId = id;
      activeClose = closeFn;
      activeContainer = containerEl;
      document.body?.classList.add("ui-modal-open");
      try {
        const prev = (window.history.state && typeof window.history.state === "object") ? window.history.state : {};
        if (hadOther) window.history.replaceState({ ...prev, _mbg: id }, "");
        else window.history.pushState({ ...prev, _mbg: id }, "");
      } catch (err) {}
    },
    close: (id) => {
      if (activeId !== id) return;
      popOrClearModal();
      if (window.history.state && window.history.state._mbg === id) {
        ignoreNextPop = true;
        try { window.history.back(); } catch (err) { ignoreNextPop = false; }
        setTimeout(() => { ignoreNextPop = false; }, 350);
      }
    },
navigateTo: (id, rawDest) => {
      let dest = rawDest;
      if (dest && /(?:^|[?&])m=1(?:&|$)/.test(window._initDocSearch || window.location.search)) {
        try {
          const u = new URL(dest, window.location.origin);
          if (u.hostname === window.location.hostname && !u.searchParams.has("m")) {
            u.searchParams.set("m", "1");
            dest = u.toString();
          }
        } catch (err) {}
      }
      const isSamePageParent = String(dest || "").includes("#fb-post-") && Boolean(window._isHomeFeedDoc);
      const fn = activeId === id ? activeClose : null;
      const wasGuarded = Boolean(window.history.state && window.history.state._mbg === id);
      if (activeId === id) clearActiveModal();
      fn?.(true);
  if (window._interceptVtourUrl?.(dest) || window._interceptCampusUrl?.(dest)) return;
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
      if (
        /\.(?:jpe?g|png|gif|webp|svg|pdf|docx?|xlsx?|pptx?|zip|rar|mp3|mp4)(?:[?#]|$)/i.test(destUrl.pathname) ||
        /\/download\/?$/i.test(destUrl.pathname) ||
        /[?&](?:export=download|download=1)\b/i.test(destUrl.search)
      ) return;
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
  const MGS_LS_KEY = "mgs_hidden_until_v1";
  const MGS_SS_KEY = "mgs_tab_hidden";
  const MGS_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

  window._isMobSwitchHidden = () => {
    try {
      const raw = localStorage.getItem(MGS_LS_KEY);
      if (raw !== null) {
        const exp = parseInt(raw, 10) || 0;
        if (exp > Date.now()) return true;
        localStorage.removeItem(MGS_LS_KEY);
        try { sessionStorage.removeItem(MGS_SS_KEY); } catch (e2) {}
        return false;
      }
    } catch (e) {}
    try { return sessionStorage.getItem(MGS_SS_KEY) === "1"; } catch (e) { return false; }
  };

  window._setMobSwitchHidden = (hidden) => {
    try {
      if (hidden) localStorage.setItem(MGS_LS_KEY, String(Date.now() + MGS_WEEK_MS));
      else localStorage.removeItem(MGS_LS_KEY);
      try { sessionStorage.removeItem(MGS_SS_KEY); } catch (e2) {}
      return;
    } catch (e) {}
    try {
      if (hidden) sessionStorage.setItem(MGS_SS_KEY, "1");
      else sessionStorage.removeItem(MGS_SS_KEY);
    } catch (e) {}
  };

  if (window.location.pathname !== "/") return;
  const preApplyHiddenGadgets = () => {
    if (document.body?.classList.contains("mob-gadgets-hidden")) return;
    if (!window._isMobSwitchHidden()) return;
    const mainSection = document.getElementById("main");
    if (!mainSection || !document.body) return;
   mainSection.querySelectorAll(".school-stats-wrapper, .fb-pro-v1, .callout-action").forEach(el => {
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
    const SCALE = 2.2;
    let activeImg = null;
    let baseW = 0, baseH = 0, baseCx = 0, baseCy = 0;
    let tx = 0, ty = 0;
    let panOn = false, wasPanned = false;
    let startX = 0, startY = 0, startTx = 0, startTy = 0;
    let panRaf = null, lastTouchZoomTs = 0;

    const syncVars = (img, panning) => {
      if (!img) return;
      img.classList.toggle("is-lb-panning", panning);
      img.style.setProperty("--lb-tx", `${tx.toFixed(1)}px`);
      img.style.setProperty("--lb-ty", `${ty.toFixed(1)}px`);
      img.style.setProperty("--lb-sc", String(SCALE));
    };

    const clampPan = (nx, ny) => {
      const vw = window.innerWidth || document.documentElement.clientWidth || 360;
      const vh = window.innerHeight || document.documentElement.clientHeight || 640;
      const zw = baseW * SCALE;
      const zh = baseH * SCALE;
      if (zw > vw - 32) {
        nx = Math.max(vw - 16 - baseCx - zw / 2, Math.min(16 - baseCx + zw / 2, nx));
      } else {
        nx = (vw / 2) - baseCx;
      }
      if (zh > vh - 48) {
        ny = Math.max(vh - 24 - baseCy - zh / 2, Math.min(24 - baseCy + zh / 2, ny));
      } else {
        ny = (vh / 2) - baseCy;
      }
      return [nx, ny];
    };

    window._isLbZoomed = () => Boolean(activeImg && activeImg.isConnected && activeImg.classList.contains("is-lb-zoomed"));

    window._resetLbZoom = (img = activeImg) => {
      if (panRaf) { cancelAnimationFrame(panRaf); panRaf = null; }
      panOn = false;
      const target = img || activeImg;
      if (target) {
        target.classList.remove("is-lb-zoomed", "is-lb-panning");
        target.style.removeProperty("--lb-tx");
        target.style.removeProperty("--lb-ty");
        target.style.removeProperty("--lb-sc");
      }
      if (!img || img === activeImg) activeImg = null;
    };

    const toggleAt = (img, cx, cy) => {
      if (!img || !img.complete || img.naturalWidth <= 0) return;
      if (activeImg === img && img.classList.contains("is-lb-zoomed")) {
        window._resetLbZoom(img);
        return;
      }
      if (activeImg && activeImg !== img) window._resetLbZoom(activeImg);
      const r = img.getBoundingClientRect();
      if (r.width < 40 || r.height < 40) return;
      baseW = r.width;
      baseH = r.height;
      baseCx = r.left + baseW / 2;
      baseCy = r.top + baseH / 2;
      [tx, ty] = clampPan(-(SCALE - 1) * (cx - baseCx), -(SCALE - 1) * (cy - baseCy));
      activeImg = img;
      img.classList.add("is-lb-zoomed");
      syncVars(img, false);
    };

    window.addEventListener("resize", () => {
      if (window._isLbZoomed()) window._resetLbZoom();
    }, { passive: true });

    window._attachLbZoom = (overlayEl, getImg) => {
      if (!overlayEl || overlayEl.dataset.lbZoomBound === "1") return;
      overlayEl.dataset.lbZoomBound = "1";

      let lastTapTs = 0, lastTapX = 0, lastTapY = 0;
      let tapDownX = 0, tapDownY = 0, hadMulti = false;

      overlayEl.addEventListener("dblclick", (e) => {
        if (Date.now() - lastTouchZoomTs < 500) return;
        const img = getImg();
        if (!img || e.target !== img) return;
        e.preventDefault();
        e.stopPropagation();
        toggleAt(img, e.clientX, e.clientY);
      });

      overlayEl.addEventListener("touchstart", (e) => {
        const img = getImg();
        if (!img || e.touches.length > 1) {
          hadMulti = true;
          panOn = false;
          return;
        }
        hadMulti = false;
        const t = e.touches[0];
        tapDownX = t.clientX;
        tapDownY = t.clientY;
        if (activeImg === img && img.classList.contains("is-lb-zoomed") && e.target === img) {
          panOn = true;
          wasPanned = false;
          startX = t.clientX;
          startY = t.clientY;
          startTx = tx;
          startTy = ty;
        }
      }, { passive: true });

      overlayEl.addEventListener("touchmove", (e) => {
        if (!panOn || e.touches.length > 1) { panOn = false; return; }
        const t = e.touches[0];
        const dx = t.clientX - startX;
        const dy = t.clientY - startY;
        if (!wasPanned && Math.hypot(dx, dy) > 5) wasPanned = true;
        if (!panRaf) {
          panRaf = window.requestAnimationFrame(() => {
            panRaf = null;
            if (!panOn || !activeImg) return;
            [tx, ty] = clampPan(startTx + dx, startTy + dy);
            syncVars(activeImg, true);
          });
        }
      }, { passive: true });

      overlayEl.addEventListener("touchend", (e) => {
        if (panOn) {
          panOn = false;
          if (activeImg) activeImg.classList.remove("is-lb-panning");
        }
        if (hadMulti || e.touches.length > 0 || (window.visualViewport && window.visualViewport.scale > 1.01)) {
          if (e.touches.length === 0) hadMulti = false;
          return;
        }
        const img = getImg();
        const t = e.changedTouches?.[0];
        if (!img || !t || e.target !== img) { lastTapTs = 0; return; }
        if (Math.hypot(t.clientX - tapDownX, t.clientY - tapDownY) > 14) return;

        const now = Date.now();
        if (now - lastTapTs < 290 && Math.hypot(t.clientX - lastTapX, t.clientY - lastTapY) < 42) {
          lastTapTs = 0;
          lastTouchZoomTs = now;
          if (navigator.vibrate) navigator.vibrate(10);
          toggleAt(img, t.clientX, t.clientY);
        } else {
          lastTapTs = now;
          lastTapX = t.clientX;
          lastTapY = t.clientY;
        }
      }, { passive: true });

      overlayEl.addEventListener("mousedown", (e) => {
        const img = getImg();
        if (e.button !== 0 || !img || e.target !== img || activeImg !== img || !img.classList.contains("is-lb-zoomed")) return;
        e.preventDefault();
        panOn = true;
        wasPanned = false;
        startX = e.clientX;
        startY = e.clientY;
        startTx = tx;
        startTy = ty;

        const onMove = (ev) => {
          if (!panOn) return;
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;
          if (!wasPanned && Math.hypot(dx, dy) > 5) wasPanned = true;
          if (!panRaf) {
            panRaf = window.requestAnimationFrame(() => {
              panRaf = null;
              if (!panOn || !activeImg) return;
              [tx, ty] = clampPan(startTx + dx, startTy + dy);
              syncVars(activeImg, true);
            });
          }
        };
        const onUp = () => {
          window.removeEventListener("mousemove", onMove);
          window.removeEventListener("mouseup", onUp);
          panOn = false;
          if (activeImg) activeImg.classList.remove("is-lb-panning");
          if (wasPanned) {
            wasPanned = false;
            window.addEventListener("click", (ce) => {
              ce.stopPropagation();
              ce.preventDefault();
            }, { capture: true, once: true });
          }
        };
        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup", onUp);
      });
    };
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
const _reactionsTsMap = new Map();
const _inflightReactions = new Map();
const REACTIONS_SS_KEY = "dimper_reactions_cache_v1";
const REACTIONS_MAX_ENTRIES = 100;
let _reactionsSsLoaded = false;
let _reactionsPersistQueued = false;
let _reactionsPersistTimer = null;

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
        _reactionsTsMap.set(k, parsed[k].ts);
      }
    });
  } catch (e) {}
};

const flushReactionsSsNow = () => {
  if (!_reactionsPersistQueued) return;
  _reactionsPersistQueued = false;
  clearTimeout(_reactionsPersistTimer);
  _reactionsPersistTimer = null;
  try {
    const obj = Object.create(null);
    const now = Date.now();
    _reactionsMemCache.forEach((val, key) => {
      const ts = _reactionsTsMap.get(key) || now;
      if (now - ts < 180000) obj[key] = { ts, d: val };
    });
    sessionStorage.setItem(REACTIONS_SS_KEY, JSON.stringify(obj));
  } catch (e) {}
};
window.addEventListener("pagehide", flushReactionsSsNow);

const scheduleReactionsSsFlush = () => {
  if (_reactionsPersistQueued) return;
  _reactionsPersistQueued = true;
  const runWhenCalm = () => {
    _reactionsPersistTimer = null;
    if (!_reactionsPersistQueued) return;
    if (_isPageScrollingNow || performance.now() < _fastScrollingUntil) {
      _reactionsPersistTimer = setTimeout(runWhenCalm, 240);
      return;
    }
    if (window.requestIdleCallback) {
      window.requestIdleCallback(flushReactionsSsNow, { timeout: 1500 });
    } else {
      flushReactionsSsNow();
    }
  };
  _reactionsPersistTimer = setTimeout(runWhenCalm, 320);
};

const saveReactionsCache = (safePostId, data) => {
  const clean = {
    love: Number(data?.love) || 0,
    funny: Number(data?.funny) || 0,
    wow: Number(data?.wow) || 0
  };
  if (_reactionsMemCache.has(safePostId)) {
    _reactionsMemCache.delete(safePostId);
    _reactionsTsMap.delete(safePostId);
  } else if (_reactionsMemCache.size >= REACTIONS_MAX_ENTRIES) {
    const oldestKey = _reactionsMemCache.keys().next().value;
    _reactionsMemCache.delete(oldestKey);
    _reactionsTsMap.delete(oldestKey);
  }
  _reactionsMemCache.set(safePostId, clean);
  _reactionsTsMap.set(safePostId, Date.now());
  scheduleReactionsSsFlush();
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
  const val = Number(newCount) || 0;
  if (_reactionsMemCache.has(safePostId)) {
    saveReactionsCache(safePostId, { ..._reactionsMemCache.get(safePostId), [type]: val });
  } else {
    fetchPostReactionsLite(safePostId).then((d) => {
      saveReactionsCache(safePostId, { ...d, [type]: Math.max(Number(d?.[type]) || 0, val) });
    });
  }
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

[
  "dimper_books_json_v1", "dimper_live_radar_v1", "dimper_eort_dict_v1",
  "dimper_hmero_quotes_v1", "dimper_diakopek_v1", "dimper_grif_v1",
  "dimper_kf_v1", "dimper_myth_v1"
].forEach(k => { try { sessionStorage.removeItem(k); } catch (e) {} });

const _sharedNearPools = new Map();
const _activeNearTasks = new Set();
const _parkedSwitchTasks = new Set();

const _isHiddenByMobSwitch = (el) => Boolean(
  document.body?.classList.contains("mob-gadgets-hidden") &&
  (document.body.classList.contains("mobile") || window.innerWidth <= 768) &&
  el &&
  (el.id === "history-wrapper-container-mobile" ||
    el.closest("#main > .widget:not(#HTML14):not(#HTML16):not(#HTML5):not(#Blog1):not(.mgs-keep-visible)"))
);
const _getNearBucket = (bucketPx) => {
  let b = _sharedNearPools.get(bucketPx);
  if (b) return b;
  b = {
    marginPx: bucketPx,
    obs: null,
    elTasks: new Map(),
    ensureObs: () => {
      if (b.obs) return b.obs;
      b.obs = new IntersectionObserver((entries) => {
        const hitTasks = new Set();
        const missTasks = new Set();
        for (let i = 0; i < entries.length; i++) {
          const en = entries[i];
          const set = b.elTasks.get(en.target);
          if (!set) continue;
          set.forEach(t => {
            if (!t.booted) (en.isIntersecting ? hitTasks : missTasks).add(t);
          });
        }
        const now = performance.now();
        hitTasks.forEach(t => {
          if (t.booted) return;
          if (now < _fastScrollingUntil) t.scheduleCheck(160);
          else t.fire();
        });
        missTasks.forEach(t => {
          if (!t.booted && !hitTasks.has(t) && t.dwellTimer && !t.isStillNear()) {
            clearTimeout(t.dwellTimer);
            t.dwellTimer = null;
          }
        });
      }, { rootMargin: `${bucketPx}px 0px` });
      return b.obs;
    }
  };
  _sharedNearPools.set(bucketPx, b);
  return b;
};

const _detachNearTask = (task) => {
  if (task.dwellTimer) {
    clearTimeout(task.dwellTimer);
    task.dwellTimer = null;
  }
  _activeNearTasks.delete(task);
  const b = task.bucket;
  if (!b) return;
  for (let i = 0; i < task.list.length; i++) {
    const el = task.list[i];
    const set = b.elTasks.get(el);
    if (!set) continue;
    set.delete(task);
    if (set.size === 0) {
      b.elTasks.delete(el);
      b.obs?.unobserve(el);
    }
  }
  if (b.elTasks.size === 0 && b.obs) {
    b.obs.disconnect();
    b.obs = null;
  }
};

const _attachNearTask = (task) => {
  if (task.booted) return;
  _parkedSwitchTasks.delete(task);
  _activeNearTasks.add(task);
  const b = task.bucket;
  const obs = b.ensureObs();
  let sharedExisting = false;
  for (let i = 0; i < task.list.length; i++) {
    const el = task.list[i];
    let set = b.elTasks.get(el);
    if (!set) {
      b.elTasks.set(el, new Set([task]));
      obs.observe(el);
    } else {
      set.add(task);
      sharedExisting = true;
    }
  }
  if (sharedExisting && task.isStillNear()) {
    if (performance.now() < _fastScrollingUntil) task.scheduleCheck(160);
    else task.fire();
  }
};

window.addEventListener("mobGadgetsVisibility", (ev) => {
  const hidden = Boolean(ev?.detail?.hidden);
  if (hidden) {
    Array.from(_activeNearTasks).forEach(task => {
      if (!task.booted && task.list.every(_isHiddenByMobSwitch)) {
        _detachNearTask(task);
        _parkedSwitchTasks.add(task);
      }
    });
  } else if (_parkedSwitchTasks.size > 0) {
    Array.from(_parkedSwitchTasks).forEach(task => {
      if (!task.booted && !task.list.every(_isHiddenByMobSwitch)) {
        _attachNearTask(task);
      }
    });
  }
});

window._onPageExit?.((isFinal) => {
  if (!isFinal) return;
  _belowFoldQueue.length = 0;
  _belowFoldScheduled = false;
  _stableBootQueue.length = 0;
  if (_stableBootRaf) { cancelAnimationFrame(_stableBootRaf); _stableBootRaf = null; }
  _activeNearTasks.forEach(t => { if (t.dwellTimer) clearTimeout(t.dwellTimer); });
  _activeNearTasks.clear();
  _parkedSwitchTasks.clear();
  _sharedNearPools.forEach(b => { b.obs?.disconnect(); b.obs = null; b.elTasks.clear(); });
  if (_reactionsDb) { try { _reactionsDb.goOffline(); } catch (e) {} }
});

const observeNearStable = (elements, bootFn, rootMargin = "350px") => {
  const list = (Array.isArray(elements) ? elements : [elements]).filter(Boolean);
  if (!list.length) return;
  if (!("IntersectionObserver" in window)) {
    enqueueWidgetBoot(bootFn);
    return;
  }
  const rawPx = parseInt(rootMargin, 10) || 350;
  const bucketPx = rawPx >= 600 ? 800 : 350;
  const bucket = _getNearBucket(bucketPx);

  const task = {
    list,
    bootFn,
    bucket,
    booted: false,
    dwellTimer: null,
    isStillNear: () => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      return list.some(el => {
        const r = el.getBoundingClientRect();
        return (r.width > 0 || r.height > 0) && r.bottom >= -bucketPx && r.top <= vh + bucketPx;
      });
    },
    fire: () => {
      if (task.booted) return;
      task.booted = true;
      _detachNearTask(task);
      enqueueWidgetBoot(bootFn);
    },
    scheduleCheck: (delay) => {
      if (task.dwellTimer || task.booted) return;
      task.dwellTimer = setTimeout(() => {
        task.dwellTimer = null;
        if (task.booted || !task.isStillNear()) return;
        if (performance.now() < _fastScrollingUntil) {
          task.scheduleCheck(120);
          return;
        }
        task.fire();
      }, delay);
    }
  };

  if (list.every(_isHiddenByMobSwitch)) {
    _parkedSwitchTasks.add(task);
    return;
  }
  _attachNearTask(task);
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

const styleW = (img.style?.width && img.style.width.includes("px")) ? parseInt(img.style.width, 10) : 0;
  const effW = styleW || attrW;
  const knownW = origW || attrW || urlW;
  const knownH = origH || attrH || urlH;
  const isTinyInline = effW > 0 && effW <= 200 && (!knownH || knownH <= knownW * 1.2);
  const isLandscape = knownW > 0 && knownH > 0 && knownW > knownH * 1.05;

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
  const canUpgradePortrait = !isTinyInline && (origW >= 600 || hasFullLink);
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
let _tblEdgeRo = null;
const _tblMetaMap = new WeakMap();
const _syncTableFrameEdges = (wrap, recalc = false) => {
  const st = _tblMetaMap.get(wrap);
  if (!st) return;
  if (recalc) st.maxLeft = Math.max(0, wrap.scrollWidth - wrap.clientWidth);
  const sl = wrap.scrollLeft;
  const nextL = st.maxLeft > 4 && sl > 4;
  const nextR = st.maxLeft > 4 && sl < st.maxLeft - 4;
  if (nextL !== st.hasL) { st.hasL = nextL; st.frame.classList.toggle("has-scroll-left", nextL); }
  if (nextR !== st.hasR) { st.hasR = nextR; st.frame.classList.toggle("has-scroll-right", nextR); }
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

   const frame = document.createElement("div");
    frame.className = "post-table-frame";
    const wrap = document.createElement("div");
    wrap.className = maxCols >= 3 ? "post-table-scroll is-wide-table" : "post-table-scroll";
    parent.insertBefore(frame, tbl);
    wrap.appendChild(tbl);
    frame.appendChild(wrap);
  }

  const wraps = root.querySelectorAll(".post-table-frame > .post-table-scroll");
  for (let w = 0; w < wraps.length; w++) {
    const wrap = wraps[w];
    if (_tblMetaMap.has(wrap)) continue;
    const st = { frame: wrap.parentElement, maxLeft: 0, hasL: false, hasR: false, raf: 0 };
    _tblMetaMap.set(wrap, st);
    wrap.addEventListener("scroll", () => {
      if (st.raf) return;
      st.raf = window.requestAnimationFrame(() => {
        st.raf = 0;
        _syncTableFrameEdges(wrap, false);
      });
    }, { passive: true });
    if ("ResizeObserver" in window) {
      if (!_tblEdgeRo) {
        _tblEdgeRo = new ResizeObserver((entries) => {
          for (let k = 0; k < entries.length; k++) _syncTableFrameEdges(entries[k].target, true);
        });
      }
      _tblEdgeRo.observe(wrap);
    } else {
      window.requestAnimationFrame(() => _syncTableFrameEdges(wrap, true));
    }
  }
};

const _dropCapLeadRe = /^[Α-Ωα-ωΆ-Ώά-ώA-Za-z](?:[Α-Ωα-ωΆ-Ώά-ώA-Za-z]|\s+[Α-Ωα-ωΆ-Ώά-ώA-Za-z])/;
const _dcStopTagRe = /^(?:UL|OL|TABLE|BLOCKQUOTE|FIGURE|H[1-6]|BUTTON|FORM|HR|IMG|IFRAME|VIDEO|AUDIO)$/;
const _dcBreakTagRe = /^(?:BR|P|DIV|UL|OL|TABLE|BLOCKQUOTE|FIGURE|H[1-6]|HR)$/;
const _firstPostLeadChars = (root) => {
  let buf = "", started = false;
  const walk = (node) => {
    for (let c = node.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) {
        const v = c.nodeValue || "";
        const t = started ? v : v.trimStart();
        if (!t) continue;
        started = true;
        buf += t;
        if (buf.length >= 55) return true;
      } else if (c.nodeType === 1) {
        const tg = c.tagName;
        if (tg === "SCRIPT" || tg === "STYLE" || tg === "NOSCRIPT" || tg === "SVG") continue;
        if (c.hasAttribute("data-no-dropcap") || c.classList.contains("tr-caption-container") || c.classList.contains("yt-lite-box")) {
          if (!started) buf = "#";
          return true;
        }
        if (!started && _dcStopTagRe.test(tg)) { buf = "#"; return true; }
        if (started && (_dcBreakTagRe.test(tg) || _dcStopTagRe.test(tg))) return true;
        if (walk(c)) return true;
        if (started && (tg === "P" || tg === "DIV")) return true;
      }
    }
    return false;
  };
  walk(root);
  return buf.replace(/\s+/g, " ").trim();
};
const guardPostDropCap = (root) => {
  if (!root) return;
  const bodies = root.classList?.contains("post-body") ? [root] : (root.querySelectorAll ? root.querySelectorAll(".post > .post-body") : []);
  for (let i = 0; i < bodies.length; i++) {
    const pb = bodies[i];
    if (pb.classList.contains("no-dropcap")) continue;
    const lead = _firstPostLeadChars(pb);
    if (lead.length < 45 || !_dropCapLeadRe.test(lead)) pb.classList.add("no-dropcap");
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
  guardPostDropCap(root);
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

window._stopSchoolTts?.();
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
  const POSTS_KEY = "dimper_posts_sum_v3";
  const POSTS_HEAD_KEY = "dimper_posts_head_v1";
  const POSTS_P1_KEY = "dimper_posts_p1_v1";
  let forcePostsVerify = false;
const purgeTransientPostCaches = () => {
    window._dimperFastBodyMap = null;
    try { localStorage.removeItem(POSTS_P1_KEY); } catch (e) {}
    [
      "dimper_slider_v4", "dimper_slider_rest_v4",
      "dimper_slider_v5", "dimper_slider_rest_v5", "dimper_ticker_v1",
      "dimper_auto_alert_v1", "dimper_dimofi_v3", "dimper_eksipnes_v2",
      "dimper_syndesmoi_v2", "dimper_stc_pool_v1", "dimper_stc_card_v3",
      "dimper_mob_snip_v1", POSTS_P1_KEY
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
          const rawSl = sessionStorage.getItem("dimper_slider_v5");
          if (rawSl) {
            const pSl = JSON.parse(rawSl);
            if (Array.isArray(pSl?.entries) && pSl.entries.length && !pSl.entries.some(en => en.link?.some(l => l.href && l.href.includes(topPath)))) {
              stale = true;
            }
          }
          const rawHd = localStorage.getItem(POSTS_HEAD_KEY) || sessionStorage.getItem(POSTS_HEAD_KEY);
          if (rawHd) {
            const pHd = JSON.parse(rawHd);
            if (Array.isArray(pHd?.urls) && pHd.urls.length && !pHd.urls.some(u => u && u.includes(topPath))) {
              stale = true;
            }
          }
        } catch (e) {}
      if (stale) {
          window._dimperFastFeedPromise = null;
          purgeTransientPostCaches();
          memPosts = null;
          memFirstPage = null;
          try {
            localStorage.removeItem(POSTS_KEY);
            localStorage.removeItem(POSTS_HEAD_KEY);
            sessionStorage.removeItem(POSTS_KEY);
            sessionStorage.removeItem(POSTS_HEAD_KEY);
          } catch (e) {}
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
  let memPostsChkTs = 0;
let postsFreshChecking = false;
  let p1FreshChecking = false;
  let oldPostsCleaned = false;
  const txtDec = document.createElement("textarea");

  const writeHeadMeta = (items, upd, ts) => {
    if (!Array.isArray(items) || !items.length) return;
    const hPayload = JSON.stringify({ ts: ts || Date.now(), upd: upd || "", urls: items.slice(0, 15).map(it => it[2] || "") });
    try { localStorage.setItem(POSTS_HEAD_KEY, hPayload); }
    catch (e) { try { sessionStorage.setItem(POSTS_HEAD_KEY, hPayload); } catch (e2) {} }
  };

  const persistP1Cache = (obj) => {
    if (!obj?.items?.length) return;
    const payload = JSON.stringify(obj);
    try {
      localStorage.setItem(POSTS_P1_KEY, payload);
      sessionStorage.removeItem(POSTS_P1_KEY);
    } catch (e) {
      try { sessionStorage.setItem(POSTS_P1_KEY, payload); } catch (e2) {}
    }
  };

  const readP1Cache = () => {
    if (memFirstPage && (Date.now() - memFirstPage.ts < 86400000)) return memFirstPage;
    try {
      const raw = localStorage.getItem(POSTS_P1_KEY) || sessionStorage.getItem(POSTS_P1_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (Date.now() - parsed.ts < 86400000) && Array.isArray(parsed.items) && parsed.items.length) {
          memFirstPage = parsed;
          return memFirstPage;
        }
      }
    } catch (e) {}
    return null;
  };

  const readPostsCache = () => {
    if (memPosts) return { items: memPosts, upd: memPostsUpd, ts: memPostsTs, chkTs: memPostsChkTs };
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
      let hdTs = 0;
        let hdMismatch = false;
        try {
          const rawHd = localStorage.getItem(POSTS_HEAD_KEY) || sessionStorage.getItem(POSTS_HEAD_KEY);
          if (rawHd) {
            const pHd = JSON.parse(rawHd);
            if (pHd?.upd && memPostsUpd && pHd.upd !== memPostsUpd) hdMismatch = true;
            else hdTs = pHd?.ts || 0;
          }
        } catch (e2) {}
        if (hdMismatch) {
          forcePostsVerify = true;
          memPostsChkTs = 1;
        } else {
          memPostsChkTs = Math.max(memPostsTs, hdTs);
          if (!hdTs) writeHeadMeta(memPosts, memPostsUpd, memPostsChkTs);
        }
        return { items: memPosts, upd: memPostsUpd, ts: memPostsTs, chkTs: memPostsChkTs };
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
    memPostsChkTs = memPostsTs;
    writeHeadMeta(items, memPostsUpd, memPostsChkTs);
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
      if (SharedBlogData._memBooks) return Promise.resolve(SharedBlogData._memBooks);
      if (booksPromise) return booksPromise;

      const v = Math.floor(Date.now() / 7200000);
      const fetchBooks = (cdn) => window._bgFetch(`${cdn}/gh/valantish-sys/pieria-map@main/vivliothiki3.json?v=${v}`).then(r => {
        if (!r.ok) throw new Error("HTTP");
        return r.json();
      });

      booksPromise = fetchBooks("https://cdn.jsdelivr.net")
        .catch((err) => (err?.name === "AbortError" ? Promise.reject(err) : fetchBooks("https://fastly.jsdelivr.net")))
        .then(data => {
          if (Array.isArray(data)) {
            SharedBlogData._memBooks = data;
            const cnt = data.reduce((n, b) => n + (b && b.title && b.book_url ? 1 : 0), 0);
            if (cnt > 0) {
              try { localStorage.setItem("dimper_books_cnt_v1", String(cnt)); } catch (e) {}
            }
            return data;
          }
          throw new Error("Invalid JSON");
        })
        .finally(() => { booksPromise = null; });

      return booksPromise;
    },

  getActionsPool: () => {
      if (memActionsPool && memActionsPool.length) return Promise.resolve(memActionsPool);
      if (actionsPoolPromise) return actionsPoolPromise;

      const POOL_KEY = "dimper_stc_pool_v1";
      const LABELS_KEY = "dimper_stc_labels_v1";
      try { sessionStorage.removeItem("dimper_scratch_v2"); } catch (e) {}

      const extractActions = (tuples) => (tuples || []).filter(tup => {
        const normCats = (tup[4] || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        return normCats.includes("δρασει") && tup[3];
      }).map(tup => ({ d: tup[0], t: tup[1], u: tup[2], i: tup[3], s: tup[5] || "" }));

    const cachedPosts = !forcePostsVerify ? readPostsCache()?.items : null;
      if (cachedPosts && cachedPosts.length) {
        const fromShared = extractActions(cachedPosts);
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
        const sharedCutMs = Date.now() - 300 * 86400000;
        const p1Shared = await SharedBlogData.getFirstPostsPage().catch(() => null);
        if (p1Shared?.items?.length) {
          const fromP1 = extractActions(p1Shared.items);
          const oldCnt = fromP1.filter(it => Date.parse(it.d) < sharedCutMs).length;
          if (fromP1.length > 0 && (p1Shared.complete || oldCnt >= 5)) {
            memActionsPool = fromP1;
            try { sessionStorage.setItem(POOL_KEY, JSON.stringify({ ts: Date.now(), items: fromP1 })); } catch (e) {}
            return fromP1;
          }
          if (!p1Shared.complete) {
            const allShared = await SharedBlogData.getAllPostsSummary().catch(() => null);
            const fromAll = extractActions(allShared);
            if (fromAll.length > 0) {
              memActionsPool = fromAll;
              try { sessionStorage.setItem(POOL_KEY, JSON.stringify({ ts: Date.now(), items: fromAll })); } catch (e) {}
              return fromAll;
            }
          }
        }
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
          const stripped = rawSum
            ? rawSum.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 220)
            : "";
          const snip = stripped ? decodeEntities(stripped).replace(/\s+/g, " ").trim().slice(0, 140) : "";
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

peekCachedPostsSummary: () => (!forcePostsVerify && (readPostsCache()?.items || readP1Cache()?.items)) || null,

    getLastPostsUpdated: () => {
      if (memPostsUpd) return memPostsUpd;
      try {
        const rawHd = localStorage.getItem(POSTS_HEAD_KEY) || sessionStorage.getItem(POSTS_HEAD_KEY);
        if (rawHd) return JSON.parse(rawHd)?.upd || "";
      } catch (e) {}
      return "";
    },

  invalidatePosts: () => {
      firstPagePromise = null;
      memFirstPage = null;
      postsSumPromise = null;
      memPosts = null;
      memPostsUpd = "";
      memPostsTs = 0;
      memPostsChkTs = 0;
      try {
        localStorage.removeItem(POSTS_KEY);
        localStorage.removeItem(POSTS_HEAD_KEY);
        localStorage.removeItem(POSTS_P1_KEY);
        sessionStorage.removeItem(POSTS_KEY);
        sessionStorage.removeItem(POSTS_HEAD_KEY);
        sessionStorage.removeItem(POSTS_P1_KEY);
      } catch (e) {}
    },

    notifyLatestPostUrl: (rawHref) => {
      if (!rawHref) return;
      let p = "";
      try { p = new URL(rawHref, window.location.origin).pathname; } catch (e) { return; }
      if (!p || p.includes("/2026/06/12.html")) return;
      let known = null;
      if (memPosts?.length) {
        known = memPosts.some(it => it[2] && it[2].includes(p));
      } else {
        try {
          const rawHd = localStorage.getItem(POSTS_HEAD_KEY) || sessionStorage.getItem(POSTS_HEAD_KEY);
          if (rawHd) {
            const pHd = JSON.parse(rawHd);
            if (Array.isArray(pHd?.urls) && pHd.urls.length) {
              known = pHd.urls.some(u => u && u.includes(p));
            }
          }
        } catch (e) {}
      }
      if (known === false) {
        purgeTransientPostCaches();
        SharedBlogData.invalidatePosts();
        forcePostsVerify = true;
      }
    },

    getFirstPostsPage: (bypassCache = false) => {
      if (!bypassCache) {
        const fullCached = !forcePostsVerify ? readPostsCache() : null;
        if (fullCached && fullCached.items.length) {
          if (Date.now() - (fullCached.chkTs || fullCached.ts) >= 300000) {
            SharedBlogData.getAllPostsSummary().catch(() => {});
          }
          return Promise.resolve({
            total: fullCached.items.length,
            upd: fullCached.upd,
            items: fullCached.items,
            complete: true
          });
        }
     if (!forcePostsVerify) {
          const p1Cached = readP1Cache();
          if (p1Cached) {
            if (Date.now() - (p1Cached.chkTs || p1Cached.ts) >= 300000 && !p1FreshChecking && !firstPagePromise) {
              p1FreshChecking = true;
              const idleP1 = window.requestIdleCallback || ((cb) => setTimeout(cb, 1200));
              idleP1(async () => {
                try {
                  const base = window.location.hostname.includes("blogspot.") ? "" : "https://dimperist.blogspot.com";
                  const r = await window._bgFetch(`${base}/feeds/posts/summary?alt=json&max-results=1&_cb=${Math.floor(Date.now() / 60000)}`, {}, 4000);
                  if (r.ok) {
                    const d = await r.json();
                    const latestUpd = d?.feed?.updated?.$t || "";
                    if (latestUpd && p1Cached.upd && latestUpd !== p1Cached.upd) {
                      memFirstPage = null;
                      purgeTransientPostCaches();
                      SharedBlogData.getFirstPostsPage(true).catch(() => {});
                    } else if (memFirstPage) {
                      memFirstPage.chkTs = Date.now();
                      writeHeadMeta(memFirstPage.items, memFirstPage.upd, memFirstPage.chkTs);
                      persistP1Cache(memFirstPage);
                    }
                  }
                } catch (e) {} finally {
                  p1FreshChecking = false;
                }
              });
            }
            return Promise.resolve(p1Cached);
          }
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
            const stripped = rawSum
              ? rawSum.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 260)
              : "";
            const snip = stripped ? decodeEntities(stripped).replace(/\s+/g, " ").trim().slice(0, 180) : "";
            items.push([dateStr, rawTitle, url, thumb, cats, snip]);
          }
         const complete = total <= items.length || total <= 150;
          const nowP1 = Date.now();
          memFirstPage = { ts: nowP1, chkTs: nowP1, total, upd: feedUpd, items, complete };
          if (items.length) {
            writeHeadMeta(items, feedUpd, nowP1);
            const sched = window.requestIdleCallback
              ? (cb) => window.requestIdleCallback(cb, { timeout: 1800 })
              : (cb) => setTimeout(cb, 120);
            sched(() => persistP1Cache(memFirstPage));
          }
     if (complete && items.length) {
            forcePostsVerify = false;
            writePostsCache(items, feedUpd);
          }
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
          const warmP1 = readP1Cache();
          const freshP1 = (warmP1 && (Date.now() - (warmP1.chkTs || warmP1.ts) < 300000)) ? warmP1 : null;
          const reuseP1 = !forcePostsVerify && (firstPagePromise || freshP1);
          const p1 = reuseP1
            ? await (firstPagePromise || Promise.resolve(freshP1))
            : await SharedBlogData.getFirstPostsPage(true);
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
        if ((forcePostsVerify || Date.now() - (cached.chkTs || cached.ts) >= 300000) && !postsFreshChecking && !postsSumPromise) {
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
                  memFirstPage = null;
                  purgeTransientPostCaches();
                  await fetchNetworkPosts();
                } else if (memPosts) {
                  memPostsChkTs = Date.now();
                  if (latestUpd) memPostsUpd = latestUpd;
                  writeHeadMeta(memPosts, memPostsUpd, memPostsChkTs);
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
  if (!rawUrl || !window._isHomeFeedDoc) return false;
  const hashIdx = String(rawUrl).indexOf("#fb-post-");
  if (hashIdx === -1) return false;
  clearTimeout(_navParentTimer);
  const hadExpandedArt = Boolean(window._closeExpandedForParentNav?.());
  const useReplace = Boolean(replaceState || hadExpandedArt);
  const targetHash = String(rawUrl).slice(hashIdx);
  const postId = targetHash.slice(1);
 const destUrl = (window._initDocPath || "/") + (window._initDocSearch || "") + targetHash;
  if (useReplace || (window.location.pathname + window.location.search + window.location.hash !== destUrl)) {
    try {
      window.history[useReplace ? "replaceState" : "pushState"]({ art: targetHash }, "", destUrl);
      window._artHistoryArmed = true;
    } catch (e) {}
  }
 const scrollAccurately = (elPost) => {
    if (window._parentNavInFlight === targetHash) window._parentNavInFlight = "";
    if (window._expandParentTarget) {
      window._expandParentTarget(elPost);
    } else {
      const localWrapper = elPost.querySelector(".local-content-wrapper");
      const localBtn = elPost.querySelector(".custom-read-more.local-read-more");
      if (localWrapper && localBtn && !localWrapper.classList.contains("is-open")) {
        localBtn.click();
      }
      window._DP?.load?.("articles").then(() => {
        if (elPost.isConnected) window._expandParentTarget?.(elPost);
      });
    }
    const noAnim = document.documentElement.classList.contains("a11y-no-animations");
    elPost.scrollIntoView({ behavior: noAnim ? "auto" : "smooth", block: "start" });
    _navParentTimer = setTimeout(() => {
      if (!elPost.isConnected || window._isNavLeaving?.()) return;
      if (Math.abs(elPost.getBoundingClientRect().top) > 120) {
        elPost.scrollIntoView({ behavior: noAnim ? "auto" : "smooth", block: "start" });
      }
    }, 440);
  };
  const existingEl = document.getElementById(postId);
  if (existingEl) {
    scrollAccurately(existingEl);
    return true;
  }
  window._parentNavInFlight = targetHash;
  window._ensureParentHashInjected?.();
  window._DP?.load?.("articles").then(() => {
    window._ensureParentHashInjected?.();
  });
  let tries = 0;
  const scrollWhenReady = () => {
    if (window._isNavLeaving?.() || window.location.hash !== targetHash) {
      if (window._parentNavInFlight === targetHash) window._parentNavInFlight = "";
      return;
    }
    const elPost = document.getElementById(postId);
    if (elPost) scrollAccurately(elPost);
    else if (++tries < 35) _navParentTimer = setTimeout(scrollWhenReady, 100);
    else if (window._parentNavInFlight === targetHash) window._parentNavInFlight = "";
  };
  scrollWhenReady();
  return true;
};

;(() => {
  "use strict";
  // slide83
  // slide83
  const IS_HOME_DOC = window.location.pathname === "/" || window.location.pathname === "";
  const HOME_BASE_URL = (window.location.pathname || "/") + window.location.search;
  const FEED_BASE = window.location.hostname.includes("blogspot.") ? "" : "https://dimperist.blogspot.com";
  const CONFIG = Object.freeze({
    feedUrlFast: `${FEED_BASE}/feeds/posts/default?alt=json&max-results=12`,
    feedUrlRest: `${FEED_BASE}/feeds/posts/default?alt=json&start-index=13&max-results=40`,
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
    YT_IMG: /(?:img\.youtube\.com|i\.ytimg\.com)\/vi(?:_webp)?\/([a-zA-Z0-9_-]{11})/,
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
    if (e?.type === 'error') {
      if (/-rw(\/|$)/.test(this.src)) {
        this.src = this.src.replace(/-rw(\/|$)/, '$1');
        return;
      }
      if (this.src.includes('maxresdefault.jpg')) {
        this.src = this.src.replace('maxresdefault.jpg', 'hqdefault.jpg');
        return;
      }
      if (this.dataset?.slSec === '1') {
        const sl = this.closest?.('.slide');
        this.closest?.('.slide-media-sec')?.remove();
        sl?.classList.remove('has-sec-img');
        return;
      }
      if (this.dataset?.slTrack === '1') {
        const sl = this.closest?.('.slide');
        const slideObj = sl && window.SliderManager?.slides?.find(s => s.el === sl);
        const tries = Number(this.dataset.tryIdx) || 0;
        if (slideObj && Array.isArray(slideObj.imgs) && slideObj.imgs.length > 1 && tries < 3) {
          slideObj.imgs.shift();
          this.dataset.tryIdx = String(tries + 1);
          const zBtn = sl.querySelector('.zoom-icon');
          if (zBtn && !zBtn.textContent.includes('▶️')) {
            const rem = slideObj.imgs.length;
            zBtn.classList.toggle('has-multi', rem > 1);
            zBtn.textContent = rem > 1 ? `🔍 ${rem}` : '🔍';
            zBtn.setAttribute('aria-label', rem > 1 ? `Προβολή ${rem} εικόνων` : 'Μεγέθυνση εικόνας');
          }
          if (slideObj.imgs.length < 2) {
            delete sl._secCandidate;
            sl.querySelector('.slide-media-sec')?.remove();
            sl.classList.remove('has-sec-img');
          } else {
            sl._secCandidate = slideObj.imgs[1];
          }
          delete sl.dataset.arLocked;
          this.src = Utils.upscaleImgUrl(slideObj.imgs[0]);
          return;
        }
        if (!this.dataset.defFb) {
          this.dataset.defFb = '1';
          if (sl) {
            delete sl._secCandidate;
            sl.classList.add('is-default-img');
            sl.classList.remove('has-sec-img');
            sl.querySelector('.slide-media-sec')?.remove();
            sl.querySelector('.zoom-icon')?.remove();
            delete sl.dataset.arLocked;
          }
          this.src = Utils.upscaleImgUrl(Utils.getRandomImg());
        }
      }
      return;
    }
    if (this.src.includes('maxresdefault.jpg') && this.naturalWidth <= 120) {
      this.src = this.src.replace('maxresdefault.jpg', 'hqdefault.jpg');
      return;
    }
    if (this.dataset?.slSec === '1' && !this.src.startsWith('data:') && this.naturalWidth > 2) {
      if (this.naturalHeight > this.naturalWidth * 1.12 || (this.naturalWidth < 220 && this.naturalHeight < 220)) {
        const sl = this.closest?.('.slide');
        this.closest?.('.slide-media-sec')?.remove();
        sl?.classList.remove('has-sec-img');
      }
      return;
    }
    if (this.dataset?.slTrack === '1' && !this.src.startsWith('data:') && this.naturalWidth > 2 && this.naturalHeight > 2) {
      const sl = this.closest?.('.slide');
      if (sl && sl.dataset.arLocked !== '1') {
        Utils.applySlideMediaLayout(sl, this.naturalWidth, this.naturalHeight, true);
      }
    }
  };

  const Utils = {
    getRandomImg: () => DEFAULT_IMAGES[Math.floor(Math.random() * DEFAULT_IMAGES.length)],

upscaleImgUrl: (url, desktopSize = '/s1200-rw/') => {
      const targetUrl = (!url || REGEX.FB.test(url)) ? Utils.getRandomImg() : url;
      const ytM = targetUrl.match(REGEX.YT_IMG);
      if (ytM?.[1]) return `https://img.youtube.com/vi/${ytM[1]}/maxresdefault.jpg`;
    const isLb = desktopSize === '/s1600-rw/' || desktopSize === '/s1080-rw/';
      const isSec = desktopSize === '/s640-rw/';
      const isMob = window.innerWidth <= 768;
      const wNum = isLb
        ? (isMob ? (_isLowMemMedia ? 1080 : 1440) : 1600)
        : (isSec ? (_isLowMemMedia ? 560 : 680) : (isMob ? (_isLowMemMedia ? 760 : 880) : 1200));
    const hNum = isLb
        ? (isMob ? (_isLowMemMedia ? 1920 : 2560) : 2600)
        : (isSec ? (_isLowMemMedia ? 420 : 520) : (isMob ? 960 : 1600));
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
      const ytM = url.match(REGEX.YT_IMG);
      if (ytM?.[1]) return `https://img.youtube.com/vi/${ytM[1]}/hqdefault.jpg`;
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

    _AR_CLASSES: ['ar-wide', 'ar-mid', 'ar-sq', 'ar-port', 'ar-banner'],
    _MONTHS_SL: ['Ιαν', 'Φεβ', 'Μαρ', 'Απρ', 'Μαΐ', 'Ιουν', 'Ιουλ', 'Αυγ', 'Σεπ', 'Οκτ', 'Νοε', 'Δεκ'],

  classifySlideAr: (w, h) => {
      const r = w / h;
      if (r > 2.48) return 'ar-banner';
      if (r >= 1.65) return 'ar-wide';
      if (r >= 1.22) return 'ar-mid';
      if (r >= 0.78) return 'ar-sq';
      return 'ar-port';
    },

 mountSecSlideImg: (slideEl, rawSecUrl) => {
      if (!slideEl || !rawSecUrl || slideEl.querySelector('.slide-media-sec')) return;
      const stageEl = slideEl.querySelector('.slide-stage');
      if (!stageEl) return;
      const secMedia = Object.assign(document.createElement('div'), { className: 'slide-media-sec' });
      const secImg = document.createElement('img');
      secImg.className = 'slide-img-sec';
      secImg.alt = '';
      secImg.draggable = false;
      secImg.decoding = 'async';
      secImg.setAttribute('fetchpriority', 'low');
      secImg.dataset.slSec = '1';
      Utils.handleImageFallback(secImg);
      secImg.ondragstart = (e) => e.preventDefault();
      secImg.src = Utils.upscaleImgUrl(rawSecUrl, '/s640-rw/');
      secMedia.appendChild(secImg);
      stageEl.appendChild(secMedia);
      slideEl.classList.add('has-sec-img');
    },

    applySlideMediaLayout: (slideEl, w, h, fromDecodedImg = false) => {
      if (!slideEl || !(w > 0) || !(h > 0)) return;
      const clampedR = Math.min(4.5, Math.max(0.3, w / h));
      const mobR = clampedR * (clampedR >= 1.65 ? 0.85 : 0.88);
      const nextCls = Utils.classifySlideAr(w, h);
      slideEl.classList.remove(...Utils._AR_CLASSES);
      slideEl.classList.add(nextCls);
      slideEl.classList.toggle('is-stage-wide', clampedR >= 2.02 && clampedR <= 2.58);
      slideEl.style.setProperty('--sl-ar', clampedR.toFixed(4));
      slideEl.style.setProperty('--sl-ar-mob', mobR.toFixed(4));
   if (fromDecodedImg) {
        const isTiny = w < 260 && h < 260;
        slideEl.classList.toggle('is-tiny-img', isTiny);
        slideEl.dataset.arLocked = '1';
        if ((clampedR < 1.22 || clampedR > 2.48 || isTiny) && slideEl.classList.contains('has-sec-img')) {
          slideEl.querySelector('.slide-media-sec')?.remove();
          slideEl.classList.remove('has-sec-img');
        } else if (clampedR >= 1.22 && clampedR <= 2.48 && !isTiny && slideEl._secCandidate && !slideEl.classList.contains('has-sec-img') && window.innerWidth <= 559) {
          Utils.mountSecSlideImg(slideEl, slideEl._secCandidate);
        }
        const mainIm = slideEl.querySelector('.slide-img');
        if (!mainIm?.dataset.defFb && slideEl._parsedRef && (slideEl._parsedRef.firstW !== w || slideEl._parsedRef.firstH !== h)) {
          slideEl._parsedRef.firstW = w;
          slideEl._parsedRef.firstH = h;
          window.SliderManager?.scheduleDimSync?.();
        }
      }
    },

    formatSlideDate: (isoStr, isParent = false) => {
      if (!isoStr) return isParent ? '👨‍👩‍👧‍👦 Η Φωνή σου!' : '';
      const d = new Date(isoStr);
      if (isNaN(d.getTime())) return isParent ? '👨‍👩‍👧‍👦 Η Φωνή σου!' : '';
      const dTxt = `${d.getDate()} ${Utils._MONTHS_SL[d.getMonth()]} ${d.getFullYear()}`;
      return isParent ? `👨‍👩‍👧‍👦 ${dTxt}` : `📅 ${dTxt}`;
    },

    stripLeadTitle: (fullText, rawTitle) => {
      if (!fullText || !rawTitle) return fullText || '';
      const normAlnum = (s) => String(s || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/ς/g, 'σ')
        .replace(/[^\p{L}\p{N}]+/gu, '');
      const tKey = normAlnum(rawTitle);
      if (tKey.length < 6) return fullText;

      let ti = 0;
      let fi = 0;
      const len = fullText.length;
      while (fi < len && ti < tKey.length) {
        if (fullText.startsWith('[[[', fi) || fullText.startsWith(']]]', fi)) {
          fi += 3;
          continue;
        }
        const chKey = normAlnum(fullText[fi]);
        if (!chKey) {
          fi++;
          continue;
        }
        if (tKey.startsWith(chKey, ti)) {
          ti += chKey.length;
          fi++;
        } else {
          return fullText;
        }
      }
      if (ti < tKey.length) return fullText;
      if (fi < len && /[\p{L}\p{N}]/u.test(fullText[fi])) return fullText;
      let hadSepPunct = false;
      while (fi < len) {
        if (fullText.startsWith(']]]', fi)) { fi += 3; continue; }
        const c = fullText[fi];
        if (/\s/u.test(c)) { fi++; continue; }
        if (/[:\-–—.!?;,\u037e·«»"”'’•|]/u.test(c)) { hadSepPunct = true; fi++; continue; }
        break;
      }
      const peekIdx = fullText.startsWith('[[[', fi) ? fi + 3 : fi;
      if (!hadSepPunct && peekIdx < len && /\p{Ll}/u.test(fullText[peekIdx])) return fullText;
      return fullText.slice(fi).trim();
    },

    extractData: (htmlStr) => {
      if (!htmlStr) return { imgs: [Utils.getRandomImg()], text: "", widgetHtml: null, firstW: 0, firstH: 0 };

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
      doc.querySelectorAll('li').forEach(li => {
          const t = (li.textContent || '').trim();
          if (t && !/^(?:[•\-–—*]|\p{Extended_Pictographic})/u.test(t)) {
            li.insertAdjacentText('afterbegin', ' • ');
          }
        });
        doc.querySelectorAll('a').forEach(a => {
          const txt = a.textContent.trim();
          if (txt) a.replaceWith(`[[[${txt}]]]`);
        });
        doc.querySelectorAll('br, p, div, h1, h2, h3, h4, li, blockquote').forEach(el => {
          el.insertAdjacentText('afterend', ' ');
        });
        const fullText = (doc.body.textContent || "").replace(/\s+/g, ' ').trim();
        return { imgs: imgs.length ? imgs : [Utils.getRandomImg()], text: fullText, widgetHtml, firstW: 0, firstH: 0 };
      }

      // Υπερ-γρήγορη εξαγωγή χωρίς κατασκευή DOM δέντρου (0ms RAM/CPU)
      const cleanHtml = htmlStr
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ');

      const imgs = [];
      let firstW = 0;
      let firstH = 0;
      const imgTagRe = /<img\b[^>]*>/gi;
      let m;
      while ((m = imgTagRe.exec(cleanHtml)) !== null) {
        const tag = m[0];
        if (/\bwidth\s*=\s*["']?1["']?(?:\s|>|\/)/i.test(tag) || /\bheight\s*=\s*["']?1["']?(?:\s|>|\/)/i.test(tag)) continue;
        const srcM = tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
        if (srcM?.[1] && !srcM[1].includes('tracker') && !srcM[1].includes('feedburner')) {
          const cleanSrc = Utils._decodeEnt(srcM[1]);
          if (imgs.length === 0) {
            const ow = parseInt(tag.match(/\bdata-original-width\s*=\s*["']?(\d+)/i)?.[1] || '0', 10);
            const oh = parseInt(tag.match(/\bdata-original-height\s*=\s*["']?(\d+)/i)?.[1] || '0', 10);
            const aw = parseInt(tag.match(/\bwidth\s*=\s*["']?(\d+)/i)?.[1] || '0', 10);
            const ah = parseInt(tag.match(/\bheight\s*=\s*["']?(\d+)/i)?.[1] || '0', 10);
            if (ow > 10 && oh > 10) {
              firstW = ow;
              firstH = oh;
            } else if (aw > 10 && ah > 10) {
              firstW = aw;
              firstH = ah;
         } else {
              const whM = cleanSrc.match(/(?:\/|=)w(\d+)-h(\d+)([^/?#]*)/i);
              if (whM && !/(?:^|-)[cp](?=-|$)/i.test(whM[3] || '')) {
                firstW = parseInt(whM[1], 10) || 0;
                firstH = parseInt(whM[2], 10) || 0;
              } else {
                const sqM = cleanSrc.match(/(?:\/|=)s(\d+)-c(?:-|[/?#]|$)/i);
                if (sqM) {
                  firstW = parseInt(sqM[1], 10) || 320;
                  firstH = firstW;
                }
              }
            }
          }
          imgs.push(cleanSrc);
        }
      }

      const ifrRe = /<iframe\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi;
      while ((m = ifrRe.exec(cleanHtml)) !== null) {
        const src = Utils._decodeEnt(m[1]);
        const ytM = src.match(REGEX.YT);
        if (ytM?.[1]) {
          if (imgs.length === 0) { firstW = 16; firstH = 9; }
          imgs.push(`https://img.youtube.com/vi/${ytM[1]}/hqdefault.jpg`);
        } else if (REGEX.FB.test(src)) {
          imgs.push(src);
        }
      }

    const withLists = cleanHtml.replace(/<li\b[^>]*>\s*(?![•\-–—*]|<[^>]+>\s*[•\-–—*]|\p{Extended_Pictographic})/giu, ' • ');
      const withLinks = withLists.replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, (_, inner) => {
        const t = Utils._decodeEnt(inner.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
        return t ? ` [[[${t}]]] ` : ' ';
      });
      const fullText = Utils._decodeEnt(withLinks.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

      return {
        imgs: imgs.length ? imgs : [Utils.getRandomImg()],
        text: fullText,
        widgetHtml: null,
        firstW,
        firstH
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
      const pinnedWrap = nav.querySelector('.nav-pinned-actions');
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

let edgeRaf = null;
      let needTrackRecalc = true;
      let cachedMaxLeft = 0;
      let lastPinW = -1;
      let hasScrollR = false;

      const applyScrollEdges = () => {
        if (!track) return;
        const nextR = cachedMaxLeft > 8 && track.scrollLeft < cachedMaxLeft - 8;
        if (nextR !== hasScrollR) { hasScrollR = nextR; nav.classList.toggle('has-scroll-right', nextR); }
      };
      const updateScrollEdges = () => {
        if (!track) return;
        cachedMaxLeft = Math.max(0, track.scrollWidth - track.clientWidth);
        if (pinnedWrap) {
          const pinW = cachedMaxLeft > 8 ? Math.max(0, nav.clientWidth - pinnedWrap.offsetLeft) : 0;
          if (pinW !== lastPinW) {
            lastPinW = pinW;
            if (pinW > 0) nav.style.setProperty('--nav-pin-w', `${pinW}px`);
            else nav.style.removeProperty('--nav-pin-w');
          }
        }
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
      window._refreshNavEdges = scheduleScrollEdges;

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

      if (!nav.querySelector('.nav-edge-arrow')) {
          const nextEdgeBtn = document.createElement('button');
          nextEdgeBtn.type = 'button';
          nextEdgeBtn.className = 'nav-edge-arrow nav-edge-next';
          nextEdgeBtn.tabIndex = -1;
          nextEdgeBtn.setAttribute('aria-hidden', 'true');
          nextEdgeBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
          nav.appendChild(nextEdgeBtn);

          nextEdgeBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            if (navigator.vibrate) navigator.vibrate(8);
            closeAllDropdowns(true);
            closeNavSearchPop();
            cachedMaxLeft = Math.max(0, track.scrollWidth - track.clientWidth);
            const step = Math.max(150, Math.round(track.clientWidth * 0.74));
            let target = track.scrollLeft + step;
            if (cachedMaxLeft - target < 55) target = cachedMaxLeft;
            const noAnim = document.documentElement.classList.contains('a11y-no-animations');
            track.scrollTo({ left: Math.min(cachedMaxLeft, target), behavior: noAnim ? 'auto' : 'smooth' });
          });
        }

       window.requestAnimationFrame(() => {
          const activePill = track.querySelector(':scope > .is-current, :scope > .dropdown > .is-current');
          if (activePill && track.scrollWidth > track.clientWidth + 8) {
            const targetLeft = (activePill.offsetLeft - track.offsetLeft) - (track.clientWidth / 2) + (activePill.offsetWidth / 2);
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
          document.getElementById('parents-options')?.classList.remove('show');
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

        nav.querySelectorAll('.nav-scroll-track > a, .nav-scroll-track > button, .nav-pinned-actions > a, .nav-pinned-actions > button').forEach(el => {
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
                const centerLeft = (dropBtn.offsetLeft - track.offsetLeft) - (track.clientWidth / 2) + (dropBtn.offsetWidth / 2);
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

    if (e.target.closest('#nav-webex-pill')) {
          closeAllDropdowns(true);
          closeNavSearchPop();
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
        if (e.touches.length > 1 || window._isLbZoomed?.() || (window.visualViewport && window.visualViewport.scale > 1.01)) {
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
        const pullDownY = currentY - startY;

        if (activeMedia) activeMedia.style.transition = 'transform 0.3s cubic-bezier(0.25, 1, 0.5, 1)';
        LM.el.style.transition = 'background-color 0.3s ease';

        if (isSwipingDown && pullDownY > 100 && pullDownY > Math.abs(diffX)) {
          LM.close();
        } else {
          if (!isSwipingDown && Math.abs(diffX) > 50 && Math.abs(diffX) > Math.abs(pullDownY)) {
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
      window._attachLbZoom?.(LM.el, () => (LM.img && LM.img.style.display !== 'none' ? LM.img : null));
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
    const lbTargetSize = window.innerWidth <= 768 ? '/s1080-rw/' : '/s1600-rw/';
      LM.images = imgs.map(img => img.includes('facebook.com') ? img : Utils.upscaleImgUrl(img, lbTargetSize));
      LM.index = startIndex;
      if (LM.thumbnailsCont) LM.thumbnailsCont.innerHTML = '';
      const isMulti = LM.images.length > 1;

      if (isMulti) {
        const fragment = document.createDocumentFragment();
        LM.images.forEach((src, idx) => {
          const thumbBtn = Object.assign(document.createElement('button'), {
            type: 'button',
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
            loading: "lazy"
          });
          imgInner.style.cssText = 'width:100%; height:100%; object-fit:cover; pointer-events:none;';

          thumbBtn.appendChild(imgInner);
          fragment.appendChild(thumbBtn);

          if (!videoId && !isFb && !navigator.connection?.saveData && idx === (startIndex + 1) % LM.images.length) {
            const preImg = new Image();
            preImg.decoding = 'async';
            preImg.src = src;
          }
        });
        if (LM.thumbnailsCont) LM.thumbnailsCont.appendChild(fragment);
      }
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
      window._resetLbZoom?.(LM.img);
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
      if (LightboxManager.images.length <= 1) return;
      if (navigator.vibrate) navigator.vibrate(10); 
      LightboxManager.index = (LightboxManager.index + 1) % LightboxManager.images.length; 
      LightboxManager.update(); 
    },
    
    prev: () => { 
      if (LightboxManager.images.length <= 1) return;
      if (navigator.vibrate) navigator.vibrate(10); 
      LightboxManager.index = (LightboxManager.index - 1 + LightboxManager.images.length) % LightboxManager.images.length; 
      LightboxManager.update(); 
    },
    
   update: () => {
      const LM = LightboxManager;
      window._resetLbZoom?.(LM.img);
      if (!LM.images.length) return;
      
      const currentSrc = LM.images[LM.index];
      const ytMatch = currentSrc.match(REGEX.YT_IMG);
      const isFb = REGEX.FB.test(currentSrc);
      
   if (ytMatch?.[1]) {
        window._stopSchoolTts?.();
        LM.img.style.display = 'none'; 
        LM.video.style.display = 'block';
        // Προσθήκη &rel=0 ώστε να προτείνονται βίντεο ΑΥΣΤΗΡΑ από το κανάλι του σχολείου
        LM.video.src = `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`;
        LM.download.style.display = 'none';
      } else if (isFb) {
        window._stopSchoolTts?.();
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
    _dimSyncTimer: null,

    scheduleDimSync: () => {
      const SM = window.SliderManager;
      if (SM._dimSyncTimer) return;
      SM._dimSyncTimer = setTimeout(() => {
        SM._dimSyncTimer = null;
        const save = () => {
          try {
            const raw = sessionStorage.getItem('dimper_slider_v5');
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed?.entries)) return;
            let dirty = false;
            SM.slides.forEach(s => {
              const p = s.el?._parsedRef;
              if (!p?.firstW || !p?.firstH || !s.href) return;
              const match = parsed.entries.find(e => e.link?.[0]?.href === s.href);
              if (match?._parsed && (!match._parsed.firstW || !match._parsed.firstH)) {
                match._parsed.firstW = p.firstW;
                match._parsed.firstH = p.firstH;
                dirty = true;
              }
            });
            if (dirty) sessionStorage.setItem('dimper_slider_v5', JSON.stringify(parsed));
          } catch (e) {}
        };
        if (window.requestIdleCallback) window.requestIdleCallback(save, { timeout: 2000 });
        else save();
      }, 1200);
    },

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
      const img = slideEl.querySelector('.slide-img');
      if (img) img.style.animationPlayState = paused ? 'paused' : '';
    },
    applyReactionsVisibility: (slideEl) => {
      const r = slideEl?.querySelector('.floating-reactions');
      if (r) r.classList.toggle('hidden-reactions', window.SliderManager.reactionsHidden);
    },

init: async () => {
      const SM = window.SliderManager;
      if (!SM.container) return;

      // Καθολική απενεργοποίηση σε όλες τις στατικές σελίδες (/p/...) — 0 Δίκτυο, 0 RAM, 0 CPU
      const isStaticPage =
        document.body?.classList.contains('is-static-page') ||
        (/^\/p\//i.test(window.location.pathname) && !document.querySelector('.school-404-card')) ||
        Boolean(document.getElementById('rima-container') || document.querySelector('#Blog1 #pschCampusRoot'));

      if (isStaticPage) {
        SM.container.remove();
        SM.container = null;
        window._markHeroSettled?.();
        return;
      }

try {
        const SLIDER_CACHE_KEY = 'dimper_slider_v5';
        const SLIDER_REST_KEY = 'dimper_slider_rest_v5';
        try {
          sessionStorage.removeItem('dimper_slider_v1');
          sessionStorage.removeItem('dimper_slider_v2');
          sessionStorage.removeItem('dimper_slider_v3');
          sessionStorage.removeItem('dimper_slider_v4');
          sessionStorage.removeItem('dimper_slider_rest_v4');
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
            let safeContent = post.content
              ? String(post.content).replace(/<!--[\s\S]*?-->|<\/?[a-z0-9]+:[^>]*>/gi, '').replace(/\bsmart-widget\b/gi, '')
              : "";
            if (!/<[a-z][\s\S]*>/i.test(safeContent)) safeContent = safeContent.replace(/\n/g, '<br>');
            safeContent = safeContent.replace(/\[READ_MORE\]/g, ' ').replace(/<li>/gi, ' • ');

          let mediaHtml = "";
            const rawImg = post.imageUrl ? String(post.imageUrl).trim() : "";
            if (rawImg && /^https?:\/\//i.test(rawImg)) {
              mediaHtml += `<img src="${rawImg.replace(/["<>]/g, '')}" /> <br> `;
            }
            if (post.youtubeUrl) {
              const ym = String(post.youtubeUrl).match(REGEX.YT);
              if (ym?.[1]) mediaHtml += `<iframe src="https://www.youtube.com/embed/${ym[1]}"></iframe> <br> `;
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

      let fbImmediate = SharedBlogData.peekCachedParentTuples() !== null
          ? await SharedBlogData.getApprovedParentPosts()
          : undefined;

        const [fastData, pinnedEntry] = await Promise.all([
          fastFeedReq,
          shouldShowWelcome ? fetchPinnedEntry() : Promise.resolve(null)
        ]);

const bloggerFast = (fastData.feed?.entry || []).map(ent => toCompact(ent, true));
        if (bloggerFast[0]?.link?.[0]?.href) SharedBlogData.notifyLatestPostUrl?.(bloggerFast[0].link[0].href);

        if (!window._dimperFastBodyMap) window._dimperFastBodyMap = Object.create(null);
        (fastData.feed?.entry || []).forEach(ent => {
          const h = ent.link?.find(l => l.rel === "alternate")?.href;
          if (h && ent.content?.$t) {
            try {
              window._dimperFastBodyMap[new URL(h, window.location.origin).pathname] = {
                html: ent.content.$t,
                title: ent.title?.$t || "",
                labels: Array.isArray(ent.category) ? ent.category.map(c => c?.term).filter(Boolean) : []
              };
            } catch (e) {}
          }
        });
        if (!bloggerFast.length && fbImmediate === undefined) {
          fbImmediate = await SharedBlogData.getApprovedParentPosts();
        }

        const oldestFastMs = bloggerFast.length >= 12
          ? new Date(bloggerFast[bloggerFast.length - 1].published?.$t || 0).getTime()
          : 0;

        const stage1List = [...bloggerFast];
        if (fbImmediate !== undefined) {
          const recentFbNow = mapParentPosts(fbImmediate).filter(e => new Date(e.published?.$t || 0).getTime() >= oldestFastMs);
          stage1List.push(...recentFbNow);
          stage1List.sort((a, b) => new Date(b.published?.$t || 0) - new Date(a.published?.$t || 0));
          if (fbImmediate !== null) persistSliderCache(bloggerFast.length >= 12, stage1List);
        }

        const initialSlides = await applyWelcomeRule([...stage1List], pinnedEntry);
        SM.buildDOM(initialSlides);

        if (fbImmediate === undefined) {
          const syncParentSlides = () => {
            if (window._isNavLeaving?.()) return;
            SharedBlogData.getApprovedParentPosts().then(fbData => {
              if (!fbData || window._isNavLeaving?.()) return;
              const recentFb = mapParentPosts(fbData).filter(e => new Date(e.published?.$t || 0).getTime() >= oldestFastMs);
              if (recentFb.length) {
                stage1List.push(...recentFb);
                stage1List.sort((a, b) => new Date(b.published?.$t || 0) - new Date(a.published?.$t || 0));
                const existingHrefs = new Set(SM.slides.map(s => s.href).filter(Boolean));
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
          };
          if (window._heroSettled) syncParentSlides();
          else window.addEventListener("dimperHeroSettled", syncParentSlides, { once: true });
        }

        if (bloggerFast.length >= 12) {
          wireRestLoader();
        }
     } catch (e) {
        SM.container.innerHTML =
          '<div class="sl-err-card">' +
            '<span class="sl-err-ic" aria-hidden="true">📡</span>' +
            '<div class="sl-err-ttl">Προσωρινή αδυναμία σύνδεσης</div>' +
            '<div class="sl-err-sub">Ελέγξτε το δίκτυό σας και δοκιμάστε ξανά.</div>' +
            '<button type="button" class="sl-err-btn">Δοκιμή ξανά ↻</button>' +
          '</div>';
        SM.container.querySelector('.sl-err-btn')?.addEventListener('click', () => {
          SM.container.innerHTML = '<div class="sl-err-card"><span class="sl-err-ic">⏳</span><div class="sl-err-ttl">Επανασύνδεση...</div></div>';
          window._dimperFastFeedPromise = null;
          SM.init();
        }, { once: true });
        window._markHeroSettled?.();
      }
    },

    buildDOM: (entries) => {
      const SM = window.SliderManager;
      if (!entries.length) {
        SM.container.innerHTML = '<div class="sl-err-card"><span class="sl-err-ic">📭</span><div class="sl-err-ttl">Δεν βρέθηκαν αναρτήσεις</div></div>';
        window._markHeroSettled?.();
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

let neighborsPreloaded = false;
      const preloadInitialNeighbors = () => {
        if (neighborsPreloaded) return;
        neighborsPreloaded = true;
        window._markHeroSettled?.();
        const firstReact = firstSlide.querySelector('.floating-reactions');
        if (firstReact && !firstReact.dataset.fetched) {
          ReactionsManager.observer.observe(firstReact);
        }
        if (SM.slides.length <= 1) return;
        runAfterIntro(() => {
          const scheduleIdle = window.requestIdleCallback || ((cb) => setTimeout(cb, 60));
          scheduleIdle(() => {
            SM.ensureSlide(1 % SM.slides.length);
          });
        });
      };
   const firstImg = firstSlide.querySelector('.slide-img');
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
      const chunkSize = (window.innerWidth > 900) ? 330 : (window.innerWidth > 768 ? 210 : 68);
      const href = entry.link?.find(l => l.rel === "alternate")?.href || "#";
      const title = Utils._decodeEnt(entry.title?.$t || "Άρθρο");
      const isPinned = href.includes(CONFIG.pinnedPostPath);

      const postContent = entry._rawHtml || entry.content?.$t || entry.summary?.$t || "";
      const parsedData = entry._parsed || (entry._parsed = Utils.extractData(postContent));
      const { imgs, text: fullText, widgetHtml } = parsedData;
      const firstW = parsedData.firstW || 0;
      const firstH = parsedData.firstH || 0;
      delete entry._rawHtml;

      const bodyText = Utils.stripLeadTitle(fullText, title);
      const plainBody = bodyText.replace(/\[\[\[|\]\]\]/g, '').replace(/\s+/g, ' ').trim();
      const hasRealText = plainBody.replace(/[^\p{L}\p{N}]+/gu, '').length >= 3;
      const hasCardText = Boolean(!widgetHtml && hasRealText);

      const textChunks = [];
      if (hasRealText) {
        if (bodyText.length <= chunkSize) {
          textChunks.push(bodyText);
        } else {
          let i = 0;
          while (i < bodyText.length) {
            if (i + chunkSize >= bodyText.length) {
              textChunks.push(bodyText.substring(i).trim());
              break;
            }
            const sliceEnd = i + chunkSize;
            const lastSpace = bodyText.lastIndexOf(' ', sliceEnd);
            if (lastSpace > i) {
              textChunks.push(bodyText.substring(i, lastSpace).trim() + "...");
              i = lastSpace + 1;
            } else {
              textChunks.push(bodyText.substring(i, sliceEnd).trim() + "...");
              i = sliceEnd;
            }
          }
        }
      }

      const isDefaultImg = Boolean(imgs[0] && (DEFAULT_IMAGES.includes(imgs[0]) || REGEX.FB.test(imgs[0])));
      const isYtFirst = Boolean(imgs[0] && /(?:img\.youtube\.com|ytimg\.com)/i.test(imgs[0]));
      const clsList = ['slide'];
      if (isPinned) clsList.push('pinned-contain');
      if (widgetHtml) {
        clsList.push('has-widget-overlay');
      } else {
        clsList.push(hasCardText ? 'has-slide-text' : 'no-slide-text');
        if (isDefaultImg) clsList.push('is-default-img');
        if (isYtFirst) clsList.push('is-yt-thumb');
        if (hasCardText && plainBody.length <= 165) clsList.push('card-fits-pc');
        if (hasCardText && plainBody.length <= 85) clsList.push('card-fits-mob');
      }

      const slide = Object.assign(document.createElement(widgetHtml ? 'div' : 'a'), {
        draggable: false,
        className: clsList.join(' ')
      });
      if (!widgetHtml) {
        slide.href = href;
        slide.rel = "noopener";
      }
   slide.dataset.title = title;
      slide._parsedRef = parsedData;
      slide.setAttribute("aria-hidden", "true");
      slide.setAttribute("inert", "");
      slide.ondragstart = (e) => e.preventDefault();

      if (!widgetHtml) {
        if (isYtFirst) {
          Utils.applySlideMediaLayout(slide, 16, 9, false);
          slide.dataset.arLocked = "1";
        } else if (firstW > 0 && firstH > 0) {
          Utils.applySlideMediaLayout(slide, firstW, firstH, false);
        } else if (isDefaultImg) {
          Utils.applySlideMediaLayout(slide, 1, 1, false);
        } else {
          Utils.applySlideMediaLayout(slide, 16, 10, false);
        }
      }

   const hasVideo = !widgetHtml && imgs.some(src => REGEX.YT_IMG.test(src) || REGEX.FB.test(src));
      if (!widgetHtml && !hasCardText && !isPinned && !hasVideo && imgs.length >= 2 && imgs[1] && !DEFAULT_IMAGES.includes(imgs[1])) {
        slide._secCandidate = imgs[1];
      }

      const stageEl = Object.assign(document.createElement("div"), { className: "slide-stage" });
      const mediaEl = Object.assign(document.createElement("div"), { className: "slide-media" });
      stageEl.appendChild(mediaEl);
      slide.appendChild(stageEl);

      const imgEl = document.createElement("img");
      imgEl.className = "slide-img";
      imgEl.alt = title;
      imgEl.draggable = false;
      if (!widgetHtml) imgEl.dataset.slTrack = "1";
      if (idx === 0) {
        imgEl.setAttribute("fetchpriority", "high");
      } else {
        imgEl.decoding = "async";
      }
      Utils.handleImageFallback(imgEl);
      imgEl.ondragstart = (e) => e.preventDefault();
      mediaEl.appendChild(imgEl);
      imgEl.src = Utils.upscaleImgUrl(imgs[0]);
      if (!widgetHtml && !isYtFirst && imgEl.complete && imgEl.naturalWidth > 2 && imgEl.naturalHeight > 2) {
        Utils.applySlideMediaLayout(slide, imgEl.naturalWidth, imgEl.naturalHeight, true);
      } else if (slide._secCandidate && firstW > 0 && firstH > 0 && (firstW / firstH) >= 1.22 && (firstW / firstH) <= 2.48 && !(firstW < 260 && firstH < 260) && window.innerWidth <= 559) {
        Utils.mountSecSlideImg(slide, slide._secCandidate);
      }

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
        const hasRealImg = imgs.length >= 2 || (imgs.length === 1 && Boolean(imgs[0]) && !DEFAULT_IMAGES.includes(imgs[0]));
        if (hasRealImg || hasVideo) {
          const multiCount = (!hasVideo && imgs.length > 1) ? imgs.length : 0;
          const zoomBtn = Object.assign(document.createElement("button"), {
            type: "button",
            className: multiCount ? "zoom-icon has-multi" : "zoom-icon",
            textContent: hasVideo ? "▶️" : (multiCount ? `🔍 ${multiCount}` : "🔍")
          });
          zoomBtn.setAttribute("aria-label", hasVideo ? "Αναπαραγωγή βίντεο" : (multiCount ? `Προβολή ${multiCount} εικόνων` : "Μεγέθυνση εικόνας"));
          zoomBtn.dataset.action = "zoom";
          zoomBtn.style.cssText = 'border:none; outline:none;';
          mediaEl.appendChild(zoomBtn);
        }
        if (hasCardText) {
          const cardEl = Object.assign(document.createElement("div"), {
            className: `slide-text-card${plainBody.length <= 65 ? " is-short-quote" : ""}`
          });
          const dateLabel = Utils.formatSlideDate(entry.published?.$t, entry.isParentPost);
          if (dateLabel) {
            const metaRow = Object.assign(document.createElement("div"), { className: "stc-card-meta" });
            metaRow.appendChild(Object.assign(document.createElement("span"), {
              className: "stc-date-pill",
              textContent: dateLabel
            }));
            cardEl.appendChild(metaRow);
          }
          const cardBody = Object.assign(document.createElement("div"), { className: "stc-card-body" });
          let cardSlice = bodyText;
          if (cardSlice.length > 380) {
            const cutAt = cardSlice.lastIndexOf(' ', 380);
            cardSlice = cardSlice.slice(0, cutAt > 180 ? cutAt : 380).replace(/\[{1,2}$|\]{1,2}$/, '').trim() + '...';
          }
          Utils.buildSafeTextNodes(cardSlice, cardBody);
          cardEl.appendChild(cardBody);
          cardEl.appendChild(Object.assign(document.createElement("span"), {
            className: "stc-card-more",
            textContent: "Διαβάστε την ανάρτηση →"
          }));
          stageEl.appendChild(cardEl);
        }
      }

      const caption = Object.assign(document.createElement("div"), { className: "slide-title" });
      if (widgetHtml) caption.style.zIndex = "20";
      caption.appendChild(Object.assign(document.createElement("strong"), { textContent: title }));

      if (!widgetHtml && textChunks.length > 0) {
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
        slideEl?.querySelectorAll('.slide-img, .slide-img-sec').forEach(im => {
          if (im.dataset.parkedSrc) {
            im.src = im.dataset.parkedSrc;
            delete im.dataset.parkedSrc;
          }
        });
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
      const isMobSlide = window.innerWidth <= 868 || _isLowMemMedia;
      const preloadNext = (newIndex + 1) % len;
      const preloadNext2 = (newIndex + 2) % len;
      const preloadPrev = (newIndex - 1 + len) % len;
      const neighbors = isMobSlide ? [preloadNext, preloadPrev] : [preloadNext, preloadPrev, preloadNext2];
      const scheduleIdle = window.requestIdleCallback || ((cb) => setTimeout(cb, 60));
      scheduleIdle(() => {
        neighbors.forEach(idx => {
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
        const mobCleanup = window.innerWidth <= 868 || _isLowMemMedia;
        const keepVis = new Set([SM.index, (SM.index + 1) % curLen, (SM.index - 1 + curLen) % curLen]);
        const keepImg = mobCleanup
          ? keepVis
          : new Set([SM.index, (SM.index + 1) % curLen, (SM.index + 2) % curLen, (SM.index - 1 + curLen) % curLen]);
        const parkRam = curLen > (mobCleanup ? 3 : 4);
        SM.slides.forEach((s, idx) => {
          if (!s.el) return;
          if (!keepVis.has(idx)) {
            s.el.style.contentVisibility = 'hidden';
          }
      if (parkRam && !keepImg.has(idx)) {
            s.el.querySelectorAll('.slide-img, .slide-img-sec').forEach(im => {
              const curSrc = im.getAttribute('src');
              if (curSrc && !curSrc.startsWith('data:')) {
                im.removeAttribute('fetchpriority');
                im.dataset.parkedSrc = curSrc;
                im.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
              }
            });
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
              const isPlayBtn = target.textContent.includes('▶️');
              const vIdx = isPlayBtn ? slideObj.imgs.findIndex(src => REGEX.YT_IMG.test(src) || REGEX.FB.test(src)) : 0;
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
          const hasDrawer = Boolean(slideEl?.querySelector('.slide-desc-container'));
          const cardEl = slideEl?.querySelector('.slide-text-card');
          const cardVisible = Boolean(cardEl && cardEl.offsetWidth > 0);
         const isMobNow = window.innerWidth <= 559;
          const cardShowsAll = Boolean(cardVisible && slideEl?.classList.contains(isMobNow ? 'card-fits-mob' : 'card-fits-pc'));
          if (hasDrawer && !cardShowsAll && (!STATE.isPausedByTitle || !slideEl?.classList.contains('title-expanded'))) {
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

    const warmPrevSlide = () => {
        if (SM.slides.length > 2) {
          const prevIdx = (SM.index - 1 + SM.slides.length) % SM.slides.length;
          if (!SM.slides[prevIdx]?.el) SM.ensureSlide(prevIdx);
        }
      };

      SM.container.addEventListener('mouseenter', () => {
        if (STATE.isTouchDevice) return;
        warmPrevSlide();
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

      SM.container.addEventListener('focusin', (e) => {
        if (STATE.isTouchDevice || !e.target?.matches?.(':focus-visible')) return;
        warmPrevSlide();
        SM.pause();
        SM.showArrows();
      });
      SM.container.addEventListener('focusout', (e) => {
        if (STATE.isTouchDevice || document.body.classList.contains('lb-active')) return;
        if (!SM.container.contains(e.relatedTarget)) SM.resume(true);
      });

      observeBodyResize(() => {
        if (window.innerWidth <= 559) {
          SM.slides.forEach(s => {
            const sl = s.el;
            if (sl?._secCandidate && !sl.classList.contains('has-sec-img') && (sl.classList.contains('ar-wide') || sl.classList.contains('ar-mid')) && !sl.classList.contains('is-tiny-img')) {
              Utils.mountSecSlideImg(sl, sl._secCandidate);
            }
          });
        }
      });

      SM.container.addEventListener('touchstart', e => {
        STATE.isTouchDevice = true;
        STATE.wasDragged = false;
        clearTimeout(SM.dragFlagTimer);
        warmPrevSlide();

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
        if (tickerOuter) tickerOuter.style.display = "none";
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
      if (tickerOuter) tickerOuter.style.display = "none";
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
    parentsMenu: el('parents-options'),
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
      { node: DOM.parentsMenu, cls: 'show' },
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
      const link = e.target.closest('a.sub-fab[href]:not([href="#"])');
      if (!link) return;
      if (link.target === '_blank') {
        setTimeout(() => window.toggleSpeedDial(true), 60);
        return;
      }
      window.toggleSpeedDial(true);
      try {
        const u = new URL(link.href, window.location.origin);
        if (u.pathname === window.location.pathname && !u.hash) {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } catch (err) {}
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
      const vh = window.innerHeight || document.documentElement.clientHeight;
      const vw = window.innerWidth || document.documentElement.clientWidth;
      const btnRect = DOM.speedDialBtn.getBoundingClientRect();
      const isRight = Boolean(DOM.speedDialBtn.parentElement?.classList.contains('is-snapped-right'));
    const colMenuH = vh <= 620 ? 364 : 456;
      const spaceAbove = btnRect.top - 24;
      const spaceBelow = vh - btnRect.bottom - 24;
      const isLandPhone = vh <= 520 && vw >= 480 && vw > vh;

      if (!isLandPhone && Math.max(spaceAbove, spaceBelow) >= colMenuH) {
        const openDown = (spaceAbove >= colMenuH && spaceBelow >= colMenuH)
          ? ((btnRect.top + btnRect.height / 2) < (vh * 0.52))
          : (spaceBelow > spaceAbove);
        DOM.speedDialMenu.classList.remove('is-side-open', 'is-grid-open');
        Object.assign(DOM.speedDialMenu.style, {
          left: '0',
          right: '0',
          width: '',
          top: openDown ? 'calc(100% + 15px)' : 'auto',
          bottom: openDown ? 'auto' : 'calc(100% + 15px)',
          flexDirection: openDown ? 'column' : 'column-reverse'
        });
      } else if (isLandPhone) {
        const gridH = 184;
        const clampedTop = Math.max(10, Math.min(Math.round(btnRect.top + btnRect.height / 2 - gridH / 2), Math.max(10, vh - gridH - 10)));
        DOM.speedDialMenu.classList.add('is-grid-open');
        DOM.speedDialMenu.classList.remove('is-side-open');
        Object.assign(DOM.speedDialMenu.style, {
          top: `${Math.round(clampedTop - btnRect.top)}px`,
          bottom: 'auto',
          left: isRight ? 'auto' : 'calc(100% + 12px)',
          right: isRight ? 'calc(100% + 12px)' : 'auto',
          width: 'max-content',
          flexDirection: ''
        });
      } else {
        const sideH = 408;
        const clampedTop = Math.max(12, Math.min(Math.round(btnRect.top + btnRect.height / 2 - sideH / 2), Math.max(12, vh - sideH - 12)));
        DOM.speedDialMenu.classList.add('is-side-open');
        DOM.speedDialMenu.classList.remove('is-grid-open');
        Object.assign(DOM.speedDialMenu.style, {
          top: `${Math.round(clampedTop - btnRect.top)}px`,
          bottom: 'auto',
          left: isRight ? 'auto' : 'calc(100% + 12px)',
          right: isRight ? 'calc(100% + 12px)' : 'auto',
          width: '44px',
          flexDirection: 'column-reverse'
        });
      }
    }
    DOM.speedDialMenu.classList.toggle('is-open', isOpening);
    DOM.speedDialBtn.classList.toggle('is-open', isOpening);
    DOM.overlay.classList.toggle('is-active', isOpening);
    DOM.body?.classList.toggle('dial-overlay-open', isOpening);
  };

window._syncDialSubmenuPos = () => {
    const dialWrapper = el('mobile-speed-dial');
    const mainBtn = el('main-master-fab');
    if (!dialWrapper || !mainBtn) return;
    document.body.classList.toggle('dial-sub-right', dialWrapper.classList.contains('is-snapped-right'));
    if (!dialWrapper.style.top && !dialWrapper.style.bottom) {
      document.body.classList.remove('dial-sub-top', 'dial-sub-bottom');
      document.body.style.removeProperty('--dial-sub-top');
      document.body.style.removeProperty('--dial-sub-bottom');
      document.body.style.removeProperty('--dial-sub-maxh');
      return;
    }
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const btnRect = mainBtn.getBoundingClientRect();
    const openDown = (btnRect.top + btnRect.height / 2) < (vh * 0.52);

    if (openDown) {
      const topPx = Math.max(12, Math.round(btnRect.bottom + 12));
      const availH = Math.max(180, Math.floor(vh - topPx - 16));
      document.body.classList.add('dial-sub-top');
      document.body.classList.remove('dial-sub-bottom');
      document.body.style.setProperty('--dial-sub-top', `${topPx}px`);
      document.body.style.setProperty('--dial-sub-maxh', `${availH}px`);
      document.body.style.removeProperty('--dial-sub-bottom');
    } else {
      const bottomPx = Math.max(70, Math.round(vh - btnRect.top + 12));
      const availH = Math.max(180, Math.floor(btnRect.top - 24));
      document.body.classList.add('dial-sub-bottom');
      document.body.classList.remove('dial-sub-top');
      document.body.style.setProperty('--dial-sub-bottom', `${bottomPx}px`);
      document.body.style.setProperty('--dial-sub-maxh', `${availH}px`);
      document.body.style.removeProperty('--dial-sub-top');
    }
  };
 const toggleMenu = (e, menuNode, isMobile, activeCls = 'is-open') => {
    e?.preventDefault();
    e?.stopPropagation();
    if (menuNode === DOM.sPop) window._ensureInstantSearch?.();
    
    closeAllMenus(menuNode);
    if (isMobile) {
      window._syncDialSubmenuPos?.();
      window.toggleSpeedDial(true);
    }
    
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
  safeBind('parents-fab-mob', 'click', (e) => toggleMenu(e, DOM.parentsMenu, true, 'show'));

  [DOM.libMenu, DOM.parentsMenu, DOM.contactMenu, DOM.shareMenu].forEach(menuEl => {
    menuEl?.addEventListener('click', (ev) => {
      const a = ev.target.closest('a[href]:not([href="#"]):not([href^="javascript:"])');
      if (!a) return;
      if (a.dataset.dialHome === '1' && (window.location.pathname === '/' || window.location.pathname === '')) {
        ev.preventDefault();
        menuEl.classList.remove('show');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setTimeout(() => menuEl.classList.remove('show'), 40);
    });
  });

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
const getCleanPageShareData = () => {
    if (window._activeOpenArticle?.url) {
      return {
        title: (window._activeOpenArticle.title || document.title || '12/Θ Δ.Σ. Περίστασης').trim(),
        url: window._activeOpenArticle.url
      };
    }
    const expParent = document.querySelector('.parent-post.is-expanded[data-firebase-id]');
    if (expParent) {
      const pWrap = expParent.querySelector('.parent-post-share');
      const pTitle = (pWrap?.dataset.fbtitle || expParent.querySelector('.post-title, .mobile-index-title')?.textContent || 'Η Φωνή σου!').replace(/\s+/g, ' ').trim();
      return {
        title: pTitle.startsWith('👨‍👩‍👧‍👦') ? pTitle : `👨‍👩‍👧‍👦 ${pTitle}`,
        url: `${window.location.origin}/#fb-post-${expParent.dataset.firebaseId}`
      };
    }
    const cleanUrl = new URL(window.location.href);
    ['m', 'push', 'from', 'uid'].forEach(p => cleanUrl.searchParams.delete(p));
    if (cleanUrl.hash === '#push-on' || cleanUrl.hash === '#push-off') cleanUrl.hash = '';
    const title = (document.title || '12/Θ Δ.Σ. Περίστασης').trim();
    return { title, url: cleanUrl.toString() };
  };

  const copyTextSafely = async (text) => {
    const syncCopy = () => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.readOnly = true;
      Object.assign(ta.style, { position: 'fixed', top: '-9999px', left: '-9999px', opacity: '0' });
      DOM.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, 99999);
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      ta.remove();
      return ok;
    };
    if (!navigator.clipboard || !window.isSecureContext) return syncCopy();
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      return syncCopy();
    }
  };

  // Αυτόματη προσθήκη των 3 επιλογών στο #share-options & του «Τοίχου Απαντήσεων» στο #lib-options
  let shareTtsBtn = el('btn-do-tts');
  let shareCopyBtn = el('btn-do-copy');
  let shareViberBtn = el('btn-do-viber');

  if (DOM.shareMenu && !shareViberBtn) {
    const printBtn = el('btn-do-print');

    shareViberBtn = document.createElement('button');
    shareViberBtn.id = 'btn-do-viber';
    shareViberBtn.type = 'button';
    shareViberBtn.className = 'action-menu-btn';
    shareViberBtn.innerHTML = '<span class="icon">💜</span> Αποστολή στο Viber';

    shareCopyBtn = document.createElement('button');
    shareCopyBtn.id = 'btn-do-copy';
    shareCopyBtn.type = 'button';
    shareCopyBtn.className = 'action-menu-btn';
    shareCopyBtn.innerHTML = '<span class="icon">🔗</span> <span class="amb-label">Αντιγραφή Συνδέσμου</span>';

    shareTtsBtn = document.createElement('button');
    shareTtsBtn.id = 'btn-do-tts';
    shareTtsBtn.type = 'button';
    shareTtsBtn.className = 'action-menu-btn';
    shareTtsBtn.innerHTML = '<span class="icon">🔊</span> <span class="amb-label">Ακρόαση Σελίδας</span>';

    const refNode = printBtn || null;
    DOM.shareMenu.insertBefore(shareViberBtn, refNode);
    DOM.shareMenu.insertBefore(shareCopyBtn, refNode);
    DOM.shareMenu.insertBefore(shareTtsBtn, refNode);
  }

 if (DOM.libMenu && !DOM.libMenu.querySelector('a[href*="blog-page_597"]')) {
    const wallLink = document.createElement('a');
    wallLink.href = 'https://dimperist.blogspot.com/p/blog-page_597.html';
    wallLink.className = 'menu-opt';
    wallLink.innerHTML = '<span>💬</span> Τοίχος Απαντήσεων';
    const actionsLink = DOM.libMenu.querySelector('a[href*="blog-page_94"]');
    if (actionsLink) DOM.libMenu.insertBefore(wallLink, actionsLink);
    else DOM.libMenu.appendChild(wallLink);
  }

const scrollToSchoolAlbum = () => {
    const albumBox = document.getElementById('school-album');
    if (!albumBox) return false;
    window._DP?.load('articles');
    if (window._closeExpandedForParentNav?.()) {
      try {
        window.history.replaceState(null, '', (window._initDocPath || '/') + (window._initDocSearch || '') + '#school-album');
      } catch (e) {}
    }
const doScroll = () => {
      const y = Math.max(0, albumBox.getBoundingClientRect().top + window.scrollY - 72);
      window.scrollTo({ top: y, behavior: 'smooth' });
    };
    if (albumBox.offsetParent === null && document.body.classList.contains('mob-gadgets-hidden')) {
      let done = false;
      const afterOpen = () => {
        if (done) return;
        done = true;
        window.removeEventListener('mobGadgetsVisibility', afterOpen);
        requestAnimationFrame(() => {
          doScroll();
          setTimeout(() => {
            if (Math.abs(albumBox.getBoundingClientRect().top - 72) > 120) doScroll();
          }, 450);
        });
      };
      window.addEventListener('mobGadgetsVisibility', afterOpen, { once: true });
      document.getElementById('mob-gadgets-switch-btn')?.click();
      setTimeout(afterOpen, 120);
      return true;
    }
    doScroll();
    return true;
  };

  const navAlbumLink = document.getElementById('nav-album-link');
  if (navAlbumLink && !navAlbumLink.dataset.albumBound) {
    navAlbumLink.dataset.albumBound = '1';
    if (/(?:^|[?&])m=1(?:&|$)/.test(window._initDocSearch ?? window.location.search)) {
      navAlbumLink.href = 'https://dimperist.blogspot.com/?m=1#school-album';
    }
    navAlbumLink.addEventListener('click', (e) => {
      if (window._isHomeFeedDoc && document.getElementById('school-album')) {
        e.preventDefault();
        if (navigator.vibrate) navigator.vibrate(12);
        requestAnimationFrame(scrollToSchoolAlbum);
      }
    });
  }
 {
    const hasM1 = /(?:^|[?&])m=1(?:&|$)/.test(window._initDocSearch ?? window.location.search);
    let dialAlbumLink = DOM.libMenu?.querySelector('a[data-dial-album="1"]');
    if (!dialAlbumLink && DOM.libMenu) {
      dialAlbumLink = document.createElement('a');
      dialAlbumLink.className = 'menu-opt';
      dialAlbumLink.dataset.dialAlbum = '1';
      dialAlbumLink.innerHTML = '<span>📸</span> Σχολικό Άλμπουμ';
      const wallOpt = DOM.libMenu.querySelector('a[href*="blog-page_597"]');
      if (wallOpt) DOM.libMenu.insertBefore(dialAlbumLink, wallOpt);
      else DOM.libMenu.appendChild(dialAlbumLink);
    }
    if (dialAlbumLink && !dialAlbumLink.dataset.albumBound) {
      dialAlbumLink.dataset.albumBound = '1';
      dialAlbumLink.href = `https://dimperist.blogspot.com/${hasM1 ? '?m=1' : ''}#school-album`;
      dialAlbumLink.addEventListener('click', (e) => {
        DOM.libMenu?.classList.remove('show');
        window.toggleSpeedDial?.(true);
        if (window._isHomeFeedDoc && document.getElementById('school-album')) {
          e.preventDefault();
          e.stopPropagation();
          if (navigator.vibrate) navigator.vibrate(12);
          requestAnimationFrame(scrollToSchoolAlbum);
        }
      });
    }
  }

  if (window.location.hash === '#school-album' && window._isHomeFeedDoc) {
    runAfterIntro(() => {
      setTimeout(scrollToSchoolAlbum, 220);
      setTimeout(() => {
        const b = document.getElementById('school-album');
        if (b && Math.abs(b.getBoundingClientRect().top - 72) > 130) scrollToSchoolAlbum();
      }, 650);
    });
  }
let syncA11yBadges = null;
  let ttsActiveCard = null;
  const resolveTtsCard = (node) => {
    const elNode = node?.closest?.('.mobile-post-outer, .post, .post-outer, article');
    if (!elNode) return null;
    return elNode.classList.contains('post-outer') ? (elNode.querySelector('.post') || elNode) : elNode;
  };

const setPillVisualState = (pill, mode) => {
    const isSpeak = mode === 'speak';
    const isLoad = mode === 'load';
    pill.classList.toggle('is-speaking', isSpeak);
    pill.classList.toggle('is-loading-tts', isLoad);
    pill.setAttribute('aria-pressed', String(isSpeak));
    const ic = pill.querySelector('.stt-ic');
    const tx = pill.querySelector('.stt-tx');
    if (ic) ic.textContent = isSpeak ? '⏹️' : (isLoad ? '⏳' : '🔊');
    if (tx) tx.textContent = isSpeak ? 'Διακοπή' : (isLoad ? 'Φόρτωση...' : 'Ακρόαση');
  };

  const syncAllTtsButtons = (active) => {
    if (!active) ttsActiveCard = null;
    window._isSchoolTtsSpeaking = Boolean(active);
    if (DOM.aTts) {
      DOM.aTts.classList.toggle('is-active', active);
      const aIcon = DOM.aTts.querySelector('.icon');
      if (aIcon) aIcon.textContent = active ? '⏹️' : '🔊';
    }
    if (shareTtsBtn) {
      shareTtsBtn.classList.toggle('is-speaking', active);
      const sIcon = shareTtsBtn.querySelector('.icon');
      const sLbl = shareTtsBtn.querySelector('.amb-label');
      if (sIcon) sIcon.textContent = active ? '⏹️' : '🔊';
      if (sLbl) sLbl.textContent = active ? 'Διακοπή Ακρόασης' : 'Ακρόαση Σελίδας';
    }
    document.querySelectorAll('.story-tts-pill.is-speaking, .story-tts-pill.is-loading-tts').forEach(pill => {
      if (!active || !ttsActiveCard || resolveTtsCard(pill) !== ttsActiveCard) {
        setPillVisualState(pill, 'idle');
      }
    });
    if (active && ttsActiveCard) {
      ttsActiveCard.querySelectorAll('.story-tts-pill').forEach(pill => {
        if (resolveTtsCard(pill) === ttsActiveCard) setPillVisualState(pill, 'speak');
      });
    }
    syncA11yBadges?.();
  };
  window._isCardTtsSpeaking = (node) => Boolean(window._isSchoolTtsSpeaking && ttsActiveCard && resolveTtsCard(node) === ttsActiveCard);

  const handleShare = async (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    const shareData = getCleanPageShareData();
    const isRestrictedWv = /FBAN|FBAV|FBIOS|Instagram|Viber|BytedanceWebview|TikTok|; wv\)/i.test(navigator.userAgent);

    if (navigator.share && !isRestrictedWv) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    const ok = await copyTextSafely(shareData.url);
    if (ok) window._showSchoolToast?.('✅ <strong>Ο σύνδεσμος αντιγράφηκε!</strong>', 'ok', 2800);
    else window._showCopyFallbackToast?.(shareData.url);
  };

  // 1. Το κουμπί (Speed Dial) ανοίγει το Μενού Διαμοιρασμού:
  safeBind('share-master-fab', 'click', (e) => toggleMenu(e, DOM.shareMenu, false, 'show'));
  safeBind('share-master-fab-mob', 'click', (e) => toggleMenu(e, DOM.shareMenu, true, 'show'));

  // 2. Κοινοποίηση (Web Share API):
  safeBind('btn-do-share', 'click', (e) => {
    DOM.shareMenu?.classList.remove('show');
    handleShare(e);
  });

  // 3. Αποστολή στο Viber (με ασφαλές fallback σε PC, Tablet & Meta WebViews):
  safeBind(shareViberBtn, 'click', async (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (navigator.vibrate) navigator.vibrate(12);
    DOM.shareMenu?.classList.remove('show');
    const { title, url } = getCleanPageShareData();
    const ua = navigator.userAgent || '';
    if (/FBAN|FBAV|Instagram/i.test(ua)) {
      const ok = await copyTextSafely(url);
      if (ok) window._showSchoolToast?.('💜 Ο σύνδεσμος αντιγράφηκε — επικολλήστε τον απευθείας στο Viber!', 'ok', 3400);
      else window._showCopyFallbackToast?.(url);
      return;
    }
    const viberHref = `viber://forward?text=${encodeURIComponent((title ? title + ' - ' : '') + url)}`;
    const isTabletDev = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) || (/Macintosh|X11; Linux/i.test(ua) && navigator.maxTouchPoints > 1);
    const isFineDesk = Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches && !/Android|iPhone|iPad|iPod|Mobile/i.test(ua));
    if (!isFineDesk && !isTabletDev) {
      window.location.href = viberHref;
      return;
    }
    let appOpened = false;
    const markOpened = () => { appOpened = true; };
    window.addEventListener('blur', markOpened, { once: true });
    window.addEventListener('pagehide', markOpened, { once: true });
    document.addEventListener('visibilitychange', markOpened, { once: true });
    window.location.href = viberHref;
    setTimeout(async () => {
      window.removeEventListener('blur', markOpened);
      window.removeEventListener('pagehide', markOpened);
      document.removeEventListener('visibilitychange', markOpened);
      if (!appOpened && !document.hidden) {
        const ok = await copyTextSafely(url);
        if (ok) window._showSchoolToast?.('💜 Δεν βρέθηκε η εφαρμογή Viber — ο σύνδεσμος αντιγράφηκε για επικόλληση!', 'ok', 3400);
        else window._showCopyFallbackToast?.(url);
      }
    }, 1050);
  });

  // 4. Αντιγραφή Συνδέσμου με ζωντανή επιβεβαίωση:
  safeBind(shareCopyBtn, 'click', async (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (navigator.vibrate) navigator.vibrate(12);
    const { url } = getCleanPageShareData();
    const ok = await copyTextSafely(url);
    const ic = shareCopyBtn?.querySelector('.icon');
    const lbl = shareCopyBtn?.querySelector('.amb-label');
    if (ok && shareCopyBtn) {
      clearTimeout(shareCopyBtn._cpTimer);
      shareCopyBtn.classList.add('is-copied');
      if (ic) ic.textContent = '✅';
      if (lbl) lbl.textContent = 'Αντιγράφηκε!';
      shareCopyBtn._cpTimer = setTimeout(() => {
        shareCopyBtn.classList.remove('is-copied');
        if (ic) ic.textContent = '🔗';
        if (lbl) lbl.textContent = 'Αντιγραφή Συνδέσμου';
        DOM.shareMenu?.classList.remove('show');
      }, 950);
   } else {
      DOM.shareMenu?.classList.remove('show');
      window._showCopyFallbackToast?.(url);
    }
  });

  // 5. Ακρόαση Σελίδας / Άρθρου (συνδεδεμένη με το ίδιο TTS):
  safeBind(shareTtsBtn, 'click', (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (navigator.vibrate) navigator.vibrate(12);
    DOM.shareMenu?.classList.remove('show');
    DOM.aTts?.click();
  });

  // 6. Εκτύπωση:
  safeBind('btn-do-print', 'click', (e) => {
    e?.preventDefault();
    DOM.shareMenu?.classList.remove('show');
    window.print();
  });

safeBind(DOM.aPrint, 'click', (e) => {
    e?.preventDefault();
    DOM.aMenu?.classList.remove('is-open');
    window.print(); 
  });

const TEMP_A11Y_KEYS = new Set([
    'a11y-noimages',
    'a11y-reading',
    'a11y-focus',
    'a11y-ruler',
    'a11y-glossary'
  ]);
  const TEMP_A11Y_CLASSES = [
    'a11y-noimages',
    'a11y-reading-mode',
    'a11y-focus',
    'a11y-ruler',
    'a11y-glossary'
  ];
  const TEMP_A11Y_TTL_MS = 30 * 60 * 1000;
  let syncRulerListeners = null;
  let closeGlossaryRef = null;
  let tempHiddenAt = 0;

  syncA11yBadges = () => {
    const ttsOn = Boolean(DOM.aTts?.classList.contains('is-active'));
    const hasTemp = ttsOn || TEMP_A11Y_CLASSES.some(c => DOM.html.classList.contains(c));
    const hasTrans = (/(?:^|;\s*)googtrans=\/[^;]+/.test(document.cookie) && !/(?:^|;\s*)googtrans=\/el\/el(?:;|$)/.test(document.cookie)) ||
      Boolean(document.querySelector('select.goog-te-combo')?.value);
    let hasAny = hasTemp || hasTrans;
    if (!hasAny && DOM.aBtns) {
      for (let i = 0; i < DOM.aBtns.length; i++) {
        if (DOM.aBtns[i].classList.contains('is-active')) { hasAny = true; break; }
      }
    }
    el('a11y-fab-mob')?.classList.toggle('has-a11y-active', hasAny);
    el('a11y-fab')?.classList.toggle('has-a11y-active', hasAny);
    DOM.speedDialBtn?.classList.toggle('has-a11y-temp', hasTemp);
  };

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
          try {
            localStorage.removeItem('a11y-reading');
            sessionStorage.removeItem('a11y-reading');
          } catch (e) {}
          bar.hidden = true;
          syncA11yBadges();
        }
      });
      document.body.insertBefore(bar, document.body.firstChild);
    }
    bar.hidden = false;
  };

  const applySetting = (btn, cls, key, active) => {
    DOM.html.classList.toggle(cls, active);
    btn?.classList.toggle('is-active', active);
    try {
      if (TEMP_A11Y_KEYS.has(key)) {
        localStorage.removeItem(key);
        active ? sessionStorage.setItem(key, String(Date.now())) : sessionStorage.removeItem(key);
      } else {
        active ? localStorage.setItem(key, 'true') : localStorage.removeItem(key);
      }
    } catch (e) {}
    if (cls === 'a11y-ruler' && syncRulerListeners) syncRulerListeners();
    if (cls === 'a11y-reading-mode') syncReadingBar(active);
    if (cls === 'a11y-glossary' && !active && closeGlossaryRef) closeGlossaryRef();
    syncA11yBadges();
  };

  DOM.aBtns?.forEach(btn => {
    const { class: cls, key } = btn.dataset;
    if (!cls || !key) return;
    let isSaved = false;
    try {
      if (TEMP_A11Y_KEYS.has(key)) {
        localStorage.removeItem(key);
        const ts = parseInt(sessionStorage.getItem(key) || '0', 10);
        if (ts > 0 && (Date.now() - ts < TEMP_A11Y_TTL_MS)) {
          isSaved = true;
        } else if (ts) {
          sessionStorage.removeItem(key);
        }
      } else {
        isSaved = localStorage.getItem(key) === 'true';
      }
    } catch (e) {}
    if (isSaved) applySetting(btn, cls, key, true);
    safeBind(btn, 'click', (e) => {
      e?.preventDefault();
      applySetting(btn, cls, key, !DOM.html.classList.contains(cls));
    });
  });
  syncA11yBadges();

  const expireIdleTempA11y = () => {
    if (!tempHiddenAt || (Date.now() - tempHiddenAt < TEMP_A11Y_TTL_MS)) {
      tempHiddenAt = 0;
      return;
    }
    tempHiddenAt = 0;
    DOM.aBtns?.forEach(btn => {
      const { class: cls, key } = btn.dataset;
      if (key && TEMP_A11Y_KEYS.has(key) && DOM.html.classList.contains(cls)) {
        applySetting(btn, cls, key, false);
      }
    });
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (TEMP_A11Y_CLASSES.some(c => DOM.html.classList.contains(c))) tempHiddenAt = Date.now();
    } else {
      expireIdleTempA11y();
    }
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) expireIdleTempA11y();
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

stopTts();
    
// Επαναφορά της μετάφρασης (ακόμα κι αν δεν έχει προλάβει να φορτώσει το select της Google)
    const langListReset = document.getElementById('a11y-lang-list');
    if (langListReset) langListReset.style.display = 'none';
    DOM.aTranslate?.classList.remove('is-active');
    const realCombo = document.querySelector('select.goog-te-combo');
    const hasTransCookie = /(?:^|;\s*)googtrans=\/[^;]+/.test(document.cookie) && !/(?:^|;\s*)googtrans=\/el\/el(?:;|$)/.test(document.cookie);
    const hasTransDomOrUrl = /\btranslated-(?:ltr|rtl)\b/.test(DOM.html.className) ||
      window.location.hash.includes('googtrans') ||
      window.location.search.includes('googtrans');
    if ((realCombo && realCombo.value && realCombo.value !== 'el') || hasTransCookie || hasTransDomOrUrl) {
      applyLang('el');
    }
  });


const isTtsSupported = 'SpeechSynthesisUtterance' in window;
let ttsSession = 0;
let ttsPlaying = false;
let ttsWakeLock = null;

const syncTtsWakeLock = async (active) => {
  if (!active) {
    const wl = ttsWakeLock;
    ttsWakeLock = null;
    if (wl) { try { await wl.release(); } catch (e) {} }
    return;
  }
  if ((ttsWakeLock && !ttsWakeLock.released) || document.hidden || !navigator.wakeLock?.request) return;
  try {
    const wl = await navigator.wakeLock.request('screen');
    if (!ttsPlaying && !window._isMiniTtsPlaying?.()) {
      try { await wl.release(); } catch (e) {}
      return;
    }
    ttsWakeLock = wl;
    wl.addEventListener?.('release', () => {
      if (ttsWakeLock === wl) ttsWakeLock = null;
    }, { once: true });
  } catch (e) {}
};
window._syncTtsWakeLock = syncTtsWakeLock;

let pendingTtsCard = null;
let pendingTtsTimer = null;
let isPrimingTts = false;
const clearPendingCardTts = () => {
  pendingTtsCard = null;
  if (pendingTtsTimer) { clearTimeout(pendingTtsTimer); pendingTtsTimer = null; }
  document.querySelectorAll('.story-tts-pill.is-loading-tts').forEach(p => setPillVisualState(p, 'idle'));
};

const stopTts = () => {
  clearPendingCardTts();
  isPrimingTts = false;
  ttsSession++;
  ttsPlaying = false;
  if (!window._isMiniTtsPlaying?.()) syncTtsWakeLock(false);
  window.currentSpeechUtterance = null;
  if (isTtsSupported) {
    try { window.speechSynthesis.cancel(); } catch (err) {}
  }
  syncAllTtsButtons(false);
};
window._stopSchoolTts = () => {
  clearPendingCardTts();
  window._stopMiniTts?.();
  if (ttsPlaying || (isTtsSupported && !isPrimingTts && (window.speechSynthesis.speaking || window.speechSynthesis.pending))) {
    stopTts();
  }
};

const stripTtsNoise = (str) => String(str || '')
  .replace(/\b(?:https?:\/\/|www\.)\S+/gi, ' σύνδεσμος ')
  .replace(/([0-9])\uFE0F?\u20E3/g, '$1. ')
  .replace(/(?:[#*]\uFE0F?\u20E3|[\u{1F1E6}-\u{1F1FF}]{2}|[\p{Extended_Pictographic}\p{Emoji_Presentation}\p{Emoji_Modifier}\u200D\uFE0E\uFE0F\u2600-\u27BF\u2190-\u21FF\u25A0-\u25FF\u2B00-\u2BFF])/gu, ' ')
  .replace(/\s+([.!?;,\u037E:])/g, '$1')
  .replace(/([.!?;\u037E])\s*\.[ \t]*/g, '$1 ')
  .replace(/\.{2,}/g, '.')
  .replace(/\s+/g, ' ')
  .trim();

const TTS_ABBREV_RE = /^(?:δηλ|κλπ|κα|κκ|δρ|σελ|τηλ|αρ|αριθ|αριθμ|πρωτ|δημ|σχ|νηπ|ταξ|τμ|βλ|πρβλ|κεφ|παρ|εικ|τομ|εκδ|αγ|πχ|πμ|μμ|κ|ν)$/i;
const isTtsAbbrevDot = (str, dotIdx) => {
  let s = dotIdx - 1;
  while (s >= 0 && /[\p{L}\p{N}.]/u.test(str[s])) s--;
  const rawTok = str.slice(s + 1, dotIdx);
  if (!rawTok) return false;
  if (rawTok.includes('.')) return true;
  if (/^\d{1,2}$/.test(rawTok)) {
    return s < 0 || /[.!?;\u037E·\n]\s*$/.test(str.slice(Math.max(0, s - 4), s + 1));
  }
  const cleanTok = rawTok.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (cleanTok.length === 1 && /\p{L}/u.test(cleanTok)) return true;
  return TTS_ABBREV_RE.test(cleanTok);
};

const pickBestTtsVoice = (langCode) => {
  if (!isTtsSupported || typeof window.speechSynthesis?.getVoices !== 'function') return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  const normReq = String(langCode || 'el-GR').toLowerCase().replace('_', '-');
  const base = normReq.split('-')[0];
  const matches = voices.filter(v => {
    const vl = String(v.lang || '').toLowerCase().replace('_', '-');
    return vl === normReq || vl === base || vl.startsWith(base + '-') || (base === 'el' && /greek|ελλην/i.test(v.name || ''));
  });
  if (!matches.length) return null;
  const scoreVoice = (v) => {
    const vl = String(v.lang || '').toLowerCase().replace('_', '-');
    let sc = 0;
    if (vl === normReq) sc += 4;
    if (/google|microsoft|natural|neural/i.test(v.name || '')) sc += 3;
    if (v.localService) sc += 2;
    if (v.default) sc += 1;
    return sc;
  };
  matches.sort((a, b) => scoreVoice(b) - scoreVoice(a));
  return matches[0];
};
window._pickSchoolTtsVoice = pickBestTtsVoice;

['a11y-fab', 'a11y-fab-mob', 'share-master-fab', 'share-master-fab-mob'].forEach(id => {
  el(id)?.addEventListener('pointerdown', () => {
    if (isTtsSupported) { try { window.speechSynthesis.getVoices(); } catch (e) {} }
  }, { once: true, passive: true });
});

const splitTtsChunks = (txt, maxLen = 185) => {
  const out = [];
  let rest = txt;
  while (rest.length > maxLen) {
    let cut = -1;
    for (let i = maxLen; i >= 70; i--) {
      const ch = rest[i - 1];
      if ((ch === '.' || ch === '!' || ch === '?' || ch === ';' || ch === '\u037E') && rest[i] === ' ') {
        if (ch === '.' && isTtsAbbrevDot(rest, i - 1)) continue;
        cut = i;
        break;
      }
    }
    if (cut === -1) {
      for (let i = maxLen; i >= 90; i--) {
        const ch = rest[i - 1];
        if ((ch === ',' || ch === '·' || ch === ':' || ch === '—' || ch === '-') && rest[i] === ' ') {
          cut = i;
          break;
        }
      }
    }
    if (cut === -1) cut = rest.lastIndexOf(' ', maxLen);
    if (cut <= 0) cut = maxLen;
    const piece = rest.slice(0, cut).trim();
    if (/[\p{L}\p{N}]/u.test(piece)) out.push(piece);
    rest = rest.slice(cut).trim();
  }
  if (rest && /[\p{L}\p{N}]/u.test(rest)) out.push(rest);
  return out;
};

if (isTtsSupported) {
    window.addEventListener('pagehide', stopTts);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      if (ttsPlaying) {
        if (window.speechSynthesis.paused) {
          try { window.speechSynthesis.resume(); } catch (e) {}
        }
        if (!window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
          stopTts();
          return;
        }
      }
      if (ttsPlaying || window._isMiniTtsPlaying?.()) syncTtsWakeLock(true);
    });
  }

const startTtsForCard = (card) => {
    if (!card || !DOM.aTts) return;
    window._ttsTargetCard = card;
    window._forceFullArticleTts = true;
    DOM.aTts.click();
  };

  window._onCardExpandedForTts = (postNode) => {
    if (!pendingTtsCard) return;
    const card = resolveTtsCard(postNode);
    if (card && card === pendingTtsCard) {
      clearPendingCardTts();
      startTtsForCard(card);
    }
  };

  window._toggleCardTts = (triggerNode) => {
    const card = resolveTtsCard(triggerNode);
    const wasPendingSame = Boolean(card && pendingTtsCard === card);
    clearPendingCardTts();
    if (!card) {
      window._forceFullArticleTts = true;
      DOM.aTts?.click();
      return;
    }
    if (wasPendingSame) return;
    if ((ttsPlaying || (isTtsSupported && (window.speechSynthesis.speaking || window.speechSynthesis.pending))) && ttsActiveCard === card) {
      stopTts();
      return;
    }
    if (window._isMiniTtsPlaying?.()) window._stopMiniTts?.();
    if (ttsPlaying || (isTtsSupported && !isPrimingTts && (window.speechSynthesis.speaking || window.speechSynthesis.pending))) {
      stopTts();
    }

    const regBtn = card.querySelector('.custom-read-more:not(.local-read-more)');
    const locBtn = card.querySelector('.custom-read-more.local-read-more:not(.is-parent-close)');
    const needsOpenBtn = (regBtn && !card.querySelector('.fetched-content-wrapper.is-open'))
      ? regBtn
      : ((locBtn && !card.querySelector('.local-content-wrapper.is-open')) ? locBtn : null);

    if (needsOpenBtn) {
      if (!needsOpenBtn.classList.contains('is-loading')) needsOpenBtn.click();
      const nowOpen = regBtn
        ? Boolean(card.querySelector('.fetched-content-wrapper.is-open'))
        : Boolean(card.querySelector('.local-content-wrapper.is-open'));
      if (nowOpen) {
        startTtsForCard(card);
        return;
      }
      if (isTtsSupported && /iPad|iPhone|iPod|Macintosh/i.test(navigator.userAgent || '') && !window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
        try {
          isPrimingTts = true;
          const prime = new SpeechSynthesisUtterance(' ');
          prime.volume = 0;
          prime.rate = 10;
          prime.onend = prime.onerror = () => { isPrimingTts = false; };
          window.speechSynthesis.speak(prime);
        } catch (err) { isPrimingTts = false; }
      }
    pendingTtsCard = card;
      card.querySelectorAll('.story-tts-pill').forEach(p => {
        if (resolveTtsCard(p) === card) setPillVisualState(p, 'load');
      });
      pendingTtsTimer = setTimeout(clearPendingCardTts, 8000);
      return;
    }
    startTtsForCard(card);
  };

  document.getElementById('main-juke-player')?.addEventListener('play', () => {
    clearPendingCardTts();
    window._stopSchoolTts?.();
  }, { passive: true });

safeBind(DOM.aTts, 'click', (e) => {
    e?.preventDefault();
    clearPendingCardTts();
    const forceFullArt = Boolean(window._forceFullArticleTts);
    const explicitCard = resolveTtsCard(window._ttsTargetCard);
    window._forceFullArticleTts = false;
    window._ttsTargetCard = null;

    const notifyTts = (msg) => {
      ttsActiveCard = null;
      DOM.aMenu?.classList.remove('is-open');
      if (window._showSchoolToast) window._showSchoolToast(msg, 'warn', 4500);
      else alert(msg.replace(/<[^>]+>/g, ''));
    };
    if (!isTtsSupported) { notifyTts('🔇 Η φωνητική ανάγνωση δεν υποστηρίζεται σε αυτή την εφαρμογή.'); return; }
    if (window._isMiniTtsPlaying?.()) {
      window._stopMiniTts?.();
    }
    if (ttsPlaying || (!isPrimingTts && (window.speechSynthesis.speaking || window.speechSynthesis.pending))) {
      const sameTarget = !explicitCard || ttsActiveCard === explicitCard;
      stopTts();
      if (sameTarget) return;
    }
    isPrimingTts = false;

  const extractCleanPostText = (postContainer, bodyNode) => {
    const titleEl = postContainer?.querySelector('.post-title, .entry-title, .mobile-index-title');
    const titleTxt = titleEl ? titleEl.textContent.replace(/\s+/g, ' ').trim() : '';
    const clone = (bodyNode || postContainer).cloneNode(true);
    clone.querySelectorAll('[data-no-tts], .story-head-meta, .story-read-bar, .story-bridges-box, .parent-post-share, .mp-parent-head, .campus-ctx-wrap, .smart-feedback-container, .custom-read-more, .post-footer, .post-share-buttons, #modern-mobile-share, .modern-mobile-share, .modern-share-container, .drawer-share-bar, .yt-lite-box, .ai-page-helper-wrap, [role="dialog"], .modal, script, style, noscript, iframe, svg, button, input, select, textarea, canvas, audio, video, [hidden], [aria-hidden="true"], [style*="display:none" i], [style*="display: none" i]').forEach(n => n.remove());
    if (clone.querySelector('.fetched-content-wrapper.is-open')) {
      clone.querySelectorAll('.mobile-snippet-text').forEach(n => n.remove());
    }
    clone.querySelectorAll('.fetched-content-wrapper:not(.is-open)').forEach(n => n.remove());
    clone.querySelectorAll('a[href]').forEach(a => {
      const t = (a.textContent || '').trim();
      if (/^(?:https?:\/\/|www\.)\S+$/i.test(t)) {
        a.textContent = a.getAttribute('aria-label') || a.getAttribute('title') || 'σύνδεσμος';
      }
    });
    clone.querySelectorAll('th:not(:last-child), td:not(:last-child)').forEach(cell => cell.append(' · '));
    clone.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
    clone.querySelectorAll('h1, h2, h3, h4, h5, h6, p, div, li, tr, blockquote, figcaption, summary, dt, dd, .story-polaroid-cap').forEach(el => el.append('\n'));
    const bodyTxt = (clone.textContent || '')
      .replace(/([^\s.!?;\u037E…:,\-–—\n])\s*\n+/g, '$1. ')
      .replace(/\s+/g, ' ')
      .trim();
    return titleTxt && !bodyTxt.startsWith(titleTxt) ? `${titleTxt}. ${bodyTxt}` : bodyTxt;
  };

  let textToRead = '';
  const selectedTxt = forceFullArt ? '' : (window.getSelection?.().toString().trim() || '');

  if (explicitCard) {
    ttsActiveCard = explicitCard;
    const bodyEl = explicitCard.querySelector('.post-body, .entry-content') || explicitCard;
    textToRead = extractCleanPostText(explicitCard, bodyEl);
} else if (selectedTxt.length >= 4) {
    const selNode = window.getSelection?.()?.anchorNode;
    ttsActiveCard = resolveTtsCard(selNode?.nodeType === 1 ? selNode : selNode?.parentElement);
    textToRead = selectedTxt;
  } else {
    const openDrawer = document.querySelector('.fetched-content-wrapper.is-open');
    const openCard = !openDrawer ? document.querySelector('.post-outer.is-expanded, .mobile-post-outer.is-expanded, .post.is-expanded') : null;
    if (openDrawer) {
      const parentPost = openDrawer.closest('.post-outer, .post, article, .mobile-post-outer');
      ttsActiveCard = resolveTtsCard(parentPost);
      const bodyEl = parentPost?.querySelector('.post-body, .entry-content') || openDrawer;
      textToRead = extractCleanPostText(parentPost, bodyEl);
    } else if (openCard) {
      ttsActiveCard = resolveTtsCard(openCard);
      const bodyEl = openCard.querySelector('.post-body, .entry-content') || openCard;
      textToRead = extractCleanPostText(openCard, bodyEl);
    } else {
      const postBodies = Array.from(document.querySelectorAll('.post-body, .entry-content'));
      const articles = postBodies.length > 0 ? postBodies : Array.from(document.querySelectorAll('article'));

      if (articles.length === 1) {
        const parentPost = articles[0].closest('.post-outer, .post, article, .mobile-post-outer');
        ttsActiveCard = resolveTtsCard(parentPost || articles[0]);
        textToRead = extractCleanPostText(parentPost, articles[0]);
      } else if (articles.length > 1) {
        const vh = window.innerHeight || document.documentElement.clientHeight;
        const visibleFull = articles.filter(b => {
          const card = b.closest('.post-outer, .post, article, .mobile-post-outer') || b;
          if (card.querySelector('.custom-read-more:not(.is-parent-close)')) return false;
          const r = card.getBoundingClientRect();
          return r.height > 0 && r.top < vh * 0.65 && r.bottom > vh * 0.22;
        });
        if (visibleFull.length >= 1) {
          const focusY = vh * 0.28;
          const bestBody = visibleFull.length === 1
            ? visibleFull[0]
            : visibleFull.reduce((best, cur) => {
                const br = best.getBoundingClientRect();
                const cr = cur.getBoundingClientRect();
                const bDist = Math.abs(Math.max(br.top, Math.min(focusY, br.bottom)) - focusY);
                const cDist = Math.abs(Math.max(cr.top, Math.min(focusY, cr.bottom)) - focusY);
                return cDist < bDist ? cur : best;
              });
          const parentPost = bestBody.closest('.post-outer, .post, article, .mobile-post-outer');
          ttsActiveCard = resolveTtsCard(parentPost || bestBody);
          textToRead = extractCleanPostText(parentPost, bestBody);
        } else {
          notifyTts('📖 Πατήστε πρώτα <strong>«Διαβάστε περισσότερα»</strong> στο άρθρο που θέλετε να ακούσετε, ή μαρκάρετε ένα κείμενο.');
          return;
        }
      }
    }
  }

  const chunks = splitTtsChunks(stripTtsNoise(textToRead));
  if (!chunks.length) {
    notifyTts('🔇 Δεν βρέθηκε κείμενο άρθρου για ανάγνωση σε αυτή τη σελίδα.');
    return;
  }

  const jukeAudio = document.getElementById('main-juke-player');
  if (jukeAudio && !jukeAudio.paused) { try { jukeAudio.pause(); } catch (err) {} }
  document.querySelectorAll('.yt-lite-box.is-playing iframe, #yt-player, #yt-player-mobile').forEach(el => {
    if (el.tagName === 'IFRAME') pauseYtIframe(el);
  });

const activeLang = document.querySelector('select.goog-te-combo')?.value;
  const targetLang = activeLang ? activeLang : CONFIG.TTS_LANG;
  const mySession = ++ttsSession;
  ttsPlaying = true;
  syncTtsWakeLock(true);
  syncAllTtsButtons(true);

  let chosenVoice = pickBestTtsVoice(targetLang);
  let chunkIdx = 0;
  const speakNextChunk = () => {
    if (!ttsPlaying || mySession !== ttsSession || (DOM.aTts && !DOM.aTts.classList.contains('is-active'))) {
      stopTts();
      return;
    }
    if (chunkIdx >= chunks.length) {
      stopTts();
      return;
    }
    const speech = new SpeechSynthesisUtterance(chunks[chunkIdx++]);
    window.currentSpeechUtterance = speech;
    if (!chosenVoice) chosenVoice = pickBestTtsVoice(targetLang);
    if (chosenVoice) {
      speech.voice = chosenVoice;
      speech.lang = chosenVoice.lang || targetLang;
    } else {
      speech.lang = targetLang;
    }
    speech.onend = () => {
      if (!ttsPlaying || mySession !== ttsSession) return;
      speakNextChunk();
    };
  speech.onerror = () => {
      if (mySession !== ttsSession) return;
      stopTts();
    };
    if (window.speechSynthesis.paused) {
      try { window.speechSynthesis.resume(); } catch (err) {}
    }
    window.speechSynthesis.speak(speech);
  };

  if (chosenVoice || (window.speechSynthesis.getVoices?.() || []).length > 0) {
    speakNextChunk();
  } else {
    let booted = false;
    const bootWhenReady = () => {
      if (booted) return;
      booted = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', bootWhenReady);
      chosenVoice = pickBestTtsVoice(targetLang);
      if (ttsPlaying && mySession === ttsSession) speakNextChunk();
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', bootWhenReady, { once: true });
    setTimeout(bootWhenReady, 380);
  }

});
  
// --- ΝΕΟΣ ΜΗΧΑΝΙΣΜΟΣ GOOGLE TRANSLATE (Φόρτωση On-Demand) ---
  window.googleTranslateElementInit_custom = () => {
    new window.google.translate.TranslateElement({
      pageLanguage: 'el',
      autoDisplay: false
    }, 'google_translate_element_custom');
  };

 const markNoTranslateDynamic = () => {
    document.querySelectorAll(
      '#a11y-lang-list, .stat-number, .eortologio-icon, .c-day-temps, .eh-val, .hub-live-temp, .floating-reactions, .smart-feedback-container, .myth-hud-metrics, .sq-char-count, .lightbox-counter, .my-custom-lightbox-counter, #album-lb-counter'
    ).forEach(node => {
      node.classList.add('notranslate');
      node.setAttribute('translate', 'no');
    });
  };

  const loadGoogleTranslateOnce = () => {
    markNoTranslateDynamic();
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
    markNoTranslateDynamic();
    combo.value = lang;
    combo.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
    syncA11yBadges?.();
    
    const langList = document.getElementById('a11y-lang-list');
    if (langList) langList.style.display = 'none';
    if (typeof DOM !== 'undefined') {
      DOM.aTranslate?.classList.remove('is-active');
      if (DOM.aMenu) {
        DOM.aMenu.classList.remove('is-open');
        DOM.aMenu.scrollTop = 0;
      }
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
        !DOM.parentsMenu?.classList.contains('show') &&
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
    if (DOM.parentsMenu?.classList.contains('show') && !DOM.parentsMenu.contains(t) && !t.closest('#parents-fab-mob')) DOM.parentsMenu.classList.remove('show');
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
    let lastMaxScrollCheck = 0;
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
          DOM.parentsMenu?.classList.contains('show') ||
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
            const nowTs = performance.now();
            if (rawY >= cachedMaxScroll - 15 && nowTs - lastMaxScrollCheck > 500) {
              lastMaxScrollCheck = nowTs;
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
      
      const isMobile = screenW <= 768;
      const isCoarseTablet = !isMobile && screenW <= 1400;
      const paddingX = isMobile ? 9 : (isCoarseTablet ? 16 : 15);
      const paddingBottom = (screenW >= 768 && screenH <= 780) ? 22 : (isMobile ? 12 : (isCoarseTablet ? 20 : 55));

      const centerX = rect.left + (rect.width / 2);
      const isRight = centerX > screenW / 2;
      
      const snapX = isRight ? screenW - rect.width - paddingX : paddingX;
      
      // Υπολογίζουμε πού είναι το "πάτωμα"
      const maxTop = screenH - rect.height - paddingBottom;
      const snapY = Math.max(80, Math.min(rect.top, maxTop));

      dialWrapper.style.setProperty('left', `${snapX}px`, 'important');
      dialWrapper.style.setProperty('top', `${snapY}px`, 'important');

    dialWrapper.classList.toggle('is-snapped-right', isRight);
      document.body.classList.toggle('dial-sub-right', isRight);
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
      if (DOM.speedDialMenu?.classList.contains('is-open')) window.toggleSpeedDial(true);

     if (!isDragging && dialWrapper.style.left) {
        dialWrapper.style.removeProperty('left');
        dialWrapper.style.removeProperty('top');
        dialWrapper.style.removeProperty('bottom');
        dialWrapper.style.removeProperty('right');
      dialWrapper.classList.remove('is-snapped-right');
        document.body.classList.remove('dial-sub-right', 'dial-sub-top', 'dial-sub-bottom');
        document.body.style.removeProperty('--dial-sub-top');
        document.body.style.removeProperty('--dial-sub-bottom');
        document.body.style.removeProperty('--dial-sub-maxh');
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
// --- Χάρακας Ανάγνωσης (0 MB VRAM SolidColor Quads - Ενεργός ΜΟΝΟ όταν ανάβει ο Χάρακας) ---
  const rulerMask = document.getElementById('reading-ruler-mask');
  let rulerTopShade = null;
  let rulerBotShade = null;
  let tickingRuler = false;
  let rulerBound = false;
  let lastRulerY = -1;
  const RULER_HALF = 60;

  const ensureRulerShades = () => {
    if (!rulerMask) return false;
    if (!rulerTopShade) {
      rulerMask.style.transform = '';
      rulerTopShade = document.createElement('div');
      rulerTopShade.className = 'rr-shade';
      rulerBotShade = document.createElement('div');
      rulerBotShade.className = 'rr-shade';
      rulerMask.replaceChildren(rulerTopShade, rulerBotShade);
    }
    return true;
  };

  const paintRulerAt = (rawY) => {
    if (!ensureRulerShades()) return;
    const vh = window.innerHeight || document.documentElement.clientHeight || 600;
    const y = Math.max(RULER_HALF, Math.min(vh - RULER_HALF, Math.round(rawY)));
    if (y === lastRulerY) return;
    lastRulerY = y;
    rulerTopShade.style.transform = `translate3d(0, calc(${y - RULER_HALF}px - 100%), 0)`;
    rulerBotShade.style.transform = `translate3d(0, ${y + RULER_HALF}px, 0)`;
  };

  const updateRuler = (e) => {
    if (!rulerMask || tickingRuler) return;
    const pt = e.touches ? e.touches[0] : e;
    if (!pt) return;
    const y = pt.clientY;
    tickingRuler = true;
    window.requestAnimationFrame(() => {
      paintRulerAt(y);
      tickingRuler = false;
    });
  };

  syncRulerListeners = () => {
    const shouldBind = Boolean(rulerMask && DOM.html.classList.contains('a11y-ruler'));
    if (shouldBind === rulerBound) return;
    rulerBound = shouldBind;
    if (shouldBind) {
      paintRulerAt(lastRulerY > 0 ? lastRulerY : (window.innerHeight || 600) * 0.42);
      document.addEventListener('mousemove', updateRuler, { passive: true });
      document.addEventListener('touchmove', updateRuler, { passive: true });
      document.addEventListener('touchstart', updateRuler, { passive: true });
    } else {
      document.removeEventListener('mousemove', updateRuler);
      document.removeEventListener('touchmove', updateRuler);
      document.removeEventListener('touchstart', updateRuler);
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
  closeGlossaryRef = closeGlossary;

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

 const fetchDefinition = async (word, x, y, bottomY = y + 24) => {
    clearTimeout(glossaryTimeout);

    currentWordRequested = word;

    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    const offset = isTouch ? 70 : 10;

    const updateTooltip = (htmlContent) => {
      glossaryTooltip.innerHTML = htmlContent;
      glossaryTooltip.classList.add('is-visible');

      const vw = document.documentElement.clientWidth || window.innerWidth;
      const vh = window.innerHeight || document.documentElement.clientHeight;
      const tWidth = glossaryTooltip.offsetWidth;
      const tHeight = glossaryTooltip.offsetHeight;
      const minX = (tWidth / 2) + 12;
      const maxX = Math.max(minX, vw - (tWidth / 2) - 12);
      const safeX = Math.max(minX, Math.min(x, maxX));

      const arrowX = Math.max(18, Math.min(tWidth - 18, x - (safeX - tWidth / 2)));
      glossaryTooltip.style.setProperty('--gl-arrow-x', `${Math.round(arrowX)}px`);
      glossaryTooltip.style.left = `${safeX}px`;

      const aboveAnchorY = y - offset;
      if (aboveAnchorY - tHeight >= 12) {
        glossaryTooltip.classList.remove('is-below');
        glossaryTooltip.style.top = `${aboveAnchorY}px`;
        glossaryTooltip.style.transform = 'translate(-50%, -100%)';
      } else {
        const belowOffset = isTouch ? 44 : 12;
        const safeTop = Math.max(12, Math.min(bottomY + belowOffset, vh - tHeight - 12));
        glossaryTooltip.classList.add('is-below');
        glossaryTooltip.style.top = `${safeTop}px`;
        glossaryTooltip.style.transform = 'translate(-50%, 0)';
      }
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
    if (targetNode.closest && targetNode.closest('#smart-toc-wrapper, #a11y-menu, #search-pop, #contact-options, #mobile-speed-dial, #share-options, #lib-options, #parents-options')) return;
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

      fetchDefinition(word, x, y, rect.bottom);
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

    const initInstantSearchStub = () => {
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

    fInput.removeAttribute('required');
      formEl.setAttribute('novalidate', 'novalidate');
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
      const popForm = sPop.querySelector('form');
     if (popForm && !popForm.classList.contains('wiki-glass-search')) {
        popForm.className = 'wiki-glass-search';
        popForm.setAttribute('action', '/search');
        popForm.removeAttribute('style');
        popForm.innerHTML =
          '<span class="wiki-search-icon">🔍</span>' +
          '<input type="text" name="q" class="wiki-search-input" placeholder="Αναζήτηση στο σχολείο..." autocomplete="off" spellcheck="false"/>' +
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

    window._closeAllMenus = closeAllMenus;
    window._sisTargets = rawTargets;
    window._ensureInstantSearch = () => window._DP.load('ondemand').then(() => window._bootInstantSearchCore?.());
    window.openParentPostsModal = () => {
      window._ensureInstantSearch().then(() => window._openSisModal?.('', null, 'parents'));
    };

    document.querySelectorAll('.callout-action').forEach(rawCard => {
      let card = rawCard;
      let ctaBtn = card.querySelector('.callout-button');
      if (!ctaBtn || card.querySelector('.callout-all-parents-btn')) return;
      const targetHref = card.getAttribute('href') || ctaBtn.getAttribute('href') || 'https://dimperist.blogspot.com/p/blog-page_01.html';
      if (card.tagName === 'A') {
        const divCard = document.createElement('div');
        Array.from(card.attributes).forEach(attr => { if (attr.name.toLowerCase() !== 'href') divCard.setAttribute(attr.name, attr.value); });
        while (card.firstChild) divCard.appendChild(card.firstChild);
        card.replaceWith(divCard);
        card = divCard;
        ctaBtn = card.querySelector('.callout-button');
      }
      if (ctaBtn.tagName !== 'A') {
        const aCta = document.createElement('a');
        aCta.className = ctaBtn.className;
        aCta.href = targetHref;
        while (ctaBtn.firstChild) aCta.appendChild(ctaBtn.firstChild);
        ctaBtn.replaceWith(aCta);
        ctaBtn = aCta;
      } else if (!ctaBtn.getAttribute('href')) {
        ctaBtn.href = targetHref;
      }
      const wrap = document.createElement('div');
      wrap.className = 'callout-btns-wrap';
      ctaBtn.parentNode.insertBefore(wrap, ctaBtn);
      const showAllBtn = document.createElement('button');
      showAllBtn.type = 'button';
      showAllBtn.className = 'callout-all-parents-btn';
      showAllBtn.textContent = '📚 Δείτε τις αναρτήσεις γονέων';
      showAllBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (navigator.vibrate) navigator.vibrate(12);
        window.openParentPostsModal();
      });
      wrap.append(ctaBtn, showAllBtn);
      card.addEventListener('click', (e) => {
        if (e.target.closest('a, button') || window.getSelection?.().toString().trim().length > 0) return;
        window.location.href = ctaBtn.href;
      });
    });

    ['search-fab', 'search-fab-mob', 'search-trigger-lib', 'nav-search-btn'].forEach(id => {
      const btn = el(id);
      if (btn) {
        btn.addEventListener('pointerenter', window._ensureInstantSearch, { once: true, passive: true });
        btn.addEventListener('touchstart', window._ensureInstantSearch, { once: true, passive: true });
      }
    });

    rawTargets.forEach(({ rootEl, inputEl, isPopup }) => {
      const warmEl = isPopup ? inputEl : (rootEl.closest('.uni-search-card') || rootEl);
      ['pointerenter', 'touchstart', 'focusin', 'input'].forEach(evt => {
        warmEl.addEventListener(evt, () => { if (rootEl.dataset?.searchMode !== 'wiki') window._ensureInstantSearch(); }, { once: true, passive: true });
      });
     const formNode = isPopup ? rootEl.querySelector('form') : rootEl;
      formNode?.addEventListener('submit', (e) => {
        const val = inputEl.value.trim();
        if (rootEl.dataset?.searchMode === 'wiki') {
          if (!val) {
            e.preventDefault();
            window._showSchoolToast?.('✍️ Γράψτε μια λέξη για αναζήτηση στη <strong>Wikipedia</strong>.', 'neutral', 2800);
            inputEl.focus({ preventScroll: true });
          }
          return;
        }
        if (window._sisBooted) return;
        e.preventDefault();
        e.stopPropagation();
        if (val.length < 2) {
          window._showSchoolToast?.('🔍 Πληκτρολογήστε τουλάχιστον <strong>2 γράμματα</strong> για αναζήτηση.', 'neutral', 2800);
          inputEl.focus({ preventScroll: true });
          return;
        }
        window._ensureInstantSearch().then(() => {
          window._openSisModal?.(inputEl.value, inputEl, 'all');
        });
      });
    });
  };

  initInstantSearchStub();
  };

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
  document.getElementById('parents-options')?.classList.remove('show');
  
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

if (isMobile) {
    window._syncDialSubmenuPos?.();
    if (typeof window.toggleSpeedDial === 'function') window.toggleSpeedDial(true);
  }

 const contactMenu = document.getElementById('contact-options');
  if (contactMenu && !contactMenu.classList.contains('show')) {
    window._flushWxSubmenu?.();
  }
  contactMenu?.classList.toggle('mobile-pos', isMobile);
  contactMenu?.classList.toggle('show');
};


window.handleSearchFromLib = (e) => {
  e?.preventDefault();
  e?.stopPropagation();
  document.getElementById('lib-options')?.classList.remove('show');
  document.getElementById('parents-options')?.classList.remove('show');
  document.getElementById('contact-options')?.classList.remove('show');
  document.getElementById('a11y-menu')?.classList.remove('is-open');
  document.getElementById('share-options')?.classList.remove('show');
  
  // ΠΡΟΣΘΗΚΗ: Άμεσο κλείσιμο του Χάρτη Άρθρου για αποφυγή επικάλυψης (overlap) στα κινητά
  document.getElementById('smart-toc-panel')?.classList.remove('is-open');
  document.getElementById('smart-toc-wrapper')?.classList.remove('is-open');

const sPop = document.getElementById('search-pop');
  if (sPop) {
    window._ensureInstantSearch?.();
    window._syncDialSubmenuPos?.();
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
        text: "Εξερευνήστε διαδραστικά την αυλή και τους χώρους του σχολείου μας ή περιηγηθείτε στους χάρτες ιστορίας της Περίστασης και της Πιερίας!",
        primaryBtn: "Χάρτες & Ιστορία 🗺️",
        destPill: "Χάρτες & Αυλή ↗",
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
        text: "Εξερευνήστε τα βιβλία στα ράφια της Δανειστικής μας (με κράτηση από το σπίτι) ή διαβάστε δωρεάν ψηφιακά παραμύθια:",
        primaryBtn: "Κατάλογος Δανειστικής 📚",
        destPill: "+330 e-Books ↗",
        themeColor: "#8b5cf6"
      },
  "Υλικό": {
        icon: "📝🦉",
        text: "Χρήσιμο εκπαιδευτικό υλικό, φύλλα εργασίας, διαδραστικές εφαρμογές και επιλεγμένοι εκπαιδευτικοί σύνδεσμοι για όλες τις τάξεις (Α'–Στ').",
        primaryBtn: "Εκπαιδευτικό Υλικό 🚀",
        secondaryBtn: { text: "Χρήσιμοι Σύνδεσμοι 🔗", url: "https://dimperist.blogspot.com/p/blog-page_23.html" },
        destPill: "Αρχεία ↗",
        themeColor: "#0ea5e9"
      }
    };

    const resolveStatKey = (el) => {
      if (!el) return "";
      if (el.dataset?.stat && modalData[el.dataset.stat]) return el.dataset.stat;
      const h = el.getAttribute?.("href") || "";
      let key = "";
      if (h.includes("blog-page_93")) key = "Τμήματα";
      else if (h.includes("blog-page_94")) key = "Μαθητές/τριες";
      else if (h.includes("blog-page_58")) key = "Εκπαιδευτικοί";
      else if (h.includes("dimper-lib") || h.includes("vivliogonia-perist")) key = "Βιβλιοθήκη";
      else if (h.includes("view/dimper")) key = "Υλικό";
      else key = el.querySelector?.(".stat-label")?.textContent.trim() || "";
      if (key && modalData[key] && el.dataset) el.dataset.stat = key;
      return key;
    };

    const getOrthodoxEaster = (year) => {
      const a = year % 19, b = year % 4, c = year % 7;
      const d = (19 * a + 15) % 30;
      const e = (2 * b + 4 * c + 6 * d + 6) % 7;
      const dt = new Date(year, 2, 22);
      dt.setDate(dt.getDate() + d + e + 13);
      return dt;
    };

const DL_CNT_KEY = 'dimper_dl_cnt_v2';
    const DL_DEFAULT_CNT = 985;
    try { localStorage.removeItem('dimper_dl_cnt_v1'); } catch (e) {}
    const EBOOKS_DEFAULT_CNT = 330;
    const DL_CATALOG_URL = 'https://vivliogonia-perist.blogspot.com/';

    const readCachedBooksCount = () => {
      try {
        const savedCnt = parseInt(localStorage.getItem(BOOKS_CNT_KEY) || '0', 10);
        if (savedCnt > 10) return savedCnt;
      } catch (e) {}
      return 0;
    };
    const readCachedDlCount = () => {
      try {
        const savedDl = parseInt(localStorage.getItem(DL_CNT_KEY) || '0', 10);
        if (savedDl > 10) return savedDl;
      } catch (e) {}
      return 0;
    };
   const formatEbooksPill = (cnt) => `+${cnt > 0 ? cnt : EBOOKS_DEFAULT_CNT} e-Books${window.innerWidth <= 420 ? '' : ' ↗'}`;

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
      let libPillEl = null;

      items.forEach(item => {
        if (item.classList.contains('stat-glass-card') && item.querySelector('.stat-split-container')) return;
        const labelEl = item.querySelector('.stat-label');
        const numEl = item.querySelector('.stat-number');
        const label = resolveStatKey(item);
        const meta = modalData[label];

        let pill = item.querySelector('.stat-dest-pill');
        if (meta?.destPill && labelEl && !pill) {
          pill = document.createElement('span');
          pill.className = 'stat-dest-pill';
          pill.textContent = meta.destPill;
          labelEl.after(pill);
        }

      if (!numEl) return;
        const setCounterTarget = (val) => {
          numEl.setAttribute('data-target', String(val));
          if (numEl.dataset.counted === '1') numEl.textContent = String(val);
        };
        if (label === 'Τμήματα' && remoteStats?.classes) {
          setCounterTarget(remoteStats.classes);
        } else if (label === 'Μαθητές/τριες' && remoteStats?.students) {
          setCounterTarget(remoteStats.students);
        } else if (label === 'Εκπαιδευτικοί' && remoteStats?.teachers) {
          setCounterTarget(remoteStats.teachers);
        } else if (label === 'Βιβλιοθήκη') {
          libNumEl = numEl;
          libPillEl = pill;
          const remoteDl = Number(remoteStats?.dlBooks) || 0;
          const remoteEb = Number(remoteStats?.ebooks) || Number(remoteStats?.books) || 0;
          const dlBooks = remoteDl || readCachedDlCount() || DL_DEFAULT_CNT;
          const ebBooks = remoteEb || readCachedBooksCount();

          numEl.removeAttribute('data-suffix');
          setCounterTarget(dlBooks);
          if (libPillEl) libPillEl.textContent = formatEbooksPill(ebBooks);
        } else if (label === 'Υλικό') {
          const matText = remoteStats?.material || "Α'–Στ'";
          numEl.dataset.static = '1';
          numEl.removeAttribute('data-target');
          if (numEl.textContent !== matText) numEl.textContent = matText;
        }
      });

      const applyDlCountToCard = (cnt) => {
        const n = parseInt(cnt, 10) || 0;
        if (n <= 10 || !libNumEl?.isConnected) return;
        libNumEl.setAttribute('data-target', String(n));
        libNumEl.removeAttribute('data-suffix');
        if (libNumEl.dataset.counted === '1') libNumEl.textContent = String(n);
      };
      window.addEventListener('dimperDlCountSync', (ev) => applyDlCountToCard(ev?.detail));

      // Παθητική ενημέρωση χαπιού e-Books (0 έξτρα κλήσεις δικτύου / 0 KB RAM αν δεν ανοιχτεί η Βιβλιοθήκη)
      if (libPillEl && window.SharedBlogData?.getBooksJson && !SharedBlogData._booksCntHooked) {
        SharedBlogData._booksCntHooked = true;
        const origGetBooks = SharedBlogData.getBooksJson;
        SharedBlogData.getBooksJson = () => origGetBooks().then(arr => {
          if (Array.isArray(arr)) {
            const cnt = arr.filter(b => b && b.title && b.book_url).length;
            if (cnt > 0) {
              try { localStorage.setItem(BOOKS_CNT_KEY, String(cnt)); } catch (e) {}
              if (libPillEl.isConnected) libPillEl.textContent = formatEbooksPill(cnt);
            }
          }
          return arr;
        });
      }

   const applyLiveSchoolStats = (st) => {
        if (!st || typeof st !== 'object') return;
        const remoteDl = Number(st.dlBooks) || 0;
        const remoteEb = Number(st.ebooks) || Number(st.books) || 0;
        if (remoteEb > 0 && libPillEl?.isConnected) libPillEl.textContent = formatEbooksPill(remoteEb);
        const liveMap = { 'Τμήματα': st.classes, 'Μαθητές/τριες': st.students, 'Εκπαιδευτικοί': st.teachers, 'Βιβλιοθήκη': remoteDl };
        items.forEach(it => {
          const lbl = resolveStatKey(it);
          const nEl = it.querySelector('.stat-number');
          if (!nEl || !lbl) return;
          if (lbl === 'Υλικό' && st.material) {
            if (nEl.textContent !== String(st.material)) nEl.textContent = String(st.material);
          } else if (liveMap[lbl]) {
            nEl.setAttribute('data-target', String(liveMap[lbl]));
            nEl.removeAttribute('data-suffix');
            if (nEl.dataset.counted === '1') nEl.textContent = String(liveMap[lbl]);
          }
        });
      };
      if (window._latestSchoolStats) applyLiveSchoolStats(window._latestSchoolStats);
      window.addEventListener('dimperLiveStatsSync', (ev) => applyLiveSchoolStats(ev?.detail));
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

      if ((m === 5 && d >= 2) || (m === 6 && d <= 20) || (m === 9 && d >= 1 && d <= 15)) {
        const keepM1 = /(?:^|[?&])m=1(?:&|$)/.test(window.location.search) ? '?m=1' : '';
        html += ` <a class="stats-campus-pill" href="/p/pschcampusroot-pschcampusroot-box.html${keepM1}#protakia">🎒 Ξενάγηση Πρωτακίων ↗</a>`;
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
    const collectLibraryLinks = (cardUrl, dlCnt = DL_DEFAULT_CNT, ebCnt = 0) => {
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
          u.searchParams.delete('m');
          normKey = u.origin + u.pathname.replace(/\/$/, '') + u.search;
          if (u.hostname !== window.location.hostname && !u.hostname.includes('vivliogonia-perist.')) external = true;
        } catch (e) {}
        if (seen.has(normKey)) return;
        seen.add(normKey);
        const cleanLabel = (rawText || '').replace(/\s+/g, ' ').trim();
        if (cleanLabel) out.push({ url: h, text: cleanLabel, blank: external });
      };

      addLink(DL_CATALOG_URL, `📚 Κατάλογος Δανειστικής (${dlCnt} βιβλία)`, false);
      addLink(LIB_FALLBACK_URL, `📖 Δωρεάν Παιδικά e-Books (${ebCnt > 0 ? ebCnt : EBOOKS_DEFAULT_CNT + '+'})`, false);
      addLink('https://sites.google.com/view/dimper-lib', '🌐 Κεντρική Βιβλιοθήκη', true);

      document.querySelectorAll('#main-pill-nav .dropdown.library .dropdown-content a[href], #lib-options a[href]').forEach(a => {
        if (a.id?.includes('search') || a.getAttribute('onclick')) return;
        addLink(a.getAttribute('href'), a.textContent, a.target === '_blank');
      });

      if (cardUrl && cardUrl !== '#') addLink(cardUrl, 'Ψηφιακή Βιβλιοθήκη 📖');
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
          const curDl = parseInt(statsWrapper?.querySelector('[data-stat="Βιβλιοθήκη"] .stat-number')?.getAttribute('data-target') || '', 10) || readCachedDlCount() || DL_DEFAULT_CNT;
          const curEb = readCachedBooksCount();
          if (modalText) {
            modalText.textContent = `Εξερευνήστε τα ${curDl} βιβλία στα ράφια της Δανειστικής μας (με κράτηση από το σπίτι) ή διαβάστε δωρεάν ${curEb > 0 ? curEb : EBOOKS_DEFAULT_CNT + '+'} ψηφιακά παραμύθια:`;
          }
          const libLinks = collectLibraryLinks(url, curDl, curEb);
          actionsWrap?.classList.toggle('is-stacked', libLinks.length >= 3);
          applyBtn(modalBtn, libLinks[0] || { text: data.primaryBtn, url });
          applyBtn(modalBtn2, libLinks[1] || null);
          applyBtn(modalBtn3, libLinks[2] || null);
      } else if (label === 'Τμήματα') {
          const keepM1 = /(?:^|[?&])m=1(?:&|$)/.test(window.location.search) ? '?m=1' : '';
          const campusUrl = `https://dimperist.blogspot.com/p/pschcampusroot-pschcampusroot-box.html${keepM1}`;
          const secSchool = findSchoolSecondLink(url);
          const hasThird = Boolean(secSchool && !String(secSchool.url || '').includes('pschcampusroot-pschcampusroot-box'));
          actionsWrap?.classList.toggle('is-stacked', hasThird);
          applyBtn(modalBtn, { text: '🏫 Αυλή & Χώροι Σχολείου 🗺️', url: campusUrl });
          applyBtn(modalBtn2, { text: data.primaryBtn, url });
          applyBtn(modalBtn3, hasThird ? secSchool : null);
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
            const r0 = splitLinks[0].getBoundingClientRect();
            card = (e.clientX <= r0.right) ? splitLinks[0] : splitLinks[1];
          }
        }

    const url = card.getAttribute('href');
        const label = resolveStatKey(card);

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
        WEBEX_ACTIVE_HOURS: 36,
        URGENT_STEMS: ["επειγον", "εκτακτο", "εκτακτη ανακοινωση", "ανακοινωση εκτακτη"],
        WEBEX_STEMS: ["webex", "τηλεκπαιδευσ", "εξ αποστασεωσ"],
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

      syncViberBtn(alertBar, shareText) {
            const contentWrap = alertBar?.querySelector(".alert-bar-content");
            if (!contentWrap || !shareText) return;
            let vBtn = contentWrap.querySelector(".alert-viber-btn");
            if (!vBtn) {
                vBtn = document.createElement("a");
                vBtn.className = "alert-viber-btn";
                vBtn.setAttribute("data-no-mbg", "1");
                vBtn.title = "Προώθηση ανακοίνωσης στο Viber";
                vBtn.textContent = "💜 Προώθηση στο Viber";
                vBtn.addEventListener("click", () => {
                    if (navigator.vibrate) navigator.vibrate(12);
                });
                contentWrap.appendChild(vBtn);
            }
            vBtn.href = `viber://forward?text=${encodeURIComponent(shareText)}`;
        }

        renderAutoUrgent(alertBar, alertTextElem, item) {
            const maxAgeMs = CONFIG.AUTO_ACTIVE_HOURS * 3600000;
            if (!item?.url || !item?.title || (Date.now() - (item.pubMs || 0) > maxAgeMs)) return;

            this.currentSig = this.hashText(`AUTO|${item.url}|${item.title}`);
            if (this.checkMemory(this.currentSig)) {
                if (alertBar) alertBar.style.display = "none";
                return;
            }

            let cleanUrl = item.url;
            try {
                const u = new URL(item.url, window.location.origin);
                u.searchParams.delete("m");
                cleanUrl = u.toString();
            } catch (e) {}

            const nodes = this.ensureNodes(alertBar, alertTextElem);
            const pill = document.createElement("span");
            pill.className = "alert-urgent-pill";
            pill.textContent = "ΕΚΤΑΚΤΟ";

            const a = document.createElement("a");
            a.className = "alert-post-link";
            a.href = item.url;
            a.textContent = `${item.title} ➔`;

            nodes.alertTextElem.replaceChildren(pill, a);
            this.syncViberBtn(nodes.alertBar, `🚨 ΕΚΤΑΚΤΟ (12/Θ Δ.Σ. Περίστασης): ${item.title} - ${cleanUrl}`);
            this.mountBar(nodes.alertBar);
        }

      checkAutoUrgentPost(alertBar, alertTextElem) {
            const matchWxNorm = (n) => Boolean(n && CONFIG.WEBEX_STEMS.some(st => n === st || n.includes(st)));
            const isSingleItem = Boolean(document.body?.classList.contains("is-single-item"));
            const domWx = isSingleItem ? (() => {
                const tags = document.querySelectorAll("#Blog1 .post-labels a[rel='tag']");
                for (let i = 0; i < tags.length; i++) {
                    if (!matchWxNorm(normLabel(tags[i].textContent))) continue;
                    const postBox = tags[i].closest(".post, .post-outer");
                    const tLink = postBox?.querySelector(".post-title a[href], .entry-title a[href]");
                    const tNode = tLink || postBox?.querySelector(".post-title, .entry-title");
                    return {
                        title: (tNode?.textContent || "").replace(/\s+/g, " ").trim() || "Τηλεκπαίδευση",
                        url: tLink?.href || window.location.href.split("#")[0]
                    };
                }
                return null;
            })() : null;

            const isReload = performance.getEntriesByType?.("navigation")?.[0]?.type === "reload";
            if (isReload) {
                try {
                    sessionStorage.removeItem(CONFIG.AUTO_CACHE_KEY);
                    sessionStorage.removeItem("dimper_webex_live_v2");
                } catch (e) {}
            } else {
                try {
                    const raw = sessionStorage.getItem(CONFIG.AUTO_CACHE_KEY);
                    if (raw) {
                        const parsed = JSON.parse(raw);
                        const hasWarmWx = !parsed?.wxActive || Boolean(sessionStorage.getItem("dimper_webex_live_v2"));
                        if (parsed && parsed.v === 3 && hasWarmWx && (Date.now() - parsed.ts < 120000) && !(domWx && !parsed.wx)) {
                            if (!this.manualActive && parsed.item) this.renderAutoUrgent(alertBar, alertTextElem, parsed.item);
                            if (parsed.wx || parsed.wxActive) window._wakeSchoolWebex?.(parsed.wx || null);
                            return;
                        }
                    }
                } catch (e) {}
            }

            let decTa = null;
            const decodeTitle = (rawTitle) => {
                if (!rawTitle || !rawTitle.includes("&")) return rawTitle;
                if (!decTa) decTa = document.createElement("textarea");
                decTa.innerHTML = rawTitle;
                return decTa.value.trim();
            };

            const scanEntries = (entries) => {
                const now = Date.now();
                const maxAgeMs = CONFIG.AUTO_ACTIVE_HOURS * 3600000;
                const maxWxMs = CONFIG.WEBEX_ACTIVE_HOURS * 3600000;
                const maxWxPubWindow = 90 * 86400000;
                let found = null;
                let foundWx = null;

                for (let i = 0; i < entries.length; i++) {
                    const ent = entries[i];
                    const rawCats = ent.category;
                    if (!Array.isArray(rawCats) || !rawCats.length) continue;

                    const pubMs = Date.parse(ent.published?.$t || "") || 0;
                    const updMs = Date.parse(ent.updated?.$t || "") || pubMs;
                    if ((!pubMs && !updMs) || (pubMs && (now - pubMs < -300000))) continue;

                    const agePub = pubMs ? (now - pubMs) : Infinity;
                    const ageUpd = updMs ? (now - updMs) : agePub;
                    const wxAge = (agePub <= maxWxPubWindow) ? Math.min(agePub, ageUpd) : agePub;
                    if (agePub > maxAgeMs && wxAge > maxWxMs) continue;

                    let hitUrg = false;
                    let hitWx = false;
                    for (let c = 0; c < rawCats.length; c++) {
                        const t = normLabel(rawCats[c].term);
                        if (!t) continue;
                        if (!found && !hitUrg && agePub <= maxAgeMs && CONFIG.URGENT_STEMS.includes(t)) hitUrg = true;
                        if (!foundWx && !hitWx && wxAge <= maxWxMs && matchWxNorm(t)) hitWx = true;
                        if ((found || hitUrg) && (foundWx || hitWx)) break;
                    }
                    if (!hitUrg && !hitWx) continue;

                    const rawTitle = (ent.title?.$t || "").trim();
                    const href = ent.link?.find(l => l.rel === "alternate")?.href || "";
                    if (!rawTitle || !href) continue;
                    const cleanT = decodeTitle(rawTitle);

                    if (hitUrg && !found) found = { title: cleanT, url: href, pubMs };
                    if (hitWx && !foundWx) foundWx = { title: cleanT, url: href, pubMs: updMs || pubMs };
                    if (found && foundWx) break;
                }
                return { found, foundWx };
            };

       const fastFeedRef = window._dimperFastFeedPromise || null;
          const waitHeroCalm = () => new Promise((resolve) => {
                if (window._heroSettled || !document.getElementById("recent-slider")) { resolve(); return; }
                let done = false;
                const finish = () => {
                    if (done) return;
                    done = true;
                    window.removeEventListener("dimperHeroSettled", finish);
                    clearTimeout(t);
                    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 120));
                    idle(() => resolve(), { timeout: 800 });
                };
                window.addEventListener("dimperHeroSettled", finish, { once: true });
                const t = setTimeout(finish, 1800);
            });

          const runFetch = async () => {
                if (window._isNavLeaving?.()) return;
                const base = window.location.hostname.includes("blogspot.") ? "" : "https://dimperist.blogspot.com";
                const fetchLiveCfg = () => (window._fetchSchoolLiveConfig && !window._isNavLeaving?.())
                    ? window._fetchSchoolLiveConfig(isReload).catch(() => null)
                    : Promise.resolve(null);
                let liveTask = null;
                try {
                    let feedJson = null;
                    if (fastFeedRef) {
                        feedJson = await fastFeedRef.catch(() => null);
                    }
                    if (window._isNavLeaving?.()) return;
                    const res = feedJson ? scanEntries(feedJson.feed?.entry || []) : { found: null, foundWx: null };

                    if (!feedJson || (!res.foundWx && domWx)) {
                        if (!domWx) await waitHeroCalm();
                        if (window._isNavLeaving?.()) return;
                        const cb = domWx ? Date.now() : Math.floor(Date.now() / 120000);
                        const r = await window._bgFetch(`${base}/feeds/posts/summary?alt=json&orderby=updated&max-results=6&_cb=${cb}`, {}, 3800);
                        if (r.ok) {
                            const updJson = await r.json();
                            const res2 = scanEntries(updJson?.feed?.entry || []);
                            if (!res.found && res2.found) res.found = res2.found;
                            if (!res.foundWx && res2.foundWx) res.foundWx = res2.foundWx;
                        }
                    }

                    if (!res.foundWx && domWx) res.foundWx = domWx;
                    if (!this.manualActive && res.found) this.renderAutoUrgent(alertBar, alertTextElem, res.found);

                    if (!res.foundWx && !domWx) {
                        await waitHeroCalm();
                        if (window._isNavLeaving?.()) return;
                    }
                    liveTask = fetchLiveCfg();
                    const liveWx = await liveTask;
                    const liveActive = Boolean(liveWx && liveWx.active === true);

                    try {
                        sessionStorage.setItem(CONFIG.AUTO_CACHE_KEY, JSON.stringify({ v: 3, ts: Date.now(), item: res.found, wx: res.foundWx, wxActive: liveActive }));
                    } catch (e) {}

                    if (res.foundWx || liveActive) {
                        window._applySchoolWebex?.(liveWx || {}, res.foundWx || null);
                    }
                } catch (e) {
                    if (window._isNavLeaving?.()) return;
                    if (!domWx && !liveTask) await waitHeroCalm();
                    if (window._isNavLeaving?.()) return;
                    const liveWx = await (liveTask || fetchLiveCfg());
                    if (domWx || liveWx?.active === true) {
                        window._applySchoolWebex?.(liveWx || {}, domWx || null);
                    }
                }
            };

            if (fastFeedRef || domWx) runFetch();
            else if (window.requestIdleCallback) window.requestIdleCallback(runFetch, { timeout: 1400 });
            else setTimeout(runFetch, 280);
        }

        init() {
            if (this.hasInitialized) return;
            this.hasInitialized = true;

            const alertBar = document.querySelector(CONFIG.SELECTORS.BAR);
            const alertTextElem = document.querySelector(CONFIG.SELECTORS.TEXT);
            const text = (alertTextElem?.textContent || "").replace(/\s+/g, " ").trim();

            if (!alertBar || !text || text.startsWith("#") || CONFIG.IGNORE_WORDS.some(word => text.includes(word))) {
                this.manualActive = false;
                if (alertBar) alertBar.style.display = "none";
                this.checkAutoUrgentPost(alertBar, alertTextElem);
                return;
            }

            this.manualActive = true;
            this.checkAutoUrgentPost(alertBar, alertTextElem);

            this.currentSig = this.hashText(text);
            if (this.checkMemory(this.currentSig)) {
                alertBar.style.display = "none";
                return;
            }

            const innerLink = alertTextElem?.querySelector("a[href]");
            let shareUrl = `${window.location.origin}/`;
            if (innerLink?.href) {
                try {
                    const u = new URL(innerLink.href, window.location.origin);
                    u.searchParams.delete("m");
                    shareUrl = u.toString();
                } catch (e) {}
            }
            this.syncViberBtn(alertBar, `🔔 Ανακοίνωση (12/Θ Δ.Σ. Περίστασης): ${text} - ${shareUrl}`);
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

   const WX_CACHE_KEY = "dimper_webex_live_v2";
    const CLASS_ORDER = ["Α", "Α1", "Α2", "Β", "Β1", "Β2", "Γ", "Γ1", "Γ2", "Δ", "Δ1", "Δ2", "Ε", "Ε1", "Ε2", "Στ", "Στ1", "Στ2"];
    const CLASS_ICONS = { "Α": "🎒", "Β": "🎨", "Γ": "📚", "Δ": "✍️", "Ε": "🧪", "Σ": "🎓" };
    let _wxMounted = false;
    let _wxSubmenuHydrated = false;
    let _wxFetching = null;
    let _wxState = null;

   const cleanWxUrl = (u) => {
        const s = String(u || "").trim();
        return /^https?:\/\//i.test(s) ? s : "";
    };
    const parseWxEntry = (val) => {
        if (!val) return { url: "", name: "" };
        if (typeof val === "string") return { url: cleanWxUrl(val), name: "" };
        if (typeof val === "object") {
            return {
                url: cleanWxUrl(val.url),
                name: String(val.name || "").replace(/\s+/g, " ").trim()
            };
        }
        return { url: "", name: "" };
    };
    const fillWxTile = (el, mainTxt, subTxt) => {
        if (!subTxt) {
            el.classList.remove("has-wx-sub");
            el.removeAttribute("title");
            el.textContent = mainTxt;
            return;
        }
        el.classList.add("has-wx-sub");
        el.title = `${mainTxt} — ${subTxt}`;
        const m = document.createElement("span");
        m.className = "wx-t-main";
        m.textContent = mainTxt;
        const s = document.createElement("span");
        s.className = "wx-t-sub";
        s.textContent = subTxt;
        el.replaceChildren(m, s);
    };
    const normClsKey = (k) => String(k || "").trim().toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const buildNormClassMap = (rawClasses) => {
        const map = Object.create(null);
        if (!rawClasses || typeof rawClasses !== "object") return map;
        const keys = Object.keys(rawClasses);
        for (let i = 0; i < keys.length; i++) {
            const parsed = parseWxEntry(rawClasses[keys[i]]);
            if (parsed.url || parsed.name) map[normClsKey(keys[i])] = parsed;
        }
        return map;
    };
    const hasAnyWxUrl = (wx) => {
        if (!wx || typeof wx !== "object") return false;
        if (wx.classes && typeof wx.classes === "object") {
            const ks = Object.keys(wx.classes);
            for (let i = 0; i < ks.length; i++) if (parseWxEntry(wx.classes[ks[i]]).url) return true;
        }
        if (Array.isArray(wx.specialties)) {
            for (let i = 0; i < wx.specialties.length; i++) if (cleanWxUrl(wx.specialties[i]?.url)) return true;
        }
        return false;
    };
    const hydrateContactSubmenu = (wx) => {
        if (_wxSubmenuHydrated || !wx) return;
        _wxSubmenuHydrated = true;
        const dist = document.querySelector("#contact-options .distance-learning-toggle");
        if (!dist) return;

        dist.querySelectorAll('a[href*="e-me.edu.gr"], a[href*="eclass.sch.gr"], a[href*="sites.google.com/view/dimper"]').forEach((a) => {
            if (a.href.includes("e-me.edu.gr")) a.href = "https://e-me.edu.gr/";
            a.target = "_blank";
            a.rel = "noopener noreferrer";
        });

        const normMap = _wxState?.normMap || buildNormClassMap(wx.classes);
        const activeSpecs = _wxState?.specEntries || [];
        const grid = dist.querySelector(".classes-grid");
        let validClasses = 0;

        if (grid) {
            const cFrag = document.createDocumentFragment();
            for (let i = 0; i < CLASS_ORDER.length; i++) {
                const code = CLASS_ORDER[i];
                const entry = normMap[normClsKey(code)];
                if (!entry?.url) continue;
                const a = document.createElement("a");
                a.href = entry.url;
                a.target = "_blank";
                a.rel = "noopener noreferrer";
                a.className = "submenu-opt";
                fillWxTile(a, `${code} ${CLASS_ICONS[code.charAt(0)] || "🎒"}`, entry.name);
                cFrag.appendChild(a);
                validClasses++;
            }
            grid.replaceChildren(cFrag);
            grid.style.display = validClasses > 0 ? "" : "none";
        }

        const specBox = grid?.nextElementSibling;
        if (specBox) {
            specBox.classList.add("wx-spec-sublist");
            const frag = document.createDocumentFragment();
            for (let i = 0; i < activeSpecs.length; i++) {
                const a = document.createElement("a");
                a.href = activeSpecs[i].url;
                a.target = "_blank";
                a.rel = "noopener noreferrer";
                a.className = "submenu-opt";
                fillWxTile(a, activeSpecs[i].label, activeSpecs[i].name);
                frag.appendChild(a);
            }
            specBox.replaceChildren(frag);
            specBox.hidden = activeSpecs.length === 0;
        }

        const webexDetails = grid?.closest("details.collapsible-group");
        if (webexDetails) {
            webexDetails.hidden = (validClasses + activeSpecs.length) === 0;
            if (!webexDetails.hidden) webexDetails.open = true;
        }
    };

    window._flushWxSubmenu = () => {
        if (_wxState && !_wxSubmenuHydrated) {
            hydrateContactSubmenu(_wxState.wx);
            return;
        }
        if (!_wxMounted && !_wxFetching) {
            const manualVal = window.getComputedStyle(document.documentElement).getPropertyValue("--show-dist-learning").trim();
            if (manualVal && manualVal !== "none") {
                window._wakeSchoolWebex?.(null, true);
            }
        }
    };

    const isCurrentPostWebexAnnouncement = (postMeta) => {
        if (!postMeta?.url || window._isHomeFeedDoc) return false;
        try {
            return new URL(postMeta.url, window.location.origin).pathname === window.location.pathname;
        } catch (e) {
            return false;
        }
    };

    const mountTopWebexHub = (wx, postMeta, forceOnInner = false) => {
        const existing = document.getElementById("wx-emergency-hub");
        if (existing) return existing;

        const onWxPost = isCurrentPostWebexAnnouncement(postMeta);
        if (!window._isHomeFeedDoc && !onWxPost && !forceOnInner) return null;

        const navEl = document.getElementById("main-pill-nav");
        const sliderEl = document.getElementById("recent-slider");
        const mainSec = document.getElementById("main");
        if (!navEl && !mainSec) return null;

        const normMap = _wxState?.normMap || buildNormClassMap(wx.classes);
        const specEntries = _wxState?.specEntries || [];

      const classEntries = [];
        for (let i = 0; i < CLASS_ORDER.length; i++) {
            const code = CLASS_ORDER[i];
            const entry = normMap[normClsKey(code)];
            if (entry?.url) {
                classEntries.push({ code, url: entry.url, name: entry.name, ic: CLASS_ICONS[code.charAt(0)] || "🎒" });
            }
        }
        if (classEntries.length === 0 && specEntries.length === 0) return null;

        const wrap = document.createElement("div");
        wrap.id = "wx-emergency-hub";
        wrap.className = "mgs-keep-visible wx-hub-widget";

        const card = document.createElement("section");
        card.className = "wx-hub-card";
        card.setAttribute("aria-label", "Τηλεκπαίδευση Webex");

        const head = document.createElement("div");
        head.className = "wx-hub-head";
        const badge = document.createElement("span");
        badge.className = "wx-hub-badge";
        badge.textContent = "💻 ΤΗΛΕΚΠΑΙΔΕΥΣΗ · LIVE";
        head.appendChild(badge);

        if (postMeta?.url && !onWxPost) {
            const keepM1 = /(?:^|[?&])m=1(?:&|$)/.test(window.location.search);
            const pHref = (keepM1 && !/[?&]m=1(?:&|$)/.test(postMeta.url))
                ? `${postMeta.url}${postMeta.url.includes("?") ? "&" : "?"}m=1`
                : postMeta.url;
            const postLink = document.createElement("a");
            postLink.className = "wx-hub-postlink";
            postLink.href = pHref;
            postLink.textContent = "Ανακοίνωση ➔";
            head.appendChild(postLink);
        }
        card.appendChild(head);

        const sub = document.createElement("p");
        sub.className = "wx-hub-sub";
        sub.textContent = String(wx.note || "").trim() || "Σήμερα τα μαθήματα γίνονται μέσω Webex — Πατήστε την τάξη σας:";
        card.appendChild(sub);

     if (classEntries.length > 0) {
            const grid = document.createElement("div");
            grid.className = "wx-hub-grid";
            for (let i = 0; i < classEntries.length; i++) {
                const it = classEntries[i];
                const a = document.createElement("a");
                a.className = "wx-cls-btn";
                a.href = it.url;
                a.target = "_blank";
                a.rel = "noopener noreferrer";
                fillWxTile(a, `${it.code} ${it.ic}`, it.name);
                grid.appendChild(a);
            }
            card.appendChild(grid);
        }

        if (specEntries.length > 0) {
            const det = document.createElement("details");
            det.className = "wx-spec-details";
            const sum = document.createElement("summary");
            sum.className = "wx-spec-summary";
            sum.textContent = `🎨 Ειδικότητες (${specEntries.length})`;
            det.appendChild(sum);

            const sGrid = document.createElement("div");
            sGrid.className = "wx-spec-grid";
            for (let i = 0; i < specEntries.length; i++) {
                const sp = specEntries[i];
                const a = document.createElement("a");
                a.className = "wx-spec-btn";
                a.href = sp.url;
                a.target = "_blank";
                a.rel = "noopener noreferrer";
                fillWxTile(a, sp.label, sp.name);
                sGrid.appendChild(a);
            }
            det.appendChild(sGrid);
            card.appendChild(det);
        }

        const platRow = document.createElement("div");
        platRow.className = "wx-plat-row";
        platRow.innerHTML =
            '<a class="wx-plat-link" href="https://eclass.sch.gr/" target="_blank" rel="noopener noreferrer">👨‍🏫 e-class</a>' +
            '<a class="wx-plat-link" href="https://e-me.edu.gr/" target="_blank" rel="noopener noreferrer">💎 e-me</a>' +
            '<a class="wx-plat-link" href="https://sites.google.com/view/dimper/%CE%B5%CE%BE-%CE%B1%CF%80%CE%BF%CF%83%CF%84%CE%AC%CF%83%CE%B5%CF%89%CF%82-blog" target="_blank" rel="noopener noreferrer">📝 Blog τάξεων</a>';
        card.appendChild(platRow);
        wrap.appendChild(card);

        if (onWxPost && mainSec) {
            const blogBox = document.getElementById("Blog1") || mainSec.firstElementChild;
            if (blogBox) mainSec.insertBefore(wrap, blogBox);
            else mainSec.appendChild(wrap);
        } else if (sliderEl && sliderEl.parentNode) {
            sliderEl.parentNode.insertBefore(wrap, sliderEl);
        } else if (navEl && navEl.parentNode) {
            navEl.after(wrap);
        } else if (mainSec) {
            mainSec.insertBefore(wrap, mainSec.firstElementChild);
        }
        return wrap;
    };

    const mountNavWebexPill = () => {
        const track = document.getElementById("nav-scroll-track");
        if (!track || document.getElementById("nav-webex-pill")) return;
        const nav = track.closest("#main-pill-nav");

       const btn = document.createElement("button");
        btn.type = "button";
        btn.id = "nav-webex-pill";
        btn.className = "nav-pill nav-webex-pill";
        btn.textContent = "💻 Webex";
        let downX = 0;
        btn.addEventListener("pointerdown", (e) => { downX = e.clientX || 0; }, { passive: true });
        btn.addEventListener("mouseenter", () => {
            if (window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) {
                nav?.querySelectorAll(".dropdown.is-open").forEach(d => d.classList.remove("is-open"));
            }
        }, { passive: true });
        btn.addEventListener("click", (e) => {
            e.preventDefault();
            if (downX && e.clientX && Math.abs(e.clientX - downX) > 14) return;
            nav?.querySelectorAll(".dropdown.is-open").forEach(d => {
                d.classList.remove("is-open");
                d.querySelector(":scope > button")?.setAttribute("aria-expanded", "false");
            });
            if (navigator.vibrate) navigator.vibrate(10);
            let card = document.getElementById("wx-emergency-hub");
            if (!card && _wxState) {
                card = mountTopWebexHub(_wxState.wx, _wxState.postMeta, true);
            } else if (card && !window._isHomeFeedDoc && !isCurrentPostWebexAnnouncement(_wxState?.postMeta)) {
                const r = card.getBoundingClientRect();
                if (r.top >= 0 && r.top < (window.innerHeight * 0.65)) {
                    card.hidden = !card.hidden;
                    if (card.hidden) return;
                } else {
                    card.hidden = false;
                }
            }
            if (card) {
                const noAnim = document.documentElement.classList.contains("a11y-no-animations");
                const y = Math.max(0, card.getBoundingClientRect().top + window.scrollY - 76);
                window.scrollTo({ top: y, behavior: noAnim ? "auto" : "smooth" });
            }
        });

        nav?.classList.add("has-wx-pill");
        const homeLink = track.querySelector(".nav-home");
        if (homeLink) homeLink.after(btn);
        else track.insertBefore(btn, track.firstChild);
        window._refreshNavEdges?.();
    };

window._applySchoolWebex = (wxObj, postMeta = null, submenuOnly = false) => {
        if (!wxObj || typeof wxObj !== "object") return;
        if (submenuOnly ? (_wxMounted || _wxSubmenuHydrated) : _wxMounted) return;
        const normMap = buildNormClassMap(wxObj.classes);
        let realClassUrls = 0;
        const nKeys = Object.keys(normMap);
        for (let i = 0; i < nKeys.length; i++) {
            if (normMap[nKeys[i]].url) realClassUrls++;
        }
        const specEntries = (Array.isArray(wxObj.specialties) ? wxObj.specialties : [])
            .map(s => ({
                label: String(s?.label || "").replace(/\s+/g, " ").trim(),
                name: String(s?.name || "").replace(/\s+/g, " ").trim(),
                url: cleanWxUrl(s?.url)
            }))
            .filter(s => s.label && s.url);
        const hasAnyConfiguredUrl = (realClassUrls + specEntries.length) > 0;
        if (!submenuOnly && !hasAnyConfiguredUrl) return;
        if (!submenuOnly) _wxMounted = true;
        _wxState = {
            wx: wxObj,
            postMeta,
            normMap,
            specEntries,
            hasAnyConfiguredUrl
        };

        const mountAll = () => {
            document.documentElement.style.setProperty("--show-dist-learning", "flex");
            if (submenuOnly) {
                hydrateContactSubmenu(wxObj);
                return;
            }
            mountNavWebexPill();
            mountTopWebexHub(wxObj, postMeta, false);
            const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 180));
            idle(() => hydrateContactSubmenu(wxObj), { timeout: 1500 });
        };
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", mountAll, { once: true });
        } else {
            mountAll();
        }
    };

  window._fetchSchoolLiveConfig = (forceFresh = false) => {
        if (!forceFresh) {
            try {
                const cached = JSON.parse(sessionStorage.getItem(WX_CACHE_KEY) || "null");
                if (cached && (Date.now() - cached.ts < 120000) && cached.wx) {
                    return Promise.resolve(cached.wx);
                }
            } catch (e) {}
        }
        if (_wxFetching) return _wxFetching;

        const cb = forceFresh ? Date.now() : Math.floor(Date.now() / 120000);
        const rawGitUrl = `https://raw.githubusercontent.com/valantish-sys/pieria-map/main/live1.json?_cb=${cb}`;
        const cdn1Url = `https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/live1.json?_cb=${cb}`;
        const cdn2Url = `https://fastly.jsdelivr.net/gh/valantish-sys/pieria-map@main/live1.json?_cb=${cb}`;

        _wxFetching = window._bgFetch(rawGitUrl, forceFresh ? { cache: "no-store" } : {}, 2400)
            .then(r => { if (!r.ok) throw new Error("HTTP"); return r.json(); })
            .catch(() => window._bgFetch(cdn1Url, {}, 2200).then(r => { if (!r.ok) throw new Error("HTTP"); return r.json(); }))
            .catch(() => window._bgFetch(cdn2Url, {}, 2200).then(r => { if (!r.ok) throw new Error("HTTP"); return r.json(); }))
            .then(data => {
                const wx = (data?.webex && typeof data.webex === "object") ? data.webex : {};
                if (data?.radarMessages) window._dimperRadarMsgs = data.radarMessages;
                if (data?.schoolStats && typeof data.schoolStats === "object") {
                    window._latestSchoolStats = data.schoolStats;
                    try { localStorage.setItem("dimper_school_stats_v1", JSON.stringify({ ts: Date.now(), stats: data.schoolStats })); } catch (e) {}
                    window.dispatchEvent(new CustomEvent("dimperLiveStatsSync", { detail: data.schoolStats }));
                }
                try { sessionStorage.setItem(WX_CACHE_KEY, JSON.stringify({ ts: Date.now(), wx })); } catch (e) {}
                return wx;
            })
            .finally(() => { _wxFetching = null; });

        return _wxFetching;
    };

    window._wakeSchoolWebex = (postMeta = null, submenuOnly = false) => {
        if ((submenuOnly ? (_wxMounted || _wxSubmenuHydrated) : _wxMounted) || window._isNavLeaving?.()) return;
        window._fetchSchoolLiveConfig(false)
            .then(wx => window._applySchoolWebex(wx || {}, postMeta, submenuOnly))
            .catch(() => window._applySchoolWebex({}, postMeta, submenuOnly));
    };

    const app = new AlertEngine();

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => app.init(), { once: true });
    } else {
        app.init();
    }

})();

;(() => {
    "use strict";

   const CONFIG = {
        pushWorkerUrl: "https://school-push.valantish.workers.dev",
        storageKey: "dimper_push_sub_v1",
        subIdKey: "dimper_push_id_v1",
        lastCheckKey: "dimper_push_chk_v1",
        pendingSidKey: "dimper_push_sid_v1",
        hideDays: 365
    };
    try { localStorage.removeItem("mobi_glass_subscribed_v3"); } catch (e) {}

    let _returnedToCard = false;
    let _justActivatedCard = false;
    let _deferredFlipState = null;
    let _sidRetryTimer = null;
    let _toastTimer = null;

    const isLocallySubscribed = () => {
        try {
            return parseInt(localStorage.getItem(CONFIG.storageKey) || "0", 10) > Date.now();
        } catch (e) { return false; }
    };

    const isInAppWebView = (ua) => /FBAN|FBAV|FBIOS|Instagram|Viber|BytedanceWebview|musical_ly|TikTok|Line\/|Telegram|Snapchat|; wv\)/i.test(ua || "");

    const makeSid = () => {
        if (window.crypto && typeof crypto.randomUUID === "function") {
            return crypto.randomUUID().replace(/-/g, "");
        }
        return "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
    };

    const showPushToast = (htmlMsg, tone = "ok", durationMs = 5000) => {
        const mount = () => {
            if (!document.body) return;
            let el = document.getElementById("dimper-push-toast");
            if (!el) {
                el = document.createElement("div");
                el.id = "dimper-push-toast";
                el.setAttribute("role", "status");
                el.setAttribute("aria-live", "polite");
                el.addEventListener("click", () => el.classList.remove("is-visible"));
                document.body.appendChild(el);
            }
            clearTimeout(_toastTimer);
            el.className = `is-${tone}`;
            el.innerHTML = htmlMsg;
            requestAnimationFrame(() => el.classList.add("is-visible"));
            _toastTimer = setTimeout(() => el.classList.remove("is-visible"), durationMs);
        };
       if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", mount, { once: true });
        } else {
            mount();
        }
    };
  window._showSchoolToast = showPushToast;
    window._showCopyFallbackToast = (rawUrl) => {
        const safe = String(rawUrl || "").replace(/[&<>"]/g, "");
        showPushToast(
            `🔗 <strong>Πατήστε παρατεταμένα για αντιγραφή:</strong><br><span style="display:inline-block;margin-top:5px;padding:4px 10px;border-radius:8px;background:#1e293b;color:#38bdf8;font-size:12px;user-select:all;-webkit-user-select:all;word-break:break-all;">${safe}</span>`,
            "neutral",
            6500
        );
    };
    const applyPushSubscriptionState = (isSubscribed, subId = "", silent = false, fromSrc = "card") => {
        clearTimeout(_sidRetryTimer);
        const wasSubscribed = isLocallySubscribed();
        document.documentElement.classList.toggle("is-push-sub", Boolean(isSubscribed));
        try {
            sessionStorage.removeItem(CONFIG.pendingSidKey);
            if (isSubscribed) {
                localStorage.setItem(CONFIG.storageKey, String(Date.now() + CONFIG.hideDays * 86400000));
                localStorage.setItem(CONFIG.lastCheckKey, String(Date.now()));
                if (subId) localStorage.setItem(CONFIG.subIdKey, subId);
            } else {
                localStorage.removeItem(CONFIG.storageKey);
                localStorage.removeItem(CONFIG.subIdKey);
                localStorage.removeItem(CONFIG.lastCheckKey);
            }
        } catch (e) {}

        if (!silent) {
            if (isSubscribed && !wasSubscribed) {
                if (fromSrc === "card") _justActivatedCard = true;
                showPushToast("✅ <strong>Οι ειδοποιήσεις ενεργοποιήθηκαν!</strong> Θα ενημερώνεστε αυτόματα σε κάθε νέα ανακοίνωση 🔔", "ok", 5200);
            } else if (!isSubscribed && wasSubscribed) {
                showPushToast("🔕 Οι ειδοποιήσεις απενεργοποιήθηκαν σε αυτή τη συσκευή.", "neutral", 3800);
            }
        }

        if (document.hidden) {
            _deferredFlipState = { active: isSubscribed, from: fromSrc };
            return;
        }
        _deferredFlipState = null;
        window.dispatchEvent(new CustomEvent("dimperPushSync", { detail: { active: isSubscribed, from: fromSrc } }));
    };

    try {
        const curUrl = new URL(window.location.href);
        const qPush = curUrl.searchParams.get("push");
        const fromParam = curUrl.searchParams.get("from") || "card";
        const uidParam = curUrl.searchParams.get("uid") || "";
        const hPush = curUrl.hash === "#push-on" ? "on" : (curUrl.hash === "#push-off" ? "off" : "");
        const pushAction = qPush || hPush;
        if (pushAction === "on" || pushAction === "off") {
            const wasSub = isLocallySubscribed();
            sessionStorage.removeItem(CONFIG.pendingSidKey);
            if (pushAction === "on") {
                _returnedToCard = (fromParam !== "dial");
                if (!wasSub && _returnedToCard) _justActivatedCard = true;
                localStorage.setItem(CONFIG.storageKey, String(Date.now() + CONFIG.hideDays * 86400000));
                localStorage.setItem(CONFIG.lastCheckKey, String(Date.now()));
                if (uidParam) localStorage.setItem(CONFIG.subIdKey, uidParam);
                showPushToast("✅ <strong>Οι ειδοποιήσεις ενεργοποιήθηκαν!</strong> Θα ενημερώνεστε αυτόματα σε κάθε νέα ανακοίνωση 🔔", "ok", 5200);
            } else {
                localStorage.removeItem(CONFIG.storageKey);
                localStorage.removeItem(CONFIG.subIdKey);
                localStorage.removeItem(CONFIG.lastCheckKey);
                if (wasSub) showPushToast("🔕 Οι ειδοποιήσεις απενεργοποιήθηκαν σε αυτή τη συσκευή.", "neutral", 3800);
            }
            curUrl.searchParams.delete("push");
            curUrl.searchParams.delete("from");
            curUrl.searchParams.delete("uid");
            if (hPush) curUrl.hash = "";
            history.replaceState(null, "", curUrl.pathname + curUrl.search + curUrl.hash);
        }
    } catch (e) {}

    const copyCleanBlogLink = async () => {
        try {
            const u = new URL(window.location.href);
            u.searchParams.delete("m");
            u.searchParams.delete("push");
            u.searchParams.delete("from");
            u.searchParams.delete("uid");
            await navigator.clipboard.writeText(u.toString());
            return true;
        } catch (e) { return false; }
    };

    const openPushFlow = async (fromSource = "card") => {
        if (isInAppWebView(navigator.userAgent)) {
            const copied = await copyCleanBlogLink();
            showPushToast(
                `📱 Ανοίξατε τη σελίδα μέσα από εφαρμογή (Viber/Facebook). ${copied ? "<strong>Ο σύνδεσμος αντιγράφηκε!</strong> " : ""}Πατήστε τις <strong>3 τελείες (⋮)</strong> πάνω δεξιά ➔ <strong>«Άνοιγμα στον Chrome»</strong> (ή Safari).`,
                "warn",
                7500
            );
            return false;
        }

      const mode = isLocallySubscribed() ? "manage" : "sub";
        let cleanRet = window.location.href;
        try {
            const ru = new URL(window.location.href);
            if (typeof window._initDocPath === "string") {
                ru.pathname = window._initDocPath || "/";
                ru.search = window._initDocSearch || "";
            }
            ru.searchParams.delete("push");
            ru.searchParams.delete("from");
            ru.searchParams.delete("uid");
            ru.hash = "";
            cleanRet = ru.toString();
        } catch (e) {}

       const isMobileFlow = window.innerWidth <= 820 || Boolean(window.matchMedia?.("(pointer: coarse)").matches);
        if (isMobileFlow) {
            try { sessionStorage.removeItem(CONFIG.pendingSidKey); } catch (e) {}
            window.location.href = `${CONFIG.pushWorkerUrl}/?mode=${mode}&flow=same&from=${fromSource}&ret=${encodeURIComponent(cleanRet)}`;
            return true;
        }

        const sid = makeSid();
        try {
            sessionStorage.setItem(CONFIG.pendingSidKey, JSON.stringify({ sid, mode, from: fromSource, ts: Date.now() }));
        } catch (err) {}

        const targetUrl = `${CONFIG.pushWorkerUrl}/?mode=${mode}&flow=pop&from=${fromSource}&sid=${sid}&ret=${encodeURIComponent(cleanRet)}`;
        const w = 420, h = 540;
        const left = Math.max(0, Math.round((window.screen.width - w) / 2));
        const top = Math.max(0, Math.round((window.screen.height - h) / 2));
        const pop = window.open(targetUrl, "dimper_push_win", `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`);
        _activePushPop = pop || null;
        if (!pop) {
            try { sessionStorage.removeItem(CONFIG.pendingSidKey); } catch (e) {}
            window.location.href = `${CONFIG.pushWorkerUrl}/?mode=${mode}&flow=same&from=${fromSource}&ret=${encodeURIComponent(cleanRet)}`;
        }
        return true;
    };
    let _activePushPop = null;
    window._triggerSchoolPush = openPushFlow;

    window.addEventListener("message", (ev) => {
        if (ev.origin !== CONFIG.pushWorkerUrl || !ev.data || ev.data.type !== "dimper_push") return;
        const fromSrc = ev.data.from || "card";
        if (ev.data.state === "subscribed") applyPushSubscriptionState(true, ev.data.subId || "", false, fromSrc);
        else if (ev.data.state === "unsubscribed") applyPushSubscriptionState(false, "", false, fromSrc);
    });

    let _checkingSid = false;
    const verifyPendingSidOnReturn = async (attempt = 0) => {
        if (document.hidden) return;
        if (_deferredFlipState !== null) {
            const st = _deferredFlipState;
            _deferredFlipState = null;
            window.dispatchEvent(new CustomEvent("dimperPushSync", { detail: st }));
            return;
        }
        if (_checkingSid) return;
        let parsed = null;
        try {
            const raw = sessionStorage.getItem(CONFIG.pendingSidKey);
            if (raw) parsed = JSON.parse(raw);
        } catch (e) {}
        if (!parsed || !parsed.sid) {
            window.dispatchEvent(new CustomEvent("dimperPushResetBtn"));
            return;
        }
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
                const fromSrc = parsed.from || "card";
                if (d?.state === "subscribed") {
                    applyPushSubscriptionState(true, d.subId || "", false, fromSrc);
                    return;
                }
                if (d?.state === "unsubscribed") {
                    applyPushSubscriptionState(false, "", false, fromSrc);
                    return;
                }
                if (d?.state === "pending" && attempt < 2) {
                    clearTimeout(_sidRetryTimer);
                    _sidRetryTimer = setTimeout(() => verifyPendingSidOnReturn(attempt + 1), attempt === 0 ? 950 : 2100);
                    return;
                }
            }
            if (!_activePushPop || _activePushPop.closed) {
                try { sessionStorage.removeItem(CONFIG.pendingSidKey); } catch (e) {}
            }
            window.dispatchEvent(new CustomEvent("dimperPushResetBtn"));
        } catch (e) {
            window.dispatchEvent(new CustomEvent("dimperPushResetBtn"));
        } finally {
            _checkingSid = false;
        }
    };

    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) verifyPendingSidOnReturn(0);
    });
    window.addEventListener("focus", () => verifyPendingSidOnReturn(0));
    window.addEventListener("pageshow", (e) => {
        if (e.persisted && !sessionStorage.getItem(CONFIG.pendingSidKey)) {
            window.dispatchEvent(new CustomEvent("dimperPushResetBtn"));
        }
        if (!document.hidden) verifyPendingSidOnReturn(0);
    });

 const mountContactPushOption = () => {
        const navPushOpt = document.getElementById("nav-push-opt");
        const navPushBadge = document.getElementById("nav-push-badge");
        if (navPushOpt && !navPushOpt.dataset.pushBound) {
            navPushOpt.dataset.pushBound = "1";
            let navPushLbl = document.getElementById("nav-push-lbl");
            if (!navPushLbl && navPushOpt.firstChild?.nodeType === 3) {
                navPushLbl = document.createElement("span");
                navPushLbl.id = "nav-push-lbl";
                navPushOpt.firstChild.replaceWith(navPushLbl);
            }
            const ua = navigator.userAgent || "";
            const isTab = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) || (/Macintosh|X11; Linux/i.test(ua) && navigator.maxTouchPoints > 1);
            const isPhone = !isTab && (/Android|iPhone|iPod|IEMobile|Opera Mini|Mobile/i.test(ua) || (window.innerWidth <= 768 && Boolean(window.matchMedia?.("(pointer: coarse)").matches)));
            const idlePushTxt = isPhone ? "🔔 Ειδοποιήσεις Κινητού" : (isTab ? "🔔 Ειδοποιήσεις Συσκευής" : "🔔 Ειδοποιήσεις Υπολογιστή");
            navPushOpt.title = isPhone
                ? "Άμεσες ειδοποιήσεις ανακοινώσεων στο κινητό σας"
                : "Άμεσες ειδοποιήσεις ανακοινώσεων σε αυτή τη συσκευή";
            const syncNavPush = () => {
                const active = isLocallySubscribed();
                navPushOpt.classList.toggle("is-push-active", active);
                if (navPushLbl) navPushLbl.textContent = (active && !isPhone && !isTab) ? "🔔 Ειδοποιήσεις" : idlePushTxt;
                if (navPushBadge) navPushBadge.hidden = !active;
            };
            syncNavPush();
            window.addEventListener("dimperPushSync", syncNavPush);
            window.addEventListener("dimperPushResetBtn", syncNavPush);
            navPushOpt.addEventListener("click", (e) => {
                e.preventDefault();
                if (navigator.vibrate) navigator.vibrate(15);
                openPushFlow("dial");
            });
        }

        const contactMenu = document.getElementById("contact-options");
        if (!contactMenu || document.getElementById("contact-push-opt")) return;

        const row = document.createElement("a");
        row.href = "#";
        row.id = "contact-push-opt";
        row.className = "menu-opt contact-push-opt";
        row.setAttribute("role", "button");
        row.innerHTML =
            '<div class="cpo-left"><span id="cpo-icon">🔔</span> Ειδοποιήσεις</div>' +
            '<div class="cpo-right">' +
                '<span class="cpo-hint">Πατήστε</span>' +
                '<span class="cpo-status" id="cpo-status">Ενεργοποίηση</span>' +
            '</div>';

   const staffLink = contactMenu.querySelector('a[href*="blog-page_58"]');
        const voiceLink = contactMenu.querySelector('a[href*="blog-page_01"]');
        const distToggle = contactMenu.querySelector(".distance-learning-toggle");
        const refContactNode = staffLink || voiceLink || distToggle;
        if (refContactNode) contactMenu.insertBefore(row, refContactNode);
        else contactMenu.appendChild(row);

        const statusEl = row.querySelector("#cpo-status");

        const syncContactBtn = () => {
            const active = isLocallySubscribed();
            row.classList.toggle("is-push-active", active);
            statusEl.textContent = active ? "● Ενεργές" : "Ενεργοποίηση";
        };

        syncContactBtn();
        window.addEventListener("dimperPushSync", syncContactBtn);
        window.addEventListener("dimperPushResetBtn", syncContactBtn);

        row.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (navigator.vibrate) navigator.vibrate(15);
            contactMenu.classList.remove("show");
            window.toggleSpeedDial?.(true);
            openPushFlow("dial");
        });
    };

    const verifyStoredSubHealth = () => {
        if (!isLocallySubscribed() || navigator.connection?.saveData) return;
        try {
            const subId = localStorage.getItem(CONFIG.subIdKey) || "";
            if (!subId) return;
            const lastChk = parseInt(localStorage.getItem(CONFIG.lastCheckKey) || "0", 10);
            if (Date.now() - lastChk < 7 * 86400000) return;
            localStorage.setItem(CONFIG.lastCheckKey, String(Date.now()));
            fetch(`${CONFIG.pushWorkerUrl}/api/check?id=${encodeURIComponent(subId)}`, { mode: "cors" })
                .then((r) => (r.ok ? r.json() : null))
                .then((d) => {
                    if (d && d.active === false) applyPushSubscriptionState(false, "", true, "card");
                })
                .catch(() => {});
        } catch (e) {}
    };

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

 const FOIL_PALETTES = {
        action:    { c0: '#9ab4cf', c1: '#dde9f6', c2: '#7e9ab8', tx: '#1e293b', pill: 'rgba(255,255,255,0.72)', stamp: '📸 ΚΡΥΜΜΕΝΗ ΔΡΑΣΗ' },
        book:      { c0: '#cf9652', c1: '#f7dfb9', c2: '#b27632', tx: '#451a03', pill: 'rgba(255,251,235,0.76)', stamp: '📖 ΜΥΣΤΙΚΟ ΠΑΡΑΜΥΘΙ' },
        community: { c0: '#68bea3', c1: '#cff3e6', c2: '#489b81', tx: '#064e3b', pill: 'rgba(255,255,255,0.74)', stamp: '🎨 ΑΠΟ ΤΟ ΑΛΜΠΟΥΜ ΜΑΣ' },
        fact:      { c0: '#65b4d4', c1: '#d3effb', c2: '#4691b3', tx: '#0c4a6e', pill: 'rgba(255,255,255,0.74)', stamp: '💡 ΜΥΣΤΙΚΗ ΓΝΩΣΗ' },
        heritage:  { c0: '#c49278', c1: '#f2dcd0', c2: '#9f6c53', tx: '#431407', pill: 'rgba(255,251,235,0.76)', stamp: '🏺 ΑΠΟ ΤΟ ΣΕΝΤΟΥΚΙ' },
        history:   { c0: '#9e95d1', c1: '#e3dff9', c2: '#7b71b0', tx: '#1e1b4b', pill: 'rgba(255,255,255,0.74)', stamp: '🗺️ ΤΟΠΟΣ & ΙΣΤΟΡΙΑ' },
        gold:      { c0: '#d69916', c1: '#fef08a', c2: '#b07209', tx: '#422006', pill: 'rgba(255,255,255,0.82)', stamp: '🏆 ΧΡΥΣΗ ΚΑΡΤΑ ΣΧΟΛΕΙΟΥ' }
    };

    window._paintScratchFoil = (canvasEl, brushWidth, labelText = '', foilMeta = null) => {
        const ctx = canvasEl.getContext('2d');
        if (!ctx) return null;
        if (foilMeta) canvasEl._foilMeta = foilMeta;
        const meta = canvasEl._foilMeta || { cat: 'action', isDaily: false };
        const pal = FOIL_PALETTES[meta.cat] || FOIL_PALETTES.action;
        const stampTxt = meta.stamp || pal.stamp;

        const w = canvasEl.width;
        const h = canvasEl.height;
        ctx.globalCompositeOperation = 'source-over';
        const gradient = ctx.createLinearGradient(0, 0, w, h);
        gradient.addColorStop(0, pal.c0);
        gradient.addColorStop(0.5, pal.c1);
        gradient.addColorStop(1, pal.c2);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, w, h);

        const pat = ctx.createPattern(getNoiseTile(), 'repeat');
        if (pat) {
            ctx.fillStyle = pat;
            ctx.fillRect(0, 0, w, h);
        }

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (stampTxt && h >= 140) {
            ctx.font = '800 11.5px Inter, system-ui, sans-serif';
            const ph = 24;
            const pw = Math.min(w - 24, Math.ceil(ctx.measureText(stampTxt).width) + 22);
            const px = (w - pw) / 2;
            const py = Math.round(h * 0.28) - ph / 2;
            const r = ph / 2;
            ctx.beginPath();
            ctx.arc(px + r, py + r, r, Math.PI / 2, Math.PI * 1.5);
            ctx.arc(px + pw - r, py + r, r, -Math.PI / 2, Math.PI / 2);
            ctx.closePath();
            ctx.fillStyle = pal.pill;
            ctx.fill();
            ctx.fillStyle = pal.tx;
            ctx.fillText(stampTxt, w / 2, py + r + 0.5);
        }

       const finalLabel = labelText || '\u2728 ΞΥΣΕ ΕΔΩ \u2728';
        ctx.fillStyle = pal.tx;
        ctx.font = finalLabel.length > 16 ? '800 18.5px Inter, sans-serif' : '800 23px Inter, sans-serif';
        ctx.fillText(finalLabel, w / 2, Math.round(h * (meta.isDaily ? 0.55 : 0.58)));

        if (meta.isDaily && h >= 160) {
            ctx.font = '700 11px Inter, system-ui, sans-serif';
            ctx.fillText('★ Κοινή έκπληξη ημέρας ★', w / 2, Math.round(h * 0.78));
        }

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
  const DAILY_SCRATCH_RING = ["action", "book", "heritage", "fact", "gold", "community", "history"];
    const REROLL_SCRATCH_RING = ["book", "fact", "action", "heritage", "community", "history"];
    const getScratchSeed = () => { const n = new Date(); return Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 86400000); };
    const ScratchTreasureEngine = {
        getDailyCategory: () => DAILY_SCRATCH_RING[getScratchSeed() % DAILY_SCRATCH_RING.length],
        getNextCategory: (stepIdx) => (stepIdx > 0 && stepIdx % 5 === 0) ? "gold" : REROLL_SCRATCH_RING[(getScratchSeed() + stepIdx) % REROLL_SCRATCH_RING.length],
        isWarm: (cat) => Boolean(window._ScratchTreasureEngine?.isWarm(cat)),
        resolveCard: (cat, seenSet, isDaily) => window._DP.load("gadgets").then(() => window._ScratchTreasureEngine.resolveCard(cat, seenSet, isDaily))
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
            scratchTitleEl: wrapperEl.querySelector(`#${prefix}-scratch-view .${prefix}-glass-title`),
            scratchSubEl: wrapperEl.querySelector(`#${prefix}-scratch-view .${prefix}-glass-subtitle`),
            noticeWrap: document.getElementById(`${prefix}-glass-notice-wrap`),
            noticeBox: document.getElementById(`${prefix}-glass-notice-box`) || wrapperEl.querySelector(`.${prefix}-glass-notice-box`),
            submitBtn: document.getElementById(`${prefix}-glass-submit-btn`),
            icon: document.getElementById(`${prefix}-glass-icon`),

            canvas: document.getElementById(`${prefix}-scratch-canvas`),
            bgImage: document.getElementById(`${prefix}-scratch-bg`),
            postTitle: document.getElementById(`${prefix}-scratch-title-overlay`),
            postLink: document.getElementById(`${prefix}-scratch-link`),
            area: document.getElementById(`${prefix}-scratch-area`),
            hint: wrapperEl.querySelector(`.${prefix}-scratch-hint`)
        };

        let scratchCtx = null;
        let isDrawing = false;
        let isRevealed = false;
        let isScratchUnlocked = false;
        let hasScratchedAny = false;
        let hasTeasedMid = false;
        let outsideScratchBound = false;
        let rerollBtn = null;

        let activeCat = ScratchTreasureEngine.getDailyCategory();
        let activeCard = null;
        let isDailyTurn = true;
        let rerollStep = 0;
        let sessionReveals = 0;
        let pushNudged = false;
        let cardReqSeq = 0;
        let cardLoaded = false;
        let cardLoadTask = null;
        let pendingReveal = false;
        const seenTreasureKeys = new Set();

        const isCoarseScratch = () => prefix === 'mobi' || Boolean(window.matchMedia?.('(pointer: coarse)').matches);

        // Δυναμικά στοιχεία εσωτερικής κάρτας (1 φορά, 0.00px αλλαγή εξωτερικού ύψους)
        let topPillEl = null;
        let richStageEl = null;
        if (DOM.postLink) {
            topPillEl = document.createElement('span');
            topPillEl.className = 'sc-top-pill';
            topPillEl.hidden = true;
            richStageEl = document.createElement('div');
            richStageEl.className = 'sc-rich-stage';
            richStageEl.hidden = true;
            DOM.postLink.insertBefore(topPillEl, DOM.postTitle);
            DOM.postLink.insertBefore(richStageEl, DOM.postTitle);
        }

        if (DOM.hint && DOM.hint.parentNode) {
            const footRow = document.createElement('div');
            footRow.className = 'scratch-foot-row';
            DOM.hint.parentNode.insertBefore(footRow, DOM.hint);
            rerollBtn = document.createElement('button');
            rerollBtn.type = 'button';
            rerollBtn.className = 'scratch-reroll-btn';
            rerollBtn.hidden = true;
            rerollBtn.textContent = '🔄 Άλλη κάρτα';
            rerollBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (navigator.vibrate && isCoarseScratch()) navigator.vibrate(12);
                isDailyTurn = false;
                rerollStep++;
                ScratchManager.prepareTurn(ScratchTreasureEngine.getNextCategory(rerollStep), true, true);
            });
            footRow.append(DOM.hint, rerollBtn);
        }

        const syncScratchHeaderCopy = () => {
            if (DOM.scratchTitleEl) {
                DOM.scratchTitleEl.textContent = isDailyTurn ? '🎁 Ξυστό της Ημέρας' : '🎁 Το Ξυστό του Σχολείου';
            }
            if (DOM.scratchSubEl) {
                if (!isLocallySubscribed() && sessionReveals >= 2 && !pushNudged) {
                    pushNudged = true;
                    DOM.scratchSubEl.textContent = '🔔 Θες ειδοποιήσεις; Πάτα το καμπανάκι πάνω!';
                } else {
                    DOM.scratchSubEl.textContent = isDailyTurn
                        ? 'Ξύσε τη σημερινή έκπληξη όλου του σχολείου!'
                        : 'Κάθε κάρτα κρύβει δράση, παραμύθι ή γνώση!';
                }
            }
        };

        const syncScratchTouch = (unlocked) => {
            const ta = unlocked ? 'none' : 'pan-y';
            if (DOM.area) {
                DOM.area.classList.toggle('is-scratch-unlocked', unlocked);
                DOM.area.style.touchAction = ta;
            }
            if (DOM.canvas) DOM.canvas.style.touchAction = ta;
        };

      const onOutsideScratchDown = (ev) => {
            if (!isScratchUnlocked || isRevealed || isDrawing) return;
            if (DOM.area && !DOM.area.contains(ev.target)) {
                isScratchUnlocked = false;
                syncScratchTouch(false);
                bindOutsideScratchLock(false);
                if (!hasScratchedAny && scratchCtx && DOM.canvas?.width > 0) {
                    scratchCtx = window._paintScratchFoil(DOM.canvas, prefix === 'desk' ? 50 : 40, '\u2728 ΞΥΣΕ ΕΔΩ \u2728');
                }
                if (DOM.hint) DOM.hint.textContent = '👆 Σύρε οριζόντια στην κάρτα για να ξύσεις!';
            }
        };
        const bindOutsideScratchLock = (bind) => {
            if (bind === outsideScratchBound) return;
            outsideScratchBound = bind;
            document[bind ? 'addEventListener' : 'removeEventListener']('pointerdown', onOutsideScratchDown, bind ? { passive: true } : undefined);
        };

        let currentView = 'form';
        let listenersAdded = false;
        let hasBootedScratch = false;
        let hoverWarmBound = false;
        let waitAreaRo = null;
        let revealTimeout = null;
        let rectLeft = 0, rectTop = 0, scaleX = 1, scaleY = 1;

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

        const showScratchReward = () => {
            if (!DOM.scratchView) return;
            let pill = DOM.scratchView.querySelector(".push-reward-pill");
            if (!pill) {
                pill = document.createElement("div");
                pill.className = "push-reward-pill";
                pill.textContent = "✅ Είστε συνδεδεμένοι! Ξύστε την κάρτα για μια έκπληξη 👇";
                DOM.scratchView.insertBefore(pill, DOM.scratchView.firstChild);
            }
            pill.hidden = false;
            setTimeout(() => { if (pill) pill.hidden = true; }, 8000);
        };

        const syncPushCardUI = () => {
            if (!DOM.submitBtn) return;
            DOM.submitBtn.removeAttribute("disabled");
            if (isLocallySubscribed()) {
                if (DOM.icon) DOM.icon.textContent = "✅";
                if (DOM.titleEl) DOM.titleEl.textContent = "Ειδοποιήσεις Ενεργές!";
                if (DOM.subEl) DOM.subEl.textContent = "Θα ενημερώνεστε αυτόματα σε κάθε νέα ανακοίνωση του σχολείου.";
                DOM.submitBtn.classList.add("is-unsubscribe");
                DOM.submitBtn.textContent = "🔔 Δοκιμή ή Διακοπή";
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

       const navigateToTargetWidget = (wKey, rTab) => {
            const mob = window.innerWidth <= 768 || document.body.classList.contains("mobile");
            const ids = wKey === "kf"
                ? (mob ? ["kf-wrapper-mob", "kf-wrapper-desk"] : ["kf-wrapper-desk", "kf-wrapper-mob"])
                : wKey === "myth"
                    ? (mob ? ["glass-quiz-wrapper-mobile", "glass-quiz-wrapper"] : ["glass-quiz-wrapper", "glass-quiz-wrapper-mobile"])
                    : wKey === "riddle"
                        ? (mob ? ["daily-riddle-box-mobile", "daily-riddle-box"] : ["daily-riddle-box", "daily-riddle-box-mobile"])
                        : (mob ? ["history-wrapper-container-mobile", "history-wrapper-container-pc"] : ["history-wrapper-container-pc", "history-wrapper-container-mobile"]);
            const target = document.getElementById(ids[0]) || document.getElementById(ids[1]);
            if (!target) return false;

            if (target.offsetParent === null && document.body.classList.contains("mob-gadgets-hidden")) {
                document.getElementById("mob-gadgets-switch-btn")?.click();
            }
            setTimeout(() => {
                target.scrollIntoView({ behavior: "smooth", block: "center" });
                if (rTab) {
                    let tries = 0;
                    const trySelectTab = () => {
                        const tabBtn = target.querySelector(`.rl-tab-btn[data-rmode="${rTab}"]`);
                        if (tabBtn) {
                            if (!tabBtn.classList.contains("is-active")) tabBtn.click();
                        } else if (++tries < 12) {
                            setTimeout(trySelectTab, 160);
                        }
                    };
                    setTimeout(trySelectTab, 220);
                }
            }, 40);
            return true;
        };

        const WidgetManager = {
            init: () => {
                const subNow = isLocallySubscribed();
                document.documentElement.classList.toggle("is-push-sub", subNow);
                DOM.wrapper.style.display = '';
                syncPushCardUI();
                WidgetManager.setView(subNow ? 'scratch' : 'form');
                DOM.wrapper.dataset.pushReady = "1";

                const isActiveViewport = (prefix === "mobi" && window.innerWidth <= 768) || (prefix === "desk" && window.innerWidth > 768);
                if (isActiveViewport && _justActivatedCard) {
                    _justActivatedCard = false;
                    showScratchReward();
                }
                if (_returnedToCard && isActiveViewport) {
                    _returnedToCard = false;
                    setTimeout(() => {
                        DOM.wrapper.scrollIntoView({ block: "center", behavior: "smooth" });
                    }, 180);
                }

                DOM.toggleBtn?.addEventListener('click', () => {
                    DOM.wrapper.dataset.userToggled = "1";
                    if (currentView === 'scratch') syncPushCardUI();
                    WidgetManager.setView(currentView === 'form' ? 'scratch' : 'form');
                });

                window.addEventListener("dimperPushSync", (ev) => {
                    document.documentElement.classList.toggle("is-push-sub", isLocallySubscribed());
                    syncPushCardUI();
                    if (ev?.detail?.active) {
                        DOM.wrapper.dataset.userToggled = "1";
                        if (prefix === "mobi" && navigator.vibrate) navigator.vibrate([35, 40, 55]);
                        WidgetManager.setView('scratch');
                        if (ev.detail.from !== "dial") showScratchReward();
                    }
                });

                window.addEventListener("dimperPushResetBtn", () => {
                    if (currentView === 'form') syncPushCardUI();
                });

                WidgetManager.setupPush();
                verifyPendingSidOnReturn(0);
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
                            const firstBoot = !hasBootedScratch;
                            hasBootedScratch = true;
                            // 0 KB δίκτυο στην αρχική φόρτωση αν δεν ακουμπήσει την κάρτα (εκτός αν ο χρήστης άνοιξε μόνος του το 🎁)
                            const eagerFetch = !firstBoot || Boolean(DOM.wrapper.dataset.userToggled === "1");
                            ScratchManager.prepareTurn(activeCat, false, eagerFetch);
                        };
                        if (!hasBootedScratch) observeNearStable(DOM.wrapper, bootScratch, "250px");
                        else bootScratch();
                    }
             } else {
                    cancelScratchTimers();
                    if (waitAreaRo) { waitAreaRo.disconnect(); waitAreaRo = null; }
                    bindOutsideScratchLock(false);
                    isScratchUnlocked = false;
                    DOM.area?.classList.remove('is-scratch-unlocked');
                    DOM.scratchView.style.display = 'none';
                    DOM.formView.style.display = 'block';
                    DOM.toggleBtn.innerHTML = '🎁';
                    DOM.toggleBtn.title = 'Παίξε το Ξυστό!';
                }
            },

            setupPush: () => {
                if (!DOM.submitBtn) return;

                DOM.submitBtn.addEventListener("click", async (e) => {
                    e.preventDefault();
                    if (prefix === "mobi" && navigator.vibrate) navigator.vibrate(15);

                    if (isInAppWebView(navigator.userAgent)) {
                        showNotice("📱 Ανοίξατε τη σελίδα μέσα από εφαρμογή (<strong>Viber / Facebook</strong>). Πατήστε τις <strong>3 τελείες (⋮)</strong> πάνω δεξιά ➔ <strong>«Άνοιγμα στον Chrome»</strong> (ή Safari)!");
                        const copied = await copyCleanBlogLink();
                        if (copied) DOM.submitBtn.textContent = "✅ Ο σύνδεσμος αντιγράφηκε!";
                        return;
                    }

                  DOM.submitBtn.textContent = "⏳ Αναμονή επιβεβαίωσης...";
                    openPushFlow("card");
                    setTimeout(() => {
                        if (!sessionStorage.getItem(CONFIG.pendingSidKey)) syncPushCardUI();
                    }, 6000);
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

       let drawRaf = 0;
        let probeTimer = 0;
        let lastDrawX = 0, lastDrawY = 0;
        let distSinceProbe = 0;
        const pendPts = [];

        const flushStrokeQueue = () => {
            drawRaf = 0;
            if (!scratchCtx || isRevealed || !pendPts.length) {
                pendPts.length = 0;
                return;
            }
            scratchCtx.beginPath();
            scratchCtx.moveTo(lastDrawX, lastDrawY);
            for (let i = 0; i < pendPts.length; i += 2) {
                lastDrawX = pendPts[i];
                lastDrawY = pendPts[i + 1];
                scratchCtx.lineTo(lastDrawX, lastDrawY);
            }
            pendPts.length = 0;
            scratchCtx.stroke();
        };

        const cancelScratchTimers = () => {
            if (drawRaf) { cancelAnimationFrame(drawRaf); drawRaf = 0; }
            if (probeTimer) { clearTimeout(probeTimer); probeTimer = 0; }
            pendPts.length = 0;
            distSinceProbe = 0;
        };

        const paintCardFace = (card) => {
            activeCard = card;
            if (!DOM.postLink || !card) return;
            DOM.postLink.href = card.url || "#";

         if (card.stamp && DOM.canvas?._foilMeta && !hasScratchedAny && !isRevealed && scratchCtx && DOM.canvas.width > 0) {
                if (DOM.canvas._foilMeta.stamp !== card.stamp) {
                    DOM.canvas._foilMeta.stamp = card.stamp;
                    const coarse = isCoarseScratch();
                    const lbl = (coarse && isScratchUnlocked) ? '\u2728 ΞΥΣΕ ΤΩΡΑ! \u2728' : '\u2728 ΞΥΣΕ ΕΔΩ \u2728';
                    scratchCtx = window._paintScratchFoil(DOM.canvas, prefix === 'desk' ? 50 : 40, lbl);
                }
            }

            if (card.mode === "photo") {
                if (richStageEl) { richStageEl.hidden = true; richStageEl.textContent = ""; }
                DOM.bgImage.style.display = "block";
                DOM.bgImage.style.backgroundColor = "#1e293b";
                DOM.bgImage.style.backgroundImage = card.img ? `url('${card.img}')` : "none";
                if (card.img && /-rw(\/|$|\?)/i.test(card.img)) {
                    const seqNow = cardReqSeq;
                    const probeIm = new Image();
                    probeIm.decoding = "async";
                    probeIm.onload = () => { probeIm.onload = probeIm.onerror = null; };
                    probeIm.onerror = () => {
                        probeIm.onload = probeIm.onerror = null;
                        if (seqNow === cardReqSeq && activeCard === card) {
                            const fbUrl = card.img.replace(/-rw(\/|$|\?)/i, "$1");
                            DOM.bgImage.style.backgroundImage = `url('${fbUrl}')`;
                        }
                    };
                    probeIm.src = card.img;
                }
                DOM.postTitle.style.display = "block";
                const ovSpan = document.createElement("span");
                ovSpan.className = "sc-ov-txt";
                ovSpan.textContent = card.title || "Σχολική Δράση";
                DOM.postTitle.replaceChildren(ovSpan);
                if (topPillEl) {
                    topPillEl.textContent = card.topPill || "";
                    topPillEl.className = card.isGold ? "sc-top-pill is-gold" : "sc-top-pill";
                    topPillEl.hidden = !card.topPill;
                }
                return;
            }

            // Απελευθέρωση προηγούμενης φωτογραφίας από τη RAM σε κάρτες Βιβλίου / Γνώσης
            DOM.bgImage.style.backgroundImage = "none";
            DOM.bgImage.style.display = "none";
            DOM.postTitle.style.display = "none";
            if (topPillEl) topPillEl.hidden = true;
            if (!richStageEl) return;

            richStageEl.hidden = false;
            richStageEl.textContent = "";

            if (card.mode === "book") {
                richStageEl.className = `sc-rich-stage is-book ${card.theme || "sc-th-indigo"}`;
                const covWrap = document.createElement("div");
                covWrap.className = "sc-book-cover";
                const im = document.createElement("img");
                im.className = "sc-book-img";
                im.decoding = "async";
                im.alt = "";
                im.onerror = function() {
                    if (card.rawCover && this.src !== card.rawCover) {
                        this.src = card.rawCover;
                        return;
                    }
                    this.remove();
                    covWrap.textContent = "📖";
                };
                im.src = card.cover;
                covWrap.appendChild(im);

                const meta = document.createElement("div");
                meta.className = "sc-book-meta";
                const pill = document.createElement("span");
                pill.className = "sc-pill";
                pill.textContent = card.pill || "📖 Παραμύθι";
                const ttl = document.createElement("div");
                ttl.className = "sc-book-title";
                ttl.textContent = card.title || "Παιδικό Βιβλίο";
                const cta = document.createElement("span");
                cta.className = "sc-cta";
                cta.textContent = card.cta || "Διάβασέ το ➔";
                meta.append(pill, ttl, cta);
                richStageEl.append(covWrap, meta);
                return;
            }

            richStageEl.className = `sc-rich-stage is-card ${card.theme || "sc-th-indigo"}`;
            const pill = document.createElement("span");
            pill.className = "sc-pill";
            pill.textContent = card.pill || "✨ Έκπληξη";

            const main = document.createElement("div");
            main.className = "sc-card-main";
            if (card.head) {
                const hd = document.createElement("div");
                hd.className = "sc-card-head";
                hd.textContent = card.head;
                main.appendChild(hd);
            }
            if (card.txt) {
                const tx = document.createElement("div");
                tx.className = "sc-card-txt" + (card.head ? " has-head" : "") + (card.txt.length > 160 ? " is-long" : "");
                tx.textContent = card.txt;
                main.appendChild(tx);
            }
            if (card.secret) {
                const sec = document.createElement("span");
                sec.className = card.secretMyth ? "sc-card-secret is-myth" : "sc-card-secret";
                sec.textContent = card.secret;
                main.appendChild(sec);
            }

            const cta = document.createElement("span");
            cta.className = "sc-cta";
            cta.textContent = card.cta || "Περισσότερα ➔";
            richStageEl.append(pill, main, cta);
        };

       const ScratchManager = {
            prepareTurn: (cat, autoUnlock = false, eagerLoad = false) => {
                cancelScratchTimers();
                activeCat = cat;
                activeCard = null;
                cardLoaded = false;
                cardLoadTask = null;
                pendingReveal = false;
                hasTeasedMid = false;
                cardReqSeq++;

                DOM.area?.classList.remove("is-sc-revealed");
                syncScratchHeaderCopy();

                // Προεπιλεγμένο φόντο αναμονής πίσω από το αδιαφανές φύλλο (0 KB)
                if (richStageEl) {
                    richStageEl.hidden = false;
                    richStageEl.className = "sc-rich-stage is-card sc-th-indigo";
                    richStageEl.innerHTML = '<span class="sc-pill">✨ Μυστική Κάρτα</span><div class="sc-card-main"><div class="sc-card-head">Ετοιμάζεται η έκπληξη...</div></div>';
                }
                DOM.bgImage.style.backgroundImage = "none";
                DOM.postTitle.style.opacity = "0";
                if (topPillEl) topPillEl.hidden = true;

                ScratchManager.initCanvas(autoUnlock, { cat, isDaily: isDailyTurn });

                if (!hoverWarmBound && !isCoarseScratch()) {
                    hoverWarmBound = true;
                    DOM.wrapper.addEventListener("pointerenter", () => ScratchManager.ensureCardLoaded(), { passive: true });
                }

                // Αν τα δεδομένα βρίσκονται ΗΔΗ στη μνήμη (0 δίκτυο) ή ζητήθηκε ρητά (π.χ. Άλλη κάρτα), τα γεμίζουμε αμέσως
                if (eagerLoad || ScratchTreasureEngine.isWarm(cat)) {
                    ScratchManager.ensureCardLoaded();
                }
            },

            ensureCardLoaded: () => {
                if (cardLoaded || cardLoadTask) return cardLoadTask;
                const seq = cardReqSeq;
                const catNow = activeCat;
                const dailyNow = isDailyTurn;
                cardLoadTask = ScratchTreasureEngine.resolveCard(catNow, seenTreasureKeys, dailyNow)
                    .then((card) => {
                        if (seq !== cardReqSeq) return;
                        cardLoaded = true;
                        paintCardFace(card);
                        if (pendingReveal) {
                            pendingReveal = false;
                            ScratchManager.completeReveal();
                        }
                    })
                    .finally(() => {
                        if (seq === cardReqSeq) cardLoadTask = null;
                    });
                return cardLoadTask;
            },

            initCanvas: (autoUnlock = false, foilMeta = null) => {
                if (!DOM.canvas || !DOM.area || currentView !== 'scratch') return;
                if (revealTimeout) { clearTimeout(revealTimeout); revealTimeout = null; }
                if (rerollBtn) rerollBtn.hidden = true;
                if (foilMeta) DOM.canvas._foilMeta = foilMeta;

                const mountFoil = () => {
                    if (!DOM.canvas || !DOM.area || currentView !== 'scratch') return false;
                    const rect = DOM.area.getBoundingClientRect();
                    if (rect.width <= 0 || rect.height <= 0) return false;

                    const coarse = isCoarseScratch();
                    DOM.canvas.style.transition = 'none';
                    DOM.canvas.style.display = 'block';
                    DOM.canvas.style.opacity = '1';
                    DOM.canvas.style.pointerEvents = 'auto';
                    DOM.postTitle.style.opacity = '0';
                  isRevealed = false;
                    hasScratchedAny = false;
                    hasTeasedMid = false;
                    ScratchManager.probeOn = false;
                    isScratchUnlocked = !coarse;
                    syncScratchTouch(isScratchUnlocked);
                    bindOutsideScratchLock(false);

                    DOM.canvas.width = Math.round(rect.width);
                    DOM.canvas.height = Math.round(rect.height);
                    scratchCtx = window._paintScratchFoil(
                        DOM.canvas,
                        prefix === 'desk' ? 50 : 40,
                        '\u2728 ΞΥΣΕ ΕΔΩ \u2728'
                    );
                    if (!scratchCtx) return false;
                    if (DOM.hint) {
                        DOM.hint.textContent = coarse
                            ? '👆 Σύρε οριζόντια στην κάρτα για να ξύσεις!'
                            : '🖱️ Σύρε το ποντίκι σου στην κάρτα!';
                    }
                    DOM.wrapper.dataset.foilReady = "1";

                 if (!listenersAdded) {
                        DOM.canvas.addEventListener('pointerdown', (e) => {
                            if (!isRevealed && e.pointerType !== 'touch') ScratchManager.ensureCardLoaded();
                        }, { passive: true });
                        DOM.canvas.addEventListener('click', (e) => {
                            if (isRevealed || !scratchCtx) return;
                            e.preventDefault();
                            e.stopPropagation();
                            ScratchManager.ensureCardLoaded();
                            if (!isScratchUnlocked) {
                                isScratchUnlocked = true;
                                syncScratchTouch(true);
                                if (navigator.vibrate) navigator.vibrate(12);
                                if (!hasScratchedAny) {
                                    scratchCtx = window._paintScratchFoil(DOM.canvas, prefix === 'desk' ? 50 : 40, '\u2728 ΞΥΣΕ ΤΩΡΑ! \u2728');
                                }
                                if (DOM.hint) DOM.hint.textContent = '✨ Ξεκλείδωσε! Σύρε το δάχτυλό σου στην κάρτα!';
                                bindOutsideScratchLock(true);
                            }
                        });
                        DOM.canvas.addEventListener('mousedown', ScratchManager.startDraw);
                        DOM.canvas.addEventListener('touchstart', ScratchManager.startDraw, { passive: false });
                       DOM.canvas.addEventListener('mousemove', ScratchManager.draw);
                        DOM.canvas.addEventListener('touchmove', ScratchManager.draw, { passive: false });
                        DOM.postLink?.addEventListener('pointerdown', () => {
                            ScratchManager.blockedPressTs = (!isRevealed || Date.now() < (ScratchManager.revealUnlockTs || 0)) ? Date.now() : 0;
                        }, { passive: true });
                        DOM.postLink?.addEventListener('click', (e) => {
                            const now = Date.now();
                            const fromBlockedPress = (ScratchManager.blockedPressTs || 0) > 0 && (now - ScratchManager.blockedPressTs < 1200);
                            ScratchManager.blockedPressTs = 0;
                            if (!isRevealed || !activeCard || fromBlockedPress || now < (ScratchManager.revealUnlockTs || 0)) {
                                e.preventDefault();
                                e.stopPropagation();
                                return;
                            }
                            if (activeCard.navType === "parent") {
                                if (window._isHomeFeedDoc && window._navigateToParentHash?.(activeCard.url)) {
                                    e.preventDefault();
                                }
                                return;
                            }
                            if (activeCard.navType === "album") {
                                const albBox = document.getElementById("school-album");
                                if (albBox) {
                                    e.preventDefault();
                                    const list = window.albumPhotosList;
                                    const idx = (activeCard.albumId && Array.isArray(list))
                                        ? list.findIndex(p => p && p.id === activeCard.albumId)
                                        : -1;
                                    if (idx >= 0 && typeof window.openAlbumLightbox === "function") {
                                        window.openAlbumLightbox(idx);
                                    } else {
                                        albBox.scrollIntoView({ behavior: "smooth", block: "start" });
                                    }
                                }
                                return;
                            }
                            if (activeCard.navType === "widget") {
                                if (navigateToTargetWidget(activeCard.widgetKey, activeCard.riddleTab)) {
                                    e.preventDefault();
                                }
                            }
                        });
                        listenersAdded = true;
                    }
                    return true;
                };

                if (!mountFoil()) {
                    if ('ResizeObserver' in window && !waitAreaRo) {
                        waitAreaRo = new ResizeObserver(() => {
                            if (mountFoil() && waitAreaRo) {
                                waitAreaRo.disconnect();
                                waitAreaRo = null;
                            }
                        });
                        waitAreaRo.observe(DOM.area);
                    } else {
                        setTimeout(mountFoil, 60);
                    }
                }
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

          probeOn: false,
           probeX: 0,
           probeY: 0,

           startDraw: (e) => {
                if (isRevealed || !scratchCtx || (e.touches && e.touches.length > 1)) {
                    ScratchManager.probeOn = false;
                    return;
                }
                if (e.touches && !isScratchUnlocked) {
                    ScratchManager.probeOn = true;
                    ScratchManager.probeX = e.touches[0].clientX;
                    ScratchManager.probeY = e.touches[0].clientY;
                    bindStrokeGlobals(true);
                    return;
                }
                ScratchManager.probeOn = false;
                if (!isScratchUnlocked) return;
                if (e.cancelable) e.preventDefault();
                ScratchManager.ensureCardLoaded();
                ScratchManager.cacheRect();
                hasScratchedAny = true;
                isDrawing = true;
                bindStrokeGlobals(true);
                const pos = ScratchManager.getMousePos(e);
                lastDrawX = pos.x;
                lastDrawY = pos.y;
                pendPts.length = 0;
                scratchCtx.beginPath();
                scratchCtx.moveTo(lastDrawX, lastDrawY);
                scratchCtx.lineTo(lastDrawX + 0.5, lastDrawY + 0.5);
                scratchCtx.stroke();
                distSinceProbe += 12;
            },

            stopDraw: () => {
                ScratchManager.probeOn = false;
                if (!isDrawing) {
                    bindStrokeGlobals(false);
                    return;
                }
                isDrawing = false;
                bindStrokeGlobals(false);
                if (drawRaf) { cancelAnimationFrame(drawRaf); drawRaf = 0; }
                flushStrokeQueue();
                if (probeTimer) { clearTimeout(probeTimer); probeTimer = 0; }
                distSinceProbe = 0;
                ScratchManager.checkReveal();
                if (!isRevealed && isCoarseScratch()) {
                    isScratchUnlocked = false;
                    syncScratchTouch(false);
                    bindOutsideScratchLock(false);
                }
            },

            lastCheckTs: 0,

            draw: (e) => {
                if (isRevealed || !scratchCtx) return;
                if (ScratchManager.probeOn && e.touches) {
                    if (e.touches.length > 1) {
                        ScratchManager.probeOn = false;
                        bindStrokeGlobals(false);
                        return;
                    }
                    const t = e.touches[0];
                    const dx = Math.abs(t.clientX - ScratchManager.probeX);
                    const dy = Math.abs(t.clientY - ScratchManager.probeY);
                    if (dx < 6 && dy < 6) return;
                    if (!e.cancelable || dy > dx) {
                        ScratchManager.probeOn = false;
                        bindStrokeGlobals(false);
                        return;
                    }
                    ScratchManager.probeOn = false;
                    e.preventDefault();
                    isScratchUnlocked = true;
                    syncScratchTouch(true);
                    bindOutsideScratchLock(true);
                    if (navigator.vibrate) navigator.vibrate(10);
                    ScratchManager.ensureCardLoaded();
                    ScratchManager.cacheRect();
                    hasScratchedAny = true;
                    isDrawing = true;
                    lastDrawX = (ScratchManager.probeX - rectLeft) * scaleX;
                    lastDrawY = (ScratchManager.probeY - rectTop) * scaleY;
                    pendPts.length = 0;
                    if (DOM.hint && !hasTeasedMid) DOM.hint.textContent = '✨ Ωραία! Συνέχισε το ξύσιμο!';
                }
                if (!isDrawing || !isScratchUnlocked) return;
                if (e.cancelable) e.preventDefault();
                const pos = ScratchManager.getMousePos(e);
                const refX = pendPts.length ? pendPts[pendPts.length - 2] : lastDrawX;
                const refY = pendPts.length ? pendPts[pendPts.length - 1] : lastDrawY;
                const stepD = Math.abs(pos.x - refX) + Math.abs(pos.y - refY);
                if (stepD < 1.5) return;

                distSinceProbe += stepD;
                pendPts.push(pos.x, pos.y);
                if (!drawRaf) drawRaf = window.requestAnimationFrame(flushStrokeQueue);

                const nowTs = performance.now();
                if (distSinceProbe >= 65 && !probeTimer && (nowTs - ScratchManager.lastCheckTs > 220)) {
                    ScratchManager.lastCheckTs = nowTs;
                    distSinceProbe = 0;
                    probeTimer = setTimeout(() => {
                        probeTimer = 0;
                        ScratchManager.checkReveal();
                    }, 0);
                }
            },

          completeReveal: () => {
                if (isRevealed) return;
                cancelScratchTimers();
                isRevealed = true;
                ScratchManager.revealUnlockTs = Date.now() + 450;
                ScratchManager.blockedPressTs = 0;
                isDrawing = false;
                isScratchUnlocked = false;
                sessionReveals++;
                bindStrokeGlobals(false);
                bindOutsideScratchLock(false);
                syncScratchTouch(false);
                if (navigator.vibrate && isCoarseScratch()) navigator.vibrate([12, 30, 18]);

                DOM.area?.classList.add("is-sc-revealed");
                if (DOM.hint) {
                    DOM.hint.textContent = activeCard?.hintDone || (isCoarseScratch() ? '🎉 Πάτα στην κάρτα' : '🎉 Κλικ στην κάρτα');
                }
                if (rerollBtn) rerollBtn.hidden = false;
                syncScratchHeaderCopy();

                if (DOM.canvas) {
                    DOM.canvas.style.pointerEvents = 'none';
                    DOM.canvas.style.transition = 'opacity 0.48s ease';
                    DOM.canvas.style.opacity = '0';
                }
                if (activeCard?.mode === "photo") DOM.postTitle.style.opacity = '1';

                revealTimeout = setTimeout(() => {
                    if (!DOM.canvas) return;
                    DOM.canvas.style.display = 'none';
                    DOM.canvas.width = 0;
                    DOM.canvas.height = 0;
                    scratchCtx = null;
                }, 500);
            },

            checkReveal: () => {
                if (isRevealed || !scratchCtx || DOM.canvas.width === 0 || DOM.canvas.height === 0) return;
                const pct = checkCanvasClearedFast(DOM.canvas);
                if (pct >= 65) {
                    ScratchManager.ensureCardLoaded();
                    if (!cardLoaded) {
                        pendingReveal = true;
                        if (DOM.hint) DOM.hint.textContent = '✨ Αποκάλυψη έκπληξης...';
                        return;
                    }
                    ScratchManager.completeReveal();
                } else if (pct >= 24 && !hasTeasedMid) {
                    hasTeasedMid = true;
                    if (DOM.hint) {
                        DOM.hint.textContent = activeCard?.tease || '👀 Κοντεύεις! Συνέχισε το ξύσιμο!';
                    }
                }
            }
        };

        WidgetManager.init();
    }

  if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", mountContactPushOption, { once: true });
    } else {
        mountContactPushOption();
    }

function startWidgets() {
        let hasPendingSid = false;
        try { hasPendingSid = Boolean(sessionStorage.getItem(CONFIG.pendingSidKey)); } catch (e) {}
        const urgentPushReturn = _returnedToCard || _justActivatedCard || hasPendingSid;
       runAfterLibCss(() => {
            ['mobi', 'desk'].forEach(prefix => {
                const wrap = document.getElementById(`${prefix}-glass-wrapper`);
                if (!wrap) return;
                wrap.style.display = "";
                if (urgentPushReturn) initWidget(prefix);
                else observeNearStable(wrap, () => initWidget(prefix), "350px");
            });
        });
    }
    scheduleBelowFold(startWidgets);

    const queueSubHealth = () => {
        const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1500));
        setTimeout(() => idle(verifyStoredSubHealth), 4500);
    };
   if (document.readyState === "complete") queueSubHealth();
    else window.addEventListener("load", queueSubHealth, { once: true });
})();

if (!window._ensurePeristasiWeather) {
  window._ensurePeristasiWeather = () => {
    try {
      const raw = sessionStorage.getItem("dimper_weather_v3");
      if (raw) {
        const p = JSON.parse(raw);
        if (p && (Date.now() - p.ts < 1800000) && p.data) {
          window._peristasiWeatherRaw = p.data;
          return Promise.resolve(p.data);
        }
      }
    } catch (e) {}
    if (window._peristasiWeatherInflight) return window._peristasiWeatherInflight;
    window._peristasiWeatherInflight = window._bgFetch(
      "https://api.open-meteo.com/v1/forecast?latitude=40.2711&longitude=22.5044&current=temperature_2m&hourly=temperature_2m,apparent_temperature,weather_code&daily=sunrise,sunset&timezone=auto&forecast_days=3",
      {}, 7000
    ).then(r => {
      if (!r.ok) throw new Error("HTTP");
      return r.json();
    }).then(data => {
      window._peristasiWeatherRaw = data;
      try { sessionStorage.setItem("dimper_weather_v3", JSON.stringify({ ts: Date.now(), data })); } catch (e) {}
      window.dispatchEvent(new Event("dimperWeatherSync"));
      return data;
    }).finally(() => { window._peristasiWeatherInflight = null; });
    return window._peristasiWeatherInflight;
  };
}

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

// Διπλή ασπίδα: μαρκάρουμε τα 3 μόνιμα gadgets μόνο αν δεν μαρκαρίστηκαν ήδη από το inline script
    if (!mainSection.querySelector(".mgs-keep-visible")) {
      mainSection.querySelectorAll(".school-stats-wrapper, .fb-pro-v1, .callout-action").forEach(function(el) {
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
    var isHidden = Boolean(window._isMobSwitchHidden && window._isMobSwitchHidden());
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
      isHidden = Boolean(window._isMobSwitchHidden && window._isMobSwitchHidden());
      syncSwitchUI();
      window.dispatchEvent(new CustomEvent("mobGadgetsVisibility", { detail: { hidden: isHidden } }));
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
      if (window._setMobSwitchHidden) window._setMobSwitchHidden(isHidden);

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
          window.dispatchEvent(new CustomEvent("mobGadgetsVisibility", { detail: { hidden: isHidden } }));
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

Object.assign(window, {
  loadExternalScriptOnce, getReactionsDb, getReactionsDbAsync, resetReactionsDbSafely,
  _reactionsMemCache, loadReactionsSs, fetchPostReactionsLite, observeBodyResize,
  scheduleBelowFold, onGlobalScrollState, enqueueWidgetBoot, observeNearStable,
  _isLowMemMedia, optimizePostImg, parseYtEmbedUrl, buildLiteYtInnerHtml,
  buildLiteYtBoxHtml, upgradeYoutubeIframes, wrapPostTables, guardPostDropCap,
  tagEmojiListItems, pauseYtIframe, unmountYoutubeBoxes, runAfterLibCss, runAfterIntro
});
Object.defineProperties(window, {
  _isPageScrollingNow: { get: () => _isPageScrollingNow, configurable: true },
  _fastScrollingUntil: { get: () => _fastScrollingUntil, configurable: true }
});

window._markHeroSettled = () => {
  if (window._heroSettled) return;
  window._heroSettled = true;
  window.dispatchEvent(new Event("dimperHeroSettled"));
};

;(() => {
  "use strict";
  if ("IntersectionObserver" in window) {
    scheduleBelowFold(() => {
      const targets = document.querySelectorAll("#unique-top-ticker-outer, #recent-slider, .jukebox-container, .glass-bell-tracker, #school-alert-bar");
      if (!targets.length) return;
      const obs = new IntersectionObserver((entries) => {
        entries.forEach(entry => entry.target.classList.toggle("offscreen-paused", !entry.isIntersecting));
      }, { rootMargin: "150px 0px" });
      targets.forEach(el => obs.observe(el));
    });
  }

 const CDN1 = "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/";
  const CDN2 = "https://fastly.jsdelivr.net/gh/valantish-sys/pieria-map@main/";
  const ver = Object.assign({ articles: 1, gadgets: 1, ondemand: 1, pc: 1 }, window._DP_VER || {});
  const inflight = {};
  const preloaded = {};

  const preload = (name) => {
    if (preloaded[name] || inflight[name] || window._isNavLeaving?.()) return;
    preloaded[name] = true;
    const href = CDN1 + `${name}${ver[name]}.min.js`;
    if (document.head && !document.head.querySelector(`link[rel="preload"][href="${href}"]`)) {
      const l = document.createElement("link");
      l.rel = "preload";
      l.as = "script";
      l.href = href;
      document.head.appendChild(l);
    }
  };

  const load = (name) => {
    if (inflight[name]) return inflight[name];
    const file = `${name}${ver[name]}.min.js`;
    inflight[name] = loadExternalScriptOnce(CDN1 + file)
      .then(ok => (ok ? true : loadExternalScriptOnce(CDN2 + file)))
      .then(ok => { if (!ok) delete inflight[name]; return ok; });
    return inflight[name];
  };

  // Ασφαλείς γέφυρες για inline onclick/onchange σε πολύ αργό δίκτυο κινητού πριν φτάσει το chunk
  const stubArt = (fnName) => {
    if (window[fnName]) return;
    const stub = (...args) => load("articles").then(() => { if (window[fnName] !== stub) window[fnName]?.(...args); });
    window[fnName] = stub;
  };
["checkUploadLimit", "showMorePhotos", "changeTheme", "openAlbumThemePicker", "returnToCurrentAlbum"].forEach(stubArt);
  if (!window.uploadImage) {
    const upStub = (ev) => {
      const files = ev?.target?.files ? Array.from(ev.target.files) : [];
      if (files.length) load("articles").then(() => { if (window.uploadImage !== upStub) window.uploadImage?.({ target: { files } }); });
    };
    window.uploadImage = upStub;
  }
  ["toggleMissionMobile", "toggleMissionPC"].forEach(fnName => {
    if (window[fnName]) return;
    const stub = (ev) => load("gadgets").then(() => { if (window[fnName] !== stub) window[fnName]?.(ev); });
    window[fnName] = stub;
  });

  window.addEventListener("mobGadgetsVisibility", (e) => {
    load(e.detail?.hidden ? "articles" : "gadgets");
  });

  const bootChunks = () => {
    const p = window.location.pathname || "/";
    if (document.getElementById("premium-lib-container") || p === "/p/blog-page_22.html") {
      document.getElementById("lib-toggle-site-mode")?.addEventListener("click", () => {
        load("articles");
        if (document.getElementById("cal-archive-widget") || document.getElementById("smart-hub2")) load("pc");
        if (document.getElementById("eortologio-widget-box")) load("gadgets");
      }, { once: true });
      return;
    }

const isHome = (p === "/" || p === "");
    const isHeavyApp = /^\/p\/(?:blog-page_(?:01|93|597)|body-margin-0-background-color-000|pschcampusroot-pschcampusroot-box)\.html$/i.test(p);
    const hasMobHome = Boolean(document.getElementById("eortologio-widget-box-mobile"));
    let switchHidden = document.body?.classList.contains("mob-gadgets-hidden");
    if (!switchHidden) {
      switchHidden = Boolean(window._isMobSwitchHidden?.());
    }

    const needArticlesNow = (!isHome && !isHeavyApp) || (hasMobHome && switchHidden) || /^#(?:fb-post-|school-album\b)/i.test(window.location.hash);
    const hasSidebarGadgets = Boolean(document.getElementById("eortologio-widget-box"));
    const needMobGadgets = isHome && !hasSidebarGadgets && (hasMobHome ? !switchHidden : Boolean(document.getElementById("bellTracker")));

    if (needArticlesNow) {
      load("articles");
    } else if (isHeavyApp) {
      const queueLate = () => {
        const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 800));
        idle(() => load("articles"), { timeout: 2200 });
      };
      if (document.readyState === "complete") queueLate();
      else window.addEventListener("load", queueLate, { once: true });
    }

   if (hasSidebarGadgets) {
      load("gadgets");
      if (!needArticlesNow && !isHeavyApp) {
        runAfterIntro(() => {
          const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 200));
          idle(() => load("articles"), { timeout: 900 });
        });
      }
    } else if ((!needArticlesNow && !isHeavyApp) || needMobGadgets) {
      runAfterIntro(() => {
        let started = false;
        const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 250));
        const cleanup = () => {
          window.removeEventListener("scroll", startUrgent);
          window.removeEventListener("touchmove", startUrgent);
          window.removeEventListener("wheel", startUrgent);
          window.removeEventListener("dimperHeroSettled", startCalm);
          clearTimeout(safetyTimer);
        };
   function startUrgent() {
          if (started) return;
          started = true;
          cleanup();
          if (needMobGadgets) preload("gadgets");
          load("articles").finally(() => {
            if (needMobGadgets && !window._isNavLeaving?.()) {
              setTimeout(() => idle(() => load("gadgets"), { timeout: 550 }), 90);
            }
          });
        }
        function startCalm() {
          if (started) return;
          started = true;
          cleanup();
          idle(() => {
            if (needMobGadgets) preload("gadgets");
            load("articles").finally(() => {
              if (needMobGadgets) idle(() => load("gadgets"), { timeout: 1400 });
            });
          }, { timeout: 900 });
        }
        window.addEventListener("scroll", startUrgent, { once: true, passive: true });
        window.addEventListener("touchmove", startUrgent, { once: true, passive: true });
        window.addEventListener("wheel", startUrgent, { once: true, passive: true });
        const safetyTimer = setTimeout(startCalm, 1400);
        if (window._heroSettled || !document.getElementById("recent-slider")) startCalm();
        else window.addEventListener("dimperHeroSettled", startCalm, { once: true });
      });
    }

    if (document.getElementById("cal-archive-widget") || document.getElementById("smart-hub2") || (!document.body?.classList.contains("mobile") && window.innerWidth > 768 && window.matchMedia?.("(hover: hover) and (pointer: fine)").matches)) {
      const idlePc = window.requestIdleCallback || ((cb) => setTimeout(cb, 600));
      idlePc(() => load("pc"), { timeout: 1500 });
    }
  };

  window._DP = { load };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootChunks, { once: true });
  else bootChunks();
})();

// ΒΟΗΘΟΣ AI ΣΕ ΔΙΟΙΚΗΤΙΚΕΣ ΣΕΛΙΔΕΣ ΓΟΝΕΩΝ, ΕΔΥ & 404 (0.000 CLS πριν το 1ο Paint + Πλήρης κάλυψη Tidio)
;(() => {
  "use strict";

  const isTidioAlive = () => Boolean(
    window.tidioChatApi ||
    document.body?.classList.contains("tidio-chat-open") ||
    document.getElementById("tidio-chat")
  );

  let aiWatchBusy = false;
  const notifyAiBlocked = () => {
    if (window._isNavLeaving?.() || isTidioAlive()) return;
    window.toggleSpeedDial?.(true);
    window._showSchoolToast?.(
      '🛡️ <strong>Ο Βοηθός AI μπλοκαρίστηκε</strong> από φίλτρο διαφημίσεων ή DNS (Adblock / NextDNS).<br>📞 Καλέστε στο <a href="tel:+302351024911">23510 24911</a> ή στείλτε στο <a href="mailto:mail@dim-perist.pie.sch.gr">mail@dim-perist.pie.sch.gr</a>',
      "warn",
      8500
    );
    window.dispatchEvent(new CustomEvent("dimperAiBlocked"));
  };

  const watchAiAttempt = (aiFab) => {
    if (aiWatchBusy || isTidioAlive()) return;
    aiWatchBusy = true;
    let obs = null, probeTimer = null, verifyTimer = null, maxTimer = null;

    const cleanup = () => {
      if (!aiWatchBusy) return;
      aiWatchBusy = false;
      obs?.disconnect();
      clearTimeout(probeTimer);
      clearTimeout(verifyTimer);
      clearTimeout(maxTimer);
      document.removeEventListener("tidioChat-ready", onReady);
    };
    const onReady = () => cleanup();
    const finishAndCheck = (delayMs) => {
      clearTimeout(verifyTimer);
      verifyTimer = setTimeout(() => {
        const blocked = !isTidioAlive();
        if (blocked && aiFab) aiFab.classList.remove("is-loading");
        cleanup();
        if (blocked) notifyAiBlocked();
      }, delayMs);
    };

    document.addEventListener("tidioChat-ready", onReady, { once: true });
    window._onPageExit?.(cleanup);

    const hasTidioIframeBoot = () => Boolean(document.querySelector("iframe#tidio-chat-code"));

    if (aiFab && "MutationObserver" in window) {
      obs = new MutationObserver(() => {
        if (!aiFab.classList.contains("is-loading")) {
          finishAndCheck(hasTidioIframeBoot() ? 2800 : 350);
        }
      });
      setTimeout(() => {
        if (aiWatchBusy && aiFab) obs.observe(aiFab, { attributes: true, attributeFilter: ["class"] });
      }, 0);
    }

    probeTimer = setTimeout(() => {
      if (aiWatchBusy && !aiFab?.classList.contains("is-loading") && !isTidioAlive()) {
        finishAndCheck(hasTidioIframeBoot() ? 2500 : 0);
      }
    }, 650);
    maxTimer = setTimeout(() => {
      if (aiWatchBusy) finishAndCheck(0);
    }, 7200);
  };

  let aiBackHooked = false;
  let aiBackArmed = false;
  const isMobileAiEnv = () => Boolean(
    window.innerWidth <= 820 || window.matchMedia?.("(pointer: coarse)").matches
  );

  const armAiBackGuard = () => {
    if (aiBackArmed || !isMobileAiEnv()) return;
    aiBackArmed = true;
    window._modalBackGuard?.open("tidio-ai", () => {
      aiBackArmed = false;
      if (document.activeElement?.tagName === "IFRAME") {
        try { document.activeElement.blur(); } catch (e) {}
      }
      try { window.tidioChatApi?.close?.(); } catch (e) {}
      setTimeout(() => {
        if (!aiBackArmed) document.body?.classList.remove("tidio-chat-open");
      }, 0);
    });
  };

  const disarmAiBackGuard = () => {
    if (!aiBackArmed) return;
    aiBackArmed = false;
    window._modalBackGuard?.close("tidio-ai");
  };

  const hookTidioBackEvents = () => {
    if (aiBackHooked) return;
    const api = window.tidioChatApi;
    if (!api || typeof api.on !== "function") return;
    aiBackHooked = true;

    api.on("open", armAiBackGuard);
    api.on("close", disarmAiBackGuard);
    document.addEventListener("tidioChat-open", armAiBackGuard);
    document.addEventListener("tidioChat-close", disarmAiBackGuard);

    if (document.body && "MutationObserver" in window) {
      let wasOpen = document.body.classList.contains("tidio-chat-open");
      new MutationObserver(() => {
        const nowOpen = document.body.classList.contains("tidio-chat-open");
        if (nowOpen === wasOpen) return;
        wasOpen = nowOpen;
        if (nowOpen) armAiBackGuard();
        else disarmAiBackGuard();
      }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
      if (wasOpen) armAiBackGuard();
    } else if (document.body?.classList.contains("tidio-chat-open")) {
      armAiBackGuard();
    }
  };

  if (window.tidioChatApi) hookTidioBackEvents();
  else document.addEventListener("tidioChat-ready", hookTidioBackEvents, { once: true });

  const bindGlobalAiGuard = () => {
    const aiFab = document.getElementById("ai-fab-mob");
    if (!aiFab || aiFab.dataset.aiGuardBound) return;
    aiFab.dataset.aiGuardBound = "1";
    aiFab.addEventListener("click", () => watchAiAttempt(aiFab));
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindGlobalAiGuard, { once: true });
  } else {
    bindGlobalAiGuard();
  }

  const rawPath = window.location.pathname || "/";
  if (rawPath === "/" || rawPath === "") return;
 const pageMatch = /^\/p\/blog-page_(25|26|27|42|80|81|90)\.html\/?$/i.exec(rawPath);
  if (!pageMatch && document.readyState !== "loading" && !document.getElementsByClassName("school-404-card")[0]) return;

  const mount = () => {
    if (document.getElementById("ai-page-helper-wrap")) return;

    const pageId = pageMatch ? pageMatch[1] : "";
    const card404 = !pageId ? document.getElementsByClassName("school-404-card")[0] : null;
    if (!pageId && !card404) return;

    const postBody = pageId ? document.querySelector("#Blog1 .post-body, #Blog1 .entry-content") : null;
    if (pageId && !postBody) return;

    let cfg;
    switch (pageId) {
      case "27":
        cfg = { pos: "top", badge: "🤖 Βοηθός AI · Εγγραφές", title: "Απορία για τα δικαιολογητικά ή τη διαδικασία εγγραφής;", sub: "Ρωτήστε στα Ελληνικά για πιστοποιητικά, ΑΔΥΜ, προθεσμίες ή όρια σχολείου." };
        break;
      case "80":
        cfg = { pos: "bottom", badge: "🤖 Βοηθός AI · Ωράριο", title: "Ερώτηση για την Πρωινή Ζώνη, το Σχόλασμα ή το Ολοήμερο;", sub: "Πάρτε άμεση απάντηση για ώρες προσέλευσης, αποχώρησης και λειτουργίας." };
        break;
      case "42":
        cfg = { pos: "top", badge: "🤖 Βοηθός AI · Έντυπα", title: "Δεν είστε σίγουροι ποιο έντυπο ή αίτηση χρειάζεστε;", sub: "Γράψτε τι θέλετε να κάνετε και ο Βοηθός AI θα σας κατευθύνει αμέσως." };
        break;
    case "25":
        cfg = { pos: "top", badge: "🤖 Βοηθός AI · Κανονισμός", title: "Ψάχνετε κάτι συγκεκριμένο στον Κανονισμό Λειτουργίας;", sub: "Ρωτήστε απευθείας χωρίς να χρειαστεί να διαβάσετε ολόκληρο το κείμενο." };
        break;
      case "26":
        cfg = { pos: "bottom", badge: "🤖 Βοηθός AI · Ασφάλεια", title: "Απορία για την εκκένωση ή την παραλαβή μαθητών σε έκτακτη ανάγκη;", sub: "Ρωτήστε τον ψηφιακό βοηθό μας για τους χώρους καταφυγής και τις οδηγίες γονέων." };
        break;
      case "90":
        cfg = { pos: "bottom", badge: "🤖 Βοηθός AI Σχολείου · 24/7", title: "Θέλετε άμεση απάντηση χωρίς αναμονή;", sub: "Ρωτήστε τον ψηφιακό βοηθό μας για κάθε πρακτικό θέμα του σχολείου." };
        break;
      case "81": {
        const walker = document.createTreeWalker(postBody, 4);
        let node, chars = 0, isLong = false;
        while ((node = walker.nextNode())) {
          const val = node.nodeValue;
          for (let i = 0, l = val.length; i < l; i++) {
            if (val.charCodeAt(i) > 32 && ++chars > 650) { isLong = true; break; }
          }
          if (isLong) break;
        }
        cfg = { pos: isLong ? "top" : "bottom", badge: "🤖 Βοηθός AI · ΕΔΥ Σχολείου", title: "Έχετε απορία για την ΕΔΥ ή πώς κλείνετε συνάντηση;", sub: "Ρωτήστε για τις ημέρες παρουσίας και τη διαδικασία επικοινωνίας γονέων." };
        break;
      }
      default:
        cfg = { pos: "404", badge: "🤖 Βοηθός AI Σχολείου · 24/7", title: "Δεν βρίσκετε τη σελίδα ή το έντυπο που ψάχνατε;", sub: "Γράψτε τι αναζητάτε στον Βοηθό AI για να σας καθοδηγήσει αμέσως." };
    }

    let isClosedNow = false;
    let checkOfficeClosed = null;

    if (pageId === "90") {
      checkOfficeClosed = () => {
        const nowMs = Date.now();
        const uYear = new Date(nowMs).getUTCFullYear();
        const dstStart = Date.UTC(uYear, 2, 31 - new Date(Date.UTC(uYear, 2, 31)).getUTCDay(), 1);
        const dstEnd = Date.UTC(uYear, 9, 31 - new Date(Date.UTC(uYear, 9, 31)).getUTCDay(), 1);
        const gr = new Date(nowMs + (nowMs >= dstStart && nowMs < dstEnd ? 10800000 : 7200000));

        const dow = gr.getUTCDay();
        const mins = gr.getUTCHours() * 60 + gr.getUTCMinutes();
        if (dow === 0 || dow === 6 || mins < 480 || mins >= 960) return true;

        const m = gr.getUTCMonth() + 1;
        const d = gr.getUTCDate();
        if (m === 7 || m === 8 || (m === 12 && d >= 24) || (m === 1 && d <= 7)) return true;
        if ((m === 10 && d === 28) || (m === 3 && d === 25) || (m === 5 && d === 1) || (m === 11 && d === 25) || (m === 12 && d === 18)) return true;

        const y = gr.getUTCFullYear();
        const ed = (19 * (y % 19) + 15) % 30;
        const ee = (2 * (y % 4) + 4 * (y % 7) + 6 * ed + 6) % 7;
        const diff = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 2, 35 + ed + ee)) / 86400000);
        return (diff >= -8 && diff <= 7) || diff === -48 || diff === 50;
      };
      isClosedNow = checkOfficeClosed();
    }

    const getCopy = (closed) => closed
      ? { badge: "🌙 Εκτός Ωραρίου Τηλεφώνου · 24/7", title: "Το σχολείο είναι κλειστό αυτή την ώρα — ρωτήστε μας εδώ!", sub: "Ο Βοηθός AI απαντά αμέσως όλο το 24ωρο σε απορίες γονέων." }
      : cfg;

    const defaultCta = window.matchMedia?.("(max-width: 640px)").matches ? "💬 Ρωτήστε τον Βοηθό AI ↗" : "Ρωτήστε ↗";
    const initCopy = getCopy(isClosedNow);

    const wrap = document.createElement("aside");
    wrap.id = "ai-page-helper-wrap";
    wrap.className = `ai-page-helper-wrap is-${cfg.pos}`;
    wrap.setAttribute("aria-label", "Ψηφιακός Βοηθός Σχολείου");
    wrap.setAttribute("data-no-preview", "true");

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = isClosedNow ? "ai-page-helper is-after-hours" : "ai-page-helper";
    btn.innerHTML =
      `<span class="aph-main">` +
        `<span class="aph-orb" aria-hidden="true">` +
          `<span class="aph-dot"></span>` +
          `<svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-3 11H7c-.55 0-1-.45-1-1s.45-1 1-1h10c.55 0 1 .45 1 1s-.45 1-1 1zm0-3H7c-.55 0-1-.45-1-1s.45-1 1-1h10c.55 0 1 .45 1 1s-.45 1-1 1zm0-3H7c-.55 0-1-.45-1-1s.45-1 1-1h10c.55 0 1 .45 1 1s-.45 1-1 1z"/></svg>` +
        `</span>` +
        `<span class="aph-copy">` +
          `<span class="aph-badge">${initCopy.badge}</span>` +
          `<span class="aph-title">${initCopy.title}</span>` +
          `<span class="aph-sub">${initCopy.sub}</span>` +
        `</span>` +
      `</span>` +
      `<span class="aph-cta">${defaultCta}</span>`;

    if (checkOfficeClosed) {
      const syncHours = () => {
        if (document.hidden) return;
        const nextClosed = checkOfficeClosed();
        if (nextClosed === isClosedNow) return;
        isClosedNow = nextClosed;
        const c = getCopy(nextClosed);
        btn.classList.toggle("is-after-hours", nextClosed);
        btn.querySelector(".aph-badge").textContent = c.badge;
        btn.querySelector(".aph-title").textContent = c.title;
        btn.querySelector(".aph-sub").textContent = c.sub;
      };
      document.addEventListener("visibilitychange", syncHours);
      window.addEventListener("pageshow", (e) => { if (e.persisted) syncHours(); });
    }

    btn.addEventListener("click", () => {
      if (btn.classList.contains("is-loading")) return;
      if (navigator.vibrate) navigator.vibrate(12);

      document.getElementById("a11y-menu")?.classList.remove("is-open");
      document.getElementById("search-pop")?.classList.remove("is-open");
      document.getElementById("smart-toc-panel")?.classList.remove("is-open");
      document.getElementById("smart-toc-wrapper")?.classList.remove("is-open");
    document.getElementById("lib-options")?.classList.remove("show");
      document.getElementById("parents-options")?.classList.remove("show");
      document.getElementById("contact-options")?.classList.remove("show");
      document.getElementById("share-options")?.classList.remove("show");
      window.toggleSpeedDial?.(true);

      if (document.body.classList.contains("tidio-chat-open")) {
        window.tidioChatApi?.open?.();
        return;
      }

      const aiFab = document.getElementById("ai-fab-mob");
      if (aiFab?.classList.contains("is-loading")) return;

      if (aiFab) {
        aiFab.click();
      } else if (window.tidioChatApi?.open) {
        document.body.classList.add("tidio-chat-open");
        window.tidioChatApi.show?.();
        window.tidioChatApi.open();
        return;
      } else {
        watchAiAttempt(null);
      }

      if (isTidioAlive()) return;

      const ctaEl = btn.lastElementChild;
      btn.classList.add("is-loading");
      btn.setAttribute("aria-busy", "true");
      if (ctaEl) ctaEl.textContent = "Ανοίγει... ⏳";

      let safetyTimer = null;
      const finishCard = (blocked) => {
        if (!btn.classList.contains("is-loading")) return;
        clearTimeout(safetyTimer);
        document.removeEventListener("tidioChat-ready", onCardReady);
        window.removeEventListener("dimperAiBlocked", onCardBlocked);
        btn.classList.remove("is-loading");
        btn.setAttribute("aria-busy", "false");
        if (blocked) {
          btn.querySelector(".aph-badge").textContent = "🛡️ Μπλοκαρίστηκε από Adblock / DNS";
          btn.querySelector(".aph-sub").textContent = "Απενεργοποιήστε το φίλτρο διαφημίσεων για τον Βοηθό AI ή καλέστε στο 23510 24911.";
          if (ctaEl) ctaEl.textContent = "Δοκιμή ξανά ↻";
        } else {
          const c = getCopy(isClosedNow);
          btn.querySelector(".aph-badge").textContent = c.badge;
          btn.querySelector(".aph-sub").textContent = c.sub;
          if (ctaEl) ctaEl.textContent = defaultCta;
        }
      };
      const onCardReady = () => finishCard(false);
      const onCardBlocked = () => finishCard(true);

      document.addEventListener("tidioChat-ready", onCardReady, { once: true });
      window.addEventListener("dimperAiBlocked", onCardBlocked, { once: true });
      window._onPageExit?.(() => finishCard(false));
      safetyTimer = setTimeout(() => finishCard(!isTidioAlive()), 7500);
    });

    wrap.appendChild(btn);

    if (cfg.pos === "404" && card404) {
      card404.after(wrap);
    } else if (cfg.pos === "top" && postBody.parentNode) {
      postBody.parentNode.insertBefore(wrap, postBody);
    } else {
      postBody.after(wrap);
    }
  };

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  } else {
    mount();
  }
})();

// === CINEMA MODAL 16:9: 3D ΑΙΘΟΥΣΑ ΒΙΒΛΙΟΘΗΚΗΣ (ON-DEMAND · 0-BLUR · SAME-ORIGIN SYNC) ===
;(() => {
  "use strict";
  const VTOUR_PATH = "/p/body-margin-0-background-color-000.html";
  const VTOUR_DEFAULT_DRIVE_ID = "1Wfzo-g0OVB5uM8BWsSuJ-Opm0os_CK5I";
  let vtDriveId = VTOUR_DEFAULT_DRIVE_ID;
  let vtImgCustomSrc = "";
  let vtStops = [
    {
      shortLabel: "Α-Β",
      fullTitle: "Α-Β Τάξη",
      walkText: "Πάμε στα ράφια της Α και Β τάξης - πρώτες ιστορίες και εικονογραφημένα βιβλία!",
      left: "92%",
      top: "51%",
      edgeRight: true,
      videoId: "1CfFa9325Uc",
      bookUrl: "https://online.fliphtml5.com/wxvpyi/vgyn/",
      duration: 9300
    },
    {
      shortLabel: "Γ-Δ",
      fullTitle: "Γ-Δ Τάξη",
      walkText: "Προχωράμε στα ράφια της Γ και Δ τάξης - παραμύθια, περιπέτειες και γνώσεις!",
      left: "67%",
      top: "34%",
      edgeRight: false,
      videoId: "uLGQINjyjhk",
      bookUrl: "https://online.fliphtml5.com/wxvpyi/ukao/",
      duration: 9300
    },
    {
      shortLabel: "Ε-ΣΤ",
      fullTitle: "Ε-ΣΤ Τάξη",
      walkText: "Φτάνουμε στα ράφια της Ε και ΣΤ τάξης - ιστορίες και λογοτεχνία για τα μεγαλύτερα παιδιά!",
      left: "42%",
      top: "34%",
      edgeRight: false,
      videoId: "17Q-7sjING0",
      bookUrl: "https://online.fliphtml5.com/wxvpyi/buqc/",
      duration: 7400
    }
  ];

  let vtVisited = vtStops.map(() => false);
  let vtCurIdx = 0;
  let vtCongratsDismissed = false;
  let vtSoundOn = true;
  let vtAudioCtx = null;
  let vtStepToggle = false;
  let vtMainTimer = 0;
  let vtSafetyTimer = 0;
  let vtRevealTimer = 0;
  let vtCleanupTimer = 0;
  let vtPollInterval = 0;
  let vtStepInterval = 0;
  let vtSessionId = 0;
  let vtBookOpened = false;
  let vtMatchedBook = null;
  let vtBooksList = [];
  let vtBooksRequested = false;
  let vtSyncedOnce = false;
  let vtStyleInjected = false;
  let vtPreconnected = false;
  let vtPrevOverflow = "";

  const escVt = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeHttpUrl = (u) => {
    const s = String(u || "").trim();
    if (/^\/\//.test(s)) return "https:" + s;
    return /^https?:\/\//i.test(s) ? s.replace(/^http:\/\//i, "https://") : "#";
  };
  const toFlipEmbedUrl = (u) => safeHttpUrl(u).replace(
    /^https:\/\/(?:www\.)?fliphtml5\.com\/([^/?#]+)\/([^/?#]+)(?:\/|$)/i,
    "https://online.fliphtml5.com/$1/$2/"
  );
  const normFlipKey = (u) => toFlipEmbedUrl(u)
    .replace(/[#?].*$/, "")
    .replace(/\/index\.html?$/i, "")
    .replace(/\/+$/, "")
    .toLowerCase();

  const safeLsArr = (key) => {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  };
  const addLibHistory = (bookUrl) => {
    if (!bookUrl) return;
    const arr = safeLsArr("lib-history").filter(u => u !== bookUrl);
    arr.unshift(bookUrl);
    if (arr.length > 5) arr.length = 5;
    try { localStorage.setItem("lib-history", JSON.stringify(arr)); } catch (e) {}
  };
  const isLibRead = (bookUrl) => Boolean(bookUrl && safeLsArr("lib-read").includes(bookUrl));
  const toggleLibRead = (bookUrl) => {
    if (!bookUrl) return false;
    let arr = safeLsArr("lib-read");
    const wasOn = arr.includes(bookUrl);
    if (wasOn) arr = arr.filter(u => u !== bookUrl);
    else arr.push(bookUrl);
    try { localStorage.setItem("lib-read", JSON.stringify(arr)); } catch (e) {}
    const magicNum = document.getElementById("magic-read-num");
    if (magicNum) magicNum.textContent = String(arr.length);
    try {
      window.dispatchEvent(new CustomEvent("dimperLibSync", { detail: { bookUrl, isRead: !wasOn } }));
      window.dispatchEvent(new Event("storage"));
    } catch (e) {}
    return !wasOn;
  };
  const findLibBook = (rawUrl) => {
    const target = normFlipKey(rawUrl);
    if (!target || !vtBooksList.length) return null;
    for (let i = 0; i < vtBooksList.length; i++) {
      const b = vtBooksList[i];
      if (b && b.book_url && normFlipKey(b.book_url) === target) return b;
    }
    return null;
  };

  const preconnectVtOrigins = () => {
    if (vtPreconnected) return;
    vtPreconnected = true;
    ["https://www.youtube.com", "https://online.fliphtml5.com", "https://static.fliphtml5.com"].forEach(orig => {
      const l = document.createElement("link");
      l.rel = "preconnect";
      l.href = orig;
      document.head.appendChild(l);
    });
  };

  const injectVtStyles = () => {
    if (vtStyleInjected || document.getElementById("svt-style")) { vtStyleInjected = true; return; }
    vtStyleInjected = true;
    const st = document.createElement("style");
    st.id = "svt-style";
    st.textContent = `
      body.vtour-open #mobile-speed-dial,
      body.vtour-open #smart-toc-wrapper,
      body.vtour-open #juke-floating-pill,
      body.vtour-open .toTopBtn,
      body.vtour-open #lib-back-to-top { opacity: 0 !important; pointer-events: none !important; }
      .svt-ov {
        position: fixed; inset: 0; z-index: 2147483645;
        background-color: rgba(9, 13, 22, 0.88);
        display: flex; align-items: center; justify-content: center;
        padding: 16px; box-sizing: border-box;
        font-family: 'Inter', system-ui, -apple-system, sans-serif;
        user-select: none; -webkit-tap-highlight-color: transparent;
        overscroll-behavior: contain; contain: strict;
      }
      .svt-card {
        position: relative;
        width: min(1160px, calc(100vw - 32px), calc((100dvh - 86px) * 16 / 9));
        background-color: #111318; border: 1.5px solid #2d3748;
        border-radius: 18px; overflow: clip;
        display: flex; flex-direction: column;
        box-sizing: border-box; contain: layout style paint;
      }
      @media (min-width: 769px) {
        .svt-card.is-reading {
          width: min(1220px, calc(100vw - 32px));
          height: min(88dvh, 860px);
        }
      }
      .svt-card:fullscreen, .svt-card:-webkit-full-screen {
        width: 100vw !important; height: 100vh !important; max-width: none !important;
        border: 0 !important; border-radius: 0 !important; background-color: #000 !important;
      }
      .svt-topbar {
        flex: 0 0 auto; min-height: 46px; padding: 6px 12px;
        background-color: #161922; border-bottom: 1px solid #283040; color: #f8fafc;
        display: flex; align-items: center; justify-content: space-between; gap: 8px; z-index: 35;
      }
      .svt-top-left { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 8px; }
      .svt-badge {
        flex-shrink: 0; padding: 3px 9px; border-radius: 999px;
        background-color: #ffbe0b; color: #111315; font-size: 11.5px; font-weight: 900; white-space: nowrap;
      }
      .svt-top-title {
        min-width: 0; font-size: 13.5px; font-weight: 800; color: #f1f5f9;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .svt-prog {
        flex-shrink: 0; padding: 2px 9px; border-radius: 999px;
        background-color: #262c3a; color: #e2e8f0; font-size: 11px; font-weight: 800; white-space: nowrap;
      }
      .svt-top-acts { flex: 0 0 auto; display: flex; align-items: center; gap: 6px; }
      .svt-btn {
        appearance: none; -webkit-appearance: none; height: 32px; padding: 0 11px;
        border-radius: 999px; border: 1px solid #3b4458; background-color: #222735;
        color: #f8fafc !important; text-decoration: none !important;
        font-family: inherit; font-size: 12px; font-weight: 800; line-height: 1;
        cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
        gap: 5px; white-space: nowrap; box-sizing: border-box;
      }
      .svt-btn[hidden], .svt-loader[hidden], .svt-caption[hidden], .svt-complete[hidden], .svt-welcome[hidden], .svt-prog[hidden] {
        display: none !important;
      }
      .svt-btn.is-ico { width: 32px; padding: 0; font-size: 14px; }
      .svt-btn.is-gold { background-color: #ffbe0b; border-color: #ffbe0b; color: #111315 !important; }
      .svt-btn.is-done-btn { background-color: #172554; border-color: #0284c7; color: #e0f2fe !important; }
      .svt-btn.is-done-btn.is-done { background-color: #059669; border-color: #10b981; color: #ffffff !important; }
      .svt-btn.is-back { background-color: #334155; border-color: #475569; }
      .svt-btn.is-close { width: 32px; padding: 0; background-color: #dc2626; border-color: #ef4444; font-size: 14px; }
      .svt-stage {
        position: relative; width: 100%; aspect-ratio: 16 / 9;
        background-color: #000000; overflow: clip;
      }
      .svt-card.is-reading .svt-stage { flex: 1 1 auto; height: auto; aspect-ratio: auto; }
      .svt-card:fullscreen:not(.is-reading) .svt-stage,
      .svt-card:-webkit-full-screen:not(.is-reading) .svt-stage {
        width: min(100vw, calc((100vh - 46px) * 16 / 9));
        height: min(calc(100vh - 46px), calc(100vw * 9 / 16));
        aspect-ratio: auto; margin: auto;
      }
      #svt-main-image { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
      .svt-yt-wrap {
        position: absolute; inset: 0; z-index: 5; opacity: 0; pointer-events: none;
        background-color: #000000; transition: opacity 0.3s ease;
      }
      .svt-yt-wrap.is-visible { opacity: 1; }
      .svt-yt-frame { width: 100%; height: 100%; border: 0; pointer-events: none; display: block; }
      .svt-loader {
        position: absolute; inset: 0; z-index: 6; display: flex; align-items: center; justify-content: center;
        gap: 9px; background-color: rgba(11, 15, 25, 0.56); color: #ffffff; font-size: 13px; font-weight: 700;
      }
      .svt-spinner {
        width: 20px; height: 20px; border: 3px solid rgba(255, 255, 255, 0.28);
        border-top-color: #ffbe0b; border-radius: 50%; animation: svtSpin 0.8s linear infinite;
      }
      @keyframes svtSpin { to { transform: rotate(360deg); } }
      .svt-hotspots { position: absolute; inset: 0; z-index: 10; transition: opacity 0.2s ease; }
      .svt-hotspots.is-hidden { opacity: 0; pointer-events: none; }
      .svt-pin {
        appearance: none; -webkit-appearance: none; position: absolute;
        width: clamp(26px, 2.8vw, 38px); height: clamp(26px, 2.8vw, 38px);
        padding: 0; margin: 0; background: transparent; border: 0; cursor: pointer;
      }
      .svt-pin-dot {
        position: relative; display: flex; align-items: center; justify-content: center;
        width: 100%; height: 100%; border-radius: 50%;
        background-color: #e63946; border: 2px solid #ffffff; color: #ffffff;
        font-size: clamp(11px, 1.1vw, 14px); font-weight: 900; box-sizing: border-box;
      }
      .svt-pin-dot::before {
        content: ""; position: absolute; inset: -3px; border-radius: 50%;
        border: 2px solid rgba(255, 255, 255, 0.85); opacity: 0;
        animation: svtRing 2.2s ease-out infinite; pointer-events: none;
      }
      .svt-card.is-busy .svt-pin-dot::before,
      html.a11y-no-animations .svt-pin-dot::before { animation: none !important; }
      @keyframes svtRing {
        0% { transform: scale(0.95); opacity: 0.85; }
        80%, 100% { transform: scale(1.55); opacity: 0; }
      }
      .svt-pin.is-visited .svt-pin-dot { background-color: #16a34a; }
      .svt-pin-tag {
        position: absolute; top: calc(100% + 5px); left: 50%; transform: translateX(-50%);
        background-color: #12151c; color: #ffffff; padding: 2px 8px; border-radius: 6px;
        border: 1px solid rgba(255, 255, 255, 0.28); font-size: clamp(10px, 1vw, 12px);
        font-weight: 800; white-space: nowrap; pointer-events: none;
      }
      .svt-pin.is-edge-right .svt-pin-tag { left: auto; right: 0; transform: none; }
      .svt-welcome {
        position: absolute; left: 12px; right: 12px; bottom: 12px; z-index: 12;
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        padding: 8px 14px; background-color: #14171f; border: 1px solid rgba(255, 255, 255, 0.18);
        border-radius: 11px; color: #f3f4f6;
      }
      .svt-welcome-txt { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; font-size: 12.5px; line-height: 1.3; }
      .svt-welcome-ttl { font-weight: 800; color: #ffbe0b; }
      .svt-welcome-sub { font-weight: 600; color: #e2e8f0; }
      .svt-tour-btn {
        appearance: none; -webkit-appearance: none; flex-shrink: 0;
        padding: 7px 14px; border-radius: 999px; border: 0;
        background-color: #ffbe0b; color: #111315; font-family: inherit;
        font-size: 12px; font-weight: 900; cursor: pointer;
      }
      .svt-caption {
        position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%);
        z-index: 15; max-width: 92%; padding: 7px 15px; border-radius: 999px;
        background-color: #11141b; border: 1px solid rgba(255, 255, 255, 0.22);
        color: #ffffff; font-size: clamp(11.5px, 1.25vw, 13.5px); font-weight: 700;
        text-align: center; pointer-events: none;
      }
      .svt-caption strong { color: #ffbe0b; margin-right: 4px; }
  .svt-complete {
        position: absolute; top: 58px; left: 12px; z-index: 16;
        display: flex; align-items: center; gap: 10px;
        max-width: min(520px, calc(100% - 24px)); padding: 8px 12px; border-radius: 12px;
        background-color: #166534; border: 1px solid rgba(255, 255, 255, 0.3);
        color: #ffffff; font-size: 12px; font-weight: 700; line-height: 1.35;
      }
      .svt-complete-body {
        display: flex; flex-wrap: wrap; align-items: center; gap: 7px 10px;
        flex: 1 1 auto; min-width: 0;
      }
      .svt-complete-cta {
        flex-shrink: 0; display: inline-flex; align-items: center; gap: 5px;
        padding: 5px 12px; border-radius: 999px;
        background-color: #ffbe0b; color: #111315 !important;
        font-size: 11.5px; font-weight: 900; line-height: 1.15;
        text-decoration: none !important; white-space: nowrap;
      }
      @media (hover: hover) and (pointer: fine) {
        .svt-complete-cta:hover { background-color: #ffd147; }
      }
      @media (max-width: 560px) {
        .svt-complete {
          top: 6px; left: 6px; right: 6px; max-width: none;
          padding: 6px 9px; font-size: 11px; gap: 6px;
        }
        .svt-complete-cta { padding: 4px 10px; font-size: 11px; }
      }
      .svt-complete-x {
        appearance: none; border: 0; background: transparent; color: #ffffff;
        font-size: 14px; font-weight: 900; cursor: pointer; padding: 2px 4px; flex-shrink: 0;
      }
      .svt-book-wrap {
        position: absolute; inset: 0; z-index: 25; background-color: #0b1120;
        opacity: 0; pointer-events: none; transition: opacity 0.3s ease;
      }
      .svt-book-wrap.is-visible { opacity: 1; pointer-events: auto; }
      .svt-book-frame { width: 100%; height: 100%; border: 0; display: block; background-color: #ffffff; }
      html.a11y-contrast .svt-card { border-color: #facc15 !important; }
      @media (hover: hover) and (pointer: fine) {
        .svt-card { box-shadow: 0 22px 54px rgba(0, 0, 0, 0.55); }
        .svt-pin:hover .svt-pin-dot, .svt-pin:focus-visible .svt-pin-dot {
          transform: scale(1.12); background-color: #ffbe0b; color: #111315;
        }
        .svt-tour-btn:hover, .svt-btn.is-gold:hover { background-color: #ffd147; }
        .svt-btn.is-close:hover { background-color: #b91c1c; }
      }
   @media (max-width: 768px) {
        .svt-ov { padding: 8px; }
        .svt-card { width: 100%; border-radius: 15px; }
        .svt-card:not(.is-reading) { width: min(100%, calc((100dvh - 112px) * 16 / 9)); }
        .svt-complete {
          position: relative; top: auto; left: auto; right: auto; max-width: none;
          border-radius: 0; border: 0; border-top: 1px solid rgba(255, 255, 255, 0.25); padding: 8px 11px;
        }
        .svt-card:has(#svt-complete:not([hidden])) .svt-welcome { display: none !important; }
        .svt-welcome {
          position: relative; left: auto; right: auto; bottom: auto;
          border-radius: 0; border: 0; border-top: 1px solid #283040; padding: 9px 11px;
        }
        .svt-ov:has(.svt-card.is-reading) { padding: 0; background-color: #0b1120; }
        .svt-card.is-reading {
          width: 100vw !important; height: 100vh !important; height: 100dvh !important;
          border: 0 !important; border-radius: 0 !important;
          padding-bottom: env(safe-area-inset-bottom, 0px);
        }
        .svt-card.is-reading .svt-topbar { padding-top: calc(5px + env(safe-area-inset-top, 0px)); }
        .svt-card.is-reading #svt-sound, .svt-card.is-reading #svt-fs { display: none !important; }
      }
@media (orientation: landscape) and (max-height: 520px) {
        .svt-welcome-sub, .svt-done-lbl, .svt-card.is-reading #svt-sound, .svt-card.is-reading #svt-fs { display: none !important; }
        .svt-ov { padding: 4px; }
        .svt-card:not(.is-reading) {
          width: min(calc(100vw - 8px), calc((100dvh - 46px) * 16 / 9));
          border-radius: 12px;
        }
        .svt-topbar { min-height: 36px; padding: 3px 10px; }
        .svt-btn { height: 28px; padding: 0 9px; font-size: 11px; }
        .svt-btn.is-ico, .svt-btn.is-close { width: 28px; padding: 0; }
      .svt-welcome {
          position: absolute; left: 8px; right: 8px; bottom: 6px; padding: 5px 10px;
          border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.18);
        }
        .svt-tour-btn { padding: 5px 11px; font-size: 11px; }
        .svt-complete {
          position: absolute; top: auto; bottom: 6px; left: 8px; right: 8px;
          max-width: none; padding: 5px 10px; font-size: 11px;
          border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.3);
        }
        .svt-card:has(#svt-complete:not([hidden])) .svt-welcome { display: none !important; }
        .svt-ov:has(.svt-card.is-reading) { padding: 0; background-color: #0b1120; }
        .svt-card.is-reading {
          width: 100vw !important; height: 100vh !important; height: 100dvh !important;
          border: 0 !important; border-radius: 0 !important;
          padding: 0 env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px);
        }
      }
      @media (max-width: 560px) {
        .svt-topbar { padding: 5px 8px; gap: 5px; }
        .svt-top-left { gap: 5px; }
        .svt-top-title { font-size: 12px; }
        .svt-prog { font-size: 10.5px; padding: 2px 7px; }
        .svt-top-acts { gap: 4px; }
        .svt-btn { height: 30px; padding: 0 9px; font-size: 11px; }
        .svt-btn.is-ico, .svt-btn.is-close { width: 30px; padding: 0; }
        .svt-hide-xs, .svt-done-lbl, .svt-welcome-sub { display: none !important; }
      }
      @media (prefers-reduced-motion: reduce) {
        .svt-pin-dot::before { animation: none !important; }
      }
    `;
    document.head.appendChild(st);
  };

  const applyVtourMainImage = (imgEl) => {
    if (!imgEl) return;
    const sz = window.matchMedia?.("(max-width: 820px)").matches ? "w1200" : "w1920";
    let primary = "", fallback = "";
    if (vtImgCustomSrc && !vtDriveId) {
      primary = fallback = vtImgCustomSrc.replace(/([=&]sz=|=)w1920\b/g, `$1${sz}`);
    } else {
      const id = vtDriveId || VTOUR_DEFAULT_DRIVE_ID;
      primary = `https://drive.google.com/thumbnail?id=${id}&sz=${sz}`;
      fallback = `https://lh3.googleusercontent.com/d/${id}=${sz}`;
    }
    delete imgEl.dataset.altUrl;
    imgEl.onerror = function() {
      if (!this.dataset.altUrl && fallback && this.src !== fallback) {
        this.dataset.altUrl = "1";
        this.src = fallback;
        return;
      }
      this.onerror = null;
    };
    imgEl.src = primary;
  };

  const getVtAudioCtx = () => {
    if (!vtSoundOn) return null;
    if (!vtAudioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) { try { vtAudioCtx = new Ctx(); } catch (e) { vtAudioCtx = null; } }
    }
    if (vtAudioCtx && vtAudioCtx.state === "suspended") {
      try { vtAudioCtx.resume(); } catch (e) {}
    }
    return vtAudioCtx;
  };

  const vtPlayTap = () => {
    const ctx = getVtAudioCtx();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(340, ctx.currentTime + 0.06);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.065);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.07);
    } catch (e) {}
  };

  const vtPlaySingleStep = () => {
    const ctx = getVtAudioCtx();
    if (!ctx) return;
    try {
      const dur = 0.075;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      vtStepToggle = !vtStepToggle;
      filter.frequency.value = vtStepToggle ? 175 : 150;
      const gain = ctx.createGain();
      gain.gain.value = 0.055;
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } catch (e) {}
  };

  const vtStopFootsteps = () => {
    if (vtStepInterval) {
      clearInterval(vtStepInterval);
      vtStepInterval = 0;
    }
  };
  const vtStartFootsteps = () => {
    vtStopFootsteps();
    if (!vtSoundOn) return;
    vtPlaySingleStep();
    vtStepInterval = setInterval(vtPlaySingleStep, 580);
  };

  const vtPlayPage = () => {
    const ctx = getVtAudioCtx();
    if (!ctx) return;
    try {
      const dur = 0.22;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1050;
      filter.Q.value = 0.9;
      const gain = ctx.createGain();
      gain.gain.value = 0.035;
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } catch (e) {}
  };

  const vtClearTimers = () => {
    clearTimeout(vtMainTimer);
    clearTimeout(vtSafetyTimer);
    clearTimeout(vtRevealTimer);
    clearTimeout(vtCleanupTimer);
    clearInterval(vtPollInterval);
    vtMainTimer = vtSafetyTimer = vtRevealTimer = vtCleanupTimer = vtPollInterval = 0;
    vtStopFootsteps();
  };

  const teardownVtFrames = (wrapEl) => {
    if (!wrapEl) return;
    wrapEl.querySelectorAll("iframe").forEach(fr => {
      fr.onload = fr.onerror = null;
      try { fr.contentWindow?.location?.replace("about:blank"); } catch (e) {}
      try { fr.src = "about:blank"; } catch (e) {}
      fr.remove();
    });
  };

  const vtIsBusy = () => Boolean(document.getElementById("svt-card")?.classList.contains("is-busy"));
  const vtCountVisited = () => {
    let c = 0;
    for (let i = 0; i < vtVisited.length; i++) if (vtVisited[i]) c++;
    return c;
  };

  const renderVtHotspots = () => {
    const hsEl = document.getElementById("svt-hotspots");
    if (!hsEl) return;
    hsEl.textContent = "";
    vtStops.forEach((s, idx) => {
      const matched = findLibBook(s.bookUrl);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "svt-pin" + (s.edgeRight ? " is-edge-right" : "") + (vtVisited[idx] ? " is-visited" : "");
      btn.style.left = s.left;
      btn.style.top = s.top;
      const tip = matched?.title ? `${s.fullTitle} · «${matched.title}»` : s.fullTitle;
      btn.title = tip;
      btn.setAttribute("aria-label", tip);
      btn.dataset.vtStop = String(idx);
      btn.innerHTML =
        `<span class="svt-pin-dot">${vtVisited[idx] ? "✓" : (idx + 1)}</span>` +
        `<span class="svt-pin-tag">${escVt(s.shortLabel)}</span>`;
      hsEl.appendChild(btn);
    });
  };

  const updateVtProgressUI = () => {
    const ov = document.getElementById("svt-ov");
    if (!ov) return;
    const done = vtCountVisited();
    const progEl = ov.querySelector("#svt-progress");
    const tourBtn = ov.querySelector("#svt-tour-btn");
    if (progEl) progEl.textContent = `${done} / ${vtStops.length} ράφια`;
    if (tourBtn) {
      tourBtn.textContent = done === vtStops.length
        ? "↺ Ξενάγηση ξανά"
        : (done > 0 ? "▶ Συνέχεια Ξενάγησης" : "▶ Μικρή Ξενάγηση");
    }
    renderVtHotspots();
  };

  const syncVtDoneBtnUI = () => {
    const doneBtn = document.getElementById("svt-done");
    if (!doneBtn) return;
    if (!vtBookOpened || !vtMatchedBook?.book_url) {
      doneBtn.hidden = true;
      return;
    }
    doneBtn.hidden = false;
    const isDone = isLibRead(vtMatchedBook.book_url);
    doneBtn.classList.toggle("is-done", isDone);
    doneBtn.setAttribute("aria-pressed", String(isDone));
    doneBtn.innerHTML = isDone
      ? `<span>✅</span><span class="svt-done-lbl">Διαβάστηκε!</span>`
      : `<span>☑️</span><span class="svt-done-lbl">Το διάβασα</span>`;
  };

  const vtFindNextUnvisited = (fromIdx) => {
    for (let off = 1; off <= vtStops.length; off++) {
      const cand = (fromIdx + off) % vtStops.length;
      if (!vtVisited[cand]) return cand;
    }
    return -1;
  };

  const vtShowBook = () => {
    const ov = document.getElementById("svt-ov");
    if (vtBookOpened || !ov) return;
    vtBookOpened = true;
    vtClearTimers();
    vtPlayPage();

    const activeSess = vtSessionId;
    const stop = vtStops[vtCurIdx];
    if (!stop) return;
    vtVisited[vtCurIdx] = true;
    updateVtProgressUI();

    vtMatchedBook = findLibBook(stop.bookUrl);
    if (vtMatchedBook?.book_url) addLibHistory(vtMatchedBook.book_url);

    ov.querySelector("#svt-card").classList.add("is-reading", "is-busy");
    ov.querySelector("#svt-book-wrap").classList.add("is-visible");
    ov.querySelector("#svt-loader").hidden = true;
    ov.querySelector("#svt-caption").hidden = true;
    ov.querySelector("#svt-skip").hidden = true;
    ov.querySelector("#svt-progress").hidden = true;

    ov.querySelector("#svt-top-badge").textContent = stop.shortLabel;
    ov.querySelector("#svt-top-title").textContent = vtMatchedBook?.title || `${stop.fullTitle} · Ενδεικτικό βιβλίο`;

    const newTabBtn = ov.querySelector("#svt-newtab");
    newTabBtn.href = safeHttpUrl(stop.bookUrl);
    newTabBtn.hidden = false;
    ov.querySelector("#svt-shelves").hidden = false;
    syncVtDoneBtnUI();

  const nextBtn = ov.querySelector("#svt-next");
    nextBtn.hidden = false;
    const nextUnv = vtFindNextUnvisited(vtCurIdx);
    if (nextUnv !== -1) {
      nextBtn.innerHTML = `<span class="svt-hide-xs">Επόμενο: </span>${escVt(vtStops[nextUnv].shortLabel)} ➔`;
      nextBtn.dataset.mode = "next";
      nextBtn.dataset.target = String(nextUnv);
    } else if (!vtCongratsDismissed) {
      nextBtn.textContent = "✓ Ολοκλήρωση";
      nextBtn.dataset.mode = "finish";
    } else {
      const cyc = (vtCurIdx + 1) % vtStops.length;
      nextBtn.innerHTML = `<span class="svt-hide-xs">Ράφι </span>${escVt(vtStops[cyc].shortLabel)} ➔`;
      nextBtn.dataset.mode = "next";
      nextBtn.dataset.target = String(cyc);
    }

    vtCleanupTimer = setTimeout(() => {
      if (vtSessionId !== activeSess) return;
      const yw = document.getElementById("svt-yt-wrap");
      if (yw) {
        yw.classList.remove("is-visible");
        teardownVtFrames(yw);
      }
    }, 380);
  };

  const vtGoToStop = (index) => {
    const ov = document.getElementById("svt-ov");
    if (!ov || !vtStops[index]) return;
    vtClearTimers();
    vtPlayTap();

    const curSess = ++vtSessionId;
    vtCurIdx = index;
    vtBookOpened = false;
    vtMatchedBook = null;
    const stop = vtStops[index];

    const card = ov.querySelector("#svt-card");
    const ytWrap = ov.querySelector("#svt-yt-wrap");
    const bookWrap = ov.querySelector("#svt-book-wrap");
    const loader = ov.querySelector("#svt-loader");
    const cap = ov.querySelector("#svt-caption");

    card.classList.remove("is-reading");
    card.classList.add("is-busy");
    bookWrap.classList.remove("is-visible");
    ytWrap.classList.remove("is-visible");
    teardownVtFrames(bookWrap);
    teardownVtFrames(ytWrap);

    ov.querySelector("#svt-hotspots").classList.add("is-hidden");
    ov.querySelector("#svt-welcome").hidden = true;
    ov.querySelector("#svt-complete").hidden = true;

    ov.querySelector("#svt-top-badge").textContent = `🥽 ${stop.shortLabel}`;
    ov.querySelector("#svt-top-title").textContent = stop.fullTitle;
    ov.querySelector("#svt-progress").hidden = true;
    ov.querySelector("#svt-done").hidden = true;
    ov.querySelector("#svt-next").hidden = true;
    ov.querySelector("#svt-newtab").hidden = true;
    ov.querySelector("#svt-skip").hidden = false;
    ov.querySelector("#svt-shelves").hidden = false;

    loader.hidden = false;
    cap.innerHTML = `<strong>${escVt(stop.shortLabel)}:</strong> ${escVt(stop.walkText)}`;
    cap.hidden = false;

    const bFrame = document.createElement("iframe");
    bFrame.className = "svt-book-frame";
    bFrame.title = stop.fullTitle;
    bFrame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms");
    bFrame.setAttribute("allow", "fullscreen; autoplay");
    bFrame.allowFullscreen = true;
    bFrame.src = toFlipEmbedUrl(stop.bookUrl);
    bookWrap.appendChild(bFrame);

    if (!stop.videoId) {
      vtShowBook();
      return;
    }

    const yFrame = document.createElement("iframe");
    yFrame.className = "svt-yt-frame";
    yFrame.title = "Περιήγηση στη Βιβλιοθήκη";
    yFrame.setAttribute("allow", "autoplay; encrypted-media; fullscreen");
    yFrame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    yFrame.onload = () => {
      if (curSess !== vtSessionId || vtBookOpened) return;
      vtPollInterval = setInterval(() => {
        if (curSess !== vtSessionId || vtBookOpened) {
          clearInterval(vtPollInterval);
          return;
        }
        try { yFrame.contentWindow?.postMessage('{"event":"listening","id":"svt-yt"}', "*"); } catch (e) {}
      }, 250);

      vtRevealTimer = setTimeout(() => {
        if (curSess !== vtSessionId || vtBookOpened) return;
        if (!ytWrap.classList.contains("is-visible")) {
          ytWrap.classList.add("is-visible");
          loader.hidden = true;
          vtStartFootsteps();
        }
      }, 750);

      clearTimeout(vtMainTimer);
      vtMainTimer = setTimeout(() => {
        if (curSess === vtSessionId) vtShowBook();
      }, stop.duration);
    };
    yFrame.src = `https://www.youtube.com/embed/${encodeURIComponent(stop.videoId)}?autoplay=1&mute=1&controls=0&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&enablejsapi=1`;
    ytWrap.appendChild(yFrame);

    vtSafetyTimer = setTimeout(() => {
      if (curSess === vtSessionId) vtShowBook();
    }, stop.duration + 3800);
  };

  const vtResetView = (showFinishBanner = false, silent = false) => {
    vtClearTimers();
    if (!silent) vtPlayTap();
    vtSessionId++;
    vtBookOpened = false;
    vtMatchedBook = null;
    const ov = document.getElementById("svt-ov");
    if (!ov) return;

    const card = ov.querySelector("#svt-card");
    const ytWrap = ov.querySelector("#svt-yt-wrap");
    const bookWrap = ov.querySelector("#svt-book-wrap");

    card.classList.remove("is-reading", "is-busy");
    bookWrap.classList.remove("is-visible");
    ytWrap.classList.remove("is-visible");
    teardownVtFrames(ytWrap);
    teardownVtFrames(bookWrap);

    ov.querySelector("#svt-loader").hidden = true;
    ov.querySelector("#svt-caption").hidden = true;
    ov.querySelector("#svt-skip").hidden = true;
    ov.querySelector("#svt-done").hidden = true;
    ov.querySelector("#svt-next").hidden = true;
    ov.querySelector("#svt-newtab").hidden = true;
    ov.querySelector("#svt-shelves").hidden = true;

    ov.querySelector("#svt-top-badge").textContent = "🥽 3D Αίθουσα";
    ov.querySelector("#svt-top-title").textContent = "Σχολική Βιβλιοθήκη";
    ov.querySelector("#svt-progress").hidden = false;

    ov.querySelector("#svt-hotspots").classList.remove("is-hidden");
    ov.querySelector("#svt-welcome").hidden = false;

    const allDone = vtCountVisited() === vtStops.length;
    if ((showFinishBanner || allDone) && !vtCongratsDismissed && allDone) {
      ov.querySelector("#svt-complete").hidden = false;
    }
  };

  window.addEventListener("message", (ev) => {
    if (vtBookOpened || !document.getElementById("svt-ov")) return;
    if (!ev.origin || !ev.origin.includes("youtube.com")) return;
    let data;
    try { data = typeof ev.data === "string" ? JSON.parse(ev.data) : ev.data; } catch (e) { return; }
    if (!data || !data.info) return;

    const ytWrap = document.getElementById("svt-yt-wrap");
    if (data.info.playerState === 1 && ytWrap && !ytWrap.classList.contains("is-visible")) {
      clearInterval(vtPollInterval);
      clearTimeout(vtRevealTimer);
      ytWrap.classList.add("is-visible");
      const ld = document.getElementById("svt-loader");
      if (ld) ld.hidden = true;
      vtStartFootsteps();
      const activeSess = vtSessionId;
      clearTimeout(vtMainTimer);
      vtMainTimer = setTimeout(() => {
        if (activeSess === vtSessionId) vtShowBook();
      }, vtStops[vtCurIdx]?.duration || 8500);
    }
    if (typeof data.info.duration === "number" && data.info.duration > 0 &&
        typeof data.info.currentTime === "number" && data.info.currentTime >= data.info.duration - 0.35) {
      vtShowBook();
    }
    if (data.info.playerState === 0) vtShowBook();
  });

  const applyParsedVtourHtml = (html) => {
    if (!html) return;
    const doc = new DOMParser().parseFromString(html, "text/html");
    const remoteImg = doc.querySelector("#dl-main-image")?.getAttribute("src")?.trim() || "";
    if (remoteImg) {
      const idM = remoteImg.match(/(?:[?&]id=|\/d\/)([A-Za-z0-9_-]{15,})/);
      if (idM) {
        if (idM[1] !== vtDriveId) {
          vtDriveId = idM[1];
          vtImgCustomSrc = "";
          applyVtourMainImage(document.getElementById("svt-main-image"));
        }
      } else if (remoteImg !== vtImgCustomSrc) {
        vtDriveId = "";
        vtImgCustomSrc = remoteImg;
        applyVtourMainImage(document.getElementById("svt-main-image"));
      }
    }

    let parsed = [];
    const scripts = doc.querySelectorAll("script");
    const decJsStr = (s) => s
      .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
      .replace(/\\(['"\\])/g, "$1");
    const getStr = (blk, key) => {
      const rx = new RegExp(key + "\\s*:\\s*(['\"])((?:\\\\.|(?!\\1)[\\s\\S])*)\\1");
      const hit = blk.match(rx);
      return hit ? decJsStr(hit[2]) : "";
    };
    for (let i = 0; i < scripts.length; i++) {
      const code = scripts[i].textContent || "";
      const m = code.match(/(?:var|let|const)\s+STOPS\s*=\s*\[([\s\S]*?)\]\s*;/);
      if (!m) continue;
      const blocks = m[1].match(/\{[\s\S]*?\}/g) || [];
      parsed = blocks.map((blk, idx) => {
        const videoId = getStr(blk, "videoId");
        const bookUrl = getStr(blk, "bookUrl");
        if (!videoId && !bookUrl) return null;
        const durM = blk.match(/duration\s*:\s*(\d+)/);
        const edgeM = blk.match(/edgeRight\s*:\s*(true|false)/);
        const left = getStr(blk, "left") || "50%";
        return {
          shortLabel: getStr(blk, "shortLabel") || `Ράφι ${idx + 1}`,
          fullTitle: getStr(blk, "fullTitle") || getStr(blk, "shortLabel") || `Ράφι ${idx + 1}`,
          walkText: getStr(blk, "walkText") || "Πλησιάζουμε στο ράφι...",
          left,
          top: getStr(blk, "top") || "45%",
          edgeRight: edgeM ? edgeM[1] === "true" : (parseFloat(left) >= 82),
          videoId,
          bookUrl,
          duration: durM ? parseInt(durM[1], 10) : 8500
        };
      }).filter(Boolean);
      if (parsed.length) break;
    }

    if (parsed.length && JSON.stringify(vtStops) !== JSON.stringify(parsed)) {
      vtStops = parsed;
      if (vtVisited.length !== vtStops.length) vtVisited = vtStops.map(() => false);
      if (!vtIsBusy()) updateVtProgressUI();
    }
  };

  const syncVtourFromBlogPage = () => {
    if (vtSyncedOnce) return;
    vtSyncedOnce = true;
    if (!location.hostname.includes("blogspot.")) return;
    window._bgFetch(VTOUR_PATH, {}, 4500)
      .then(r => (r.ok ? r.text() : ""))
      .then(applyParsedVtourHtml)
      .catch(() => {});
  };

  const ensureVtBooksLoaded = () => {
    if (vtBooksList.length || vtBooksRequested || !window.SharedBlogData?.getBooksJson) return;
    vtBooksRequested = true;
    SharedBlogData.getBooksJson()
      .then(arr => {
        if (!Array.isArray(arr)) return;
        vtBooksList = arr;
        if (!document.getElementById("svt-ov")) return;
        if (!vtIsBusy()) {
          renderVtHotspots();
        } else if (vtBookOpened && !vtMatchedBook && vtStops[vtCurIdx]) {
          vtMatchedBook = findLibBook(vtStops[vtCurIdx].bookUrl);
          if (vtMatchedBook) {
            const tEl = document.getElementById("svt-top-title");
            if (tEl && vtMatchedBook.title) tEl.textContent = vtMatchedBook.title;
            if (vtMatchedBook.book_url) addLibHistory(vtMatchedBook.book_url);
            syncVtDoneBtnUI();
          }
        }
      })
      .catch(() => { vtBooksRequested = false; });
  };

  const closeVtourModal = (fromPop = false) => {
    const ov = document.getElementById("svt-ov");
    if (!ov) {
      if (fromPop !== true) window._modalBackGuard?.close("vtour");
      return;
    }
    if (fromPop === true && vtIsBusy()) {
      vtResetView(false, true);
      window._modalBackGuard?.open("vtour", () => closeVtourModal(true), ov);
      return;
    }
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl) {
      try { (document.exitFullscreen || document.webkitExitFullscreen)?.call(document); } catch (e) {}
    }
    vtResetView(false, true);
    if (vtAudioCtx && vtAudioCtx.state === "running") {
      try { vtAudioCtx.suspend(); } catch (e) {}
    }
    ov.remove();
    document.body.classList.remove("vtour-open");
    document.body.style.overflow = vtPrevOverflow;
   if (fromPop !== true) window._modalBackGuard?.close("vtour");
    if (!document.body.classList.contains("campus-open")) window.SliderManager?.resume?.();
  };

const openVtourModal = () => {
    if (document.getElementById("svt-ov")) return;
    injectVtStyles();
    preconnectVtOrigins();
    window._closeAllMenus?.();
    window.toggleSpeedDial?.(true);
    document.querySelectorAll("#main-pill-nav .dropdown.is-open").forEach(dd => {
      dd.classList.remove("is-open");
      dd.querySelector(":scope > button")?.setAttribute("aria-expanded", "false");
    });
    window._stopSchoolTts?.();
    window.SliderManager?.pause?.();
    const juke = document.getElementById("main-juke-player");
    if (juke && !juke.paused) { try { juke.pause(); } catch (e) {} }
    document.querySelectorAll(".yt-lite-box.is-playing iframe, #yt-player, #yt-player-mobile").forEach(pauseYtIframe);

    const hadExisting = Boolean(document.getElementById("svt-ov"));
    document.getElementById("svt-ov")?.remove();

    const ov = document.createElement("div");
    ov.id = "svt-ov";
    ov.className = "svt-ov";
    ov.innerHTML =
      `<div class="svt-card" id="svt-card" role="dialog" aria-modal="true" aria-label="3D Αίθουσα Σχολικής Βιβλιοθήκης">` +
        `<div class="svt-topbar">` +
          `<div class="svt-top-left">` +
            `<span class="svt-badge" id="svt-top-badge">🥽 3D Αίθουσα</span>` +
            `<span class="svt-top-title" id="svt-top-title">Σχολική Βιβλιοθήκη</span>` +
            `<span class="svt-prog" id="svt-progress">0 / 3 ράφια</span>` +
          `</div>` +
          `<div class="svt-top-acts">` +
            `<button type="button" class="svt-btn is-gold" id="svt-skip" hidden>⏭ <span class="svt-hide-xs">Παράλειψη</span></button>` +
            `<button type="button" class="svt-btn is-done-btn" id="svt-done" hidden><span>☑️</span><span class="svt-done-lbl">Το διάβασα</span></button>` +
            `<button type="button" class="svt-btn is-gold" id="svt-next" hidden>Επόμενο ➔</button>` +
            `<a href="#" target="_blank" rel="noopener noreferrer" data-no-mbg="1" class="svt-btn is-ico" id="svt-newtab" title="Άνοιγμα βιβλίου σε νέα καρτέλα" hidden>↗</a>` +
            `<button type="button" class="svt-btn is-back" id="svt-shelves" hidden>↩ <span class="svt-hide-xs">Ράφια</span></button>` +
            `<button type="button" class="svt-btn is-ico" id="svt-sound" title="Ηχητικά εφέ">${vtSoundOn ? "🔊" : "🔇"}</button>` +
            `<button type="button" class="svt-btn is-ico" id="svt-fs" title="Πλήρης Οθόνη">⛶</button>` +
            `<button type="button" class="svt-btn is-close" id="svt-close" title="Κλείσιμο 3D Αίθουσας" aria-label="Κλείσιμο">✕</button>` +
          `</div>` +
        `</div>` +
     `<div class="svt-stage" id="svt-stage">` +
          `<img id="svt-main-image" decoding="async" alt="3D Αίθουσα Σχολικής Βιβλιοθήκης">` +
          `<div class="svt-loader" id="svt-loader" hidden>` +
            `<span class="svt-spinner" aria-hidden="true"></span>` +
            `<span>Πλησιάζουμε στο ράφι...</span>` +
          `</div>` +
          `<div class="svt-yt-wrap" id="svt-yt-wrap"></div>` +
          `<div class="svt-caption" id="svt-caption" hidden></div>` +
          `<div class="svt-hotspots" id="svt-hotspots"></div>` +
          `<div class="svt-book-wrap" id="svt-book-wrap"></div>` +
        `</div>` +
        `<div class="svt-complete" id="svt-complete" role="status" hidden>` +
          `<div class="svt-complete-body">` +
            `<span>🎉 Γυρίσατε όλα τα ράφια! Τα βιβλία ήταν μια μικρή γεύση από τη βιβλιοθήκη μας.</span>` +
            `<a href="https://vivliogonia-perist.blogspot.com/" class="svt-complete-cta">📚 Όλα τα βιβλία ➔</a>` +
          `</div>` +
          `<button type="button" class="svt-complete-x" id="svt-complete-x" aria-label="Κλείσιμο">✕</button>` +
        `</div>` +
        `<div class="svt-welcome" id="svt-welcome">` +
          `<div class="svt-welcome-txt">` +
            `<span class="svt-welcome-ttl">📚 Η Βιβλιοθήκη μας</span>` +
            `<span class="svt-welcome-sub">Πατήστε σε μια τάξη πάνω στα ράφια για ενδεικτικό ξεφύλλισμα</span>` +
          `</div>` +
          `<button type="button" class="svt-tour-btn" id="svt-tour-btn">▶ Μικρή Ξενάγηση</button>` +
        `</div>` +
      `</div>`;

    document.body.appendChild(ov);
    window._modalBackGuard?.open("vtour", () => closeVtourModal(true), ov);
    if (!hadExisting) vtPrevOverflow = document.body.style.overflow;
    document.body.classList.add("vtour-open");
    document.body.style.overflow = "hidden";

    if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) {
      ov.querySelector("#svt-fs").hidden = true;
    }
    applyVtourMainImage(ov.querySelector("#svt-main-image"));
    updateVtProgressUI();
    ensureVtBooksLoaded();
    syncVtourFromBlogPage();

    ov.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (ev.target === ov || ev.target.closest("#svt-close")) {
        closeVtourModal(false);
        return;
      }
      const pin = ev.target.closest("[data-vt-stop]");
      if (pin) {
        vtGoToStop(parseInt(pin.dataset.vtStop, 10));
        return;
      }
      if (ev.target.closest("#svt-tour-btn")) {
        if (vtCountVisited() === vtStops.length) {
          vtVisited = vtStops.map(() => false);
          vtCongratsDismissed = false;
          updateVtProgressUI();
          vtGoToStop(0);
          return;
        }
        const firstUnv = vtVisited.findIndex(v => !v);
        vtGoToStop(firstUnv !== -1 ? firstUnv : 0);
        return;
      }
      if (ev.target.closest("#svt-skip")) {
        vtShowBook();
        return;
      }
      if (ev.target.closest("#svt-shelves")) {
        vtResetView(false, false);
        return;
      }
      if (ev.target.closest("#svt-next")) {
        const nb = ov.querySelector("#svt-next");
        if (nb.dataset.mode === "finish") vtResetView(true, false);
        else vtGoToStop(parseInt(nb.dataset.target || "0", 10));
        return;
      }
      if (ev.target.closest("#svt-complete-x")) {
        vtCongratsDismissed = true;
        ov.querySelector("#svt-complete").hidden = true;
        return;
      }
      if (ev.target.closest("#svt-sound")) {
        vtSoundOn = !vtSoundOn;
        ov.querySelector("#svt-sound").textContent = vtSoundOn ? "🔊" : "🔇";
        if (!vtSoundOn) vtStopFootsteps();
        else vtPlayTap();
        return;
      }
      if (ev.target.closest("#svt-fs")) {
        const cardEl = ov.querySelector("#svt-card");
        try {
          const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
          if (!fsEl) (cardEl.requestFullscreen || cardEl.webkitRequestFullscreen)?.call(cardEl);
          else (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
        } catch (e) {}
        return;
      }
      if (ev.target.closest("#svt-done") && vtMatchedBook?.book_url) {
        const nowOn = toggleLibRead(vtMatchedBook.book_url);
        syncVtDoneBtnUI();
        const notify = window._showSchoolToast;
        const msg = nowOn ? "🎉 Μπράβο! Μπήκε στα Διαβασμένα σου!" : "Αφαιρέθηκε από τα διαβασμένα.";
        if (notify) notify(msg, nowOn ? "ok" : "neutral", 3200);
      }
    });
  };

  window._isVtourUrl = (u) => typeof u === "string" && u.includes(VTOUR_PATH);
  window._openSchoolVtour = openVtourModal;
  window._interceptVtourUrl = (u) => {
    if (!window._isVtourUrl(u) || window.location.pathname === VTOUR_PATH) return false;
    openVtourModal();
    return true;
  };

  document.addEventListener("click", (e) => {
    if (e.defaultPrevented) return;
    const explicit = e.target.closest?.("[data-open-vtour]");
    const link = !explicit ? e.target.closest?.('a[href*="/p/body-margin-0-background-color-000.html"]') : null;
    const trig = explicit || link;
    if (!trig) return;
    if (trig.tagName === "A" && (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) return;
    if (!explicit && window.location.pathname === VTOUR_PATH) return;
    e.preventDefault();
    openVtourModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.getElementById("svt-ov")) {
      e.preventDefault();
      if (vtIsBusy()) vtResetView(false, false);
      else closeVtourModal(false);
    }
  });

 document.addEventListener("visibilitychange", () => { if (document.hidden) vtStopFootsteps(); });
  window.addEventListener("pagehide", vtStopFootsteps);
})();

// === CINEMA MODAL: ΓΝΩΡΙΖΩ ΤΟ ΣΧΟΛΕΙΟ ΜΟΥ (ON-DEMAND · parking 0-CPU · 3 ΕΙΣΟΔΟΙ & 3D ΓΕΦΥΡΑ) ===
;(() => {
  "use strict";
  const CAMPUS_PATH = "/p/pschcampusroot-pschcampusroot-box.html";
  const rawPath = (window.location.pathname || "/").replace(/\/+$/, "") || "/";

  const CTX_ROUTES = {
    "/p/blog-page_27.html": { mode: "#protakia", pos: "top", cls: "", ic: "🎒", badge: "🗺️ Διαδραστική Ξενάγηση Αυλής", title: "Εξερευνήστε μαζί με το παιδί το σχολείο πριν την πρώτη μέρα!", sub: "Δείτε την Υπόγεια Διάβαση, την Αυλόπορτα, τις Βρύσες/WC και τη Ζώνη Πρωτακίων.", cta: "Ξενάγηση Πρωτακίων ↗" },
  "/p/10_19.html":        { mode: "#protakia", pos: "top", cls: "", ic: "🎒", badge: "🗺️ Γνωρίζω το Σχολείο μου", title: "Περιηγηθείτε στην αυλή μας μαζί με το «πρωτάκι» σας!", sub: "Πατήστε στα 15 σημεία της κάτοψης για να νιώσει οικεία από την πρώτη κιόλας μέρα.", cta: "Άνοιγμα Ξενάγησης ↗" },
    "/p/blog-page_80.html": { mode: "#protakia", pos: "bottom", cls: "", ic: "🚪", badge: "🗺️ Κάτοψη Εισόδων & Αυλής", title: "Δείτε από ποια είσοδο μπαίνει κάθε τάξη και πού είναι οι χώροι!", sub: "Διαδραστικός οδηγός για την Αυλόπορτα, την Κεντρική Είσοδο και τη Ζώνη Πρωτακίων.", cta: "Δείτε την Κάτοψη ↗" },
    "/p/blog-page_26.html": { mode: "#seismos", pos: "top", cls: "is-quake", ic: "🛡️", badge: "🛡️ Ζωντανός Χάρτης Ασφαλείας", title: "Δείτε τη Διαδρομή Διαφυγής & τον Χώρο Συγκέντρωσης Σεισμού!", sub: "Οπτική προσομοίωση εξόδου στο κεντρικό γαλάζιο γήπεδο βόλεϊ (~120 παιδικά βήματα).", cta: "Άσκηση Σεισμού ↗" },
    "/p/blog-page_59.html": { mode: "#seismos", pos: "top", cls: "is-quake", ic: "🛡️", badge: "🛡️ Άσκηση Σεισμού Σχολείου", title: "Πού συγκεντρωνόμαστε σε σεισμό στην αυλή του σχολείου μας;", sub: "Δείτε διαδραστικά πάνω στην κάτοψη την ασφαλή ζώνη μακριά από κτίρια και τζάμια.", cta: "Δείτε στον Χάρτη ↗" },
  "/p/blog-page_90.html": { mode: "", pos: "bottom", cls: "", ic: "🏫", badge: "🗺️ Εσωτερικός Προσανατολισμός", title: "Ψάχνετε την είσοδο, τα Γραφεία Δασκάλων ή τη Βιβλιοθήκη;", sub: "Ανοίξτε τη διαδραστική κάτοψη της αυλής και των κτιρίων του σχολείου μας.", cta: "Κάτοψη Σχολείου ↗" },
    "/2025/10/blog-post_9.html": { mode: "#detective", pos: "top", cls: "is-play", ic: "🕵️", badge: "🏀 Γήπεδα & Ζώνες Διαλείμματος", title: "Εξερευνήστε τα 3 γήπεδα και τις ζώνες παιχνιδιού της αυλής!", sub: "Παίξτε τον «Ντετέκτιβ Σχολείου» και ανακαλύψτε και τα 15 σημεία του προαυλίου.", cta: "Ντετέκτιβ Σχολείου ↗" },
    "/2026/04/23.html": { mode: "#kipos", pos: "top", cls: "is-garden", ic: "🌱", badge: "🌿 Πράσινη Γωνιά & Αυλή Σχολείου", title: "Δείτε πού βρίσκεται το πράσινο και οι χώροι της αυλής μας!", sub: "Ανοίξτε τη διαδραστική κάτοψη του προαυλίου και εξερευνήστε και τα 15 σημεία του σχολείου.", cta: "Δείτε στην Κάτοψη ↗" }
  };

  let cmStyleInjected = false;
  let cmOv = null;
  let cmBody = null;
  let cmTopUpBtn = null;
  let cmRoot = null;
  let cmReady = false;
  let cmLoadPromise = null;
  let cmPendingMode = "";
  let cmPrevOverflow = "";

  const extractCampusMode = (rawUrl, explicit = "") => {
    if (explicit && explicit !== "1" && explicit !== "true") return explicit.replace(/^#/, "").trim().toLowerCase();
    if (!rawUrl) return "";
    try {
      const u = new URL(rawUrl, window.location.origin);
      const h = (u.hash || "").replace(/^#/, "").trim().toLowerCase();
      if (h) return h;
      return (u.searchParams.get("mode") || "").trim().toLowerCase();
    } catch (e) {
      const idx = String(rawUrl).indexOf("#");
      return idx !== -1 ? String(rawUrl).slice(idx + 1).trim().toLowerCase() : "";
    }
  };

  const injectCampusModalStyles = () => {
    if (cmStyleInjected || document.getElementById("scm-style")) { cmStyleInjected = true; return; }
    cmStyleInjected = true;
    const st = document.createElement("style");
    st.id = "scm-style";
    st.textContent = `
      body.campus-open #mobile-speed-dial,
      body.campus-open #smart-toc-wrapper,
      body.campus-open #juke-floating-pill,
      body.campus-open .toTopBtn,
      body.campus-open #lib-back-to-top { opacity: 0 !important; pointer-events: none !important; }
      .scm-ov {
        position: fixed; inset: 0; z-index: 2147483644;
        background-color: rgba(9, 13, 22, 0.88);
        display: flex; align-items: center; justify-content: center;
        padding: 14px; box-sizing: border-box;
        font-family: 'Inter', system-ui, -apple-system, sans-serif;
        -webkit-tap-highlight-color: transparent;
        overscroll-behavior: contain; contain: strict;
      }
      .scm-ov[hidden], .scm-btn[hidden] { display: none !important; }
      .scm-card {
        position: relative;
        width: min(1160px, calc(100vw - 28px));
        max-height: 92vh; max-height: 92dvh;
        background-color: #111318; border: 1.5px solid #2d3748;
        border-radius: 18px; overflow: clip;
        display: flex; flex-direction: column;
        box-sizing: border-box; contain: layout style paint;
      }
      .scm-card:fullscreen, .scm-card:-webkit-full-screen {
        width: 100vw !important; height: 100vh !important; max-width: none !important;
        max-height: none !important; border: 0 !important; border-radius: 0 !important;
      }
      .scm-topbar {
        flex: 0 0 auto; min-height: 46px; padding: 6px 12px;
        background-color: #161922; border-bottom: 1px solid #283040; color: #f8fafc;
        display: flex; align-items: center; justify-content: space-between; gap: 8px; z-index: 30;
      }
      .scm-top-left { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 8px; }
      .scm-badge {
        flex-shrink: 0; padding: 3px 9px; border-radius: 999px;
        background-color: #ffbe0b; color: #111315; font-size: 11.5px; font-weight: 900; white-space: nowrap;
      }
      .scm-top-title {
        min-width: 0; font-size: 13.5px; font-weight: 800; color: #f1f5f9;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .scm-top-acts { flex: 0 0 auto; display: flex; align-items: center; gap: 6px; }
      .scm-btn {
        appearance: none; -webkit-appearance: none; height: 32px; padding: 0 11px;
        border-radius: 999px; border: 1px solid #3b4458; background-color: #222735;
        color: #f8fafc !important; font-family: inherit; font-size: 12px; font-weight: 800;
        line-height: 1; cursor: pointer; display: inline-flex; align-items: center;
        justify-content: center; gap: 5px; white-space: nowrap; box-sizing: border-box;
      }
      .scm-btn.is-purple { background-color: #5b21b6; border-color: #7c3aed; }
      .scm-btn.is-ico { width: 32px; padding: 0; font-size: 14px; }
      .scm-btn.is-close { width: 32px; padding: 0; background-color: #dc2626; border-color: #ef4444; font-size: 14px; }
      .scm-body {
        flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden;
        -webkit-overflow-scrolling: touch; overscroll-behavior: contain;
        background-color: #f1f7fd; padding: 10px 14px 20px; box-sizing: border-box;
      }
      .scm-state-box {
        min-height: 280px; display: flex; flex-direction: column;
        align-items: center; justify-content: center; gap: 12px;
        text-align: center; color: #1e293b; font-size: 14px; font-weight: 700; padding: 24px;
      }
      .scm-spinner {
        width: 26px; height: 26px; border: 3px solid #cbd5e1;
        border-top-color: #1e6cff; border-radius: 50%; animation: scmSpin 0.8s linear infinite;
      }
      @keyframes scmSpin { to { transform: rotate(360deg); } }
      .scm-retry-btn {
        appearance: none; border: 0; border-radius: 999px; padding: 9px 18px;
        background-color: #1e6cff; color: #ffffff; font-family: inherit;
        font-size: 13px; font-weight: 800; cursor: pointer;
      }
      #scm-ov #pschCampusRoot { margin: 0 auto !important; max-width: 1110px; }
      #scm-ov #pschMapMainTitle { display: none !important; }
      #scm-ov #pschPlanSvg { cursor: default; }
      #scm-ov #pschMapZoomBtn.is-panzoom-on {
        border-color: #0284c7 !important; background: #e0f2fe !important; color: #0369a1 !important;
      }
      #scm-ov #pschCampusRoot.is-scm-panzoom #pschViewport {
        overflow: auto !important; max-height: 64dvh !important;
        -webkit-overflow-scrolling: touch; overscroll-behavior: contain !important;
      }
      #scm-ov #pschCampusRoot.is-scm-panzoom #pschPlanSvg {
        width: 175% !important; min-width: 820px !important; max-width: none !important; cursor: grab;
      }
      @media (min-width: 769px) {
        #scm-ov #pschCampusRoot.is-scm-panzoom #pschPlanSvg {
          width: 162% !important; min-width: 1460px !important;
        }
      }
      html.a11y-contrast .scm-card { border-color: #facc15 !important; }
      html.a11y-contrast .scm-body { background-color: #0f172a !important; }
      html.a11y-no-animations #scm-ov .psch-pulse-ring { animation: none !important; }
      @media (hover: hover) and (pointer: fine) {
        .scm-card { box-shadow: 0 22px 54px rgba(0, 0, 0, 0.55); }
        .scm-btn.is-purple:hover { background-color: #6d28d9; }
        .scm-btn.is-close:hover { background-color: #b91c1c; }
      }
    @media (max-width: 768px) {
        .scm-ov { padding: 0; background-color: #111318; }
        .scm-card {
          width: 100vw !important; height: 100vh !important; height: 100dvh !important;
          max-height: none !important; border: 0 !important; border-radius: 0 !important;
        }
        .scm-topbar { padding-top: calc(5px + env(safe-area-inset-top, 0px)); }
        .scm-body { padding: 8px 8px calc(18px + env(safe-area-inset-bottom, 0px)); }
        #scm-fs { display: none !important; }
      }
      @media (orientation: landscape) and (max-height: 520px) {
        .scm-ov { padding: 0; background-color: #111318; }
        .scm-card {
          width: 100vw !important; height: 100vh !important; height: 100dvh !important;
          max-height: none !important; border: 0 !important; border-radius: 0 !important;
        }
        .scm-topbar {
          min-height: 36px;
          padding: 3px calc(10px + env(safe-area-inset-right, 0px)) 3px calc(10px + env(safe-area-inset-left, 0px));
        }
        .scm-btn { height: 28px; padding: 0 9px; font-size: 11px; }
        .scm-btn.is-ico, .scm-btn.is-close { width: 28px; padding: 0; }
        .scm-body {
          padding: 6px calc(10px + env(safe-area-inset-right, 0px)) calc(12px + env(safe-area-inset-bottom, 0px)) calc(10px + env(safe-area-inset-left, 0px));
        }
        #scm-fs { display: none !important; }
      }
      @media (max-width: 640px) {
        .psch-map-status .psch-vtour-bridge-btn { width: 100%; }
      }
      @media (max-width: 560px) {
        .scm-topbar { padding-left: 8px; padding-right: 8px; gap: 5px; }
        .scm-top-title { font-size: 12px; }
        .scm-top-acts { gap: 4px; }
        .scm-btn { height: 30px; padding: 0 9px; font-size: 11px; }
        .scm-btn.is-ico, .scm-btn.is-close { width: 30px; padding: 0; }
        .scm-hide-xs { display: none !important; }
      }
    `;
    document.head.appendChild(st);
  };

  const setCampusPanZoom = (root, enable) => {
    if (!root) return;
    const on = Boolean(enable);
    root.classList.toggle("is-scm-panzoom", on);
    const zBtn = root.querySelector("#pschMapZoomBtn");
    const vp = root.querySelector("#pschViewport");
    if (zBtn) {
      zBtn.classList.toggle("is-panzoom-on", on);
      zBtn.textContent = on ? "🧭 Όλη η Αυλή" : "🔍 Μεγέθυνση Χάρτη";
    }
    if (!vp) return;
    if (!on) {
      vp.scrollLeft = 0;
      vp.scrollTop = 0;
      return;
    }
    window.requestAnimationFrame(() => {
      const actCirc = root.querySelector(".psch-map-node.is-active > circle");
      const cx = actCirc ? (parseFloat(actCirc.getAttribute("cx")) || 600) : 600;
      const cy = actCirc ? (parseFloat(actCirc.getAttribute("cy")) || 370) : 370;
      const sw = vp.scrollWidth, cw = vp.clientWidth;
      const sh = vp.scrollHeight, ch = vp.clientHeight;
      if (sw > cw + 4) vp.scrollLeft = Math.max(0, Math.min(sw - cw, Math.round((cx / 1200) * sw - cw / 2)));
      if (sh > ch + 4) vp.scrollTop = Math.max(0, Math.min(sh - ch, Math.round((cy / 680) * sh - ch / 2)));
    });
  };

  const isNearAnyHotspot = (svgEl, clientX, clientY, maxDist) => {
    if (!svgEl || (!clientX && !clientY)) return false;
    const sr = svgEl.getBoundingClientRect();
    if (!sr.width || !sr.height) return false;
    const sc = Math.min(sr.width / 1200, sr.height / 680);
    const ox = sr.left + (sr.width - 1200 * sc) * 0.5;
    const oy = sr.top + (sr.height - 680 * sc) * 0.5;
    const maxD2 = maxDist * maxDist;
    const circles = svgEl.querySelectorAll(".psch-map-node > circle");
    for (let i = 0; i < circles.length; i++) {
      const c = circles[i];
      const dx = clientX - (ox + (parseFloat(c.getAttribute("cx")) || 0) * sc);
      const dy = clientY - (oy + (parseFloat(c.getAttribute("cy")) || 0) * sc);
      if (dx * dx + dy * dy <= maxD2) return true;
    }
    return false;
  };

  const resetCampusToClean = (root) => {
    if (!root) return;
    if (root.classList.contains("is-scm-panzoom")) setCampusPanZoom(root, false);
    if (root.querySelector("#pschQuizStage")?.style.display === "block") {
      root.querySelector("[data-psch-det-close]")?.click();
    }
  const tourBtn = root.querySelector("#pschTourBtn");
    if (tourBtn?.classList.contains("is-playing")) {
      tourBtn.click();
    } else if (root.querySelector("[data-psch-tstep]")) {
      const detBtn = root.querySelector("#pschDetectiveBtn");
      detBtn?.click();
      detBtn?.click();
    }
    const quakeBtn = root.querySelector("#pschQuakeBtn");
    if (quakeBtn?.classList.contains("is-active")) quakeBtn.click();
    root.querySelector("#pschCardCloseBtn")?.click();
    const canopyBtn = root.querySelector("#pschCanopyBtn");
    if (canopyBtn?.classList.contains("is-off")) canopyBtn.click();
    const winBanner = root.querySelector("#pschExpWinBanner");
    if (winBanner?.classList.contains("is-vis")) root.querySelector("[data-psch-win-close]")?.click();
  };

 const SPOT_SLUG_MAP = {
    diavasi: 0, auloporta: 1, eisodos: 2, vivliothiki: 3, pliroforiki: 4,
    gymnastirio: 5, grafeia: 6, ekdiloseis: 7, eikastika: 7, kylikeio: 8,
    vryses: 9, wc: 9, protakia_zone: 10, mpasket: 12, podosfairo: 13, dentra_spot: 14, kipos: 14
  };

  const applyCampusMode = (root, mode) => {
    if (!root) return;
    resetCampusToClean(root);
    const m = String(mode || "").replace(/^#/, "").toLowerCase();
    if (!m) return;
    if (m === "protakia") root.querySelector("#pschTourBtn")?.click();
    else if (m === "seismos") root.querySelector("#pschQuakeBtn")?.click();
    else if (m === "detective") root.querySelector("#pschDetectiveBtn")?.click();
    else if (m === "dentra") root.querySelector("#pschCanopyBtn")?.click();
    else if (/^spot(?:[0-9]|1[0-4])$/.test(m)) {
      root.querySelector(`#pschPillsList li[data-psch-pill="${m.slice(4)}"]`)?.click();
    } else if (Object.prototype.hasOwnProperty.call(SPOT_SLUG_MAP, m)) {
      root.querySelector(`#pschPillsList li[data-psch-pill="${SPOT_SLUG_MAP[m]}"]`)?.click();
    }
  };

  // Ενίσχυση #pschCampusRoot (0-CPU Γέφυρα 3D Βιβλιοθήκης + Επιτόπου Ζουμ στο Modal)
  const bootCampusEnhancer = (root, modalScroller = null) => {
    if (!root || root.dataset.campusEnhanced === "1") return false;
    root.dataset.campusEnhanced = "1";
    root.dataset.noLightbox = "1";
    root.dataset.noPreview = "1";
    root.dataset.noTableWrap = "1";

   const libNode = root.querySelector('.psch-map-node[data-psch-spot="3"]');
    const gardenNode = root.querySelector('.psch-map-node[data-psch-spot="14"]');
    const statusEl = root.querySelector("#pschMapStatus");
    const stageEl = root.querySelector("#pschStage");
    const pillsList = root.querySelector("#pschPillsList");
    const isOnGardenPost = Boolean(modalScroller && rawPath === "/2026/04/23.html");

    const syncMapSumBridge = () => {
      const gotoBtn = statusEl?.querySelector(".psch-goto-btn");
      if (!gotoBtn) return;
      let sumBtn = statusEl.querySelector('[data-psch-bridge="sum"]');
      const curLibNode = root.querySelector('.psch-map-node[data-psch-spot="3"]');
      const isLibActive = Boolean(curLibNode?.classList.contains("is-active"));
      if (isLibActive) {
        if (!sumBtn) {
          sumBtn = document.createElement("button");
          sumBtn.type = "button";
          sumBtn.className = "psch-vtour-bridge-btn";
          sumBtn.dataset.pschBridge = "sum";
          sumBtn.dataset.openVtour = "1";
          sumBtn.setAttribute("aria-haspopup", "dialog");
          sumBtn.textContent = "🥽 3D Αίθουσα";
          gotoBtn.insertAdjacentElement("beforebegin", sumBtn);
        }
        sumBtn.hidden = false;
      } else if (sumBtn) {
        sumBtn.hidden = true;
      }

      let gSumLink = statusEl.querySelector('[data-psch-bridge="garden"]');
      const curGardenNode = root.querySelector('.psch-map-node[data-psch-spot="14"]');
      const isGardenActive = Boolean(curGardenNode?.classList.contains("is-active"));
      if (isGardenActive) {
        const keepM1 = /(?:^|[?&])m=1(?:&|$)/.test(window.location.search) ? "?m=1" : "";
        if (!gSumLink) {
          gSumLink = document.createElement("a");
          gSumLink.className = "psch-vtour-bridge-btn is-garden-bridge";
          gSumLink.dataset.pschBridge = "garden";
          gSumLink.dataset.pschGardenLink = "1";
          if (isOnGardenPost) gSumLink.dataset.noMbg = "1";
          gSumLink.textContent = "🌱 Σχολικός Κήπος ↗";
          gotoBtn.insertAdjacentElement("beforebegin", gSumLink);
        }
        gSumLink.href = `/2026/04/23.html${keepM1}`;
        gSumLink.hidden = false;
      } else if (gSumLink) {
        gSumLink.hidden = true;
      }
    };

    const syncStageCardBridge = () => {
      if (!stageEl) return;
      const keepM1 = /(?:^|[?&])m=1(?:&|$)/.test(window.location.search) ? "?m=1" : "";
      const curLibPill = root.querySelector('#pschPillsList li[data-psch-pill="3"]');
      const curLibNode = root.querySelector('.psch-map-node[data-psch-spot="3"]');
      if (curLibPill?.classList.contains("is-active") || curLibNode?.classList.contains("is-active")) {
        const acts = stageEl.querySelector(".psch-card-actions");
        if (acts && !acts.querySelector("[data-open-vtour]")) {
          const vtBtn = document.createElement("button");
          vtBtn.type = "button";
          vtBtn.className = "psch-action-btn psch-action-btn--alt";
          vtBtn.dataset.openVtour = "1";
          vtBtn.setAttribute("aria-haspopup", "dialog");
          vtBtn.textContent = "🥽 Μπες στην 3D Αίθουσα Βιβλιοθήκης!";

          const ebLink = document.createElement("a");
          ebLink.className = "psch-action-btn";
          ebLink.href = `/p/blog-page_22.html${keepM1}`;
          ebLink.textContent = "📖 Δωρεάν Παιδικά e-Books ↗";

          acts.append(vtBtn, ebLink);
        }
        return;
      }

      const curGardenPill = root.querySelector('#pschPillsList li[data-psch-pill="14"]');
      const curGardenNode = root.querySelector('.psch-map-node[data-psch-spot="14"]');
      if (curGardenPill?.classList.contains("is-active") || curGardenNode?.classList.contains("is-active")) {
        const cardRoot = stageEl.firstElementChild;
        if (!cardRoot || stageEl.querySelector("[data-psch-garden-link]")) return;
        const gLink = document.createElement("a");
        gLink.dataset.pschGardenLink = "1";
        if (isOnGardenPost) gLink.dataset.noMbg = "1";
        gLink.href = `/2026/04/23.html${keepM1}`;
        gLink.textContent = "🌱 Δείτε τον Σχολικό μας Κήπο (Φωτό & Βίντεο) ↗";
        const acts = cardRoot.querySelector(".psch-card-actions");
        if (acts) {
          gLink.className = "psch-action-btn";
          acts.appendChild(gLink);
        } else {
          gLink.className = "psch-vtour-bridge-btn is-garden-bridge";
          const wrapCta = document.createElement("div");
          wrapCta.className = "psch-vtour-card-cta";
          wrapCta.appendChild(gLink);
          cardRoot.appendChild(wrapCta);
        }
      }
    };

    if ("MutationObserver" in window) {
      if (libNode) {
        new MutationObserver(syncMapSumBridge).observe(libNode, { attributes: true, attributeFilter: ["class"] });
      }
      if (gardenNode) {
        new MutationObserver(syncMapSumBridge).observe(gardenNode, { attributes: true, attributeFilter: ["class"] });
      }
      if (stageEl) {
        new MutationObserver(syncStageCardBridge).observe(stageEl, { childList: true });
      }
    }
    syncMapSumBridge();
    syncStageCardBridge();

    if (modalScroller) {
      let svgDownX = 0, svgDownY = 0, svgMoved = false;
      root.addEventListener("pointerdown", (ev) => {
        if (ev.isPrimary === false) { svgMoved = true; return; }
        svgDownX = ev.clientX; svgDownY = ev.clientY; svgMoved = false;
      }, { passive: true });
      root.addEventListener("pointermove", (ev) => {
        if (!svgMoved && (Math.abs(ev.clientX - svgDownX) > 12 || Math.abs(ev.clientY - svgDownY) > 12)) svgMoved = true;
      }, { passive: true });

      root.addEventListener("click", (ev) => {
        if (ev.target.closest("[data-open-vtour]")) {
          ev.preventDefault();
          ev.stopPropagation();
          window._openSchoolVtour?.();
          return;
        }
        if (isOnGardenPost && ev.target.closest("[data-psch-garden-link]")) {
          ev.preventDefault();
          ev.stopPropagation();
          closeCampusModal(false);
          return;
        }
        if (ev.target.closest("#pschMapZoomBtn")) {
          ev.preventDefault();
          ev.stopPropagation();
          setCampusPanZoom(root, !root.classList.contains("is-scm-panzoom"));
          return;
        }
        const curSvg = root.querySelector("#pschPlanSvg");
        if (curSvg && ev.target.closest("#pschPlanSvg") && !ev.target.closest(".psch-map-node")) {
          if (ev.detail === 0 || !isNearAnyHotspot(curSvg, ev.clientX, ev.clientY, 32)) {
            ev.stopPropagation();
            if (
              ev.detail !== 0 &&
              !svgMoved &&
              window.innerWidth <= 768 &&
              !root.classList.contains("is-scm-panzoom") &&
              root.querySelector("#pschQuizStage")?.style.display !== "block" &&
              !(window.visualViewport && window.visualViewport.scale > 1.02)
            ) {
              setCampusPanZoom(root, true);
            }
          }
        }
      }, true);

      pillsList?.addEventListener("click", () => {
        window.requestAnimationFrame(() => {
          const card = stageEl?.firstElementChild;
          if (!card) return;
          const cr = card.getBoundingClientRect();
          const br = modalScroller.getBoundingClientRect();
          if (cr.bottom > br.bottom - 10 && cr.bottom <= window.innerHeight) {
            const noAnim = document.documentElement.classList.contains("a11y-no-animations");
            card.scrollIntoView({ behavior: noAnim ? "auto" : "smooth", block: "nearest" });
          }
        });
      });
    }
    return true;
  };

  const loadCampusCss = (rawHref, baseHref) => new Promise((resolve) => {
    let absHref = "";
    try { absHref = new URL(rawHref, baseHref).href; } catch (e) { resolve(); return; }
    const altHref = absHref.includes("https://cdn.jsdelivr.net/")
      ? absHref.replace("https://cdn.jsdelivr.net/", "https://fastly.jsdelivr.net/")
      : "";
    if (Array.from(document.querySelectorAll('link[rel="stylesheet"]')).some(l => l.href === absHref || (altHref && l.href === altHref))) {
      resolve();
      return;
    }
    const lnk = document.createElement("link");
    lnk.rel = "stylesheet";
    lnk.href = absHref;
    let done = false;
    const finish = () => { if (!done) { done = true; clearTimeout(tm); resolve(); } };
    const tm = setTimeout(finish, 2500);
    lnk.onload = finish;
    lnk.onerror = () => {
      if (altHref && lnk.href !== altHref) {
        lnk.onerror = finish;
        lnk.href = altHref;
      } else {
        finish();
      }
    };
    document.head.appendChild(lnk);
  });

  const runCampusExtScript = (rawSrc, baseHref) => new Promise((resolve) => {
    let absSrc = "";
    try { absSrc = new URL(rawSrc, baseHref).href; } catch (e) { resolve(false); return; }
    const tryLoad = (url, canFallback) => {
      const sc = document.createElement("script");
      sc.src = url;
      sc.async = false;
      sc.onload = () => { sc.remove(); resolve(true); };
      sc.onerror = () => {
        sc.remove();
        if (canFallback && url.includes("https://cdn.jsdelivr.net/")) {
          tryLoad(url.replace("https://cdn.jsdelivr.net/", "https://fastly.jsdelivr.net/"), false);
        } else {
          resolve(false);
        }
      };
      document.head.appendChild(sc);
    };
    tryLoad(absSrc, true);
  });

  const waitForCampusBoot = (scopeEl, timeoutMs = 6500) => new Promise((resolve) => {
    const findReady = () => {
      const r = scopeEl.querySelector?.("#pschCampusRoot") || (scopeEl.id === "pschCampusRoot" ? scopeEl : null);
      return (r && r.querySelector("#pschPillsList li")) ? r : null;
    };
    const immediate = findReady();
    if (immediate) { resolve(immediate); return; }
    let done = false;
    const finish = (res) => {
      if (done) return;
      done = true;
      mo?.disconnect();
      clearTimeout(tm);
      resolve(res);
    };
    const mo = "MutationObserver" in window
      ? new MutationObserver(() => {
          const hit = findReady();
          if (hit) finish(hit);
        })
      : null;
    if (scopeEl) mo?.observe(scopeEl, { childList: true, subtree: true });
    const tm = setTimeout(() => {
      const fallbackRoot = scopeEl?.querySelector?.("#pschCampusRoot") || (scopeEl?.id === "pschCampusRoot" ? scopeEl : null);
      finish(fallbackRoot);
    }, timeoutMs);
  });

  const renderCampusLoadError = () => {
    if (!cmBody) return;
    const keepM1 = /(?:^|[?&])m=1(?:&|$)/.test(window.location.search) ? "?m=1" : "";
    cmBody.innerHTML =
      `<div class="scm-state-box">` +
        `<div>📡 Προσωρινή αδυναμία φόρτωσης της διαδραστικής κάτοψης.</div>` +
        `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;">` +
          `<button type="button" class="scm-retry-btn" id="scm-retry-btn">Δοκιμή ξανά ↻</button>` +
          `<a class="scm-retry-btn" data-no-campus-modal="1" data-no-mbg="1" style="background:#334155;text-decoration:none;" href="${CAMPUS_PATH}${keepM1}">Άνοιγμα σελίδας ↗</a>` +
        `</div>` +
      `</div>`;
    cmBody.querySelector("#scm-retry-btn")?.addEventListener("click", () => ensureCampusLoaded());
  };

  const ensureCampusLoaded = () => {
    if (cmReady && cmRoot) return Promise.resolve(cmRoot);
    if (cmLoadPromise) return cmLoadPromise;

    if (cmBody) {
      cmBody.innerHTML =
        `<div class="scm-state-box">` +
          `<span class="scm-spinner" aria-hidden="true"></span>` +
          `<span>Φόρτωση διαδραστικής κάτοψης αυλής...</span>` +
        `</div>`;
    }

    const hasM1 = /(?:^|[?&])m=1(?:&|$)/.test(window.location.search);
    const base = location.hostname.includes("blogspot.") ? "" : "https://dimperist.blogspot.com";
    const fetchUrl = `${base}${CAMPUS_PATH}${hasM1 ? "?m=1" : ""}`;
    const resolveBase = new URL(fetchUrl, window.location.origin).href;

    cmLoadPromise = window._bgFetch(fetchUrl, {}, 9000)
      .then(r => { if (!r.ok) throw new Error("HTTP"); return r.text(); })
      .then(async (html) => {
        const doc = new DOMParser().parseFromString(html, "text/html");
        const postBody = doc.querySelector("#Blog1 .post-body, #Blog1 .entry-content") || doc.body;

        const cssLinks = Array.from(postBody.querySelectorAll('link[rel="stylesheet"][href]'));
        if (cssLinks.length) {
          await Promise.all(cssLinks.map(l => loadCampusCss(l.getAttribute("href"), resolveBase)));
        }

        postBody.querySelectorAll("style").forEach((st, idx) => {
          const sid = st.id || `psch-AsyncStyle-${idx}`;
          if (!document.getElementById(sid)) {
            const cloneSt = document.createElement("style");
            cloneSt.id = sid;
            cloneSt.textContent = st.textContent;
            document.head.appendChild(cloneSt);
          }
        });

        const scripts = Array.from(postBody.querySelectorAll("script")).filter(s => {
          const src = s.getAttribute("src") || "";
          const tx = s.textContent || "";
          if (tx.includes("_openSchoolCampus")) return false;
          if (src) return !/(?:blogblog\.com|blogger\.com\/static|core\d+\.min\.js|tidio)/i.test(src);
          return Boolean(tx.trim());
        });

        const fetchedRoot = doc.getElementById("pschCampusRoot");
        if (fetchedRoot) {
          fetchedRoot.querySelectorAll("script").forEach(n => n.remove());
          cmRoot = document.adoptNode(fetchedRoot);
          cmBody.replaceChildren(cmRoot);
        } else {
          if (!scripts.length) throw new Error("NO_ROOT");
          const frag = document.createDocumentFragment();
          Array.from(postBody.children).forEach(ch => {
            const tg = ch.tagName;
            if (tg === "SCRIPT" || tg === "STYLE" || tg === "LINK") return;
            if (tg === "DIV" && ch.style?.clear === "both" && !ch.children.length && !ch.textContent.trim()) return;
            ch.querySelectorAll?.("script").forEach(n => n.remove());
            frag.appendChild(document.adoptNode(ch));
          });
          cmBody.replaceChildren(frag);
        }

        for (let i = 0; i < scripts.length; i++) {
          const s = scripts[i];
          const extSrc = s.getAttribute("src");
          if (extSrc) {
            await runCampusExtScript(extSrc, resolveBase);
          } else if ((s.textContent || "").trim()) {
            try {
              const sc = document.createElement("script");
              sc.textContent = s.textContent;
              document.head.appendChild(sc);
              sc.remove();
            } catch (err) { console.error("Campus init error:", err); }
          }
        }

        const readyRoot = await waitForCampusBoot(cmBody, 6500);
        if (!readyRoot) throw new Error("NO_ROOT");

        cmBody.querySelectorAll("style").forEach((st, idx) => {
          const sid = st.id || `psch-InnerStyle-${idx}`;
          if (!document.getElementById(sid)) {
            st.id = sid;
            document.head.appendChild(st);
          }
        });

        cmRoot = readyRoot;
        bootCampusEnhancer(cmRoot, cmBody);
        cmReady = true;

        if (cmOv && !cmOv.hidden) {
          cmBody.scrollTop = 0;
          applyCampusMode(cmRoot, cmPendingMode);
        } else {
          resetCampusToClean(cmRoot);
        }
        return cmRoot;
      })
      .catch(err => {
        if (cmOv && !cmOv.hidden) renderCampusLoadError();
        throw err;
      })
      .finally(() => { cmLoadPromise = null; });

    return cmLoadPromise;
  };

  const syncTopUpBtn = () => {
    if (!cmTopUpBtn || !cmBody) return;
    const show = cmBody.scrollTop > 220;
    if (cmTopUpBtn.hidden === show) cmTopUpBtn.hidden = !show;
  };

  const closeCampusModal = (fromPop = false) => {
    if (!cmOv || cmOv.hidden) {
      if (fromPop !== true) window._modalBackGuard?.close("campus");
      return;
    }
    const isRealBackPop = (fromPop === true) && !(window.history.state && window.history.state._mbg === "campus");
    if (isRealBackPop && cmRoot && !document.getElementById("svt-ov")) {
      if (cmRoot.classList.contains("is-scm-panzoom")) {
        setCampusPanZoom(cmRoot, false);
        window._modalBackGuard?.open("campus", () => closeCampusModal(true), cmOv);
        return;
      }
      if (cmRoot.querySelector("#pschQuizStage")?.style.display === "block") {
        cmRoot.querySelector("[data-psch-det-close]")?.click();
        window._modalBackGuard?.open("campus", () => closeCampusModal(true), cmOv);
        return;
      }
    }

    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl && cmOv.contains(fsEl)) {
      try { (document.exitFullscreen || document.webkitExitFullscreen)?.call(document); } catch (e) {}
    }

    if (cmReady && cmRoot) resetCampusToClean(cmRoot);
    cmOv.hidden = true;
    document.body.classList.remove("campus-open");
    document.body.style.overflow = cmPrevOverflow;
    if (fromPop !== true) window._modalBackGuard?.close("campus");
    if (!document.getElementById("svt-ov")) window.SliderManager?.resume?.();
  };

  const openCampusModal = (mode = "") => {
    cmPendingMode = mode;
    injectCampusModalStyles();
    window._closeAllMenus?.();
    window.toggleSpeedDial?.(true);
    document.querySelectorAll("#main-pill-nav .dropdown").forEach(dd => {
      dd.classList.remove("is-open");
      dd.classList.add("force-closed");
      dd.querySelector(":scope > button")?.setAttribute("aria-expanded", "false");
      setTimeout(() => { if (!dd.matches(":hover")) dd.classList.remove("force-closed"); }, 180);
    });
    window._stopSchoolTts?.();
    window.SliderManager?.pause?.();

    if (!cmOv) {
      cmOv = document.createElement("div");
      cmOv.id = "scm-ov";
      cmOv.className = "scm-ov";
      cmOv.dataset.noPreview = "true";
      cmOv.hidden = true;
      cmOv.innerHTML =
        `<div class="scm-card" id="scm-card" role="dialog" aria-modal="true" aria-label="Γνωρίζω το Σχολείο μου · Διαδραστική Κάτοψη">` +
          `<div class="scm-topbar">` +
            `<div class="scm-top-left">` +
              `<span class="scm-badge">🗺️ Αυλή &amp; Χώροι</span>` +
              `<span class="scm-top-title">Γνωρίζω το Σχολείο μου · 12/Θ Δημοτικό Περίστασης</span>` +
            `</div>` +
            `<div class="scm-top-acts">` +
              `<button type="button" class="scm-btn is-purple" data-open-vtour="1" title="Είσοδος στην 3D Αίθουσα Βιβλιοθήκης">🥽 <span class="scm-hide-xs">3D Βιβλιοθήκη</span></button>` +
              `<button type="button" class="scm-btn is-ico" id="scm-top-up" title="Πάνω στον Χάρτη" aria-label="Πάνω στον Χάρτη" hidden>⬆</button>` +
              `<button type="button" class="scm-btn is-ico" id="scm-fs" title="Πλήρης Οθόνη" aria-label="Πλήρης Οθόνη">⛶</button>` +
              `<button type="button" class="scm-btn is-close" id="scm-close" title="Κλείσιμο" aria-label="Κλείσιμο">✕</button>` +
            `</div>` +
          `</div>` +
          `<div class="scm-body" id="scm-body"></div>` +
        `</div>`;
      document.body.appendChild(cmOv);

      cmBody = cmOv.querySelector("#scm-body");
      cmTopUpBtn = cmOv.querySelector("#scm-top-up");
      if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) {
        cmOv.querySelector("#scm-fs").hidden = true;
      }

      let scRaf = 0;
      cmBody.addEventListener("scroll", () => {
        if (!scRaf) scRaf = window.requestAnimationFrame(() => { scRaf = 0; syncTopUpBtn(); });
      }, { passive: true });

      cmOv.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (ev.target === cmOv || ev.target.closest("#scm-close")) {
          ev.preventDefault();
          closeCampusModal(false);
          return;
        }
        if (ev.target.closest("[data-open-vtour]")) {
          ev.preventDefault();
          ev.stopPropagation();
          window._openSchoolVtour?.();
          return;
        }
        if (ev.target.closest("#scm-top-up")) {
          ev.preventDefault();
          const noAnim = document.documentElement.classList.contains("a11y-no-animations");
          cmBody.scrollTo({ top: 0, behavior: noAnim ? "auto" : "smooth" });
          return;
        }
        if (ev.target.closest("#scm-fs")) {
          const cardEl = cmOv.querySelector("#scm-card");
          try {
            const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
            if (!fsEl) (cardEl.requestFullscreen || cardEl.webkitRequestFullscreen)?.call(cardEl);
            else (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
          } catch (e) {}
        }
      });
    }

    if (!cmOv.hidden) {
      if (cmReady && cmRoot) {
        cmBody.scrollTop = 0;
        syncTopUpBtn();
        applyCampusMode(cmRoot, mode);
      }
      return;
    }

    cmPrevOverflow = document.body.style.overflow;
    cmOv.hidden = false;
    document.body.classList.add("campus-open");
    document.body.style.overflow = "hidden";
    window._modalBackGuard?.open("campus", () => closeCampusModal(true), cmOv);

    cmBody.scrollTop = 0;
    syncTopUpBtn();

    if (cmReady && cmRoot) {
      window.requestAnimationFrame(() => applyCampusMode(cmRoot, mode));
    } else {
      ensureCampusLoaded().catch(() => {});
    }
  };

  window._isCampusUrl = (u) => typeof u === "string" && u.includes(CAMPUS_PATH);
  window._openSchoolCampus = openCampusModal;
  window._interceptCampusUrl = (u) => {
    if (!window._isCampusUrl(u) || rawPath === CAMPUS_PATH) return false;
    openCampusModal(extractCampusMode(u));
    return true;
  };

  document.addEventListener("click", (e) => {
    if (e.defaultPrevented) return;
    const explicit = e.target.closest?.("[data-open-campus]");
    const link = !explicit ? e.target.closest?.('a[href*="/p/pschcampusroot-pschcampusroot-box.html"]') : null;
    const trig = explicit || link;
    if (!trig || trig.hasAttribute?.("data-no-campus-modal")) return;
    if (trig.tagName === "A" && (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || (trig.target && trig.target !== "_self"))) return;
    if (!explicit && rawPath === CAMPUS_PATH) return;
    e.preventDefault();
    e.stopPropagation();
    if (navigator.vibrate && window.matchMedia?.("(pointer: coarse)").matches) navigator.vibrate(10);
    openCampusModal(extractCampusMode(link?.href || "", explicit?.dataset?.openCampus || ""));
  }, true);

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !cmOv || cmOv.hidden || document.getElementById("svt-ov")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (cmRoot?.classList.contains("is-scm-panzoom")) {
      setCampusPanZoom(cmRoot, false);
      return;
    }
    if (cmRoot?.querySelector("#pschQuizStage")?.style.display === "block") {
      cmRoot.querySelector("[data-psch-det-close]")?.click();
      return;
    }
    closeCampusModal(false);
  }, true);

  const mountCtxBanner = () => {
    const cfg = CTX_ROUTES[rawPath];
    if (!cfg || document.getElementById("campus-ctx-wrap")) return;
    const postBody = document.querySelector("#Blog1 .post-body, #Blog1 .entry-content");
    if (!postBody || !postBody.parentNode) return;

    const keepM1 = /(?:^|[?&])m=1(?:&|$)/.test(window.location.search) ? "?m=1" : "";
    const wrap = document.createElement("aside");
    wrap.id = "campus-ctx-wrap";
    wrap.className = `campus-ctx-wrap is-${cfg.pos}`;
    wrap.setAttribute("data-no-preview", "true");
    wrap.innerHTML =
      `<a class="campus-ctx-card ${cfg.cls}" href="${CAMPUS_PATH}${keepM1}${cfg.mode}" aria-haspopup="dialog">` +
        `<span class="ccx-main">` +
          `<span class="ccx-ic" aria-hidden="true">${cfg.ic}</span>` +
          `<span class="ccx-copy">` +
            `<span class="ccx-badge">${cfg.badge}</span>` +
            `<span class="ccx-title">${cfg.title}</span>` +
            `<span class="ccx-sub">${cfg.sub}</span>` +
          `</span>` +
        `</span>` +
        `<span class="ccx-cta">${cfg.cta}</span>` +
      `</a>`;

    if (cfg.pos === "top") {
      postBody.parentNode.insertBefore(wrap, postBody);
    } else {
      const aiHelper = document.getElementById("ai-page-helper-wrap");
      if (aiHelper && aiHelper.parentNode === postBody.parentNode) postBody.parentNode.insertBefore(wrap, aiHelper);
      else postBody.after(wrap);
    }
  };

  const initStandaloneIfDirect = () => {
    const postArea = document.querySelector("#Blog1 .post-body, #Blog1 .entry-content, #Blog1");
    if (!postArea) return false;
    waitForCampusBoot(postArea, 6500).then((directRoot) => {
      if (!directRoot) return;
      bootCampusEnhancer(directRoot, null);
      const syncDirectHash = () => {
        const m = extractCampusMode(window.location.href);
        if (m) applyCampusMode(directRoot, m);
      };
      syncDirectHash();
      window.addEventListener("hashchange", syncDirectHash);
    });
    return true;
  };

  const initAll = () => {
    mountCtxBanner();
    if (rawPath === CAMPUS_PATH && !initStandaloneIfDirect()) {
      setTimeout(initStandaloneIfDirect, 250);
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll, { once: true });
  } else {
    initAll();
  }
})();
