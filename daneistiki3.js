/* === DANEISTIKI1.MIN.JS — HYBRID ZERO-SDK CATALOG + ISBN BARCODE + LOANS SUITE === */
;(() => {
  "use strict";

  const FB_CONFIG = {
    apiKey: "AIzaSyA22VlZfl4-n_hFMC78i2pQDAQlF9SiO0Y",
    authDomain: "daneistiki.firebaseapp.com",
    projectId: "daneistiki",
    storageBucket: "daneistiki.firebasestorage.app",
    messagingSenderId: "681571291579",
    appId: "1:681571291579:web:9557da35ae7670fb67b49e"
  };
  const DB_CANDIDATES = [
    "https://daneistiki-default-rtdb.europe-west1.firebasedatabase.app",
    "https://daneistiki-default-rtdb.firebaseio.com"
  ];
  const CLOUD_WORKER = "https://school-album-uploader.valantish.workers.dev";
  const CLASSES = ["Α1", "Α2", "Β1", "Β2", "Γ1", "Γ2", "Δ1", "Δ2", "Ε1", "Ε2", "Στ1", "Στ2", "Εκπ/κός"];

  const CAT_META = {
    ab:       { lbl: "Α'–Β' Τάξη", prefix: "ΑΒ", color: "#d97706", stems: ["πρωτακ", "α δημοτ", "β δημοτ"] },
    gd:       { lbl: "Γ'–Δ' Τάξη", prefix: "ΓΔ", color: "#059669", stems: ["γ δημοτ", "δ δημοτ"] },
    est:      { lbl: "Ε'–Στ' Τάξη", prefix: "ΕΣΤ", color: "#1d4ed8", stems: ["ε δημοτ", "στ δημοτ", "εφηβ"] },
    animals:  { lbl: "Ζώα", prefix: "ΖΩ", color: "#16a34a", stems: ["ζωα", "ζωο", "σκυλ", "γατ", "αρκουδ", "λυκο", "λιονταρ", "πουλι", "δελφιν", "αλεπ", "λαγο", "χελων", "ποντικ", "δεινοσαυρ", "μελισσ"] },
    fairy:    { lbl: "Παραμύθια", prefix: "Π", color: "#7c3aed", stems: ["παραμυθ", "μαγισσ", "πριγκιπ", "δρακ", "βασιλ", "νεραιδ", "ξωτικ", "καστρ", "πειρατ", "μυθ"] },
    emotions: { lbl: "Συναισθήματα", prefix: "ΣΥΝ", color: "#e11d48", stems: ["αγαπ", "φιλι", "θυμ", "φοβ", "χαρ", "λυπ", "συναισθημ", "καρδι", "μοναξ", "ονειρ", "θαρρ", "εκφοβισμ"] },
    nature:   { lbl: "Φύση & Γνώσεις", prefix: "ΓΝ", color: "#0284c7", stems: ["φυση", "δασ", "θαλασσ", "πλανητ", "διαστημ", "επιστημ", "οικολογ", "ανακυκλωσ", "δεντρ", "ουραν", "καιρ"] },
    hist:     { lbl: "Μυθολογία & Ιστορία", prefix: "ΙΣΤ", color: "#9a3412", stems: ["ιστορ", "μυθολογ", "ηρακλ", "οδυσσε", "αρχαι", "ελλαδ", "1821", "1940", "βυζαντ", "τροι", "θησε"] }
  };

  const LS_KEYS = {
    dbUrl: "dl_db_url_v1",
    catTs: "dl_cat_ts_v1",
    catData: "dl_cat_data_v1",
    favs: "dl_favs_v1",
    read: "dl_read_v1",
    holdsRate: "dl_holds_rate_v1"
  };

  const EN_TO_EL = { a:"α",b:"β",c:"ψ",d:"δ",e:"ε",f:"φ",g:"γ",h:"η",i:"ι",j:"ξ",k:"κ",l:"λ",m:"μ",n:"ν",o:"ο",p:"π",r:"ρ",s:"σ",t:"τ",u:"θ",v:"ω",w:"σ",x:"χ",y:"υ",z:"ζ" };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ς/g, "σ").trim();
  const toGreeklishAlt = (s) => (/^[a-z]+$/.test(s) && !s.includes("q")) ? s.replace(/[a-z]/g, c => EN_TO_EL[c] || c) : "";
  const makeSlug = (s) => norm(s).replace(/[^\p{L}\p{N}]+/gu, "-").replace(/(^-|-$)+/g, "");

  const readSet = (key) => {
    try { return new Set(JSON.parse(localStorage.getItem(key) || "[]")); } catch (e) { return new Set(); }
  };
  const writeSet = (key, set) => {
    try { localStorage.setItem(key, JSON.stringify(Array.from(set))); } catch (e) {}
  };

  /* --- ΚΑΤΑΣΤΑΣΗ ΕΦΑΡΜΟΓΗΣ --- */
  const STATE = {
    dbUrl: localStorage.getItem(LS_KEYS.dbUrl) || DB_CANDIDATES[0],
    meta: { ts: 0, holdsOn: true, goal: 0, readTotal: 0 },
    books: [],
    filtered: [],
    renderCursor: 0,
    BATCH: 36,
    view: "all",
    onlyAvail: false,
    cat: "all",
    query: "",
    featuredBook: null,
    favs: readSet(LS_KEYS.favs),
    read: readSet(LS_KEYS.read),
    fbDb: null,
    fbAuth: null,
    adminUser: null,
    loans: {},
    holds: {},
    roster: {},
    activeScanStream: null
  };

  /* --- TOAST & BACK-BUTTON GUARD --- */
  let toastTimer = 0;
  const showToast = (msg, warn = false) => {
    let el = document.getElementById("dl-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "dl-toast";
      document.body.appendChild(el);
    }
    clearTimeout(toastTimer);
    el.textContent = msg;
    el.className = warn ? "is-show is-warn" : "is-show";
    toastTimer = setTimeout(() => el.classList.remove("is-show"), 3400);
  };

const modalStack = [];
  let ignoreNextPop = false;
  const syncModalLock = () => {
    document.documentElement.classList.toggle("dl-modal-lock", modalStack.length > 0);
  };
  const getCleanBaseUrl = () => {
    const u = new URL(location.href);
    u.searchParams.delete("book");
    return u.pathname + u.search + u.hash;
  };
  const pushBackGuard = (id, closeFn, targetUrl = "") => {
    const hadGuardedSlot = Boolean(history.state && history.state._dlModal);
    const idx = modalStack.findIndex(x => x.id === id);
    if (idx !== -1) modalStack.splice(idx, 1);
    modalStack.push({ id, closeFn });
    syncModalLock();
    const urlToSet = targetUrl || (location.pathname + location.search + location.hash);
    try {
      if (hadGuardedSlot) history.replaceState({ _dlModal: id }, "", urlToSet);
      else history.pushState({ _dlModal: id }, "", urlToSet);
    } catch (e) {}
  };
  const popBackGuard = (id, fromPop = false, keepHistorySlot = false) => {
    const idx = modalStack.findIndex(x => x.id === id);
    if (idx !== -1) modalStack.splice(idx, 1);
    syncModalLock();
    if (!fromPop && !keepHistorySlot && modalStack.length === 0) {
      if (history.state && history.state._dlModal) {
        ignoreNextPop = true;
        try { history.back(); } catch (e) { ignoreNextPop = false; }
        setTimeout(() => { ignoreNextPop = false; }, 320);
      } else if (new URL(location.href).searchParams.has("book")) {
        try { history.replaceState(null, "", getCleanBaseUrl()); } catch (e) {}
      }
    }
  };
  window.addEventListener("popstate", () => {
    if (ignoreNextPop) { ignoreNextPop = false; return; }
    const top = modalStack.pop();
    syncModalLock();
    if (top) top.closeFn(true);
  });

  /* --- ΑΥΤΟΜΑΤΟΣ ΕΝΤΟΠΙΣΜΟΣ ΒΑΣΗΣ & 0ms CACHING --- */
  const fetchJson = async (url, timeoutMs = 5500) => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const r = await fetch(url, { signal: ctrl.signal });
      if (!r.ok) throw new Error("HTTP_" + r.status);
      return await r.json();
    } finally {
      clearTimeout(t);
    }
  };

  const resolveDbAndMeta = async () => {
    const order = [STATE.dbUrl, ...DB_CANDIDATES.filter(u => u !== STATE.dbUrl)];
    for (let i = 0; i < order.length; i++) {
      try {
        const m = await fetchJson(`${order[i]}/meta.json`, 4000);
        if (order[i] !== STATE.dbUrl) {
          STATE.dbUrl = order[i];
          try { localStorage.setItem(LS_KEYS.dbUrl, STATE.dbUrl); } catch (e) {}
        }
        return m || { ts: 0, holdsOn: true, goal: 0, readTotal: 0 };
      } catch (e) {}
    }
    return null;
  };

  const prepareBook = (id, raw) => {
    const copies = Math.max(1, parseInt(raw.copies, 10) || 1);
    const avail = Math.max(0, Math.min(copies, raw.avail !== undefined ? parseInt(raw.avail, 10) : copies));
    const title = String(raw.t || "Χωρίς Τίτλο").trim();
    const author = String(raw.a || "").trim();
    const code = String(raw.code || "").trim();
    const age = raw.age || "all";
    const cat = raw.c || "fairy";
    const searchStr = norm(`${title} ${author} ${code} ${raw.isbn || ""} ${raw.pub || ""}`);
    return {
      id,
      t: title,
      a: author,
      c: cat,
      age,
      code,
      isbn: String(raw.isbn || ""),
      pub: String(raw.pub || ""),
      pages: parseInt(raw.pages, 10) || 0,
      desc: String(raw.desc || ""),
      img: String(raw.img || ""),
      ebook: String(raw.ebook || ""),
      copies,
      avail,
      due: String(raw.due || ""),
      added: Number(raw.added) || 0,
      slug: makeSlug(title) || id,
      _s: searchStr
    };
  };

  /* --- LAZY ΦΟΡΤΩΣΗ CUSTOM ΕΞΩΦΥΛΛΩΝ (fb:bookId) --- */
  const coverMem = new Map();
  let coverObs = null;
const loadFbCoverNow = (imgEl, bookId) => {
    fetchJson(`${STATE.dbUrl}/covers/${encodeURIComponent(bookId)}.json`, 5000)
      .then(d => {
        if (d?.data) {
          coverMem.set(bookId, d.data);
          imgEl.src = d.data;
        }
      }).catch(() => {});
  };

  const observeLazyCover = (imgEl, bookId, immediate = false) => {
    if (coverMem.has(bookId)) {
      imgEl.src = coverMem.get(bookId);
      return;
    }
    if (immediate || !("IntersectionObserver" in window)) {
      loadFbCoverNow(imgEl, bookId);
      return;
    }
    imgEl.dataset.fbCover = bookId;
    if (!coverObs) {
      coverObs = new IntersectionObserver((entries) => {
        entries.forEach(en => {
          if (!en.isIntersecting) return;
          const im = en.target;
          const bid = im.dataset.fbCover;
          coverObs.unobserve(im);
          if (bid) loadFbCoverNow(im, bid);
        });
      }, { rootMargin: "250px 0px" });
    }
    coverObs.observe(imgEl);
  };

  const loadCatalog = async (forceNet = false) => {
    let cachedObj = null;
    try {
      const raw = localStorage.getItem(LS_KEYS.catData);
      if (raw) cachedObj = JSON.parse(raw);
    } catch (e) {}

    if (cachedObj && typeof cachedObj === "object" && !forceNet) {
      hydrateBooksMap(cachedObj);
    }

    const remoteMeta = await resolveDbAndMeta();
    if (remoteMeta) {
      STATE.meta = {
        ts: Number(remoteMeta.ts) || 0,
        holdsOn: remoteMeta.holdsOn !== false,
        goal: Number(remoteMeta.goal) || 0,
        readTotal: Number(remoteMeta.readTotal) || 0
      };
      renderGoalBar();
    }

  const rawLocalTs = localStorage.getItem(LS_KEYS.catTs);
    if (!forceNet && cachedObj && remoteMeta && rawLocalTs !== null && STATE.meta.ts === Number(rawLocalTs)) {
      checkUrlDeepLink();
      return;
    }

    try {
      const freshMap = (await fetchJson(`${STATE.dbUrl}/catalog.json`, 7000)) || {};
      hydrateBooksMap(freshMap);
      try {
        localStorage.setItem(LS_KEYS.catData, JSON.stringify(freshMap));
        localStorage.setItem(LS_KEYS.catTs, String(STATE.meta.ts || 0));
      } catch (e) {}
    } catch (e) {
      if (!cachedObj) hydrateBooksMap({});
    }
    checkUrlDeepLink();
  };

  const hydrateBooksMap = (mapObj) => {
    const arr = [];
    Object.keys(mapObj || {}).forEach(k => {
      if (mapObj[k] && typeof mapObj[k] === "object") arr.push(prepareBook(k, mapObj[k]));
    });
    arr.sort((a, b) => (b.added - a.added) || a.t.localeCompare(b.t, "el"));
    STATE.books = arr;
    pickFeaturedBook(false);
    syncCountersUI();
    applyFilters();
  };

  /* --- FEATURED BANNER & COUNTERS --- */
  const renderGoalBar = () => {
    const ws = document.getElementById("dl-workspace");
    if (!ws) return;
    let bar = document.getElementById("dl-goal-bar");
    const goal = STATE.meta.goal || 0;
    if (goal <= 0) {
      if (bar) bar.hidden = true;
      return;
    }
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "dl-goal-bar";
      bar.className = "dl-goal-bar";
      bar.innerHTML = `<span id="dl-goal-txt"></span><div class="dl-goal-track"><div class="dl-goal-fill" id="dl-goal-fill"></div></div>`;
      ws.insertBefore(bar, ws.firstChild);
    }
    bar.hidden = false;
    const readCnt = STATE.meta.readTotal || 0;
    const ratio = Math.min(1, Math.max(0, readCnt / goal));
    document.getElementById("dl-goal-txt").textContent = `🌡️ Σχολικός Στόχος Ανάγνωσης: ${readCnt} / ${goal} βιβλία`;
    document.getElementById("dl-goal-fill").style.transform = `scaleX(${ratio.toFixed(3)})`;
  };

  const pickFeaturedBook = (avoidCurrent = true) => {
    const availPool = STATE.books.filter(b => b.avail > 0);
    const pool = availPool.length ? availPool : STATE.books;
    const featSec = document.getElementById("dl-featured");
    if (!featSec) return;

    if (!pool.length) {
      STATE.featuredBook = null;
      document.getElementById("dl-feat-cover").innerHTML = "📚";
      document.getElementById("dl-feat-shelf").textContent = "🟢 Έτοιμη";
      document.getElementById("dl-feat-title").textContent = "Καλωσορίσατε στη Δανειστική Βιβλιοθήκη του Σχολείου μας!";
      document.getElementById("dl-feat-open").textContent = "🔐 Προσθήκη 1ου Βιβλίου";
      document.getElementById("dl-feat-next").hidden = true;
      return;
    }

    let candidates = pool;
    if (avoidCurrent && STATE.featuredBook && pool.length > 1) {
      candidates = pool.filter(b => b.id !== STATE.featuredBook.id);
    }
    const pick = avoidCurrent
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : candidates[Math.floor(Date.now() / 86400000) % candidates.length];

    STATE.featuredBook = pick;
    const covEl = document.getElementById("dl-feat-cover");
    if (pick.img && !pick.img.startsWith("fb:")) {
      covEl.innerHTML = `<img src="${esc(pick.img)}" alt="" decoding="async">`;
 } else if (pick.img.startsWith("fb:")) {
      covEl.innerHTML = `<img alt="" decoding="async">`;
      observeLazyCover(covEl.firstElementChild, pick.img.slice(3), true);
    } else {
      covEl.textContent = "📖";
    }
    document.getElementById("dl-feat-shelf").textContent = pick.avail > 0
      ? `🟢 Στο ράφι${pick.code ? " · " + pick.code : ""}`
      : `🟠 Δανεισμένο${pick.due ? " έως " + pick.due : ""}`;
    document.getElementById("dl-feat-title").textContent = pick.a ? `${pick.t} — ${pick.a}` : pick.t;
    document.getElementById("dl-feat-open").textContent = "📖 Καρτέλα Βιβλίου";
    document.getElementById("dl-feat-next").hidden = pool.length <= 1;
  };

  const syncCountersUI = () => {
    const total = STATE.books.length;
    const availCnt = STATE.books.reduce((n, b) => n + (b.avail > 0 ? 1 : 0), 0);
    const pill = document.getElementById("dl-stats-pill");
    if (pill) pill.textContent = String(total);
    const favEl = document.getElementById("dl-fav-cnt");
    if (favEl) favEl.textContent = String(STATE.favs.size);
    const readEl = document.getElementById("dl-read-cnt");
    if (readEl) readEl.textContent = String(STATE.read.size);
    const sub = document.getElementById("dl-substatus-pill");
    if (sub) {
      sub.textContent = total > 0
        ? `🟢 ${availCnt} διαθέσιμα στο ράφι · ${total} συνολικά βιβλία`
        : "📚 Η βιβλιοθήκη είναι έτοιμη για καταχώριση βιβλίων";
    }
  };

  /* --- ΦΙΛΤΡΑΡΙΣΜΑ & CHUNKED RENDERING (120FPS) --- */
/* --- ΦΙΛΤΡΑΡΙΣΜΑ, ΑΥΤΟΜΑΤΗ ΚΑΤΗΓΟΡΙΟΠΟΙΗΣΗ & CHUNKED RENDERING (120FPS) --- */
  const guessBookCategory = (title, desc = "") => {
    const txt = norm(`${title} ${desc}`);
    const order = ["hist", "animals", "nature", "emotions", "fairy"];
    for (let i = 0; i < order.length; i++) {
      const k = order[i];
      if (CAT_META[k].stems.some(st => txt.includes(st))) return k;
    }
    return "fairy";
  };

  const matchesCat = (b, catKey) => {
    if (catKey === "all") return true;
    if (catKey === "ab" || catKey === "gd" || catKey === "est") {
      return b.age === catKey || b.c === catKey;
    }
    if (b.c === catKey) return true;
    const stems = CAT_META[catKey]?.stems;
    return Boolean(stems && stems.some(st => b._s.includes(st)));
  };

  const applyFilters = () => {
    const rawQ = norm(STATE.query);
    const tokens = rawQ ? rawQ.split(/\s+/).filter(Boolean).map(t => ({ t, alt: toGreeklishAlt(t) })) : [];

    STATE.filtered = STATE.books.filter(b => {
      if (STATE.onlyAvail && b.avail <= 0) return false;
      if (STATE.view === "favs" && !STATE.favs.has(b.id)) return false;
      if (STATE.view === "read" && !STATE.read.has(b.id)) return false;
      if (!matchesCat(b, STATE.cat)) return false;
      if (tokens.length) {
        for (let i = 0; i < tokens.length; i++) {
          const tk = tokens[i];
          if (!b._s.includes(tk.t) && !(tk.alt && b._s.includes(tk.alt))) return false;
        }
      }
      return true;
    });

    const grid = document.getElementById("dl-grid");
    if (!grid) return;
    coverObs?.disconnect();
    grid.textContent = "";
    STATE.renderCursor = 0;

    if (!STATE.filtered.length) {
      const empty = document.createElement("div");
      empty.className = "dl-empty-box";
      if (!STATE.books.length) {
        empty.innerHTML = `<div style="font-size:40px">📚</div><h3>Η Δανειστική Βιβλιοθήκη είναι έτοιμη!</h3><p>Πατήστε «Διαχείριση» για να προσθέσετε ή να σκανάρετε με την κάμερα τα πρώτα σας βιβλία.</p><button type="button" class="dl-btn primary" data-open-admin="1">🔐 Άνοιγμα Διαχείρισης</button>`;
      } else {
        empty.innerHTML = `<div style="font-size:36px">🔍</div><h3>Δεν βρέθηκαν βιβλία</h3><p>Δοκιμάστε άλλη λέξη ή αλλάξτε φίλτρο κατηγορίας.</p>`;
      }
      grid.appendChild(empty);
      return;
    }
    renderNextBatch();
  };

  const createBookCard = (b) => {
    const isFav = STATE.favs.has(b.id);
    const isRead = STATE.read.has(b.id);
    const isAvail = b.avail > 0;
    const card = document.createElement("article");
    card.className = "dl-card" + (isRead ? " is-read-card" : "") + (!isAvail ? " is-out-card" : "");
    card.dataset.bid = b.id;

    const lvlCls = (b.age === "ab" || b.age === "gd" || b.age === "est") ? ` lvl-${b.age}` : "";
    const shelfTxt = isAvail ? "🟢 Στο ράφι" : (b.due ? `🟠 Έως ${b.due}` : "🟠 Δανεισμένο");

    card.innerHTML =
      `<div class="dl-cover-box">` +
        `<button type="button" class="dl-card-act is-read-btn${isRead ? " is-on-read" : ""}" data-act="read" title="Το διάβασα!">✓</button>` +
        `<button type="button" class="dl-card-act is-fav-btn${isFav ? " is-on-fav" : ""}" data-act="fav" title="Αγαπημένο">♥</button>` +
        `<span class="dl-shelf-tag${isAvail ? "" : " is-out"}">${esc(shelfTxt)}</span>` +
        (b.code ? `<span class="dl-code-pill${lvlCls}">${esc(b.code)}</span>` : "") +
      `</div>` +
      `<div class="dl-card-info">` +
        `<h3 class="dl-card-title">${esc(b.t)}</h3>` +
        (b.a ? `<span class="dl-card-author">${esc(b.a)}</span>` : "") +
      `</div>`;

    const covBox = card.firstElementChild;
    if (b.img) {
      const im = document.createElement("img");
      im.loading = "lazy";
      im.decoding = "async";
      im.alt = b.t;
      im.onerror = () => im.replaceWith(makeFallbackCover(b.t));
      if (b.img.startsWith("fb:")) observeLazyCover(im, b.img.slice(3));
      else im.src = b.img;
      covBox.insertBefore(im, covBox.firstChild);
    } else {
      covBox.insertBefore(makeFallbackCover(b.t), covBox.firstChild);
    }
    return card;
  };

  const makeFallbackCover = (title) => {
    const d = document.createElement("div");
    d.className = "dl-cover-fallback";
    d.innerHTML = `<span>📖</span><div>${esc(title.slice(0, 48))}</div>`;
    return d;
  };

  const renderNextBatch = () => {
    const grid = document.getElementById("dl-grid");
    if (!grid || STATE.renderCursor >= STATE.filtered.length) return;
    const end = Math.min(STATE.renderCursor + STATE.BATCH, STATE.filtered.length);
    const frag = document.createDocumentFragment();
    for (let i = STATE.renderCursor; i < end; i++) {
      frag.appendChild(createBookCard(STATE.filtered[i]));
    }
    STATE.renderCursor = end;
    grid.appendChild(frag);
  };

  /* --- MODAL ΚΑΡΤΕΛΑΣ ΒΙΒΛΙΟΥ & ΚΡΑΤΗΣΗ ΑΠΟ ΤΟ ΣΠΙΤΙ --- */
 const closeBookModal = (fromPop = false, keepHistorySlot = false) => {
    const root = document.getElementById("dl-modal-root");
    if (root) root.textContent = "";
    popBackGuard("book", fromPop, keepHistorySlot);
  };

  const openBookModal = (book) => {
    if (!book) return;
    const root = document.getElementById("dl-modal-root");
    if (!root) return;
    const isAvail = book.avail > 0;
    const isFav = STATE.favs.has(book.id);
    const isRead = STATE.read.has(book.id);
    const catLbl = CAT_META[book.c]?.lbl || "Βιβλίο";
    const ageLbl = CAT_META[book.age]?.lbl || "Όλες οι Τάξεις";

    const u = new URL(location.href);
    u.searchParams.set("book", book.slug);
    const bookUrl = u.pathname + u.search;

    root.innerHTML =
      `<div class="dl-overlay" id="dl-book-ov">` +
        `<div class="dl-modal-card" role="dialog" aria-modal="true">` +
          `<button type="button" class="dl-close-x" id="dl-m-close" aria-label="Κλείσιμο">&times;</button>` +
          `<div class="dl-m-top">` +
            `<div class="dl-m-cover" id="dl-m-cov"></div>` +
            `<div class="dl-m-meta">` +
              `<div class="dl-m-badges">` +
                `<span class="dl-pill ${isAvail ? "ok" : "out"}">${isAvail ? `🟢 Στο ράφι (${book.avail}/${book.copies})` : `🟠 Δανεισμένο${book.due ? " · έως " + esc(book.due) : ""}`}</span>` +
                (book.code ? `<span class="dl-pill">📍 Ράφι: ${esc(book.code)}</span>` : "") +
                `<span class="dl-pill">🎒 ${esc(ageLbl)}</span>` +
                `<span class="dl-pill">🏷️ ${esc(catLbl)}</span>` +
              `</div>` +
              `<h2 class="dl-m-title">${esc(book.t)}</h2>` +
              (book.a ? `<p class="dl-m-author">✍️ ${esc(book.a)}${book.pub ? " · Εκδ. " + esc(book.pub) : ""}${book.pages ? ` · ${book.pages} σελ.` : ""}</p>` : "") +
            `</div>` +
          `</div>` +
          (book.desc ? `<div class="dl-m-desc">${esc(book.desc)}</div>` : "") +
          `<div class="dl-m-actions">` +
            (STATE.meta.holdsOn && isAvail ? `<button type="button" class="dl-btn primary" id="dl-m-hold-trig">🎒 Κράτηση για το Σχολείο</button>` : "") +
            (book.ebook ? `<a class="dl-btn" href="${esc(book.ebook)}" target="_blank" rel="noopener">💻 Ανάγνωση e-Book</a>` : "") +
            `<button type="button" class="dl-btn" id="dl-m-fav">${isFav ? "❤️ Στα Αγαπημένα" : "🤍 Αγαπημένο"}</button>` +
            `<button type="button" class="dl-btn" id="dl-m-read">${isRead ? "✅ Διαβασμένο" : "☑️ Το διάβασα"}</button>` +
            `<button type="button" class="dl-btn" id="dl-m-share">🔗 Σύνδεσμος</button>` +
            (STATE.adminUser ? `<button type="button" class="dl-btn green" id="dl-m-adm-loan">⚡ Δανεισμός</button><button type="button" class="dl-btn amber" id="dl-m-adm-edit">✏️ Επεξεργασία</button>` : "") +
          `</div>` +
          `<div class="dl-hold-box" id="dl-hold-box" hidden>` +
            `<div style="font-size:13px;font-weight:800;margin-bottom:8px;">🎒 Κράτηση Βιβλίου (Παραλαβή στο σχολείο)</div>` +
            `<div class="dl-form-row">` +
              `<input type="text" class="dl-inp" id="dl-hold-name" maxlength="38" placeholder="Μικρό όνομα & αρχικό (π.χ. Γιώργος Κ.)">` +
              `<select class="dl-sel" id="dl-hold-cls">${CLASSES.map(c => `<option value="${c}">Τμήμα ${c}</option>`).join("")}</select>` +
            `</div>` +
            `<button type="button" class="dl-btn green" id="dl-hold-send" style="width:100%;">✅ Αποστολή Κράτησης</button>` +
          `</div>` +
        `</div>` +
      `</div>`;

    const mCov = document.getElementById("dl-m-cov");
  if (book.img) {
      const im = document.createElement("img");
      im.alt = book.t;
      if (book.img.startsWith("fb:")) observeLazyCover(im, book.img.slice(3), true);
      else im.src = book.img;
      mCov.appendChild(im);
    } else {
      mCov.appendChild(makeFallbackCover(book.t));
    }

    pushBackGuard("book", closeBookModal, bookUrl);

    document.getElementById("dl-book-ov").addEventListener("click", (e) => {
      if (e.target.id === "dl-book-ov" || e.target.closest("#dl-m-close")) closeBookModal();
    });
    document.getElementById("dl-m-fav")?.addEventListener("click", (e) => {
      toggleSetItem(STATE.favs, LS_KEYS.favs, book.id);
      e.currentTarget.textContent = STATE.favs.has(book.id) ? "❤️ Στα Αγαπημένα" : "🤍 Αγαπημένο";
      syncCountersUI();
      applyFilters();
    });
    document.getElementById("dl-m-read")?.addEventListener("click", (e) => {
      toggleSetItem(STATE.read, LS_KEYS.read, book.id);
      e.currentTarget.textContent = STATE.read.has(book.id) ? "✅ Διαβασμένο" : "☑️ Το διάβασα";
      syncCountersUI();
      applyFilters();
    });
    document.getElementById("dl-m-share")?.addEventListener("click", async () => {
      const shareUrl = location.href;
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast("✅ Ο σύνδεσμος του βιβλίου αντιγράφηκε!");
      } catch (e) {
        showToast(shareUrl);
      }
    });
    document.getElementById("dl-m-hold-trig")?.addEventListener("click", () => {
      const hb = document.getElementById("dl-hold-box");
      hb.hidden = !hb.hidden;
      if (!hb.hidden) document.getElementById("dl-hold-name")?.focus();
    });
    document.getElementById("dl-hold-send")?.addEventListener("click", async (e) => {
      const student = document.getElementById("dl-hold-name").value.trim();
      const cls = document.getElementById("dl-hold-cls").value;
      if (student.length < 2) { showToast("✍️ Γράψτε το μικρό όνομα μαθητή!", true); return; }

      let recent = [];
      try { recent = JSON.parse(localStorage.getItem(LS_KEYS.holdsRate) || "[]").filter(t => Date.now() - t < 86400000); } catch (err) {}
      if (recent.length >= 2) { showToast("⏳ Έχετε ήδη κάνει 2 κρατήσεις σήμερα!", true); return; }

      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = "Αποστολή...";
      try {
        const r = await fetch(`${STATE.dbUrl}/holds.json`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookId: book.id, bookTitle: book.t, code: book.code || "", student, cls, ts: Date.now() })
        });
        if (!r.ok) throw new Error("HOLD_FAIL");
        recent.push(Date.now());
        try { localStorage.setItem(LS_KEYS.holdsRate, JSON.stringify(recent)); } catch (err) {}
        showToast("🎒 Η κράτηση στάλθηκε στον υπεύθυνο βιβλιοθήκης!");
        closeBookModal();
      } catch (err) {
        showToast("⚠️ Αδυναμία αποστολής κράτησης.", true);
        btn.disabled = false;
        btn.textContent = "✅ Αποστολή Κράτησης";
      }
    });

  document.getElementById("dl-m-adm-loan")?.addEventListener("click", () => {
      closeBookModal(false, true);
      openAdminDrawer("loans", book.id);
    });
    document.getElementById("dl-m-adm-edit")?.addEventListener("click", () => {
      closeBookModal(false, true);
      openAdminDrawer("add", book.id);
    });
  };

  const checkUrlDeepLink = () => {
    const slug = new URL(location.href).searchParams.get("book");
    if (!slug || !STATE.books.length || document.getElementById("dl-book-ov")) return;
    const hit = STATE.books.find(b => b.slug === slug || b.id === slug);
    if (hit) {
      try { history.replaceState(null, "", getCleanBaseUrl()); } catch (e) {}
      openBookModal(hit);
    }
  };
  const toggleSetItem = (set, lsKey, id) => {
    if (navigator.vibrate) navigator.vibrate(10);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    writeSet(lsKey, set);
  };

  /* =========================================================================
     ADMIN SUITE (LAZY FIREBASE SDK + BARCODE CAMERA + GOOGLE BOOKS + LOANS)
     ========================================================================= */
  let fbSdkPromise = null;
  const loadScript = (src) => new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = res;
    s.onerror = rej;
    document.head.appendChild(s);
  });

  const ensureFirebaseAdmin = async () => {
    if (STATE.fbDb && STATE.fbAuth) return;
    if (!fbSdkPromise) {
      fbSdkPromise = (async () => {
        await resolveDbAndMeta();
        if (!window.firebase) {
          await loadScript("https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js");
          await Promise.all([
            loadScript("https://www.gstatic.com/firebasejs/8.10.1/firebase-auth.js"),
            loadScript("https://www.gstatic.com/firebasejs/8.10.1/firebase-database.js")
          ]);
        }
        const cfg = { ...FB_CONFIG, databaseURL: STATE.dbUrl };
        const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(cfg);
        STATE.fbAuth = firebase.auth(app);
        STATE.fbDb = firebase.database(app);
        await new Promise(resolve => {
          const unsub = STATE.fbAuth.onAuthStateChanged(u => {
            STATE.adminUser = u || null;
            unsub();
            resolve();
          });
        });
        STATE.fbAuth.onAuthStateChanged(u => { STATE.adminUser = u || null; });
      })();
    }
    return fbSdkPromise;
  };

  const stopScanner = () => {
    if (STATE.activeScanStream) {
      STATE.activeScanStream.getTracks().forEach(t => t.stop());
      STATE.activeScanStream = null;
    }
  };

document.addEventListener("visibilitychange", () => { if (document.hidden) stopScanner(); });
  window.addEventListener("pagehide", stopScanner);

  const closeAdminDrawer = (fromPop = false) => {
    stopScanner();
    const root = document.getElementById("dl-admin-root");
    if (root) root.textContent = "";
    popBackGuard("admin", fromPop, false);
  };

  const bumpMetaTs = async (extraMeta = {}) => {
    const ts = Date.now();
    await STATE.fbDb.ref("meta").update({ ts, ...extraMeta });
    STATE.meta = { ...STATE.meta, ts, ...extraMeta };
    try { localStorage.setItem(LS_KEYS.catTs, String(ts)); } catch (e) {}
  };

  const calcEarliestDue = (bookId, nextAvail) => {
    if (nextAvail > 0) return "";
    const active = Object.values(STATE.loans)
      .filter(x => x && !x.retTs && x.bookId === bookId && x.dueMs)
      .sort((a, b) => a.dueMs - b.dueMs);
    return active[0]?.dueStr || "";
  };

  const syncLocalCatalogItem = (bookId, rawObj) => {
    let map = {};
    try { map = JSON.parse(localStorage.getItem(LS_KEYS.catData) || "{}") || {}; } catch (e) { map = {}; }
    if (rawObj === null) {
      delete map[bookId];
      STATE.books = STATE.books.filter(b => b.id !== bookId);
    } else {
      map[bookId] = rawObj;
      const prep = prepareBook(bookId, rawObj);
      const idx = STATE.books.findIndex(b => b.id === bookId);
      if (idx !== -1) STATE.books[idx] = prep;
      else STATE.books.unshift(prep);
      STATE.books.sort((a, b) => (b.added - a.added) || a.t.localeCompare(b.t, "el"));
    }
    try {
      localStorage.setItem(LS_KEYS.catData, JSON.stringify(map));
      localStorage.setItem(LS_KEYS.catTs, String(STATE.meta.ts || 0));
    } catch (e) {}
    pickFeaturedBook(false);
    syncCountersUI();
    applyFilters();
  };

  const syncLocalCatalogPatch = (bookId, patch) => {
    const ex = STATE.books.find(b => b.id === bookId);
    if (!ex) return;
    let map = {};
    try { map = JSON.parse(localStorage.getItem(LS_KEYS.catData) || "{}") || {}; } catch (e) { map = {}; }
    const base = map[bookId] || {
      t: ex.t, a: ex.a, age: ex.age, c: ex.c, code: ex.code, copies: ex.copies, avail: ex.avail,
      due: ex.due, pub: ex.pub, isbn: ex.isbn, img: ex.img, ebook: ex.ebook, desc: ex.desc, added: ex.added
    };
    syncLocalCatalogItem(bookId, { ...base, ...patch });
  };

  const suggestNextCode = (catKey) => {
    const pref = CAT_META[catKey]?.prefix || "Β";
    let maxN = 0;
    const re = new RegExp(`^${pref}-(\\d+)$`, "i");
    STATE.books.forEach(b => {
      const m = re.exec(b.code);
      if (m) maxN = Math.max(maxN, parseInt(m[1], 10));
    });
    return `${pref}-${String(maxN + 1).padStart(3, "0")}`;
  };

  const lookupGoogleBooks = async (query) => {
    const r = await fetchJson(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=6`, 6000);
    return (r?.items || []).map(it => {
      const v = it.volumeInfo || {};
      let img = v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail || "";
      if (img) img = img.replace(/^http:\/\//i, "https://").replace(/&edge=curl/gi, "");
      const isbn13 = (v.industryIdentifiers || []).find(x => x.type === "ISBN_13")?.identifier
        || (v.industryIdentifiers || [])[0]?.identifier || "";
      return {
        t: v.title ? (v.subtitle ? `${v.title}: ${v.subtitle}` : v.title) : "",
        a: (v.authors || []).join(", "),
        pub: v.publisher || "",
        pages: v.pageCount || 0,
        desc: (v.description || "").slice(0, 600),
        isbn: isbn13,
        img
      };
    }).filter(x => x.t);
  };

  const lookupByIsbn = async (rawIsbn) => {
    const isbn = String(rawIsbn || "").replace(/[^0-9Xx]/g, "");
    if (isbn.length < 10) return null;
    const gList = await lookupGoogleBooks(`isbn:${isbn}`).catch(() => []);
    if (gList.length) return { ...gList[0], isbn };
    try {
      const ol = await fetchJson(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`, 5000);
      const item = ol?.[`ISBN:${isbn}`];
      if (item) {
        return {
          t: item.title || "",
          a: (item.authors || []).map(x => x.name).join(", "),
          pub: (item.publishers || [])[0]?.name || "",
          pages: item.number_of_pages || 0,
          desc: "",
          isbn,
          img: item.cover?.medium || item.cover?.large || ""
        };
      }
    } catch (e) {}
    return null;
  };

  /* --- ΣΥΜΠΙΕΣΗ ΦΩΤΟΓΡΑΦΙΑΣ ΕΞΩΦΥΛΛΟΥ ΣΕ WEBP --- */
  const compressCoverFile = async (file) => {
    const bmp = typeof createImageBitmap === "function"
      ? await createImageBitmap(file)
      : await new Promise((res, rej) => {
          const u = URL.createObjectURL(file);
          const im = new Image();
          im.onload = () => { URL.revokeObjectURL(u); res(im); };
          im.onerror = rej;
          im.src = u;
        });
    const W = 260, H = 390;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    const srcRatio = bmp.width / bmp.height;
    const dstRatio = W / H;
    let sx = 0, sy = 0, sw = bmp.width, sh = bmp.height;
    if (srcRatio > dstRatio) { sw = bmp.height * dstRatio; sx = (bmp.width - sw) / 2; }
    else { sh = bmp.width / dstRatio; sy = (bmp.height - sh) / 2; }
    ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, W, H);
    bmp.close?.();

    const blob = await new Promise(r => c.toBlob(r, "image/webp", 0.8));
    const dataUrl = c.toDataURL("image/webp", 0.78);
    c.width = c.height = 0;

    try {
      const fd = new FormData();
      fd.append("file", blob, "cover.webp");
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 7000);
      const res = await fetch(CLOUD_WORKER, { method: "POST", body: fd, signal: ctrl.signal });
      clearTimeout(timer);
      if (res.ok) {
        const j = await res.json();
        if (j?.secure_url) return { remoteUrl: j.secure_url, dataUrl: "" };
      }
    } catch (e) {}
    return { remoteUrl: "", dataUrl };
  };

  const syncAdminPrivateNodes = async () => {
    const [loansSnap, holdsSnap, rosterSnap] = await Promise.all([
      STATE.fbDb.ref("loans").once("value"),
      STATE.fbDb.ref("holds").once("value"),
      STATE.fbDb.ref("roster").once("value")
    ]);
    STATE.loans = loansSnap.val() || {};
    STATE.holds = holdsSnap.val() || {};
    STATE.roster = rosterSnap.val() || {};
  };

  const openAdminDrawer = async (initialTab = "add", targetBookId = "") => {
    const root = document.getElementById("dl-admin-root");
    if (!root) return;
    root.innerHTML = `<div class="dl-overlay"><div class="dl-modal-card" style="text-align:center;padding:32px;">⏳ Φόρτωση Διαχείρισης...</div></div>`;
    try {
      await ensureFirebaseAdmin();
    } catch (e) {
      root.textContent = "";
      showToast("⚠️ Αδυναμία φόρτωσης Firebase.", true);
      return;
    }

   pushBackGuard("admin", closeAdminDrawer, getCleanBaseUrl());

    if (!STATE.adminUser) {
      renderAdminLogin(root, initialTab, targetBookId);
      return;
    }
    await syncAdminPrivateNodes().catch(() => {});
    renderAdminShell(root, initialTab, targetBookId);
  };

  const renderAdminLogin = (root, nextTab, targetBookId) => {
    root.innerHTML =
      `<div class="dl-overlay" id="dl-adm-ov">` +
        `<div class="dl-modal-card" style="max-width:410px;">` +
          `<button type="button" class="dl-close-x" id="dl-adm-x">&times;</button>` +
          `<h2 style="margin:0 0 6px;font-size:19px;font-weight:900;">🔐 Είσοδος Βιβλιοθηκάριου</h2>` +
          `<p style="margin:0 0 14px;font-size:13px;color:var(--text-muted);font-weight:600;">Συνδεθείτε για προσθήκη βιβλίων, σάρωση ISBN & δανεισμούς μαθητών.</p>` +
          `<input type="email" class="dl-inp" id="dl-login-em" placeholder="Email εκπαιδευτικού" value="valantish@yahoo.gr" style="margin-bottom:9px;">` +
          `<input type="password" class="dl-inp" id="dl-login-pw" placeholder="Κωδικός πρόσβασης" style="margin-bottom:12px;">` +
          `<button type="button" class="dl-btn primary" id="dl-login-go" style="width:100%;">Είσοδος στη Διαχείριση</button>` +
        `</div>` +
      `</div>`;

    document.getElementById("dl-adm-ov").addEventListener("click", e => {
      if (e.target.id === "dl-adm-ov" || e.target.closest("#dl-adm-x")) closeAdminDrawer();
    });
    const doLogin = async () => {
      const em = document.getElementById("dl-login-em").value.trim();
      const pw = document.getElementById("dl-login-pw").value;
      if (!em || !pw) return;
      const btn = document.getElementById("dl-login-go");
      btn.disabled = true; btn.textContent = "Σύνδεση...";
      try {
        await STATE.fbAuth.signInWithEmailAndPassword(em, pw);
        await syncAdminPrivateNodes().catch(() => {});
        renderAdminShell(root, nextTab, targetBookId);
      } catch (err) {
        showToast("❌ Λάθος στοιχεία σύνδεσης.", true);
        btn.disabled = false; btn.textContent = "Είσοδος στη Διαχείριση";
      }
    };
    document.getElementById("dl-login-go").addEventListener("click", doLogin);
    document.getElementById("dl-login-pw").addEventListener("keydown", e => { if (e.key === "Enter") doLogin(); });
  };

  const renderAdminShell = (root, activeTab = "add", targetBookId = "") => {
    stopScanner();
    const activeLoansCnt = Object.values(STATE.loans).filter(l => l && !l.retTs).length;
    const holdsCnt = Object.keys(STATE.holds).length;

    root.innerHTML =
      `<div class="dl-overlay" id="dl-adm-ov">` +
        `<div class="dl-admin-card">` +
          `<div class="dl-adm-head">` +
            `<div style="font-size:16px;font-weight:900;">🔐 Διαχείριση Δανειστικής</div>` +
            `<div style="display:flex;gap:8px;align-items:center;">` +
              `<button type="button" class="dl-btn" id="dl-adm-logout" style="padding:6px 11px;font-size:12px;">Αποσύνδεση</button>` +
              `<button type="button" class="dl-close-x" id="dl-adm-x" style="position:static;">&times;</button>` +
            `</div>` +
          `</div>` +
          `<div class="dl-adm-tabs" id="dl-adm-tabs">` +
            `<button type="button" class="dl-adm-tab${activeTab === "add" ? " is-active" : ""}" data-atab="add">➕ Βιβλία &amp; ISBN</button>` +
            `<button type="button" class="dl-adm-tab${activeTab === "loans" ? " is-active" : ""}" data-atab="loans">📖 Δανεισμοί (${activeLoansCnt})</button>` +
            `<button type="button" class="dl-adm-tab${activeTab === "holds" ? " is-active" : ""}" data-atab="holds">🎒 Κρατήσεις (${holdsCnt})</button>` +
            `<button type="button" class="dl-adm-tab${activeTab === "tools" ? " is-active" : ""}" data-atab="tools">🖨️ Ετικέτες Α4 &amp; Backup</button>` +
          `</div>` +
          `<div class="dl-adm-body" id="dl-adm-body"></div>` +
        `</div>` +
      `</div>`;

    document.getElementById("dl-adm-ov").addEventListener("click", e => {
      if (e.target.id === "dl-adm-ov" || e.target.closest("#dl-adm-x")) closeAdminDrawer();
    });
    document.getElementById("dl-adm-logout").addEventListener("click", async () => {
      await STATE.fbAuth.signOut();
      closeAdminDrawer();
      showToast("Αποσυνδεθήκατε.");
    });
    document.getElementById("dl-adm-tabs").addEventListener("click", e => {
      const b = e.target.closest("[data-atab]");
      if (b) renderAdminShell(root, b.dataset.atab, "");
    });

    const body = document.getElementById("dl-adm-body");
    if (activeTab === "add") renderTabAddBook(body, targetBookId);
    else if (activeTab === "loans") renderTabLoans(body, targetBookId);
    else if (activeTab === "holds") renderTabHolds(body);
    else renderTabTools(body);
  };

  /* --- ΚΑΡΤΕΛΑ 1: ΠΡΟΣΘΗΚΗ / ΣΑΡΩΣΗ ISBN / ΜΑΖΙΚΗ ΕΙΣΑΓΩΓΗ --- */
  const renderTabAddBook = (body, editBookId) => {
    const editing = editBookId ? STATE.books.find(b => b.id === editBookId) : null;
    const initCat = editing?.c || "fairy";
    const initCode = editing?.code || suggestNextCode(initCat);
    let pendingCoverDataUrl = "";

    body.innerHTML =
      `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">` +
        `<button type="button" class="dl-btn primary" id="adm-btn-cam">📷 Σάρωση Barcode ISBN</button>` +
        `<input type="text" class="dl-inp" id="adm-quick-q" placeholder="ή γράψτε ISBN / Τίτλο για αυτόματη εύρεση..." style="flex:1 1 210px;">` +
        `<button type="button" class="dl-btn green" id="adm-btn-lookup">🔎 Εύρεση</button>` +
      `</div>` +
      `<div id="adm-cam-slot"></div>` +
      `<div id="adm-gbooks-slot"></div>` +

      `<div style="padding:14px;border-radius:16px;background:var(--surface-2);border:1px solid var(--brd);">` +
        `<div style="font-size:14px;font-weight:900;margin-bottom:10px;">${editing ? `✏️ Επεξεργασία: ${esc(editing.t)}` : "📘 Στοιχεία Βιβλίου"}</div>` +
        `<div class="dl-form-row">` +
          `<input type="text" class="dl-inp" id="f-title" placeholder="Τίτλος Βιβλίου *" value="${esc(editing?.t || "")}">` +
          `<input type="text" class="dl-inp" id="f-author" placeholder="Συγγραφέας" value="${esc(editing?.a || "")}">` +
        `</div>` +
        `<div class="dl-form-row">` +
          `<select class="dl-sel" id="f-age">` +
            `<option value="all"${editing?.age === "all" ? " selected" : ""}>🎒 Όλες οι Τάξεις</option>` +
            `<option value="ab"${editing?.age === "ab" ? " selected" : ""}>🟡 Α'–Β' Τάξη</option>` +
            `<option value="gd"${editing?.age === "gd" ? " selected" : ""}>🟢 Γ'–Δ' Τάξη</option>` +
            `<option value="est"${editing?.age === "est" ? " selected" : ""}>🔵 Ε'–Στ' Τάξη</option>` +
          `</select>` +
          `<select class="dl-sel" id="f-cat">` +
            Object.entries(CAT_META).filter(([k]) => !["ab","gd","est"].includes(k)).map(([k, v]) =>
              `<option value="${k}"${initCat === k ? " selected" : ""}>🏷️ ${esc(v.lbl)}</option>`
            ).join("") +
          `</select>` +
          `<input type="text" class="dl-inp" id="f-code" placeholder="Κωδικός Ραφιού (π.χ. Π-001)" value="${esc(initCode)}">` +
        `</div>` +
        `<div class="dl-form-row">` +
          `<input type="number" class="dl-inp" id="f-copies" min="1" max="30" placeholder="Αντίτυπα" value="${editing?.copies || 1}">` +
          `<input type="text" class="dl-inp" id="f-pub" placeholder="Εκδόσεις" value="${esc(editing?.pub || "")}">` +
          `<input type="text" class="dl-inp" id="f-isbn" placeholder="ISBN" value="${esc(editing?.isbn || "")}">` +
        `</div>` +
      `<div class="dl-form-row" style="align-items:center;">` +
          `<input type="url" class="dl-inp" id="f-img" placeholder="URL Εξωφύλλου (ή βγάλτε φωτογραφία 👉)" value="${esc(editing?.img?.startsWith("fb:") ? "" : (editing?.img || ""))}">` +
          `<label class="dl-btn" style="cursor:pointer;margin:0;">📸 Φωτογραφία Εξωφύλλου<input type="file" id="f-file" accept="image/*" capture="environment" hidden></label>` +
        `</div>` +
        `<input type="url" class="dl-inp" id="f-ebook" placeholder="Link Ψηφιακού e-Book (προαιρετικό)" value="${esc(editing?.ebook || "")}" style="margin-bottom:9px;">` +
        `<textarea class="dl-ta" id="f-desc" placeholder="Σύντομη περιγραφή (προαιρετικό)" style="margin-bottom:10px;">${esc(editing?.desc || "")}</textarea>` +
        `<div style="display:flex;flex-wrap:wrap;gap:8px;">` +
          `<button type="button" class="dl-btn green" id="f-save" style="flex:1 1 200px;">💾 ${editing ? "Αποθήκευση Αλλαγών" : "Καταχώριση στο Ράφι"}</button>` +
          (editing ? `<button type="button" class="dl-btn red" id="f-del">🗑️ Διαγραφή</button>` : "") +
        `</div>` +
      `</div>` +

      `<details style="margin-top:16px;padding:12px;border-radius:14px;border:1px solid var(--brd);">` +
        `<summary style="font-weight:900;cursor:pointer;">📊 Μαζική Εισαγωγή από Excel / Λίστα (Πολλά βιβλία μαζί)</summary>` +
        `<p style="font-size:12.5px;color:var(--text-muted);margin:8px 0;">Επικολλήστε γραμμές από Excel: <strong>Τίτλος</strong> [Tab ή ;] <strong>Συγγραφέας</strong> [Tab ή ;] <strong>Κωδικός Ραφιού</strong></p>` +
        `<textarea class="dl-ta" id="adm-bulk-ta" placeholder="Ο Μικρός Πρίγκιπας ; Αντουάν ντε Σαιντ-Εξυπερύ ; Π-001"></textarea>` +
        `<button type="button" class="dl-btn primary" id="adm-bulk-go" style="margin-top:8px;">🚀 Μαζική Καταχώριση</button>` +
      `</details>`;

 const ageSel = document.getElementById("f-age");
    const catSel = document.getElementById("f-cat");
    const refreshAutoCode = () => {
      if (!editing) document.getElementById("f-code").value = suggestNextCode(ageSel.value !== "all" ? ageSel.value : catSel.value);
    };
    ageSel.addEventListener("change", refreshAutoCode);
    catSel.addEventListener("change", refreshAutoCode);

    const fillForm = (info) => {
      if (info.t) {
        document.getElementById("f-title").value = info.t;
        if (!editing) {
          catSel.value = guessBookCategory(info.t, info.desc || "");
          refreshAutoCode();
        }
      }
      if (info.a) document.getElementById("f-author").value = info.a;
      if (info.pub) document.getElementById("f-pub").value = info.pub;
      if (info.isbn) document.getElementById("f-isbn").value = info.isbn;
      if (info.desc) document.getElementById("f-desc").value = info.desc;
      if (info.img) { pendingCoverDataUrl = ""; document.getElementById("f-img").value = info.img; }
      showToast("✨ Τα στοιχεία συμπληρώθηκαν αυτόματα!");
    };

    const runLookup = async (qRaw) => {
      const q = String(qRaw || document.getElementById("adm-quick-q").value).trim();
      if (!q) return;
      const slot = document.getElementById("adm-gbooks-slot");
      const cleanDigits = q.replace(/[^0-9Xx]/g, "");
      if (!editing && (/^(978|979)\d{10}$/.test(cleanDigits) || cleanDigits.length === 10)) {
        const dup = STATE.books.find(b => b.isbn && b.isbn.replace(/[^0-9Xx]/g, "") === cleanDigits);
        if (dup) {
          showToast(`📚 Υπάρχει ήδη (${dup.code || dup.t}) — Άνοιξε για προσθήκη αντιτύπου!`, true);
          renderTabAddBook(body, dup.id);
          return;
        }
      }
      slot.innerHTML = `<div style="padding:8px;font-size:13px;font-weight:700;">⏳ Αναζήτηση στοιχείων βιβλίου...</div>`;
      if (/^(978|979)\d{10}$/.test(cleanDigits) || cleanDigits.length === 10) {
        const hit = await lookupByIsbn(cleanDigits);
        slot.textContent = "";
        if (hit) { fillForm(hit); return; }
      }
      const list = await lookupGoogleBooks(q).catch(() => []);
      if (!list.length) {
        slot.innerHTML = `<div style="padding:8px;font-size:12.5px;color:#b45309;font-weight:700;">Δεν βρέθηκε έτοιμη εγγραφή — συμπληρώστε τον τίτλο χειροκίνητα.</div>`;
        return;
      }
      slot.innerHTML = `<div class="dl-gbook-res">${list.map((it, idx) =>
        `<button type="button" class="dl-gbook-item" data-gidx="${idx}">` +
          (it.img ? `<img src="${esc(it.img)}" alt="">` : `<div style="font-size:24px">📖</div>`) +
          `<div style="min-width:0;"><div style="font-size:12.5px;font-weight:800;line-height:1.25;">${esc(it.t)}</div><div style="font-size:11px;color:var(--text-muted);">${esc(it.a)}</div></div>` +
        `</button>`
      ).join("")}</div>`;
      slot.querySelectorAll("[data-gidx]").forEach(btn => {
        btn.addEventListener("click", () => {
          fillForm(list[Number(btn.dataset.gidx)]);
          slot.textContent = "";
        });
      });
    };

    document.getElementById("adm-btn-lookup").addEventListener("click", () => runLookup());
    document.getElementById("adm-quick-q").addEventListener("keydown", e => { if (e.key === "Enter") runLookup(); });

    /* Σαρωτής Κάμερας BarcodeDetector */
    document.getElementById("adm-btn-cam").addEventListener("click", async () => {
      const slot = document.getElementById("adm-cam-slot");
      if (STATE.activeScanStream) { stopScanner(); slot.textContent = ""; return; }
      if (!("BarcodeDetector" in window) || !navigator.mediaDevices?.getUserMedia) {
        showToast("📱 Πληκτρολογήστε το ISBN ή τον Τίτλο στο πεδίο Εύρεσης (ο browser δεν υποστηρίζει ζωντανό Barcode).", true);
        document.getElementById("adm-quick-q").focus();
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        STATE.activeScanStream = stream;
        slot.innerHTML = `<div class="dl-scanner-wrap"><video id="adm-scan-vid" autoplay playsinline muted></video><div class="dl-scan-guide"></div></div>`;
        const vid = document.getElementById("adm-scan-vid");
        vid.srcObject = stream;
        const det = new BarcodeDetector({ formats: ["ean_13", "ean_8"] });
     const poll = async () => {
          if (!STATE.activeScanStream) return;
          try {
            const codes = vid.readyState >= 2 ? await det.detect(vid) : [];
            if (codes.length && codes[0].rawValue) {
              if (navigator.vibrate) navigator.vibrate(35);
              const val = codes[0].rawValue;
              stopScanner();
              slot.textContent = "";
              document.getElementById("adm-quick-q").value = val;
              document.getElementById("f-isbn").value = val;
              runLookup(val);
              return;
            }
          } catch (e) {}
          setTimeout(poll, 190);
        };
        vid.addEventListener("playing", () => setTimeout(poll, 220), { once: true });
      } catch (err) {
        stopScanner();
        showToast("⚠️ Δεν δόθηκε άδεια κάμερας.", true);
      }
    });

    /* Φωτογράφιση Εξωφύλλου */
    document.getElementById("f-file").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      showToast("⏳ Βελτιστοποίηση εξωφύλλου WebP...");
      try {
        const res = await compressCoverFile(file);
        if (res.remoteUrl) {
          pendingCoverDataUrl = "";
          document.getElementById("f-img").value = res.remoteUrl;
          showToast("✅ Το εξώφυλλο ανέβηκε!");
        } else {
          pendingCoverDataUrl = res.dataUrl;
          document.getElementById("f-img").value = "";
          showToast("✅ Το εξώφυλλο συμπιέστηκε (έτοιμο για αποθήκευση)!");
        }
      } catch (err) {
        showToast("⚠️ Σφάλμα επεξεργασίας εικόνας.", true);
      }
    });

    /* Αποθήκευση Βιβλίου */
    document.getElementById("f-save").addEventListener("click", async (e) => {
      const t = document.getElementById("f-title").value.trim();
      if (!t) { showToast("✍️ Ο τίτλος είναι υποχρεωτικός!", true); return; }
      const btn = e.currentTarget;
      btn.disabled = true; btn.textContent = "Αποθήκευση...";

      const copies = Math.max(1, parseInt(document.getElementById("f-copies").value, 10) || 1);
      const borrowedNow = editing ? Math.max(0, editing.copies - editing.avail) : 0;
      const avail = Math.max(0, copies - borrowedNow);
      const ref = editing ? STATE.fbDb.ref(`catalog/${editing.id}`) : STATE.fbDb.ref("catalog").push();
      const bid = editing ? editing.id : ref.key;

      let imgVal = document.getElementById("f-img").value.trim();
      if (!imgVal && pendingCoverDataUrl) {
        await STATE.fbDb.ref(`covers/${bid}`).set({ data: pendingCoverDataUrl });
        coverMem.set(bid, pendingCoverDataUrl);
        imgVal = `fb:${bid}`;
      } else if (!imgVal && editing?.img?.startsWith("fb:")) {
        imgVal = editing.img;
      }

    const payload = {
        t,
        a: document.getElementById("f-author").value.trim(),
        age: document.getElementById("f-age").value,
        c: document.getElementById("f-cat").value,
        code: document.getElementById("f-code").value.trim(),
        copies,
        avail,
        due: calcEarliestDue(bid, avail),
        pub: document.getElementById("f-pub").value.trim(),
        isbn: document.getElementById("f-isbn").value.trim(),
        img: imgVal,
        ebook: document.getElementById("f-ebook").value.trim(),
        desc: document.getElementById("f-desc").value.trim(),
        added: editing?.added || Date.now()
      };

      try {
        await ref.set(payload);
        await bumpMetaTs();
        syncLocalCatalogItem(bid, payload);
        showToast("✅ Το βιβλίο αποθηκεύτηκε στο ράφι!");
        renderTabAddBook(body, "");
      } catch (err) {
        showToast("⚠️ Σφάλμα αποθήκευσης (ελέγξτε τα Firebase Rules).", true);
        btn.disabled = false; btn.textContent = "💾 Αποθήκευση";
      }
    });

    document.getElementById("f-del")?.addEventListener("click", async () => {
      if (!confirm(`Οριστική διαγραφή του «${editing.t}»;`)) return;
      await STATE.fbDb.ref(`catalog/${editing.id}`).remove();
      await STATE.fbDb.ref(`covers/${editing.id}`).remove().catch(() => {});
      Object.entries(STATE.holds).forEach(([hid, h]) => {
        if (h?.bookId === editing.id) { STATE.fbDb.ref(`holds/${hid}`).remove().catch(() => {}); delete STATE.holds[hid]; }
      });
      await bumpMetaTs();
      syncLocalCatalogItem(editing.id, null);
      showToast("🗑️ Το βιβλίο διαγράφηκε.");
      renderTabAddBook(body, "");
    });

    /* Μαζική Εισαγωγή Excel με Αυτόματη Κατηγοριοποίηση */
    document.getElementById("adm-bulk-go").addEventListener("click", async (e) => {
      const lines = document.getElementById("adm-bulk-ta").value.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
      if (!lines.length) return;
      const btn = e.currentTarget;
      btn.disabled = true; btn.textContent = "Εισαγωγή...";
      const updates = {};
      let n = 0;
      lines.forEach((ln, idx) => {
        const parts = ln.includes("\t") ? ln.split("\t") : ln.split(";");
        const t = (parts[0] || "").trim();
        if (!t) return;
        const autoCat = guessBookCategory(t);
        const pref = CAT_META[autoCat]?.prefix || "Π";
        const key = STATE.fbDb.ref("catalog").push().key;
        updates[key] = {
          t,
          a: (parts[1] || "").trim(),
          code: (parts[2] || `${pref}-${String(STATE.books.length + idx + 1).padStart(3, "0")}`).trim(),
          c: autoCat,
          age: "all",
          copies: 1,
          avail: 1,
          due: "",
          added: Date.now() + idx
        };
        n++;
      });
      await STATE.fbDb.ref("catalog").update(updates);
      await bumpMetaTs();
      await loadCatalog(true);
      showToast(`🎉 Προστέθηκαν ${n} βιβλία!`);
      renderTabAddBook(body, "");
    });
  };

  /* --- ΚΑΡΤΕΛΑ 2: ΔΑΝΕΙΣΜΟΙ & ΕΠΙΣΤΡΟΦΕΣ ΜΑΘΗΤΩΝ --- */
  const renderTabLoans = (body, preselectedBookId = "") => {
    const availBooks = STATE.books.filter(b => b.avail > 0 || b.id === preselectedBookId);
    const activeLoans = Object.entries(STATE.loans)
      .map(([id, v]) => ({ id, ...v }))
      .filter(l => !l.retTs)
      .sort((a, b) => (a.dueMs || 0) - (b.dueMs || 0));

    const rosterNames = Array.from(new Set(Object.values(STATE.roster || {}).map(r => r?.name).filter(Boolean)));

    body.innerHTML =
      `<div style="padding:14px;border-radius:16px;background:var(--surface-2);border:1px solid var(--brd);margin-bottom:16px;">` +
        `<div style="font-size:14px;font-weight:900;margin-bottom:9px;">⚡ Νέος Δανεισμός Μαθητή</div>` +
        `<div class="dl-form-row">` +
          `<select class="dl-sel" id="ln-book">` +
            (availBooks.length
              ? availBooks.map(b => `<option value="${b.id}"${b.id === preselectedBookId ? " selected" : ""}>${esc(b.code ? `[${b.code}] ` : "")}${esc(b.t)} (${b.avail} διαθ.)</option>`).join("")
              : `<option value="">Δεν υπάρχουν διαθέσιμα βιβλία</option>`) +
          `</select>` +
          `<select class="dl-sel" id="ln-cls">${CLASSES.map(c => `<option value="${c}">Τμήμα ${c}</option>`).join("")}</select>` +
        `</div>` +
        `<div class="dl-form-row">` +
          `<input type="text" class="dl-inp" id="ln-student" list="dl-roster-dl" placeholder="Ονοματεπώνυμο Μαθητή *">` +
          `<datalist id="dl-roster-dl">${rosterNames.map(nm => `<option value="${esc(nm)}">`).join("")}</datalist>` +
          `<select class="dl-sel" id="ln-days">` +
            `<option value="14" selected>📅 Διάρκεια: 14 ημέρες</option>` +
            `<option value="7">📅 Διάρκεια: 7 ημέρες</option>` +
            `<option value="21">📅 Διάρκεια: 21 ημέρες</option>` +
          `</select>` +
        `</div>` +
        `<button type="button" class="dl-btn green" id="ln-submit" style="width:100%;">✅ Καταχώριση Δανεισμού</button>` +
      `</div>` +

      `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">` +
        `<div style="font-size:14.5px;font-weight:900;">📖 Ενεργοί Δανεισμοί (${activeLoans.length})</div>` +
        `<select class="dl-sel" id="ln-filter-cls" style="width:auto;padding:6px 12px;font-size:13px;">` +
          `<option value="ALL">Όλα τα Τμήματα</option>` +
          `<option value="OVERDUE">🔴 Μόνο Εκπρόθεσμα</option>` +
          CLASSES.map(c => `<option value="${c}">${c}</option>`).join("") +
        `</select>` +
      `</div>` +
      `<div id="ln-active-list"></div>`;

    const paintLoansList = (flt) => {
      const box = document.getElementById("ln-active-list");
      const now = Date.now();
      const rows = activeLoans.filter(l => {
        if (flt === "OVERDUE") return l.dueMs && l.dueMs < now;
        if (flt !== "ALL") return l.cls === flt;
        return true;
      });
      if (!rows.length) {
        box.innerHTML = `<div style="padding:20px;text-align:center;color:var(--text-muted);font-weight:700;">Κανένας ενεργός δανεισμός σε αυτό το φίλτρο.</div>`;
        return;
      }
      box.innerHTML = rows.map(l => {
        const overdue = l.dueMs && l.dueMs < now;
        return `<div class="dl-list-row${overdue ? " is-overdue" : ""}">` +
          `<div style="min-width:0;flex:1;">` +
            `<div style="font-size:13.5px;font-weight:900;">👦 ${esc(l.student)} <span class="dl-pill" style="padding:2px 8px;">${esc(l.cls)}</span></div>` +
            `<div style="font-size:12.5px;font-weight:700;margin-top:3px;">📖 ${esc(l.code ? `[${l.code}] ` : "")}${esc(l.bookTitle)} · Έως <strong>${esc(l.dueStr || "-")}</strong>${overdue ? " 🔴 ΕΚΠΡΟΘΕΣΜΟ" : ""}</div>` +
          `</div>` +
          `<button type="button" class="dl-btn primary" data-ret-loan="${l.id}" style="padding:8px 13px;font-size:12.5px;">↩️ Επιστράφηκε</button>` +
        `</div>`;
      }).join("");

      box.querySelectorAll("[data-ret-loan]").forEach(btn => {
        btn.addEventListener("click", async () => {
          const lid = btn.dataset.retLoan;
          const loan = STATE.loans[lid];
          if (!loan) return;
          btn.disabled = true; btn.textContent = "...";
          const book = STATE.books.find(b => b.id === loan.bookId);
          await STATE.fbDb.ref(`loans/${lid}/retTs`).set(Date.now());
          loan.retTs = Date.now();
          if (book) {
            const nextAvail = Math.min(book.copies, book.avail + 1);
            const stillOut = Object.values(STATE.loans).filter(x => x && !x.retTs && x.bookId === book.id);
            const nextDue = stillOut.length ? (stillOut.sort((a, b) => a.dueMs - b.dueMs)[0].dueStr || "") : "";
            await STATE.fbDb.ref(`catalog/${book.id}`).update({ avail: nextAvail, due: nextDue });
          }
        const nextReadTotal = (STATE.meta.readTotal || 0) + 1;
          await bumpMetaTs({ readTotal: nextReadTotal });
          if (book) {
            const nextAvail = Math.min(book.copies, book.avail + 1);
            syncLocalCatalogPatch(book.id, { avail: nextAvail, due: calcEarliestDue(book.id, nextAvail) });
          }
          renderGoalBar();
          showToast("↩️ Το βιβλίο επέστρεψε στο ράφι!");
          renderAdminShell(document.getElementById("dl-admin-root"), "loans", "");
        });
      });
    };

    const syncRosterDatalist = () => {
      const chosenCls = document.getElementById("ln-cls")?.value || "";
      const dl = document.getElementById("dl-roster-dl");
      if (!dl) return;
      const all = Object.values(STATE.roster || {}).filter(r => r?.name);
      const clsMatches = all.filter(r => r.cls === chosenCls).map(r => r.name);
      const names = Array.from(new Set(clsMatches.length ? clsMatches : all.map(r => r.name)));
      dl.innerHTML = names.map(nm => `<option value="${esc(nm)}">`).join("");
    };
    syncRosterDatalist();
    document.getElementById("ln-cls").addEventListener("change", syncRosterDatalist);

    paintLoansList("ALL");
    document.getElementById("ln-filter-cls").addEventListener("change", e => paintLoansList(e.target.value));

    document.getElementById("ln-submit").addEventListener("click", async (e) => {
      const bookId = document.getElementById("ln-book").value;
      const student = document.getElementById("ln-student").value.trim();
      const cls = document.getElementById("ln-cls").value;
      const days = parseInt(document.getElementById("ln-days").value, 10) || 14;
      const book = STATE.books.find(b => b.id === bookId);
      if (!book || !student) { showToast("✍️ Επιλέξτε βιβλίο και γράψτε όνομα μαθητή!", true); return; }

      const btn = e.currentTarget;
      btn.disabled = true;
      const dueDate = new Date(Date.now() + days * 86400000);
      const dueStr = `${String(dueDate.getDate()).padStart(2, "0")}/${String(dueDate.getMonth() + 1).padStart(2, "0")}`;
      const loanRef = STATE.fbDb.ref("loans").push();
      const loanObj = {
        bookId: book.id,
        bookTitle: book.t,
        code: book.code || "",
        student,
        cls,
        outTs: Date.now(),
        dueMs: dueDate.getTime(),
        dueStr
      };

      await loanRef.set(loanObj);
      STATE.loans[loanRef.key] = loanObj;
      const rKey = makeSlug(`${cls}-${student}`);
      if (rKey) {
        STATE.roster[rKey] = { name: student, cls };
        STATE.fbDb.ref(`roster/${rKey}`).set({ name: student, cls }).catch(() => {});
      }
      const nextAvail = Math.max(0, book.avail - 1);
      const nextDue = calcEarliestDue(book.id, nextAvail);
      await STATE.fbDb.ref(`catalog/${book.id}`).update({ avail: nextAvail, due: nextDue });
      await bumpMetaTs();
      syncLocalCatalogPatch(book.id, { avail: nextAvail, due: nextDue });
      showToast(`📖 Δανείστηκε στον/στην ${student} (έως ${dueStr})!`);
      renderAdminShell(document.getElementById("dl-admin-root"), "loans", "");
    });
  };

  /* --- ΚΑΡΤΕΛΑ 3: ΚΡΑΤΗΣΕΙΣ ΑΠΟ ΤΟ ΣΠΙΤΙ --- */
  const renderTabHolds = (body) => {
    const entries = Object.entries(STATE.holds).map(([id, v]) => ({ id, ...v })).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    if (!entries.length) {
      body.innerHTML = `<div style="padding:28px;text-align:center;color:var(--text-muted);font-weight:700;">🎒 Δεν υπάρχουν εκκρεμείς κρατήσεις από το σπίτι.</div>`;
      return;
    }
    body.innerHTML = entries.map(h =>
      `<div class="dl-list-row">` +
        `<div style="min-width:0;flex:1;">` +
          `<div style="font-size:13.5px;font-weight:900;">🎒 ${esc(h.student)} <span class="dl-pill">${esc(h.cls)}</span></div>` +
          `<div style="font-size:12.5px;font-weight:700;margin-top:3px;">📖 ${esc(h.code ? `[${h.code}] ` : "")}${esc(h.bookTitle)}</div>` +
        `</div>` +
        `<div style="display:flex;gap:6px;">` +
          `<button type="button" class="dl-btn green" data-ok-hold="${h.id}" style="padding:7px 12px;font-size:12px;">✅ Παράδοση (14ημ)</button>` +
          `<button type="button" class="dl-btn red" data-rm-hold="${h.id}" style="padding:7px 11px;font-size:12px;">✕</button>` +
        `</div>` +
      `</div>`
    ).join("");

    body.querySelectorAll("[data-rm-hold]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const hid = btn.dataset.rmHold;
        await STATE.fbDb.ref(`holds/${hid}`).remove();
        delete STATE.holds[hid];
        renderAdminShell(document.getElementById("dl-admin-root"), "holds", "");
      });
    });

    body.querySelectorAll("[data-ok-hold]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const hid = btn.dataset.okHold;
        const h = STATE.holds[hid];
        if (!h) return;
        const book = STATE.books.find(b => b.id === h.bookId);
        const dueDate = new Date(Date.now() + 14 * 86400000);
        const dueStr = `${String(dueDate.getDate()).padStart(2, "0")}/${String(dueDate.getMonth() + 1).padStart(2, "0")}`;
        const lRef = STATE.fbDb.ref("loans").push();
        const lObj = { bookId: h.bookId, bookTitle: h.bookTitle, code: h.code || "", student: h.student, cls: h.cls, outTs: Date.now(), dueMs: dueDate.getTime(), dueStr };
        await lRef.set(lObj);
        STATE.loans[lRef.key] = lObj;
        await STATE.fbDb.ref(`holds/${hid}`).remove();
        delete STATE.holds[hid];
     let nextAvail = 0, nextDue = "";
        if (book) {
          nextAvail = Math.max(0, book.avail - 1);
          nextDue = calcEarliestDue(book.id, nextAvail);
          await STATE.fbDb.ref(`catalog/${book.id}`).update({ avail: nextAvail, due: nextDue });
        }
        await bumpMetaTs();
        if (book) syncLocalCatalogPatch(book.id, { avail: nextAvail, due: nextDue });
        showToast("✅ Η κράτηση μετατράπηκε σε δανεισμό!");
        renderAdminShell(document.getElementById("dl-admin-root"), "holds", "");
      });
    });
  };

  /* --- ΚΑΡΤΕΛΑ 4: ΕΚΤΥΠΩΣΗ ΕΤΙΚΕΤΩΝ ΡΑΧΗΣ Α4, ΡΥΘΜΙΣΕΙΣ & BACKUP --- */
  const renderTabTools = (body) => {
    body.innerHTML =
      `<div style="padding:14px;border-radius:16px;background:var(--surface-2);border:1px solid var(--brd);margin-bottom:14px;">` +
        `<div style="font-size:14px;font-weight:900;margin-bottom:10px;">⚙️ Ρυθμίσεις Δανειστικής Βιβλιοθήκης</div>` +
        `<label style="display:flex;align-items:center;gap:9px;font-size:13.5px;font-weight:800;margin-bottom:10px;cursor:pointer;">` +
          `<input type="checkbox" id="set-holds" ${STATE.meta.holdsOn ? "checked" : ""} style="width:18px;height:18px;">` +
          `Επιτρέπονται κρατήσεις βιβλίων από το σπίτι (Κουμπί «🎒 Κράτηση»)` +
        `</label>` +
        `<div class="dl-form-row">` +
          `<input type="number" class="dl-inp" id="set-goal" min="0" placeholder="Στόχος Βιβλίων Χρονιάς (0 = κρυφό)" value="${STATE.meta.goal || 0}">` +
          `<input type="number" class="dl-inp" id="set-readtotal" min="0" placeholder="Διαβασμένα Βιβλία Φέτος" value="${STATE.meta.readTotal || 0}">` +
        `</div>` +
        `<button type="button" class="dl-btn primary" id="set-save">💾 Αποθήκευση Ρυθμίσεων</button>` +
      `</div>` +

      `<div style="padding:14px;border-radius:16px;background:var(--surface-2);border:1px solid var(--brd);margin-bottom:14px;">` +
        `<div style="font-size:14px;font-weight:900;margin-bottom:6px;">🖨️ Εκτύπωση Αυτοκόλλητων Ράχης Α4 (${STATE.books.length} βιβλία)</div>` +
        `<p style="margin:0 0 10px;font-size:12.5px;color:var(--text-muted);font-weight:600;">Δημιουργεί έτοιμο φύλλο Α4 (3 στήλες) με χρωματικό κώδικα τάξης και κωδικό ραφιού για κόλλημα στη ράχη.</p>` +
        `<button type="button" class="dl-btn green" id="tool-print-a4">🖨️ Εκτύπωση Ετικετών Ράχης Α4</button>` +
      `</div>` +

      `<div style="padding:14px;border-radius:16px;background:var(--surface-2);border:1px solid var(--brd);">` +
        `<div style="font-size:14px;font-weight:900;margin-bottom:8px;">💾 Αντίγραφο Ασφαλείας (Excel &amp; JSON)</div>` +
        `<div style="display:flex;flex-wrap:wrap;gap:8px;">` +
          `<button type="button" class="dl-btn" id="tool-exp-csv">📊 Λήψη Excel (.csv)</button>` +
          `<button type="button" class="dl-btn" id="tool-exp-json">📦 Λήψη Πλήρους JSON</button>` +
        `</div>` +
      `</div>`;

    document.getElementById("set-save").addEventListener("click", async () => {
      const holdsOn = document.getElementById("set-holds").checked;
      const goal = Math.max(0, parseInt(document.getElementById("set-goal").value, 10) || 0);
      const readTotal = Math.max(0, parseInt(document.getElementById("set-readtotal").value, 10) || 0);
      await bumpMetaTs({ holdsOn, goal, readTotal });
      renderGoalBar();
      showToast("✅ Οι ρυθμίσεις αποθηκεύτηκαν!");
    });

    document.getElementById("tool-print-a4").addEventListener("click", () => {
      let sheet = document.getElementById("dl-print-sheet");
      if (!sheet) {
        sheet = document.createElement("div");
        sheet.id = "dl-print-sheet";
        document.body.appendChild(sheet);
      }
      sheet.innerHTML = STATE.books.map(b => {
        const col = CAT_META[b.age]?.color || CAT_META[b.c]?.color || "#1e6cff";
        return `<div class="dl-spine-lbl">` +
          `<div class="dl-spine-band" style="background:${col};"></div>` +
          `<div style="min-width:0;flex:1;">` +
            `<div class="dl-spine-code">${esc(b.code || "ΒΙΒΛΙΟ")}</div>` +
            `<div class="dl-spine-ttl">${esc(b.t)}</div>` +
          `</div>` +
          `<div style="font-size:10px;font-weight:800;color:#475569;">12/Θ Δ.Σ.</div>` +
        `</div>`;
      }).join("");
      window.print();
    });

    const downloadBlob = (content, filename, mime) => {
      const b = new Blob([content], { type: mime });
      const u = URL.createObjectURL(b);
      const a = document.createElement("a");
      a.href = u; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 5000);
    };

    document.getElementById("tool-exp-csv").addEventListener("click", () => {
      const header = "\uFEFFΚωδικός;Τίτλος;Συγγραφέας;Κατηγορία;Αντίτυπα;Διαθέσιμα;ISBN\n";
      const rows = STATE.books.map(b =>
        [b.code, b.t, b.a, CAT_META[b.c]?.lbl || b.c, b.copies, b.avail, b.isbn]
          .map(v => `"${String(v || "").replace(/"/g, '""')}"`).join(";")
      ).join("\n");
      downloadBlob(header + rows, "daneistiki-vivliothiki.csv", "text/csv;charset=utf-8");
    });

    document.getElementById("tool-exp-json").addEventListener("click", () => {
      downloadBlob(JSON.stringify({ meta: STATE.meta, books: STATE.books, loans: STATE.loans }, null, 2), "daneistiki-backup.json", "application/json");
    });
  };

  /* --- ΚΕΝΤΡΙΚΟΙ LISTENERS UI --- */
  const bindShellEvents = () => {
    const searchInp = document.getElementById("dl-search-input");
    if (searchInp && searchInp.parentElement) {
      const clr = document.createElement("button");
      clr.type = "button";
      clr.className = "dl-clear-btn";
      clr.hidden = true;
      clr.textContent = "✕";
      clr.title = "Καθαρισμός";
      searchInp.after(clr);

      let deb = 0;
      searchInp.addEventListener("input", () => {
        clr.hidden = !searchInp.value;
        clearTimeout(deb);
        deb = setTimeout(() => {
          STATE.query = searchInp.value;
          applyFilters();
        }, 80);
      }, { passive: true });

      clr.addEventListener("click", () => {
        searchInp.value = "";
        clr.hidden = true;
        STATE.query = "";
        applyFilters();
        searchInp.focus();
      });
    }

    const syncAvailUI = () => {
      const orb = document.getElementById("dl-avail-toggle");
      orb?.classList.toggle("is-on", STATE.onlyAvail);
      orb?.setAttribute("aria-pressed", String(STATE.onlyAvail));
    };

    const rollRandomBook = () => {
      if (navigator.vibrate) navigator.vibrate(12);
      const pool = STATE.filtered.filter(b => b.avail > 0);
      const fallback = STATE.books.filter(b => b.avail > 0);
      const list = pool.length ? pool : (fallback.length ? fallback : STATE.books);
      if (!list.length) { showToast("📚 Προσθέστε πρώτα βιβλία στη βιβλιοθήκη!"); return; }
      openBookModal(list[Math.floor(Math.random() * list.length)]);
    };

    document.addEventListener("click", (e) => {
      const navBtn = e.target.closest("#dl-rail-nav [data-view]");
      if (navBtn) {
        const v = navBtn.dataset.view;
        document.querySelectorAll("#dl-rail-nav [data-view]").forEach(b => b.classList.toggle("is-active", b === navBtn));
        if (v === "avail") {
          STATE.view = "all";
          STATE.onlyAvail = true;
        } else {
          STATE.view = v;
          if (v === "all") STATE.onlyAvail = false;
        }
        syncAvailUI();
        applyFilters();
        return;
      }

      if (e.target.closest("#dl-avail-toggle")) {
        STATE.onlyAvail = !STATE.onlyAvail;
        syncAvailUI();
        document.querySelectorAll("#dl-rail-nav [data-view]").forEach(b => {
          b.classList.toggle("is-active", b.dataset.view === (STATE.onlyAvail && STATE.view === "all" ? "avail" : STATE.view));
        });
        applyFilters();
        return;
      }

      const catBtn = e.target.closest("#dl-cats-track [data-cat]");
      if (catBtn) {
        STATE.cat = catBtn.dataset.cat;
        document.querySelectorAll("#dl-cats-track [data-cat]").forEach(b => b.classList.toggle("is-active", b === catBtn));
        applyFilters();
        return;
      }

      if (e.target.closest("#dl-btn-dice, #dl-orb-dice")) { rollRandomBook(); return; }
      if (e.target.closest("#dl-btn-admin, #dl-orb-admin, [data-open-admin]")) { openAdminDrawer("add"); return; }

      if (e.target.closest("#dl-feat-open")) {
        if (STATE.featuredBook) openBookModal(STATE.featuredBook);
        else openAdminDrawer("add");
        return;
      }
      if (e.target.closest("#dl-feat-next")) { pickFeaturedBook(true); return; }

      const cardAct = e.target.closest(".dl-card [data-act]");
      if (cardAct) {
        e.stopPropagation();
        const bid = cardAct.closest(".dl-card")?.dataset.bid;
        if (!bid) return;
        if (cardAct.dataset.act === "fav") {
          toggleSetItem(STATE.favs, LS_KEYS.favs, bid);
          cardAct.classList.toggle("is-on-fav", STATE.favs.has(bid));
        } else {
          toggleSetItem(STATE.read, LS_KEYS.read, bid);
          const on = STATE.read.has(bid);
          cardAct.classList.toggle("is-on-read", on);
          cardAct.closest(".dl-card")?.classList.toggle("is-read-card", on);
        }
        syncCountersUI();
        if (STATE.view === "favs" || STATE.view === "read") applyFilters();
        return;
      }

      const card = e.target.closest(".dl-card[data-bid]");
      if (card) {
        const book = STATE.books.find(b => b.id === card.dataset.bid);
        if (book) openBookModal(book);
      }
    });

    const sentinel = document.getElementById("dl-sentinel");
    if (sentinel && "IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        if (entries[0]?.isIntersecting) renderNextBatch();
      }, { rootMargin: "500px 0px" }).observe(sentinel);
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (document.getElementById("dl-book-ov")) closeBookModal();
        else if (document.getElementById("dl-adm-ov")) closeAdminDrawer();
      }
    });

    if (new URL(location.href).searchParams.get("admin") === "1") {
      openAdminDrawer("add");
    }
  };

  bindShellEvents();
  loadCatalog(false);
})();
